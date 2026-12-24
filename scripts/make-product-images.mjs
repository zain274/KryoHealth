// Generates generic (non-brand) product illustrations as PNGs into public/products.
// Run: node scripts/make-product-images.mjs   (replace with real photos via Admin > Products when you have them)
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

const F = `font-family="Inter, Open Sans, DejaVu Sans, sans-serif"`;
const defs = `<defs>
  <radialGradient id="bg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#E4F4F5"/><stop offset="1" stop-color="#F4FAFB"/></radialGradient>
  <linearGradient id="white" x1="0" x2="1"><stop offset="0" stop-color="#E3ECF2"/><stop offset=".35" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE7EE"/></linearGradient>
  <linearGradient id="navy" x1="0" x2="1"><stop offset="0" stop-color="#052A49"/><stop offset=".4" stop-color="#0B5CA8"/><stop offset="1" stop-color="#052A49"/></linearGradient>
  <linearGradient id="teal" x1="0" x2="1"><stop offset="0" stop-color="#056D6F"/><stop offset=".4" stop-color="#12A8AA"/><stop offset="1" stop-color="#056D6F"/></linearGradient>
  <linearGradient id="amber" x1="0" x2="1"><stop offset="0" stop-color="#9A5A0B"/><stop offset=".35" stop-color="#E8A23A"/><stop offset="1" stop-color="#8B500A"/></linearGradient>
  <linearGradient id="sky" x1="0" x2="1"><stop offset="0" stop-color="#9CC9E6"/><stop offset=".4" stop-color="#E4F2FB"/><stop offset="1" stop-color="#8FBEDD"/></linearGradient>
  <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F7FA"/><stop offset=".5" stop-color="#C9D3DC"/><stop offset="1" stop-color="#EEF2F6"/></linearGradient>
  <linearGradient id="shine" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="soft" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#073B66" flood-opacity=".18"/></filter>
</defs>`;
const frame = (inner, shadowW = 300) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">${defs}
  <rect width="800" height="800" fill="#FFFFFF"/>
  <ellipse cx="400" cy="712" rx="${shadowW}" ry="26" fill="#073B66" opacity=".28" filter="url(#blur)"/>${inner}</svg>`;

const cleanser = frame(`<g filter="url(#soft)">
  <rect x="352" y="232" width="96" height="30" rx="8" fill="url(#navy)"/><rect x="386" y="168" width="28" height="70" rx="8" fill="url(#navy)"/><path d="M414 178 h80 a14 14 0 0 1 14 14 v6 a10 10 0 0 1 -10 10 h-84 z" fill="url(#navy)"/>
  <rect x="338" y="258" width="124" height="46" rx="10" fill="url(#navy)"/>
  <path d="M300 340 q0-50 50-50 h100 q50 0 50 50 v300 q0 62-62 62 h-76 q-62 0-62-62 z" fill="url(#white)" stroke="#C9D8E3" stroke-width="2"/>
  <path d="M300 440 h200 v140 h-200 z" fill="url(#teal)"/><path d="M300 440 q50 22 100 0 t100 0 v14 q-50 22-100 0 t-100 0 z" fill="#fff" opacity=".35"/>
  <text x="400" y="505" text-anchor="middle" ${F} font-size="28" font-weight="800" fill="#fff" letter-spacing="3">GENTLE</text><text x="400" y="545" text-anchor="middle" ${F} font-size="20" font-weight="600" fill="#fff" letter-spacing="1.5">SKIN CLEANSER</text>
  <rect x="322" y="330" width="22" height="300" rx="11" fill="url(#shine)" opacity=".7"/></g>`, 190);

const vitamin = frame(`<g filter="url(#soft)">
  <rect x="318" y="196" width="164" height="92" rx="16" fill="#fff" stroke="#C9D8E3" stroke-width="2"/>
  ${Array.from({ length: 9 }, (_, i) => `<rect x="${330 + i * 17}" y="204" width="5" height="76" rx="2.5" fill="#D5E0E8"/>`).join("")}
  <rect x="346" y="284" width="108" height="30" rx="6" fill="#7F4A09"/>
  <path d="M290 372 q0-58 56-58 h108 q56 0 56 58 v262 q0 70-70 70 h-80 q-70 0-70-70 z" fill="url(#amber)"/>
  <rect x="296" y="430" width="208" height="190" rx="14" fill="#fff"/><rect x="296" y="430" width="208" height="64" rx="14" fill="url(#teal)"/><rect x="296" y="470" width="208" height="24" fill="url(#teal)"/>
  <text x="400" y="474" text-anchor="middle" ${F} font-size="30" font-weight="800" fill="#fff" letter-spacing="1">VITAMIN D3</text>
  <circle cx="400" cy="548" r="34" fill="#F6B73C"/><g stroke="#F6B73C" stroke-width="6" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<line x1="${400 + Math.cos(a) * 44}" y1="${548 + Math.sin(a) * 44}" x2="${400 + Math.cos(a) * 56}" y2="${548 + Math.sin(a) * 56}"/>`; }).join("")}</g>
  <text x="400" y="602" text-anchor="middle" ${F} font-size="15" font-weight="600" fill="#52687A">Dietary supplement</text>
  <rect x="308" y="330" width="20" height="360" rx="10" fill="url(#shine)" opacity=".8"/></g>`, 200);

const lotion = frame(`<g filter="url(#soft)">
  <rect x="344" y="214" width="112" height="108" rx="22" fill="url(#navy)"/><rect x="344" y="298" width="112" height="22" rx="8" fill="#052A49"/><circle cx="400" cy="262" r="8" fill="#fff" opacity=".35"/>
  <path d="M300 384 q0-62 62-62 h76 q62 0 62 62 v250 q0 68-68 68 h-64 q-68 0-68-68 z" fill="url(#sky)" stroke="#9CC9E6" stroke-width="2"/>
  <path d="M300 470 q50-34 100 0 t100 0 v120 q-50 34-100 0 t-100 0 z" fill="#fff"/>
  <text x="400" y="535" text-anchor="middle" ${F} font-size="38" font-weight="800" fill="#073B66" letter-spacing="3">BODY</text><text x="400" y="578" text-anchor="middle" ${F} font-size="34" font-weight="700" fill="#078F91" letter-spacing="3">LOTION</text>
  <path d="M300 470 q50-34 100 0 t100 0" fill="none" stroke="#12A878" stroke-width="6"/>
  <rect x="320" y="344" width="20" height="300" rx="10" fill="url(#shine)" opacity=".8"/></g>`, 190);

const bp = frame(`<g filter="url(#soft)">
  <rect x="120" y="352" width="190" height="240" rx="34" fill="url(#navy)" transform="rotate(-8 215 472)"/>
  <rect x="142" y="372" width="146" height="14" rx="7" fill="#fff" opacity=".25" transform="rotate(-8 215 472)"/>
  <path d="M296 520 C 340 560, 360 590, 400 596" fill="none" stroke="#0B5CA8" stroke-width="14" stroke-linecap="round"/>
  <rect x="290" y="300" width="400" height="320" rx="52" fill="url(#white)" stroke="#C9D8E3" stroke-width="2"/>
  <rect x="326" y="338" width="220" height="188" rx="26" fill="#052A49"/>
  <text x="352" y="400" ${F} font-size="20" font-weight="600" fill="#7FD8D9">SYS</text><text x="352" y="470" ${F} font-size="64" font-weight="800" fill="#fff">120</text>
  <text x="352" y="510" ${F} font-size="20" font-weight="600" fill="#7FD8D9">DIA</text><text x="452" y="510" ${F} font-size="38" font-weight="800" fill="#fff">80</text>
  <path d="M492 372 c-10-14-32-6-32 11 0 18 32 34 32 34 s32-16 32-34 c0-17-22-25-32-11z" fill="#12A878"/>
  <circle cx="618" cy="400" r="38" fill="url(#teal)"/><path d="M606 388 v24 l22-12z" fill="#fff"/>
  <rect x="592" y="462" width="52" height="26" rx="13" fill="#DDE7EE"/><rect x="592" y="500" width="52" height="26" rx="13" fill="#DDE7EE"/>
  <text x="418" y="585" text-anchor="middle" ${F} font-size="22" font-weight="700" fill="#073B66" letter-spacing="3">BP MONITOR</text></g>`, 320);

const paracetamol = frame(`<g filter="url(#soft)">
  <g transform="rotate(-5 330 500)"><rect x="170" y="300" width="300" height="360" rx="22" fill="url(#white)" stroke="#C9D8E3" stroke-width="2"/>
    <rect x="170" y="300" width="300" height="120" rx="22" fill="url(#teal)"/><rect x="170" y="390" width="300" height="30" fill="url(#teal)"/>
    <text x="320" y="368" text-anchor="middle" ${F} font-size="30" font-weight="800" fill="#fff" letter-spacing="1">PARACETAMOL</text>
    <text x="320" y="520" text-anchor="middle" ${F} font-size="84" font-weight="800" fill="#073B66">500</text><text x="320" y="568" text-anchor="middle" ${F} font-size="34" font-weight="700" fill="#078F91">mg</text>
    <rect x="236" y="598" width="168" height="10" rx="5" fill="#12A878"/><text x="320" y="640" text-anchor="middle" ${F} font-size="20" font-weight="600" fill="#52687A">TABLETS</text></g>
  <g transform="rotate(7 560 560)"><rect x="410" y="450" width="250" height="220" rx="20" fill="url(#foil)" stroke="#B9C6D1" stroke-width="2"/>
    ${[0, 1, 2].flatMap((r) => [0, 1].map((c) => `<g><ellipse cx="${470 + c * 120}" cy="${505 + r * 62}" rx="40" ry="24" fill="#E4EBF1"/><ellipse cx="${470 + c * 120}" cy="${500 + r * 62}" rx="36" ry="20" fill="#fff" stroke="#D0DAE3" stroke-width="2"/></g>`)).join("")}</g></g>`, 330);

const items = { "cetaphil-gentle-skin-cleanser": cleanser, "vitamin-d3": vitamin, "nivea-body-lotion": lotion, "omron-blood-pressure-monitor": bp, "paracetamol-500mg": paracetamol };
const tiles = [];
for (const [slug, svg] of Object.entries(items)) {
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  await writeFile(`public/products/${slug}.png`, png); tiles.push(await sharp(png).resize(400, 400).toBuffer());
}
await sharp({ create: { width: 2000, height: 400, channels: 3, background: "#fff" } }).composite(tiles.map((t, i) => ({ input: t, left: i * 400, top: 0 }))).png().toFile("/tmp/sheet.png");
console.log("done", Object.keys(items).length);
