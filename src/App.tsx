import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Monitor,
  Moon,
  Plug,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  Unplug,
} from 'lucide-react';
import { CUSTOM_LIGHTING_MODE, M96_DEFINITION } from './data/m96Layout';
import {
  MacroSlot,
  ViaKeyboardClient,
  decodeViaBytesToMacros,
  findOrRequestKeyboardDevice,
  hsvBytesToHex,
} from './protocols/viaKeyboard';
import { ScreenHidClient, connectScreenDevice } from './protocols/screenHid';
import { KeymapPanel } from './components/KeymapPanel';
import { LightingPanel } from './components/LightingPanel';
import { MacroPanel } from './components/MacroPanel';
import { ScreenPanel } from './components/ScreenPanel';
import { SettingsPanel } from './components/SettingsPanel';

type NavTab = 'keymap' | 'lighting' | 'macros' | 'screen' | 'settings';

interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  msg: string;
}

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('mash-theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [activeTab, setActiveTab] = useState<NavTab>('keymap');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const kbClientRef = useRef<ViaKeyboardClient | null>(null);
  const screenClientRef = useRef<ScreenHidClient | null>(null);

  const [keyboardConnected, setKeyboardConnected] = useState(false);
  const [connectingKb, setConnectingKb] = useState(false);
  const [screenConnected, setScreenConnected] = useState(false);
  const [connectingScreen, setConnectingScreen] = useState(false);

  const [protocolVersion, setProtocolVersion] = useState(12);
  const [firmwareVersion, setFirmwareVersion] = useState<number | null>(null);
  const [layerCount, setLayerCount] = useState(4);
  const [currentLayer, setCurrentLayer] = useState(0);
  const [layersMatrix, setLayersMatrix] = useState<number[][]>([]);
  const [encoderState, setEncoderState] = useState({
    press: 0,
    clockwise: 0,
    counterClockwise: 0,
  });

  const [macroCount, setMacroCount] = useState(16);
  const [macroBufferSize, setMacroBufferSize] = useState(1024);
  const [macros, setMacros] = useState<MacroSlot[]>(() =>
    Array.from({ length: 16 }, (_, id) => ({ id, list: [] })),
  );

  const [rgbMode, setRgbMode] = useState(1);
  const [brightnessStep, setBrightnessStep] = useState(3);
  const [speedStep, setSpeedStep] = useState(3);
  const [effectColorHex, setEffectColorHex] = useState('#00d1bc');
  const [sleepTimeout, setSleepTimeout] = useState(3);
  const [perKeyColors, setPerKeyColors] = useState<Record<string, string>>({});

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('mash-theme', theme);
  }, [theme]);

  const notify = useCallback((kind: 'success' | 'error' | 'info', msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, kind, msg }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const loadEncoderForLayer = useCallback(
    async (client: ViaKeyboardClient, layer: number) => {
      const encoderKey = M96_DEFINITION.layouts.keys.find((k) => k.ei !== undefined);
      if (!encoderKey) return;
      try {
        const [press, clockwise, counterClockwise] = await Promise.all([
          client.getKey(layer, encoderKey.row, encoderKey.col),
          client.getEncoderValue(layer, encoderKey.ei ?? 0, true),
          client.getEncoderValue(layer, encoderKey.ei ?? 0, false),
        ]);
        setEncoderState({ press, clockwise, counterClockwise });
      } catch {
        // ignore if firmware omits encoder support
      }
    },
    [],
  );

  const loadAllKeyboardData = useCallback(
    async (client: ViaKeyboardClient) => {
      const proto = await client.getProtocolVersion();
      setProtocolVersion(proto > 0 ? proto : 12);

      const fw = await client.getFirmwareVersion();
      setFirmwareVersion(fw);

      const lCount = await client.getLayerCount();
      setLayerCount(lCount);

      const { rows, cols } = M96_DEFINITION.matrix;
      const allLayers: number[][] = [];
      for (let l = 0; l < lCount; l += 1) {
        allLayers.push(await client.readLayerMatrix(rows, cols, l));
      }
      setLayersMatrix(allLayers);

      await loadEncoderForLayer(client, 0);

      try {
        const [mCount, mBufSize, mBytes] = await Promise.all([
          client.getMacroCount(),
          client.getMacroBufferSize(),
          client.getMacroBytes(),
        ]);
        setMacroCount(mCount);
        setMacroBufferSize(mBufSize);
        setMacros(decodeViaBytesToMacros(mBytes, mCount));
      } catch {
        // ignore macro read failures on older firmware
      }

      try {
        const [mode, bri, spd, sleep] = await Promise.all([
          client.getRGBMode(),
          client.getEffectBrightness(),
          client.getEffectSpeed(),
          client.getSleepTimeout(),
        ]);
        setRgbMode(mode);
        setBrightnessStep(
          Math.max(
            0,
            Math.min(5, Math.floor(bri / M96_DEFINITION.lighting.lightness.step)),
          ),
        );
        setSpeedStep(
          Math.max(
            1,
            Math.min(5, Math.floor(spd / M96_DEFINITION.lighting.speed.step)),
          ),
        );
        setSleepTimeout(sleep);

        if (mode === CUSTOM_LIGHTING_MODE) {
          const colors = await client.getKeyColors(rows, cols);
          const colorMap: Record<string, string> = {};
          for (const entry of colors) {
            colorMap[`${entry.row},${entry.col}`] = hsvBytesToHex(entry.hue, entry.sat, true);
          }
          setPerKeyColors(colorMap);
        }
      } catch {
        // ignore lighting query errors if unsupported
      }
    },
    [loadEncoderForLayer],
  );

  const handleConnectKeyboard = useCallback(
    async (forcePicker = false) => {
      if (connectingKb) return;
      setConnectingKb(true);
      try {
        if (kbClientRef.current) {
          await kbClientRef.current.dispose(true);
          kbClientRef.current = null;
        }
        const dev = await findOrRequestKeyboardDevice(forcePicker);
        const client = new ViaKeyboardClient(dev);
        await client.open();
        client.onDisconnect(() => {
          if (kbClientRef.current === client) {
            kbClientRef.current = null;
            setKeyboardConnected(false);
            notify('info', 'Keyboard disconnected.');
          }
        });
        kbClientRef.current = client;
        setKeyboardConnected(true);
        await loadAllKeyboardData(client);
        notify('success', `Connected keyboard: ${dev.productName || 'MASH M96'}`);
      } catch (err) {
        if (forcePicker) {
          notify('error', err instanceof Error ? err.message : 'Failed to connect keyboard.');
        }
      } finally {
        setConnectingKb(false);
      }
    },
    [connectingKb, loadAllKeyboardData, notify],
  );

  const handleDisconnectKeyboard = async () => {
    if (kbClientRef.current) {
      await kbClientRef.current.dispose(true);
      kbClientRef.current = null;
    }
    setKeyboardConnected(false);
  };

  const handleConnectScreen = useCallback(
    async (forcePicker = false) => {
      if (connectingScreen) return;
      setConnectingScreen(true);
      try {
        if (screenClientRef.current) {
          await screenClientRef.current.dispose(true);
          screenClientRef.current = null;
        }
        const dev = await connectScreenDevice(forcePicker);
        const client = new ScreenHidClient(dev);
        await client.open();
        client.onDisconnect(() => {
          if (screenClientRef.current === client) {
            screenClientRef.current = null;
            setScreenConnected(false);
            notify('info', 'LCD screen disconnected.');
          }
        });
        screenClientRef.current = client;
        setScreenConnected(true);
        notify('success', `Connected LCD screen: ${dev.productName || 'MK21T_LCD'}`);
      } catch (err) {
        if (forcePicker) {
          notify('error', err instanceof Error ? err.message : 'Failed to connect screen.');
        }
      } finally {
        setConnectingScreen(false);
      }
    },
    [connectingScreen, notify],
  );

  const handleDisconnectScreen = async () => {
    if (screenClientRef.current) {
      await screenClientRef.current.dispose(true);
      screenClientRef.current = null;
    }
    setScreenConnected(false);
  };

  useEffect(() => {
    void handleConnectKeyboard(false);
    void handleConnectScreen(false);

    const onHidConnect = () => {
      if (!kbClientRef.current) void handleConnectKeyboard(false);
      if (!screenClientRef.current) void handleConnectScreen(false);
    };
    navigator.hid?.addEventListener('connect', onHidConnect);
    return () => {
      navigator.hid?.removeEventListener('connect', onHidConnect);
    };
    // Run once on mount + clean up listener
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChangeLayer = (layer: number) => {
    setCurrentLayer(layer);
    if (kbClientRef.current && keyboardConnected) {
      void loadEncoderForLayer(kbClientRef.current, layer);
    }
  };

  const handleUpdateCell = (layer: number, row: number, col: number, keycode: number) => {
    const cols = M96_DEFINITION.matrix.cols;
    setLayersMatrix((prev) =>
      prev.map((layerData, lIdx) => {
        if (lIdx !== layer) return layerData;
        const copy = [...layerData];
        copy[row * cols + col] = keycode;
        return copy;
      }),
    );
  };

  const handleUpdateEncoder = async (
    action: 'press' | 'clockwise' | 'counterClockwise',
    keycode: number,
  ) => {
    const client = kbClientRef.current;
    const encoderKey = M96_DEFINITION.layouts.keys.find((k) => k.ei !== undefined);
    if (!client || !keyboardConnected || !encoderKey) return;
    if (action === 'press') {
      await client.setKey(currentLayer, encoderKey.row, encoderKey.col, keycode);
      handleUpdateCell(currentLayer, encoderKey.row, encoderKey.col, keycode);
    } else {
      await client.setEncoderValue(
        currentLayer,
        encoderKey.ei ?? 0,
        action === 'clockwise',
        keycode,
      );
    }
    setEncoderState((prev) => ({ ...prev, [action]: keycode }));
  };

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'keymap', label: 'Keymap', icon: <Keyboard size={18} /> },
    { id: 'lighting', label: 'Lighting', icon: <Sparkles size={18} /> },
    { id: 'macros', label: 'Macros', icon: <Sliders size={18} /> },
    { id: 'screen', label: 'LCD Screen', icon: <Monitor size={18} /> },
    { id: 'settings', label: 'Settings & Setup', icon: <Settings size={18} /> },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">MASH</span>
          <span className="brand-sub">M96 Offline Configurator</span>
        </div>

        <div className="topbar-controls">
          <div className="device-pill-group">
            <span className={`status-pill ${keyboardConnected ? 'status-pill--on' : ''}`}>
              <i />
              Keyboard {keyboardConnected ? 'Connected' : 'Disconnected'}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={connectingKb}
              onClick={() =>
                keyboardConnected
                  ? void handleDisconnectKeyboard()
                  : void handleConnectKeyboard(true)
              }
            >
              {keyboardConnected ? <Unplug size={14} /> : <Plug size={14} />}
              {connectingKb ? 'Connecting…' : keyboardConnected ? 'Disconnect' : 'Connect Keyboard'}
            </button>
          </div>

          <div className="device-pill-group">
            <span className={`status-pill ${screenConnected ? 'status-pill--on' : ''}`}>
              <i />
              Screen {screenConnected ? 'Connected' : 'Disconnected'}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={connectingScreen}
              onClick={() =>
                screenConnected
                  ? void handleDisconnectScreen()
                  : void handleConnectScreen(true)
              }
            >
              {screenConnected ? <Unplug size={14} /> : <Plug size={14} />}
              {connectingScreen ? 'Connecting…' : screenConnected ? 'Disconnect' : 'Connect Screen'}
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Toggle theme"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      <div className="workspace-body">
        <nav className="sidebar" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeTab === item.id ? 'nav-item--active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <main className="main-content">
          {activeTab === 'keymap' && (
            <KeymapPanel
              client={kbClientRef.current}
              connected={keyboardConnected}
              protocolVersion={protocolVersion}
              layerCount={layerCount}
              macroCount={macroCount}
              currentLayer={currentLayer}
              onChangeLayer={handleChangeLayer}
              layersMatrix={layersMatrix}
              onUpdateCell={handleUpdateCell}
              onReloadAll={async () => {
                if (kbClientRef.current) await loadAllKeyboardData(kbClientRef.current);
              }}
              encoderState={encoderState}
              onUpdateEncoder={handleUpdateEncoder}
              notify={notify}
            />
          )}

          {activeTab === 'lighting' && (
            <LightingPanel
              client={kbClientRef.current}
              connected={keyboardConnected}
              rgbMode={rgbMode}
              brightnessStep={brightnessStep}
              speedStep={speedStep}
              effectColorHex={effectColorHex}
              sleepTimeout={sleepTimeout}
              perKeyColors={perKeyColors}
              onUpdateState={(patch) => {
                if (patch.rgbMode !== undefined) setRgbMode(patch.rgbMode);
                if (patch.brightnessStep !== undefined) setBrightnessStep(patch.brightnessStep);
                if (patch.speedStep !== undefined) setSpeedStep(patch.speedStep);
                if (patch.effectColorHex !== undefined) setEffectColorHex(patch.effectColorHex);
                if (patch.sleepTimeout !== undefined) setSleepTimeout(patch.sleepTimeout);
                if (patch.perKeyColors !== undefined) setPerKeyColors(patch.perKeyColors);
              }}
              notify={notify}
            />
          )}

          {activeTab === 'macros' && (
            <MacroPanel
              client={kbClientRef.current}
              connected={keyboardConnected}
              protocolVersion={protocolVersion}
              macroCount={macroCount}
              macroBufferSize={macroBufferSize}
              macros={macros}
              onChangeMacros={setMacros}
              onReloadMacros={async () => {
                if (!kbClientRef.current) return;
                const bytes = await kbClientRef.current.getMacroBytes();
                setMacros(decodeViaBytesToMacros(bytes, macroCount));
                notify('success', 'Macros reloaded from keyboard.');
              }}
              notify={notify}
            />
          )}

          {activeTab === 'screen' && (
            <ScreenPanel
              screenClient={screenClientRef.current}
              connected={screenConnected}
              onConnectScreen={() => handleConnectScreen(true)}
              notify={notify}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPanel
              client={kbClientRef.current}
              keyboardConnected={keyboardConnected}
              screenConnected={screenConnected}
              protocolVersion={protocolVersion}
              firmwareVersion={firmwareVersion}
              onAfterFirmwareReset={() => handleConnectKeyboard(false)}
              notify={notify}
            />
          )}
        </main>
      </div>

      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast toast--${t.kind}`}>
              {t.msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default App;
