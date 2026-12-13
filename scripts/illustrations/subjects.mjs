// Each theme has a row of stills and a vertical strip per animation.
// Both passes use the same camera, motion and seeded pen marks.
import { createDrawing } from "./pen.mjs";
import sharp from "sharp";
const { sin, cos, PI, hypot, min, max, abs } = Math;
const cw = 270,
  ch = 214;
function frame(name, progress, dark) {
  let ax, ay, az, origin;
  const blockView = [31, 23]; // Shared azimuth and elevation for the two cube icons.
  function camera(size, base = 175, angle = 34, elevation = 24, x = 135) {
    const a = (angle * PI) / 180,
      b = (elevation * PI) / 180;
    ax = [cos(a) * size, sin(a) * sin(b) * size];
    ay = [sin(a) * size, -cos(a) * sin(b) * size];
    az = [0, -cos(b) * size];
    origin = [x, base];
  }
  const proj = (x, y, z) => [
    origin[0] + ax[0] * x + ay[0] * y + az[0] * z,
    origin[1] + ax[1] * x + ay[1] * y + az[1] * z,
  ];
  const {
    canvas,
    ctx,
    ink,
    shadow,
    setSeed,
    stroke,
    line,
    trace,
    path,
    wash,
    dot,
    hatch,
    face,
    cube,
    plate,
    mix,
    mul,
    sub,
    add,
    jitter,
    r,
    rand,
  } = createDrawing({ cw, ch, scale: 2, sketch: 1.1, proj, dark });
  const motionInk = dark ? "#bddaff" : ink;
  const hopper = ["#53698c", "#2b3959", "#88aed7"];
  const q = (x, y, z) => proj(x, y, z);
  const corners = (x, y, z, w, d) => [q(x, y + d, z), q(x + w, y + d, z), q(x + w, y, z), q(x, y, z)];
  function seedBlock(index) {
    setSeed(97123 * index + 2);
  }
  function spark(a, s = 5, col = "#ffbf2e") {
    let pts = Array.from({ length: 8 }, (_, i) => [
      a[0] + cos((i * PI) / 4) * (i % 2 ? s * 0.36 : s),
      a[1] + sin((i * PI) / 4) * (i % 2 ? s * 0.33 : s * 1.38),
    ]);
    wash(pts, col, 0.96);
    trace(pts, 1, ink);
    line(add(a, [-s * 0.2, 0]), add(a, [s * 0.25, 0]), 1.6, "#fff7cb");
  }
  function shade(x, y, len, deep, amount = 1) {
    const pts = corners(x - len / 2, y - deep / 2, 0.002, len, deep);
    const ground = dark ? "#03040b" : shadow;
    ctx.save();
    for (let i = 0; i < 4; i++) {
      wash(
        pts.map((v) => jitter(v, 5)),
        ground,
        0.09 * amount,
      );
    }
    let x0 = min(...pts.map((a) => a[0])),
      x1 = max(...pts.map((a) => a[0]));
    let y0 = min(...pts.map((a) => a[1])),
      y1 = max(...pts.map((a) => a[1]));
    path(pts);
    ctx.clip();
    for (let i = x0 - 30; i < x1; i += r(3, 6))
      stroke([i, y1], [i + r(16, 26), y0], ground, r(0.5, 1.4), 1.2, 2, 0.36 * amount);
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      let a = pts[i],
        b = pts[(i + 1) % 4];
      for (let j = 0; j < 4; j++) {
        let k = rand();
        stroke(
          jitter(mix(a, b, k), 4),
          jitter(mix(a, b, min(1, k + r(0.2, 0.6))), 4),
          dark ? "#657ba1" : ink,
          r(0.5, 1.5),
          1,
          r(1, 11),
          (dark ? 0.17 : 0.36) * amount,
        );
      }
    }
  }
  function glow(at, size, color, opacity) {
    const light = ctx.createRadialGradient(...at, 0, ...at, size);
    light.addColorStop(0, color);
    light.addColorStop(0.65, color + "47");
    light.addColorStop(1, color + "00");
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = light;
    ctx.fillRect(at[0] - size, at[1] - size, 2 * size, 2 * size);
    ctx.restore();
  }
  function darkRim(pt, w = 0.065) {
    let [a, b, c, d] = pt;
    wash([a, b, c, d], ink);
    const inner = [
      [w, w],
      [1 - w, w],
      [1 - w, 1 - w],
      [w, 1 - w],
    ].map(([x, y]) => mix(mix(a, b, x), mix(d, c, x), y));
    return inner;
  }
  function swingBox(projector, w, d, h, clrs, tex = "lid", lw = 2) {
    let [A, B, C, D] = [
      [0, 0],
      [w, 0],
      [w, d],
      [0, d],
    ].map(([x, y]) => projector(x, y, h));
    let [a, b, c] = [
      [0, 0],
      [w, 0],
      [w, d],
      [0, d],
    ].map(([x, y]) => projector(x, y, 0));
    let e = face([B, C, c, b], clrs[1], lw, tex, "e");
    let f = face([A, B, b, a], clrs[0], lw, tex, "s");
    let t = face([D, C, B, A], clrs[2], lw, tex, "t");
    return { s: f, e, t };
  }
  function gem(at, s, col, br = 0) {
    const [hi, lo, mid] = col;
    if (dark) glow(at, s * 1.86, mid, 0.44);
    const p = ([a, b]) => add(at, mul([a * cos(br) - b * sin(br), a * sin(br) + b * cos(br)], s));
    const vs = [
      [-0.55, -0.82],
      [0.44, -0.9],
      [0.91, -0.44],
      [0.83, 0.33],
      [0, 1],
      [-0.83, 0.39],
      [-0.94, -0.47],
    ];
    const outer = vs.map(p),
      inner = vs.map((o) => p(mul(o, 0.59)));
    wash(outer, mid);
    for (let i = 0; i < 7; i++) {
      let j = (i + 1) % 7;
      const q = [outer[i], outer[j], inner[j], inner[i]];
      wash(q, [hi, hi, mid, lo, mid, lo, hi][i]);
      line(outer[i], inner[i], 0.88, ink, 0.85);
    }
    trace(outer, 1.96);
    trace(inner, 1.1);
    stroke(p([-0.32, -0.22]), p([0, -0.39]), hi, 2.92);
    line(p([-0.34, -0.04]), p([0.25, -0.38]), 1, hi, 0.73);
  }
  const emerald = dark ? ["#c5ffeb", "#09876a", "#39f1ae"] : ["#a2ffbc", "#168151", "#36d477"];
  const diamond = dark ? ["#e2ffff", "#10619b", "#4cdfff"] : ["#d0fff9", "#008b95", "#43e1e6"];
  const redstone = dark ? ["#ffb5a1", "#a20c21", "#ff302b"] : ["#ff9687", "#880d1d", "#ed201b"];
  function chestCase(p) {
    camera(86, 166, 32, 21);
    const w = 1.88,
      d = 0.9,
      h = 0.555;
    const x = -w / 2,
      y = -d / 2;
    shade(0.02, 0.02, 2, 0.99);
    const wood = dark ? ["#c47730", "#854526", "#eca63a"] : ["#e18c2d", "#a85622", "#ffc155"];
    const woodTop = dark ? ["#f0a33e", "#b65d22", "#ffbf5c"] : ["#ffae3d", "#c96b25", "#ffcf6e"];
    const lower = cube(x, y, 0, w, d, h, wood, 2.2, "wood");
    const lip = corners(x, y, h, w, d);
    const inner = darkRim(lip, 0.065);
    face(inner, "#e28632", 1, "lid", "t");
    const inside = dark ? "#2a1721" : "#421e18";
    face(corners(x + 0.088, y + 0.08, h + 0.003, w - 0.176, d - 0.16), inside, 1.4, "wood", "t");
    line(lower.s(0.034, 0.91), lower.s(0.96, 0.9), 2, "#773119");
    line(lower.e(0.05, 0.91), lower.e(1, 0.92), 1.9, "#66321a");
    line(lower.s(0.04, 0.93), lower.s(0.93, 0.92), 1, "#ffcf60");
    for (let a of [0.02, 0.975]) {
      line(lower.s(a, 0.04), lower.s(a, 0.99), 1.55, ink);
    }
    const angle = p * 1.23;
    const projHinge = (u, v, z) =>
      q(
        x + u,
        y + d + (v - d) * cos(angle) + z * sin(angle),
        h + 0.025 + (d - v) * sin(angle) + z * cos(angle),
      );
    const capHeight = 0.33;
    seedBlock(9);
    if (angle > 0.39) {
      const pp = projHinge;
      const edge = [
        [w, 0],
        [0, 0],
        [0, d],
        [w, d],
      ].map(([a, b]) => pp(a, b, 0));
      const lid = face(edge, "#df8329", 2, "wood");
      plate(lid, 0.05, 0.11, 0.9, 0.82, "#7c3823", 1.9, "wood");
      line(lid(0.06, 0.92), lid(0.94, 0.92), 2, "#f8a63e");
    }
    let top = swingBox(projHinge, w, d, capHeight, woodTop, "lid", 2.3);
    if (angle > 0.39) {
      const pp = projHinge;
      let plate0 = [
        [0, 0],
        [w, 0],
        [w, d],
        [0, d],
      ].map(([a, b]) => pp(a, b, 0));
      const f = face(plate0, "#de8028", 1.8, "lid");
      plate(f, 0.056, 0.09, 0.89, 0.81, dark ? "#6e3329" : "#903c21", 1.6, "wood");
    }
    line(top.s(0.034, 0.14), top.s(0.96, 0.14), 1.95, "#ffd76a");
    line(top.s(0.018, 0.98), top.s(0.986, 0.98), 2.82, ink);
    line(top.e(0.017, 0.98), top.e(0.99, 0.98), 2.42, ink);
    swingBox(
      (a, b, z) => projHinge(w / 2 - 0.09 + a, b - 0.07, z - 0.204),
      0.173,
      0.088,
      0.39,
      dark ? ["#bcdcf9", "#4a5972", "#ebf5ff"] : ["#c7d0d7", "#6a7888", "#ffffff"],
      "metal",
      1.92,
    );
    if (p > 0.15) {
      ctx.save();
      path([
        q(x - 0.4, y - 0.3, 2),
        q(x + w + 0.3, y - 0.3, 2),
        q(x + w + 0.5, y, h + 0.02),
        q(x - 0.5, y, h + 0.02),
      ]);
      ctx.clip();
      gem(q(-0.34, 0, 0.42 + p * 0.62), 14, emerald, -0.28);
      gem(q(0.17, -0.09, 0.38 + p * 0.89), 19, diamond, 0.19);
      gem(q(0.53, -0.02, 0.39 + p * 0.4), 13, redstone, -0.28);
      ctx.restore();
      spark(q(0.81, 0, 0.87 + 0.57 * p), p * 7);
      spark(q(-0.49, 0, 0.95 + 0.52 * p), p * 5.7);
    }
  }
  function sorter(p) {
    camera(79, 168, 33, 23, 107);
    let P = (x, y, z) => q(x - 0.04, y, z);
    shade(0.38, 0.018, 1.96, 1.07, 0.66);
    const metal = dark ? hopper : ["#606779", "#36394b", "#aab1bc"];
    cube(-0.19, -0.15, 0, 0.3, 0.29, 0.44, metal, 2.05, "metal");
    let throat = cube(-0.41, -0.325, 0.34, 0.74, 0.65, 0.45, metal, 2.05, "metal");
    line(throat.s(0.16, 0.42), throat.s(0.15, 0.97), 1.35, "#969eb6");
    let h = cube(-0.61, -0.54, 0.668, 1.14, 1.08, 0.41, metal, 2.31, "metal");
    plate(h.t, 0.121, 0.115, 0.74, 0.77, dark ? "#151b30" : "#252633", 2.28);
    line(h.t(0.14, 0.83), h.t(0.84, 0.83), 1.02, dark ? "#56739d" : "#686472");
    line(h.s(0.025, 0.123), h.s(0.95, 0.12), 2.23, dark ? "#c6eeff" : "#bec2d0");
    line(h.s(0.08, 0.87), h.s(0.985, 0.92), 1.7, "#2e3545");
    line(h.e(0.05, 0.15), h.e(0.984, 0.13), 1.7, "#aab2bb");
    line(h.s(0.011, 0.99), h.s(1, 0.98), 2.8, ink);
    let fall = 1.7 - 1.18 * p * p;
    seedBlock(3);
    ctx.save();
    // Only the two near edges of the opening can obscure the falling gem.
    const left = h.t(0.12, 0.86);
    const right = h.t(0.86, 0.1);
    path([left, h.t(0.86, 0.86), right, [cw, 0], [0, 0]]);
    ctx.clip();
    gem(P(-0.09, 0.07, fall), 19.7, emerald, 0.27 - p * 0.52);
    ctx.restore();
    if (p < 0.75) {
      line(P(-0.54, 0.14, fall + 0.133), P(-0.4, 0.14, fall + 0.046), 1.9, motionInk);
      line(P(0.27, 0.03, fall + 0.056), P(0.42, 0.03, fall + 0.14), 1.98, motionInk);
    }
    const slab = dark ? ["#8292af", "#53617f", "#b1c8e8"] : ["#cfc4b3", "#aa8b70", "#fff6db"];
    const comp = cube(0.53, -0.42, 0, 0.9, 0.84, 0.126, slab, 1.82);
    const on = p > 0.56;
    line(comp.t(0.22, 0.2), comp.t(0.73, 0.5), 3.3, on ? "#ff2711" : "#971918");
    line(comp.t(0.22, 0.8), comp.t(0.73, 0.5), 3, on ? "#ff2711" : "#94141b");
    for (let [a, b] of [
      [0.23, 0.2],
      [0.23, 0.8],
      [0.76, 0.51],
    ]) {
      let x = 0.53 + 0.9 * a,
        y = -0.42 + 0.84 * (1 - b);
      const lit = a < 0.7 && on;
      cube(x - 0.055, y - 0.05, 0.125, 0.103, 0.105, 0.136, "#7e3c27", 0.78);
      if (lit) {
        if (dark) glow(q(x, y, 0.32), 21, "#ff3619", 0.94);
        else dot(q(x, y, 0.32), 14, "#ffa92c", 0.2);
      }
      cube(
        x - 0.073,
        y - 0.073,
        0.23,
        0.146,
        0.146,
        0.14,
        lit ? ["#ff3c1d", "#ec210a", "#ffdf40"] : ["#b52b20", "#771d21", "#e15439"],
        1.46,
        "plain",
      );
      if (lit) dot(q(x, y, 0.38), 3, "#fff599");
    }
  }
  function shulker(p) {
    camera(103, 166, ...blockView);
    const x = -0.5,
      y = -0.5;
    shade(-0.02, -0.05, 1.12, 1.04, 0.95);
    const shell = dark ? ["#8366c2", "#4f3880", "#8368c4"] : ["#9566bb", "#663f8e", "#84469f"];
    let base = cube(x, y, 0, 1, 1, 0.46, shell, 2.2, "stone");
    let base2 = cube(
      x + 0.033,
      y + 0.033,
      0.024,
      0.934,
      0.934,
      0.54,
      dark ? ["#41316e", "#2b2051", "#312558"] : ["#573076", "#351e5e", "#35204d"],
      1.9,
      "stone",
    );
    plate(base2.t, 0.061, 0.064, 0.872, 0.87, "#211539", 1.43, "plain");
    function marks(at) {
      line(at(0.033, 0.91), at(0.965, 0.9), 1.7, shadeColor);
      line(at(0.95, 0.13), at(0.952, 0.86), 1.8, shadeColor);
      line(at(0.072, 0.21), at(0.073, 0.77), 2.2, dark ? "#c3deff" : "#f0cfff", 0.71);
      stroke(at(0.07, 0.15), at(0.88, 0.14), dark ? "#efe0ff" : "#f3d4fb", 2.5, 0.6, 1, 0.7);

      for (let a of [0.13, 0.33, 0.6, 0.81]) {
        line(at(a, 0.19), at(a + 0.009, 0.32), 1.2, shadeColor, 0.49);
      }
    }
    const shadeColor = dark ? "#31204d" : "#482559";
    const panels = dark ? ["#9165d6", "#533783"] : ["#a171cc", "#704096"];
    const inset = dark ? ["#63499b", "#392960"] : ["#614381", "#4a2a61"];
    const inside = dark ? ["#8259c0", "#45306b"] : ["#905fc2", "#533173"];
    seedBlock(12);
    for (const [i, at] of [base.s, base.e].entries()) {
      plate(at, 0.02, 0.06, 0.96, 0.86, panels[i], 1.8, "stone");
      marks(at);
      plate(at, 0.202, 0.047, 0.612, 0.58, inset[i], 1.89);
      plate(at, 0.22, 0.063, 0.57, 0.42, inside[i], 0.82);
    }
    // Box lid rotates around its centre.
    const angle = p * PI * 0.5,
      s = sin(angle),
      co = cos(angle);
    let P = (a, b, z) =>
      q(co * (a - 0.513) - s * (b - 0.513), s * (a - 0.513) + co * (b - 0.513), z + 0.417 + 0.398 * p);
    const k = 1.026,
      h = 0.563;
    function top(a, b) {
      return P(a * k, b * k, h);
    }
    const verts = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    const sides = verts
      .map(([a, b], i) => [a, b, ...verts[(i + 1) % 4]])
      .map(([a, b, c, d]) => [top(a, b), top(c, d), P(c * k, d * k, 0), P(a * k, b * k, 0)]);
    const lidSides = dark ? ["#a16fec", "#624399"] : ["#a768d7", "#75409d"];
    const lip = dark ? ["#9466dd", "#5f408e"] : ["#9d60ca", "#754094"];
    const groove = dark ? ["#6447a0", "#432a6b"] : ["#724490", "#583079"];
    for (let [j, points] of sides.entries()) {
      let [a, b] = points;
      if (a[0] > b[0]) continue;
      seedBlock(j + 6);
      const side = b[1] < a[1] ? 1 : 0;
      const at = face(points, lidSides[side], 2.45, "stone", side ? "e" : "s");
      line(at(0.026, 0.94), at(0.95, 0.94), 2.2, dark ? "#3f2769" : "#542370");
      line(at(0.03, 0.058), at(0.96, 0.051), 2.8, dark ? "#e3d6ff" : "#f1b9ff", 0.68);
      marks(at);
      plate(at, 0.13, 0.68, 0.74, 0.29, shadeColor, 1.42);
      plate(at, 0.19, 0.49, 0.62, 0.38, lip[side], 1.82, "stone");
      plate(at, 0.268, 0.66, 0.46, 0.12, groove[side], 1.1);
      hatch(at(0.21, 0.48), at(0.72, 0.48), [5, -6], ink, 1, 0.3);
    }
    seedBlock(36);
    const lid = face(
      [top(0, 1), top(1, 1), top(1, 0), top(0, 0)],
      dark ? "#c9aaff" : "#cb89ed",
      2.4,
      "stone",
      "t",
    );
    line(lid(0.064, 0.899), lid(0.873, 0.916), 3, "#ffecfc", 0.72);
    plate(lid, 0.138, 0.13, 0.734, 0.747, dark ? "#9260d3" : "#a85cd4", 1.84);
    plate(lid, 0.187, 0.19, 0.63, 0.62, dark ? "#d5b5ff" : "#d68df2", 1.65);
    plate(lid, 0.254, 0.26, 0.481, 0.478, dark ? "#7e53b9" : "#9556bc", 1.32, "stone");
    plate(lid, 0.35, 0.36, 0.3, 0.285, dark ? "#ba98ff" : "#c986ee", 1.36);
    line(lid(0.34, 0.65), lid(0.63, 0.649), 1.3, "#fddfff");
    hatch(lid(0.04, 0.25), lid(0.045, 0.75), [8, -2], ink, 1, 0.44);
  }
  function transport(p) {
    camera(78, 151, 29, 23, 135);
    const ro = 1.45;
    shade(0, 0, 2.99, 0.84, 0.65);
    const timber = dark ? ["#75422b", "#522c28", "#b27643"] : ["#a86430", "#763f20", "#de9a53"];
    const gold = dark ? ["#bb7328", "#935224", "#ffc659"] : ["#d89839", "#c98b26", "#ffe779"];
    for (let i = -4; i <= 4; i++) {
      let x = i * 0.31;
      cube(x - 0.078, -0.52, 0, 0.158, 1.04, 0.073, timber, 1.25, "wood");
    }
    for (let y of [-0.31, 0.31]) {
      cube(-ro, y - 0.055, 0.081, 2 * ro, 0.11, 0.068, ["#966128", "#c78523", "#ffd56d"], 1.37, "metal");
      let rail = cube(-ro, y - 0.065, 0.115, 2 * ro, 0.13, 0.041, gold, 1.2, "metal");
      line(rail.t(0.02, 0.32), rail.t(0.98, 0.29), 1.2, "#fffec8");
      for (let x of [-0.81, 0.0, 0.81])
        cube(x - 0.047, y - 0.075, 0.073, 0.094, 0.15, 0.084, "#d7e1e4", 1.12, "metal");
    }
    let hot = p > 0.02;
    const red = hot ? "#ff3e1a" : "#b52816";
    cube(
      -ro,
      -0.061,
      0.077,
      2 * ro,
      0.122,
      0.073,
      [red, "#812018", hot ? "#ff6542" : "#dd3219"],
      1.45,
      "plain",
    );
    for (let x of [-1.22, 0, 1.22]) {
      let piece = cube(
        x - 0.079,
        -0.21,
        0.078,
        0.158,
        0.42,
        0.06,
        [red, "#742b1a", hot ? "#ff5124" : "#d22d1e"],
        1.2,
      );
      if (dark && hot) glow(piece.t(0.5, 0.5), 21, "#ff3314", 0.81);
      line(piece.t(0.48, 0.13), piece.t(0.5, 0.94), 2, hot ? "#ffdb6b" : "#ffa894");
    }
    seedBlock(21);
    let x = -0.34 + p * 0.68;
    cube(x - 0.62, -0.39, 0.18, 1.24, 0.78, 0.095, "#414557", 1.43, "metal");
    for (let k of [-0.45, 0.45]) {
      cube(x + k - 0.098, -0.444, 0.146, 0.196, 0.89, 0.16, "#504c52", 1.5, "metal");
    }
    const iron = dark ? ["#879fc2", "#516589", "#c9e6ff"] : ["#aab8c7", "#768096", "#f2f7f9"];
    const braces = dark ? ["#637ea3", "#344668"] : ["#8796ad", "#657184"];
    let cart = cube(x - 0.73, -0.5, 0.288, 1.46, 1, 0.64, iron, 2.23, "metal");
    for (let at of [cart.s, cart.e]) {
      line(at(0.012, 0.123), at(0.988, 0.118), 2.03, ink);
      line(at(0.006, 0.158), at(0.96, 0.16), 1.65, dark ? "#d8f4ff" : "#fff4ef");
      line(at(0.03, 0.875), at(0.91, 0.876), 1.3, "#414959", 0.87);
      for (let u of [0.082, 0.889]) {
        plate(at, u, 0.18, 0.08, 0.67, braces[at === cart.s ? 0 : 1], 0.92, "metal");
        for (let j of [0.25, 0.765]) {
          dot(at(u + 0.045, j), 1.53, ink);
          dot(add(at(u + 0.041, j), [-0.67, -0.47]), 0.67, "#fff");
        }
      }
      hatch(at(0.071, 0.8), at(0.85, 0.83), [7, -6], ink, 0.75, 0.36);
      stroke(at(0.28, 0.32), at(0.57, 0.28), "#e3f2ed", 3.2, 0.4, 2, 0.55);
    }
    plate(cart.t, 0.085, 0.11, 0.82, 0.81, "#414658", 1.62);
    const h = cube(
      x - 0.53,
      -0.37,
      0.912,
      1.06,
      0.74,
      0.32,
      dark ? hopper : ["#66697e", "#363b51", "#959ebb"],
      1.97,
      "metal",
    );
    plate(h.t, 0.105, 0.14, 0.789, 0.72, dark ? "#151b30" : "#232534", 1.92);
    line(h.s(0.04, 0.136), h.s(0.92, 0.123), 1.63, "#c8d9e9");
    for (let i = 0; i < 3; i++) {
      let start = x - 0.78 - r(0.12, 0.27);
      if (p > 0.05)
        line(
          q(start, -0.46, 0.48 + i * 0.21),
          q(start - 0.37 * p, -0.45, 0.48 + i * 0.21),
          1.23,
          motionInk,
          0.7,
        );
    }
  }
  // A wall-mounted lever directly powers the solid support block.
  // The torch it supports lights when the lever is off.
  function inverter(progress) {
    camera(94, 170, ...blockView, 139);
    shade(0, 0, 1.16, 1.1, 0.82);
    const stone = dark ? ["#889fc3", "#53678c", "#bfd7f6"] : ["#c6cbd2", "#949fae", "#f5f7fb"];
    const block = cube(-0.5, -0.5, 0, 1, 1, 1, stone, 2.4, "stone");
    for (const side of [block.s, block.e]) {
      line(side(0.03, 0.04), side(0.98, 0.04), 1.4, "#ffffff", 0.89);
      line(side(0.95, 0.09), side(0.96, 0.92), 1.25, "#444c61", 0.8);
      line(side(0.05, 0.97), side(0.94, 0.96), 1.53, ink, 0.62);
      hatch(side(0.11, 0.96), side(0.98, 0.96), [5, -8], ink, 0.85, 0.37);
    }

    const lit = progress < 0.67;
    const tip = q(0, 0, 1.51);
    if (lit) {
      const halo = ctx.createRadialGradient(...tip, 3, ...tip, 37);
      halo.addColorStop(0, dark ? "#ffde6fff" : "#ffc347c7");
      halo.addColorStop(0.42, dark ? "#ff53249e" : "#ff72294d");
      halo.addColorStop(1, "#ff5c1000");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, cw, ch);
      if (dark) {
        ctx.save();
        path([block.t(0, 0), block.t(1, 0), block.t(1, 1), block.t(0, 1)]);
        ctx.clip();
        glow(block.t(0.5, 0.5), 49, "#ff9954", 0.87);
        ctx.restore();
      }
      wash(
        [block.t(0.15, 0.55), block.t(0.44, 0.32), block.t(0.71, 0.46), block.t(0.53, 0.76)],
        "#ff8038",
        0.27,
      );
    }
    cube(-0.072, -0.072, 1, 0.144, 0.144, 0.427, ["#bb6a2e", "#8d4526", "#d18032"], 1.88, "wood");
    const unlit = dark ? ["#9c333b", "#601e26", "#b83b30"] : ["#8b3327", "#561322", "#b2312d"];
    const torch = cube(
      -0.14,
      -0.14,
      1.398,
      0.28,
      0.28,
      0.27,
      lit ? ["#ff3018", "#ca1910", "#ff6f25"] : unlit,
      2.04,
    );
    for (const side of [torch.s, torch.e, torch.t]) {
      plate(side, 0.235, 0.217, 0.53, 0.56, lit ? "#ffbd23" : "#6e1818", 0.78);
      if (lit) plate(side, 0.337, 0.317, 0.31, 0.347, "#fff9a3", 0);
    }
    if (lit) {
      for (let [dx, dy] of [
        [-32, -7],
        [-22, -23],
        [23, -21],
        [33, -5],
      ]) {
        let start = add(tip, [dx, dy]);
        line(start, add(start, [dx * 0.36, dy * 0.38]), 2.26, dark ? "#ff9451" : "#eb4924");
      }
      for (let [dx, dy] of [
        [-27, 7],
        [18, -27],
        [26, 9],
      ])
        dot(add(tip, [dx, dy]), 2.42, dark ? "#ff713c" : "#fc4823");
    }

    seedBlock(47);
    let mount = cube(
      -0.198,
      -0.689,
      0.212,
      0.396,
      0.189,
      0.575,
      dark ? ["#596480", "#384666", "#97b1d0"] : ["#818189", "#68646d", "#b9babe"],
      2.11,
      "rock",
    );
    for (let [u, v] of [
      [0.22, 0.17],
      [0.78, 0.17],
      [0.22, 0.84],
      [0.78, 0.84],
    ])
      dot(mount.s(u, v), 1.78, ink);
    const theta = 0.87 - progress * 1.72;
    const handle = (t, u, h) =>
      q(u, -0.68 - t * cos(theta) + h * sin(theta), 0.501 + t * sin(theta) + h * cos(theta));
    const stem = (t, u, h) => handle(t, u * 0.0625, h * 0.0625);
    const side = theta > 0.46 ? -1 : 1;
    const shaft = (a, b, s, e, t) => {
      face([stem(a, 1, 1), stem(b, 1, 1), stem(b, 1, -1), stem(a, 1, -1)], e, 1.95, "wood");
      face([stem(a, -1, side), stem(a, 1, side), stem(b, 1, side), stem(b, -1, side)], s, 1.89, "wood");
      face([stem(b, -1, 1), stem(b, 1, 1), stem(b, 1, -1), stem(b, -1, -1)], t, 1.68);
    };
    dot(handle(0, 0, 0), 9.4, ink);
    shaft(0.01, 0.472, "#d99643", "#a95a2a", "#ffc376");
    shaft(0.466, 0.598, "#766b62", "#433a3a", "#6f6762");
    line(stem(0.024, -0.6, side), stem(0.41, -0.6, side), 1.37, "#ffe3a8", 0.93);
    if (!lit) {
      if (dark) glow(mount.s(0.5, 0.45), 12, "#ff3619", 0.88);
      dot(mount.s(0.5, 0.45), 2.74, dark ? "#ff7748" : "#f6230a");
    }
  }
  function book(p) {
    camera(96, 154, 22, 24, 126);
    shade(0, 0, 2.02, 1.26, 0.82);
    const point = (x, y, z = 0) => q(x, y, z + 0.22 + 0.17 * abs(x) + 0.104 * sin(PI * abs(x)));
    const cover = (x, y, z = 0) => q(x, y, z + 0.04 + abs(x) * 0.143);
    const paper = dark ? "#c2d6eb" : "#fff3d0";
    const edges = dark ? ["#7386ab", "#a4bcd7"] : ["#e5bd86", "#ffdea6"];
    for (let [xl, xr] of [
      [-0.997, 0],
      [0, 0.997],
    ]) {
      face(
        [cover(xl, 0.65, 0), cover(xr, 0.65, 0), cover(xr, -0.65, 0), cover(xl, -0.65, 0)],
        dark ? "#77322a" : "#934424",
        2.48,
        "wood",
      );
      line(cover(xl, -0.65), cover(xr, -0.65), 3.86, ink);
      line(cover(xl, -0.65, 0.035), cover(xr, -0.65, 0.035), 2.36, "#d47f46");
      if (xr > 0) line(cover(0.99, -0.65), cover(0.99, 0.65), 3.65, ink);
      const w = xr > 0 ? 1 : -1;
      for (let i = 0; i < 5; i++) {
        const fn = (a, b) => point(a * 0.938 * w, b, 0.034 * i - 0.144);
        let pts = [];
        for (let j = 0; j <= 7; j++) pts.push(fn(j / 7, -0.586));
        pts.push(fn(1, 0.58));
        for (let j = 6; j >= 0; j--) pts.push(fn(j / 7, 0.58));
        wash(pts, i === 4 ? paper : edges[i % 2]);
        trace(pts, i === 4 ? 1.58 : 0.9, ink, 0.89);
      }
    }
    function diary(map, kind) {
      const pt = (x, y) => map(x * 0.92, -0.582 + y * 1.164);
      if (!kind) {
        line(pt(0.72, 0.78), pt(0.24, 0.78), 3.96, dark ? "#703253" : "#923d26");
        for (let n = 0; n < 5; n++) {
          let offset = 0.62 - 0.105 * n;
          let start = r(0.58, 0.83);
          line(pt(start, offset), pt(0.49, offset + 0.017), 1.17, ink, 0.86);
          line(pt(0.451, offset), pt(0.151, offset), 1.14, ink, 0.89);
        }
      } else {
        let v = [
          [0.49, 0.27],
          [0.23, 0.43],
          [0.23, 0.677],
          [0.48, 0.808],
          [0.77, 0.667],
          [0.74, 0.43],
        ].map((q) => pt(...q));
        wash(v, dark ? "#6898c6" : "#b1d6df", 0.85);
        trace(v, 1.47);
        const o = pt(0.487, 0.528);
        line(v[2], o, 1.33);
        line(v[4], o, 1.33);
        line(v[0], o, 1.38);
        line(pt(0.18, 0.152), pt(0.539, 0.151), 1.26);
        line(pt(0.593, 0.151), pt(0.847, 0.15), 1.39);
      }
    }
    diary((x, y) => point(-x, y), 0);
    diary((x, y) => point(x, y), 1);
    // Page turn follows the spine and curls as it goes over.
    let a = p * PI;
    let sheet = (u, v) => {
      let sn = sin(PI * u),
        d = -0.58 + v * 1.16,
        angle = a + sin(a) * (0.14 + v * 0.21 - 0.21 * sn);
      return q(
        0.929 * u * cos(angle),
        d + 0.13 * sin(a) * u * u,
        0.237 + 0.15 * u + 0.098 * sn + 0.83 * u * sin(angle),
      );
    };
    let pts = [];
    for (let j = 0; j <= 10; j++) pts.push(sheet(j / 10, 0));
    pts.push(sheet(1, 0.5));
    for (let j = 10; j >= 0; j--) pts.push(sheet(j / 10, 1));
    wash(pts, dark ? "#d1e3f4" : "#fff2cf");
    trace(pts, 1.21);
    diary((x, y) => sheet(x * 1.055, (y + 0.58) / 1.16), p < 0.5 ? 1 : 0);
    const strap = [
      [0.06, -0.16],
      [0.158, -0.18],
      [0.12, -0.64],
      [0.12, -0.83],
      [0.032, -0.744],
      [-0.044, -0.82],
      [0.005, -0.64],
    ].map((t) => point(...t));
    wash(strap, dark ? "#ef5254" : "#ce4d3e");
    trace(strap, 1.54);
    seedBlock(13);
    // Feather pen
    const start = q(0.67, 0.07, 0.433),
      end = q(0.953, 0.658, 1.4);
    const v = sub(end, start),
      n = mul([v[1], -v[0]], 1 / hypot(...v));
    const nib = (t, w) => add(mix(start, end, t), mul(n, w));
    const shape = [
      [0.056, 0],
      [0.26, 9],
      [0.44, 13],
      [0.67, 6],
      [0.57, 14],
      [0.7, 15],
      [0.94, 6],
      [1, 0],
      [0.95, -3],
      [0.76, -12],
      [0.48, -17],
      [0.57, -9],
      [0.38, -15],
      [0.24, -9],
      [0.37, -6],
      [0.16, -7],
    ].map((t) => nib(...t));
    wash(shape, dark ? "#8cc6eb" : "#c4e0df");
    trace(shape, 1.67);
    let vmix = [start, nib(0.36, 1), nib(0.63, 3.5), end];
    for (let i = 0; i < 11; i++) {
      const a = i / 17;
      line(nib(0.22 + a, 0), nib(0.32 + a, 6 + 6 * sin(a * 5)), 1.15, "#f9fcff");
      line(nib(0.22 + a, 0), nib(0.3 + a, -6 - 6 * sin(a * 5)), 1.15, "#294859", 0.69);
    }
    for (let i = 0; i < 3; i++) line(vmix[i], vmix[i + 1], 1.8, ink);
  }
  seedBlock(1);
  const illustrations = {
    storage: chestCase,
    sorting: sorter,
    boxes: shulker,
    transport,
    logic: inverter,
    reference: book,
  };
  illustrations[name](progress);
  return canvas.toBuffer("image/png");
}
export async function renderSubjects(dir) {
  await renderSheet(dir, false);
  await renderSheet(dir, true);
}

async function renderSheet(dir, dark) {
  const suffix = dark ? "-dark.webp" : ".webp";
  const frames = 8,
    width = 304,
    height = 240;
  const names = ["storage", "sorting", "boxes", "transport", "logic", "reference"];

  const originals = [];
  for (const [i, name] of names.entries()) {
    let images = [];
    for (let j = 0; j < frames; j++) {
      const input = await sharp(frame(name, j / (frames - 1), dark))
        .resize(width, height, { fit: "fill" })
        .png()
        .toBuffer();
      if (j === 0) originals.push({ input, left: width * i, top: 0 });
      images.push({ input, left: 0, top: j * height });
    }
    await sharp({ create: { width, height: height * frames, channels: 4, background: "#00000000" } })
      .composite(images)
      .webp({ quality: 79, effort: 5 })
      .toFile(dir + "/" + name + suffix);
  }
  await sharp({ create: { width: width * originals.length, height, channels: 4, background: "#00000000" } })
    .composite(originals)
    .webp({ quality: 84, effort: 5 })
    .toFile(dir + "/subjects" + suffix);
}
