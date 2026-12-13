import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ThemePicker } from "./ThemePicker";
import { siteConfig } from "@/lib/siteConfig";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <div>
          <strong>{siteConfig.siteName}</strong>
          <p>Help maintain the archive with the <a href="https://llamamc.org/" target="_blank" rel="noreferrer">Llama Collective <ArrowUpRight size={13} /></a></p>
        </div>
        <nav aria-label="Footer">
          <Link href="/about/">About</Link>
          <Link href="/faq/">FAQ</Link>
          <a href={siteConfig.repositoryUrl} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14} /></a>
          <a href={siteConfig.discordInviteUrl} target="_blank" rel="noreferrer">Discord <ArrowUpRight size={14} /></a>
        </nav>
        <ThemePicker />
      </div>
    </footer>
  );
}
