import { join } from "node:path";
import sharp from "sharp";
import { createDrawing } from "./pen.mjs";

// Use the same view as the box and inverter in Explore. The record is
// drawn face on so it can turn in the plane of the slot on the page.
const azimuth = (31 * Math.PI) / 180;
const elevation = (23 * Math.PI) / 180;
const unit = 146;
const project = (x, y, z) => [
  168 + unit * (x * Math.cos(azimuth) + y * Math.sin(azimuth)),
  135 +
    unit *
      ((x * Math.sin(azimuth) - y * Math.cos(azimuth)) * Math.sin(elevation) +
        (1 - z) * Math.cos(elevation)),
];

// Relative shades for the repeating diagonal weave and its paired openings.
const weave = [
  [0.4, 0.58, 1.08, 0.58],
  [0.58, 1.08, 0.4, 0.81],
  [1.08, 0.58, 0.4, 0.58],
  [0.4, 0.81, 0.58, 1.08],
];

function cabinet(dark) {
  const { canvas, ctx, cube, line, stroke, trace, path, wash, hatch, ink, jitter, r, pick, c: shade } =
    createDrawing({ cw: 336, ch: 320, scale: 2, proj: project, dark, sketch: 1.3 });

  const base = [
    [-0.55, -0.55],
    [0.55, -0.55],
    [0.55, 0.55],
    [-0.55, 0.55],
  ].map(([x, y]) => project(x, y, 0));
  const shadow = dark ? "#01030e" : "#374363";
  for (let i = 0; i < 4; i++)
    wash(
      base.map((p) => jitter(p, 4)),
      shadow,
      dark ? 0.15 : 0.047,
    );
  ctx.save();
  path(base);
  ctx.clip();
  for (let x = 5; x < 300; x += r(2, 5)) stroke([x, 320], [x + 43, 226], shadow, r(0.6, 1.6), 1, 1, 0.25);
  ctx.restore();
  trace(base, 1.1, dark ? "#7081a3" : ink, 0.29);

  const wood = dark ? ["#834e39", "#5f382f", "#935d45"] : ["#935c3b", "#6b402a", "#a26744"];
  const box = cube(-0.5, -0.5, 0, 1, 1, 1, wood, 2.8);
  // Lay out the joinery on the block's 16 × 16 grid before adding ink.
  const rect = (at, x, y, w, h) => [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)];
  function grain(at, row, inset, timber, highlight) {
    let x = inset;
    while (x < 16 - inset) {
      const end = Math.min(16 - inset, x + pick([2, 3, 4, 6]));
      wash(rect(at, x, row, end - x, 1), shade(timber, r(0.76, 1.08)), 0.88);
      stroke(at(x, row + 0.2), at(end, row + 0.2), highlight, 1.1, 0.45, 0.2, r(0.12, 0.43));
      x = end;
    }
  }

  for (const [side, surface] of [box.s, box.e].entries()) {
    const at = (x, y) => surface(x / 16, y / 16);
    const timber = wood[side];
    const rim = side ? "#c4875e" : "#f2b47c";

    // A two-pixel wooden lip casts a dark band across both speaker faces.
    grain(at, 0, 0, timber, rim);
    grain(at, 1, 0, timber, rim);
    wash(rect(at, 0, 2, 16, 1), shade(timber, 0.52));
    line(at(0, 2), at(16, 2), 1.8);
    line(at(0.3, 0.22), at(15.8, 0.22), 1.7, rim, 0.68);
    wash(rect(at, 1, 3, 14, 12), shade(timber, 0.66));
    wash(rect(at, 0, 15, 16, 1), shade(timber, 0.56));
    hatch(at(0, 2), at(16, 2), [-2, 5], ink, 0.9, 0.45);
    for (const x of [0, 15]) {
      wash(rect(at, x, 3, 1, 2), ink, 0.24);
      wash(rect(at, x, 10, 1, 3), ink, 0.14);
      stroke(at(x + 0.22, 5), at(x + 0.22, 12.5), rim, 1.15, 0.4, 0.2, 0.61);
    }

    // The frame steps in once at the shoulders. The grille inside it
    // narrows from ten to eight to six pixels at the crown of the arch.
    const frame = [
      at(2, 15), at(2, 4), at(3, 4), at(3, 3),
      at(13, 3), at(13, 4), at(14, 4), at(14, 15),
    ];
    wash(frame, shade(timber, 1.08));
    wash(rect(at, 2, 14, 12, 1), ink, 0.14);
    trace(frame, 1.5);
    line(at(3.2, 3.2), at(12.8, 3.2), 1.35, rim, 0.72);
    line(at(2.16, 4.2), at(2.16, 14.6), 1.2, rim, 0.66);
    line(at(2.2, 14.8), at(13.8, 14.8), 1.35, rim, 0.61);
    const grille = [
      at(3, 14), at(3, 6), at(4, 6), at(4, 5), at(5, 5), at(5, 4),
      at(11, 4), at(11, 5), at(12, 5), at(12, 6), at(13, 6), at(13, 14),
    ];
    wash(grille, shade(timber, 0.71));

    for (let y = 5; y < 14; y++) {
      const inset = y === 5 ? 4 : 3;
      for (let x = inset; x < 16 - inset; x++) {
        const tone = weave[(y - 5) % 4][(x - 3) % 4];
        const cell = rect(at, x, y, 1, 1).map((p) => jitter(p, 0.38));
        wash(cell, shade(timber, tone * r(0.92, 1.08)));
        stroke(cell[0], cell[1], ink, 1.1, 0.37, 0.1, 0.5);
        stroke(cell[3], cell[2], rim, 1.05, 0.32, 0.1, tone * 0.48);
      }
    }
    trace(grille, 1.55);
    hatch(at(5, 4), at(11, 4), [0, 6], ink, 0.86, 0.5);
  }

  // The grain runs parallel to the record slot across the wide face.
  const top = (x, y) => box.t(x / 16, y / 16);
  const highlight = dark ? "#e2af8d" : "#ffcf95";
  wash(rect(top, 1, 1, 14, 14), shade(wood[2], 0.58));
  trace(rect(top, 1, 1, 14, 14), 1.35);
  for (let row = 2; row < 14; row++) grain(top, row, 2, wood[2], highlight);
  trace(rect(top, 2, 2, 12, 12), 1.4, ink, 0.78);
  line(top(0.2, 0.25), top(15.8, 0.25), 1.9, highlight, 0.86);
  line(top(0.2, 0.25), top(0.2, 15.8), 1.7, highlight, 0.66);

  // Center the opening on the disc's rotation plane in .jukebox-slot.
  const slotWidth = 13;
  const slotDepth = 3;
  const left = (16 - slotWidth) / 2;
  const back = (16 - slotDepth) / 2;
  const front = back + slotDepth;
  wash(rect(top, left, back - 0.75, slotWidth, slotDepth + 1.5), shade(wood[2], 0.5), 0.83);
  const slot = rect(top, left, back, slotWidth, slotDepth);
  wash(slot, "#17141a");
  wash(rect(top, left, back, slotWidth, 0.75), "#39271e");
  trace(slot, 1.65);
  line(top(left, front + 0.15), top(left + slotWidth, front + 0.15), 1.5, highlight, 0.79);
  return canvas;
}

function record() {
  const { canvas, ctx, line, trace, wash, dot, r, jitter } = createDrawing({
    cw: 128,
    ch: 128,
    scale: 2,
    sketch: 1,
  });
  const point = (radius, turn) => [
    64 + radius * Math.cos(turn * 2 * Math.PI),
    64 + radius * Math.sin(turn * 2 * Math.PI),
  ];
  const circle = (radius) => Array.from({ length: 56 }, (_, i) => jitter(point(radius, i / 56), 0.46));
  const edge = circle(61);
  wash(edge, "#212333");
  trace(edge, 2.8, "#11101a");
  trace(circle(59), 1.62, "#94a4b9", 0.88);
  for (let radius = 27; radius < 58; radius += 3.3) {
    trace(circle(radius), 0.93, "#77849c", 0.44);
    for (const start of [0.054, 0.55, 0.82]) {
      const a = start + r(-0.02, 0.018);
      line(point(radius, a), point(radius, a + r(0.047, 0.093)), r(0.8, 2.2), "#aec8e0", 0.85);
    }
  }
  // The paper label shows the selected track's color through this window.
  ctx.globalCompositeOperation = "destination-out";
  dot([64, 64], 23, "#000000");
  ctx.globalCompositeOperation = "source-over";
  trace(circle(23), 2.1, "#100f1b");
  trace(circle(20), 1.58, "#fffbea", 0.76);
  dot([64, 64], 6.1, "#151723");
  dot([63, 63], 2.7, "#737e9a");
  return canvas;
}

export async function renderJukebox(dir) {
  for (const dark of [false, true]) {
    await sharp(cabinet(dark).toBuffer("image/png"))
      .webp({ quality: 88, effort: 5 })
      .toFile(join(dir, dark ? "jukebox-dark.webp" : "jukebox.webp"));
  }
  await sharp(record().toBuffer("image/png"))
    .webp({ quality: 90, effort: 5 })
    .toFile(join(dir, "record.webp"));
}
