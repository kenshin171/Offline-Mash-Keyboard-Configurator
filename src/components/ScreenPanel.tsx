import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../data/m96Layout';
import {
  PreparedGif,
  ResizeFitMode,
  loadStoredGifSlots,
  prepareMediaForScreen,
  saveStoredGifSlot,
} from '../protocols/gifProcessor';
import { ScreenHidClient, ScreenUploadProgress } from '../protocols/screenHid';

interface UiGifSlot {
  name: string;
  fitMode: ResizeFitMode;
  prepared: PreparedGif | null;
  previewUrl: string | null;
  state: 'empty' | 'preparing' | 'ready' | 'error';
  progress: number;
  error?: string;
}

const EMPTY_SLOT = (): UiGifSlot => ({
  name: '',
  fitMode: 'cover',
  prepared: null,
  previewUrl: null,
  state: 'empty',
  progress: 0,
});

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface ScreenPanelProps {
  screenClient: ScreenHidClient | null;
  connected: boolean;
  onConnectScreen: () => Promise<void>;
  notify: (kind: 'success' | 'error' | 'info', msg: string) => void;
}

export const ScreenPanel: React.FC<ScreenPanelProps> = ({
  screenClient,
  connected,
  onConnectScreen,
  notify,
}) => {
  const [slots, setSlots] = useState<UiGifSlot[]>([EMPTY_SLOT(), EMPTY_SLOT(), EMPTY_SLOT()]);
  const [now, setNow] = useState(() => new Date());
  const [syncingTime, setSyncingTime] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<ScreenUploadProgress | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const previewUrlsRef = useRef<Array<string | null>>([null, null, null]);
  const sourceFilesRef = useRef<Array<File | null>>([null, null, null]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    loadStoredGifSlots()
      .then((stored) => {
        if (!active) return;
        setSlots(
          stored.map((item, idx) => {
            if (!item) return EMPTY_SLOT();
            const url = URL.createObjectURL(
              new Blob([new Uint8Array(item.prepared.bytes)], { type: 'image/gif' }),
            );
            previewUrlsRef.current[idx] = url;
            return {
              name: item.name,
              fitMode: item.fitMode,
              prepared: item.prepared,
              previewUrl: url,
              state: 'ready',
              progress: 100,
            };
          }),
        );
      })
      .catch(() => undefined);

    return () => {
      active = false;
      previewUrlsRef.current.forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const updateSlot = (idx: number, next: UiGifSlot) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? next : s)));
  };

  const processFileIntoSlot = async (idx: number, file: File, fitMode: ResizeFitMode) => {
    sourceFilesRef.current[idx] = file;
    const oldUrl = previewUrlsRef.current[idx];
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
      previewUrlsRef.current[idx] = null;
    }

    updateSlot(idx, {
      name: file.name,
      fitMode,
      prepared: null,
      previewUrl: null,
      state: 'preparing',
      progress: 0,
    });

    try {
      const prepared = await prepareMediaForScreen(file, fitMode, (pct) => {
        setSlots((prev) =>
          prev.map((s, i) => (i === idx && s.state === 'preparing' ? { ...s, progress: pct } : s)),
        );
      });
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(prepared.bytes)], { type: 'image/gif' }),
      );
      previewUrlsRef.current[idx] = url;
      const readySlot: UiGifSlot = {
        name: file.name,
        fitMode,
        prepared,
        previewUrl: url,
        state: 'ready',
        progress: 100,
      };
      updateSlot(idx, readySlot);
      await saveStoredGifSlot(idx, { name: file.name, fitMode, prepared });
    } catch (err) {
      updateSlot(idx, {
        ...EMPTY_SLOT(),
        name: file.name,
        fitMode,
        state: 'error',
        error: err instanceof Error ? err.message : 'Failed to process GIF/image.',
      });
    }
  };

  const handleClearSlot = async (idx: number) => {
    sourceFilesRef.current[idx] = null;
    const oldUrl = previewUrlsRef.current[idx];
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
      previewUrlsRef.current[idx] = null;
    }
    updateSlot(idx, EMPTY_SLOT());
    await saveStoredGifSlot(idx, null);
  };

  const handleSyncTime = async () => {
    if (!screenClient || !connected) {
      notify('error', 'Connect the MK21T_LCD screen first.');
      return;
    }
    setSyncingTime(true);
    try {
      await screenClient.syncTime(new Date());
      notify('success', 'Synchronized computer clock to keyboard LCD.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to sync time.');
    } finally {
      setSyncingTime(false);
    }
  };

  const readyGifs = useMemo(
    () => slots.map((s) => s.prepared?.bytes).filter((b): b is Uint8Array => !!b),
    [slots],
  );
  const totalBytes = readyGifs.reduce((sum, b) => sum + b.length, 0);
  const eraseBlocks = readyGifs.reduce((sum, b) => sum + Math.ceil(b.length / 65536), 0);
  const isUploading =
    uploadProgress !== null && uploadProgress.phase !== 'complete' && !uploadError;
  const isPreparing = slots.some((s) => s.state === 'preparing');

  const handleUpload = async () => {
    if (!screenClient || !connected || readyGifs.length === 0) return;
    setUploadError(null);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await screenClient.uploadGifs(readyGifs, {
        signal: controller.signal,
        onProgress: (p) => setUploadProgress(p),
      });
      notify('success', `Uploaded ${readyGifs.length} GIF(s) to MK21T_LCD.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Screen upload failed.';
      setUploadError(msg);
      notify('error', msg);
    } finally {
      abortRef.current = null;
    }
  };

  const phaseLabel = (() => {
    if (!uploadProgress) return '';
    switch (uploadProgress.phase) {
      case 'stopping':
        return 'Stopping current screen playback…';
      case 'erasing':
        return `Erasing ${eraseBlocks} flash block(s)…`;
      case 'uploading':
        return `Uploading GIF ${(uploadProgress.groupIndex ?? 0) + 1} / ${uploadProgress.groupCount} (${uploadProgress.percent}%)`;
      case 'verifying':
        return 'Verifying flash integrity…';
      case 'complete':
        return 'Upload complete!';
    }
  })();

  return (
    <div className="panel-stack">
      <div className="card screen-top-card">
        <div>
          <p className="eyebrow">
            Hangsheng MK21T_LCD · {SCREEN_WIDTH} × {SCREEN_HEIGHT}
          </p>
          <h2>Screen GIF & Clock</h2>
          <p className="muted-sub">
            Select up to 3 GIFs or images (auto-converted to {SCREEN_WIDTH}×{SCREEN_HEIGHT} GIF89a)
            and upload them together. Requires wired mode with the LCD switched ON.
          </p>
        </div>

        <div className="screen-clock-box">
          <div className="clock-readout">
            <time>{now.toLocaleTimeString([], { hour12: false })}</time>
            <span>
              {now.toISOString().slice(0, 10)} ·{' '}
              {now.toLocaleDateString([], { weekday: 'short' })}
            </span>
          </div>
          <div className="toolbar-actions">
            {!connected && (
              <button type="button" className="btn btn-secondary" onClick={() => void onConnectScreen()}>
                Connect Screen
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              disabled={!connected || syncingTime || isUploading}
              onClick={() => void handleSyncTime()}
            >
              <Clock size={15} />
              {syncingTime ? 'Syncing…' : 'Sync Device Time'}
            </button>
          </div>
        </div>
      </div>

      <div className="gif-grid">
        {slots.map((slot, idx) => (
          <article key={idx} className="card gif-card">
            <div className="card-header-row">
              <strong>GIF Slot {idx + 1}</strong>
              <span className={`badge badge--${slot.state}`}>{slot.state}</span>
            </div>

            <div className="gif-preview-frame">
              {slot.previewUrl ? (
                <img
                  src={slot.previewUrl}
                  width={SCREEN_WIDTH}
                  height={SCREEN_HEIGHT}
                  alt={`GIF slot ${idx + 1} preview`}
                />
              ) : (
                <div className="gif-preview-empty">
                  {slot.state === 'preparing'
                    ? `Resizing & quantizing… ${slot.progress}%`
                    : `${SCREEN_WIDTH} × ${SCREEN_HEIGHT} preview`}
                </div>
              )}
            </div>

            <div className="gif-meta">
              <div className="gif-filename" title={slot.name}>
                {slot.name || 'No file selected'}
              </div>
              <small>
                {slot.prepared
                  ? `${slot.prepared.frameCount} frame(s) · ${(slot.prepared.durationMs / 1000).toFixed(1)}s · ${formatBytes(slot.prepared.bytes.length)}`
                  : 'Accepts .gif, .png, .jpg, .webp'}
              </small>
            </div>

            {slot.error && <div className="banner banner--error">{slot.error}</div>}

            <div className="gif-actions">
              <label className={`btn btn-secondary ${isUploading ? 'btn--disabled' : ''}`}>
                <ImagePlus size={15} />
                {slot.name ? 'Replace' : 'Select File'}
                <input
                  type="file"
                  accept="image/gif,.gif,image/png,image/jpeg,image/webp"
                  hidden
                  disabled={isUploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void processFileIntoSlot(idx, f, slot.fitMode);
                  }}
                />
              </label>

              <select
                className="select-input select-input--compact"
                value={slot.fitMode}
                disabled={isUploading}
                title="Resize fit mode"
                onChange={(e) => {
                  const nextFit = e.target.value as ResizeFitMode;
                  const srcFile = sourceFilesRef.current[idx];
                  if (srcFile) {
                    void processFileIntoSlot(idx, srcFile, nextFit);
                  } else {
                    updateSlot(idx, { ...slot, fitMode: nextFit });
                  }
                }}
              >
                <option value="cover">Cover</option>
                <option value="contain">Contain</option>
                <option value="stretch">Stretch</option>
              </select>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={!slot.name || isUploading}
                onClick={() => void handleClearSlot(idx)}
                title="Remove GIF"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="card">
        <div className="card-header-row">
          <div>
            <strong>Upload to MK21T_LCD</strong>
            <p className="muted-sub">
              {readyGifs.length > 0
                ? `${readyGifs.length} GIF(s) ready · Total ${formatBytes(totalBytes)} (${eraseBlocks} × 64KB flash blocks). Uploading replaces all slots on the keyboard.`
                : 'Select at least 1 GIF to enable upload.'}
            </p>
          </div>
          <div className="toolbar-actions">
            {isUploading && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => abortRef.current?.abort()}
              >
                <X size={15} />
                Cancel
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              disabled={!connected || readyGifs.length === 0 || isUploading || isPreparing}
              onClick={() => void handleUpload()}
            >
              <Upload size={15} />
              {isUploading ? 'Uploading…' : 'Upload to Device'}
            </button>
          </div>
        </div>

        {uploadProgress && (
          <div className="progress-area">
            <div className="control-label">
              <span>{phaseLabel}</span>
              <strong>{uploadProgress.percent}%</strong>
            </div>
            <progress
              max={100}
              value={uploadProgress.phase === 'erasing' ? undefined : uploadProgress.percent}
            />
          </div>
        )}

        {uploadError && <div className="banner banner--error">{uploadError}</div>}
      </div>
    </div>
  );
};
