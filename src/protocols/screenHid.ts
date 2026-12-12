import { SCREEN_HEIGHT, SCREEN_PID, SCREEN_VID, SCREEN_WIDTH } from '../data/m96Layout';

export const SCREEN_REPORT_ID = 0x04;
export const SCREEN_PACKET_LENGTH = 65; // 1 byte Report ID + 64 bytes data

const SCREEN_ERROR_CODES: Record<number, string> = {
  225: 'Unsupported command',
  226: 'Dimension or parameter mismatch',
  227: 'Flash range error',
  228: 'Invalid device receive state',
  229: 'Data verification checksum error',
  230: 'Flash write error',
  231: 'Invalid resource format',
};

export function formatScreenDeviceError(code: number): Error {
  const hex = code.toString(16).padStart(2, '0').toUpperCase();
  const detail = SCREEN_ERROR_CODES[code] ?? 'Unknown device error';
  return new Error(`Screen device error 0x${hex}: ${detail}. Please reconnect and retry.`);
}

export function isHangshengScreenDevice(device: HIDDevice): boolean {
  if (device.vendorId !== SCREEN_VID || device.productId !== SCREEN_PID) {
    return false;
  }

  const hasReport4 = (cols: HIDCollectionInfo[] | undefined): boolean =>
    (cols ?? []).some(
      (col) =>
        (col.outputReports ?? []).some((rep) => {
          if (rep.reportId !== SCREEN_REPORT_ID) return false;
          const items = rep.items ?? [];
          const validItems = items.every(
            (item) =>
              Number.isInteger(item.reportSize) &&
              Number.isInteger(item.reportCount) &&
              item.reportSize > 0 &&
              item.reportCount > 0,
          );
          const totalBits = items.reduce(
            (sum, item) => sum + (item.reportSize ?? 0) * (item.reportCount ?? 0),
            0,
          );
          return validItems && totalBits === 512;
        }) || hasReport4(col.children),
    );

  return hasReport4(device.collections);
}

export function buildTimeSyncPacket(date: Date): Uint8Array {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new Error('Invalid date provided for time sync.');
  }
  const year = date.getFullYear();
  if (!Number.isInteger(year) || year < 0 || year > 65535) {
    throw new Error('Year must be between 0 and 65535.');
  }

  const pkt = new Uint8Array(SCREEN_PACKET_LENGTH);
  pkt.set([
    SCREEN_REPORT_ID,
    0x05,
    0x03,
    0x01,
    0x00,
    0x08,
    year & 0xff,
    (year >> 8) & 0xff,
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getDay(),
  ]);
  return pkt;
}

export function validateGifForScreen(bytes: Uint8Array, slotIndex = 0): void {
  const slotLabel = `GIF ${slotIndex + 1}`;
  if (bytes.length < 14) {
    throw new Error(`${slotLabel} is too small to be a valid GIF.`);
  }
  const header = String.fromCharCode(...Array.from(bytes.subarray(0, 6)));
  if (header !== 'GIF87a' && header !== 'GIF89a') {
    throw new Error(`${slotLabel} does not have a valid GIF87a/GIF89a header.`);
  }

  const u16 = (offset: number) => bytes[offset] | (bytes[offset + 1] << 8);
  const width = u16(6);
  const height = u16(8);
  if (width !== SCREEN_WIDTH || height !== SCREEN_HEIGHT) {
    throw new Error(
      `${slotLabel} must be ${SCREEN_WIDTH}x${SCREEN_HEIGHT}, got ${width}x${height}.`,
    );
  }

  let pos = 13;
  if (bytes[10] & 0x80) {
    pos += 3 * 2 ** ((bytes[10] & 0x07) + 1);
  }

  const skipSubBlocks = () => {
    while (true) {
      if (pos >= bytes.length) {
        throw new Error(`${slotLabel} is truncated inside a GIF data sub-block.`);
      }
      const len = bytes[pos++];
      if (len === 0) return;
      pos += len;
      if (pos > bytes.length) {
        throw new Error(`${slotLabel} is truncated past EOF.`);
      }
    }
  };

  let frameCount = 0;
  while (pos < bytes.length) {
    const marker = bytes[pos++];
    if (marker === 0x3b) {
      if (frameCount === 0 || pos !== bytes.length) {
        throw new Error(`${slotLabel} has an unexpected trailer or zero frames.`);
      }
      return;
    }
    if (marker === 0x21) {
      if (pos >= bytes.length) {
        throw new Error(`${slotLabel} extension block truncated.`);
      }
      pos += 1;
      skipSubBlocks();
    } else if (marker === 0x2c) {
      if (pos + 9 > bytes.length) {
        throw new Error(`${slotLabel} image descriptor truncated.`);
      }
      const left = u16(pos);
      const top = u16(pos + 2);
      const w = u16(pos + 4);
      const h = u16(pos + 6);
      if (w === 0 || h === 0 || left + w > SCREEN_WIDTH || top + h > SCREEN_HEIGHT) {
        throw new Error(`${slotLabel} frame bounds exceed ${SCREEN_WIDTH}x${SCREEN_HEIGHT}.`);
      }
      const packed = bytes[pos + 8];
      pos += 9;
      if (packed & 0x80) {
        pos += 3 * 2 ** ((packed & 0x07) + 1);
      }
      if (pos >= bytes.length || bytes[pos] < 2 || bytes[pos] > 8) {
        throw new Error(`${slotLabel} has invalid LZW minimum code size.`);
      }
      pos += 1;
      skipSubBlocks();
      frameCount += 1;
    } else {
      throw new Error(`${slotLabel} contains unknown GIF block 0x${marker.toString(16)}.`);
    }
  }

  throw new Error(`${slotLabel} is missing GIF trailer byte 0x3B.`);
}

export interface GifUploadPlan {
  gifs: Uint8Array[];
  eraseBlocks: number;
  blockCounts: number[];
  extended: boolean;
  totalBytes: number;
}

export function planGifUpload(gifs: Uint8Array[]): GifUploadPlan {
  if (gifs.length === 0 || gifs.length > 3) {
    throw new Error('Select between 1 and 3 GIFs.');
  }
  if (gifs.some((g) => !(g instanceof Uint8Array) || g.length === 0)) {
    throw new Error('GIF payload cannot be empty.');
  }

  const eraseBlocks = gifs.reduce((sum, g) => sum + Math.ceil(g.length / 65536), 0);
  if (eraseBlocks > 255) {
    throw new Error(
      `Total GIF size requires ${eraseBlocks} 64KB erase blocks, exceeding the protocol maximum of 255.`,
    );
  }
  if (eraseBlocks >= 225 && eraseBlocks <= 231) {
    throw new Error(
      `Total 64KB erase block count (${eraseBlocks}) collides with device ACK error codes (225-231). Please reduce GIF size slightly.`,
    );
  }

  const copied = gifs.map((g) => new Uint8Array(g));
  copied.forEach((g, idx) => validateGifForScreen(g, idx));

  const blockCounts = copied.map((g) => Math.ceil(g.length / 8192));
  if (blockCounts.some((c) => c > 65535)) {
    throw new Error('GIF exceeds 16-bit block index limit.');
  }

  return {
    gifs: copied,
    eraseBlocks,
    blockCounts,
    extended: blockCounts.some((c) => c > 255),
    totalBytes: copied.reduce((sum, g) => sum + g.length, 0),
  };
}

function makeScreenPacket(cmd: number, subCmd: number): Uint8Array {
  const pkt = new Uint8Array(SCREEN_PACKET_LENGTH);
  pkt[0] = SCREEN_REPORT_ID;
  pkt[1] = cmd;
  pkt[2] = subCmd;
  return pkt;
}

export function buildErasePlanPacket(plan: GifUploadPlan): Uint8Array {
  const pkt = makeScreenPacket(0x07, 0x01);
  pkt[3] = plan.eraseBlocks;
  pkt[4] = plan.gifs.length;
  const view = new DataView(pkt.buffer);
  plan.gifs.forEach((g, idx) => {
    view.setUint32(5 + idx * 4, g.length, true);
  });
  return pkt;
}

export function buildGifDataPacket(
  chunk: Uint8Array,
  gifIdx: number,
  gifCount: number,
  blockIdx: number,
  pktIdx: number,
  extended: boolean,
): Uint8Array {
  const maxPayload = extended ? 56 : 57;
  if (chunk.length === 0 || chunk.length > maxPayload) {
    throw new Error(`Invalid GIF chunk size ${chunk.length} (max ${maxPayload}).`);
  }
  const pkt = makeScreenPacket(0x04, gifIdx);
  pkt[3] = pktIdx & 0xff;
  pkt[4] = gifCount | (extended ? 0x80 : 0);
  pkt[5] = blockIdx & 0xff;
  if (extended) {
    pkt[6] = (blockIdx >> 8) & 0xff;
    pkt[7] = chunk.length;
    pkt.set(chunk, 8);
  } else {
    pkt[6] = chunk.length;
    pkt.set(chunk, 7);
  }
  return pkt;
}

export type ScreenUploadPhase =
  | 'stopping'
  | 'erasing'
  | 'uploading'
  | 'verifying'
  | 'complete';

export interface ScreenUploadProgress {
  phase: ScreenUploadPhase;
  percent: number;
  groupIndex?: number;
  groupCount: number;
}

export async function connectScreenDevice(forcePicker = false): Promise<HIDDevice> {
  const hid = navigator.hid;
  if (!hid) {
    throw new Error('WebHID is unavailable in this environment.');
  }

  const permitted = (await hid.getDevices()).filter(isHangshengScreenDevice);
  if (!forcePicker && permitted.length > 0) {
    return permitted[0];
  }

  // Electron select-hid-device picks one interface at a time when multiple collections share
  // VID:PID 2e3c:af05. If the picked interface is not Report ID 0x04, exclude it and retry.
  const excluded: string[] = [];
  await window.mashDesktop?.setExcludedHidIds([]);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const selected = await hid.requestDevice({
      filters: [{ vendorId: SCREEN_VID, productId: SCREEN_PID }],
    });
    if (selected.length === 0) {
      break;
    }
    const valid = selected.find(isHangshengScreenDevice);
    if (valid) {
      await window.mashDesktop?.setExcludedHidIds([]);
      return valid;
    }
    if (!window.mashDesktop) {
      throw new Error(
        'Selected HID interface does not support Report ID 0x04 (64B). Please choose the screen interface.',
      );
    }
    const maybeWithId = selected[0] as HIDDevice & { deviceId?: string };
    if (maybeWithId.deviceId) {
      excluded.push(maybeWithId.deviceId);
    } else {
      excluded.push(`attempt-${attempt}`);
    }
    await window.mashDesktop.setExcludedHidIds(excluded);
  }

  await window.mashDesktop?.setExcludedHidIds([]);
  throw new Error(
    'Could not find the Hangsheng MK21T_LCD Report ID 0x04 interface (2e3c:af05). Make sure the keyboard is in wired mode with the LCD switched ON.',
  );
}

export class ScreenHidClient {
  readonly device: HIDDevice;
  private disposed = false;
  private busy = false;
  private disconnectListeners = new Set<(err?: Error) => void>();
  private activeAbort: AbortController | null = null;
  private pendingReject: ((err: Error) => void) | null = null;

  constructor(device: HIDDevice) {
    if (!isHangshengScreenDevice(device)) {
      throw new Error('Device is not a compatible MK21T_LCD Report ID 0x04 screen interface.');
    }
    this.device = device;
    navigator.hid?.addEventListener('disconnect', this.onHidDisconnect);
  }

  get connected(): boolean {
    return !this.disposed && this.device.opened;
  }

  onDisconnect(cb: (err?: Error) => void): () => void {
    this.disconnectListeners.add(cb);
    return () => this.disconnectListeners.delete(cb);
  }

  async open(): Promise<void> {
    if (this.disposed) throw new Error('Screen device is disconnected.');
    if (!this.device.opened) {
      await this.device.open();
    }
  }

  async dispose(closeDevice = true): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    const err = new Error('Screen device disconnected.');
    navigator.hid?.removeEventListener('disconnect', this.onHidDisconnect);
    this.activeAbort?.abort(err);
    this.pendingReject?.(err);
    this.pendingReject = null;
    for (const cb of this.disconnectListeners) {
      try {
        cb(err);
      } catch {
        // ignore listener failures
      }
    }
    this.disconnectListeners.clear();
    if (closeDevice && this.device.opened) {
      await this.device.close().catch(() => undefined);
    }
  }

  private onHidDisconnect = (ev: HIDConnectionEvent): void => {
    if (ev.device === this.device) {
      void this.dispose(false);
    }
  };

  private async runExclusive<T>(
    fn: (signal: AbortSignal) => Promise<T>,
    externalSignal?: AbortSignal,
  ): Promise<T> {
    if (externalSignal?.aborted) {
      throw new Error('Screen operation cancelled.');
    }
    if (this.busy) {
      throw new Error('Another screen operation is already in progress.');
    }
    await this.open();
    this.busy = true;
    const controller = new AbortController();
    this.activeAbort = controller;
    const onExternalAbort = () => controller.abort(new Error('Screen operation cancelled.'));
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
    try {
      return await fn(controller.signal);
    } finally {
      externalSignal?.removeEventListener('abort', onExternalAbort);
      this.activeAbort = null;
      this.busy = false;
    }
  }

  private performPacket(
    packet: Uint8Array,
    matcher: ((resp: Uint8Array) => boolean) | null,
    options: { signal?: AbortSignal; timeoutMs: number; label: string },
  ): Promise<Uint8Array | undefined> {
    if (packet.length !== SCREEN_PACKET_LENGTH || packet[0] !== SCREEN_REPORT_ID) {
      return Promise.reject(new Error('Screen packet must be 65 bytes starting with Report ID 0x04.'));
    }
    if (options.signal?.aborted) {
      return Promise.reject(new Error(`${options.label} cancelled.`));
    }

    const payload = new Uint8Array(packet.subarray(1));

    return new Promise((resolve, reject) => {
      let settled = false;
      let sent = false;
      let matchedResp: Uint8Array | undefined;

      const cleanup = () => {
        clearTimeout(timer);
        this.device.removeEventListener('inputreport', onReport);
        options.signal?.removeEventListener('abort', onAbort);
        if (this.pendingReject === fail) {
          this.pendingReject = null;
        }
      };

      const fail = (err: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      };

      const tryComplete = () => {
        if (!settled && sent && (!matcher || matchedResp)) {
          settled = true;
          cleanup();
          resolve(matchedResp);
        }
      };

      const onAbort = () => fail(new Error(`${options.label} cancelled.`));

      const onReport = (ev: HIDInputReportEvent) => {
        if (settled || ev.device !== this.device || ev.reportId !== SCREEN_REPORT_ID || !matcher) {
          return;
        }
        const full = new Uint8Array(ev.data.byteLength + 1);
        full[0] = ev.reportId;
        full.set(new Uint8Array(ev.data.buffer, ev.data.byteOffset, ev.data.byteLength), 1);
        try {
          if (matcher(full)) {
            matchedResp = full;
            tryComplete();
          }
        } catch (err) {
          fail(err instanceof Error ? err : new Error(String(err)));
        }
      };

      const timer = setTimeout(() => {
        fail(new Error(`${options.label} timed out after ${options.timeoutMs}ms.`));
      }, options.timeoutMs);

      this.pendingReject = fail;
      this.device.addEventListener('inputreport', onReport);
      options.signal?.addEventListener('abort', onAbort, { once: true });

      this.device
        .sendReport(SCREEN_REPORT_ID, payload)
        .then(() => {
          sent = true;
          tryComplete();
        })
        .catch((err) => {
          fail(
            new Error(
              `${options.label} failed: ${err instanceof Error ? err.message : String(err)}`,
            ),
          );
        });
    });
  }

  async syncTime(date = new Date(), signal?: AbortSignal): Promise<void> {
    await this.runExclusive(async (internalSignal) => {
      const packet = buildTimeSyncPacket(date);
      await this.performPacket(packet, null, {
        signal: internalSignal,
        timeoutMs: 5000,
        label: 'Sync device time',
      });
    }, signal);
  }

  async uploadGifs(
    gifs: Uint8Array[],
    options: {
      onProgress?: (progress: ScreenUploadProgress) => void;
      signal?: AbortSignal;
    } = {},
  ): Promise<void> {
    await this.runExclusive(async (signal) => {
      const plan = planGifUpload(gifs);
      const groupCount = plan.gifs.length;
      const emit = (phase: ScreenUploadPhase, percent: number, groupIndex?: number) => {
        options.onProgress?.({ phase, percent, groupIndex, groupCount });
      };

      emit('stopping', 0);
      await this.performPacket(
        makeScreenPacket(0x25, 0x05),
        (resp) => {
          if (resp.length < 4 || resp[0] !== 4 || resp[1] !== 37 || resp[2] !== 5) return false;
          if (resp[3] !== 0) throw formatScreenDeviceError(resp[3]);
          if (resp.length < 12) return false;
          const view = new DataView(resp.buffer, resp.byteOffset, resp.byteLength);
          return view.getUint32(4, true) === 0 && view.getUint32(8, true) === 0;
        },
        { signal, timeoutMs: 3000, label: 'Stop screen playback' },
      );

      emit('erasing', 0);
      await this.performPacket(
        buildErasePlanPacket(plan),
        (resp) => {
          if (resp.length < 4 || resp[0] !== 4 || resp[1] !== 7 || resp[2] !== 1) return false;
          if (SCREEN_ERROR_CODES[resp[3]]) throw formatScreenDeviceError(resp[3]);
          return resp.length >= 5 && resp[3] === plan.eraseBlocks && resp[4] === groupCount;
        },
        {
          signal,
          timeoutMs: Math.max(30000, 16000 * plan.eraseBlocks),
          label: 'Erase screen flash',
        },
      );

      emit('uploading', 0, 0);
      const maxChunk = plan.extended ? 56 : 57;
      let uploadedBytes = 0;

      for (let gifIdx = 0; gifIdx < groupCount; gifIdx += 1) {
        const gif = plan.gifs[gifIdx];
        for (let blockIdx = 0; blockIdx < plan.blockCounts[gifIdx]; blockIdx += 1) {
          if (signal.aborted) throw new Error('Upload cancelled.');
          const block = gif.subarray(blockIdx * 8192, Math.min((blockIdx + 1) * 8192, gif.length));

          for (let offset = 0, pktIdx = 0; offset < block.length; offset += maxChunk, pktIdx += 1) {
            const chunk = block.subarray(offset, Math.min(offset + maxChunk, block.length));
            const pkt = buildGifDataPacket(
              chunk,
              gifIdx,
              groupCount,
              blockIdx,
              pktIdx,
              plan.extended,
            );
            const isLastPacketInBlock = offset + chunk.length === block.length;

            if (isLastPacketInBlock) {
              await this.performPacket(
                pkt,
                (resp) => {
                  if (
                    resp.length < 4 ||
                    resp[0] !== 4 ||
                    resp[1] !== 4 ||
                    resp[2] !== 2 ||
                    resp.length < (plan.extended ? 7 : 6)
                  ) {
                    return false;
                  }
                  const respBlock = resp[5] | (plan.extended ? resp[6] << 8 : 0);
                  if (resp[4] !== gifIdx || respBlock !== blockIdx) return false;
                  if (resp[3] !== 0) throw formatScreenDeviceError(resp[3]);
                  return true;
                },
                {
                  signal,
                  timeoutMs: 10000,
                  label: `GIF ${gifIdx + 1} block ${blockIdx + 1}`,
                },
              );
            } else {
              await this.performPacket(pkt, null, {
                signal,
                timeoutMs: 5000,
                label: `GIF ${gifIdx + 1} packet`,
              });
            }
          }

          uploadedBytes += block.length;
          emit(
            'uploading',
            Math.min(99, Math.floor((99 * uploadedBytes) / plan.totalBytes)),
            gifIdx,
          );
        }
      }

      emit('verifying', 99);
      await this.performPacket(
        makeScreenPacket(0x07, 0x00),
        (resp) => {
          if (resp.length < 4 || resp[0] !== 4 || resp[1] !== 7 || resp[2] !== 0) return false;
          if (resp[3] !== 0) throw formatScreenDeviceError(resp[3]);
          return true;
        },
        { signal, timeoutMs: 10000, label: 'Verify screen GIFs' },
      );

      emit('complete', 100);
    }, options.signal);
  }
}
