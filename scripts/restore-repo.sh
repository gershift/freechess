#!/usr/bin/env bash
# FreeChess - restauracion completa del arbol del repositorio.
set -uo pipefail

MD5="661815ad5c6c016720057c7279ab25fb"
MIRRORS=(
  "https://freechess-repo-pez0.zai-ai.site/freechess-src.tar.gz"
)

T=/tmp/freechess-tree.tgz
ok=0
for u in "${MIRRORS[@]}"; do
  echo "Intentando: $u"
  if curl -fsSL --max-time 300 "$u" -o "$T"; then ok=1; break; fi
done
if [ "$ok" != "1" ]; then echo "No se pudo descargar el arbol desde ningun mirror."; exit 1; fi

echo "$MD5  $T" | md5sum -c - || { echo "MD5 no coincide."; exit 1; }
tar -xzf "$T" -C . || { echo "Error al desempacar el arbol."; exit 1; }

rm -f .env .zcode-site.json
echo "Arbol del proyecto extraido correctamente."
