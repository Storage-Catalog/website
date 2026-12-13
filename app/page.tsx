import Image from "next/image";
import { DiscordIcon } from "@/components/ui/DiscordIcon";
import { ForesightPrefetchLink as Link } from "@/components/ui/ForesightPrefetchLink";
import { ArrowRight, ArrowUpRight, BookOpen, Box, Grid2x2, Wrench } from "lucide-react";
import { HeaderBar } from "@/components/layout/HeaderBar";
import { Footer } from "@/components/layout/Footer";
import { LegacyRedirect } from "@/components/home/LegacyRedirect";
import { Showcase } from "@/components/home/Showcase";
import { DictionaryFeature } from "@/components/home/DictionaryFeature";
import { ArchiveTopics } from "@/components/home/ArchiveTopics";
import { WeeklyClasses } from "@/components/home/WeeklyClasses";
import { siteConfig } from "@/lib/siteConfig";
import { PageJsonLd } from "@/components/seo/PageJsonLd";
import { createCollectionPageJsonLd } from "@/lib/jsonLd";
import { archive } from "@/lib/localCatalog";
import { filterPosts } from "@/lib/filtering";

export const dynamic = "force-static";

// Topic links use the same channel codes as saved searches in the archive.
const subjects = [
  { illustration: "storage", name: "Storage Systems", channels: ["FS", "MIS", "LS"] },
  { illustration: "sorting", name: "Item Sorting", channels: ["MF", "HS", "US", "OIP", "VIP", "SSU"] },
  { illustration: "boxes", name: "Box Processing", channels: ["FL", "ML", "AL", "OL", "BU", "BS", "FLS", "BW", "OBP", "TD", "BD", "OD", "VBS", "PU"] },
  { illustration: "transport", name: "Cart Tech", query: "cart" },
  { illustration: "logic", name: "Redstone Logic", channels: ["CC", "LC"] },
  { illustration: "reference", name: "Misc Reference", channels: ["IL", "TG", "TT", "RD"] },
];

export default function Home() {
  const { posts } = archive;
  const litematica = posts.find(({ entry }) => entry.codes.includes("TT006"));
  const feature = posts.find(({ entry }) => entry.codes.includes("MF005"));
  const topics = subjects.map(({ name, illustration, channels, query }) => ({
    name,
    illustration,
    href: channels ? `/archives/?channels=${channels.join(",")}` : `/archives/?q=${query}&ai=0`,
    count: filterPosts(posts, {
      q: query ?? "", selectedChannels: channels ?? [],
      selectedAuthors: [], includeTags: [], excludeTags: [], sortKey: "newest", tagMode: "AND",
    }).length,
  }));
  const homeJsonLd = createCollectionPageJsonLd({
    path: "/",
    title: siteConfig.siteName,
    description: siteConfig.siteDescription,
    type: "WebPage",
    imagePath: "/social.png",
    numberOfItems: topics.length,
    items: topics.map(({ name, href }) => ({
      name,
      url: href,
      type: "CollectionPage",
    })),
  });

  return (
    <>
      <PageJsonLd data={homeJsonLd} />
      <LegacyRedirect />
      <HeaderBar />
      <main id="main">
        <Showcase post={feature} />

        <section className="home-designs">
          <div className="wrap">
            <div className="section-heading">
              <h2 className="section-title">Explore the archive</h2>
              <Link className="inline-link" href="/archives/">All {posts.length} entries <ArrowRight size={17} /></Link>
            </div>
            <ArchiveTopics topics={topics} />
          </div>
        </section>

        <DictionaryFeature />

        <section className="wrap home-resources">
          <h2 className="section-title">Builder resources</h2>
          <div className="resource-list">
              <a href="https://guide.storagecatalog.org" target="_blank" rel="noreferrer">
                <BookOpen /><span><strong>Beginner guides</strong>Build your first item filter or choose a starter system.</span><ArrowUpRight />
              </a>
              <a href="https://layout.storagecatalog.org/" target="_blank" rel="noreferrer">
                <Grid2x2 /><span><strong>Item Layout Tool</strong>Assign items to chests and export your plan as a schematic.</span><ArrowUpRight />
              </a>
              {litematica && (
                <Link href={`/archives/${litematica.slug}/`}>
                  <Box /><span><strong>{litematica.entry.name}</strong>Load a schematic and place it in your world.</span><ArrowRight />
                </Link>
              )}
              <Link href="/mods-and-tools/">
                <Wrench /><span><strong>Mods &amp; tools</strong>Test your designs and browse schematics in-game.</span><ArrowRight />
              </Link>
          </div>
        </section>

        <WeeklyClasses />

        <section className="community">
          <div className="wrap community-inner">
            <div className="community-copy">
              <h2 id="community" className="section-title" tabIndex={-1}>Meet the community</h2>
              <p>Share a design in <strong>#submissions</strong>, ask other builders for feedback, or get help from the storage tech assistant on Discord.</p>
              <div className="community-actions">
                <Link className="inline-link" href="/about/">About the catalog <ArrowRight size={16} /></Link>
                <a className="button" href={siteConfig.discordInviteUrl} target="_blank" rel="noreferrer">
                  <DiscordIcon /> Join Discord
                </a>
              </div>
            </div>
            <Image className="community-banner" src="/banner.webp" alt="" width={1600} height={541} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
