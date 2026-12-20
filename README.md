# Silbenbau

Lesespiel für Leseanfänger als installierbare Web-App (iPad, iPhone, Android). Läuft offline, Spielstand optional per Supabase zwischen Geräten.

**Spielen:** https://blaxus2k.github.io/silbenbau/

## Installieren
- **iPad/iPhone:** Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
- **Android:** Link in Chrome öffnen → Menü → „App installieren“.

## Geräte verbinden
Eltern-Bereich (Schloss oben rechts 2 s halten) → „Geräte verbinden“. Den Familien-Code des ersten Geräts auf dem zweiten eingeben. Danach gilt: der zuletzt gespeicherte Stand gewinnt.

## Aufbau
- `index.html` – das Spiel (wird aus der Projektdatei gebaut, nicht hier von Hand ändern)
- `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/` – App/Offline
- `sync.js`, `config.js` – Spielstand-Abgleich (Supabase-URL und anon-Key in `config.js`)
- `tools/build.sh` – baut alles aus `/mnt/project-files/silbenbau/index.html`
- `tools/supabase.sql` – Tabelle + Funktionen, einmal im Supabase SQL-Editor ausführen
