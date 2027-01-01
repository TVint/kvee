#!/bin/zsh
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
cd "$(dirname "$0")" || exit 1

echo "=========================================="
echo "  KVEE — Avvio server locale in corso..."
echo "  (Chiudi questa finestra per fermarlo)"
echo "=========================================="

npm run dev -- --open
