# Silbenbau

Lesespiel für Leseanfänger als installierbare Web-App (iPad, iPhone, Android). Läuft offline, Spielstand wird über einen Familien-Code zwischen Geräten abgeglichen.

**Spielen:** https://silbenbau.timofh86.workers.dev

## Installieren
- **iPad/iPhone:** Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
- **Android:** Link in Chrome öffnen → Menü → „App installieren“.

## Geräte verbinden
Eltern-Bereich (Schloss oben rechts 2 s halten) → „Geräte verbinden“. Den Familien-Code des ersten Geräts im zweiten Gerät **in der installierten App** eingeben (auf iOS hat die Home-Bildschirm-App einen eigenen Speicher, getrennt von Safari). Der zuletzt gespeicherte Stand gewinnt; die letzten 30 Stände je Code bleiben in der Datenbank.

## Aufbau
- `public/` – die App, **gebaut**, nicht von Hand ändern (Spiel, Service Worker, Manifest, Icons, Schrift, `sync.js`)
- `src/index.js` – Cloudflare Worker: liefert `public/` aus, `/api/state` (GET/PUT, Header `X-Familie`)
- `wrangler.jsonc` – Worker-Konfiguration; D1-Binding `DB` = bestehende Datenbank `bouldertrainer`, eigene Tabelle `silbenbau_state`
- `tools/build.sh` – baut `public/` aus der Spiel-Datei: `bash tools/build.sh public` (Quelle: `/mnt/project-files/silbenbau/index.html`)
- `tools/static/` – Vorlagen für Manifest, Service Worker, Sync, Icons, Schrift

## Hosting
Wie die Boulderapp: Repo als Worker mit Cloudflare verbunden (Deploy command `npx wrangler deploy`), jeder Push auf `main` geht live.

Lokal: `npx wrangler dev` → http://localhost:8787
