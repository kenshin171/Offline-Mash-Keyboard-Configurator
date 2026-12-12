export const KEYBOARD_VID = 0x342d; // 13357
export const KEYBOARD_PID = 0xe5be; // 58814
export const KEYBOARD_DFU_PID = 0xdfa0; // 57248

export const VIA_USAGE_PAGE = 0xff60; // 65376
export const VIA_USAGE = 0x61; // 97

export const SCREEN_VID = 0x2e3c; // 11836
export const SCREEN_PID = 0xaf05; // 44805

export const SCREEN_WIDTH = 240;
export const SCREEN_HEIGHT = 135;

export interface LayoutKeyDef {
  row: number;
  col: number;
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  rx?: number;
  ry?: number;
  d?: boolean;
  value: string;
  color: 'accent' | 'alpha' | 'mod';
  ei?: number;
}

export interface CustomKeycodeDef {
  name: string;
  title: string;
  shortName: string;
}

export interface KeyboardDefinition {
  name: string;
  vendorProductId: number;
  matrix: { rows: number; cols: number };
  lighting: {
    extends: string;
    keycodes: string;
    customLight: boolean;
    underglowEffects: [string, number][];
    speed: { min: number; max: number; step: number };
    lightness: { min: number; max: number; step: number };
  };
  layouts: {
    width: number;
    height: number;
    keys: LayoutKeyDef[];
  };
  customKeycodes: CustomKeycodeDef[];
}

export const SLEEP_TIMEOUT_OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 1, label: '1 minute' },
  { value: 2, label: '3 minutes' },
  { value: 3, label: '5 minutes' },
  { value: 4, label: '10 minutes' },
  { value: 5, label: '20 minutes' },
  { value: 6, label: '30 minutes' },
  { value: 0, label: 'Do not sleep' },
];

export const CUSTOM_LIGHTING_MODE = 45;

export const M96_DEFINITION: KeyboardDefinition = {
  name: 'MASH M96 (yuanyangM21T 3M)',
  vendorProductId: 875422803,
  matrix: { rows: 6, cols: 19 },
  lighting: {
    extends: 'qmk_rgblight',
    keycodes: 'qmk',
    customLight: true,
    underglowEffects: [
      ['All Off', 0],
      ['Solid Color', 1],
      ['Alphas Mods', 2],
      ['Gradient Up Down', 3],
      ['Gradient Left Right', 4],
      ['Breathing', 5],
      ['Band Sat', 6],
      ['Band Val', 7],
      ['Band Pinwheel Sat', 8],
      ['Band Pinwheel Val', 9],
      ['Band Spiral Sat', 10],
      ['Band Spiral Val', 11],
      ['Cycle All', 12],
      ['Cycle Left Right', 13],
      ['Cycle Up Down', 14],
      ['Rainbow Moving Chevron', 15],
      ['Cycle Out In', 16],
      ['Cycle Out In Dual', 17],
      ['Cycle Pinwheel', 18],
      ['Cycle Spiral', 19],
      ['Dual Beacon', 20],
      ['Rainbow Beacon', 21],
      ['Rainbow Pinwheels', 22],
      ['Raindrops', 23],
      ['Jellybean Raindrops', 24],
      ['Hue Breathing', 25],
      ['Hue Pendulum', 26],
      ['Hue Wave', 27],
      ['Pixel Rain', 28],
      ['Pixel Flow', 29],
      ['Pixel Fractal', 30],
      ['Typing Heatmap', 31],
      ['Digital Rain', 32],
      ['Solid Reactive Simple', 33],
      ['Solid Reactive', 34],
      ['Solid Reactive Wide', 35],
      ['Solid Reactive Multiwide', 36],
      ['Solid Reactive Cross', 37],
      ['Solid Reactive Multicross', 38],
      ['Solid Reactive Nexus', 39],
      ['Solid Reactive Multinexus', 40],
      ['Splash', 41],
      ['Multisplash', 42],
      ['Solid Splash', 43],
      ['Solid Multisplash', 44],
    ],
    speed: { min: 51, max: 255, step: 51 },
    lightness: { min: 0, max: 180, step: 36 },
  },
  layouts: {
    width: 15,
    height: 6,
    keys: [
      { row: 0, col: 0, x: -2.13, y: -0.27, h: 1.05, w: 0.95, value: 'Esc', color: 'accent' },
      { row: 0, col: 2, x: -0.1, y: -0.27, h: 1.05, w: 0.95, value: 'F1', color: 'alpha' },
      { row: 0, col: 3, x: 0.89, y: -0.27, h: 1.05, w: 0.95, value: 'F2', color: 'alpha' },
      { row: 0, col: 4, x: 1.92, y: -0.27, h: 1.05, w: 0.95, value: 'F3', color: 'alpha' },
      { row: 0, col: 5, x: 2.93, y: -0.27, h: 1.05, w: 0.95, value: 'F4', color: 'alpha' },
      { row: 0, col: 6, x: 4.45, y: -0.27, h: 1.05, w: 0.95, value: 'F5', color: 'alpha' },
      { row: 0, col: 7, x: 5.45, y: -0.27, h: 1.05, w: 0.95, value: 'F6', color: 'alpha' },
      { row: 0, col: 8, x: 6.46, y: -0.27, h: 1.05, w: 0.95, value: 'F7', color: 'alpha' },
      { row: 0, col: 9, x: 7.5, y: -0.27, h: 1.05, w: 0.95, value: 'F8', color: 'alpha' },
      { row: 0, col: 10, x: 8.98, y: -0.27, h: 1.05, w: 0.95, value: 'F9', color: 'alpha' },
      { row: 0, col: 11, x: 10, y: -0.27, h: 1.05, w: 0.95, value: 'F10', color: 'alpha' },
      { row: 0, col: 12, x: 11.02, y: -0.27, h: 1.05, w: 0.95, value: 'F11', color: 'alpha' },
      { row: 0, col: 13, x: 12.04, y: -0.27, h: 1.05, w: 0.95, value: 'F12', color: 'alpha' },
      { row: 0, col: 14, x: 13.2, y: -0.27, h: 1.05, w: 0.95, value: 'Del', color: 'mod' },
      { ei: 0, row: 0, col: 18, x: 17.5, y: -0.2, h: 0.8, w: 0.8, value: 'Mute', color: 'mod' },

      { row: 1, col: 0, x: -2.13, y: 0.95, h: 1.05, w: 0.95, value: '~`', color: 'mod' },
      { row: 1, col: 1, x: -1.1, y: 0.95, h: 1.05, w: 0.95, value: '!1', color: 'alpha' },
      { row: 1, col: 2, x: -0.1, y: 0.95, h: 1.05, w: 0.95, value: '@2', color: 'alpha' },
      { row: 1, col: 3, x: 0.9, y: 0.95, h: 1.05, w: 0.95, value: '#3', color: 'alpha' },
      { row: 1, col: 4, x: 1.95, y: 0.95, h: 1.05, w: 0.95, value: '$4', color: 'alpha' },
      { row: 1, col: 5, x: 2.95, y: 0.95, h: 1.05, w: 0.95, value: '%5', color: 'alpha' },
      { row: 1, col: 6, x: 3.95, y: 0.95, h: 1.05, w: 0.95, value: '^6', color: 'alpha' },
      { row: 1, col: 7, x: 4.95, y: 0.95, h: 1.05, w: 0.95, value: '&7', color: 'alpha' },
      { row: 1, col: 8, x: 5.95, y: 0.95, h: 1.05, w: 0.95, value: '*8', color: 'alpha' },
      { row: 1, col: 9, x: 7, y: 0.95, h: 1.05, w: 0.95, value: '(9', color: 'alpha' },
      { row: 1, col: 10, x: 8, y: 0.95, h: 1.05, w: 0.95, value: ')0', color: 'alpha' },
      { row: 1, col: 11, x: 9, y: 0.95, h: 1.05, w: 0.95, value: '_-', color: 'alpha' },
      { row: 1, col: 12, x: 10.05, y: 0.95, h: 1.05, w: 0.95, value: '+=', color: 'alpha' },
      { row: 1, col: 13, x: 11.05, y: 0.95, h: 1.05, w: 1.9, value: 'Bksp', color: 'mod' },
      { row: 1, col: 14, x: 13.2, y: 0.95, h: 1.05, w: 0.95, value: 'PgUp', color: 'mod' },
      { row: 1, col: 15, x: 14.4, y: 0.95, h: 1.05, w: 0.95, value: 'N.Lck', color: 'mod' },
      { row: 1, col: 16, x: 15.4, y: 0.95, h: 1.05, w: 0.95, value: '/', color: 'mod' },
      { row: 1, col: 17, x: 16.4, y: 0.95, h: 1.05, w: 0.95, value: '*', color: 'mod' },
      { row: 1, col: 18, x: 17.4, y: 0.95, h: 1.05, w: 0.95, value: '-', color: 'mod' },

      { row: 2, col: 0, x: -2.13, y: 2.05, h: 1.05, w: 1.45, value: 'Tab', color: 'mod' },
      { row: 2, col: 1, x: -0.62, y: 2.05, h: 1.05, w: 0.95, value: 'Q', color: 'alpha' },
      { row: 2, col: 2, x: 0.4, y: 2.05, h: 1.05, w: 0.95, value: 'W', color: 'alpha' },
      { row: 2, col: 3, x: 1.4, y: 2.05, h: 1.05, w: 0.95, value: 'E', color: 'alpha' },
      { row: 2, col: 4, x: 2.4, y: 2.05, h: 1.05, w: 0.95, value: 'R', color: 'alpha' },
      { row: 2, col: 5, x: 3.43, y: 2.05, h: 1.05, w: 0.95, value: 'T', color: 'alpha' },
      { row: 2, col: 6, x: 4.45, y: 2.05, h: 1.05, w: 0.95, value: 'Y', color: 'alpha' },
      { row: 2, col: 7, x: 5.45, y: 2.05, h: 1.05, w: 0.95, value: 'U', color: 'alpha' },
      { row: 2, col: 8, x: 6.47, y: 2.05, h: 1.05, w: 0.95, value: 'I', color: 'alpha' },
      { row: 2, col: 9, x: 7.47, y: 2.05, h: 1.05, w: 0.95, value: 'O', color: 'alpha' },
      { row: 2, col: 10, x: 8.49, y: 2.05, h: 1.05, w: 0.95, value: 'P', color: 'alpha' },
      { row: 2, col: 11, x: 9.5, y: 2.05, h: 1.05, w: 0.95, value: '{[', color: 'alpha' },
      { row: 2, col: 12, x: 10.52, y: 2.05, h: 1.05, w: 0.95, value: '}]', color: 'alpha' },
      { row: 2, col: 13, x: 11.53, y: 2.05, h: 1.05, w: 1.47, value: '|\\', color: 'alpha' },
      { row: 2, col: 14, x: 13.2, y: 2.05, h: 1.05, w: 0.95, value: 'PgDn', color: 'accent' },
      { row: 2, col: 15, x: 14.4, y: 2.05, h: 1.05, w: 0.95, value: '7', color: 'alpha' },
      { row: 2, col: 16, x: 15.4, y: 2.05, h: 1.05, w: 0.95, value: '8', color: 'alpha' },
      { row: 2, col: 17, x: 16.4, y: 2.05, h: 1.05, w: 0.95, value: '9', color: 'alpha' },
      { row: 2, col: 18, x: 17.4, y: 2.05, h: 2.1, w: 0.95, value: '+', color: 'alpha' },

      { row: 3, col: 0, x: -2.13, y: 3.15, h: 1.05, w: 1.9, value: 'CAPS', color: 'mod' },
      { row: 3, col: 1, x: -0.13, y: 3.15, h: 1.05, w: 0.95, value: 'A', color: 'mod' },
      { row: 3, col: 2, x: 0.9, y: 3.15, h: 1.05, w: 0.95, value: 'S', color: 'mod' },
      { row: 3, col: 3, x: 1.9, y: 3.15, h: 1.05, w: 0.95, value: 'D', color: 'alpha' },
      { row: 3, col: 4, x: 2.9, y: 3.15, h: 1.05, w: 0.95, value: 'F', color: 'alpha' },
      { row: 3, col: 5, x: 3.93, y: 3.15, h: 1.05, w: 0.95, value: 'G', color: 'alpha' },
      { row: 3, col: 6, x: 4.93, y: 3.15, h: 1.05, w: 0.95, value: 'H', color: 'alpha' },
      { row: 3, col: 7, x: 5.93, y: 3.15, h: 1.05, w: 0.95, value: 'J', color: 'alpha' },
      { row: 3, col: 8, x: 6.95, y: 3.15, h: 1.05, w: 0.95, value: 'K', color: 'alpha' },
      { row: 3, col: 9, x: 7.98, y: 3.15, h: 1.05, w: 0.95, value: 'L', color: 'alpha' },
      { row: 3, col: 10, x: 8.98, y: 3.15, h: 1.05, w: 0.95, value: ':;', color: 'alpha' },
      { row: 3, col: 11, x: 10, y: 3.15, h: 1.05, w: 0.95, value: '"\'', color: 'alpha' },
      { row: 3, col: 13, x: 11, y: 3.15, h: 1.05, w: 2, value: 'Enter', color: 'alpha' },
      { row: 3, col: 14, x: 13.2, y: 3.15, h: 1.05, w: 0.95, value: 'End', color: 'alpha' },
      { row: 3, col: 15, x: 14.4, y: 3.15, h: 1.05, w: 0.95, value: '4', color: 'alpha' },
      { row: 3, col: 16, x: 15.4, y: 3.15, h: 1.05, w: 0.95, value: '5', color: 'alpha' },
      { row: 3, col: 17, x: 16.4, y: 3.15, h: 1.05, w: 0.95, value: '6', color: 'alpha' },

      { row: 4, col: 0, x: -2.13, y: 4.28, h: 1.05, w: 2.35, value: 'LShft', color: 'mod' },
      { row: 4, col: 2, x: 0.3, y: 4.28, h: 1.05, w: 0.95, value: 'Z', color: 'mod' },
      { row: 4, col: 3, x: 1.32, y: 4.28, h: 1.05, w: 0.95, value: 'X', color: 'alpha' },
      { row: 4, col: 4, x: 2.34, y: 4.28, h: 1.05, w: 0.95, value: 'C', color: 'alpha' },
      { row: 4, col: 5, x: 3.36, y: 4.28, h: 1.05, w: 0.95, value: 'V', color: 'alpha' },
      { row: 4, col: 6, x: 4.36, y: 4.28, h: 1.05, w: 0.95, value: 'B', color: 'alpha' },
      { row: 4, col: 7, x: 5.37, y: 4.28, h: 1.05, w: 0.95, value: 'N', color: 'alpha' },
      { row: 4, col: 8, x: 6.38, y: 4.28, h: 1.05, w: 0.95, value: 'M', color: 'alpha' },
      { row: 4, col: 9, x: 7.4, y: 4.28, h: 1.05, w: 0.95, value: '<,', color: 'mod' },
      { row: 4, col: 10, x: 8.42, y: 4.28, h: 1.05, w: 0.95, value: '>.', color: 'mod' },
      { row: 4, col: 11, x: 9.44, y: 4.28, h: 1.05, w: 0.95, value: '?/', color: 'alpha' },
      { row: 4, col: 12, x: 10.43, y: 4.28, h: 1.05, w: 1.55, value: 'RShft', color: 'alpha' },
      { row: 4, col: 13, x: 12.03, y: 4.28, h: 1.05, w: 0.95, value: '↑', color: 'alpha' },
      { row: 4, col: 15, x: 14.4, y: 4.28, h: 1.05, w: 0.95, value: '1', color: 'alpha' },
      { row: 4, col: 16, x: 15.4, y: 4.28, h: 1.05, w: 0.95, value: '2', color: 'alpha' },
      { row: 4, col: 17, x: 16.4, y: 4.28, h: 1.05, w: 0.95, value: '3', color: 'alpha' },
      { row: 4, col: 18, x: 17.4, y: 4.28, h: 2.1, w: 0.95, value: 'N.Ent', color: 'alpha' },

      { row: 5, col: 0, x: -2.13, y: 5.4, h: 1.05, w: 1.15, value: 'LCTL', color: 'alpha' },
      { row: 5, col: 1, x: -0.88, y: 5.4, h: 1.05, w: 1.15, value: 'LWin', color: 'alpha' },
      { row: 5, col: 2, x: 0.35, y: 5.4, h: 1.05, w: 1.15, value: 'LAlt', color: 'alpha' },
      { row: 5, col: 6, x: 1.6, y: 5.4, h: 1.05, w: 6.4, value: 'Space', color: 'alpha' },
      { row: 5, col: 10, x: 8.1, y: 5.4, h: 1.05, w: 1.15, value: 'RAlt', color: 'alpha' },
      { row: 5, col: 11, x: 9.33, y: 5.4, h: 1.05, w: 1.15, value: 'FN', color: 'alpha' },
      { row: 5, col: 12, x: 11.03, y: 5.4, h: 1.05, w: 0.95, value: '←', color: 'alpha' },
      { row: 5, col: 13, x: 12.03, y: 5.4, h: 1.05, w: 0.95, value: '↓', color: 'alpha' },
      { row: 5, col: 14, x: 13.03, y: 5.4, h: 1.05, w: 0.95, value: '→', color: 'alpha' },
      { row: 5, col: 16, x: 14.4, y: 5.4, h: 1.05, w: 1.95, value: '0', color: 'alpha' },
      { row: 5, col: 17, x: 16.4, y: 5.4, h: 1.05, w: 0.95, value: '.', color: 'alpha' },
    ],
  },
  customKeycodes: [
    { name: 'Left Option', title: 'Left Option', shortName: 'LOpt' },
    { name: 'Right Option', title: 'Right Option', shortName: 'ROpt' },
    { name: 'Left Cmd', title: 'Left Command', shortName: 'LCmd' },
    { name: 'Right Cmd', title: 'Right Command', shortName: 'RCmd' },
    { name: 'Mission Control', title: 'Mission Control, available in macOS', shortName: 'MCtrl' },
    { name: 'Launchpad', title: 'Launchpad, available in macOS', shortName: 'LPad' },
    { name: 'Task View', title: 'Task View in Windows', shortName: 'Task' },
    { name: 'File Explorer', title: 'File Explorer in Windows', shortName: 'File' },
    { name: 'Screenshot', title: 'Screenshot in macOS', shortName: 'SShot' },
    { name: 'Cortana', title: 'Cortana in Windows', shortName: 'Cortana' },
    { name: 'Siri', title: 'Siri in macOS', shortName: 'Siri' },
    { name: 'Bluetooth Host 1', title: 'Bluetooth Host 1', shortName: 'BT1' },
    { name: 'Bluetooth Host 2', title: 'Bluetooth Host 2', shortName: 'BT2' },
    { name: 'Bluetooth Host 3', title: 'Bluetooth Host 3', shortName: 'BT3' },
    { name: 'Battery Level', title: 'Show battery level', shortName: 'Batt' },
  ],
};
