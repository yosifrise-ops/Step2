#!/data/data/com.termux/files/usr/bin/sh
# Start the STEP storefront locally on Android (Termux).
set -eu
cd "$(dirname "$0")"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 is missing. In Termux run: pkg update && pkg install python -y"
  exit 1
fi

URL="http://127.0.0.1:8000"
python3 -m http.server 8000 --bind 127.0.0.1 &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 1
if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "Could not start the server. Check whether port 8000 is already in use."
  exit 1
fi

echo "STEP storefront is running at $URL"
echo "Keep Termux open while using the site. Press Ctrl+C here to stop it."
if command -v termux-open-url >/dev/null 2>&1; then
  termux-open-url "$URL" || true
else
  echo "Open this address in your Android browser: $URL"
fi

wait "$SERVER_PID"
