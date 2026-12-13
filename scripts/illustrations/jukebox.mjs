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

function cabinet(dark) {
  const { canvas, ctx, cube, face, line, stroke, trace, path, wash, dot, ink, jitter, r, pick } =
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

  const wood = dark ? ["#a8502a", "#65332a", "#dd8346"] : ["#bf5d31", "#853d20", "#f19750"];
  const box = cube(-0.5, -0.5, 0, 1, 1, 1, wood, 2.95, "wood");
  const rectangle = (at, u, v, w, h) => [at(u, v), at(u + w, v), at(u + w, v + h), at(u, v + h)];
  const inset = (at, pad) => rectangle(at, pad, pad, 1 - 2 * pad, 1 - 2 * pad);

  // Recessed checkerboard grilles. A glint on the lower edge of each
  // opening keeps the darker side legible at phone sizes.
  for (const at of [box.s, box.e]) {
    const side = at === box.e;
    const rim = side ? "#d28149" : "#ffc583";
    const slats = side ? ["#683221", "#773f26", "#824128"] : ["#a0582c", "#aa5b33", "#b3683c"];
    const well = side ? "#321e21" : "#4a261e";
    line(at(0.03, 0.035), at(0.975, 0.035), 2.2, rim, 0.91);
    line(at(0.03, 0.951), at(0.97, 0.95), 2, ink, 0.8);
    line(at(0.033, 0.04), at(0.033, 0.964), 2.15, rim, 0.76);
    line(at(0.965, 0.08), at(0.966, 0.947), 2, ink, 0.7);
    const frame = face(inset(at, 0.093), well, 2.6, "wood", side ? "e" : "s");
    line(frame(0.01, 1.01), frame(0.97, 1.01), 2.13, rim, 0.85);
    line(frame(1.01, 0.02), frame(1.01, 1), 1.85, rim, 0.85);
    const panel = face(inset(frame, 0.06), side ? "#8c4a2e" : "#bd7041", 1.8, "plain");
    const n = 9;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const hole = (i + j) % 2 === 0;
        const cell = rectangle(panel, i / n, j / n, 1 / n, 1 / n).map((pt) => jitter(pt, 0.61));
        wash(cell, hole ? pick([ink, well, "#30191c"]) : pick(slats), r(0.87, 1));
        stroke(cell[0], cell[1], ink, r(0.7, 1.4), 0.44, 0.2, hole ? 0.97 : 0.47);
        stroke(cell[3], cell[2], rim, r(0.8, 1.7), 0.36, 0.2, hole ? 0.49 : 0.72);
        if (hole) stroke(cell[1], cell[2], ink, 1.4, 0.54, 0.2, 0.86);
      }
    }
    trace(inset(panel, 0), 1.75);
    for (const u of [0.054, 0.944]) {
      for (const v of [0.058, 0.94]) {
        dot(at(u, v), 2.5, ink);
        dot(at(u - 0.004, v - 0.005), 1.55, rim);
      }
    }
  }

  const top = box.t;
  const cover = face(inset(top, 0.088), dark ? "#af5733" : "#ba6029", 2, "wood", "t");
  const veneer = face(inset(cover, 0.056), dark ? "#e29657" : "#f1ae60", 1.8, "wood", "t");
  for (const v of [0.18, 0.76]) {
    stroke(veneer(0.07, v), veneer(0.98, v), "#883a28", 1.25, 0.8, 0.5, 0.69);
    stroke(veneer(0.04, v + 0.029), veneer(0.94, v + 0.028), "#ffe48d", 1.36, 0.7, 0.4, 0.88);
  }
  const slot = face(rectangle(top, 0.082, 0.414, 0.836, 0.172), "#532e28", 1.9);
  wash(inset(slot, 0.064), "#161319");
  line(slot(0.015, 1.09), slot(0.98, 1.09), 2.03, "#ffe29d");
  line(top(0.013, 0.975), top(0.984, 0.972), 2.18, "#ffcb79", 0.86);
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
