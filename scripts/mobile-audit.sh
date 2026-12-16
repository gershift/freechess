#!/usr/bin/env bash
# Mobile audit: visits routes at phone widths and reports horizontal overflow + console errors.
ROUTES=(/ /perfil /jugar /jugar/motor /jugar/local /entrenar /entrenar/puzles /entrenar/puzles/dia /analizar /aperturas /aprender /progreso /herramientas /ajustes /mas)
WIDTH=${1:-390}
HEIGHT=${2:-844}
agent-browser set viewport "$WIDTH" "$HEIGHT" > /dev/null
for route in "${ROUTES[@]}"; do
  agent-browser open "http://localhost:3000$route" > /dev/null 2>&1
  sleep 1.2
  echo "== $route ($WIDTH) =="
  cat <<'EOF' | agent-browser eval --stdin
(() => {
  const doc = document.documentElement;
  const wide = [];
  document.querySelectorAll("body *").forEach((el) => {
    const r = el.getBoundingClientRect();
    const overRight = r.right - window.innerWidth;
    if (r.width > 0 && overRight > 1) {
      wide.push(`${el.tagName}.${String(el.className).slice(0, 40)} right+${Math.round(overRight)}`);
    }
  });
  const bodyPad = getComputedStyle(document.querySelector(".page") || document.body).paddingBottom;
  return JSON.stringify({ overflow: doc.scrollWidth - doc.clientWidth, wide: [...new Set(wide)].slice(0, 6), pagePadBottom: bodyPad });
})()
EOF
  echo ""
  agent-browser errors 2>&1 | grep -v "^$" | head -4
done
