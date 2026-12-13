"use client";

import { useRef, type ReactNode } from "react";
import { ArrowDownWideNarrow, Check, ChevronDown, LoaderCircle, Search, X } from "lucide-react";
import { useSearchShortcut } from "@/hooks/useSearchShortcut";
import type { RelatedSearch } from "@/hooks/useRelatedSearch";

type SearchProps = {
  placeholder: string;
  value: string;
  onChange(value: string): void;
  onCommit(value?: string): void;
  related: RelatedSearch;
};

export function CatalogSearch({ placeholder, value, onChange, onCommit, related }: SearchProps) {
  const input = useRef<HTMLInputElement>(null);
  useSearchShortcut(input);

  function change(text: string) {
    onChange(text);
    window.scrollTo(0, 0);
  }
  function clear() {
    change("");
    onCommit("");
    input.current?.focus();
  }

  return (
    <div className="search-box" role="search">
      <Search size={19} />
      <input
        ref={input}
        id="catalog-search"
        type="search"
        value={value}
        onChange={(event) => change(event.target.value)}
        onFocus={related.prepare}
        onBlur={() => onCommit()}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") {
            event.preventDefault();
            if (value) clear();
            else event.currentTarget.blur();
          }
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-keyshortcuts="/"
      />
      {value ? (
        <>
          <button className="related-switch" aria-pressed={related.enabled}
            title={related.failed ? "Retry AI search" : "Include related results using on-device AI"}
            aria-label={related.failed ? "Retry AI search" : "Include related results using AI"}
            onClick={related.toggle}>
            {related.loading ? <LoaderCircle className="animate-spin" size={14} /> : related.enabled && <Check size={14} />}
            {related.failed ? "Retry" : "AI"}
          </button>
          <button className="icon-button" aria-label="Clear search" onClick={clear} onMouseDown={e => e.preventDefault()}>
            <X size={17} />
          </button>
        </>
      ) : <kbd aria-hidden="true">/</kbd>}
      {related.failed && <span className="related-error" role="status">AI search unavailable. Showing text matches.</span>}
    </div>
  );
}

export function CatalogSort<T extends string>({ label, value, onChange, children }: {
  label: string;
  value: T;
  onChange(value: T): void;
  children: ReactNode;
}) {
  return (
    <label className="catalog-sort">
      <ArrowDownWideNarrow size={18} />
      <select value={value} aria-label={label} onChange={e => {
        onChange(e.target.value as T);
        window.scrollTo(0, 0);
      }}>
        {children}
      </select>
      <ChevronDown size={15} />
    </label>
  );
}
