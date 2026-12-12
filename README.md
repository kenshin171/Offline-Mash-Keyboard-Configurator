# MASH M96 Offline Configurator

A 100% offline, cross-platform desktop application (Linux, macOS, and Windows) for configuring **yuanyang MASH M96** keyboards (`342d:e5be`), **Hangsheng MK21T_LCD** 240×135 displays (`2e3c:af05`), and offline DFU firmware flashing (`342d:dfa0`) without `https://mash.hsgaming.cn`.

> **Note:** This project was built entirely by reverse engineering [https://mash.hsgaming.cn/](https://mash.hsgaming.cn/) using **Antigravity**.

---

## Hardware Prerequisites (All Operating Systems)

Before connecting from the app:

1. **Switch to Wired USB Mode:** The 2.4G wireless dongle only exposes basic typing interfaces. Connect the keyboard via USB cable in wired mode to configure keymaps, RGB lighting, macros, or the LCD.
2. **Power ON the Built-In LCD (Fn + Del) :** Toggling the LCD off on the keyboard powers down the Hangsheng `2e3c:af05` controller chip completely. Ensure the LCD is switched ON if you want to upload GIFs or sync the clock.

---

## Common Build Prerequisites

- **Node.js 18+** (verified on Node.js `v22.22.1` and npm `9.2.0`)
- Install project dependencies once from the repository root:

```bash
npm install
```

### Development & Verification Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server + Electron window with hot reload |
| `npm start` | Build production assets (`dist/` + `dist-electron/`) and launch Electron directly |
| `npm test` | Run unit tests (`vitest run`) |
| `npm run typecheck` | Run TypeScript type checks (`tsc --noEmit`) |
| `npm run build` | Run `typecheck`, `vite build`, and Electron CJS bundling |

---

## Linux (Ubuntu / Debian / Arch / Fedora)

### 1. Install USB / HID Permissions (`udev`)

Linux restricts non-root access to `/dev/bus/usb` and `/dev/hidraw*` by default. Run the included setup script once:

```bash
./scripts/install-udev-rules.sh
```

This creates `/etc/udev/rules.d/99-mash-m96.rules` for `342d:e5be` (keyboard), `2e3c:af05` (MK21T_LCD), and `342d:dfa0` (DFU bootloader), adds your user to the `plugdev` group, and reloads `udevadm`. Unplug and replug the keyboard (or log out and back in if you were newly added to `plugdev`).

### 2. Build the Linux Executables

```bash
npm run dist:linux
```

This outputs into `release/`:

- `release/MASH-Configurator-1.0.0.AppImage` — standalone single-file AppImage executable
- `release/mash-configurator_1.0.0_amd64.deb` — Debian/Ubuntu `.deb` package
- `release/linux-unpacked/mash-configurator` — unpacked executable binary

To build only the unpacked directory without packaging `.AppImage` / `.deb`:

```bash
npm run dist:dir
```

### 3. Run on Linux

- **Option A — Install the `.deb` package (Ubuntu / Debian):**
  ```bash
  sudo dpkg -i release/mash-configurator_1.0.0_amd64.deb
  mash-configurator
  ```
- **Option B — Run the standalone `.AppImage`:**
  ```bash
  chmod +x release/MASH-Configurator-1.0.0.AppImage
  ./release/MASH-Configurator-1.0.0.AppImage
  ```
  > **Note for Ubuntu 24.04+ / systems without `libfuse2`:** If launching fails with `dlopen(): error loading libfuse.so.2`, either install `libfuse2t64` / `libfuse2`, or run directly without FUSE using:
  > ```bash
  > ./release/MASH-Configurator-1.0.0.AppImage --appimage-extract-and-run
  > ```
- **Option C — Run the unpacked binary directly:**
  ```bash
  ./release/linux-unpacked/mash-configurator
  ```

---

## macOS (Apple Silicon `arm64` & Intel `x64`)

### 1. Build the macOS `.dmg`

Run on a macOS machine:

```bash
npm install
npm run dist:mac
```

This generates `.dmg` disk images in `release/` for both Apple Silicon (`arm64`) and Intel (`x64`) architectures (`MASH Configurator-1.0.0-arm64.dmg` and `MASH Configurator-1.0.0.dmg`).

### 2. Install & Run on macOS

1. Double-click the `.dmg` matching your Mac (`arm64` for M-series, `x64` for Intel) and drag **MASH Configurator.app** into **Applications**.
2. **Unsigned local build Gatekeeper prompt:** Because locally built `.dmg` files are not Apple-notarized, macOS may warn when opening it the first time:
   - Control-click (or right-click) **MASH Configurator.app** → **Open** → **Open**, **or** clear the quarantine flag:
     ```bash
     xattr -cr "/Applications/MASH Configurator.app"
     ```
3. **Permissions:** macOS accesses HID and USB devices natively via IOKit with no extra drivers. If macOS prompts for **Input Monitoring**, enable **MASH Configurator** in *System Settings → Privacy & Security → Input Monitoring*.

---

## Windows (`x64`)

### 1. Build the Windows `.exe`

Run on a Windows machine (PowerShell or Command Prompt):

```powershell
npm install
npm run dist:win
```

This generates two executables in `release/`:

- `release\MASH Configurator Setup 1.0.0.exe` — NSIS installer (adds Start Menu / Desktop shortcuts)
- `release\MASH Configurator 1.0.0.exe` — standalone portable executable (no installation required)

### 2. Run on Windows

- Double-click either the NSIS installer (`MASH Configurator Setup 1.0.0.exe`) or the portable executable (`MASH Configurator 1.0.0.exe`).
- **Windows Defender SmartScreen:** For a locally compiled unsigned `.exe`, click **More info** → **Run anyway** if SmartScreen prompts.
- **Drivers:** Keymap, Lighting, Macros, and LCD Screen features use Windows' built-in HID driver natively (no Zadig/WinUSB needed). Only WebUSB DFU firmware flashing (`342d:dfa0`) requires WinUSB if Windows does not automatically bind a WinUSB driver while the keyboard is in bootloader mode.

---

## Cross-Compilation Note

`electron-builder` packages native platform binaries best on the target OS itself (for example, `npm run dist:linux` on Linux, `npm run dist:mac` on macOS, and `npm run dist:win` on Windows — or via a multi-OS CI matrix such as GitHub Actions). Building `.dmg` on Linux/Windows or code-signed installers requires the respective native OS toolchain.
