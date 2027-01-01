// Modüllerin ortak işlevleri: belge çizme, Excel ve ZIP oluşturma, indirme, okul bilgisini hatırlama
"use strict";
const Okul = (() => {
const nokta = n => ".".repeat(n);
// Doldurulacak noktalar açık gri, gerisi siyah yazılır
const parcala = t => t.split(/(\.{4,})/).filter(Boolean);

// Belge, [tür, metin, yer] parçalarından oluşur
function ciz(kagit, belgeler) {
  kagit.classList.toggle("ikili", belgeler.length > 1);
  kagit.replaceChildren(...belgeler.map(parcalar => {
    const d = document.createElement("div"); d.className = "belge";
    parcalar.forEach(([tur, metin, yer]) => {
      const p = document.createElement("p");
      if (tur === "bosluk") p.style.height = metin * 1.3 + "em";
      else {
        p.className = tur;
        parcala(metin).forEach(x => {
          if (!x.startsWith("....")) return p.append(x);
          const e = document.createElement("span"); e.className = "nokta"; e.textContent = x; p.append(e);
        });
      }
      if (yer) { const y = document.createElement("span"); y.className = "yer"; y.textContent = yer; p.append(y); }
      d.append(p);
    });
    return d;
  }));
  sigdir();
}
// Uzun bilgiler sayfaya sığmazsa yazı biraz küçülür
function sigdir() {
  document.querySelectorAll(".belge").forEach(d => {
    if (!d.offsetHeight) return;
    for (let o = 1; o > .7; o -= .03) { d.style.setProperty("--olcek", o.toFixed(2)); if (d.scrollHeight <= d.clientHeight) break; }
  });
}
addEventListener("resize", sigdir);

function indir(blob, ad) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = ad;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
// Okul adı, il ve ilçe bütün modüllerde aynı yerden gelir
const ALANLAR = ["okul", "il", "ilce"];
function okulGetir() {
  try { const k = JSON.parse(localStorage.getItem("okul-bilgileri")) || {}; ALANLAR.forEach(id => { document.getElementById(id).value ||= k[id] || ""; }); } catch (e) {}
}
function okulSakla() {
  try { localStorage.setItem("okul-bilgileri", JSON.stringify(Object.fromEntries(ALANLAR.map(id => [id, document.getElementById(id).value])))); } catch (e) {}
}
const boyutYaz = b => b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1024 / 1024).toLocaleString("tr-TR", { maximumFractionDigits: 1 }) + " MB";
// Görseli istenen biçimde verir; sınır varsa sığana kadar kaliteyi, gerekirse ölçüyü düşürür
async function gorselYaz(tuval, tip, kalite, sinirKB) {
  const ver = (t, k) => new Promise(r => t.toBlob(r, tip, k));
  let b = await ver(tuval, kalite), t = tuval;
  if (!b || b.type !== tip) throw new Error("Tarayıcınız bu biçimde kaydedemiyor. JPG veya PNG seçin.");
  if (!sinirKB || tip === "image/png") return b;
  for (let tur = 0; b.size > sinirKB * 1024 && tur < 8; tur++) {
    for (let k = Math.min(kalite, .85); k >= .4 && b.size > sinirKB * 1024; k -= .09) b = await ver(t, k);
    if (b.size <= sinirKB * 1024) break;
    const y = document.createElement("canvas"); y.width = Math.round(t.width * .8); y.height = Math.round(t.height * .8);
    y.getContext("2d").drawImage(t, 0, 0, y.width, y.height); t = y; b = await ver(t, .8);
  }
  return b;
}

/* ---------- Excel (.xlsx), kütüphanesiz ---------- */
const kacis = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n; });
function crc32(b) {
  let c = ~0;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8;
  return ~c >>> 0;
}
function zip(dosyalar) {
  const kod = new TextEncoder(), parca = [], merkez = []; let yer = 0;
  for (const [ad, icerik] of Object.entries(dosyalar)) {
    const a = kod.encode(ad), v = typeof icerik === "string" ? kod.encode(icerik) : icerik;
    const ortak = new DataView(new ArrayBuffer(26));
    [[0, 20, 2], [2, 0x0800, 2], [4, 0, 2], [6, 0, 2], [8, 0x5c21, 2], [10, crc32(v), 4], [14, v.length, 4], [18, v.length, 4], [22, a.length, 2], [24, 0, 2]]
      .forEach(([y, d, n]) => n === 2 ? ortak.setUint16(y, d, true) : ortak.setUint32(y, d, true));
    parca.push(new Uint8Array([0x50, 0x4b, 3, 4]), ortak.buffer, a, v);
    const son = new DataView(new ArrayBuffer(14)); son.setUint32(10, yer, true);
    merkez.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), ortak.buffer, son.buffer, a);
    yer += 30 + a.length + v.length;
  }
  const mBoy = merkez.reduce((t, x) => t + x.byteLength, 0), adet = Object.keys(dosyalar).length, s = new DataView(new ArrayBuffer(22));
  s.setUint32(0, 0x06054b50, true); s.setUint16(8, adet, true); s.setUint16(10, adet, true); s.setUint32(12, mBoy, true); s.setUint32(16, yer, true);
  return new Blob([...parca, ...merkez, s.buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function xlsx(belgeler) {
  // Stiller: 1 başlık, 2 sola dayalı, 3 sağa dayalı, 4 küçük, 5 küçük başlık, 6 ilçe ve il
  const ikili = belgeler.length > 1, bloklar = ikili ? [["A", "B"], ["D", "E"]] : [["A", "B"]], yarim = ikili ? 30 : 42;
  const STIL = { baslik: 1, paragraf: 2, sol: 2, gun: 2, sag: 3, kucuk: 4, bilgi: 5, okul: 1, yer: 6 };
  const hucreler = {}, birlesik = []; let sonSatir = 1;
  const koy = (sutun, n, stil, t) => { (hucreler[n] ||= {})[sutun] = `<c r="${sutun}${n}" s="${stil}"` + (t === undefined ? "/>" : ` t="inlineStr"><is>${parcala(t).map(x => `<r>${x.startsWith("....") ? '<rPr><sz val="11"/><color rgb="FFB0B0B0"/><rFont val="Calibri"/></rPr>' : ""}<t xml:space="preserve">${kacis(x)}</t></r>`).join("")}</is></c>`); };
  belgeler.forEach((parcalar, b) => {
    const [x, y] = bloklar[b]; let n = 1;
    // İlçe ve il, ortalanmış okul adının sağ ucuna denk gelsin diye sondan boşlukla itilir
    parcalar.flatMap(p => p[2] ? [p, ["yer", p[2] + "\u00a0".repeat(Math.max(0, Math.round(yarim * 2 - p[1].length)))]] : [p]).forEach(([tur, t]) => {
      if (tur === "bosluk") { n += Math.max(1, Math.round(t)); return; }
      const metin = tur === "paragraf" ? "          " + t : t;
      const kat = tur === "yer" ? 1 : Math.ceil(metin.replace(/\.{2}/g, ".").length / (yarim * 2 * (tur === "kucuk" ? 1.5 : 1)));
      for (let k = 0; k < kat; k++) { koy(x, n + k, STIL[tur], k ? undefined : metin); koy(y, n + k, STIL[tur]); }
      birlesik.push(`${x}${n}:${y}${n + kat - 1}`);
      n += kat;
    });
    sonSatir = Math.max(sonSatir, n - 1);
  });
  let govde = "";
  for (let n = 1; n <= sonSatir; n++) govde += `<row r="${n}" ht="16.5" customHeight="1">${["A", "B", "D", "E"].map(k => hucreler[n]?.[k] || "").join("")}</row>`;
  const bas = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', ana = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const ofis = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", paket = "http://schemas.openxmlformats.org/package/2006";
  const kolon = (n, w) => `<col min="${n}" max="${n}" width="${w}" customWidth="1"/>`;
  const hiza = (h, d) => `<xf numFmtId="0" fontId="${d}" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="${h}" vertical="top" wrapText="1"/></xf>`;
  return zip({
    "[Content_Types].xml": `${bas}<Types xmlns="${paket}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `${bas}<Relationships xmlns="${paket}/relationships"><Relationship Id="rId1" Type="${ofis}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${bas}<workbook xmlns="${ana}" xmlns:r="${ofis}"><sheets><sheet name="Belge" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${bas}<Relationships xmlns="${paket}/relationships"><Relationship Id="rId1" Type="${ofis}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${ofis}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${bas}<styleSheet xmlns="${ana}"><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><sz val="8"/><name val="Calibri"/></font><font><b/><u/><sz val="8"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${hiza("center", 1)}${hiza("left", 0)}${hiza("right", 0)}${hiza("left", 2)}${hiza("left", 3)}${hiza("right", 1)}</cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml": `${bas}<worksheet xmlns="${ana}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><cols>${kolon(1, yarim)}${kolon(2, yarim)}${ikili ? kolon(3, 10) + kolon(4, yarim) + kolon(5, yarim) : ""}</cols><sheetData>${govde}</sheetData><mergeCells count="${birlesik.length}">${birlesik.map(b => `<mergeCell ref="${b}"/>`).join("")}</mergeCells><printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.5" bottom="0.4" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${ikili ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="1"/></worksheet>`
  });
}

return { nokta, ciz, sigdir, xlsx, zip, indir, okulGetir, okulSakla, boyutYaz, gorselYaz };
})();
