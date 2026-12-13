// Shared pen strokes, marker washes and hatching for the home illustrations.
// Work in logical pixels and supersample before the final WebP resize.
import { createCanvas } from "@napi-rs/canvas";
const { round: R, ceil: C, floor: F, max, min, hypot, PI } = Math;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((p) => p * k);
const mix = (a, b, k) => add(a, mul(sub(b, a), k));
const c = (color, b) =>
  color.startsWith("#")
    ? "#" +
      [1, 3, 5]
        .map((i) =>
          max(0, min(255, R(parseInt(color.slice(i, i + 2), 16) * b)))
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    : color;
export function createDrawing({ cw, ch, scale, sketch, proj, dark = false, recordBox }) {
  const canvas = createCanvas(C(cw * scale), C(ch * scale));
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const ink = dark ? "#111521" : "#272228";
  const shadow = dark ? "#171936" : "#263354";
  const paper = dark ? "#c6e5ff" : "#fffdf2";
  // Repeatable marks across animation frames and both color schemes.
  let seed = 226042;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const r = (l, u) => rand() * (u - l) + l;
  const pick = (a) => a[F(rand() * a.length)];
  const jitter = (a, s) => add(a, [r(-s, s), r(-s, s)]);
  function stroke(a, b, color = ink, lw = 1, amount = 0.38, over = 0, alpha = 1) {
    let d = sub(b, a),
      length = hypot(...d);
    if (length < 0.04) return;
    const dir = mul(d, 1 / length),
      ort = [dir[1], -dir[0]];
    const war = amount * sketch * min(length / 14, 1);
    a = add(jitter(a, war), mul(dir, -over * r(0.1, 1.6)));
    b = add(jitter(b, war), mul(dir, over * r(0.1, 1.6)));
    let tmp = ctx.globalAlpha;
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw * r(0.84, 1.16);
    ctx.beginPath();
    let mid = add(mix(a, b, r(0.3, 0.7)), mul(ort, r(-war * 2, war * 2)));
    ctx.moveTo(...a);
    ctx.quadraticCurveTo(...mid, ...b);
    ctx.stroke();
    ctx.globalAlpha = tmp;
  }
  function line(a, b, lw = 1, color = ink, k = 1) {
    let lead = rand() > 0.62 ? r(0.5, 2.1) : 0.15;
    stroke(a, b, color, lw, 0.46, lead, k);
    if (lw > 0.75 && rand() > 0.32)
      stroke(jitter(a, 0.87), jitter(b, 0.74), ink, lw * 0.62, 0.56, lead + 1.28, 0.43 * k);
  }
  function trace(p, lw = 1, color = ink, k = 1) {
    p.forEach((a, i) => line(a, p[(i + 1) % p.length], lw, color, k));
  }
  function path(p) {
    ctx.beginPath();
    ctx.moveTo(...p[0]);
    p.slice(1).forEach((q) => ctx.lineTo(...q));
    ctx.closePath();
  }
  function wash(p, color, k = 1) {
    let tmp = ctx.globalAlpha;
    ctx.globalAlpha *= k;
    path(p);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = tmp;
  }
  function dot(pt, s, color, k = 1) {
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(...pt, s, 0, PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function hatch(a, b, offset, color = ink, weight = 1, area = 0.2) {
    const n = F(hypot(...sub(a, b)) / r(2, 3.2));
    for (let i = 0; i < n; i++) {
      let p = mix(a, b, i / n);
      stroke(
        p,
        add(p, mul(offset, r(0.25, 1.42))),
        color,
        r(0.55, 1.18) * weight,
        0.45,
        0,
        r(0.8, 1.5) * area,
      );
    }
  }
  function face(pts, color, lw = 1, tex = "plain", side = "s", alpha = 1) {
    const [a, b, h, d] = pts;
    const w = hypot(...sub(b, a)),
      hh = hypot(...sub(d, a));
    const at = (x, y) => mix(mix(a, b, x), mix(d, h, x), y);
    ctx.save();
    ctx.globalAlpha *= alpha;
    let grad = ctx.createLinearGradient(...at(0, 0.12), ...at(0.4, 1));
    grad.addColorStop(0, c(color, 1.065));
    grad.addColorStop(0.47, color);
    grad.addColorStop(1, c(color, 0.915));
    const rough = pts.map((q) => jitter(q, 0.42 * sketch));
    wash(rough, grad, 1);
    ctx.save();
    path(pts);
    ctx.clip();
    const lid = side === "t";
    if (tex === "wood" || tex === "lid") {
      for (let i = 0; i < hh * 0.27; i++) {
        const y = rand(),
          s = r(-0.3, 0.85),
          v = r(0.13, 0.82);
        stroke(
          at(s, y),
          at(s + v, y + 0.014),
          i % 2 ? "#904928" : "#fff8ae",
          r(0.7, 5.5),
          0.3,
          0,
          r(0.09, 0.34),
        );
      }
      for (let i = 0; i < w / 9; i++) {
        const y = rand(),
          s = r(0.05, 0.75),
          v = r(0.055, 0.25);
        stroke(
          at(s, y),
          at(s + v, y + 0.015),
          rand() > 0.5 ? "#793624" : "#fff3cf",
          r(0.48, 0.97),
          0.1,
          0,
          r(0.3, 0.9),
        );
      }
      if (lid) hatch(at(0.05, 1), at(0.92, 1), [-3, -2.5], ink, 0.85, 0.33);
      else {
        const q = side === "e" ? 0.42 : 0.22;
        wash([a, b, at(1, 0.15), at(0.3, r(0.09, 0.14)), at(0.04, 0.24), at(0, 0.56)], "#6e281b", q);
        hatch(at(0, 0.01), at(1, 0.01), [-2.2, 5], ink, 0.8, 0.48);
        hatch(at(1, 0.25), at(1, 1), [-4, 2.2], ink, 0.9, 0.52);
      }
    } else if (tex === "grain") {
      for (let v = 0; v < 1; v += 0.11) {
        let y = r(-0.1, 0.92);
        stroke(
          at(v, y),
          at(v + r(-0.03, 0.06), y + r(0.26, 0.93)),
          pick([paper, ink]),
          r(0.8, 3),
          0.35,
          0.5,
          0.38,
        );
      }
    } else if (tex === "rings") {
      for (let m = 0; m < 3; m++) {
        let s = 0.1 + 0.11 * m;
        const rg = [at(s, s), at(1 - s, s), at(1 - s, 1 - s), at(s, 1 - s)];
        trace(rg, 0.83, ink, 0.75);
      }
    } else if (tex === "slab" || tex === "stone" || tex === "metal") {
      if (!lid) {
        wash([a, b, at(1, 0.11), at(0.62, 0.12), at(0.26, 0.17), at(0, 0.24)], shadow, 0.22);
        hatch(at(1, 0), at(1, 1), [-7, 5], ink, 0.77, 0.51);
        if (side === "e" || tex === "metal") hatch(at(0, 0.8), at(1, 0.8), [6, -7], ink, 0.83, 0.27);
      }
      for (let i = 0; i < 7; i++) {
        let s = rand(),
          y = rand();
        stroke(at(s, y), at(s + 0.16, y), pick([paper, "#33364b"]), r(1, 4), 0.24, 0, r(0.045, 0.21));
      }
      if (tex === "stone" || tex === "metal") {
        for (let k = 0; k < 4; k++) {
          let x = r(0.08, 0.78),
            y = r(0.13, 0.76);
          stroke(at(x, y), at(x + 0.12, y - 0.035), pick([ink, paper]), r(0.4, 1.2), 0.25, 0, 0.4);
        }
      }
    } else if (tex === "rock" || tex === "bush") {
      for (let i = 0; i < (tex === "bush" ? 42 : 16); i++) {
        const u = r(-0.1, 1.1),
          v = r(-0.1, 1.1),
          b0 = r(0.08, 0.25);
        const tone = rand() > 0.5 ? c(color, 1.6) : c(color, 0.58);
        wash([at(u, v), at(u + b0, v - 0.01), at(u + b0, v + b0), at(u - 0.01, v + b0)], tone, r(0.24, 0.8));
        if (rand() > 0.55) stroke(at(u, v), at(u + b0, v), ink, 0.8, 0.2, 0.2, 0.53);
      }
      hatch(at(0.3, 1), at(1, 1), [5, -6], ink, 0.8, 0.58);
    } else if (tex === "ice") {
      for (let i = 0; i < 4; i++) {
        let s = rand();
        stroke(at(s, 0.9), at(s + 0.48, 0.11), dark ? "#d1e4fc" : "#ffffff", r(0.7, 3.4), 0.26, 0, 0.9);
      }
    }
    if (w >= 14 && hh >= 5) {
      stroke(
        at(0.04, 0.066),
        at(0.79, 0.066),
        lid ? "#fffdea" : paper,
        r(1, 2),
        0.27,
        0.2,
        lid ? 0.85 : 0.43,
      );
      if (side !== "t") stroke(at(0.05, 0.18), at(0.05, 0.75), paper, r(1.2, 2.1), 0.35, 0, 0.36);
      stroke(at(0.27, 0.97), at(1, 0.97), ink, r(0.6, 1.5), 0.4, 0.6, 0.31);
    }
    ctx.restore();
    if (lw) trace(pts, lw);
    const saveSeed = seed;
    if (dark && w >= 9 && hh >= 4) {
      stroke(
        mix(a, d, 0.025),
        mix(b, h, 0.025),
        side === "t" ? "#a4c9ff" : "#adcbff",
        1.08,
        0.46,
        0.09,
        side === "t" ? 0.9 : 0.38,
      );
      stroke(mix(b, a, 0.012), mix(h, d, 0.012), "#91bdf3", 1.05, 0.31, 0.05, side === "e" ? 0.42 : 0.17);
    }
    seed = saveSeed;
    ctx.restore();
    return at;
  }
  function cube(x, y, z, w, d, h, colors, lw = 1, tex = "plain", alpha = 1) {
    recordBox?.(x, y, z, w, d, h);
    const [s, e, t] = Array.isArray(colors) ? colors : [colors, c(colors, 0.78), c(colors, 1.25)];
    const [ts, te, tt] = Array.isArray(tex) ? tex : [tex, tex, tex];
    const A = proj(x, y, z + h),
      B = proj(x + w, y, z + h),
      C = proj(x + w, y + d, z + h),
      D = proj(x, y + d, z + h);
    const a = proj(x, y, z),
      b = proj(x + w, y, z),
      c0 = proj(x + w, y + d, z);
    const fs = face([A, B, b, a], s, lw, ts, "s", alpha);
    const fe = face([B, C, c0, b], e, lw, te, "e", alpha);
    const ft = face([D, C, B, A], t, lw, tt, "t", alpha);
    return { s: fs, e: fe, t: ft };
  }
  function plate(at, x, y, w, h, color, lw = 0.8, tex = "plain") {
    return face([at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], color, lw, tex, "s");
  }
  return {
    canvas,
    ctx,
    ink,
    shadow,
    c,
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
    pick,
    setSeed(value) {
      seed = value;
    },
    withSavedSeed(fn) {
      const prev = seed;
      fn();
      seed = prev;
    },
  };
}
