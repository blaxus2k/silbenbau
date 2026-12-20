#!/bin/bash
# Baut die installierbare App aus der aktuellen Spiel-Datei.
# Aufruf: build.sh <zielordner>   (Quelle: /mnt/project-files/silbenbau/)
set -euo pipefail
SRC=/mnt/project-files/silbenbau
APP=/mnt/project-files/silbenbau-app
OUT=${1:?zielordner}
mkdir -p "$OUT"
cp -r "$APP/static/fonts" "$APP/static/icons" "$APP/static/manifest.webmanifest" "$APP/static/sync.js" "$OUT/"
[ -f "$OUT/config.js" ] || cp "$APP/static/config.js" "$OUT/"
cp -r "$SRC/audio" "$OUT/"
rm -f "$OUT/icons/icon-1024.png"
VER=$(cat "$SRC/index.html" "$APP/static/sw.js.tpl" "$APP/static/sync.js" "$OUT/config.js" | sha1sum | sha1sum | cut -c1-10)
sed "s/__VERSION__/$VER/" "$APP/static/sw.js.tpl" > "$OUT/sw.js"
python3 -I - "$SRC/index.html" "$OUT/index.html" <<'PY'
import sys,re
s=open(sys.argv[1],encoding='utf-8').read()
s=re.sub(r'<link rel="preconnect" href="https://fonts.googleapis.com">\s*','',s)
s=re.sub(r'<link href="https://fonts.googleapis.com/css2\?family=Andika[^"]*" rel="stylesheet">',
'''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Silbenbau">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#7cc7f5">
<style>@font-face{font-family:Andika;font-weight:400;font-display:swap;src:url(fonts/andika-400.woff2) format('woff2')}@font-face{font-family:Andika;font-weight:700;font-display:swap;src:url(fonts/andika-700.woff2) format('woff2')}html,body{overscroll-behavior:none}</style>''',s)
assert 'manifest.webmanifest' in s, 'Font-Link nicht gefunden'
s=s.replace('viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"','viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"')
old="const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};"
assert old in s, 'save() nicht gefunden'
s=s.replace(old,"const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){};window.__sbSync?.saved()};")
i=s.rindex('</body>')
s=s[:i]+"<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js'))</script>\n<script src=config.js></script>\n<script src=sync.js></script>\n"+s[i:]
open(sys.argv[2],'w',encoding='utf-8').write(s)
PY
echo "gebaut: $OUT (Version $VER)"
