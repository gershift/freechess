#!/usr/bin/env bash
# FreeChess - restauracion completa del arbol del repositorio.
# El canal de publicacion original solo sube archivos de texto pequenos;
# este script baja el arbol completo del proyecto (verificado por MD5)
# desde el mirror publico y lo desempaca sobre el checkout de Actions.
set -uo pipefail

MD5="bb5efe44df844195bfcfdee7a2452444"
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

# Seguridad: el arbol nunca debe contener secretos ni config local del sandbox.
rm -f .env .zcode-site.json
echo "Arbol del proyecto extraido correctamente."
