import test from "node:test";
import assert from "node:assert/strict";
import { diodeTorches, outlets, sorterLayer } from "./geometry.mjs";

test("both input chest halves, their hopper and the first dropper move together", () => {
  assert.equal(sorterLayer(0, 0, 3), "routing");
  assert.equal(sorterLayer(0, 1, 3), "routing");
  assert.equal(sorterLayer(0, 1, 2), "routing");
  assert.equal(sorterLayer(0, 2, 2), "routing");
  assert.equal(sorterLayer(10, 1, 0), "routing"); // overflow chest
  assert.equal(sorterLayer(0, 1, 4), "storage"); // test items
  assert.equal(sorterLayer(0, 1, 5), "storage");
  assert.equal(sorterLayer(2, 1, 3), "storage"); // first storage double chest
  assert.equal(sorterLayer(0, 3, 2), "clock"); // input comparator
});

test("the routing wall's south-facing hoppers end at the chest layer", () => {
  const [x, y, z, width, depth, height] = outlets.south;
  assert.equal(y, 0);
  assert.equal(y + depth, 3);
  assert.equal(x + width / 2, 8);
  assert.equal(z, 4);
  assert.equal(height, 4);
  assert.equal(outlets.east[0] + outlets.east[3], 16);
  assert.equal(outlets.down[2], 0);
});

test("the front comparator reads from the south dropper and outputs north", () => {
  const [left, right, tip] = diodeTorches({
    name: "comparator",
    facing: "south",
    powered: "false",
    mode: "compare",
  });
  assert.equal(left.y, right.y);
  assert.ok(left.y < 0.5 && right.y < 0.5);
  assert.ok(tip.y > 0.5);
  assert.equal(tip.lit, false);
});

test("east and west subtract comparators have the lit single torch opposite their inputs", () => {
  for (const facing of ["east", "west"]) {
    const [a, b, output] = diodeTorches({
      name: "comparator",
      facing,
      powered: "false",
      mode: "subtract",
    });
    assert.equal(a.x, b.x);
    assert.equal(a.x > 0.5, facing === "east");
    assert.equal(output.x > 0.5, facing === "west");
    assert.deepEqual([a.lit, b.lit, output.lit], [false, false, true]);
  }
});

test("repeater delay moves the rear torch, keeping the output next to the dropper", () => {
  const torches = (delay) => diodeTorches({ name: "repeater", facing: "north", powered: "true", delay });
  const [front, rear] = torches("1");
  assert.ok(front.y < 0.5 && rear.y > 0.5);
  assert.deepEqual(torches("3")[0], front);
  assert.ok(torches("3")[1].y > rear.y);
});
