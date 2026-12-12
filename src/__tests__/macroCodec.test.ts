import { describe, expect, it } from 'vitest';
import {
  MacroSlot,
  decodeViaBytesToMacros,
  encodeMacrosToViaBytes,
} from '../protocols/viaKeyboard';

describe('VIA macro byte codec', () => {
  it('encodes and decodes keydown/keyup/delay sequences across multiple slots', () => {
    const slots: MacroSlot[] = [
      {
        id: 0,
        list: [
          { action: 'keydown', code: 'KC_LCTL', delay: 15 },
          { action: 'keydown', code: 'KC_C', delay: 0 },
          { action: 'keyup', code: 'KC_C', delay: 25 },
          { action: 'keyup', code: 'KC_LCTL', delay: 0 },
        ],
      },
      { id: 1, list: [] },
      {
        id: 2,
        list: [
          { action: 'keydown', code: 'KC_A', delay: 0 },
          { action: 'keyup', code: 'KC_A', delay: 0 },
        ],
      },
    ];

    const bytes = encodeMacrosToViaBytes(slots, 3, 12);
    expect(bytes[bytes.length - 1]).toBe(0);
    // Delay 15 encoded as 0x01, 0x04, '1', '5', '|' (124)
    expect(bytes).toContain(124);

    const decoded = decodeViaBytesToMacros(bytes, 3);
    expect(decoded).toEqual(slots);
  });

  it('expands tap (0x01 0x01) opcodes when decoding firmware macros', () => {
    const raw = [1, 1, 4, 0, 0]; // Slot 0: tap KC_A (4); Slot 1: empty
    const decoded = decodeViaBytesToMacros(raw, 2);
    expect(decoded[0].list).toEqual([
      { action: 'keydown', code: 'KC_A', delay: 0 },
      { action: 'keyup', code: 'KC_A', delay: 0 },
    ]);
    expect(decoded[1].list).toEqual([]);
  });
});
