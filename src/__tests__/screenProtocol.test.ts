import { describe, expect, it } from 'vitest';
import {
  buildErasePlanPacket,
  buildGifDataPacket,
  buildTimeSyncPacket,
  planGifUpload,
  validateGifForScreen,
} from '../protocols/screenHid';

function makeMinimalValidGif(width = 240, height = 135, extraPad = 0): Uint8Array {
  // Minimal GIF89a 240x135 1-frame 2-color image
  const header = [
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, // GIF89a
    width & 0xff, (width >> 8) & 0xff,
    height & 0xff, (height >> 8) & 0xff,
    0x80, 0x00, 0x00, // GCT flag, 2 colors (6 bytes)
    0x00, 0x00, 0x00,
    0xff, 0xff, 0xff,
  ];
  // Optional comment extension to inflate byte size for block tests
  const comment: number[] = [];
  let remaining = extraPad;
  if (remaining > 0) {
    comment.push(0x21, 0xfe);
    while (remaining > 0) {
      const subLen = Math.min(255, remaining);
      comment.push(subLen, ...new Array(subLen).fill(0x41));
      remaining -= subLen;
    }
    comment.push(0x00);
  }
  const imageDesc = [
    0x2c,
    0x00, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x01, 0x00,
    0x00,
    0x02, // LZW min code size = 2
    0x02, 0x4c, 0x01,
    0x00,
    0x3b, // trailer
  ];
  return new Uint8Array([...header, ...comment, ...imageDesc]);
}

describe('Hangsheng MK21T_LCD screen protocol', () => {
  it('builds exact 65-byte time sync packet for Report ID 0x04', () => {
    const date = new Date(2026, 11, 10, 23, 35, 42); // Dec 10, 2026 (Thu = 4)
    const pkt = buildTimeSyncPacket(date);
    expect(pkt.length).toBe(65);
    expect(Array.from(pkt.slice(0, 14))).toEqual([
      4, 5, 3, 1, 0, 8,
      2026 & 0xff,
      (2026 >> 8) & 0xff,
      12,
      10,
      23,
      35,
      42,
      4,
    ]);
    expect(pkt.slice(14).every((b) => b === 0)).toBe(true);
  });

  it('validates 240x135 GIFs and rejects invalid headers or dimensions', () => {
    expect(() => validateGifForScreen(makeMinimalValidGif(240, 135), 0)).not.toThrow();
    expect(() => validateGifForScreen(makeMinimalValidGif(120, 135), 0)).toThrow(/240×?x?135/);
    expect(() => validateGifForScreen(new Uint8Array([1, 2, 3]), 0)).toThrow();
  });

  it('computes erase blocks, extended addressing, and rejects 225..231 ACK collision', () => {
    const small = makeMinimalValidGif(240, 135, 100);
    const plan = planGifUpload([small]);
    expect(plan.eraseBlocks).toBe(1);
    expect(plan.extended).toBe(false);

    const erasePkt = buildErasePlanPacket(plan);
    expect(erasePkt[0]).toBe(4);
    expect(erasePkt[1]).toBe(7);
    expect(erasePkt[2]).toBe(1);
    expect(erasePkt[3]).toBe(1);
    expect(erasePkt[4]).toBe(1);
    const view = new DataView(erasePkt.buffer);
    expect(view.getUint32(5, true)).toBe(small.length);

    // 225 * 64KB collision test using 3 GIFs (~4.9MB each => 75 blocks each => 225 total)
    const block75 = makeMinimalValidGif(240, 135, 74 * 65536 + 1024);
    expect(() => planGifUpload([block75, block75, block75])).toThrow(/225-231/);
  });

  it('formats standard (57B) and extended (56B) GIF data packets', () => {
    const chunk57 = new Uint8Array(57).fill(0xab);
    const stdPkt = buildGifDataPacket(chunk57, 1, 2, 12, 3, false);
    expect(stdPkt.length).toBe(65);
    expect(Array.from(stdPkt.slice(0, 7))).toEqual([4, 4, 1, 3, 2, 12, 57]);
    expect(stdPkt[7]).toBe(0xab);

    const chunk56 = new Uint8Array(56).fill(0xcd);
    const extPkt = buildGifDataPacket(chunk56, 0, 3, 0x0123, 5, true);
    expect(extPkt.length).toBe(65);
    expect(Array.from(extPkt.slice(0, 8))).toEqual([4, 4, 0, 5, 3 | 0x80, 0x23, 0x01, 56]);
    expect(extPkt[8]).toBe(0xcd);
  });
});
