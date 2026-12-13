"use client";

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronRight, ChevronUp, CircleMinus, Search, X } from "lucide-react";
import type { ArchiveFiltersModel } from "@/hooks/useArchiveFilters";
import type { ChannelRef, GlobalTag } from "@/lib/types";
import { channelLabel, normalize } from "@/lib/utils/strings";
import { AuthorPicker } from "./AuthorPicker";
import { Modal } from "../ui/Modal";
import { TagChip } from "../ui/Tags";

type Props = {
  channels: ChannelRef[];
  filters: ArchiveFiltersModel;
};

// Keep an explicit affordance for scrollable lists even on systems that
// hide scrollbars until a trackpad or mouse wheel is already in motion.
function Choices({ name, rows, children }: { name: "channels" | "tags"; rows?: number; children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState<"more" | "top" | null>(null);
  const atEnd = direction === "top";

  useLayoutEffect(() => {
    const scroller = list.current!;
    const content = scroller.firstElementChild!;
    const update = () => {
      const remaining = scroller.scrollHeight - scroller.clientHeight;
      setDirection(!scroller.clientHeight || content.clientHeight <= scroller.clientHeight + 1 ? null :
        scroller.scrollTop >= remaining - 1 ? "top" : "more");
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    observer.observe(content);
    scroller.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", update);
    };
  }, []);

  function scroll() {
    const el = list.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      top: atEnd ? 0 : el.scrollTop + Math.max(32, el.clientHeight - 54),
      behavior: reduced ? "instant" : "smooth",
    });
  }

  return (
    <div className={`filter-choices ${name}-choices`}
      style={rows ? { flexBasis: `calc(${rows} * var(--channel-height))` } : undefined}>
      <div ref={list} className={name === "channels" ? "channel-list" : "tag-options"}>
        <div>{children}</div>
      </div>
      <button type="button" className="more-choices" onClick={scroll} disabled={!direction}
        aria-hidden={!direction} aria-label={atEnd ? `Back to top of ${name}` : undefined}>
        {atEnd ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        {atEnd ? "Back to top" : `More ${name}`}
      </button>
    </div>
  );
}

function FilterSearch({ label, value, onChange }: {
  label: string;
  value: string;
  onChange(value: string): void;
}) {
  const input = useRef<HTMLInputElement>(null);
  function clear() {
    onChange("");
    input.current?.focus({ preventScroll: true });
  }
  return (
    <div className="author-input filter-search" onClick={() => input.current?.focus()}>
      <Search size={15} />
      <input ref={input} type="search" autoComplete="off" placeholder={label} aria-label={label}
        value={value} onChange={e => onChange(e.target.value)} onKeyDown={e => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            clear();
          }
        }} />
      {value && <button type="button" aria-label={`Clear ${label.toLowerCase()}`} onClick={clear}><X size={15} /></button>}
    </div>
  );
}

function Channels({ channels, filters, mobile = false }: Props & { mobile?: boolean }) {
  const selected = filters.channels;
  const query = normalize(selected.query.trim()).replaceAll("-", " ");
  const [closedFor, setClosedFor] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const grouped = useMemo(() => {
    const groups = new Map<string, ChannelRef[]>();
    for (const ch of channels) {
      const key = ch.category?.trim() || "Other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(ch);
    }
    return Array.from(groups);
  }, [channels]);

  const matches = useMemo(() => {
    if (!query) return grouped;
    const terms = query.split(/\s+/);
    return grouped.flatMap(([group, items]) => {
      const filtered = items.filter(ch => {
        const text = normalize([group, ch.code, channelLabel(ch.name), ch.description].join(" ")).replaceAll("-", " ");
        return terms.every(part => text.includes(part));
      });
      return filtered.length ? [[group, filtered] as const] : [];
    });
  }, [grouped, query]);

  return (
    <>
      <div className="filter-heading channel-heading">
        <FilterSearch label="Search channels" value={selected.query} onChange={selected.setQuery} />
        {!mobile && <button onClick={filters.reset} className="text-button" aria-label="Reset filters">Reset</button>}
      </div>
      <Choices name="channels" key={query} rows={grouped.length}>
        {!matches.length && <span>No matching channels.</span>}
        {matches.map(([category, items]) => {
          const count = items.reduce((sum, ch) => sum + (selected.counts[ch.code] || 0), 0);
          const active = items.some(ch => selected.selected.includes(ch.code));
          const open = query ? closedFor[category] !== query : expanded[category] ?? (active || grouped.length === 1);
          return (
            <div key={category} className="filter-group">
              <button className="channel-group" data-active={active} aria-expanded={open}
                onClick={() => {
                  if (query) setClosedFor(prev => ({ ...prev, [category]: open ? query : "" }));
                  else setExpanded(prev => ({ ...prev, [category]: !open }));
                }}>
                <ChevronRight size={15} />
                {category}
                <small>{count}</small>
              </button>
              {open && items.map(ch => (
                <label key={ch.code} className="channel-option">
                  <input type="checkbox" className="sr-only" checked={selected.selected.includes(ch.code)}
                    onChange={() => {
                      // Explicitly keep this group open when the last item is removed.
                      setExpanded(prev => ({ ...prev, [category]: true }));
                      selected.toggle(ch.code);
                    }}
                  />
                  <Check aria-hidden="true" size={15} strokeWidth={2.6} />
                  <strong>{ch.code}</strong>
                  <span>{channelLabel(ch.name)}</span>
                  <small>{selected.counts[ch.code] || 0}</small>
                  {ch.description && <span className="channel-description">{ch.description}</span>}
                </label>
              ))}
            </div>
          );
        })}
      </Choices>
    </>
  );
}

export function ArchiveFilters({ channels, filters, globalTags }: Props & TagProps) {
  return (
    <>
      <Channels channels={channels} filters={filters} />
      <AuthorPicker authors={filters.authors} />
      <ArchiveTags filters={filters} globalTags={globalTags} />
    </>
  );
}

type TagProps = { filters: ArchiveFiltersModel; globalTags: GlobalTag[] };

const priorities = ["Recommended", "Functional", "Untested", "Broken", "Independently Tested"];

export function QuickTags({ filters: { tags }, globalTags }: TagProps) {
  return (
    <div className="quick-tags" role="group" aria-label="Common tags">
      {priorities.map(name => {
        const tag = tags.all.find(t => t.name === name);
        return tag && (
          <TagChip key={tag.id} tag={tag} state={tags.state[name] || 0}
            count={tags.counts[normalize(name)] || 0}
            globalTags={globalTags} onToggle={exclude => tags.toggle(name, exclude || tags.excluding)} />
        );
      })}
    </div>
  );
}

function ArchiveTags({ filters: { tags }, globalTags, mobile = false }: TagProps & { mobile?: boolean }) {
  const { query, setQuery, excluding, setExcluding } = tags;
  const options = tags.all.filter(({ name }) => {
    if (!mobile && priorities.includes(name)) return false;
    if (!tags.state[name] && !tags.counts[normalize(name)]) return false;
    return normalize(name).includes(normalize(query.trim()));
  });
  return (
    <div className="tag-filter">
      <div className="tag-controls">
        <h2>Tags</h2>
        <label>
          <select aria-label="Match tags" value={tags.mode} onChange={event => tags.setMode(event.target.value as "AND" | "OR")}>
            <option value="AND">Match all</option>
            <option value="OR">Match any</option>
          </select>
          <ChevronDown size={14} />
        </label>
        <button aria-pressed={excluding} onClick={() => setExcluding(!excluding)} title="You can also right-click or Shift-click a tag to exclude it">
          <CircleMinus size={15} /> Exclude
        </button>
      </div>
      <FilterSearch label="Find a tag" value={query} onChange={setQuery} />
      <Choices name="tags" key={query}>
        {options.map(tag => (
          <TagChip key={tag.id} tag={tag} state={tags.state[tag.name] || 0}
            count={tags.counts[normalize(tag.name)] || 0}
            globalTags={globalTags}
            row
            onToggle={rightClick => tags.toggle(tag.name, rightClick || excluding)}
          />
        ))}
        {!options.length && <span>No matching tags.</span>}
      </Choices>
    </div>
  );
}

type DrawerProps = Props & TagProps & {
  countLabel: string;
  onClose(): void;
};

export function FilterDialog({ filters, channels, globalTags, countLabel, onClose }: DrawerProps) {
  const [tab, setTab] = useState("Channels");
  const tabs = [
    { name: "Channels", count: filters.channels.selected.length },
    { name: "Tags", count: filters.tags.active.length },
    { name: "Authors", count: filters.authors.selected.length },
  ];
  const title = "Filter designs";

  return (
    <Modal label={title} className="filter-drawer" onClose={onClose}>
      <div className="drawer-title">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="Close filters" onClick={onClose}><X size={21} /></button>
      </div>
      <div className="filter-tabs" role="group" aria-label="Filter type">
        {tabs.map(({ name, count }) => (
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}{count > 0 && <small>{count}</small>}
          </button>
        ))}
      </div>
      <div className="drawer-content">
        <div hidden={tab !== "Channels"}><Channels channels={channels} filters={filters} mobile /></div>
        <div hidden={tab !== "Tags"}><ArchiveTags filters={filters} globalTags={globalTags} mobile /></div>
        <div hidden={tab !== "Authors"}><AuthorPicker authors={filters.authors} mobile /></div>
      </div>
      <div className="drawer-submit">
        <button className="text-button" onClick={filters.reset} aria-label="Reset filters">Reset</button>
        <button className="button button-gold" onClick={onClose}>Show {countLabel}</button>
      </div>
    </Modal>
  );
}
