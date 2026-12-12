#!/usr/bin/env bash
set -euo pipefail

RULES_FILE="/etc/udev/rules.d/99-mash-m96.rules"

echo "Installing udev rules for yuanyang MASH M96 (342d:e5be), Hangsheng MK21T_LCD (2e3c:af05), and DFU bootloader (342d:dfa0)..."

sudo tee "${RULES_FILE}" > /dev/null <<'EOF'
# yuanyang MASH M96 Keyboard (VIA WebHID/WebUSB)
SUBSYSTEM=="usb", ATTR{idVendor}=="342d", ATTR{idProduct}=="e5be", MODE="0666", GROUP="plugdev", TAG+="uaccess"
SUBSYSTEM=="hidraw", ATTRS{idVendor}=="342d", ATTRS{idProduct}=="e5be", MODE="0666", GROUP="plugdev", TAG+="uaccess"

# Hangsheng MK21T_LCD Screen Controller (Report ID 0x04)
SUBSYSTEM=="usb", ATTR{idVendor}=="2e3c", ATTR{idProduct}=="af05", MODE="0666", GROUP="plugdev", TAG+="uaccess"
SUBSYSTEM=="hidraw", ATTRS{idVendor}=="2e3c", ATTRS{idProduct}=="af05", MODE="0666", GROUP="plugdev", TAG+="uaccess"

# yuanyang MASH M96 DFU Bootloader (Firmware Upgrade)
SUBSYSTEM=="usb", ATTR{idVendor}=="342d", ATTR{idProduct}=="dfa0", MODE="0666", GROUP="plugdev", TAG+="uaccess"
EOF

if getent group plugdev > /dev/null; then
  sudo usermod -aG plugdev "${USER}"
  echo "Added ${USER} to group plugdev."
fi

sudo udevadm control --reload-rules
sudo udevadm trigger

echo "Done. Replug your keyboard (in wired mode with LCD enabled) or log out and back in if group membership changed."
