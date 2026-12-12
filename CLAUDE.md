# Phoenix — writing room with real pages, world cards and a Read tab (EN/DE/TR)
Stack: plain HTML/CSS/JS, no build step (why: same as LabGorilla/Hedgehog, runs from any static host)   Type: pwa
Repo: dkepce/phoenix-7dddab5c1f (public)   Live: https://dkepce.github.io/phoenix-7dddab5c1f/ (Pages, main)
Run: `python -m http.server 8124` here → http://localhost:8124   Build: none   Release: skill pwa-release (not set up yet)
Version: `VERSION` file. Bump `CACHE` in `sw.js` on every change, or installed copies keep old files.
Layout: `js/store.js` data/.phx file/folder · `js/editor.js` Write pages · `js/reading.js` Read tab · `js/world.js` world cards · `js/images.js` pictures · `js/kinds.js` doc types · `README.md` full feature notes per step (read the section you need).
Data: one JSON file `Phoenix.phx` in a folder the user links (theirs: `C:\_Main\20_Utilities\AppSaves\Phoenix`), pictures in `PhoenixFiles/` next to it. App loads the file on start if its `saved` is newer → scripts may edit the file directly (back it up first).
Rules: follow C:/_Main/60_Dev/00_Claude/CLAUDE.md
