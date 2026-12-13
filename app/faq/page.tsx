import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { DiscordIcon } from "@/components/ui/DiscordIcon";
import { ForesightPrefetchLink } from "@/components/ui/ForesightPrefetchLink";
import { archive } from "@/lib/localCatalog";
import { HeaderBar } from "@/components/layout/HeaderBar";
import { Footer } from "@/components/layout/Footer";
import { PageJsonLd } from "@/components/seo/PageJsonLd";
import { createFaqPageJsonLd } from "@/lib/jsonLd";
import { siteConfig } from "@/lib/siteConfig";

const faqTitle = `FAQ · ${siteConfig.siteName}`;
const faqDescription = "Answers to common questions about Minecraft storage tech, how the Storage Catalog works, and where to find help in the community.";

type FaqLink = {
  label: string;
  href: string;
  external?: boolean;
};

type FaqItem = {
  question: string;
  answer: string;
  links?: FaqLink[];
};

const litematica = archive.posts.find(post => post.entry.codes.includes("TT006"));

const faqItems: FaqItem[] = [
  {
    question: "What is the Minecraft Storage Catalog?",
    answer:
      "The Minecraft Storage Catalog is a community collection of storage designs for Java Edition. Search the archive for schematics, read a build guide, or look up a technical term in the dictionary.",
    links: [
      { label: "View guides", href: "https://guide.storagecatalog.org", external: true },
      { label: "Browse the archive", href: "/archives/" },
      { label: "Open the dictionary", href: "/dictionary/" },
      { label: "Join the Discord", href: siteConfig.discordInviteUrl ?? "#", external: true },
    ],
  },
  {
    question: "Where can I find a storage system?",
    answer:
      "Start with Full Systems in the archive. Search within that selection or use tags to narrow it down. The newcomer guide also recommends starter builds.",
    links: [
      { label: "Browse full systems", href: "/archives/?channels=FS,MIS,LS" },
      { label: "View guides", href: "https://guide.storagecatalog.org", external: true },
    ],
  },
  {
    question: "What is the best storage design?",
    answer:
      "Consider how many item types you store, how quickly items arrive, and how much space you have. Compare the features and limitations in each design. For a recommendation, share your requirements on Discord.",
    links: [
      { label: "View guides", href: "https://guide.storagecatalog.org", external: true },
      { label: "Browse the archive", href: "/archives/" },
      { label: "Join the Discord", href: siteConfig.discordInviteUrl ?? "#", external: true },
    ],
  },
  {
    question: "What is a Litematic file? How do I open it?",
    answer:
      "Litematic is a popular schematic format for Minecraft Java Edition. You can open Litematic files with the Litematica mod, which allows you to view and load schematics in-game. It's available on both CurseForge and Modrinth.",
    links: [
      ...(litematica ? [{ label: "How to use Litematica", href: `/archives/${litematica.slug}/` }] : []),
      { label: "Litematica on Modrinth", href: "https://modrinth.com/mod/litematica", external: true },
      { label: "Litematica on CurseForge", href: "https://www.curseforge.com/minecraft/mc-mods/litematica", external: true },
    ],
  },
  {
    question: "Where can I ask for help with storage tech?",
    answer:
      "Join the Storage Catalog Discord for design help, troubleshooting, and feedback from community members and staff.",
    links: [
      { label: "Join Discord", href: siteConfig.discordInviteUrl ?? "#", external: true },
    ],
  },
  {
    question: "How do I design my own storage system?",
    answer:
      "Start by learning the basics of storage tech in the dictionary, then explore existing designs in the archive for inspiration. You can build your design in creative mode and share it with the community for feedback before submitting it to the archive.",
    links: [
      { label: "Open the dictionary", href: "/dictionary/" },
      { label: "Browse the archive", href: "/archives/" },
      { label: "Join the Discord", href: siteConfig.discordInviteUrl ?? "#", external: true },
    ],
  },
  {
    question: "How can I submit my own storage tech designs to the archive?",
    answer:
      "You can submit your designs through our Discord. Look for the #submissions channel and follow the instructions sent by the bot.",
    links: [
      { label: "Open Discord", href: siteConfig.discordInviteUrl ?? "#", external: true },
    ],
  },
  {
    question: "Can beginners use this site?",
    answer:
      "Yes. The beginner guides cover your first item filter and how to choose a starter system. Use the dictionary to look up unfamiliar abbreviations.",
    links: [
      { label: "Beginner guides", href: "https://guide.storagecatalog.org", external: true },
      { label: "Open the dictionary", href: "/dictionary/" },
    ],
  },
  {
    question: "How often is the archive updated?",
    answer:
      "The community reviews new submissions as they arrive. Sort by Latest updates to see revised designs, or Newest additions to see designs that just joined the archive.",
    links: [
      { label: "Latest updates", href: "/archives/" },
      { label: "Newest additions", href: "/archives/?sort=archived" },
    ],
  },
  {
    question: "Is there a way to browse the archive in-game?",
    answer:
      "Yes. The Archive Downloader mod lets you browse and download designs directly in Minecraft.",
    links: [
      { label: "Modrinth", href: "https://modrinth.com/mod/archive-downloader", external: true },
      { label: "CurseForge", href: "https://www.curseforge.com/minecraft/mc-mods/archive-downloader", external: true },
      { label: "Mods & tools", href: "/mods-and-tools/" },
    ],
  },
  {
    question: "Is Bedrock Edition supported?",
    answer:
      "The catalog covers Java Edition. Redstone mechanics differ between editions, so many of these builds will not work in Bedrock. Try the Bedrock Storage Tech Discord for compatible designs.",
    links: [
      { label: "Bedrock Storage Tech Discord", href: "https://discord.gg/RaEWYeU", external: true },
    ],
  },
  {
    question: "How can I use archive data in my own project?",
    answer:
      "You can read the archive data directly from our GitHub repository. This website uses the same files.",
    links: [
      { label: "Archive on GitHub", href: siteConfig.repositoryUrl ?? "#", external: true },
    ],
  },
  {
    question: "How can I contribute to the project?",
    answer:
      "Share a design or give feedback on Discord. To help maintain the archive software and build community tools, join the volunteers at the Llama Collective.",
    links: [
      { label: "Join the Discord", href: siteConfig.discordInviteUrl ?? "#", external: true },
      { label: "Llama Collective", href: "https://llamamc.org/", external: true },
    ],
  }
];

const faqJsonLd = createFaqPageJsonLd({
  path: "/faq/",
  title: faqTitle,
  description: faqDescription,
  imagePath: "/social.png",
  items: faqItems,
});

export const metadata: Metadata = {
  title: faqTitle,
  description: faqDescription,
  metadataBase: new URL(siteConfig.siteUrl),
  openGraph: {
    title: faqTitle,
    description: faqDescription,
    url: "/faq/",
    images: [{ url: "/social.png" }],
  },
  twitter: {
    card: "summary",
    title: faqTitle,
    description: faqDescription,
    images: ["/social.png"],
  },
};

export default function FaqPage() {
  return (
    <>
      <PageJsonLd data={faqJsonLd} />
      <HeaderBar />
      <main id="main" className="info-page faq-page">
        <header className="info-heading">
          <h1>Frequently asked questions</h1>
          <p>Need help with a particular build?</p>
          <a className="inline-link" href={siteConfig.discordInviteUrl} target="_blank" rel="noreferrer">
            <DiscordIcon size={19} /> Ask on Discord <ArrowUpRight size={16} />
          </a>
        </header>
        <div className="questions">
          {faqItems.map((item, i) => (
            <details key={item.question} open={i === 0}>
              <summary>{item.question}<span aria-hidden="true" /></summary>
              <div>
                <p>{item.answer}</p>
                {!!item.links?.length && (
                  <div className="info-links">
                    {item.links.map(link => link.external ? (
                      <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                        {link.label} <ArrowUpRight size={15} />
                      </a>
                    ) : (
                      <ForesightPrefetchLink key={link.href} href={link.href}>
                        {link.label} <ArrowRight size={15} />
                      </ForesightPrefetchLink>
                    ))}
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
