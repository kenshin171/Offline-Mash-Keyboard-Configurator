import { CustomKeycodeDef, M96_DEFINITION } from './m96Layout';

export interface ViaKeycodeRanges {
  _QK_MODS: number;
  _QK_MODS_MAX: number;
  _QK_MOD_TAP: number;
  _QK_MOD_TAP_MAX: number;
  _QK_LAYER_TAP: number;
  _QK_LAYER_TAP_MAX: number;
  _QK_LAYER_MOD: number;
  _QK_LAYER_MOD_MAX: number;
  _QK_TO: number;
  _QK_TO_MAX: number;
  _QK_MOMENTARY: number;
  _QK_MOMENTARY_MAX: number;
  _QK_DEF_LAYER: number;
  _QK_DEF_LAYER_MAX: number;
  _QK_TOGGLE_LAYER: number;
  _QK_TOGGLE_LAYER_MAX: number;
  _QK_ONE_SHOT_LAYER: number;
  _QK_ONE_SHOT_LAYER_MAX: number;
  _QK_ONE_SHOT_MOD: number;
  _QK_ONE_SHOT_MOD_MAX: number;
  _QK_LAYER_TAP_TOGGLE: number;
  _QK_LAYER_TAP_TOGGLE_MAX: number;
  _QK_LAYER_MOD_MASK: number;
  _QK_MACRO: number;
  _QK_MACRO_MAX: number;
  _QK_KB: number;
  _QK_KB_MAX: number;
}

const RANGES_V12: ViaKeycodeRanges = {
  _QK_MODS: 256,
  _QK_MODS_MAX: 8191,
  _QK_MOD_TAP: 8192,
  _QK_MOD_TAP_MAX: 16383,
  _QK_LAYER_TAP: 16384,
  _QK_LAYER_TAP_MAX: 20479,
  _QK_LAYER_MOD: 20480,
  _QK_LAYER_MOD_MAX: 20991,
  _QK_TO: 20992,
  _QK_TO_MAX: 21023,
  _QK_MOMENTARY: 21024,
  _QK_MOMENTARY_MAX: 21055,
  _QK_DEF_LAYER: 21056,
  _QK_DEF_LAYER_MAX: 21087,
  _QK_TOGGLE_LAYER: 21088,
  _QK_TOGGLE_LAYER_MAX: 21119,
  _QK_ONE_SHOT_LAYER: 21120,
  _QK_ONE_SHOT_LAYER_MAX: 21151,
  _QK_ONE_SHOT_MOD: 21152,
  _QK_ONE_SHOT_MOD_MAX: 21183,
  _QK_LAYER_TAP_TOGGLE: 21184,
  _QK_LAYER_TAP_TOGGLE_MAX: 21215,
  _QK_LAYER_MOD_MASK: 31,
  _QK_MACRO: 30464,
  _QK_MACRO_MAX: 30591,
  _QK_KB: 32256,
  _QK_KB_MAX: 32511,
};

const RANGES_V11: ViaKeycodeRanges = {
  ...RANGES_V12,
  _QK_MACRO: 30466,
  _QK_MACRO_MAX: 30481,
  _QK_KB: 32512,
  _QK_KB_MAX: 32767,
};

const RANGES_LEGACY: ViaKeycodeRanges = {
  _QK_MODS: 256,
  _QK_MODS_MAX: 8191,
  _QK_MOD_TAP: 24576,
  _QK_MOD_TAP_MAX: 32767,
  _QK_LAYER_TAP: 16384,
  _QK_LAYER_TAP_MAX: 20479,
  _QK_LAYER_MOD: 22784,
  _QK_LAYER_MOD_MAX: 23039,
  _QK_TO: 20480,
  _QK_TO_MAX: 20511,
  _QK_MOMENTARY: 20736,
  _QK_MOMENTARY_MAX: 20767,
  _QK_DEF_LAYER: 20992,
  _QK_DEF_LAYER_MAX: 21023,
  _QK_TOGGLE_LAYER: 21248,
  _QK_TOGGLE_LAYER_MAX: 21279,
  _QK_ONE_SHOT_LAYER: 21504,
  _QK_ONE_SHOT_LAYER_MAX: 21535,
  _QK_ONE_SHOT_MOD: 21760,
  _QK_ONE_SHOT_MOD_MAX: 22015,
  _QK_LAYER_TAP_TOGGLE: 22528,
  _QK_LAYER_TAP_TOGGLE_MAX: 22559,
  _QK_LAYER_MOD_MASK: 15,
  _QK_MACRO: 24338,
  _QK_MACRO_MAX: 24353,
  _QK_KB: 24448,
  _QK_KB_MAX: 24463,
};

export function getViaKeycodeRanges(protocolVersion: number): ViaKeycodeRanges {
  if (protocolVersion >= 12) return RANGES_V12;
  if (protocolVersion === 11) return RANGES_V11;
  return RANGES_LEGACY;
}

export const BASIC_KEYCODES: Record<string, number> = {
  KC_NO: 0,
  KC_TRNS: 1,
  KC_A: 4,
  KC_B: 5,
  KC_C: 6,
  KC_D: 7,
  KC_E: 8,
  KC_F: 9,
  KC_G: 10,
  KC_H: 11,
  KC_I: 12,
  KC_J: 13,
  KC_K: 14,
  KC_L: 15,
  KC_M: 16,
  KC_N: 17,
  KC_O: 18,
  KC_P: 19,
  KC_Q: 20,
  KC_R: 21,
  KC_S: 22,
  KC_T: 23,
  KC_U: 24,
  KC_V: 25,
  KC_W: 26,
  KC_X: 27,
  KC_Y: 28,
  KC_Z: 29,
  KC_1: 30,
  KC_2: 31,
  KC_3: 32,
  KC_4: 33,
  KC_5: 34,
  KC_6: 35,
  KC_7: 36,
  KC_8: 37,
  KC_9: 38,
  KC_0: 39,
  KC_ENT: 40,
  KC_ESC: 41,
  KC_BSPC: 42,
  KC_TAB: 43,
  KC_SPC: 44,
  KC_MINS: 45,
  KC_EQL: 46,
  KC_LBRC: 47,
  KC_RBRC: 48,
  KC_BSLS: 49,
  KC_NUHS: 50,
  KC_SCLN: 51,
  KC_QUOT: 52,
  KC_GRV: 53,
  KC_COMM: 54,
  KC_DOT: 55,
  KC_SLSH: 56,
  KC_CAPS: 57,
  KC_F1: 58,
  KC_F2: 59,
  KC_F3: 60,
  KC_F4: 61,
  KC_F5: 62,
  KC_F6: 63,
  KC_F7: 64,
  KC_F8: 65,
  KC_F9: 66,
  KC_F10: 67,
  KC_F11: 68,
  KC_F12: 69,
  KC_PSCR: 70,
  KC_SLCK: 71,
  KC_PAUS: 72,
  KC_INS: 73,
  KC_HOME: 74,
  KC_PGUP: 75,
  KC_DEL: 76,
  KC_END: 77,
  KC_PGDN: 78,
  KC_RGHT: 79,
  KC_LEFT: 80,
  KC_DOWN: 81,
  KC_UP: 82,
  KC_NLCK: 83,
  KC_PSLS: 84,
  KC_PAST: 85,
  KC_PMNS: 86,
  KC_PPLS: 87,
  KC_PENT: 88,
  KC_P1: 89,
  KC_P2: 90,
  KC_P3: 91,
  KC_P4: 92,
  KC_P5: 93,
  KC_P6: 94,
  KC_P7: 95,
  KC_P8: 96,
  KC_P9: 97,
  KC_P0: 98,
  KC_PDOT: 99,
  KC_NUBS: 100,
  KC_APP: 101,
  KC_POWER: 102,
  KC_PEQL: 103,
  KC_F13: 104,
  KC_F14: 105,
  KC_F15: 106,
  KC_F16: 107,
  KC_F17: 108,
  KC_F18: 109,
  KC_F19: 110,
  KC_F20: 111,
  KC_F21: 112,
  KC_F22: 113,
  KC_F23: 114,
  KC_F24: 115,
  KC_EXECUTE: 116,
  KC_HELP: 117,
  KC_MENU: 118,
  KC_SELECT: 119,
  KC_STOP: 120,
  KC_AGAIN: 121,
  KC_UNDO: 122,
  KC_CUT: 123,
  KC_COPY: 124,
  KC_PASTE: 125,
  KC_FIND: 126,
  KC_PWR: 165,
  KC_SLEP: 166,
  KC_WAKE: 167,
  KC_MUTE: 168,
  KC_VOLU: 169,
  KC_VOLD: 170,
  KC_MNXT: 171,
  KC_MPRV: 172,
  KC_MSTP: 173,
  KC_MPLY: 174,
  KC_MSEL: 175,
  KC_EJCT: 176,
  KC_MAIL: 177,
  KC_CALC: 178,
  KC_MYCM: 179,
  KC_WWW_SEARCH: 180,
  KC_WWW_HOME: 181,
  KC_WWW_BACK: 182,
  KC_WWW_FORWARD: 183,
  KC_WWW_STOP: 184,
  KC_WWW_REFRESH: 185,
  KC_WWW_FAVORITES: 186,
  KC_MFFD: 187,
  KC_MRWD: 188,
  KC_BRIU: 189,
  KC_BRID: 190,
  KC_LCTL: 224,
  KC_LSFT: 225,
  KC_LALT: 226,
  KC_LGUI: 227,
  KC_RCTL: 228,
  KC_RSFT: 229,
  KC_RALT: 230,
  KC_RGUI: 231,
  KC_MS_UP: 240,
  KC_MS_DOWN: 241,
  KC_MS_LEFT: 242,
  KC_MS_RIGHT: 243,
  KC_MS_BTN1: 244,
  KC_MS_BTN2: 245,
  KC_MS_BTN3: 246,
  KC_MS_BTN4: 247,
  KC_MS_BTN5: 248,
  KC_MS_WH_UP: 249,
  KC_MS_WH_DOWN: 250,
  KC_MS_WH_LEFT: 251,
  KC_MS_WH_RIGHT: 252,
  KC_MS_ACCEL0: 253,
  KC_MS_ACCEL1: 254,
  KC_MS_ACCEL2: 255,
  RESET: 23552,
  DEBUG: 23553,
  MAGIC_TOGGLE_NKRO: 23572,
  KC_GESC: 23574,
  BL_ON: 23739,
  BL_OFF: 23740,
  BL_DEC: 23741,
  BL_INC: 23742,
  BL_TOGG: 23743,
  BL_STEP: 23744,
  BL_BRTG: 23745,
  RGB_TOG: 23746,
  RGB_MOD: 23747,
  RGB_RMOD: 23748,
  RGB_HUI: 23749,
  RGB_HUD: 23750,
  RGB_SAI: 23751,
  RGB_SAD: 23752,
  RGB_VAI: 23753,
  RGB_VAD: 23754,
  RGB_SPI: 23755,
  RGB_SPD: 23756,
  RGB_M_P: 23757,
  RGB_M_B: 23758,
  RGB_M_R: 23759,
  RGB_M_SW: 23760,
  RGB_M_SN: 23761,
  RGB_M_K: 23762,
  RGB_M_X: 23763,
  RGB_M_G: 23764,
  KC_LSPO: 23767,
  KC_RSPC: 23768,
  KC_SFTENT: 23769,
  KC_LCPO: 23795,
  KC_RCPC: 23796,
  KC_LAPO: 23797,
  KC_RAPC: 23798,
  BR_INC: 24320,
  BR_DEC: 24321,
  EF_INC: 24322,
  EF_DEC: 24323,
  ES_INC: 24324,
  ES_DEC: 24325,
  H1_INC: 24326,
  H1_DEC: 24327,
  S1_INC: 24328,
  S1_DEC: 24329,
  H2_INC: 24330,
  H2_DEC: 24331,
  S2_INC: 24332,
  S2_DEC: 24333,
  FN_MO13: 24336,
  FN_MO23: 24337,
};

const SHORT_LABELS: Record<string, string> = {
  KC_NO: 'None',
  KC_TRNS: '▽',
  KC_ENT: 'Enter',
  KC_ESC: 'Esc',
  KC_BSPC: 'Bksp',
  KC_TAB: 'Tab',
  KC_SPC: 'Space',
  KC_MINS: '-',
  KC_EQL: '=',
  KC_LBRC: '[',
  KC_RBRC: ']',
  KC_BSLS: '\\',
  KC_SCLN: ';',
  KC_QUOT: "'",
  KC_GRV: '`',
  KC_COMM: ',',
  KC_DOT: '.',
  KC_SLSH: '/',
  KC_CAPS: 'Caps',
  KC_PSCR: 'PrtSc',
  KC_SLCK: 'ScrLk',
  KC_PAUS: 'Pause',
  KC_INS: 'Ins',
  KC_HOME: 'Home',
  KC_PGUP: 'PgUp',
  KC_DEL: 'Del',
  KC_END: 'End',
  KC_PGDN: 'PgDn',
  KC_RGHT: '→',
  KC_LEFT: '←',
  KC_DOWN: '↓',
  KC_UP: '↑',
  KC_NLCK: 'Num',
  KC_PSLS: 'N/',
  KC_PAST: 'N*',
  KC_PMNS: 'N-',
  KC_PPLS: 'N+',
  KC_PENT: 'NEnt',
  KC_PDOT: 'N.',
  KC_APP: 'Menu',
  KC_LCTL: 'LCtrl',
  KC_LSFT: 'LShift',
  KC_LALT: 'LAlt',
  KC_LGUI: 'LWin',
  KC_RCTL: 'RCtrl',
  KC_RSFT: 'RShift',
  KC_RALT: 'RAlt',
  KC_RGUI: 'RWin',
  KC_MUTE: 'Mute',
  KC_VOLU: 'Vol+',
  KC_VOLD: 'Vol-',
  KC_MNXT: 'Next',
  KC_MPRV: 'Prev',
  KC_MSTP: 'Stop',
  KC_MPLY: 'Play',
  KC_BRIU: 'Bri+',
  KC_BRID: 'Bri-',
  KC_CALC: 'Calc',
  KC_MYCM: 'MyPC',
  KC_MAIL: 'Mail',
  KC_PWR: 'Power',
  KC_SLEP: 'Sleep',
  KC_WAKE: 'Wake',
  RGB_TOG: 'RGB Tog',
  RGB_MOD: 'RGB +',
  RGB_RMOD: 'RGB -',
  RGB_HUI: 'Hue +',
  RGB_HUD: 'Hue -',
  RGB_SAI: 'Sat +',
  RGB_SAD: 'Sat -',
  RGB_VAI: 'Val +',
  RGB_VAD: 'Val -',
  RGB_SPI: 'Spd +',
  RGB_SPD: 'Spd -',
  BL_TOGG: 'BL Tog',
  BL_INC: 'BL +',
  BL_DEC: 'BL -',
  BL_STEP: 'BL Step',
  KC_GESC: 'GEsc',
  MAGIC_TOGGLE_NKRO: 'NKRO',
  RESET: 'Reset',
};

const MOD_PREFIX_MAP: Record<string, number> = {
  LCTL: 256,
  C: 256,
  LSFT: 512,
  S: 512,
  LALT: 1024,
  A: 1024,
  LGUI: 2048,
  LCMD: 2048,
  LWIN: 2048,
  G: 2048,
  RCTL: 4352,
  RSFT: 4608,
  ALGR: 5120,
  RALT: 5120,
  RCMD: 6144,
  RWIN: 6144,
  RGUI: 6144,
  SCMD: 512 | 2048,
  SWIN: 512 | 2048,
  SGUI: 512 | 2048,
  LSG: 512 | 2048,
  LAG: 1024 | 2048,
  RSG: 4608 | 6144,
  RAG: 5120 | 6144,
  LCA: 256 | 1024,
  LSA: 512 | 1024,
  SAGR: 4608 | 5120,
  RSA: 4608 | 5120,
  RCS: 4352 | 4608,
  LCAG: 256 | 1024 | 2048,
  MEH: 256 | 1024 | 512,
  HYPR: 256 | 1024 | 512 | 2048,
};

const MOD_BIT_MAP: Record<string, number> = {
  MOD_LCTL: 1,
  MOD_LSFT: 2,
  MOD_LALT: 4,
  MOD_LGUI: 8,
  MOD_RCTL: 17,
  MOD_RSFT: 18,
  MOD_RALT: 20,
  MOD_RGUI: 24,
  MOD_HYPR: 15,
  MOD_MEH: 7,
};

const REVERSE_BASIC: Map<number, string> = new Map(
  Object.entries(BASIC_KEYCODES).map(([k, v]) => [v, k]),
);

function parseModMask(expr: string): number {
  const parts = expr.split('|').map((p) => p.trim());
  let mask = 0;
  for (const part of parts) {
    const bit = MOD_BIT_MAP[part];
    if (bit === undefined) return 0;
    mask |= bit;
  }
  return mask;
}

export function keycodeStringToByte(code: string, protocolVersion = 12): number {
  const trimmed = code.trim();
  if (!trimmed) return 0;

  if (/^0x[0-9a-f]+$/i.test(trimmed)) {
    const val = Number.parseInt(trimmed, 16);
    return Number.isInteger(val) && val >= 0 && val <= 65535 ? val : 0;
  }

  const direct = BASIC_KEYCODES[trimmed];
  if (direct !== undefined) return direct;

  const ranges = getViaKeycodeRanges(protocolVersion);
  const parenIdx = trimmed.indexOf('(');
  if (parenIdx === -1 || !trimmed.endsWith(')')) return 0;

  const fn = trimmed.slice(0, parenIdx).trim().toUpperCase();
  const argStr = trimmed.slice(parenIdx + 1, -1).trim();

  switch (fn) {
    case 'MO': {
      const layer = Number.parseInt(argStr, 10);
      return layer >= 0 ? ranges._QK_MOMENTARY | (layer & 0xff) : 0;
    }
    case 'DF': {
      const layer = Number.parseInt(argStr, 10);
      return layer >= 0 ? ranges._QK_DEF_LAYER | (layer & 0xff) : 0;
    }
    case 'TG': {
      const layer = Number.parseInt(argStr, 10);
      return layer >= 0 ? ranges._QK_TOGGLE_LAYER | (layer & 0xff) : 0;
    }
    case 'TO': {
      const layer = Number.parseInt(argStr, 10);
      return layer >= 0 ? ranges._QK_TO | (layer & 0xff) : 0;
    }
    case 'TT': {
      const layer = Number.parseInt(argStr, 10);
      return layer >= 0 ? ranges._QK_LAYER_TAP_TOGGLE | (layer & 0xff) : 0;
    }
    case 'OSL': {
      const layer = Number.parseInt(argStr, 10);
      return layer >= 0 ? ranges._QK_ONE_SHOT_LAYER | (layer & 0xff) : 0;
    }
    case 'OSM': {
      const mod = parseModMask(argStr);
      return mod !== 0 ? ranges._QK_ONE_SHOT_MOD | (mod & 0xff) : 0;
    }
    case 'LM': {
      const [layerStr, modStr] = argStr.split(',').map((s) => s.trim());
      const layer = Number.parseInt(layerStr ?? '', 10);
      const mod = parseModMask(modStr ?? '');
      const mask = ranges._QK_LAYER_MOD_MASK;
      if (layer < 0 || Number.isNaN(layer) || mod === 0) return 0;
      return ranges._QK_LAYER_MOD | ((layer & 0x0f) << Math.log2(mask + 1)) | (mod & mask);
    }
    case 'LT': {
      const [layerStr, kcStr] = argStr.split(',').map((s) => s.trim());
      const layer = Number.parseInt(layerStr ?? '', 10);
      const inner = BASIC_KEYCODES[kcStr ?? ''];
      if (layer < 0 || Number.isNaN(layer) || inner === undefined) return 0;
      return ranges._QK_LAYER_TAP | ((layer & 0x0f) << 8) | (inner & 0xff);
    }
    case 'MT': {
      const [modStr, kcStr] = argStr.split(',').map((s) => s.trim());
      const mod = parseModMask(modStr ?? '');
      const inner = BASIC_KEYCODES[kcStr ?? ''];
      if (mod === 0 || inner === undefined) return 0;
      return ranges._QK_MOD_TAP | ((mod & 0x1f) << 8) | (inner & 0xff);
    }
    case 'MACRO': {
      const idx = Number.parseInt(argStr, 10);
      const maxOffset = ranges._QK_MACRO_MAX - ranges._QK_MACRO;
      if (idx >= 0 && idx <= maxOffset) {
        return ranges._QK_MACRO + idx;
      }
      return 0;
    }
    case 'CUSTOM': {
      const idx = Number.parseInt(argStr, 10);
      const maxOffset = ranges._QK_KB_MAX - ranges._QK_KB;
      if (idx >= 0 && idx <= maxOffset) {
        return ranges._QK_KB + idx;
      }
      return 0;
    }
    default: {
      const modBits = MOD_PREFIX_MAP[fn];
      if (modBits === undefined) return 0;
      const inner = keycodeStringToByte(argStr, protocolVersion);
      return inner > 0 && inner <= 255 ? modBits | inner : 0;
    }
  }
}

export interface KeycodeDisplay {
  code: string;
  label: string;
  title?: string;
}

function formatBasicLabel(code: string): string {
  if (SHORT_LABELS[code]) return SHORT_LABELS[code];
  if (code.startsWith('KC_P') && code.length === 5 && /\d/.test(code[4])) {
    return `N${code[4]}`;
  }
  if (code.startsWith('KC_')) return code.slice(3);
  return code;
}

function formatModMaskName(mod: number): string {
  const parts: string[] = [];
  if (mod & 0x01) parts.push(mod & 0x10 ? 'RCtl' : 'LCtl');
  if (mod & 0x02) parts.push(mod & 0x10 ? 'RSft' : 'LSft');
  if (mod & 0x04) parts.push(mod & 0x10 ? 'RAlt' : 'LAlt');
  if (mod & 0x08) parts.push(mod & 0x10 ? 'RGui' : 'LGui');
  return parts.join('+');
}

export function byteToKeycodeLabel(
  byte: number,
  protocolVersion = 12,
  customKeycodes: CustomKeycodeDef[] = M96_DEFINITION.customKeycodes,
): KeycodeDisplay {
  const direct = REVERSE_BASIC.get(byte);
  if (direct) {
    return { code: direct, label: formatBasicLabel(direct), title: direct };
  }

  const ranges = getViaKeycodeRanges(protocolVersion);

  if (byte >= ranges._QK_KB && byte <= ranges._QK_KB_MAX) {
    const idx = byte - ranges._QK_KB;
    const custom = customKeycodes[idx];
    const code = `CUSTOM(${idx})`;
    return custom
      ? { code, label: custom.shortName || custom.name, title: custom.title || custom.name }
      : { code, label: `C${idx}`, title: code };
  }

  if (byte >= ranges._QK_MACRO && byte <= ranges._QK_MACRO_MAX) {
    const idx = byte - ranges._QK_MACRO;
    return { code: `MACRO(${idx})`, label: `M${idx}`, title: `Macro ${idx}` };
  }

  if (byte >= ranges._QK_MOMENTARY && byte <= ranges._QK_MOMENTARY_MAX) {
    const layer = byte - ranges._QK_MOMENTARY;
    return { code: `MO(${layer})`, label: `MO(${layer})`, title: `Momentary Layer ${layer}` };
  }
  if (byte >= ranges._QK_TO && byte <= ranges._QK_TO_MAX) {
    const layer = byte - ranges._QK_TO;
    return { code: `TO(${layer})`, label: `TO(${layer})`, title: `Switch to Layer ${layer}` };
  }
  if (byte >= ranges._QK_DEF_LAYER && byte <= ranges._QK_DEF_LAYER_MAX) {
    const layer = byte - ranges._QK_DEF_LAYER;
    return { code: `DF(${layer})`, label: `DF(${layer})`, title: `Default Layer ${layer}` };
  }
  if (byte >= ranges._QK_TOGGLE_LAYER && byte <= ranges._QK_TOGGLE_LAYER_MAX) {
    const layer = byte - ranges._QK_TOGGLE_LAYER;
    return { code: `TG(${layer})`, label: `TG(${layer})`, title: `Toggle Layer ${layer}` };
  }
  if (byte >= ranges._QK_ONE_SHOT_LAYER && byte <= ranges._QK_ONE_SHOT_LAYER_MAX) {
    const layer = byte - ranges._QK_ONE_SHOT_LAYER;
    return { code: `OSL(${layer})`, label: `OSL(${layer})`, title: `One-Shot Layer ${layer}` };
  }
  if (byte >= ranges._QK_LAYER_TAP_TOGGLE && byte <= ranges._QK_LAYER_TAP_TOGGLE_MAX) {
    const layer = byte - ranges._QK_LAYER_TAP_TOGGLE;
    return { code: `TT(${layer})`, label: `TT(${layer})`, title: `Tap-Toggle Layer ${layer}` };
  }
  if (byte >= ranges._QK_ONE_SHOT_MOD && byte <= ranges._QK_ONE_SHOT_MOD_MAX) {
    const mod = byte - ranges._QK_ONE_SHOT_MOD;
    return { code: `OSM(${mod})`, label: `OSM`, title: `One-Shot Mod (${formatModMaskName(mod)})` };
  }
  if (byte >= ranges._QK_LAYER_TAP && byte <= ranges._QK_LAYER_TAP_MAX) {
    const layer = (byte - ranges._QK_LAYER_TAP) >> 8;
    const inner = byte & 0xff;
    const innerName = REVERSE_BASIC.get(inner) ?? `0x${inner.toString(16)}`;
    return {
      code: `LT(${layer},${innerName})`,
      label: `LT${layer}:${formatBasicLabel(innerName)}`,
      title: `LT(${layer}, ${innerName})`,
    };
  }
  if (byte >= ranges._QK_MOD_TAP && byte <= ranges._QK_MOD_TAP_MAX) {
    const mod = (byte - ranges._QK_MOD_TAP) >> 8;
    const inner = byte & 0xff;
    const innerName = REVERSE_BASIC.get(inner) ?? `0x${inner.toString(16)}`;
    const modName = formatModMaskName(mod);
    return {
      code: `MT(${modName},${innerName})`,
      label: `${modName}/${formatBasicLabel(innerName)}`,
      title: `Mod-Tap ${modName} / ${innerName}`,
    };
  }
  if (byte >= ranges._QK_MODS && byte <= ranges._QK_MODS_MAX) {
    const modBits = byte & 0xff00;
    const inner = byte & 0xff;
    const innerName = REVERSE_BASIC.get(inner) ?? `0x${inner.toString(16)}`;
    const mods: string[] = [];
    const right = (modBits & 0x1000) !== 0;
    if (modBits & 0x0100) mods.push(right ? 'RCtl' : 'LCtl');
    if (modBits & 0x0200) mods.push(right ? 'RSft' : 'LSft');
    if (modBits & 0x0400) mods.push(right ? 'RAlt' : 'LAlt');
    if (modBits & 0x0800) mods.push(right ? 'RWin' : 'LWin');
    const prefix = mods.join('+');
    return {
      code: `${prefix}(${innerName})`,
      label: `${prefix}+${formatBasicLabel(innerName)}`,
      title: `${prefix} + ${innerName}`,
    };
  }

  const hex = `0x${byte.toString(16).toUpperCase().padStart(4, '0')}`;
  return { code: hex, label: hex, title: `Keycode ${hex}` };
}

export interface PaletteKeyItem {
  code: string;
  name: string;
  title?: string;
}

export interface PaletteCategory {
  id: string;
  label: string;
  items: PaletteKeyItem[];
}

export function getKeycodeCategories(
  customKeycodes: CustomKeycodeDef[] = M96_DEFINITION.customKeycodes,
  macroCount = 16,
  layerCount = 4,
): PaletteCategory[] {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => ({
    code: `KC_${ch}`,
    name: ch,
  }));
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => ({
    code: `KC_${d}`,
    name: d,
  }));
  const fnKeys = Array.from({ length: 12 }, (_, i) => ({
    code: `KC_F${i + 1}`,
    name: `F${i + 1}`,
  }));

  return [
    {
      id: 'basic',
      label: 'Basic',
      items: [
        { code: 'KC_NO', name: 'None', title: 'Disable key' },
        { code: 'KC_TRNS', name: '▽ (Trans)', title: 'Transparent (fall through to lower layer)' },
        { code: 'KC_ESC', name: 'Esc' },
        ...fnKeys,
        ...letters,
        ...digits,
        { code: 'KC_ENT', name: 'Enter' },
        { code: 'KC_BSPC', name: 'Bksp' },
        { code: 'KC_TAB', name: 'Tab' },
        { code: 'KC_SPC', name: 'Space' },
        { code: 'KC_CAPS', name: 'Caps Lock' },
        { code: 'KC_GRV', name: '` ~' },
        { code: 'KC_MINS', name: '- _' },
        { code: 'KC_EQL', name: '= +' },
        { code: 'KC_LBRC', name: '[ {' },
        { code: 'KC_RBRC', name: '] }' },
        { code: 'KC_BSLS', name: '\\ |' },
        { code: 'KC_SCLN', name: '; :' },
        { code: 'KC_QUOT', name: "' \"" },
        { code: 'KC_COMM', name: ', <' },
        { code: 'KC_DOT', name: '. >' },
        { code: 'KC_SLSH', name: '/ ?' },
        { code: 'KC_LCTL', name: 'LCtrl' },
        { code: 'KC_LSFT', name: 'LShift' },
        { code: 'KC_LALT', name: 'LAlt' },
        { code: 'KC_LGUI', name: 'LWin / LCmd' },
        { code: 'KC_RCTL', name: 'RCtrl' },
        { code: 'KC_RSFT', name: 'RShift' },
        { code: 'KC_RALT', name: 'RAlt' },
        { code: 'KC_RGUI', name: 'RWin / RCmd' },
        { code: 'KC_APP', name: 'Menu / App' },
      ],
    },
    {
      id: 'nav',
      label: 'Navigation & Numpad',
      items: [
        { code: 'KC_PSCR', name: 'PrtSc' },
        { code: 'KC_SLCK', name: 'ScrLk' },
        { code: 'KC_PAUS', name: 'Pause' },
        { code: 'KC_INS', name: 'Insert' },
        { code: 'KC_DEL', name: 'Delete' },
        { code: 'KC_HOME', name: 'Home' },
        { code: 'KC_END', name: 'End' },
        { code: 'KC_PGUP', name: 'PgUp' },
        { code: 'KC_PGDN', name: 'PgDn' },
        { code: 'KC_UP', name: 'Up ↑' },
        { code: 'KC_DOWN', name: 'Down ↓' },
        { code: 'KC_LEFT', name: 'Left ←' },
        { code: 'KC_RGHT', name: 'Right →' },
        { code: 'KC_NLCK', name: 'Num Lock' },
        { code: 'KC_PSLS', name: 'Num /' },
        { code: 'KC_PAST', name: 'Num *' },
        { code: 'KC_PMNS', name: 'Num -' },
        { code: 'KC_PPLS', name: 'Num +' },
        { code: 'KC_PENT', name: 'Num Enter' },
        { code: 'KC_PDOT', name: 'Num .' },
        ...['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => ({
          code: `KC_P${d}`,
          name: `Num ${d}`,
        })),
      ],
    },
    {
      id: 'media',
      label: 'Media & System',
      items: [
        { code: 'KC_MUTE', name: 'Mute' },
        { code: 'KC_VOLU', name: 'Vol +' },
        { code: 'KC_VOLD', name: 'Vol -' },
        { code: 'KC_MPLY', name: 'Play / Pause' },
        { code: 'KC_MSTP', name: 'Stop' },
        { code: 'KC_MPRV', name: 'Prev Track' },
        { code: 'KC_MNXT', name: 'Next Track' },
        { code: 'KC_MFFD', name: 'Fast Forward' },
        { code: 'KC_MRWD', name: 'Rewind' },
        { code: 'KC_BRIU', name: 'Screen Bri +' },
        { code: 'KC_BRID', name: 'Screen Bri -' },
        { code: 'KC_CALC', name: 'Calculator' },
        { code: 'KC_MYCM', name: 'My Computer' },
        { code: 'KC_MAIL', name: 'Mail' },
        { code: 'KC_WWW_HOME', name: 'Browser Home' },
        { code: 'KC_WWW_BACK', name: 'Browser Back' },
        { code: 'KC_WWW_FORWARD', name: 'Browser Fwd' },
        { code: 'KC_WWW_REFRESH', name: 'Browser Refresh' },
        { code: 'KC_EJCT', name: 'Eject' },
        { code: 'KC_PWR', name: 'System Power' },
        { code: 'KC_SLEP', name: 'System Sleep' },
        { code: 'KC_WAKE', name: 'System Wake' },
      ],
    },
    {
      id: 'lighting',
      label: 'Lighting & QMK',
      items: [
        { code: 'RGB_TOG', name: 'RGB Toggle' },
        { code: 'RGB_MOD', name: 'RGB Mode +' },
        { code: 'RGB_RMOD', name: 'RGB Mode -' },
        { code: 'RGB_VAI', name: 'RGB Bri +' },
        { code: 'RGB_VAD', name: 'RGB Bri -' },
        { code: 'RGB_SPI', name: 'RGB Speed +' },
        { code: 'RGB_SPD', name: 'RGB Speed -' },
        { code: 'RGB_HUI', name: 'RGB Hue +' },
        { code: 'RGB_HUD', name: 'RGB Hue -' },
        { code: 'RGB_SAI', name: 'RGB Sat +' },
        { code: 'RGB_SAD', name: 'RGB Sat -' },
        { code: 'BL_TOGG', name: 'BL Toggle' },
        { code: 'BL_INC', name: 'BL Bright +' },
        { code: 'BL_DEC', name: 'BL Bright -' },
        { code: 'KC_GESC', name: 'Grave Esc' },
        { code: 'MAGIC_TOGGLE_NKRO', name: 'Toggle NKRO' },
        { code: 'RESET', name: 'Bootloader Reset' },
      ],
    },
    {
      id: 'layers',
      label: 'Layers',
      items: [
        ...Array.from({ length: layerCount }, (_, i) => ({
          code: `MO(${i})`,
          name: `MO(${i})`,
          title: `Momentarily activate Layer ${i}`,
        })),
        ...Array.from({ length: layerCount }, (_, i) => ({
          code: `TG(${i})`,
          name: `TG(${i})`,
          title: `Toggle Layer ${i}`,
        })),
        ...Array.from({ length: layerCount }, (_, i) => ({
          code: `TO(${i})`,
          name: `TO(${i})`,
          title: `Turn on Layer ${i}`,
        })),
        ...Array.from({ length: layerCount }, (_, i) => ({
          code: `TT(${i})`,
          name: `TT(${i})`,
          title: `Tap-Toggle Layer ${i}`,
        })),
        ...Array.from({ length: layerCount }, (_, i) => ({
          code: `DF(${i})`,
          name: `DF(${i})`,
          title: `Set Default Layer ${i}`,
        })),
        ...Array.from({ length: layerCount }, (_, i) => ({
          code: `OSL(${i})`,
          name: `OSL(${i})`,
          title: `One-Shot Layer ${i}`,
        })),
      ],
    },
    {
      id: 'macros',
      label: 'Macros',
      items: Array.from({ length: Math.max(1, macroCount) }, (_, i) => ({
        code: `MACRO(${i})`,
        name: `M${i}`,
        title: `Run Macro ${i}`,
      })),
    },
    {
      id: 'custom',
      label: 'Special / Custom',
      items: customKeycodes.map((ck, idx) => ({
        code: `CUSTOM(${idx})`,
        name: ck.shortName || ck.name,
        title: ck.title || ck.name,
      })),
    },
  ];
}

const DOM_CODE_TO_QMK: Record<string, string> = {
  Escape: 'KC_ESC',
  Backspace: 'KC_BSPC',
  Tab: 'KC_TAB',
  Enter: 'KC_ENT',
  Space: 'KC_SPC',
  CapsLock: 'KC_CAPS',
  Minus: 'KC_MINS',
  Equal: 'KC_EQL',
  BracketLeft: 'KC_LBRC',
  BracketRight: 'KC_RBRC',
  Backslash: 'KC_BSLS',
  Semicolon: 'KC_SCLN',
  Quote: 'KC_QUOT',
  Backquote: 'KC_GRV',
  Comma: 'KC_COMM',
  Period: 'KC_DOT',
  Slash: 'KC_SLSH',
  PrintScreen: 'KC_PSCR',
  ScrollLock: 'KC_SLCK',
  Pause: 'KC_PAUS',
  Insert: 'KC_INS',
  Delete: 'KC_DEL',
  Home: 'KC_HOME',
  End: 'KC_END',
  PageUp: 'KC_PGUP',
  PageDown: 'KC_PGDN',
  ArrowUp: 'KC_UP',
  ArrowDown: 'KC_DOWN',
  ArrowLeft: 'KC_LEFT',
  ArrowRight: 'KC_RGHT',
  NumLock: 'KC_NLCK',
  NumpadDivide: 'KC_PSLS',
  NumpadMultiply: 'KC_PAST',
  NumpadSubtract: 'KC_PMNS',
  NumpadAdd: 'KC_PPLS',
  NumpadEnter: 'KC_PENT',
  NumpadDecimal: 'KC_PDOT',
  ControlLeft: 'KC_LCTL',
  ShiftLeft: 'KC_LSFT',
  AltLeft: 'KC_LALT',
  MetaLeft: 'KC_LGUI',
  ControlRight: 'KC_RCTL',
  ShiftRight: 'KC_RSFT',
  AltRight: 'KC_RALT',
  MetaRight: 'KC_RGUI',
  ContextMenu: 'KC_APP',
};

export function domCodeToQmkKeycode(domCode: string): string | null {
  if (DOM_CODE_TO_QMK[domCode]) return DOM_CODE_TO_QMK[domCode];
  if (/^Key[A-Z]$/.test(domCode)) return `KC_${domCode.slice(3)}`;
  if (/^Digit[0-9]$/.test(domCode)) return `KC_${domCode.slice(5)}`;
  if (/^Numpad[0-9]$/.test(domCode)) return `KC_P${domCode.slice(6)}`;
  if (/^F([1-9]|1\d|2[0-4])$/.test(domCode)) return `KC_${domCode}`;
  return null;
}
