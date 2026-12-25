#!/usr/bin/env bash
# Gera o zip para enviar ao extensions.gnome.org, na pasta indicada (padrão: esta).
set -euo pipefail
UUID="notas-rapidas@normenio.github.io"
OUT="$(realpath "${1:-.}")"
cd "$(dirname "$0")"
gjs -m testes/testar.js
gnome-extensions pack --force --out-dir="$OUT" \
  --extra-source=notas.js --extra-source=i18n.js --extra-source=icone.js \
  --schema=schemas/org.gnome.shell.extensions.notas-rapidas.gschema.xml "$UUID"
echo "Pacote: $OUT/$UUID.shell-extension.zip"
