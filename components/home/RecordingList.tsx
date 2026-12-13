"use client";

import { Play } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

// Static snapshot of the Storage Tech Podcast. Add new recordings here with
// their video IDs so the homepage never needs to query YouTube.
const recordings = [
  { id: "HOVMupKRLGs", title: "Cart and Rail Mechanics", credit: "Andrews54757", duration: "1:46:52" },
  { id: "IBN8CMIQrZI", title: "Matrix Chest Halls", credit: "DNator", duration: "1:57:36" },
  { id: "2SXpKkYWu9I", title: "XOR Encoder Showcase", credit: "Obi", duration: "1:27:30" },
  { id: "jf4AV3phDns", title: "Single Pass Cart Cycvar", credit: "TisUnfortunate", duration: "1:10:54" },
  { id: "dntw9JLWAkA", title: "Unencoded Remote Bulk", credit: "Lukeem", duration: "37:02" },
  { id: "m5SvZsN_U88", title: "Cyclical Variable Sorter", credit: "DatNerd", duration: "2:21:47" },
  { id: "2koZnLYmj5A", title: "Disk Drive Discussion", credit: "Obi", duration: "2:20:54" },
  { id: "7kktg66e9WM", title: "Hyperthreaded Whitelister Temp V2", credit: "TisUnfortunate & Lukeem", duration: "1:22:36" },
  { id: "nmixNvu7X_c", title: "Variable Sorting vs Parallel Unloading", credit: "Storage Catalog", duration: "2:18:20" },
  { id: "AS0UuqFGfbs", title: "Innovation in Storage Tech", credit: "Skyzy", duration: "1:40:26" },
  { id: "_L_0eXI_El4", title: "Groupers", credit: "TisUnfortunate", duration: "1:49:36" },
  { id: "TWne_YQbX9A", title: "MIS UI Discussion", credit: "Storage Catalog", duration: "1:54:01" },
  { id: "ElwOYqp_XM8", title: "Testing Devices", credit: "Etikle", duration: "1:18:16" },
  { id: "Dbg-BpWR_ic", title: "Cart-Based Variable Sorting", credit: "Christone & TisUnfortunate", duration: "2:10:26" },
  { id: "AIw-0UOVYng", title: "Matrix Temp Discussion", credit: "Andrews54757 & TisUnfortunate", duration: "2:22:55" },
  { id: "OBtntnZwmhY", title: "Var Loops", credit: "XP Bot", duration: "2:04:11" },
  { id: "VW_2WyKLwMo", title: "Ideal Splitter Discussion", credit: "Andrews54757", duration: "1:43:46" },
  { id: "4hh1Ti6PC6w", title: "Finishing the Filter", credit: "Gliding Monkey", duration: "1:11:05" },
  { id: "2oR10a2IiHY", title: "Variable Stack Separation", credit: "Gliding Monkey", duration: "1:44:22" },
  { id: "mb6w2IaV3nA", title: "Cycvar Meeting", credit: "Carlos", duration: "58:23" },
];
const discs = ["red", "teal", "violet", "gold"];
const pixelsPerSecond = 19;

export function RecordingList({ playlist }: { playlist: string }) {
  const viewport = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  const [first, setFirst] = useState(0);

  useLayoutEffect(() => {
    const pane = viewport.current!;
    const list = pane.querySelector("ul")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listeners = new AbortController();
    const { signal } = listeners;
    let visible = false;
    let animation: Animation | undefined;
    let resume: number | undefined;
    pane.scrollTop = position.current;

    // Use the compositor for steady movement. Hand the current position back
    // to the native scroller before a reader clicks, tabs, swipes or scrolls.
    function stop() {
      window.clearTimeout(resume);
      if (!animation) return;
      const distance = Number(animation.currentTime) * pixelsPerSecond / 1000;
      animation.cancel();
      animation = undefined;
      pane.scrollTop += distance;
    }

    function start() {
      if (animation || !visible || document.hidden || reduced.matches || pane.matches(":hover, :focus-within")) return;
      const remaining = pane.scrollHeight - pane.clientHeight - pane.scrollTop;
      if (remaining <= 1) {
        // Move only offscreen rows to the end. Measuring the actual rows
        // accounts for wrapping titles and keeps a single copy of every link.
        const count = Math.floor(recordings.length / 2);
        const offset = list.children[count].getBoundingClientRect().top - list.children[0].getBoundingClientRect().top;
        if (!offset || offset > pane.scrollTop) return;
        position.current = pane.scrollTop - offset;
        setFirst(index => (index + count) % recordings.length);
        return;
      }
      animation = list.animate(
        [{ transform: "translateY(0)" }, { transform: `translateY(-${remaining}px)` }],
        { duration: remaining * 1000 / pixelsPerSecond, fill: "forwards" },
      );
      animation.onfinish = () => { stop(); start(); };
    }

    function idle() {
      stop();
      resume = window.setTimeout(start, 1200);
    }

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    visibility.observe(pane);
    const size = new ResizeObserver(() => { stop(); start(); });
    size.observe(list);
    size.observe(pane);
    pane.addEventListener("pointerenter", stop, { signal });
    pane.addEventListener("pointerleave", idle, { signal });
    pane.addEventListener("focusin", stop, { signal });
    pane.addEventListener("focusout", idle, { signal });
    pane.addEventListener("scroll", () => { if (!animation) idle(); }, { signal });
    reduced.addEventListener("change", idle, { signal });
    document.addEventListener("visibilitychange", idle, { signal });
    return () => {
      stop();
      visibility.disconnect();
      size.disconnect();
      listeners.abort();
    };
  }, [first]);

  return (
    <div ref={viewport} className="recording-list" role="region" aria-labelledby="recordings-title">
      <ul>
        {recordings.map((_, i) => {
          const index = (first + i) % recordings.length;
          const { id, title, credit, duration } = recordings[index];
          return (
            <li key={id}>
              <a
                className="class-recording"
                data-disc={discs[index % discs.length]}
                href={`https://www.youtube.com/watch?v=${id}&list=${playlist}`}
                target="_blank"
                rel="noreferrer"
              >
                <span className="recording-icon" aria-hidden="true"><Play size={15} fill="currentColor" /></span>
                <span><strong>{title}</strong>{credit}</span>
                <span className="recording-length">{duration}</span>
                <span className="sr-only">Watch on YouTube</span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
