import { KEYBOARD_DFU_PID, KEYBOARD_VID } from '../data/m96Layout';

export const DFU_CMD = {
  GET_INFO: 1,
  ERASE: 94,
  WRITE_PAGE: 106,
  READ: 114,
  RESET: 131,
} as const;

export interface ParsedFirmwareImage {
  baseAddress: number;
  data: Uint8Array;
}

export interface DfuDeviceInfo {
  bootVer: number;
  chipId: number;
  flashSize: number;
  sramSize: number;
}

export function parseIntelHex(hexText: string): ParsedFirmwareImage {
  const lines = hexText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    throw new Error('Intel HEX file is empty.');
  }

  let upperAddr = 0;
  let minAddr = Number.POSITIVE_INFINITY;
  let maxAddr = 0;
  let sawEof = false;
  const segments: Array<{ addr: number; bytes: Uint8Array }> = [];

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const line = lines[lineIdx];
    if (!line.startsWith(':')) {
      throw new Error(`Invalid Intel HEX line ${lineIdx + 1}: missing ':' prefix.`);
    }
    const rawHex = line.slice(1);
    if (rawHex.length < 10 || rawHex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(rawHex)) {
      throw new Error(`Malformed Intel HEX record at line ${lineIdx + 1}.`);
    }

    const record = new Uint8Array(rawHex.length / 2);
    let checksumSum = 0;
    for (let i = 0; i < record.length; i += 1) {
      const byte = Number.parseInt(rawHex.slice(i * 2, i * 2 + 2), 16);
      record[i] = byte;
      checksumSum = (checksumSum + byte) & 0xff;
    }

    if (checksumSum !== 0) {
      throw new Error(`Intel HEX checksum mismatch at line ${lineIdx + 1}.`);
    }

    const byteCount = record[0];
    const addr16 = (record[1] << 8) | record[2];
    const recordType = record[3];

    if (record.length !== 5 + byteCount) {
      throw new Error(`Intel HEX byte count mismatch at line ${lineIdx + 1}.`);
    }

    if (recordType === 0x00) {
      const fullAddr = (upperAddr + addr16) >>> 0;
      const bytes = record.slice(4, 4 + byteCount);
      if (bytes.length > 0) {
        segments.push({ addr: fullAddr, bytes });
        if (fullAddr < minAddr) minAddr = fullAddr;
        if (fullAddr + bytes.length > maxAddr) maxAddr = fullAddr + bytes.length;
      }
    } else if (recordType === 0x01) {
      sawEof = true;
      break;
    } else if (recordType === 0x02) {
      if (byteCount !== 2) throw new Error(`Invalid extended segment record at line ${lineIdx + 1}.`);
      upperAddr = (((record[4] << 8) | record[5]) << 4) >>> 0;
    } else if (recordType === 0x04) {
      if (byteCount !== 2) throw new Error(`Invalid extended linear record at line ${lineIdx + 1}.`);
      upperAddr = (((record[4] << 8) | record[5]) << 16) >>> 0;
    }
  }

  if (!sawEof) {
    throw new Error('Intel HEX file is missing EOF (:00000001FF) record.');
  }
  if (segments.length === 0 || !Number.isFinite(minAddr)) {
    throw new Error('Intel HEX file contains no firmware data.');
  }

  const totalLen = maxAddr - minAddr;
  const data = new Uint8Array(totalLen);
  data.fill(0xff);
  for (const seg of segments) {
    data.set(seg.bytes, seg.addr - minAddr);
  }

  return { baseAddress: minAddr, data };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function usbWrite(device: USBDevice, data: Uint8Array): Promise<void> {
  const payload = new Uint8Array(data);
  const res = await device.transferOut(1, payload);
  if (res.status !== 'ok') {
    throw new Error(`USB write failed: ${res.status}`);
  }
  if (res.bytesWritten !== data.byteLength) {
    throw new Error(
      `USB write incomplete: expected ${data.byteLength}B, wrote ${res.bytesWritten}B`,
    );
  }
}

async function usbRead(device: USBDevice, length: number): Promise<Uint8Array> {
  let lastErr = new Error('USB read failed');
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      await device.clearHalt('in', 1).catch(() => undefined);
      await delay(20 * attempt);
    }
    try {
      const res = await device.transferIn(1, length);
      if (res.status === 'stall') {
        lastErr = new Error('USB read stalled');
        continue;
      }
      if (res.status !== 'ok' || !res.data) {
        lastErr = new Error(`USB read failed: ${res.status}`);
        continue;
      }
      return new Uint8Array(res.data.buffer, res.data.byteOffset, res.data.byteLength);
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastErr;
}

async function dfuExchange(
  device: USBDevice,
  packet: Uint8Array,
  readLength = 1024,
): Promise<Uint8Array> {
  await usbWrite(device, packet);
  if (packet.byteLength > 0 && packet.byteLength % 8 === 0) {
    await usbWrite(device, new Uint8Array(0));
  }
  if (packet[0] === DFU_CMD.WRITE_PAGE) {
    await delay(5);
  }
  const resp = await usbRead(device, readLength);
  if (resp.length < 2) {
    throw new Error('DFU device returned an incomplete response.');
  }
  return resp;
}

export async function requestDfuUsbDevice(): Promise<USBDevice> {
  const usb = navigator.usb;
  if (!usb) {
    throw new Error('WebUSB is unavailable in this environment.');
  }
  const device = await usb.requestDevice({
    filters: [{ vendorId: KEYBOARD_VID, productId: KEYBOARD_DFU_PID }],
  });
  if (device.vendorId !== KEYBOARD_VID || device.productId !== KEYBOARD_DFU_PID) {
    throw new Error('Selected USB device does not match MASH M96 DFU mode (342d:dfa0).');
  }
  return device;
}

export async function openDfuDevice(device: USBDevice): Promise<void> {
  if (!device.opened) {
    await device.open();
  }
  if (device.configuration?.configurationValue !== 1) {
    await device.selectConfiguration(1);
  }
  await device.claimInterface(0);
}

export async function dfuGetInfo(device: USBDevice): Promise<DfuDeviceInfo> {
  const resp = await dfuExchange(device, new Uint8Array([DFU_CMD.GET_INFO, 0]));
  if (resp[1] !== 0) {
    throw new Error(`DFU GET_INFO failed: 0x${resp[1].toString(16)}`);
  }
  const dataLen = resp[2];
  if (resp.length < 16 || dataLen < 13 || resp.length < 3 + dataLen) {
    throw new Error(`DFU GET_INFO response too short (${resp.length}B).`);
  }
  const d = resp.slice(3, 3 + dataLen);
  return {
    bootVer: d[0],
    chipId: (d[1] | (d[2] << 8) | (d[3] << 16) | (d[4] << 24)) >>> 0,
    flashSize: (d[5] | (d[6] << 8) | (d[7] << 16) | (d[8] << 24)) >>> 0,
    sramSize: (d[9] | (d[10] << 8) | (d[11] << 16) | (d[12] << 24)) >>> 0,
  };
}

export async function flashFirmwareDfu(
  device: USBDevice,
  image: ParsedFirmwareImage,
  onProgress?: (stage: string, percent: number) => void,
): Promise<DfuDeviceInfo> {
  await openDfuDevice(device);
  onProgress?.('Reading DFU device info…', 5);
  const info = await dfuGetInfo(device);

  if (image.data.length > info.flashSize) {
    throw new Error(
      `Firmware size (${image.data.length}B) exceeds chip flash size (${info.flashSize}B).`,
    );
  }

  onProgress?.('Erasing flash…', 15);
  const erasePkt = new Uint8Array(12);
  erasePkt[0] = DFU_CMD.ERASE;
  const eraseView = new DataView(erasePkt.buffer);
  eraseView.setUint32(4, image.baseAddress, true);
  eraseView.setUint32(8, image.data.length, true);
  const eraseResp = await dfuExchange(device, erasePkt);
  if (eraseResp[1] === 26) throw new Error('Chip read/write protection is enabled.');
  if (eraseResp[1] !== 0) throw new Error(`DFU ERASE failed: 0x${eraseResp[1].toString(16)}`);

  const pageSize = 256;
  for (let offset = 0; offset < image.data.length; offset += pageSize) {
    const chunkLen = Math.min(pageSize, image.data.length - offset);
    const pkt = new Uint8Array(12 + chunkLen);
    pkt[0] = DFU_CMD.WRITE_PAGE;
    const view = new DataView(pkt.buffer);
    view.setUint32(4, image.baseAddress + offset, true);
    view.setUint32(8, chunkLen, true);
    pkt.set(image.data.subarray(offset, offset + chunkLen), 12);

    const writeResp = await dfuExchange(device, pkt);
    if (writeResp[1] === 26) throw new Error('Chip read/write protection is enabled.');
    if (writeResp[1] !== 0) {
      throw new Error(`DFU WRITE_PAGE failed: 0x${writeResp[1].toString(16)}`);
    }
    const pct = 15 + Math.floor((60 * (offset + chunkLen)) / image.data.length);
    onProgress?.('Writing firmware…', pct);
  }

  for (let offset = 0; offset < image.data.length; offset += 256) {
    const chunkLen = Math.min(256, image.data.length - offset);
    const readPkt = new Uint8Array(10);
    readPkt[0] = DFU_CMD.READ;
    const view = new DataView(readPkt.buffer);
    view.setUint32(4, image.baseAddress + offset, true);
    view.setUint16(8, chunkLen, true);

    const readResp = await dfuExchange(device, readPkt);
    if (readResp[1] !== 0) throw new Error(`DFU READ failed: 0x${readResp[1].toString(16)}`);
    if (readResp.length < 2 + chunkLen) {
      throw new Error('DFU verification read was truncated.');
    }
    for (let i = 0; i < chunkLen; i += 1) {
      if (readResp[2 + i] !== image.data[offset + i]) {
        throw new Error(
          `Firmware verification mismatch at offset 0x${(offset + i).toString(16)}.`,
        );
      }
    }
    const pct = 75 + Math.floor((20 * (offset + chunkLen)) / image.data.length);
    onProgress?.('Verifying flash…', pct);
  }

  onProgress?.('Resetting keyboard…', 98);
  const resetPkt = new Uint8Array(8);
  resetPkt[0] = DFU_CMD.RESET;
  new DataView(resetPkt.buffer).setUint32(4, image.baseAddress, true);
  const resetResp = await dfuExchange(device, resetPkt);
  if (resetResp[1] !== 0) {
    throw new Error(`DFU RESET failed: 0x${resetResp[1].toString(16)}`);
  }

  onProgress?.('Firmware upgrade complete!', 100);
  return info;
}
