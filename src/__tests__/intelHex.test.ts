import { describe, expect, it } from 'vitest';
import { parseIntelHex } from '../protocols/dfuFlasher';

describe('Intel HEX parser', () => {
  it('parses extended linear address + data + EOF records', () => {
    // Extended Linear Address 0x0800 -> base 0x08000000
    // Data at 0x0100: DE AD BE EF
    // EOF
    const hex = [
      ':020000040800F2',
      ':04010000DEADBEEFC3',
      ':00000001FF',
    ].join('\n');

    const parsed = parseIntelHex(hex);
    expect(parsed.baseAddress).toBe(0x08000100);
    expect(Array.from(parsed.data)).toEqual([0xde, 0xad, 0xbe, 0xef]);
  });

  it('rejects bad checksums or missing EOF', () => {
    expect(() => parseIntelHex(':04010000DEADBEEF00\n:00000001FF')).toThrow(/checksum/i);
    expect(() => parseIntelHex(':04010000DEADBEEFC3')).toThrow(/EOF/i);
  });
});
