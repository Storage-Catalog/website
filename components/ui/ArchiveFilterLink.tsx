"use client";

import { createContext, Fragment, useContext, type CSSProperties, type ReactNode } from "react";
import { isPlainLeftClick } from "@/lib/utils/urls";
import { siteConfig } from "@/lib/siteConfig";
import { ForesightPrefetchLink } from "./ForesightPrefetchLink";

// A design opened from the archive still has a mounted, filtered list behind it.
export const ArchiveNavigation = createContext<((url: string) => void) | null>(null);

type Props = {
  field: "authors" | "tags" | "channels";
  value: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  title?: string;
};

export function ArchiveFilterLink({ field, value, children, className, style, title }: Props) {
  const navigate = useContext(ArchiveNavigation);
  const href = "/archives/?" + new URLSearchParams({ [field]: value });
  const label = field === "authors" ? `Designs by ${value}` : field === "tags" ? `Designs tagged ${value}` : undefined;
  const props = { className, style, "aria-label": label, title: title ?? label };
  if (!navigate) return <ForesightPrefetchLink href={href} {...props}>{children}</ForesightPrefetchLink>;

  return (
    <a href={siteConfig.basePath + href} {...props} onClick={event => {
      if (!isPlainLeftClick(event)) return;
      event.preventDefault();
      navigate(event.currentTarget.href);
    }}>{children}</a>
  );
}

export function AuthorNames({ names, separator = ", " }: { names: string[]; separator?: string }) {
  return names.map((name, i) => (
    <Fragment key={name + i}>
      {i > 0 && separator}
      <ArchiveFilterLink field="authors" value={name} className="author-link">{name}</ArchiveFilterLink>
    </Fragment>
  ));
}
