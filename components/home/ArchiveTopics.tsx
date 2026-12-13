"use client";

import { useState } from "react";
import { ForesightPrefetchLink as Link } from "@/components/ui/ForesightPrefetchLink";

type Topic = {
  name: string;
  illustration: string;
  href: string;
  count: number;
};

function TopicLink({ topic, index }: { topic: Topic; index: number }) {
  const [ready, setReady] = useState(false);
  const strip = `/subjects/${topic.illustration}.webp`;

  // The shared first frames are enough for touch, reduced motion and no JS.
  // Decode the extra frames only for a subject someone actually explores.
  function prepare() {
    if (ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = new Image();
    frames.src = strip;
    frames.decode().then(() => setReady(true)).catch(() => {});
  }

  return (
    <Link
      href={topic.href}
      onPointerEnter={e => { if (e.pointerType !== "touch") prepare(); }}
      onFocus={e => { if (e.currentTarget.matches(":focus-visible")) prepare(); }}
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
  return (
    <nav aria-label="Archive by topic" className="topic-index">
      {topics.map((topic, index) => <TopicLink key={topic.illustration} topic={topic} index={index} />)}
    </nav>
  );
}
