"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ForesightPrefetchLink as Link } from "@/components/ui/ForesightPrefetchLink";

type Topic = {
  name: string;
  illustration: string;
  href: string;
  count: number;
};

// CSS chooses the stills before hydration. Follow the same resolved scheme
// for animations, including a device change while a topic has focus.
function subscribeToTheme(notify: () => void) {
  const device = window.matchMedia("(prefers-color-scheme: dark)");
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  device.addEventListener("change", notify);
  return () => {
    observer.disconnect();
    device.removeEventListener("change", notify);
  };
}

function isDark() {
  return getComputedStyle(document.documentElement).colorScheme === "dark";
}

function TopicLink({ topic, index, dark }: { topic: Topic; index: number; dark: boolean }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [decoded, setDecoded] = useState<Record<string, boolean>>({});
  const strip = `/subjects/${topic.illustration}${dark ? "-dark" : ""}.webp`;
  const ready = decoded[strip] ?? false;
  const active = hovered || focused;

  // The shared first frames are enough for touch, reduced motion and no JS.
  // Key by URL so a late decode can never display the other theme's frames.
  useEffect(() => {
    if (!active || ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = new Image();
    frames.src = strip;
    frames.decode().then(() => setDecoded(prev => ({ ...prev, [strip]: true }))).catch(() => {});
  }, [active, ready, strip]);

  return (
    <Link
      href={topic.href}
      onPointerEnter={e => { if (e.pointerType !== "touch") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocus={e => setFocused(e.currentTarget.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      className="topic"
    >
      <span
        aria-hidden="true"
        className="topic-sketch"
        data-ready={ready}
        style={ready ? { backgroundImage: `url("${strip}")` } : { backgroundPositionX: `${index * 20}%` }}
      />
      <strong>{topic.name}</strong>
      <span className="topic-count">{topic.count} {topic.count === 1 ? "entry" : "entries"}</span>
    </Link>
  );
}

export function ArchiveTopics({ topics }: { topics: Topic[] }) {
  const dark = useSyncExternalStore(subscribeToTheme, isDark, () => false);
  return (
    <nav aria-label="Archive by topic" className="topic-index">
      {topics.map((topic, index) => <TopicLink key={topic.illustration} topic={topic} index={index} dark={dark} />)}
    </nav>
  );
}
