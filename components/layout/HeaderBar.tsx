"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { prefetchDictionaryIndex, prefetchIndexAndLatestPosts } from "@/lib/archive";
import { siteConfig } from "@/lib/siteConfig";
import { isPlainLeftClick } from "@/lib/utils/urls";
import { ForesightPrefetchLink } from "../ui/ForesightPrefetchLink";
import { DiscordIcon } from "../ui/DiscordIcon";
import { Modal } from "../ui/Modal";
import { QuickSearch } from "./QuickSearch";

const navigation = [
  { name: "Home", href: "/" },
  { name: "Archive", href: "/archives/", prefetch: prefetchIndexAndLatestPosts },
  { name: "Dictionary", href: "/dictionary/", prefetch: prefetchDictionaryIndex },
  { name: "Mods & tools", href: "/mods-and-tools/" },
  { name: "FAQ", href: "/faq/" },
];

type HeaderProps = {
  search?: ReactNode;
  fadeOnScroll?: boolean;
  onArchiveClick?(e: MouseEvent<HTMLAnchorElement>): void;
  onDictionaryClick?(e: MouseEvent<HTMLAnchorElement>): void;
};

export function HeaderBar({ search, onArchiveClick, onDictionaryClick, fadeOnScroll = false }: HeaderProps) {
  const pathname = usePathname() ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const field = search || (pathname !== "/" && <QuickSearch />);
  const header = useRef<HTMLElement>(null);
  const close = () => setMenuOpen(false);

  useEffect(() => {
    const element = header.current;
    if ((!fadeOnScroll && pathname !== "/") || !element || menuOpen) return;
    let anchor = window.scrollY;
    let hidden = false;
    const scroll = () => {
      const y = Math.max(0, window.scrollY);
      // Ignore trackpad jitter and never leave a gap at the top of the page.
      const next = y > element.offsetHeight && (hidden ? y > anchor - 7 : y > anchor + 18);
      if (next !== hidden) {
        element.toggleAttribute("data-scrolled-away", next);
        hidden = next;
        anchor = y;
      } else {
        anchor = hidden ? Math.max(y, anchor) : Math.min(y, anchor);
      }
    };
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", scroll);
      element.removeAttribute("data-scrolled-away");
    };
  }, [pathname, menuOpen, fadeOnScroll]);

  const links = (
    <>
      {navigation.map(({ href, name, prefetch }) => {
        const active = href === "/" ? pathname === href : (pathname + "/").startsWith(href);
        return (
          <ForesightPrefetchLink
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            beforePrefetch={() => prefetch?.()}
            onClick={(event) => {
              close();
              if (!isPlainLeftClick(event)) return;
              if (href === "/archives/") onArchiveClick?.(event);
              if (href === "/dictionary/") onDictionaryClick?.(event);
            }}
          >
            {name}
          </ForesightPrefetchLink>
        );
      })}
      <a href="https://guide.storagecatalog.org" target="_blank" rel="noreferrer" onClick={close}>
        Guides <ArrowUpRight size={15} />
      </a>
    </>
  );

  const discord = siteConfig.discordInviteUrl && (
    <a className="button discord-button" href={siteConfig.discordInviteUrl} target="_blank" rel="noreferrer" onClick={close}>
      <DiscordIcon /> Join Discord
    </a>
  );

  return (
    <header ref={header} className={field ? "site-header catalog-header" : "site-header"} data-site-navigation={search ? undefined : ""}>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="wrap header-inner">
        <ForesightPrefetchLink className="brand" data-site-navigation href="/" aria-label={siteConfig.siteName + " home"}>
          <Image src={siteConfig.logoSrc} alt="" width={38} height={38} />
          Storage Catalog
        </ForesightPrefetchLink>
        <nav className="primary-links" aria-label="Main" data-site-navigation>{links}</nav>
        {field}
        <div className="header-actions" data-site-navigation>
          {discord}
          <button type="button" className="icon-button menu-button" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Menu size={23} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <Modal className="nav-menu" label="Navigation" onClose={close}>
          <div className="flex items-center justify-between">
            <span className="eyeline">Menu</span>
            <button className="icon-button" aria-label="Close navigation" onClick={close}><X /></button>
          </div>
          <nav aria-label="Mobile">{links}</nav>
          {discord}
        </Modal>
      )}
    </header>
  );
}
