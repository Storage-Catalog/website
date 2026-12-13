// MF005, Simple Slot-Reservation MIS. Draw in world coordinates with Z up,
// Y pointing north, and a shared orthographic camera for the three slices.
import sharp from "sharp";
import { createDrawing } from "./pen.mjs";
import { outlets, diodeTorches } from "./geometry.mjs";
import { renderShadow } from "./shadow.mjs";

const scale = 2.55,
  unit = 48,
  ratio = unit / ((1440 / 252) * 16),
  cw = 1440 * ratio,
  ch = 1180 * ratio;
const origin = [85 / 16, 56 / 16, 60 / 16];
const ax = [0.587785252292, 0.316108123179],
  ay = [0.809016994, -0.22966599493],
  az = [0, -0.92050485345];
const proj = (x, y, z) => [
  cw / 2 + unit * (ax[0] * (x - origin[0]) + ay[0] * (y - origin[1])),
  ch / 2 + unit * (ax[1] * (x - origin[0]) + ay[1] * (y - origin[1]) + az[1] * (z - origin[2])),
];

const names = ["clock", "routing", "storage"];
function plates(model, dark) {
  const panels = [];
  const boxes = [];
  const {
    canvas,
    ctx,
    line,
    ink,
    c,
    pick,
    cube,
    stroke,
    plate,
    dot,
    jitter,
    add,
    r,
    rand,
    withSavedSeed,
    wash,
  } = createDrawing({
    cw,
    ch,
    proj,
    scale,
    dark,
    sketch: 1.55,
    recordBox(x, y, z, w, d, h) {
      if (!dark) boxes.push([x, y, z, w, d, h]);
    },
  });
  function chest(x, y, z, q) {
    const along = q.facing === "west" || q.facing === "east";
    const w = along || q.type === "single" ? 0.875 : 1.875,
      d = !along || q.type === "single" ? 0.875 : 1.875;
    x += 0.0625;
    y += 0.0625;
    const side = pick(
      dark ? ["#b57439", "#c47730", "#c68030", "#d38935"] : ["#dd8834", "#e39539", "#e88f39", "#ed963a"],
    );
    const gold = pick(
      dark ? ["#f29e38", "#f0a33e", "#eca63a", "#f3a63d"] : ["#ffb53f", "#eda336", "#ffb848", "#ffb546"],
    );
    cube(
      x,
      y,
      z,
      w,
      d,
      0.535,
      [side, dark ? "#854526" : "#c5732b", dark ? "#a25e32" : "#b67032"],
      1.75,
      "wood",
    );
    const lid = cube(
      x,
      y,
      z + 0.55,
      w,
      d,
      0.325,
      [gold, dark ? "#b65d22" : "#dc852e", dark ? "#ffbf5c" : "#ffcb62"],
      1.74,
      "lid",
    );
    stroke(lid.s(0.05, 0.14), lid.s(0.84, 0.14), "#fff4b1", 1.8, 0.45, 0, 0.83);
    const front = proj(x, y, z + 0.55),
      corner = proj(x + w, y, z + 0.55),
      right = proj(x + w, y + d, z + 0.55);
    line(front, corner, 2.2);
    line(corner, right, 2.35);
    if (q.facing === "south")
      cube(
        x + w * 0.5 - 0.083,
        y - 0.072,
        z + 0.35,
        0.166,
        0.09,
        0.37,
        dark ? ["#bcdcf9", "#4a5972", "#ebf5ff"] : ["#e1e8ed", "#657078", "#fffaf1"],
        1.23,
      );
    if (q.facing === "east")
      cube(
        x + w - 0.02,
        y + d * 0.5 - 0.083,
        z + 0.36,
        0.09,
        0.166,
        0.36,
        ["#acb5bf", "#c4cad3", "#fffdeb"],
        1.25,
      );
  }
  function hopper(x, y, z, { facing }) {
    const metal = dark ? ["#536587", "#26314c", "#7295bb"] : ["#55586c", "#353948", "#818496"];
    const inFront = facing === "south" || facing === "east";
    function outlet() {
      const [dx, dy, dz, w, d, h] = outlets[facing].map((n) => n / 16);
      const tube = cube(
        x + dx,
        y + dy,
        z + dz,
        w,
        d,
        h,
        dark ? ["#85a1c0", "#445b78", "#bbd9ff"] : ["#8d93a9", "#565b72", "#bbc1cf"],
        1.5,
        "metal",
      );
      if (inFront) {
        const end = facing === "south" ? tube.s : tube.e;
        plate(end, 0.135, 0.13, 0.73, 0.74, "#1a1d28", 0.85);
        line(end(0.06, 0.07), end(0.93, 0.06), 0.83, "#e3ecff");
      }
    }
    // Painter's order matters here. Drawing every outlet first hides the
    // chest-facing ones behind their own funnel in the separated view.
    if (!inFront) outlet();
    cube(
      x + 3 / 16,
      y + 3 / 16,
      z + 4 / 16,
      10 / 16,
      10 / 16,
      6 / 16,
      dark ? ["#425170", "#253249", "#506894"] : ["#505366", "#303340", "#5d6473"],
      1.32,
      "metal",
    );
    if (inFront) outlet();
    const box = cube(x, y, z + 10 / 16, 1, 1, 6 / 16, metal, 1.22, "metal");
    plate(box.t, 0.13, 0.13, 0.74, 0.74, "#202331", 1);
    line(box.s(0.05, 0.17), box.s(0.94, 0.15), 0.83, "#d3c9c5", 0.58);
  }
  function dropper(x, y, z, q) {
    const f = cube(
      x,
      y,
      z,
      1,
      1,
      1,
      dark ? ["#59708d", "#303d5b", "#9ebae3"] : ["#717581", "#5d616d", "#a0a1a4"],
      1.45,
      "stone",
    );
    const s = q.facing === "up" ? f.t : f.e;
    plate(s, 0.18, 0.32, 0.64, 0.38, "#383c4a", 0.9);
    plate(s, 0.33, 0.18, 0.34, 0.64, "#2b2e38", 0.8);
    line(s(0.14, 0.12), s(0.82, 0.12), 1.1, "#f3eff0", 0.68);
    // Stamp direction into each visible side, keeping the actual output face
    // clear. Coordinates are local to the face, so perspective is automatic.
    const mark = (at) => {
      const arrow = [
        [0.5, 0.16],
        [0.85, 0.54],
        [0.61, 0.54],
        [0.61, 0.84],
        [0.39, 0.84],
        [0.39, 0.54],
        [0.15, 0.54],
      ].map(([u, v]) => (q.facing === "up" ? at(u, v) : at(1 - v, u)));
      wash(
        arrow.map((pt) => add(pt, [0, 1.45])),
        dark ? "#10172b" : "#ebefff",
        0.72,
      );
      wash(arrow, dark ? "#bdd8f5" : "#292b38", 0.98);
    };
    mark(f.s);
    mark(q.facing === "up" ? f.e : f.t);
  }
  function dust(x, y, z, q) {
    let on = q.power !== "0";
    const P = (i, j, k = 0) => proj(x + i, y + j, z + k);
    const trace0 = (a, b) => {
      if (on && dark)
        withSavedSeed(() => {
          ctx.save();
          ctx.shadowColor = "#ff1f10";
          ctx.shadowBlur = scale * 5;
          stroke(a, b, "#ff1208", 6, 0.18, 0, 0.95);
          ctx.restore();
        });
      stroke(a, b, on ? (dark ? "#ff4433" : "#a31d1c") : "#6b2322", 4.62, 0.32, 0, 0.95);
      stroke(a, b, on ? (dark ? "#ff6546" : "#fc3421") : "#911514", 3.1, 0.23, 0, 0.98);
      stroke(
        add(a, [0, -0.92]),
        add(b, [0, -0.92]),
        on ? (dark ? "#fff6b0" : "#ffb88b") : "#be5840",
        0.78,
        0.35,
        0,
        0.86,
      );
    };
    for (const [dx, dy, k] of [
      [0.5, 0, "south"],
      [0.5, 1, "north"],
      [0, 0.5, "west"],
      [1, 0.5, "east"],
    ]) {
      if (q[k] === "none") continue;
      trace0(P(0.5, 0.5, 0.02), P(dx, dy, 0.02));
      if (q[k] === "up") trace0(P(dx, dy), P(dx, dy, 1));
    }
    for (let i = 0; i < 9; i++) dot(P(r(0.25, 0.74), r(0.31, 0.7)), r(0.3, 1.4), on ? "#cb210d" : "#7d3526");
  }
  function signal(x, y, z, q) {
    const on = q.powered === "true";
    const base = cube(
      x,
      y,
      z,
      1,
      1,
      0.125,
      dark ? ["#7c7191", "#5b6684", "#9daace"] : ["#ccbfa8", "#b6958b", "#fff2e0"],
      0.8,
      "plain",
    );
    const lights = diodeTorches(q);
    for (const { x: i, y: j } of lights) {
      stroke(base.t(0.5, 0.5), proj(x + i, y + j, z + 0.13), on ? "#ff3423" : "#721717", 2.62);
    }
    // Paint the far torches before the ones nearer the camera.
    lights.sort((a, b) => (a.x - b.x) * 0.809017 - (a.y - b.y) * 0.587785);
    for (const { x: i, y: j, lit } of lights) {
      cube(
        x + i - 0.065,
        y + j - 0.065,
        z + 0.13,
        0.13,
        0.13,
        0.21,
        lit ? ["#fa3721", "#b12512", "#ffdb67"] : ["#733230", "#652821", "#be2010"],
        0.72,
      );
      if (lit && dark) {
        ctx.save();
        ctx.shadowColor = "#fc1508";
        ctx.shadowBlur = scale * 8;
        dot(proj(x + i, y + j, z + 0.34), 2.8, "#ffeb92");
        ctx.restore();
      } else if (lit) dot(proj(x + i, y + j, z + 0.34), 1.9, "#ffebb1");
    }
  }
  function torch(x, y, z, q) {
    let t = q.facing,
      lit = q.lit === "true";
    const off = t
      ? "north" === t
        ? [0, 1]
        : t === "south"
          ? [0, -1]
          : t === "east"
            ? [1, 0]
            : [-1, 0]
      : [0, 0];
    const pt = (s, h) => proj(x + 0.5 + off[0] * s, y + 0.5 + off[1] * s, z + h);
    const h = t ? 0.72 : 0.6;
    line(pt(-0.46, t ? 0.23 : 0), pt(-0.23, h), 5.5, ink);
    line(pt(-0.46, t ? 0.23 : 0), pt(-0.23, h), 3.1, "#ad6630");
    cube(
      x + 0.38 - 0.24 * off[0],
      y + 0.38 - 0.24 * off[1],
      z + h - 0.1,
      0.24,
      0.24,
      0.24,
      lit
        ? ["#ff4426", "#ff3410", "#ffe57f"]
        : dark
          ? ["#9c333b", "#601e26", "#b83b30"]
          : ["#a63524", "#631d19", "#aa3b31"],
      1,
    );
    if (lit) {
      dot(pt(-0.24, h + 0.04), 2.4, "#fffeb6");
      for (let i = 0; i < 4; i++) {
        let pt1 = jitter(pt(-0.24, h + 0.21), 5);
        dot(pt1, 1.1, "#e12711");
      }
    }
  }
  function marker(x, y, z, b) {
    let woods = {
      oak_log: ["#b48445", "#ecc16b"],
      birch_log: ["#f1e6cc", "#f7d991"],
      spruce_log: ["#78513c", "#c56a38"],
      dark_oak_log: ["#5f3825", "#ae5726"],
      acacia_log: ["#86756b", "#f07a31"],
    };
    if (b in woods) {
      const [e, s] = woods[b];
      const f = cube(x, y, z, 1, 1, 1, [s, e, c(e, 1.29)], 1.53, ["rings", "grain", "grain"]);
      if (b === "birch_log")
        for (let i = 0; i < 12; i++) {
          let o = rand(),
            k = rand();
          stroke(f.t(o, k), f.t(o + r(0.05, 0.13), k), ink, 2.4);
        }
      return;
    }
    if (b === "glass" || b === "glass_pane" || b === "water") {
      const pane = b === "glass_pane";
      const f = cube(
        pane ? x + 0.46 : x,
        y,
        z,
        pane ? 0.12 : 1,
        1,
        b === "water" ? 0.85 : 1,
        dark ? ["#6fd2ff", "#85cdff", "#c5efff"] : ["#afe1f9", "#7bbadc", "#e8fdff"],
        1,
        "ice",
        b === "water" ? 0.72 : 0.58,
      );
      line(f.s(0.08, 0.08), f.s(0.13, 0.92), 2, "#fff");
      return;
    }
    if (b === "bamboo" || b === "sugar_cane") {
      for (let i = 0; i < (b === "bamboo" ? 1 : 6); i++) {
        let a = r(0.1, 0.8),
          d = r(0.1, 0.45);
        let f = cube(x + a, y + d, z, 0.14, 0.14, 1, pick(["#7caf39", "#a7c648", "#89ba35"]), 0.72);
        line(f.s(0, 0.42), f.s(1, 0.4), 0.74);
      }
      return;
    }
    if (b === "birch_wall_sign") {
      let f = cube(x, y + 0.88, z + 0.25, 1, 0.08, 0.56, "#ecc685", 1.16);
      for (let i = 0; i < 6; i++) line(f.s(0.2 + i * 0.1, 0.4), f.s(0.29 + i * 0.1, r(0.2, 0.39)), 0.61);
      return;
    }
    if (b === "lever") {
      cube(x + 0.19, y + 0.32, z, 0.62, 0.36, 0.18, "#9497a2", 1);
      let a = proj(x + 0.42, y + 0.5, z + 0.12),
        k = proj(x + 0.18, y + 0.5, z + 0.72);
      line(a, k, 5);
      line(a, k, 3, "#ac6230");
      dot(k, 3, ink);
      return;
    }
    const cols = {
      oak_leaves: "#659839",
      moss_block: "#96b03a",
      dried_kelp_block: "#386342",
      dirt: "#975b34",
      gravel: "#ac9e99",
      sand: "#f7dc97",
      cobbled_deepslate: "#514c58",
      cobblestone: "#99969e",
      stone: "#ada8a7",
      diorite: "#dbd8d1",
      granite: "#d4876b",
      andesite: "#a6a5a3",
      white_wool: "#fff9e9",
      light_gray_concrete: "#a6a39b",
      terracotta: "#dc7357",
    };
    const tex =
      b === "oak_leaves" || b === "moss_block"
        ? "bush"
        : ["stone", "white_wool", "terracotta", "light_gray_concrete"].includes(b)
          ? "stone"
          : "rock";
    cube(x, y, z, 1, 1, 1, cols[b], 1.58, tex);
  }
  // Paint back to front, one complete layer at a time. The bottom chest
  // sits in front of the wall but travels with the routing mechanism.
  const [width, height, depth] = model.size;
  for (let part = 0; part < names.length; part++) {
    ctx.clearRect(0, 0, cw + 1, ch + 1);
    for (let z = 0; z < height; z++)
      for (let v = 0; v < depth; v++)
        for (let x = 0; x < width; x++) {
          let group = z === 0 ? 1 : v < 5 ? 0 : v === 5 ? 1 : 2;
          if (group !== part) continue;
          const q = model.palette[model.indices[x + width * (v + depth * z)]],
            b = q.name,
            y = depth - 1 - v;
          if (b === "air") continue;

          if (b === "chest") {
            if (q.type === "single" || q.type === (q.facing === "west" ? "left" : "right")) chest(x, y, z, q);
          } else if (b === "smooth_stone_slab")
            cube(
              x,
              y,
              z + 0.5,
              1,
              1,
              0.5,
              dark ? ["#7689ac", "#4b6086", "#a4c2e8"] : ["#c8cbcf", "#a9b1c0", "#f4f1ea"],
              1.27,
              "slab",
            );
          else if (b === "smooth_stone")
            cube(
              x,
              y,
              z,
              1,
              1,
              1,
              dark ? ["#7686ae", "#566d9a", "#bdd5f5"] : ["#ccd0db", "#abb1c1", "#f9f8ef"],
              1.29,
              "slab",
            );
          else if (b === "hopper") hopper(x, y, z, q);
          else if (b === "dropper") dropper(x, y, z, q);
          else if (b === "redstone_wire") dust(x, y, z, q);
          else if (b === "repeater" || b === "comparator") signal(x, y, z, q);
          else if (b.includes("torch")) torch(x, y, z, q);
          else marker(x, y, z, b);
        }
    panels.push({ image: canvas.toBuffer("image/png"), boxes: boxes.splice(0) });
  }

  return panels;
}

export async function renderSorter(dir, model) {
  const day = plates(model, false);
  const night = plates(model, true);
  const geometry = {};
  for (const [index, name] of names.entries()) {
    // Crop once in daylight. Glow extends beyond a few night edges, so
    // trimming the two independently would shift them on theme change.
    const { info } = await sharp(day[index].image)
      .trim({ threshold: 1 })
      .png()
      .toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    const left = -info.trimOffsetLeft,
      top = -info.trimOffsetTop;
    const frameWidth = 1015 * ratio * scale;
    const relativeWidth = width / frameWidth;
    const destination = dir + "/" + name;
    const pixelWidth = Math.round(815 * relativeWidth);
    const settings = { quality: 86, effort: 5 };
    const output = await sharp(day[index].image)
      .trim({ threshold: 1 })
      .resize(pixelWidth)
      .webp(settings)
      .toFile(destination + ".webp");
    await sharp(night[index].image)
      .extract({ left, top, width, height })
      .resize(output.width, output.height, { fit: "fill" })
      .webp(settings)
      .toFile(destination + "-dark.webp");
    await renderShadow(day[index].boxes, destination + "-shadow.webp", origin, ax, ay);
    geometry[name] = {
      size: [output.width, output.height],
      width: +relativeWidth.toFixed(6),
      x: +((left + width / 2 - 690.5 * ratio * scale) / frameWidth).toFixed(6),
      y: +((top + height / 2 - 625.5 * ratio * scale) / frameWidth).toFixed(6),
    };
  }
  return geometry;
}
