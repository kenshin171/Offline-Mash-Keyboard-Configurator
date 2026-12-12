import React, { useEffect, useState } from 'react';
import { Check, Copy, Cpu, RefreshCw, ShieldAlert, Upload } from 'lucide-react';
import { KEYBOARD_PID, KEYBOARD_VID, SCREEN_PID, SCREEN_VID } from '../data/m96Layout';
import {
  ParsedFirmwareImage,
  flashFirmwareDfu,
  parseIntelHex,
  requestDfuUsbDevice,
} from '../protocols/dfuFlasher';
import { ViaKeyboardClient } from '../protocols/viaKeyboard';

const UDEV_SNIPPET = `SUBSYSTEM=="usb", ATTR{idVendor}=="342d", ATTR{idProduct}=="e5be", MODE="0666", GROUP="plugdev", TAG+="uaccess"
SUBSYSTEM=="hidraw", ATTRS{idVendor}=="342d", ATTRS{idProduct}=="e5be", MODE="0666", GROUP="plugdev", TAG+="uaccess"
SUBSYSTEM=="usb", ATTR{idVendor}=="2e3c", ATTR{idProduct}=="af05", MODE="0666", GROUP="plugdev", TAG+="uaccess"
SUBSYSTEM=="hidraw", ATTRS{idVendor}=="2e3c", ATTRS{idProduct}=="af05", MODE="0666", GROUP="plugdev", TAG+="uaccess"
SUBSYSTEM=="usb", ATTR{idVendor}=="342d", ATTR{idProduct}=="dfa0", MODE="0666", GROUP="plugdev", TAG+="uaccess"`;

export interface SettingsPanelProps {
  client: ViaKeyboardClient | null;
  keyboardConnected: boolean;
  screenConnected: boolean;
  protocolVersion: number;
  firmwareVersion: number | null;
  onAfterFirmwareReset: () => Promise<void>;
  notify: (kind: 'success' | 'error' | 'info', msg: string) => void;
}

interface DiagDevice {
  kind: 'HID' | 'USB';
  vid: string;
  pid: string;
  name: string;
  opened: boolean;
  detail: string;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  client,
  keyboardConnected,
  screenConnected,
  protocolVersion,
  firmwareVersion,
  onAfterFirmwareReset,
  notify,
}) => {
  const [desktopInfo, setDesktopInfo] = useState<{
    platform: string;
    arch: string;
    version: string;
    isPackaged: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [diagnostics, setDiagnostics] = useState<DiagDevice[]>([]);
  const [hexFileName, setHexFileName] = useState('');
  const [parsedHex, setParsedHex] = useState<ParsedFirmwareImage | null>(null);
  const [dfuAck, setDfuAck] = useState(false);
  const [dfuStage, setDfuStage] = useState<string | null>(null);
  const [dfuPercent, setDfuPercent] = useState(0);
  const [flashing, setFlashing] = useState(false);

  const refreshDiagnostics = async () => {
    const list: DiagDevice[] = [];
    if (navigator.hid) {
      const hidDevices = await navigator.hid.getDevices();
      for (const d of hidDevices) {
        const reportIds = d.collections
          .flatMap((c) => c.outputReports ?? [])
          .map((r) => `0x${r.reportId.toString(16)}`);
        list.push({
          kind: 'HID',
          vid: d.vendorId.toString(16).padStart(4, '0'),
          pid: d.productId.toString(16).padStart(4, '0'),
          name: d.productName || 'HID Device',
          opened: d.opened,
          detail: `${d.collections.length} collection(s)${reportIds.length ? ` · Out IDs: ${reportIds.join(', ')}` : ''}`,
        });
      }
    }
    if (navigator.usb) {
      const usbDevices = await navigator.usb.getDevices();
      for (const u of usbDevices) {
        list.push({
          kind: 'USB',
          vid: u.vendorId.toString(16).padStart(4, '0'),
          pid: u.productId.toString(16).padStart(4, '0'),
          name: u.productName || 'USB Device',
          opened: u.opened,
          detail: u.manufacturerName || 'WebUSB interface',
        });
      }
    }
    setDiagnostics(list);
  };

  useEffect(() => {
    window.mashDesktop?.getInfo().then(setDesktopInfo).catch(() => undefined);
    void refreshDiagnostics();
  }, [keyboardConnected, screenConnected]);

  const handleCopyUdev = async () => {
    await navigator.clipboard.writeText(UDEV_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSelectHex = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseIntelHex(text);
      setHexFileName(file.name);
      setParsedHex(parsed);
      setDfuStage(null);
    } catch (err) {
      setParsedHex(null);
      setHexFileName('');
      notify('error', err instanceof Error ? err.message : 'Invalid Intel HEX file.');
    }
  };

  const handleRunDfu = async () => {
    if (!parsedHex || !dfuAck) return;
    setFlashing(true);
    try {
      if (client && keyboardConnected) {
        setDfuStage('Rebooting keyboard into DFU bootloader…');
        setDfuPercent(2);
        await client.jumpToBootloader();
        await client.dispose(true);
        await new Promise((r) => setTimeout(r, 1500));
      }

      setDfuStage('Requesting DFU USB device (342d:dfa0)…');
      const usbDev = await requestDfuUsbDevice();
      await flashFirmwareDfu(usbDev, parsedHex, (stage, pct) => {
        setDfuStage(stage);
        setDfuPercent(pct);
      });
      await usbDev.close().catch(() => undefined);
      await onAfterFirmwareReset();
      notify('success', 'Firmware upgraded successfully!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firmware upgrade failed.';
      setDfuStage(`Error: ${msg}`);
      notify('error', msg);
    } finally {
      setFlashing(false);
    }
  };

  return (
    <div className="panel-stack">
      <div className="settings-two-col">
        <div className="card">
          <h3>Device & Runtime Info</h3>
          <dl className="info-grid">
            <dt>Application</dt>
            <dd>MASH Configurator (Offline) v{desktopInfo?.version ?? '1.0.0'}</dd>
            <dt>Platform</dt>
            <dd>
              {desktopInfo ? `${desktopInfo.platform} (${desktopInfo.arch})` : navigator.platform}
            </dd>
            <dt>Keyboard HID</dt>
            <dd>
              {keyboardConnected
                ? `Connected (${KEYBOARD_VID.toString(16)}:${KEYBOARD_PID.toString(16)})`
                : 'Disconnected'}
            </dd>
            <dt>Screen HID</dt>
            <dd>
              {screenConnected
                ? `Connected (${SCREEN_VID.toString(16)}:${SCREEN_PID.toString(16)})`
                : 'Disconnected'}
            </dd>
            <dt>VIA Protocol</dt>
            <dd>{protocolVersion > 0 ? `v${protocolVersion}` : '—'}</dd>
            <dt>Keyboard Firmware</dt>
            <dd>{firmwareVersion !== null ? `v${firmwareVersion}` : '—'}</dd>
          </dl>
        </div>

        <div className="card">
          <h3>Hardware Prerequisites</h3>
          <ul className="checklist">
            <li>
              <strong>Wired USB Mode Required:</strong> The 2.4G wireless dongle only exposes basic
              typing interfaces. Switch the M96 to wired USB mode to configure keys, lighting,
              macros, or the LCD.
            </li>
            <li>
              <strong>Enable Built-In LCD:</strong> Toggling the LCD off on the keyboard powers down
              the Hangsheng <code>2e3c:af05</code> controller chip completely. Ensure the LCD is
              powered ON before connecting the screen.
            </li>
          </ul>
        </div>
      </div>

      <div className="card">
        <div className="card-header-row">
          <div>
            <h3>Offline Firmware Upgrade (DFU)</h3>
            <p className="muted-sub">
              Flash a local Intel <code>.hex</code> firmware file over WebUSB (
              <code>342d:dfa0</code>). Do not unplug USB while erasing or writing.
            </p>
          </div>
          <label className="btn btn-secondary">
            <Upload size={15} />
            Select .hex File
            <input
              type="file"
              accept=".hex,text/plain"
              hidden
              disabled={flashing}
              onChange={handleSelectHex}
            />
          </label>
        </div>

        {parsedHex && (
          <div className="dfu-box">
            <div className="dfu-meta">
              <Cpu size={16} />
              <span>
                <strong>{hexFileName}</strong> · Base <code>0x{parsedHex.baseAddress.toString(16)}</code>{' '}
                · Size {(parsedHex.data.length / 1024).toFixed(1)} KB ({parsedHex.data.length} B)
              </span>
            </div>

            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={dfuAck}
                disabled={flashing}
                onChange={(e) => setDfuAck(e.target.checked)}
              />
              I confirm this firmware matches yuanyang MASH M96 (342d:e5be / DFU 342d:dfa0) and I
              will keep USB connected.
            </label>

            <div className="toolbar-actions">
              <button
                type="button"
                className="btn btn-danger"
                disabled={!dfuAck || flashing}
                onClick={() => void handleRunDfu()}
              >
                <ShieldAlert size={15} />
                {flashing ? 'Flashing Firmware…' : 'Enter DFU & Flash Firmware'}
              </button>
            </div>
          </div>
        )}

        {dfuStage && (
          <div className="progress-area">
            <div className="control-label">
              <span>{dfuStage}</span>
              <strong>{dfuPercent}%</strong>
            </div>
            <progress max={100} value={dfuPercent} />
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header-row">
          <h3>Platform Setup & Permissions</h3>
          <button type="button" className="btn btn-secondary" onClick={() => void handleCopyUdev()}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied udev rules' : 'Copy Linux udev rules'}
          </button>
        </div>

        <div className="platform-notes">
          <div>
            <h4>Linux (Ubuntu / Debian / Arch / Fedora)</h4>
            <p className="muted-sub">
              Install <code>/etc/udev/rules.d/99-mash-m96.rules</code> (or run{' '}
              <code>./scripts/install-udev-rules.sh</code>), reload udev, and join{' '}
              <code>plugdev</code>:
            </p>
            <pre className="code-block">{UDEV_SNIPPET}</pre>
          </div>
          <div className="settings-two-col">
            <div>
              <h4>macOS</h4>
              <p className="muted-sub">
                Works natively over IOKit HID & USB without extra drivers. If macOS prompts for
                Input Monitoring permission for keyboard access, allow MASH Configurator in System
                Settings → Privacy & Security.
              </p>
            </div>
            <div>
              <h4>Windows</h4>
              <p className="muted-sub">
                Keymap, Lighting, Macros, and Screen GIF/Clock work natively with built-in Windows
                HID drivers (no Zadig needed). Only DFU bootloader flashing (<code>342d:dfa0</code>)
                requires WinUSB if Windows does not auto-bind it.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header-row">
          <h3>Permitted HID & USB Diagnostics</h3>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void refreshDiagnostics()}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
        {diagnostics.length === 0 ? (
          <p className="muted-sub">No permitted HID/USB devices reported yet.</p>
        ) : (
          <div className="macro-table-wrap">
            <table className="macro-table">
              <thead>
                <tr>
                  <th>Bus</th>
                  <th>VID:PID</th>
                  <th>Product</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {diagnostics.map((d, i) => (
                  <tr key={i}>
                    <td>{d.kind}</td>
                    <td>
                      <code>
                        {d.vid}:{d.pid}
                      </code>
                    </td>
                    <td>{d.name}</td>
                    <td>{d.opened ? 'Opened' : 'Closed'}</td>
                    <td>{d.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
