"use client";

import { useMemo } from "react";
import type { GraphNode } from "./DefinitionGraph";

const curve = ([x, y]: number[], [u, v]: number[], bend: number) =>
  `M${x} ${y} Q${(x + u)/2 + (y - v)*bend} ${(y + v)/2 + (u - x)*bend} ${u} ${v}`;

export function GraphLines({ nodes, active, small = false }: {
  nodes: GraphNode[];
  active: string;
  small?: boolean;
}) {
  const width = small ? 380 : 825;
  const height = small ? 290 : 306;
  const { points, edges } = useMemo(() => {
    const points = nodes.map(node => small ? node.small : node.at);
    const positions = new Map(nodes.map((n,i) => [n.key, i]));
    const edges = nodes.flatMap((node,i) => node.links.flatMap(target => {
      const j = positions.get(target);
      if (j === undefined || !points[i] || !points[j]) return [];
      // The long chords follow the outside of the label clusters.
      const bend = node.key === "Crosstalk" ? .24 : node.key === "A/B Tiling" ? .13 :
        node.key === "MF005" && target === "A/B Tiling" ? .25 :
        node.key === "BU002" && target === "Gametick" ? .18 : .05;
      return [{ i, j, bend, outer: node.outer }];
    }));
    return {points,edges};
  },[nodes,small]);

  return (
    <svg className={small ? "map-edges map-small" : "map-edges map-wide"} aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      {edges.map(({i,j,bend,outer},index) => {
        const id = `${small ? "compact" : "wide"}-edge-${index}`;
        const fromStart = active === nodes[i].key;
        const live = fromStart || active === nodes[j].key;
        if (outer) {
          return <line key={id} className={live ? "map-twig live" : "map-twig"}
            x1={points[i]![0]} y1={points[i]![1]} x2={points[j]![0]} y2={points[j]![1]} />;
        }
        return (
          <g key={id} className={live ? "active-edge" : ""}>
            <path id={id} d={curve(points[i]!,points[j]!,bend)} className="map-line" pathLength="1" />
            {live && <use key={active} href={`#${id}`} className="map-pulse"
              style={{animationDirection:fromStart?"normal":"reverse",animationDelay:`${index%3*.16}s`}} />}
          </g>
        );
      })}
    </svg>
  );
}
