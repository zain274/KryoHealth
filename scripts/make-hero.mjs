// Builds public/hero/hero.webp: a pharmacy-style hero using the real KryoHealth logo on a bottle.
// Run: node scripts/make-hero.mjs   (or upload your own photo as a banner in Admin > Banners)
import sharp from "sharp";

// Logo: make the white background transparent so it sits cleanly on the bottle.
const { data, info } = await sharp("public/logo/kryohealth-logo.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) { const m = Math.min(data[i], data[i + 1], data[i + 2]); data[i + 3] = Math.max(0, Math.min(255, Math.round((250 - m) * 2.2))); }
const logo = (await sharp(data, { raw: info }).resize(420, 420).png().toBuffer()).toString("base64");

const caps = (cx, cy, rot, len, w, a, b) => `<g transform="translate(${cx} ${cy}) rotate(${rot})" filter="url(#cs)"><rect x="${-len / 2}" y="${-w / 2}" width="${len}" height="${w}" rx="${w / 2}" fill="${b}"/><path d="M${-len / 2 + w / 2} ${-w / 2} h${len / 2 - w / 2} v${w} h${-(len / 2 - w / 2)} a${w / 2} ${w / 2} 0 0 1 0 ${-w}z" fill="${a}"/><rect x="${-len / 2 + w * 0.35}" y="${-w / 2 + 4}" width="${len - w * 0.7}" height="${w * 0.22}" rx="${w * 0.11}" fill="#fff" opacity=".45"/></g>`;
const tab = (cx, cy, r) => `<g filter="url(#cs)"><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.62}" fill="#fff"/><ellipse cx="${cx}" cy="${cy - 3}" rx="${r * 0.86}" ry="${r * 0.5}" fill="#F1F5F9"/><path d="M${cx - r * 0.55} ${cy} h${r * 1.1}" stroke="#D5DEE6" stroke-width="3"/></g>`;
const blister = (x, y, rot, cols, rows, mix) => `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sh)"><rect width="${cols * 74 + 26}" height="${rows * 64 + 26}" rx="16" fill="url(#foil)" stroke="#B9C6D1" stroke-width="2"/>${Array.from({ length: cols * rows }, (_, i) => { const c = i % cols, r = Math.floor(i / cols), cx = 50 + c * 74, cy = 46 + r * 64; return mix && (i % 2 === 0) ? `<g transform="translate(${cx} ${cy}) rotate(-20)"><rect x="-27" y="-14" width="54" height="28" rx="14" fill="#fff" stroke="#DCE5EC" stroke-width="2"/><path d="M-13 -14 h13 v28 h-13 a14 14 0 0 1 0 -28z" fill="#0B8FD6"/><path d="M-13 -14 h13 v28 h-13 a14 14 0 0 1 0 -28z" fill="#0B5CA8" opacity=".35"/></g>` : `<ellipse cx="${cx}" cy="${cy}" rx="29" ry="19" fill="#E4EBF1"/><ellipse cx="${cx}" cy="${cy - 3}" rx="26" ry="16" fill="#fff" stroke="#D0DAE3" stroke-width="2"/>`; }).join("")}</g>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900" viewBox="0 0 1400 900"><defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E3F3F6"/><stop offset=".55" stop-color="#F3FAFB"/><stop offset="1" stop-color="#DCEFF3"/></linearGradient>
<linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14B5A6"/><stop offset=".6" stop-color="#0A8F8B"/><stop offset="1" stop-color="#067A78"/></linearGradient>
<linearGradient id="white" x1="0" x2="1"><stop offset="0" stop-color="#D6E2EA"/><stop offset=".22" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#FFFFFF"/><stop offset="1" stop-color="#CBD9E3"/></linearGradient>
<linearGradient id="cap" x1="0" x2="1"><stop offset="0" stop-color="#E1EAF0"/><stop offset=".3" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C8D6E0"/></linearGradient>
<linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7FAFC"/><stop offset=".5" stop-color="#C7D2DC"/><stop offset="1" stop-color="#EEF3F7"/></linearGradient>
<linearGradient id="gloss" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="b8"><feGaussianBlur stdDeviation="8"/></filter><filter id="b18"><feGaussianBlur stdDeviation="18"/></filter><filter id="b3"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#073B66" flood-opacity=".28"/></filter>
<filter id="cs" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#073B66" flood-opacity=".3"/></filter></defs>
<rect width="1400" height="900" fill="url(#bg)"/>
<g filter="url(#b18)" opacity=".55">${[150, 300, 450, 600].map((y) => `<rect x="0" y="${y}" width="1400" height="10" fill="#9FC9D2"/>${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 105 + ((y / 150) % 2) * 40}" y="${y - 90 - ((i * 37) % 40)}" width="${50 + ((i * 17) % 30)}" height="${90 + ((i * 37) % 40)}" rx="8" fill="${i % 3 ? "#FFFFFF" : "#8CC6D4"}"/>`).join("")}`).join("")}</g>
<g filter="url(#b18)">${Array.from({ length: 16 }, (_, i) => `<circle cx="${(i * 197) % 1400}" cy="${60 + ((i * 131) % 520)}" r="${16 + ((i * 11) % 26)}" fill="#fff" opacity=".7"/>`).join("")}</g>
<ellipse cx="700" cy="800" rx="640" ry="60" fill="#073B66" opacity=".16" filter="url(#b18)"/>
<path d="M420 760 C 250 620 250 360 470 150 C 640 290 650 560 520 760 Z" fill="url(#leaf)"/><path d="M450 720 C 400 520 450 330 480 190" fill="none" stroke="#7FE0D2" stroke-width="5" opacity=".55"/>
<path d="M330 700 C 230 590 240 420 360 300 C 450 400 450 580 380 700 Z" fill="#12A878" opacity=".85"/>
<g filter="url(#b3)"><rect x="470" y="330" width="220" height="440" rx="52" fill="url(#white)"/><rect x="500" y="250" width="160" height="90" rx="22" fill="url(#cap)"/></g>
<g filter="url(#sh)">
<rect x="810" y="190" width="300" height="110" rx="28" fill="url(#cap)" stroke="#C5D3DD" stroke-width="2"/>${Array.from({ length: 14 }, (_, i) => `<rect x="${826 + i * 20}" y="200" width="6" height="90" rx="3" fill="#D3DFE8"/>`).join("")}
<rect x="838" y="292" width="244" height="34" rx="10" fill="#DAE5EC"/>
<path d="M770 372 q0-66 66-66 h248 q66 0 66 66 v360 q0 68-68 68 h-244 q-68 0-68-68 z" fill="url(#white)" stroke="#C9D8E3" stroke-width="2"/>
<image href="data:image/png;base64,${logo}" x="770" y="372" width="380" height="380"/>
<rect x="792" y="340" width="34" height="420" rx="17" fill="url(#gloss)" opacity=".85"/></g>
${blister(840, 772, -3, 4, 1, true)}${blister(420, 745, 6, 3, 2, false)}${blister(1120, 765, 6, 3, 1, true)}
${caps(700, 835, -18, 120, 48, "#0B8FD6", "#fff")}${caps(1270, 810, 24, 120, 48, "#0B5CA8", "#fff")}${caps(1010, 850, 8, 110, 44, "#0B8FD6", "#fff")}${caps(600, 800, 30, 110, 44, "#0B5CA8", "#fff")}${caps(1330, 735, -40, 110, 44, "#fff", "#0B8FD6")}
${tab(900, 855, 36)}${tab(1140, 850, 34)}${tab(520, 830, 34)}${tab(1200, 840, 30)}${tab(760, 860, 30)}
<text x="1010" y="170" text-anchor="middle" font-family="Inter, Open Sans, DejaVu Sans, sans-serif" font-size="34" font-style="italic" font-weight="600" fill="#078F91">Your Health, Our Priority</text>
<path d="M850 190 C 960 210, 1090 208, 1190 184" fill="none" stroke="#12A878" stroke-width="4" stroke-linecap="round"/>
</svg>`;
await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile("public/hero/hero.webp");
await sharp(Buffer.from(svg)).resize(700, 450).png().toFile("/tmp/hero-preview.png");
console.log("ok");
