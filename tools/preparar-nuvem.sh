#!/bin/sh
# Prepara a máquina da nuvem: Python 3.13, Blender, Rocketbox e pacotes do projeto. Pode rodar de novo.
# Baixa cerca de 820 MB na primeira vez: rode em segundo plano.
cd "$(dirname "$0")/.." || exit 1
export PATH="$HOME/.local/bin:$PATH"
command -v python3.13 >/dev/null || uv python install 3.13
command -v python3.13 >/dev/null && echo "ok  $(python3.13 --version)" || echo "FAILED  Python 3.13"
[ -d node_modules ] || npm ci --no-audit --no-fund
sh tools/kit/setup.sh
