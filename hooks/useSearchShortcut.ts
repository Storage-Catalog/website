"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";

export function useSearchShortcut(input: RefObject<HTMLInputElement | null>, onReveal?: () => void) {
  const reveal = useEffectEvent(() => {
    const field = input.current;
    if (!field) return;
    const focus = () => {
      field.focus();
      field.select();
    };
    if (field.closest("[inert]")) {
      onReveal?.();
      requestAnimationFrame(focus);
    } else {
      focus();
    }
  });

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.isComposing || document.querySelector("dialog[open]")) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select"))) return;
      if (event.key === "/" || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        reveal();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
}
