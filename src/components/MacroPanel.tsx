import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Circle,
  Download,
  RefreshCw,
  Save,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { domCodeToQmkKeycode } from '../data/keycodes';
import {
  MacroAction,
  MacroSlot,
  ViaKeyboardClient,
  encodeMacrosToViaBytes,
} from '../protocols/viaKeyboard';

export interface MacroPanelProps {
  client: ViaKeyboardClient | null;
  connected: boolean;
  protocolVersion: number;
  macroCount: number;
  macroBufferSize: number;
  macros: MacroSlot[];
  onChangeMacros: (next: MacroSlot[]) => void;
  onReloadMacros: () => Promise<void>;
  notify: (kind: 'success' | 'error' | 'info', msg: string) => void;
}

export const MacroPanel: React.FC<MacroPanelProps> = ({
  client,
  connected,
  protocolVersion,
  macroCount,
  macroBufferSize,
  macros,
  onChangeMacros,
  onReloadMacros,
  notify,
}) => {
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [selectedActionIdx, setSelectedActionIdx] = useState(-1);
  const [recording, setRecording] = useState(false);
  const [useFixedDelay, setUseFixedDelay] = useState(false);
  const [fixedDelayMs, setFixedDelayMs] = useState(20);
  const [saving, setSaving] = useState(false);
  const lastEventTimeRef = useRef<number>(0);
  const importRef = useRef<HTMLInputElement | null>(null);

  const activeSlot = macros[selectedSlot] ?? { id: selectedSlot, list: [] };

  const byteStats = useMemo(() => {
    try {
      const encoded = encodeMacrosToViaBytes(macros, macros.length || macroCount, protocolVersion);
      return { bytes: encoded.length, error: null as string | null };
    } catch (err) {
      return {
        bytes: 0,
        error: err instanceof Error ? err.message : 'Invalid macro data.',
      };
    }
  }, [macros, macroCount, protocolVersion]);

  useEffect(() => {
    if (!recording) return;
    lastEventTimeRef.current = performance.now();

    const pushEvent = (action: 'keydown' | 'keyup', domCode: string) => {
      const qmk = domCodeToQmkKeycode(domCode);
      if (!qmk) return;
      const now = performance.now();
      const elapsed = useFixedDelay
        ? Math.max(0, Math.round(fixedDelayMs))
        : Math.max(0, Math.round(now - lastEventTimeRef.current));
      lastEventTimeRef.current = now;

      onChangeMacros(
        macros.map((slot, idx) => {
          if (idx !== selectedSlot) return slot;
          const nextList = [...slot.list];
          if (nextList.length > 0) {
            nextList[nextList.length - 1] = {
              ...nextList[nextList.length - 1],
              delay: elapsed,
            };
          }
          nextList.push({ action, code: qmk, delay: 0 });
          return { ...slot, list: nextList };
        }),
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      pushEvent('keydown', e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      pushEvent('keyup', e.code);
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [recording, selectedSlot, macros, onChangeMacros, useFixedDelay, fixedDelayMs]);

  const updateSlotList = (nextList: MacroAction[]) => {
    onChangeMacros(
      macros.map((slot, idx) => (idx === selectedSlot ? { ...slot, list: nextList } : slot)),
    );
  };

  const moveAction = (from: number, to: number) => {
    if (from < 0 || to < 0 || from >= activeSlot.list.length || to >= activeSlot.list.length) {
      return;
    }
    const copy = [...activeSlot.list];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    updateSlotList(copy);
    setSelectedActionIdx(to);
  };

  const handleSaveToKeyboard = async () => {
    if (!client || !connected) {
      notify('error', 'Connect the keyboard first to save macros.');
      return;
    }
    setSaving(true);
    try {
      const encoded = encodeMacrosToViaBytes(macros, macros.length || macroCount, protocolVersion);
      await client.setMacroBytes(encoded);
      notify('success', `Saved ${encoded.length} macro bytes to keyboard.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save macros.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ macros }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mash-m96-macros-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { macros?: MacroSlot[] };
      if (!Array.isArray(parsed.macros)) throw new Error('Invalid macro JSON file.');
      const normalized: MacroSlot[] = Array.from({ length: macroCount }, (_, id) => ({
        id,
        list: Array.isArray(parsed.macros?.[id]?.list) ? parsed.macros[id].list : [],
      }));
      onChangeMacros(normalized);
      notify('info', 'Macros loaded locally. Click "Save to Keyboard" to write them.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to import macros.');
    }
  };

  return (
    <div className="macro-layout">
      <aside className="card macro-slots-sidebar">
        <div className="card-header-row">
          <h3>Macro Slots</h3>
          <span className="muted-inline">
            {byteStats.bytes} / {macroBufferSize} B
          </span>
        </div>
        <div className="slot-list">
          {Array.from({ length: macroCount }, (_, idx) => {
            const count = macros[idx]?.list.length ?? 0;
            return (
              <button
                key={idx}
                type="button"
                className={`effect-item ${selectedSlot === idx ? 'effect-item--active' : ''}`}
                onClick={() => {
                  setRecording(false);
                  setSelectedSlot(idx);
                  setSelectedActionIdx(-1);
                }}
              >
                <span>Macro M{idx}</span>
                <small>{count} events</small>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="panel-stack">
        <div className="card">
          <div className="toolbar-row">
            <div className="toolbar-actions">
              <button
                type="button"
                className={`btn ${recording ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => setRecording((r) => !r)}
              >
                {recording ? <Square size={15} /> : <Circle size={15} />}
                {recording ? 'Stop Recording' : 'Start Recording'}
              </button>

              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={useFixedDelay}
                  onChange={(e) => setUseFixedDelay(e.target.checked)}
                />
                Fixed delay (ms):
              </label>
              <input
                type="number"
                className="num-input"
                min={0}
                max={60000}
                disabled={!useFixedDelay}
                value={fixedDelayMs}
                onChange={(e) => setFixedDelayMs(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>

            <div className="toolbar-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!connected || saving}
                onClick={() => void onReloadMacros()}
              >
                <RefreshCw size={15} />
                Reload
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleExport}>
                <Download size={15} />
                Export
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => importRef.current?.click()}
              >
                <Upload size={15} />
                Import
              </button>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={handleImport}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={!connected || saving || !!byteStats.error}
                onClick={() => void handleSaveToKeyboard()}
              >
                <Save size={15} />
                {saving ? 'Saving…' : 'Save to Keyboard'}
              </button>
            </div>
          </div>

          {recording && (
            <div className="banner banner--info">
              Recording keystrokes into <strong>M{selectedSlot}</strong>. Press keys on your
              keyboard now, then click <strong>Stop Recording</strong>.
            </div>
          )}

          {byteStats.error && <div className="banner banner--error">{byteStats.error}</div>}
        </div>

        <div className="card">
          <div className="card-header-row">
            <strong>
              Macro M{selectedSlot} Sequence ({activeSlot.list.length} steps)
            </strong>
            <div className="toolbar-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={selectedActionIdx <= 0}
                onClick={() => moveAction(selectedActionIdx, selectedActionIdx - 1)}
              >
                <ArrowUp size={14} />
                Up
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={
                  selectedActionIdx < 0 || selectedActionIdx >= activeSlot.list.length - 1
                }
                onClick={() => moveAction(selectedActionIdx, selectedActionIdx + 1)}
              >
                <ArrowDown size={14} />
                Down
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={selectedActionIdx < 0}
                onClick={() => {
                  updateSlotList(activeSlot.list.filter((_, idx) => idx !== selectedActionIdx));
                  setSelectedActionIdx(-1);
                }}
              >
                <Trash2 size={14} />
                Delete Step
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={activeSlot.list.length === 0}
                onClick={() => {
                  updateSlotList([]);
                  setSelectedActionIdx(-1);
                }}
              >
                Clear Slot
              </button>
            </div>
          </div>

          {activeSlot.list.length === 0 ? (
            <p className="muted-sub">
              No actions in M{selectedSlot}. Click "Start Recording" to capture keystrokes, then
              map M{selectedSlot} to a key in the Keymap tab.
            </p>
          ) : (
            <div className="macro-table-wrap">
              <table className="macro-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Action</th>
                    <th>Keycode</th>
                    <th>Delay After (ms)</th>
                  </tr>
                </thead>
                <tbody>
                  {activeSlot.list.map((step, idx) => (
                    <tr
                      key={idx}
                      className={selectedActionIdx === idx ? 'row-selected' : ''}
                      onClick={() => setSelectedActionIdx(idx)}
                    >
                      <td>{idx + 1}</td>
                      <td>
                        <select
                          className="select-input select-input--compact"
                          value={step.action}
                          onChange={(e) => {
                            const next = activeSlot.list.map((s, sIdx) =>
                              sIdx === idx
                                ? { ...s, action: e.target.value as 'keydown' | 'keyup' }
                                : s,
                            );
                            updateSlotList(next);
                          }}
                        >
                          <option value="keydown">Press (keydown)</option>
                          <option value="keyup">Release (keyup)</option>
                        </select>
                      </td>
                      <td>
                        <code>{step.code}</code>
                      </td>
                      <td>
                        <input
                          type="number"
                          className="num-input"
                          min={0}
                          max={60000}
                          value={step.delay}
                          onChange={(e) => {
                            const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                            const next = activeSlot.list.map((s, sIdx) =>
                              sIdx === idx ? { ...s, delay: val } : s,
                            );
                            updateSlotList(next);
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
