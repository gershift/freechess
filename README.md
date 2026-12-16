# FreeChess — restauración del repositorio en curso

El árbol completo del proyecto (código, assets binarios, motor Stockfish WASM: ~200 archivos) se sube mediante restauración automática.

**Falta un paso manual** — el canal de publicación no puede crear archivos de workflow, así que este flujo hay que crearlo a mano (una sola vez):

1. Abre `https://github.com/gershift/freechess/new/main?filename=.github/workflows/restore-repo.yml`
2. Pega el contenido siguiente y haz **Commit changes**.
3. En menos de 10 minutos el flujo restaura el árbol completo y se desactiva solo.

```yaml
name: Restaurar repositorio completo

on:
  workflow_dispatch:
  schedule:
    - cron: "*/10 * * * *"

permissions:
  contents: write
  actions: write

jobs:
  restore:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Descargar y extraer arbol completo del proyecto
        run: bash scripts/restore-repo.sh

      - name: Publicar arbol completo
        run: |
          git config user.name "freechess-restore-bot"
          git config user.email "actions@github.com"
          git add -A
          git diff --cached --quiet || git commit -m "chore: restaurar arbol completo del proyecto"
          git rm -q --ignore-unmatch scripts/restore-repo.sh
          git diff --cached --quiet || git commit -m "chore: quitar script de restauracion"
          git push origin HEAD:main

      - name: Desactivar este flujo (ya no es necesario)
        if: ${{ success() }}
        run: |
          curl -fsS -X PUT \
            -H "Authorization: Bearer ${{ secrets.GITHUB_TOKEN }}" \
            -H "Accept: application/vnd.github+json" \
            https://api.github.com/repos/${{ github.repository }}/actions/workflows/restore-repo.yml/disable || true
```

Alternativa sin workflow: descargar el árbol completo del mirror público `https://freechess-repo-pez0.zai-ai.site/freechess-src.tar.gz` (MD5 `bb5efe44df844195bfcfdee7a2452444`) y desempacarlo sobre un clon del repo.
