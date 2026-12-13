"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ForesightPrefetchLink as Link } from "../ui/ForesightPrefetchLink";

import { GraphLines } from "./GraphLines";

export type GraphNode = {
  key: string;
  at: number[];
  small?: number[];
  description: string;
  href: string;
  links: string[];
  design?: string;
  outer?: boolean;
};
type Props = { nodes: GraphNode[]; total: number };
const route = ["MF005", "Gametick", "Hopper speed", "Loader", "AL001", "Slice", "n-Wide tileable", "A/B Tiling"];

export function DefinitionGraph({ nodes, total }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const active = nodes.find(n => n.key === (preview ?? route[index])) ?? nodes[0];
  useEffect(() => {
    const element = host.current;
    if (!element || preview) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let visible = false;
    function schedule() {
      window.clearInterval(timer);
      if (motion.matches || !visible || document.hidden) return;
      timer = window.setInterval(() => setIndex(i => (i+1) % route.length), 4600);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(element);
    motion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      motion.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [preview]);

  return (
    <section className="dictionary-feature" aria-labelledby="dictionary-heading">
      <div className="wrap dictionary-inner">
        <div className="dictionary-copy">
          <h2 id="dictionary-heading" className="section-title">Storage dictionary</h2>
          <p>Learn storage terms and abbreviations. It is built into the archive for your convenience.</p>
          <Link className="inline-link" href="/dictionary/">Browse all {total} terms <ArrowRight size={17} /></Link>
        </div>
        {active && (
          <>
            <div className="reference-map" ref={host}
              onPointerLeave={() => setPreview(null)} onBlur={() => setPreview(null)}>
              <div className="map-field">
                <GraphLines nodes={nodes} active={active.key} />
                <GraphLines nodes={nodes} active={active.key} small />
                {nodes.map(node => {
                  const near = active.links.includes(node.key) || node.links.includes(active.key);
                  return (
                    <Link key={node.key} href={node.href}
                      className={`map-node ${node.outer ? "map-leaf" : node.design ? "map-code" : "map-term"}${node.small ? "" : " map-wide"}`}
                      aria-label={node.design ? `${node.key} · ${node.design}` : node.key}
                      data-active={active === node} data-near={near}
                      style={{
                        "--x": `${node.at[0] / 825 * 100}%`,
                        "--y": `${node.at[1] / 306 * 100}%`,
                        "--sx": `${(node.small?.[0] ?? 0) / 380 * 100}%`,
                        "--sy": `${(node.small?.[1] ?? 0) / 290 * 100}%`,
                      } as CSSProperties}
                      onPointerEnter={e => { if(e.pointerType !== "touch") setPreview(node.key); }}
                      onFocus={() => setPreview(node.key)}>
                      {node.outer ? (
                        <span className="map-tooltip" data-left={node.at[0] < 170}
                          data-right={node.at[0] > 635} data-below={node.at[1] < 110}>
                          <b>{node.key}</b> {node.design}
                        </span>
                      ) : <span>{node.key}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
            <div className="map-reading" onPointerEnter={() => setPreview(active.key)}
              onPointerLeave={() => setPreview(null)} onFocus={() => setPreview(active.key)} onBlur={() => setPreview(null)}>
              <div>
                <Link href={active.href} className="reading-title">{active.design ?? active.key} <ArrowUpRight size={15} /></Link>
                <p key={active.key}>{active.description}</p>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
