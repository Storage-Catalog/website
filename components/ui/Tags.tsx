"use client";

import { BadgeCheck, Check, CircleCheck, CircleHelp, CircleX, Minus, Star, type LucideIcon } from "lucide-react";
import { getSpecialTagMeta, sortTagsForDisplay } from "@/lib/utils/tagDisplay";
import type { GlobalTag, Tag } from "@/lib/types";
import type { CSSProperties } from "react";
import { ArchiveFilterLink } from "./ArchiveFilterLink";

const icons: Record<string, LucideIcon> = {
  Functional: CircleCheck,
  Recommended: Star,
  "Independently Tested": BadgeCheck,
  Broken: CircleX,
  Untested: CircleHelp,
};

function tagDetails(name: string, globalTags?: GlobalTag[]) {
  const meta = getSpecialTagMeta(name, globalTags);
  const Icon = icons[name];
  const style = meta?.color ? { "--tag-color": meta.color } as CSSProperties : undefined;
  const icon = Icon ? <Icon size={14} /> : meta?.icon ? <span aria-hidden>{meta.icon}</span> : null;
  return { style, icon };
}

export type TagChipProps = {
  tag: Tag;
  state: -1 | 0 | 1;
  count?: number;
  row?: boolean;
  onToggle?(rightClick: boolean): void;
  globalTags?: GlobalTag[];
};

export function TagChip({ tag, state, count, onToggle, globalTags, row }: TagChipProps) {
  const { style, icon } = tagDetails(tag.name, globalTags);
  return (
    <button
      type="button"
      className={row ? "tag-chip tag-row" : "tag-chip"}
      data-state={state}
      aria-pressed={state !== 0}
      onClick={(event) => onToggle?.(event.shiftKey || state === -1)}
      onContextMenu={(event) => {
        event.preventDefault();
        onToggle?.(true);
      }}
      style={style}
      title={`${tag.name} · ${state === -1 ? "Excluded" : state === 1 ? "Included" : "Right-click or Shift-click to exclude"}`}
    >
      {state === -1 ? <><Minus size={14} /><span className="sr-only">Excluded</span></> :
        row && state === 1 ? <Check size={15} strokeWidth={2.6} /> : icon}
      <span className="tag-text">{tag.name}</span>
      {typeof count === "number" && <small>{count}</small>}
    </button>
  );
}

export function TagPill({ name, globalTags, link }: { name: string; globalTags?: GlobalTag[]; link?: boolean }) {
  const { style, icon } = tagDetails(name, globalTags);
  const label = <>{icon}<span className="tag-text">{name}</span></>;
  return link ? (
    <ArchiveFilterLink field="tags" value={name} className="tag-label" style={style}>{label}</ArchiveFilterLink>
  ) : <span className="tag-label" style={style} title={name}>{label}</span>;
}

export function TagList({ tags, globalTags }: { tags: string[]; globalTags?: GlobalTag[] }) {
  if (!tags?.length) return null;
  return (
    <div className="tag-list">
      {sortTagsForDisplay(tags, globalTags).map((name) => (
        <TagPill key={name} name={name} globalTags={globalTags} link />
      ))}
    </div>
  );
}
