import { describe, expect, it } from 'vitest';
import {
  byteToKeycodeLabel,
  domCodeToQmkKeycode,
  keycodeStringToByte,
} from '../data/keycodes';

describe('VIA keycodes', () => {
  it('maps basic HID keycodes accurately', () => {
    expect(keycodeStringToByte('KC_A', 12)).toBe(4);
    expect(keycodeStringToByte('KC_ENT', 12)).toBe(40);
    expect(keycodeStringToByte('KC_TRNS', 12)).toBe(1);
    expect(byteToKeycodeLabel(4, 12).code).toBe('KC_A');
    expect(byteToKeycodeLabel(40, 12).label).toBe('Enter');
  });

  it('distinguishes VIA v9, v11, and v12 quantum ranges', () => {
    // MO(1)
    expect(keycodeStringToByte('MO(1)', 12)).toBe(21025);
    expect(keycodeStringToByte('MO(1)', 9)).toBe(20737);
    expect(byteToKeycodeLabel(21025, 12).code).toBe('MO(1)');
    expect(byteToKeycodeLabel(20737, 9).code).toBe('MO(1)');

    // MACRO(0) & CUSTOM(0)
    expect(keycodeStringToByte('MACRO(0)', 12)).toBe(30464);
    expect(keycodeStringToByte('MACRO(0)', 11)).toBe(30466);
    expect(keycodeStringToByte('MACRO(0)', 9)).toBe(24338);

    expect(keycodeStringToByte('CUSTOM(0)', 12)).toBe(32256);
    expect(keycodeStringToByte('CUSTOM(0)', 11)).toBe(32512);
    expect(keycodeStringToByte('CUSTOM(0)', 9)).toBe(24448);

    expect(byteToKeycodeLabel(32256, 12).label).toBe('LOpt');
    expect(byteToKeycodeLabel(30464, 12).code).toBe('MACRO(0)');
  });

  it('supports modifier combos and round-trips cleanly', () => {
    const ctrlC = keycodeStringToByte('LCTL(KC_C)', 12);
    expect(ctrlC).toBe(256 | 6);
    expect(byteToKeycodeLabel(ctrlC, 12).code).toBe('LCtl(KC_C)');
  });

  it('maps DOM KeyboardEvent.code values to QMK keycodes', () => {
    expect(domCodeToQmkKeycode('KeyA')).toBe('KC_A');
    expect(domCodeToQmkKeycode('Digit5')).toBe('KC_5');
    expect(domCodeToQmkKeycode('Enter')).toBe('KC_ENT');
    expect(domCodeToQmkKeycode('ShiftLeft')).toBe('KC_LSFT');
    expect(domCodeToQmkKeycode('NumpadAdd')).toBe('KC_PPLS');
  });
});
