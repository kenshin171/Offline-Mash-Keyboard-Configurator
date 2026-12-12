import React, { useState } from 'react';
import { Eraser, PaintBucket } from 'lucide-react';
import {
  CUSTOM_LIGHTING_MODE,
  LayoutKeyDef,
  M96_DEFINITION,
  SLEEP_TIMEOUT_OPTIONS,
} from '../data/m96Layout';
import { ViaKeyboardClient, hexToHsvBytes } from '../protocols/viaKeyboard';
import { KeyboardCanvas } from './KeyboardCanvas';

const PRESET_SWATCHES = [
  '#00d1bc',
  '#38bdf8',
  '#6366f1',
  '#a855f7',
  '#ec4899',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#ffffff',
];

export interface LightingPanelProps {
  client: ViaKeyboardClient | null;
  connected: boolean;
  rgbMode: number;
  brightnessStep: number; // 0..5
  speedStep: number; // 1..5
  effectColorHex: string;
  sleepTimeout: number;
  perKeyColors: Record<string, string>;
  onUpdateState: (patch: {
    rgbMode?: number;
    brightnessStep?: number;
    speedStep?: number;
    effectColorHex?: string;
    sleepTimeout?: number;
    perKeyColors?: Record<string, string>;
  }) => void;
  notify: (kind: 'success' | 'error' | 'info', msg: string) => void;
}

export const LightingPanel: React.FC<LightingPanelProps> = ({
  client,
  connected,
  rgbMode,
  brightnessStep,
  speedStep,
  effectColorHex,
  sleepTimeout,
  perKeyColors,
  onUpdateState,
  notify,
}) => {
  const [paintHex, setPaintHex] = useState('#00d1bc');
  const [busy, setBusy] = useState(false);

  const isCustomMode = rgbMode === CUSTOM_LIGHTING_MODE;
  const lightStep = M96_DEFINITION.lighting.lightness.step; // 36
  const speedStepScale = M96_DEFINITION.lighting.speed.step; // 51

  const applyEffectMode = async (mode: number) => {
    onUpdateState({ rgbMode: mode });
    if (!client || !connected) return;
    try {
      await client.setRGBMode(mode);
      await client.saveLighting();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to change RGB mode.');
    }
  };

  const applyBrightness = async (step: number) => {
    onUpdateState({ brightnessStep: step });
    if (!client || !connected) return;
    try {
      await client.setEffectBrightness(step * lightStep);
      await client.saveLighting();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to set brightness.');
    }
  };

  const applySpeed = async (step: number) => {
    onUpdateState({ speedStep: step });
    if (!client || !connected) return;
    try {
      await client.setEffectSpeed(step * speedStepScale);
      await client.saveLighting();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to set effect speed.');
    }
  };

  const applyEffectColor = async (hex: string) => {
    onUpdateState({ effectColorHex: hex });
    if (!client || !connected) return;
    const { hue, sat } = hexToHsvBytes(hex);
    try {
      await client.setEffectColor(hue, sat);
      await client.saveLighting();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to set effect color.');
    }
  };

  const applySleepTimeout = async (val: number) => {
    onUpdateState({ sleepTimeout: val });
    if (!client || !connected) return;
    try {
      await client.setSleepTimeout(val);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to set sleep timeout.');
    }
  };

  const paintSingleKey = async (k: LayoutKeyDef) => {
    const keyId = `${k.row},${k.col}`;
    const current = perKeyColors[keyId] ?? '#000000';
    const nextColor = current.toLowerCase() === paintHex.toLowerCase() ? '#000000' : paintHex;
    const nextMap = { ...perKeyColors, [keyId]: nextColor };
    onUpdateState({ perKeyColors: nextMap });

    if (!client || !connected) {
      notify('error', 'Connect keyboard to save per-key RGB to device.');
      return;
    }
    const { hue, sat } =
      nextColor === '#000000' ? { hue: 0, sat: 0 } : hexToHsvBytes(nextColor);
    try {
      await client.setKeyColor(k.row, k.col, hue, sat);
      await client.saveKeyColor();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to set key color.');
    }
  };

  const fillOrClearAll = async (targetHex: string) => {
    const nextMap: Record<string, string> = {};
    for (const k of M96_DEFINITION.layouts.keys) {
      nextMap[`${k.row},${k.col}`] = targetHex;
    }
    onUpdateState({ perKeyColors: nextMap });
    if (!client || !connected) return;

    setBusy(true);
    try {
      const { hue, sat } =
        targetHex === '#000000' ? { hue: 0, sat: 0 } : hexToHsvBytes(targetHex);
      for (const k of M96_DEFINITION.layouts.keys) {
        await client.setKeyColor(k.row, k.col, hue, sat);
      }
      await client.saveKeyColor();
      notify('success', targetHex === '#000000' ? 'Cleared all custom key LEDs.' : 'Filled all keys.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update per-key colors.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lighting-layout">
      <aside className="card lighting-effects-sidebar">
        <h3>Lighting Effects</h3>
        <div className="effect-list" role="listbox" aria-label="Lighting Effects">
          {M96_DEFINITION.lighting.underglowEffects.map(([name, id]) => (
            <button
              key={id}
              type="button"
              role="option"
              aria-selected={rgbMode === id}
              className={`effect-item ${rgbMode === id ? 'effect-item--active' : ''}`}
              onClick={() => void applyEffectMode(id)}
            >
              <span>{name}</span>
              <small>#{id}</small>
            </button>
          ))}
          <button
            type="button"
            role="option"
            aria-selected={isCustomMode}
            className={`effect-item ${isCustomMode ? 'effect-item--active' : ''}`}
            onClick={() => void applyEffectMode(CUSTOM_LIGHTING_MODE)}
          >
            <span>Custom Per-Key Light</span>
            <small>#{CUSTOM_LIGHTING_MODE}</small>
          </button>
        </div>
      </aside>

      <div className="panel-stack">
        <div className="card lighting-controls-grid">
          <div className="control-block">
            <div className="control-label">
              <span>Brightness</span>
              <strong>{brightnessStep} / 5</strong>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={1}
              value={brightnessStep}
              onChange={(e) => void applyBrightness(Number(e.target.value))}
            />
          </div>

          <div className="control-block">
            <div className="control-label">
              <span>Animation Speed</span>
              <strong>{speedStep} / 5</strong>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={speedStep}
              onChange={(e) => void applySpeed(Number(e.target.value))}
            />
          </div>

          <div className="control-block">
            <div className="control-label">
              <span>{isCustomMode ? 'Brush Color' : 'Effect Color'}</span>
              <code>{isCustomMode ? paintHex : effectColorHex}</code>
            </div>
            <div className="color-picker-row">
              <input
                type="color"
                value={isCustomMode ? paintHex : effectColorHex}
                onChange={(e) => {
                  if (isCustomMode) setPaintHex(e.target.value);
                  else void applyEffectColor(e.target.value);
                }}
              />
              <div className="swatch-row">
                {PRESET_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className="swatch-btn"
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                    onClick={() => {
                      if (isCustomMode) setPaintHex(hex);
                      else void applyEffectColor(hex);
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="control-block">
            <div className="control-label">
              <span>Sleep Timeout</span>
            </div>
            <select
              className="select-input"
              value={sleepTimeout}
              onChange={(e) => void applySleepTimeout(Number(e.target.value))}
            >
              {SLEEP_TIMEOUT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card">
          <div className="card-header-row">
            <div>
              <strong>
                {isCustomMode
                  ? 'Custom Per-Key Painter (Click any key to toggle LED color)'
                  : 'Keyboard Lighting Preview'}
              </strong>
              <p className="muted-sub">
                {isCustomMode
                  ? 'Per-key colors are written in real time using Custom Light mode (#45).'
                  : 'Select "Custom Per-Key Light" on the left to paint individual keys.'}
              </p>
            </div>
            {isCustomMode && (
              <div className="toolbar-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={busy}
                  onClick={() => void fillOrClearAll(paintHex)}
                >
                  <PaintBucket size={15} />
                  Fill All Keys
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={busy}
                  onClick={() => void fillOrClearAll('#000000')}
                >
                  <Eraser size={15} />
                  Clear All
                </button>
              </div>
            )}
          </div>

          <KeyboardCanvas
            protocolVersion={12}
            selectedPos={null}
            perKeyColors={perKeyColors}
            colorMode={isCustomMode}
            onSelectKey={(k) => {
              if (isCustomMode) void paintSingleKey(k);
            }}
          />
        </div>
      </div>
    </div>
  );
};
