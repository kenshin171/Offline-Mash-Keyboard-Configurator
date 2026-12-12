import { KEYBOARD_PID, KEYBOARD_VID, VIA_USAGE, VIA_USAGE_PAGE } from '../data/m96Layout';
import { keycodeStringToByte, BASIC_KEYCODES } from '../data/keycodes';

export const VIA_CMD = {
  GET_PROTOCOL_VERSION: 1,
  GET_KEYBOARD_VALUE: 2,
  SET_KEYBOARD_VALUE: 3,
  DYNAMIC_KEYMAP_GET_KEYCODE: 4,
  DYNAMIC_KEYMAP_SET_KEYCODE: 5,
  CUSTOM_MENU_SET_VALUE: 7,
  CUSTOM_MENU_GET_VALUE: 8,
  CUSTOM_MENU_SAVE: 9,
  EEPROM_RESET: 10,
  BOOTLOADER_JUMP: 11,
  DYNAMIC_KEYMAP_MACRO_GET_COUNT: 12,
  DYNAMIC_KEYMAP_MACRO_GET_BUFFER_SIZE: 13,
  DYNAMIC_KEYMAP_MACRO_GET_BUFFER: 14,
  DYNAMIC_KEYMAP_MACRO_SET_BUFFER: 15,
  DYNAMIC_KEYMAP_MACRO_RESET: 16,
  DYNAMIC_KEYMAP_GET_LAYER_COUNT: 17,
  DYNAMIC_KEYMAP_GET_BUFFER: 18,
  DYNAMIC_KEYMAP_SET_BUFFER: 19,
  DYNAMIC_KEYMAP_GET_ENCODER: 20,
  DYNAMIC_KEYMAP_SET_ENCODER: 21,
} as const;

export const VIA_KEYBOARD_VALUE = {
  UPTIME: 1,
  LAYOUT_OPTIONS: 2,
  SWITCH_MATRIX_STATE: 3,
  FIRMWARE_VERSION: 4,
  DEVICE_INDICATION: 5,
} as const;

export interface MacroAction {
  action: 'keydown' | 'keyup';
  code: string;
  delay: number;
}

export interface MacroSlot {
  id: number;
  list: MacroAction[];
}

export interface KeyColorEntry {
  row: number;
  col: number;
  hue: number;
  sat: number;
}

const REVERSE_BASIC_BYTE: Map<number, string> = new Map(
  Object.entries(BASIC_KEYCODES).map(([k, v]) => [v, k]),
);

const toU16Bytes = (val: number): [number, number] => [(val >> 8) & 0xff, val & 0xff];
const fromU16Bytes = (hi: number, lo: number): number => ((hi & 0xff) << 8) | (lo & 0xff);

export function hsvBytesToHex(hueByte: number, satByte: number, active = true): string {
  if (!active || (hueByte === 0 && satByte === 0)) {
    return '#000000';
  }
  const h = (hueByte / 255) * 360;
  const s = satByte / 255;
  const v = 1;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsvBytes(hex: string): { hue: number; sat: number; val: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { hue: 0, sat: 0, val: 0 };
  }
  const r = Number.parseInt(full.slice(0, 2), 16) / 255;
  const g = Number.parseInt(full.slice(2, 4), 16) / 255;
  const b = Number.parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return {
    hue: Math.round((h / 360) * 255),
    sat: Math.round(s * 255),
    val: Math.round(max * 255),
  };
}

export function encodeMacrosToViaBytes(
  slots: MacroSlot[],
  slotCount: number,
  protocolVersion = 12,
): number[] {
  if (slots.length !== slotCount) {
    throw new Error(`Expected ${slotCount} macro slots, got ${slots.length}.`);
  }
  const out: number[] = [];
  for (const slot of slots) {
    for (const item of slot.list) {
      if (item.action !== 'keydown' && item.action !== 'keyup') {
        throw new Error(`Unsupported macro action "${item.action}".`);
      }
      const kc = keycodeStringToByte(item.code, protocolVersion);
      if (!Number.isInteger(kc) || kc <= 0 || kc > 255) {
        throw new Error(`Macro contains unsupported keycode "${item.code}".`);
      }
      out.push(1, item.action === 'keydown' ? 2 : 3, kc);
      const delay = item.delay ?? 0;
      if (!Number.isSafeInteger(delay) || delay < 0) {
        throw new Error('Macro delay must be a non-negative integer.');
      }
      if (delay > 0) {
        const digits = Array.from(String(delay), (ch) => ch.charCodeAt(0));
        out.push(1, 4, ...digits, 124); // '|' = 124
      }
    }
    out.push(0);
  }
  return out;
}

export function decodeViaBytesToMacros(bytes: number[], slotCount: number): MacroSlot[] {
  const slots: MacroSlot[] = Array.from({ length: slotCount }, (_, id) => ({
    id,
    list: [],
  }));

  let slotIdx = 0;
  let i = 0;
  while (i < bytes.length && slotIdx < slotCount) {
    const b = bytes[i];
    if (b === 0) {
      slotIdx += 1;
      i += 1;
      continue;
    }

    if (b === 1) {
      const sub = bytes[i + 1];
      if (sub === 1 || sub === 2 || sub === 3) {
        const kc = bytes[i + 2] ?? 0;
        const code = REVERSE_BASIC_BYTE.get(kc) ?? `0x${kc.toString(16)}`;
        if (sub === 1) {
          // Tap: expand into keydown + keyup
          slots[slotIdx].list.push({ action: 'keydown', code, delay: 0 });
          slots[slotIdx].list.push({ action: 'keyup', code, delay: 0 });
        } else {
          slots[slotIdx].list.push({
            action: sub === 2 ? 'keydown' : 'keyup',
            code,
            delay: 0,
          });
        }
        i += 3;
        continue;
      }

      if (sub === 4) {
        let j = i + 2;
        let digits = '';
        while (j < bytes.length && bytes[j] !== 124 && bytes[j] !== 0) {
          digits += String.fromCharCode(bytes[j]);
          j += 1;
        }
        const delay = Number.parseInt(digits, 10);
        const list = slots[slotIdx].list;
        if (list.length > 0 && Number.isFinite(delay) && delay >= 0) {
          list[list.length - 1].delay += delay;
        }
        i = bytes[j] === 124 ? j + 1 : j;
        continue;
      }
    }

    // Legacy raw ASCII / keycode byte fallback
    const fallbackCode = REVERSE_BASIC_BYTE.get(b);
    if (fallbackCode) {
      slots[slotIdx].list.push({ action: 'keydown', code: fallbackCode, delay: 0 });
      slots[slotIdx].list.push({ action: 'keyup', code: fallbackCode, delay: 0 });
    }
    i += 1;
  }

  return slots;
}

export function isViaKeyboardDevice(device: HIDDevice): boolean {
  const matchesViaCollection = (cols: HIDCollectionInfo[] | undefined): boolean =>
    (cols ?? []).some(
      (c) =>
        (c.usagePage === VIA_USAGE_PAGE && c.usage === VIA_USAGE) ||
        matchesViaCollection(c.children),
    );
  return matchesViaCollection(device.collections);
}

export async function findOrRequestKeyboardDevice(forcePicker = false): Promise<HIDDevice> {
  const hid = navigator.hid;
  if (!hid) {
    throw new Error('WebHID is unavailable in this environment.');
  }

  const existing = (await hid.getDevices()).filter(isViaKeyboardDevice);
  const preferredExisting =
    existing.find((d) => d.vendorId === KEYBOARD_VID && d.productId === KEYBOARD_PID) ??
    existing[0];

  if (!forcePicker && preferredExisting) {
    return preferredExisting;
  }

  const picked = (
    await hid.requestDevice({
      filters: [{ usagePage: VIA_USAGE_PAGE, usage: VIA_USAGE }],
    })
  ).filter(isViaKeyboardDevice);

  if (picked.length === 0) {
    throw new Error('No compatible VIA keyboard interface selected.');
  }
  return (
    picked.find((d) => d.vendorId === KEYBOARD_VID && d.productId === KEYBOARD_PID) ?? picked[0]
  );
}

interface PendingCommand {
  matcher: (data: Uint8Array) => boolean;
  resolve: (data: Uint8Array) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class ViaKeyboardClient {
  readonly device: HIDDevice;
  private queue: Array<() => Promise<void>> = [];
  private flushing = false;
  private pending: PendingCommand | null = null;
  private disposed = false;
  private disposeListeners = new Set<(err?: Error) => void>();

  constructor(device: HIDDevice) {
    this.device = device;
    this.device.addEventListener('inputreport', this.onInputReport);
    navigator.hid?.addEventListener('disconnect', this.onHidDisconnect);
  }

  get connected(): boolean {
    return !this.disposed && this.device.opened;
  }

  onDisconnect(cb: (err?: Error) => void): () => void {
    this.disposeListeners.add(cb);
    return () => this.disposeListeners.delete(cb);
  }

  async open(): Promise<void> {
    if (this.disposed) throw new Error('Keyboard client has been disconnected.');
    if (!this.device.opened) {
      await this.device.open();
    }
  }

  async dispose(closeDevice = true): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    const err = new Error('Keyboard disconnected.');
    this.device.removeEventListener('inputreport', this.onInputReport);
    navigator.hid?.removeEventListener('disconnect', this.onHidDisconnect);
    if (this.pending) {
      clearTimeout(this.pending.timer);
      this.pending.reject(err);
      this.pending = null;
    }
    for (const cb of this.disposeListeners) {
      try {
        cb(err);
      } catch {
        // ignore listener failures
      }
    }
    this.disposeListeners.clear();
    if (closeDevice && this.device.opened) {
      await this.device.close().catch(() => undefined);
    }
  }

  private onHidDisconnect = (ev: HIDConnectionEvent): void => {
    if (ev.device === this.device) {
      void this.dispose(false);
    }
  };

  private onInputReport = (ev: HIDInputReportEvent): void => {
    if (!this.pending || ev.device !== this.device) return;
    const data = new Uint8Array(ev.data.buffer, ev.data.byteOffset, ev.data.byteLength);
    if (this.pending.matcher(data)) {
      const current = this.pending;
      this.pending = null;
      clearTimeout(current.timer);
      current.resolve(data);
    }
  };

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    if (this.disposed) {
      return Promise.reject(new Error('Keyboard is disconnected.'));
    }
    return new Promise<T>((resolve, reject) => {
      this.queue.push(async () => {
        try {
          resolve(await task());
        } catch (err) {
          reject(err instanceof Error ? err : new Error(String(err)));
        }
      });
      if (!this.flushing) {
        void this.flush();
      }
    });
  }

  private async flush(): Promise<void> {
    if (this.flushing) return;
    this.flushing = true;
    try {
      while (this.queue.length > 0 && !this.disposed) {
        const next = this.queue.shift();
        if (next) await next();
      }
    } finally {
      this.flushing = false;
    }
  }

  private async rawCommand(cmd: number, args: number[] = [], timeoutMs = 5000): Promise<Uint8Array> {
    const payload = new Uint8Array(32);
    if (1 + args.length > 32) {
      throw new Error('VIA HID command exceeds 32 bytes.');
    }
    payload[0] = cmd;
    for (let i = 0; i < args.length; i += 1) {
      payload[1 + i] = args[i] & 0xff;
    }

    const expectedPrefixLen = 1 + args.length;
    await this.open();

    return new Promise<Uint8Array>((resolve, reject) => {
      if (this.pending) {
        reject(new Error('Concurrent VIA HID command is not allowed.'));
        return;
      }

      const timer = setTimeout(() => {
        if (this.pending?.timer === timer) {
          this.pending = null;
          reject(new Error(`VIA HID command 0x${cmd.toString(16)} timed out.`));
        }
      }, timeoutMs);

      this.pending = {
        timer,
        matcher: (resp) => {
          if (resp.length < expectedPrefixLen) return false;
          for (let i = 0; i < expectedPrefixLen; i += 1) {
            if (resp[i] !== payload[i]) return false;
          }
          return true;
        },
        resolve,
        reject,
      };

      this.device.sendReport(0, payload).catch((err) => {
        if (this.pending?.timer === timer) {
          this.pending = null;
          clearTimeout(timer);
          reject(err instanceof Error ? err : new Error(String(err)));
        }
      });
    });
  }

  hidCommand(cmd: number, args: number[] = [], timeoutMs = 5000): Promise<Uint8Array> {
    return this.enqueue(() => this.rawCommand(cmd, args, timeoutMs));
  }

  async getProtocolVersion(): Promise<number> {
    try {
      const resp = await this.hidCommand(VIA_CMD.GET_PROTOCOL_VERSION);
      return fromU16Bytes(resp[1], resp[2]);
    } catch {
      return -1;
    }
  }

  async getKeyboardValue(valueId: number, args: number[] = [], length = 1): Promise<number[]> {
    const fullArgs = [valueId, ...args];
    const resp = await this.hidCommand(VIA_CMD.GET_KEYBOARD_VALUE, fullArgs);
    return Array.from(resp.slice(1 + fullArgs.length, 1 + fullArgs.length + length));
  }

  async getFirmwareVersion(): Promise<number | null> {
    try {
      const bytes = await this.getKeyboardValue(VIA_KEYBOARD_VALUE.FIRMWARE_VERSION, [], 4);
      if (bytes.length !== 4) return null;
      return bytes.reduce((acc, b) => acc * 256 + b, 0);
    } catch {
      return null;
    }
  }

  async getLayerCount(): Promise<number> {
    const ver = await this.getProtocolVersion();
    if (ver >= 8) {
      const resp = await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_GET_LAYER_COUNT);
      return resp[1] || 4;
    }
    return 4;
  }

  async getKey(layer: number, row: number, col: number): Promise<number> {
    const resp = await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_GET_KEYCODE, [layer, row, col]);
    return fromU16Bytes(resp[4], resp[5]);
  }

  async setKey(layer: number, row: number, col: number, keycode: number): Promise<number> {
    const resp = await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_SET_KEYCODE, [
      layer,
      row,
      col,
      ...toU16Bytes(keycode),
    ]);
    return fromU16Bytes(resp[4], resp[5]);
  }

  async readLayerMatrix(rows: number, cols: number, layer: number): Promise<number[]> {
    const ver = await this.getProtocolVersion();
    const totalKeys = rows * cols;
    if (ver >= 8) {
      const result: number[] = [];
      for (let i = 0; i < totalKeys; i += 14) {
        const count = Math.min(14, totalKeys - i);
        const offset = layer * totalKeys * 2 + i * 2;
        const resp = await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_GET_BUFFER, [
          ...toU16Bytes(offset),
          count * 2,
        ]);
        for (let k = 0; k < count; k += 1) {
          result.push(fromU16Bytes(resp[4 + k * 2], resp[4 + k * 2 + 1]));
        }
      }
      return result;
    }

    const keys: number[] = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        keys.push(await this.getKey(layer, r, c));
      }
    }
    return keys;
  }

  async writeRawMatrix(rows: number, cols: number, layersData: number[][]): Promise<void> {
    const ver = await this.getProtocolVersion();
    if (ver >= 8) {
      const flatBytes = layersData.flatMap((layer) => layer.flatMap((kc) => toU16Bytes(kc)));
      for (let offset = 0; offset < flatBytes.length; offset += 28) {
        const chunk = flatBytes.slice(offset, offset + 28);
        await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_SET_BUFFER, [
          ...toU16Bytes(offset),
          chunk.length,
          ...chunk,
        ]);
      }
      return;
    }

    for (let layer = 0; layer < layersData.length; layer += 1) {
      const layerKeys = layersData[layer];
      for (let idx = 0; idx < Math.min(layerKeys.length, rows * cols); idx += 1) {
        await this.setKey(layer, Math.floor(idx / cols), idx % cols, layerKeys[idx]);
      }
    }
  }

  async getEncoderValue(layer: number, encoderId: number, clockwise: boolean): Promise<number> {
    const resp = await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_GET_ENCODER, [
      layer,
      encoderId,
      clockwise ? 1 : 0,
    ]);
    return fromU16Bytes(resp[4], resp[5]);
  }

  async setEncoderValue(
    layer: number,
    encoderId: number,
    clockwise: boolean,
    keycode: number,
  ): Promise<void> {
    await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_SET_ENCODER, [
      layer,
      encoderId,
      clockwise ? 1 : 0,
      ...toU16Bytes(keycode),
    ]);
  }

  async getRGBMode(): Promise<number> {
    try {
      const resp = await this.hidCommand(VIA_CMD.CUSTOM_MENU_GET_VALUE, [3, 2]);
      return resp[3];
    } catch {
      const resp = await this.hidCommand(VIA_CMD.CUSTOM_MENU_GET_VALUE, [10]);
      return resp[2];
    }
  }

  async setRGBMode(mode: number): Promise<void> {
    await this.hidCommand(VIA_CMD.CUSTOM_MENU_SET_VALUE, [3, 2, mode]);
  }

  async getEffectBrightness(): Promise<number> {
    const resp = await this.hidCommand(VIA_CMD.CUSTOM_MENU_GET_VALUE, [3, 1]);
    return resp[3];
  }

  async setEffectBrightness(val: number): Promise<void> {
    await this.hidCommand(VIA_CMD.CUSTOM_MENU_SET_VALUE, [3, 1, val]);
  }

  async getEffectSpeed(): Promise<number> {
    const resp = await this.hidCommand(VIA_CMD.CUSTOM_MENU_GET_VALUE, [3, 3]);
    return resp[3];
  }

  async setEffectSpeed(val: number): Promise<void> {
    await this.hidCommand(VIA_CMD.CUSTOM_MENU_SET_VALUE, [3, 3, val]);
  }

  async getEffectColor(): Promise<{ hue: number; sat: number }> {
    const resp = await this.hidCommand(VIA_CMD.CUSTOM_MENU_GET_VALUE, [3, 4]);
    return { hue: resp[3] ?? 0, sat: resp[4] ?? 255 };
  }

  async setEffectColor(hueByte: number, satByte: number): Promise<void> {
    await this.hidCommand(VIA_CMD.CUSTOM_MENU_SET_VALUE, [3, 4, hueByte, satByte]);
  }

  async saveLighting(): Promise<void> {
    await this.hidCommand(VIA_CMD.CUSTOM_MENU_SAVE, [3]);
  }

  async getSleepTimeout(): Promise<number> {
    const resp = await this.hidCommand(VIA_CMD.CUSTOM_MENU_GET_VALUE, [0, 1]);
    return resp[3];
  }

  async setSleepTimeout(val: number): Promise<void> {
    await this.hidCommand(VIA_CMD.CUSTOM_MENU_SET_VALUE, [0, 1, val]);
  }

  // Exact hardware byte order: resp[6] = sat, resp[7] = hue
  async getKeyColor(row: number, col: number): Promise<KeyColorEntry> {
    const resp = await this.hidCommand(VIA_CMD.CUSTOM_MENU_GET_VALUE, [0, 3, 0, row, col]);
    return { row, col, sat: resp[6] ?? 0, hue: resp[7] ?? 0 };
  }

  async getKeyColors(rows: number, cols: number): Promise<KeyColorEntry[]> {
    const list: KeyColorEntry[] = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        list.push(await this.getKeyColor(r, c));
      }
    }
    return list;
  }

  // Exact hardware byte order: [0, 3, 0, row, col, satByte, hueByte]
  async setKeyColor(row: number, col: number, hueByte: number, satByte: number): Promise<void> {
    await this.hidCommand(VIA_CMD.CUSTOM_MENU_SET_VALUE, [0, 3, 0, row, col, satByte, hueByte]);
  }

  async saveKeyColor(): Promise<void> {
    await this.hidCommand(VIA_CMD.CUSTOM_MENU_SET_VALUE, [0, 2, 0]);
  }

  async resetEEPROM(): Promise<void> {
    await this.hidCommand(VIA_CMD.EEPROM_RESET);
  }

  async getMacroCount(): Promise<number> {
    const resp = await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_MACRO_GET_COUNT);
    return resp[1] || 16;
  }

  async getMacroBufferSize(): Promise<number> {
    const resp = await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_MACRO_GET_BUFFER_SIZE);
    return fromU16Bytes(resp[1], resp[2]);
  }

  async getMacroBytes(): Promise<number[]> {
    const total = await this.getMacroBufferSize();
    const out: number[] = [];
    for (let offset = 0; offset < total; offset += 28) {
      const len = Math.min(28, total - offset);
      const resp = await this.hidCommand(VIA_CMD.DYNAMIC_KEYMAP_MACRO_GET_BUFFER, [
        ...toU16Bytes(offset),
        len,
      ]);
      out.push(...resp.slice(4, 4 + len));
    }
    return out;
  }

  async setMacroBytes(bytes: number[]): Promise<void> {
    if (
      bytes.length === 0 ||
      bytes[bytes.length - 1] !== 0 ||
      bytes.some((b) => !Number.isInteger(b) || b < 0 || b > 255)
    ) {
      throw new Error('Invalid macro buffer format.');
    }
    const copy = bytes.slice();
    await this.enqueue(async () => {
      const sizeResp = await this.rawCommand(VIA_CMD.DYNAMIC_KEYMAP_MACRO_GET_BUFFER_SIZE);
      const bufSize = fromU16Bytes(sizeResp[1], sizeResp[2]);
      if (bufSize < 1 || copy.length > bufSize) {
        throw new Error(`Macro size (${copy.length}) exceeds device buffer (${bufSize}).`);
      }
      const lastAddr = bufSize - 1;
      const lastAddrBytes = toU16Bytes(lastAddr);

      await this.rawCommand(VIA_CMD.DYNAMIC_KEYMAP_MACRO_RESET);
      await this.rawCommand(VIA_CMD.DYNAMIC_KEYMAP_MACRO_SET_BUFFER, [
        ...lastAddrBytes,
        1,
        255,
      ]);

      const limit = Math.min(copy.length, lastAddr);
      for (let offset = 0; offset < limit; offset += 28) {
        const chunk = copy.slice(offset, Math.min(offset + 28, limit));
        await this.rawCommand(VIA_CMD.DYNAMIC_KEYMAP_MACRO_SET_BUFFER, [
          ...toU16Bytes(offset),
          chunk.length,
          ...chunk,
        ]);
      }

      await this.rawCommand(VIA_CMD.DYNAMIC_KEYMAP_MACRO_SET_BUFFER, [...lastAddrBytes, 1, 0]);
    });
  }

  async jumpToBootloader(): Promise<void> {
    await this.enqueue(async () => {
      await this.open();
      const payload = new Uint8Array(32);
      payload[0] = VIA_CMD.BOOTLOADER_JUMP;
      await this.device.sendReport(0, payload);
    });
  }
}
