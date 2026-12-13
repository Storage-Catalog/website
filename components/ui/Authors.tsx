'use client';

import Image from "next/image";
import type { Author } from "@/lib/types";
import { getAuthorIconURL, getAuthorName } from "@/lib/utils/authors";
import { ArchiveFilterLink } from "./ArchiveFilterLink";

export function AuthorsLine({ authors }: { authors: Author[] }) {
  const visible = authors?.filter((a) => !a.dontDisplay) || [];
  if (!visible.length) return null;
  return (
    <div className="post-authors">
      <span>By</span>
      {visible.map((a, i) => (
        <AuthorInline key={`au-${i}`} a={a} filter />
      ))}
    </div>
  );
}

export function EndorsersLine({ endorsers }: { endorsers: Author[] }) {
  const vis = endorsers || [];
  if (!vis.length) return null;
  return (
    <div className="post-authors">
      <span>Endorsed by</span>
      {vis.map((a, i) => (
        <AuthorInline key={`en-${i}`} a={a} />
      ))}
    </div>
  );
}

export function AuthorInline({ a, filter }: { a: Author; filter?: boolean }) {
  const name = getAuthorName(a);
  const iconURL = getAuthorIconURL(a);

  const avatar = iconURL ? (
    <Image src={iconURL} alt="" width={21} height={21} unoptimized />
  ) : <span aria-hidden="true" className="avatar">{name?.trim()[0]?.toUpperCase() || "?"}</span>;

  return (
    <span className="post-author">
      {a.url && filter ? (
        <a href={a.url} target="_blank" rel="noreferrer" aria-label={`${name} profile`} title={`${name} profile`}>{avatar}</a>
      ) : avatar}
      {filter ? (
        <ArchiveFilterLink field="authors" value={name} className="author-link">{name}</ArchiveFilterLink>
      ) : a.url ? (
        <a href={a.url} target="_blank" rel="noreferrer" className="hover:underline">{name}</a>
      ) : name}
    </span>
  );
}
