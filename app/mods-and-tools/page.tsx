import { ArrowUpRight } from "lucide-react";
import { ResourcePreview } from "@/components/ui/ResourcePreview";
import { HeaderBar } from "@/components/layout/HeaderBar";
import { Footer } from "@/components/layout/Footer";
import { siteConfig } from "@/lib/siteConfig";
import type { Metadata } from "next";
import { PageJsonLd } from "@/components/seo/PageJsonLd";
import { createCollectionPageJsonLd } from "@/lib/jsonLd";

const modsAndToolsTitle = `Mods and tools · ${siteConfig.siteName}`;
const modsAndToolsDescription = "Mods and tools for planning item layouts, downloading Minecraft storage designs and testing redstone timing.";

export const metadata: Metadata = {
  title: modsAndToolsTitle,
  description: modsAndToolsDescription,
  metadataBase: new URL(siteConfig.siteUrl),
  openGraph: {
    title: modsAndToolsTitle,
    description: modsAndToolsDescription,
    url: `/mods-and-tools/`,
    images: [
      {
        url: `/mods/st2downloader.png`
      },
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: modsAndToolsTitle,
    description: modsAndToolsDescription,
    images: ["/mods/st2downloader.png"]
  },
};

const resources = [
  {
    title: "Archive Downloader",
    action: "View on GitHub",
    description:
      "Browse the Storage Catalog and other technical archives in Minecraft. Download a schematic without leaving your world.",
    url: "https://github.com/Llama-Collective/Archive-Downloader",
    imageSrc: "/mods/st2downloader.png",
    imageAlt: "Archive Downloader preview",
  },
  {
    title: "Item Layout Tool",
    action: "Open layout tool",
    description:
      "Plan which items go in each chest, check your layout from above or from the front, then export a schematic.",
    url: "https://layout.storagecatalog.org/",
    imageSrc: "/layout_tool.webp",
    imageAlt: "Item Layout Tool preview",
  },
  {
    title: "Redstone Multimeter",
    action: "View on Modrinth",
    description:
      "Record redstone signals on a timeline. Compare changes within a single game tick to find out why a circuit misfires.",
    url: "https://modrinth.com/mod/redstone-multimeter",
    imageSrc: "/mods/rsmmguide.png",
    imageAlt: "Redstone Multimeter preview",
  },
];

const modsAndToolsJsonLd = createCollectionPageJsonLd({
  path: "/mods-and-tools/",
  title: modsAndToolsTitle,
  description: modsAndToolsDescription,
  imagePath: "/mods/st2downloader.png",
  items: resources.map((resource) => ({
    name: resource.title,
    description: resource.description,
    url: resource.url,
    type: "SoftwareApplication",
    imagePath: resource.imageSrc,
    extra: {
      applicationCategory: "GameUtilityApplication",
    },
  })),
});

export default function ModsAndToolsPage() {
  return (
    <>
      <PageJsonLd data={modsAndToolsJsonLd} />
      <HeaderBar />
      <main id="main" className="info-page resources-page">
        <header className="info-heading">
          <h1>Mods &amp; tools</h1>
        </header>
        {resources.map(resource => (
          <article className="resource" key={resource.title}>
            <ResourcePreview src={resource.imageSrc} alt={resource.imageAlt} />
            <div>
              <h2>{resource.title}</h2>
              <p>{resource.description}</p>
              <div className="info-links">
                <a href={resource.url} target="_blank" rel="noreferrer">{resource.action} <ArrowUpRight size={16} /></a>
                {resource.title === "Archive Downloader" && (
                  <>
                    <a href="https://modrinth.com/mod/archive-downloader" target="_blank" rel="noreferrer">Modrinth <ArrowUpRight size={16} /></a>
                    <a href="https://www.curseforge.com/minecraft/mc-mods/archive-downloader" target="_blank" rel="noreferrer">CurseForge <ArrowUpRight size={16} /></a>
                  </>
                )}
              </div>
            </div>
          </article>
        ))}
      </main>
      <Footer />
    </>
  );
}
