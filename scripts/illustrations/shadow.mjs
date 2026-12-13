// Offline soft shadows on the z=0 glass plane. Cast the same boxes the ink
// pass draws, so hoppers, chest lids and the low output chest stay aligned.
import { createCanvas } from "@napi-rs/canvas";
import sharp from "sharp";

const width = 500,
  height = 250;
const pixelsPerBlock = (width * 16) / 340;

// Return the outline of the projected corners. A convex box can cast a
// hexagon when the light is off-axis.
function silhouette(points) {
  const sorted = points.sort(([x, y], [u, v]) => x - u || y - v);
  function chain(vertices) {
    const result = [];
    for (const p of vertices) {
      while (result.length >= 2) {
        const a = result.at(-2),
          b = result.at(-1);
        if ((b[0] - a[0]) * (p[1] - a[1]) > (b[1] - a[1]) * (p[0] - a[0])) break;
        result.pop();
      }
      result.push(p);
    }
    result.pop();
    return result;
  }
  return [...chain(sorted), ...chain(sorted.reverse())];
}

function mask(ctx, boxes, lx, ly, lz) {
  for (const [x, y, z, w, d, h] of boxes) {
    const points = [];
    for (const alt of [z, z + h]) {
      // Intersection of the light-to-corner ray with the ground.
      const k = lz / (lz - alt);
      for (const a of [x, x + w])
        for (const b of [y, y + d]) {
          const u = lx + (a - lx) * k,
            v = ly + (b - ly) * k;
          points.push([u, v]);
        }
    }
    ctx.beginPath();
    for (const [a, b] of silhouette(points)) ctx.lineTo(a, b);
    ctx.closePath();
    ctx.fill();
  }
}

export async function renderShadow(boxes, path, origin, ax, ay) {
  const [ox, oy] = origin;
  const canvas = createCanvas(width, height),
    ctx = canvas.getContext("2d");
  const result = new Float32Array(width * height);
  function groundPlane() {
    ctx.resetTransform();
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.scale(pixelsPerBlock, pixelsPerBlock);
    ctx.transform(ax[0], ax[1], ay[0], ay[1], 0, 0);
    ctx.translate(-ox, -oy);
  }

  // Uniform spiral samples over a soft key light and a wider sky light.
  for (const [radius, amount] of [
    [2.35, 0.13],
    [11, 0.09],
  ]) {
    const samples = 48;
    for (let i = 0; i < samples; i++) {
      const theta = i * 2.39996322973;
      const r = radius * Math.sqrt((i + 0.5) / samples);
      groundPlane();
      mask(ctx, boxes, -45 / 16 + Math.cos(theta) * r, -58 / 16 + Math.sin(theta) * r, 495 / 16);
      const data = ctx.getImageData(0, 0, width, height).data;
      for (let j = 0; j < result.length; j++) result[j] += (data[j * 4 + 3] * amount) / samples;
    }
  }
  // The lowest chest rests on the glass. Contact there is sharper and darker.
  const pixels = Buffer.alloc(width * height * 4);
  groundPlane();
  mask(
    ctx,
    boxes.filter((box) => box[2] === 0).map(([x, y, z, w, d]) => [x, y, z, w, d, 0]),
    0,
    0,
    32,
  );
  const contact = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0; i < result.length; i++) {
    pixels.set([6, 9, 21, Math.round(result[i] + 0.45 * contact[i * 4 + 3])], i * 4);
  }
  await sharp(pixels, { raw: { width, height, channels: 4 } })
    .blur(1.05)
    .webp({ quality: 85, effort: 5 })
    .toFile(path);
}
