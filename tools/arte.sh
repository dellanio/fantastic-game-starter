#!/bin/sh
# Busca arte e som livres com o game-assets 0.69.0, preso ao commit auditado em 26/12/2026 e às dependências do uv.lock dele.
# Uso: sh tools/arte.sh search "barrel" --kind model
# Para trocar de versão, audite o commit novo e mude o SHA aqui e em .claude/settings.json.
SHA=a7f4d23592796cc9590ddc4def029e02ac27684f
DIR="${GAME_ASSETS_SRC:-$HOME/.game-assets-src}/$SHA"
export GAME_ASSETS_NO_UPDATE_CHECK=1
command -v uv >/dev/null || { echo "PARE: falta o uv (https://docs.astral.sh/uv/getting-started/installation/)" >&2; exit 1; }
if [ "$(git -C "$DIR" rev-parse --verify -q HEAD 2>/dev/null)" != "$SHA" ]; then
  { git init -q "$DIR" && git -C "$DIR" fetch -q --depth 1 https://github.com/Rare-Works/game-assets "$SHA" && git -C "$DIR" checkout -q FETCH_HEAD; } || { echo "PARE: não baixou o game-assets" >&2; exit 1; }
fi
[ "$(git -C "$DIR" rev-parse HEAD)" = "$SHA" ] && [ -z "$(git -C "$DIR" status --porcelain --untracked-files=no)" ] || { echo "PARE: $DIR não é a versão auditada" >&2; exit 1; }
exec uv run --project "$DIR" --frozen --isolated --no-dev --no-build --no-config --no-python-downloads "$DIR/server.py" "$@"
