#!/bin/sh
cd "$(dirname "$0")"
python3 -m http.server 8000 &
sleep 2
if command -v xdg-open >/dev/null; then xdg-open http://localhost:8000; elif command -v open >/dev/null; then open http://localhost:8000; fi
wait
