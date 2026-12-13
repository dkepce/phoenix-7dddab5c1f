/* Phoenix — export a book (or any single document) as an EPUB 3 e-book: a cover drawn from the book's colour, title and author,
   one page per chapter, the pictures, a table of contents, and book typesetting (small indents, justified text kept from the editor).
   No library: an EPUB is a zip, written here uncompressed ("stored") with its own CRC-32. */
(function (PX) {
  const U = PX.U, enc = new TextEncoder();
  const XHTML = "http://www.w3.org/1999/xhtml";

  /* ---------- a tiny zip writer (store only) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function zip(files) {                              // files: [{ name, data: Uint8Array }] in order (mimetype must be first)
    const parts = [], central = []; let off = 0;
    const le = (n, len) => { const a = new Uint8Array(len); for (let i = 0; i < len; i++) a[i] = (n >>> (8 * i)) & 0xff; return a; };
    for (const f of files) {
      const name = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      const head = [le(0x04034b50, 4), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(sz, 4), le(sz, 4), le(name.length, 2), le(0, 2), name];
      const hl = head.reduce((s, a) => s + a.length, 0);
      parts.push(...head, f.data);
      central.push(le(0x02014b50, 4), le(20, 2), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(sz, 4), le(sz, 4), le(name.length, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(off, 4), name);
      off += hl + sz;
    }
    const cl = central.reduce((s, a) => s + a.length, 0);
    return new Blob([...parts, ...central, le(0x06054b50, 4), le(0, 2), le(0, 2), le(files.length, 2), le(files.length, 2), le(cl, 4), le(off, 4), le(0, 2)], { type: "application/epub+zip" });
  }

  /* ---------- pieces ---------- */
  const x = s => U.esc(s);
  function page(title, lang, body) {
    return '<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="' + XHTML + '" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="' + x(lang) + '" lang="' + x(lang) +
      '">\n<head><meta charset="utf-8"/><title>' + x(title) + '</title><link rel="stylesheet" type="text/css" href="style.css"/></head>\n<body>' + body + "</body>\n</html>\n";
  }
  function cleanBody(html, imgs) {                   // editor HTML -> well-formed XHTML body: drop page spacers, locked headings and editor attributes
    const doc = new DOMParser().parseFromString("<div>" + PX.img.stripUrls(html || "") + "</div>", "text/html"), root = doc.body.firstChild;
    root.querySelectorAll(".pgap, [data-hd]").forEach(n => n.remove());
    root.querySelectorAll("*").forEach(n => {
      if (n.tagName === "IMG") { const rec = PX.D.images[n.dataset.img]; if (rec) { imgs.add(rec.id); n.setAttribute("src", "images/" + fileOf(rec)); } else { n.remove(); return; } }
      [...n.attributes].forEach(a => { if (/^(data-|contenteditable|spellcheck)/.test(a.name)) n.removeAttribute(a.name); });
    });
    root.querySelectorAll("figure").forEach(f => { if (!f.querySelector("img")) f.remove(); });
    root.querySelectorAll("p").forEach(p => { if (!p.textContent.trim() && !p.querySelector("img")) p.remove(); });
    const out = document.implementation.createDocument(XHTML, "div", null), s = new XMLSerializer();
    return [...root.childNodes].map(n => s.serializeToString(out.importNode(n, true))).join("\n").replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, "");
  }
  const extOf = rec => (/png/.test(rec.type) ? "png" : /webp/.test(rec.type) ? "webp" : /gif/.test(rec.type) ? "gif" : "jpg");
  const mimeOf = rec => ({ png: "image/png", webp: "image/webp", gif: "image/gif", jpg: "image/jpeg" })[extOf(rec)];
  const fileOf = rec => rec.id + "." + extOf(rec);

  function css(indent) {
    return [
      "body { margin: 0 4%; font-family: Georgia, 'Times New Roman', serif; line-height: 1.4; }",
      "p { margin: 0; text-indent: " + (indent ? "1.2em" : "0") + "; hyphens: auto; -webkit-hyphens: auto; -epub-hyphens: auto; orphans: 2; widows: 2; }",
      "h1 + p, h2 + p, h3 + p, figure + p, blockquote + p, p:first-child, p.c + p { text-indent: 0; }",
      "h2.chn { font-size: .8em; font-weight: normal; letter-spacing: .25em; text-transform: uppercase; text-align: center; margin: 3em 0 .4em; }",
      "h1.cht { font-size: 1.6em; font-weight: normal; text-align: center; margin: 0 0 2em; line-height: 1.2; }",
      "h1, h2, h3 { text-indent: 0; page-break-after: avoid; break-after: avoid; }",
      "figure { margin: 1em 0; text-align: center; page-break-inside: avoid; break-inside: avoid; }",
      "figure img { max-width: 100%; max-height: 90vh; height: auto; }",
      "figcaption { font-size: .85em; font-style: italic; text-indent: 0; margin-top: .4em; }",
      "blockquote { margin: 1em 1.5em; font-style: italic; }",
      ".cover { margin: 0; padding: 0; text-align: center; } .cover img { width: 100%; height: auto; }",
      ".title { text-align: center; margin-top: 30%; } .title h1 { font-size: 2em; font-weight: normal; margin: 0 0 .6em; } .title p { text-indent: 0; text-align: center; font-style: italic; }"
    ].join("\n");
  }

  async function coverPng(title, author, color) {    // a plain, dignified cover: the book's colour, a thin gold frame, title and author
    const W = 1200, H = 1800, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(226,196,128,.85)"; g.lineWidth = 6; g.strokeRect(70, 70, W - 140, H - 140); g.lineWidth = 2; g.strokeRect(92, 92, W - 184, H - 184);
    g.fillStyle = "#f3e6c8"; g.textAlign = "center"; g.textBaseline = "middle";
    const words = String(title || "Untitled").split(/\s+/), lines = []; let ln = "", fs = 112;
    g.font = fs + "px Georgia, serif";
    for (const w of words) { const t = ln ? ln + " " + w : w; if (g.measureText(t).width > W - 300 && ln) { lines.push(ln); ln = w; } else ln = t; }
    lines.push(ln);
    lines.forEach((l, i) => g.fillText(l, W / 2, H * 0.38 + (i - (lines.length - 1) / 2) * fs * 1.2));
    g.fillRect(W / 2 - 90, H * 0.38 + lines.length * fs * 0.6 + 50, 180, 3);
    if (author) { g.font = "italic 60px Georgia, serif"; g.fillText(author, W / 2, H * 0.78); }
    const blob = await new Promise(r => c.toBlob(r, "image/png"));
    return new Uint8Array(await blob.arrayBuffer());
  }

  /* ---------- the book ---------- */
  PX.epub = async function (d) {
    const book = d.type === "book", lang = d.lang || "en", title = d.title || "Untitled", author = (d.meta && d.meta.author) || "";
    const chs = book ? PX.chapters(d.id) : [d];
    const indent = !!((chs[0] || d).text || {}).indent;
    const imgs = new Set(), files = [], items = [], spine = [], nav = [];
    const add = (name, data) => files.push({ name, data: typeof data === "string" ? enc.encode(data) : data });

    const color = book && PX.COVERS[(d.meta || {}).cover] ? PX.COVERS[d.meta.cover][0] : PX.COVERS.oxblood[0];
    add("OEBPS/images/cover.png", await coverPng(title, author, color));
    items.push('<item id="cover-img" href="images/cover.png" media-type="image/png" properties="cover-image"/>');
    add("OEBPS/cover.xhtml", page(title, lang, '<div class="cover"><img src="images/cover.png" alt="' + x(title) + '"/></div>'));
    items.push('<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>'); spine.push('<itemref idref="cover" linear="no"/>');
    add("OEBPS/title.xhtml", page(title, lang, '<div class="title"><h1>' + x(title) + "</h1>" + (author ? "<p>" + x(author) + "</p>" : "") + "</div>"));
    items.push('<item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>'); spine.push('<itemref idref="title"/>');

    chs.forEach((c, i) => {
      const n = String(i + 1).padStart(3, "0"), name = "ch" + n + ".xhtml", ct = c.title || (book ? "Chapter " + (i + 1) : title);
      const head = book ? '<h2 class="chn">Chapter ' + (i + 1) + "</h2>" + (c.title ? '<h1 class="cht">' + x(c.title) + "</h1>" : "") : '<h1 class="cht">' + x(title) + "</h1>";
      add("OEBPS/" + name, page(ct, lang, '<section epub:type="chapter">' + head + cleanBody(c.html, imgs) + "</section>"));
      items.push('<item id="c' + n + '" href="' + name + '" media-type="application/xhtml+xml"/>'); spine.push('<itemref idref="c' + n + '"/>');
      nav.push('<li><a href="' + name + '">' + (book ? (i + 1) + ". " : "") + x(ct) + "</a></li>");
    });

    let missing = 0;
    for (const id of imgs) {
      const rec = PX.D.images[id], b = rec && (await PX.img.blob(rec));
      if (!b) { missing++; continue; }
      add("OEBPS/images/" + fileOf(rec), new Uint8Array(await b.arrayBuffer()));
      items.push('<item id="i' + id + '" href="images/' + fileOf(rec) + '" media-type="' + mimeOf(rec) + '"/>');
    }

    add("OEBPS/style.css", css(indent)); items.push('<item id="css" href="style.css" media-type="text/css"/>');
    add("OEBPS/nav.xhtml", page("Contents", lang, '<nav epub:type="toc" id="toc"><h1 class="cht">Contents</h1><ol>' + nav.join("") + "</ol></nav>"));
    items.push('<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>');
    const uid = "urn:uuid:phoenix-" + d.id, mod = new Date(d.modified || Date.now()).toISOString().replace(/\.\d+Z$/, "Z");
    add("OEBPS/content.opf", '<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="' + x(lang) + '">\n' +
      '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">' + x(uid) + "</dc:identifier><dc:title>" + x(title) + "</dc:title><dc:language>" + x(lang) + "</dc:language>" +
      (author ? "<dc:creator>" + x(author) + "</dc:creator>" : "") + '<meta property="dcterms:modified">' + mod + '</meta><meta name="cover" content="cover-img"/></metadata>\n' +
      "<manifest>" + items.join("") + "</manifest>\n<spine>" + spine.join("") + "</spine>\n</package>\n");

    files.unshift({ name: "META-INF/container.xml", data: enc.encode('<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>\n') });
    files.unshift({ name: "mimetype", data: enc.encode("application/epub+zip") });
    return { blob: zip(files), missing };
  };
})(window.PX);
