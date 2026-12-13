# Phoenix notes

## State
- v0.4.0: ⋯ menu → "Export as e-book (.epub)" (js/epub.js: own store-only zip, canvas cover from book colour/title/author, chapter pages, pictures via PX.img.blob, nav TOC). Not yet tested in a real reader.
- v0.3.1: book typesetting — indent 1.2em (was 1.27cm), no indent after heading/break/picture/centred line, hyphenation on justified text. v0.3.0: vector maps (World → Maps). v0.2.0 pictures on cards, v0.1.0 baseline 2026-12-12. Steps done: Write, comments/Study, vocab, grammar, world cards, doc types + Read tab, pictures in text.
- Used for "The Book of Rhossa" (Skyrim roleplay book, 29 world cards), added by script into the user's .phx.

## Decisions
- Public repo + GitHub Pages (PWA). One world per book (`card.doc`).
- World cards can carry a picture (stored like text pictures, `card.img` = image id).

## Gotchas
- `reading.js place()` copies `editor.js layout()` page breaks: change both.
- Dialog `close` event never fires in the embedded preview browser (README step 3).

## Next
- Maps next: show a map in the Read tab / as a book page, move stamps with their land, label rotation handle, hold colour fills. Sample: "Skyrim" map in The Book of Rhossa (traced from UESP SR-map-Skyrim.jpg, trace picture in PhoenixFiles).
- pwa-release: version shown in UI, Update button, GitHub Release.
- Frost restyle check (00_Claude Styles), removing unused picture files.
