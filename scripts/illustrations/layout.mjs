// The layout preview is one atlas. Each sample occupies a square in an
// eight-column row so moving items can be done with transforms alone.
import sharp from "sharp";
import { createDrawing } from "./pen.mjs";

const logs = [
  ["#976537", "#e7b873"],
  ["#62412c", "#b67745"],
  ["#ece6d8", "#f6dc9c"],
  ["#4f3429", "#96623b"],
  ["#775240", "#cb9268"],
  ["#716668", "#eb7943"],
  ["#693744", "#f8b2be"],
  ["#376368", "#299d95"],
];
const bricks = ["#a1a2a6", "#84916b", "#b95539", "#eacc8b", "#efeae4", "#4baba5", "#494751", "#ba87b4"];
const minerals = ["#c8d1df", "#ffbf30", "#d3794d", "#40dfd9", "#39c568", "#3065b6", "#e63425", "#9766c7"];

function block(row, column) {
  const project = (x, y, z) => [
    56 + 68 * (0.855 * (x - 0.5) + 0.519 * (y - 0.5)),
    88 + 68 * (0.2 * (x - 0.5) - 0.334 * (y - 0.5) - 0.921 * z),
  ];
  const draw = createDrawing({ cw: 112, ch: 112, scale: 2, sketch: 1.36, proj: project });
  const { canvas, cube, ink, line, plate, stroke, wash, setSeed, r, c } = draw;
  setSeed(362729 + row * 2248 + column * 201);
  if (row === 0) {
    const [bark, heart] = logs[column];
    const log = cube(0, 0, 0, 1, 1, 1, [bark, c(bark, 0.74), heart], 2, ["grain", "grain", "rings"]);
    for (const side of [log.s, log.e]) {
      if (column === 2) {
        for (let i = 0; i < 11; i++) {
          const x = r(0, 0.67),
            y = r(0.05, 0.93);
          stroke(side(x, y), side(x + r(0.07, 0.25), y), ink, r(1, 4));
        }
      } else {
        for (let i = 0; i < 7; i++) {
          const x = r(0.1, 0.94);
          stroke(side(x, r(0.08, 0.34)), side(x - 0.026, r(0.56, 0.91)), ink, r(1, 2), 0.54, 0.68, 0.5);
        }
      }
    }
  }
  if (row === 1) {
    const col = bricks[column];
    const brick = cube(0, 0, 0, 1, 1, 1, col, 2, "stone");
    const mortar = c(col, 0.56);
    for (const side of [brick.s, brick.e, brick.t]) {
      const count = column === 2 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const y = i / count;
        if (i > 0) {
          line(side(0, y), side(1, y), 2.45, mortar);
          line(side(0.03, y + 0.045), side(0.99, y + 0.04), 1.2, c(col, 1.45));
        }
        const x = i % 2 ? 0.74 : 0.29;
        line(side(x, y), side(x, y + 1 / count), 1.85, mortar);
        if (column === 2) line(side(1 - x, y), side(1 - x, y + 1 / count), 1.6, mortar);
        if (column === 1) {
          for (let j = 0; j < 7; j++) {
            const a = r(0.02, 0.78),
              b = r(0.02, 0.79);
            wash(
              [side(a, b), side(a + 0.15, b), side(a + 0.19, b + 0.09), side(a, b + 0.14)],
              "#477036",
              0.69,
            );
          }
        }
      }
    }
  }
  if (row === 2) {
    const col = minerals[column];
    const mineral = cube(0, 0, 0, 1, 1, 1, col, 2.1, "metal");
    for (const side of [mineral.s, mineral.e, mineral.t]) {
      line(side(0.06, 0.07), side(0.94, 0.063), 2, c(col, 1.54));
      line(side(0.94, 0.06), side(0.94, 0.94), 2, c(col, 0.56));
      line(side(0.031, 0.937), side(0.924, 0.94), 2.26, c(col, 0.58));
      if (column === 2) {
        for (let i of [0.17, 0.81])
          for (let j of [0.17, 0.81]) plate(side, i - 0.04, j - 0.04, 0.075, 0.075, "#813824", 0.88);
      } else {
        stroke(side(0.13, 0.68), side(0.68, 0.12), "#fffffa", 3.7, 0.47, 0.84, 0.57);
        stroke(side(0.35, 0.7), side(0.76, 0.26), "#fffffa", 2.3, 0.47, 0.84, 0.43);
      }
    }
  }
  return canvas.toBuffer("image/png");
}

export async function renderLayout(dir) {
  const cells = [],
    size = 108;
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 8; column++) {
      const input = await sharp(block(row, column)).resize(size).png().toBuffer();
      cells.push({ input, left: column * size, top: row * size });
    }
  }
  await sharp({ create: { width: size * 8, height: size * 3, channels: 4, background: "#00000000" } })
    .composite(cells)
    .webp({ quality: 83, effort: 5 })
    .toFile(dir + "/blocks.webp");
}
