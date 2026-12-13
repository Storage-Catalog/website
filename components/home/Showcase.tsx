"use client";

import Image from "next/image";
import { ForesightPrefetchLink as Link } from "@/components/ui/ForesightPrefetchLink";
import localFont from "next/font/local";
import { Fragment, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { QuickSearch } from "../layout/QuickSearch";
import { AuthorNames } from "../ui/ArchiveFilterLink";
import { ArrowRight, FoldHorizontal } from "lucide-react";
import type { ArchiveListItem } from "@/lib/archive";
import geometry from "./plates.json";

// Hand-lettered subset for the two title lines only.
const lettering = localFont({
  src: "../../app/fonts/catalog-lettering.woff2",
  adjustFontFallback: false,
  fallback: ["Arial", "sans-serif"],
});

// Parallel orthographic slices of MF005_Tiny_SlotRes_MIS_Wall_Fixed.litematic.
// Size and offsets are relative to the assembled width, so the plates meet at
// every breakpoint. The image files only contain their non-transparent bounds.
const plates = [
  {
    id: "storage", ...geometry.storage,
    name: "Storage chests",
    description: "Chests have every slot filled with at least one item. Only matching items can enter the chest.",
    count: "52 chest blocks",
  },
  {
    id: "routing", ...geometry.routing,
    name: "Item routing",
    description: "Hoppers and droppers pass items along, attempting to push inside every chest.",
    count: "31 hoppers · 30 droppers",
  },
  {
    id: "clock", ...geometry.clock,
    name: "Redstone clock",
    description: "A clock powers the droppers and hoppers, one item every 10 game ticks.",
    count: "18 repeaters · 3 comparators",
  },
];

function Introduction({ onReveal }: { onReveal?: () => void }) {
  return (
    <div className="hero-copy">
      <h1 className={lettering.className}>
        <span>Minecraft</span>{" "}
        <span>Storage Catalog</span>
      </h1>
      <p>Storage tech is our passion and it can be yours too!<br/>Explore 200+ storage systems, schematics, and guides.</p>
      <QuickSearch hero onReveal={onReveal} />
    </div>
  );
}

export function Showcase({ post }: { post?: ArchiveListItem }) {
  const [open, setOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const model = useRef<HTMLButtonElement>(null);
  const gesture = useRef<{ start: number; width: number; progress: number } | null>(null);
  const credit = post && <AuthorNames names={post.entry.authors} separator=" & " />;
  const href = post ? `/archives/${post.slug}/` : "/archives/";

  function flip(next: boolean) {
    setOpen(next);
    model.current?.focus({ preventScroll: true });
  }

  function startDrag(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0 || !stage.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { start: e.clientX, width: Math.min(stage.current.clientWidth * .4, 340), progress: 0 };
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const el = stage.current;
    if (!el) return;
    const drag = gesture.current;
    if (!drag) return;
    const distance = Math.abs(e.clientX - drag.start);
    if (distance < 6 && drag.progress === 0) return;
    drag.progress = Math.min(1, distance / drag.width);
    el.dataset.dragging = "true";
    el.style.setProperty("--spread", String(open ? 1 - drag.progress : drag.progress));
  }

  function finishDrag(e: PointerEvent<HTMLButtonElement>) {
    const el = stage.current;
    const drag = gesture.current;
    if (!drag || !el) return;
    gesture.current = null;
    delete el.dataset.dragging;
    el.style.removeProperty("--spread");
    if (e.type === "pointerup" && (drag.progress === 0 || drag.progress > .34)) flip(!open);
  }

  if (!post) {
    return <section className="hero"><div className="wrap hero-inner"><Introduction /></div></section>;
  }

  return (
    <section className="hero" data-open={open} onKeyDown={e => {
      if (e.key === "Escape" && open) flip(false);
    }}>
      <div className="wrap hero-inner" ref={stage}>
        <div className="glass-plane" aria-hidden="true" />
        <div className="intro" inert={open}><Introduction onReveal={() => setOpen(false)} /></div>
        <div className="assembly-title" inert={!open}>
          <div>
            <h2>{post.entry.name}</h2>
            <p>MF005 · {credit}</p>
          </div>
          <Link href={href} className="button">Open design <ArrowRight size={17} /></Link>
        </div>

        <div className="sorter" aria-hidden="true">
          {plates.map((part, i) => {
            const offsets = {
              "--index": i - 1, "--width": part.width, "--x": part.x, "--y": part.y,
            } as CSSProperties;
            return (
              <Fragment key={part.id}>
                <div className="sorter-part cast-shadow" style={offsets}>
                  <Image src={`/mf005/${part.id}-shadow.webp`} alt="" width={500} height={250} unoptimized loading="eager" />
                </div>
                <div className="sorter-part" style={{ ...offsets, zIndex: 3 - i }}>
                  <span className="plate-art" style={{
                    backgroundImage: `var(--mf-${part.id})`,
                    aspectRatio: part.size.join(" / "),
                  }} />
                </div>
              </Fragment>
            );
          })}
        </div>
        <button type="button" className="assembly-hit"
          ref={model} aria-expanded={open} aria-controls="assembly-notes"
          aria-label={open ? "Reassemble the sorter" : "Take apart the sorter"}
          onPointerDown={startDrag} onPointerMove={move} onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onClick={e => { if (e.detail === 0) flip(!open); }}
        />
        <div className="assembly-notes" inert={!open} id="assembly-notes">
          {plates.map((part, i) => (
            <div key={part.id} className="assembly-note">
              <h3><span>0{i + 1}</span>{part.name}</h3>
              <p>{part.description}</p>
              <small>{part.count}</small>
            </div>
          ))}
        </div>
        <div className="build-caption" inert={open}>
          <Link href={href}><strong>{post.entry.name}</strong></Link>
          <span>by {credit}</span>
        </div>
        {open && (
          <button className="reassemble" onClick={() => flip(false)}>
            <FoldHorizontal size={17} /> Reassemble
          </button>
        )}
      </div>
    </section>
  );
}
