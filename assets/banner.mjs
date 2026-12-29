// Draws the banner: the engraved line work of old Portuguese stamped paper,
// computed as rosettes. Run: node assets/banner.mjs out.svg, then screenshot
// it at 1600x640 on a Mac (it uses the Didot font) to make banner.png.
import { writeFileSync } from "node:fs";
const W = 1600, H = 640, TAU = Math.PI * 2;
const f = (n) => n.toFixed(1);
const curve = (fn, steps) => "M" + Array.from({ length: steps + 1 }, (_, i) => fn((i / steps) * TAU).map(f).join(" ")).join("L") + "Z";

// One engraved ring: many copies of a wave wound round a circle, each a little out of phase.
function ring(cx, cy, r, amp, petals, copies, twist, stroke, width, opacity) {
  let d = "";
  for (let k = 0; k < copies; k++) {
    const ph = (k / copies) * TAU * twist;
    d += curve((a) => {
      const rr = r + amp * Math.sin(petals * a + ph) * (0.72 + 0.28 * Math.cos(3 * petals * a - ph));
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    }, petals * 60);
  }
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`;
}

// The ground: long interfering waves, denser towards the seal.
function ground() {
  let d = "";
  for (let k = 0; k < 92; k++) {
    const y0 = -30 + k * 7.6;
    const pts = [];
    for (let x = -10; x <= W + 10; x += 10) {
      const t = x / W;
      pts.push(`${f(x)} ${f(y0 + 24 * Math.sin(t * 9 + k * 0.085) * Math.sin(t * 2.4 + 0.4) + 8 * Math.sin(t * 27 - k * 0.16) * t)}`);
    }
    d += "M" + pts.join("L");
  }
  return `<path d="${d}" fill="none" stroke="#8FC1B4" stroke-width=".7" opacity=".2"/>`;
}

const cx = 1218, cy = 320;
const pale = "#CFE5DC", mint = "#8FC1B4", gilt = "#D8B978";
const seal = [
  `<circle cx="${cx}" cy="${cy}" r="292" fill="#0B3530"/>`,
  ring(cx, cy, 262, 27, 36, 9, 1, mint, 0.8, 0.85),
  ring(cx, cy, 206, 32, 24, 11, 1, pale, 0.8, 0.8),
  ring(cx, cy, 142, 38, 16, 12, 1, gilt, 0.9, 0.95),
  ring(cx, cy, 74, 32, 10, 12, 1, pale, 0.8, 0.85),
  `<circle cx="${cx}" cy="${cy}" r="37" fill="#0B3530"/>`,
  `<text x="${cx}" y="${cy + 15}" text-anchor="middle" font-family="Didot" font-size="50" fill="${gilt}">§</text>`,
].join("\n");

writeFileSync(process.argv[2], `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="#0E3F39"/>
${ground()}
${seal}
<g fill="#EEF5F0"><text x="100" y="326" font-family="Didot" font-size="164" letter-spacing="-4">conforme</text>
<text x="108" y="398" font-family="Didot" font-size="33" fill="${pale}">Checks what Portuguese law asks websites to show</text></g>
</svg>`);
