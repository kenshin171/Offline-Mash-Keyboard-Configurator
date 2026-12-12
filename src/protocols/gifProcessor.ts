import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { decompressFrames, parseGIF } from 'gifuct-js';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../data/m96Layout';
import { validateGifForScreen } from './screenHid';

export type ResizeFitMode = 'cover' | 'contain' | 'stretch';

export interface PreparedGif {
  bytes: Uint8Array;
  frameCount: number;
  durationMs: number;
  width: number;
  height: number;
}

export interface StoredGifSlot {
  name: string;
  fitMode: ResizeFitMode;
  prepared: PreparedGif;
}

const MAX_INPUT_BYTES = 32 * 1024 * 1024;
const MAX_FRAMES = 600;

function drawFitted(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  fitMode: ResizeFitMode,
): void {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

  if (fitMode === 'stretch') {
    ctx.drawImage(source, 0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    return;
  }

  const scale =
    fitMode === 'cover'
      ? Math.max(SCREEN_WIDTH / srcW, SCREEN_HEIGHT / srcH)
      : Math.min(SCREEN_WIDTH / srcW, SCREEN_HEIGHT / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (SCREEN_WIDTH - drawW) / 2;
  const dy = (SCREEN_HEIGHT - drawH) / 2;
  ctx.drawImage(source, dx, dy, drawW, drawH);
}

async function decodeStaticImage(file: File): Promise<{
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Failed to decode image "${file.name}".`));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || SCREEN_WIDTH;
    canvas.height = img.naturalHeight || SCREEN_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0);
    return { canvas, width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function prepareMediaForScreen(
  file: File,
  fitMode: ResizeFitMode = 'cover',
  onProgress?: (percent: number) => void,
): Promise<PreparedGif> {
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('File exceeds 32 MB limit.');
  }

  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const isGif =
    rawBytes.length >= 6 &&
    (String.fromCharCode(...Array.from(rawBytes.subarray(0, 6))) === 'GIF87a' ||
      String.fromCharCode(...Array.from(rawBytes.subarray(0, 6))) === 'GIF89a');

  if (isGif) {
    // Pass through already-valid 240x135 GIFs untouched when fitMode is cover/contain/stretch
    // so optimized GIFs keep exact palette & compression.
    let alreadyScreenSized = false;
    try {
      validateGifForScreen(rawBytes, 0);
      alreadyScreenSized = true;
    } catch {
      alreadyScreenSized = false;
    }

    const parsed = parseGIF(rawBytes.buffer);
    const frames = decompressFrames(parsed, true);
    if (frames.length === 0) {
      throw new Error('GIF contains no frames.');
    }
    if (frames.length > MAX_FRAMES) {
      throw new Error(`GIF has ${frames.length} frames, exceeding limit of ${MAX_FRAMES}.`);
    }

    if (alreadyScreenSized) {
      const durationMs = frames.reduce((sum, f) => sum + Math.max(20, (f.delay || 10) * 10), 0);
      onProgress?.(100);
      return {
        bytes: rawBytes,
        frameCount: frames.length,
        durationMs,
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT,
      };
    }

    const srcW = parsed.lsd.width || frames[0].dims.width;
    const srcH = parsed.lsd.height || frames[0].dims.height;

    const compCanvas = document.createElement('canvas');
    compCanvas.width = srcW;
    compCanvas.height = srcH;
    const compCtx = compCanvas.getContext('2d');
    if (!compCtx) throw new Error('Canvas 2D context unavailable.');

    const patchCanvas = document.createElement('canvas');
    const patchCtx = patchCanvas.getContext('2d');
    if (!patchCtx) throw new Error('Canvas 2D context unavailable.');

    const outCanvas = document.createElement('canvas');
    outCanvas.width = SCREEN_WIDTH;
    outCanvas.height = SCREEN_HEIGHT;
    const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
    if (!outCtx) throw new Error('Canvas 2D context unavailable.');

    const encoder = GIFEncoder();
    let totalDurationMs = 0;
    let prevSnapshot: ImageData | null = null;

    for (let i = 0; i < frames.length; i += 1) {
      const frame = frames[i];
      if (frame.disposalType === 3) {
        prevSnapshot = compCtx.getImageData(0, 0, srcW, srcH);
      }

      const { width: fw, height: fh, left: fl, top: ft } = frame.dims;
      patchCanvas.width = fw;
      patchCanvas.height = fh;
      const patchData = new ImageData(new Uint8ClampedArray(frame.patch), fw, fh);
      patchCtx.putImageData(patchData, 0, 0);
      compCtx.drawImage(patchCanvas, fl, ft);

      drawFitted(outCtx, compCanvas, srcW, srcH, fitMode);
      const rgba = outCtx.getImageData(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT).data;
      const palette = quantize(rgba, 256);
      const indexed = applyPalette(rgba, palette);
      // gifuct-js returns delay already multiplied by 10ms in recent versions OR raw centiseconds;
      // normalize safely: if delay looks like ms (>= 10), keep it, otherwise scale.
      const rawDelay = frame.delay ?? 100;
      const delayMs = rawDelay >= 20 ? rawDelay : Math.max(20, rawDelay * 10);
      totalDurationMs += delayMs;

      encoder.writeFrame(indexed, SCREEN_WIDTH, SCREEN_HEIGHT, {
        palette,
        delay: delayMs,
        repeat: 0,
      });

      if (frame.disposalType === 2) {
        compCtx.clearRect(fl, ft, fw, fh);
      } else if (frame.disposalType === 3 && prevSnapshot) {
        compCtx.putImageData(prevSnapshot, 0, 0);
      }

      onProgress?.(Math.round(((i + 1) / frames.length) * 100));
    }

    encoder.finish();
    const outBytes = new Uint8Array(encoder.bytes());
    validateGifForScreen(outBytes, 0);
    return {
      bytes: outBytes,
      frameCount: frames.length,
      durationMs: totalDurationMs,
      width: SCREEN_WIDTH,
      height: SCREEN_HEIGHT,
    };
  }

  // Static image fallback (.png, .jpg, .webp, etc.) -> 1-frame 240x135 GIF
  const decoded = await decodeStaticImage(file);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = SCREEN_WIDTH;
  outCanvas.height = SCREEN_HEIGHT;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!outCtx) throw new Error('Canvas 2D context unavailable.');
  drawFitted(outCtx, decoded.canvas, decoded.width, decoded.height, fitMode);

  const rgba = outCtx.getImageData(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT).data;
  const palette = quantize(rgba, 256);
  const indexed = applyPalette(rgba, palette);

  const encoder = GIFEncoder();
  encoder.writeFrame(indexed, SCREEN_WIDTH, SCREEN_HEIGHT, {
    palette,
    delay: 1000,
    repeat: 0,
  });
  encoder.finish();

  const outBytes = new Uint8Array(encoder.bytes());
  validateGifForScreen(outBytes, 0);
  onProgress?.(100);
  return {
    bytes: outBytes,
    frameCount: 1,
    durationMs: 1000,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  };
}

const DB_NAME = 'mash-screen-gif';
const STORE_NAME = 'slots';

function openGifDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onerror = () => reject(req.error ?? new Error('Failed to open local GIF cache.'));
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

export async function loadStoredGifSlots(): Promise<Array<StoredGifSlot | null>> {
  if (typeof indexedDB === 'undefined') return [null, null, null];
  try {
    const db = await openGifDb();
    try {
      return await Promise.all(
        [0, 1, 2].map(
          (idx) =>
            new Promise<StoredGifSlot | null>((resolve, reject) => {
              const req = db
                .transaction(STORE_NAME, 'readonly')
                .objectStore(STORE_NAME)
                .get(String(idx));
              req.onerror = () => reject(req.error ?? new Error('Failed to read GIF slot.'));
              req.onsuccess = () => {
                const val = req.result as StoredGifSlot | undefined;
                if (!val?.prepared?.bytes?.byteLength) {
                  resolve(null);
                  return;
                }
                resolve({
                  name: val.name,
                  fitMode: val.fitMode ?? 'cover',
                  prepared: {
                    ...val.prepared,
                    bytes: new Uint8Array(val.prepared.bytes),
                  },
                });
              };
            }),
        ),
      );
    } finally {
      db.close();
    }
  } catch {
    return [null, null, null];
  }
}

export async function saveStoredGifSlot(
  index: number,
  slot: StoredGifSlot | null,
): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openGifDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (slot) {
        store.put(
          {
            name: slot.name,
            fitMode: slot.fitMode,
            prepared: {
              ...slot.prepared,
              bytes: new Uint8Array(slot.prepared.bytes),
            },
          },
          String(index),
        );
      } else {
        store.delete(String(index));
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to write GIF cache.'));
    });
  } finally {
    db.close();
  }
}
