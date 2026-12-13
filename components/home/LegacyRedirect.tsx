"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { buildDictionarySlug } from "@/lib/dictionary";

export function LegacyRedirect() {
  const router = useRouter();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id")?.toLowerCase();
    const did = params.get("did");
    if (!id && !did) return;
    let cancelled = false;
    import("@/lib/localCatalog").then(({ archive, dictionary }) => {
      if (cancelled) return;
      const post = id && archive.posts.find(({ entry, slug }) =>
        entry.id === id || entry.codes.some(code => code.toLowerCase() === id) || slug.toLowerCase() === id,
      );
      if (post) {
        router.replace(`/archives/${post.slug}/`);
      } else if (did) {
        const term = dictionary.entries.find(({ index }) => index.id === did);
        if (term) router.replace(`/dictionary/${buildDictionarySlug(term.index)}/`);
      }
    });
    return () => { cancelled = true; };
  }, [router]);
  return null;
}
