#!/bin/zsh
set -e

# Spostati nella cartella del progetto (funziona anche con doppio clic dal Finder)
cd "$(dirname "$0")"

# Assicura che Node/npm siano nel PATH anche avviando dal Finder
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"

PORT=5173
URL="http://localhost:${PORT}"

clear
echo "=========================================="
echo "  JONNIFER 3.0 — Avvio Locale"
echo "=========================================="
echo ""

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Errore: Node.js o npm non trovati nel PATH."
  echo "Verifica che Node.js sia installato e riprova."
  echo ""
  read -r "?Premi Invio per chiudere..."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Installazione dipendenze in corso..."
  npm install
  echo ""
fi

# Se il server è già attivo sulla porta locale, apri direttamente il browser
if lsof -Pi :${PORT} -sTCP:LISTEN -t >/dev/null 2>&1; then
  echo "Jonnifer 3.0 è già attivo su ${URL}"
  echo "Apertura nel browser..."
  open "${URL}"
  echo ""
  echo "Puoi chiudere questa finestra oppure riavviare manualmente il server."
  exit 0
fi

echo "Avvio server di sviluppo su ${URL}..."
echo "Premi Ctrl+C per fermare l'app."
echo ""

npm run dev -- --open
