import React, { useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Search, Upload } from 'lucide-react';
import { LayoutKeyDef, M96_DEFINITION } from '../data/m96Layout';
import { byteToKeycodeLabel, getKeycodeCategories, keycodeStringToByte } from '../data/keycodes';
import { ViaKeyboardClient } from '../protocols/viaKeyboard';
import { KeyboardCanvas } from './KeyboardCanvas';

export interface KeymapPanelProps {
  client: ViaKeyboardClient | null;
  connected: boolean;
  protocolVersion: number;
  layerCount: number;
  macroCount: number;
  currentLayer: number;
  onChangeLayer: (layer: number) => void;
  layersMatrix: number[][];
  onUpdateCell: (layer: number, row: number, col: number, keycode: number) => void;
  onReloadAll: () => Promise<void>;
  encoderState: { press: number; clockwise: number; counterClockwise: number };
  onUpdateEncoder: (
    action: 'press' | 'clockwise' | 'counterClockwise',
    keycode: number,
  ) => Promise<void>;
  notify: (kind: 'success' | 'error' | 'info', msg: string) => void;
}

export const KeymapPanel: React.FC<KeymapPanelProps> = ({
  client,
  connected,
  protocolVersion,
  layerCount,
  macroCount,
  currentLayer,
  onChangeLayer,
  layersMatrix,
  onUpdateCell,
  onReloadAll,
  encoderState,
  onUpdateEncoder,
  notify,
}) => {
  const [selectedKey, setSelectedKey] = useState<LayoutKeyDef | null>(
    M96_DEFINITION.layouts.keys[0],
  );
  const [encoderTarget, setEncoderTarget] = useState<'press' | 'clockwise' | 'counterClockwise'>(
    'press',
  );
  const [activeCategory, setActiveCategory] = useState('basic');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(
    () => getKeycodeCategories(M96_DEFINITION.customKeycodes, macroCount, layerCount),
    [macroCount, layerCount],
  );

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      return categories.flatMap((cat) =>
        cat.items.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.code.toLowerCase().includes(q) ||
            (item.title ?? '').toLowerCase().includes(q),
        ),
      );
    }
    return categories.find((c) => c.id === activeCategory)?.items ?? [];
  }, [categories, activeCategory, search]);

  const currentMatrix = layersMatrix[currentLayer];
  const isEncoderSelected = selectedKey?.ei !== undefined;

  const assignCodeToKey = async (target: LayoutKeyDef, code: string) => {
    const kc = keycodeStringToByte(code, protocolVersion);
    if (!client || !connected) {
      notify('error', 'Connect the keyboard (wired USB mode) to write key bindings.');
      return;
    }

    setBusy(true);
    try {
      if (target.ei !== undefined && encoderTarget !== 'press') {
        await onUpdateEncoder(encoderTarget, kc);
      } else {
        await client.setKey(currentLayer, target.row, target.col, kc);
        onUpdateCell(currentLayer, target.row, target.col, kc);
        if (target.ei !== undefined) {
          await onUpdateEncoder('press', kc);
        }
      }
      notify('success', `Mapped ${target.value} → ${code}`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to write keycode.');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = () => {
    const payload = {
      keyboard: M96_DEFINITION.name,
      protocolVersion,
      layerCount,
      layers: layersMatrix,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mash-m96-keymap-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    if (!client || !connected) {
      notify('error', 'Connect the keyboard first before importing a keymap.');
      return;
    }

    setBusy(true);
    try {
      const parsed = JSON.parse(await file.text()) as { layers?: number[][] };
      if (!Array.isArray(parsed.layers) || parsed.layers.length === 0) {
        throw new Error('Invalid keymap JSON: missing "layers" array.');
      }
      await client.writeRawMatrix(
        M96_DEFINITION.matrix.rows,
        M96_DEFINITION.matrix.cols,
        parsed.layers,
      );
      await onReloadAll();
      notify('success', 'Keymap imported and written to keyboard.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to import keymap.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetEeprom = async () => {
    if (!client || !connected) return;
    setConfirmReset(false);
    setBusy(true);
    try {
      await client.resetEEPROM();
      await onReloadAll();
      notify('success', 'Keyboard EEPROM reset to factory defaults.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to reset EEPROM.');
    } finally {
      setBusy(false);
    }
  };

  const selectedAssigned =
    selectedKey && currentMatrix
      ? byteToKeycodeLabel(
          currentMatrix[selectedKey.row * M96_DEFINITION.matrix.cols + selectedKey.col] ?? 0,
          protocolVersion,
          M96_DEFINITION.customKeycodes,
        )
      : null;

  return (
    <div className="panel-stack">
      <div className="toolbar-row">
        <div className="layer-tabs" role="tablist" aria-label="Keyboard Layers">
          {Array.from({ length: layerCount }, (_, idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={currentLayer === idx}
              className={`pill-btn ${currentLayer === idx ? 'pill-btn--active' : ''}`}
              onClick={() => onChangeLayer(idx)}
            >
              {idx === 0 ? 'Layer 0 (Main)' : idx === 1 ? 'Layer 1 (Fn)' : `Layer ${idx}`}
            </button>
          ))}
        </div>

        <div className="toolbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={layersMatrix.length === 0}
          >
            <Download size={15} />
            Export JSON
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => importInputRef.current?.click()}
            disabled={!connected || busy}
          >
            <Upload size={15} />
            Import JSON
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleImport}
          />
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmReset(true)}
            disabled={!connected || busy}
          >
            <RotateCcw size={15} />
            Reset EEPROM
          </button>
        </div>
      </div>

      <KeyboardCanvas
        layerMatrix={currentMatrix}
        protocolVersion={protocolVersion}
        selectedPos={selectedKey ? { row: selectedKey.row, col: selectedKey.col } : null}
        onSelectKey={(k) => setSelectedKey(k)}
        onDropKeycode={(k, code) => {
          setSelectedKey(k);
          void assignCodeToKey(k, code);
        }}
      />

      <div className="card">
        <div className="card-header-row">
          <div>
            <strong>
              Selected Key: {selectedKey ? selectedKey.value : 'None'}
            </strong>
            {selectedKey && (
              <span className="muted-inline">
                {' '}
                (Row {selectedKey.row}, Col {selectedKey.col}
                {selectedAssigned ? ` · Current: ${selectedAssigned.code}` : ''})
              </span>
            )}
          </div>
          {isEncoderSelected && (
            <div className="encoder-targets">
              <span>Knob Action:</span>
              {(
                [
                  ['press', 'Press', encoderState.press],
                  ['clockwise', 'Clockwise', encoderState.clockwise],
                  ['counterClockwise', 'Counter-CW', encoderState.counterClockwise],
                ] as const
              ).map(([id, label, val]) => {
                const decoded = byteToKeycodeLabel(
                  val,
                  protocolVersion,
                  M96_DEFINITION.customKeycodes,
                );
                return (
                  <button
                    key={id}
                    type="button"
                    className={`pill-btn ${encoderTarget === id ? 'pill-btn--active' : ''}`}
                    onClick={() => setEncoderTarget(id)}
                  >
                    {label}: {decoded.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="palette-toolbar">
          <div className="category-tabs">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`pill-btn ${!search && activeCategory === cat.id ? 'pill-btn--active' : ''}`}
                onClick={() => {
                  setSearch('');
                  setActiveCategory(cat.id);
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <div className="search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search keycodes (e.g. Vol, MO, F13)…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="keycode-grid">
          {visibleItems.map((item) => (
            <button
              key={item.code}
              type="button"
              className="keycode-chip"
              title={item.title ?? item.code}
              disabled={busy || !selectedKey}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(
                  'application/x-mash-keycode',
                  JSON.stringify({ code: item.code, name: item.name }),
                );
              }}
              onClick={() => {
                if (selectedKey) void assignCodeToKey(selectedKey, item.code);
              }}
            >
              <span>{item.name}</span>
              <small>{item.code}</small>
            </button>
          ))}
        </div>
      </div>

      {confirmReset && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3>Reset Keyboard EEPROM?</h3>
            <p>
              This restores all keymaps, encoders, and RGB settings on the MASH M96 back to factory
              defaults.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={handleResetEeprom}>
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
