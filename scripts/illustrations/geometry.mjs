// Coordinates use east (+X), north (+Y) and up (+Z). One block is 16 units.
const directions = {
  south: [0, -1],
  north: [0, 1],
  west: [-1, 0],
  east: [1, 0],
};

// From the outer nozzle face to the funnel, as [x, y, z, width, depth, height].
export const outlets = {
  south: [6, 0, 4, 4, 3, 4],
  north: [6, 13, 4, 4, 3, 4],
  west: [0, 6, 4, 3, 4, 4],
  east: [13, 6, 4, 3, 4, 4],
  down: [6, 6, 0, 4, 4, 4],
};

// The comparator and repeater 'facing' state points toward the INPUT.
// Measure each torch from the centre, positive toward that input.
export function diodeTorches({ name, facing, powered, mode, delay }) {
  const [dx, dy] = directions[facing];
  const on = powered === "true";
  function torch(offset, across, lit) {
    return {
      x: (8 + dx * offset - dy * across) / 16,
      y: (8 + dy * offset + dx * across) / 16,
      lit,
    };
  }
  if (name === "comparator") {
    return [torch(4, -4, on), torch(4, 4, on), torch(-5, 0, mode === "subtract")];
  }
  return [torch(-5, 0, on), torch(2 * Number(delay) - 1, 0, on)];
}
