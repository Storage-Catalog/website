"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { defaultRangeExtractor, useVirtualizer, type Range } from "@tanstack/react-virtual";
import { Search, X } from "lucide-react";
import type { ArchiveFiltersModel } from "@/hooks/useArchiveFilters";

type Props = { authors: ArchiveFiltersModel["authors"]; mobile?: boolean };

export function AuthorPicker({ authors, mobile = false }: Props) {
  const { query, setQuery, selected, toggle, options } = authors;
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const expanded = focused && !!query.trim();
  const active = Math.min(highlight, options.length - 1);
  const height = mobile ? 43 : 34;
  // Keep aria-activedescendant in the DOM while the user scrolls past it.
  const rangeExtractor = useCallback((range: Range) => {
    const indices = defaultRangeExtractor(range);
    if (active >= 0 && active < indices[0]) indices.unshift(active);
    if (active > indices[indices.length - 1]) indices.push(active);
    return indices;
  }, [active]);
  // eslint-disable-next-line react-hooks/incompatible-library -- Keep the mutable virtualizer local to this component.
  const virtualizer = useVirtualizer({
    count: options.length,
    getScrollElement: () => list.current,
    estimateSize: () => height,
    rangeExtractor,
    initialRect: { width: 240, height: 216 },
    overscan: 4,
    enabled: expanded,
    useFlushSync: false,
  });

  useLayoutEffect(() => {
    if (!expanded || !list.current || !field.current) return;
    const parent = field.current.parentElement!;
    const bounds = parent.getBoundingClientRect();
    const bottom = (window.visualViewport?.height ?? window.innerHeight) - bounds.bottom;
    list.current.toggleAttribute("data-above", !mobile && bottom < 220 && bounds.top > bottom);
    list.current.scrollTop = 0;
  }, [query, expanded, mobile]);

  function choose(name: string) {
    toggle(name);
    setQuery("");
    setHighlight(0);
    field.current?.focus({ preventScroll: true });
  }

  return (
    <div className="author-filter">
      <div className="filter-heading authors-heading">
        <h2>Authors</h2>
        {!!selected.length && <button className="text-button" onClick={authors.clear}>Clear</button>}
      </div>
      <div className="author-picker">
        <div className="author-input" onClick={() => field.current?.focus()}>
          {!selected.length && <Search size={15} />}
          {selected.map(name => (
            <button key={name} className="author-token" title={name} aria-label={`Remove ${name}`}
              onMouseDown={e => e.preventDefault()} onClick={() => toggle(name)}>
              <span className="truncate">{name}</span><X size={13} />
            </button>
          ))}
          <input
            ref={field}
            role="combobox" aria-autocomplete="list" aria-expanded={expanded}
            aria-label="Search authors" placeholder={selected.length ? "Add…" : "Search authors"}
            aria-controls={expanded ? id : undefined}
            aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
            autoComplete="off" spellCheck={false} value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={e => { setQuery(e.target.value); setHighlight(0); }}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === "Backspace" && !query && selected.length && !event.repeat) {
                event.preventDefault();
                toggle(selected[selected.length - 1]);
              }
              if (!expanded) return;
              if (event.key === "Escape") {
                event.preventDefault();
                setQuery("");
                setHighlight(0);
              }
              if (!options.length) return;
              if (event.key === "Enter") {
                event.preventDefault();
                choose(options[active].name);
              }
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const next = (active + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
                setHighlight(next);
                virtualizer.scrollToIndex(next, { align: "auto" });
              }
            }}
          />
        </div>
        {expanded && (
          <div className="author-list" ref={list} role="listbox" id={id} aria-label="Matching authors">
            {!options.length && <p role="status">No matching authors.</p>}
            <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
              {virtualizer.getVirtualItems().map(row => {
                const { name, norm, count } = options[row.index];
                return (
                  <button key={norm} role="option" id={`${id}-${row.index}`} tabIndex={-1}
                    aria-selected={row.index === active} aria-setsize={options.length} aria-posinset={row.index + 1}
                    onPointerMove={event => { if (event.pointerType === "mouse") setHighlight(row.index); }}
                    onMouseDown={event => event.preventDefault()}
                    onClick={() => choose(name)}
                    style={{ height, transform: `translateY(${row.start}px)` }}>
                    <span className="truncate" title={name}>{name}</span><small>{count}</small>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
