import { archive, dictionary } from "@/lib/localCatalog";
import { buildDictionarySlug } from "@/lib/dictionary";
import { DefinitionGraph, type GraphNode } from "./DefinitionGraph";

// A connected excerpt from the catalog, laid out by hand to keep the names
// readable on narrow screens. Each row lists only references inside this view.
// Term links come from dictionary/entries/*.json references. The design codes
// in each definition's referencedBy field supply the archive links.
const nodes = [
  {
    key: "MF005", links: ["Gametick", "n-Wide tileable", "A/B Tiling"],
    at: [99, 125], small: [48, 117],
    description: "The sorter above uses “gt” for game ticks and “2wt” for a two-block-wide, tileable design.",
  },
  {
    key: "Gametick", links: ["Redstone Tick"],
    at: [255, 66], small: [104, 42],
    description: "One step of the game’s simulation. At normal speed, Minecraft runs 20 game ticks per second.",
  },
  {
    key: "Hopper speed", links: ["Gametick", "Dropper speed", "Loader", "Unloader"],
    at: [459, 110], small: [215, 75],
    description: "One hopper moves an item every eight game ticks, or 2.5 items per second.",
  },
  {
    key: "Loader", links: [],
    at: [667, 74], small: [325, 43],
    description: "A device that fills a shulker box with items, then breaks the full box for collection.",
  },
  {
    key: "AL001", links: ["Loader", "Slice"],
    at: [737, 186], small: [320, 158],
    description: "This shulker loader lets you access the box from below. Its notes link to both “Loader” and “Slice.”",
  },
  {
    key: "Slice", links: [],
    at: [532, 238], small: [241, 227],
    description: "A section of a storage system you can repeat, often by placing copies side by side.",
  },
  {
    key: "n-Wide tileable", links: ["Slice", "Crosstalk", "A/B Tiling"],
    at: [246, 205], small: [119, 199],
    description: "The number before “wt” gives the width of a repeatable slice. A 2wt slice is two blocks wide.",
  },
  {
    key: "A/B Tiling", links: ["Slice"],
    at: [361, 265], small: [52, 254],
    description: "Alternating two versions of a slice lets neighboring copies fit together without interfering.",
  },
  {
    key: "Crosstalk", links: ["Slice"],
    at: [76, 236],
    description: "Interference between neighboring slices, such as a filter unlocking the hopper next to it.",
  },
  {
    key: "Dropper speed", links: ["Gametick"],
    at: [337, 140], small: [171, 132],
    description: "A dropper running at its fastest moves one item every four game ticks, twice the speed of a hopper.",
  },
  {
    key: "BU002", links: ["Hopper speed", "Gametick", "Dropper speed", "Slice"],
    at: [453, 196],
    description: "The “2x” in this box unloader’s name means twice the speed of one hopper.",
  },
  {
    key: "Redstone Tick", links: [],
    at: [69, 47],
    description: "Two game ticks, or one tenth of a second when the game is running at normal speed.",
  },
  {
    key: "Unloader", links: [],
    at: [515, 28],
    description: "A device that takes the contents out of a shulker box.",
  },
  {
    key: "Box splitter", links: ["Hopper speed", "Loader"],
    at: [596, 151],
    description: "A device that unpacks a mixed shulker box and sorts its contents into single-item boxes.",
  },
];

// Sample of actual design codes in the corresponding referencedBy lists.
// Resolve against the local build index, just like the three titled designs.
const designs: Record<string, [string, number, number][]> = {
  "Gametick": [["AB001", 170, 24], ["AC001", 209, 138], ["AB002", 309, 17], ["AL003", 347, 64]],
  "Hopper speed": [["BS002", 421, 15], ["AB003", 396, 47], ["BS003", 552, 76]],
  "Loader": [["AC002", 637, 26], ["AC005", 763, 20], ["FL004", 766, 106], ["FS001", 717, 131]],
  "Slice": [["AC004", 618, 208], ["BD002", 598, 288], ["BD003", 720, 264], ["BD004", 500, 291]],
  "n-Wide tileable": [["CC006", 164, 281], ["MF004", 146, 186], ["LC001", 216, 248]],
  "A/B Tiling": [["AC003", 262, 289], ["BU012", 447, 288]],
  "Unloader": [["BU006", 601, 16], ["BU010", 453, 54]],
  "Redstone Tick": [["CKL001", 19, 100]],
  "Dropper speed": [["DT003", 242, 142], ["LS003", 332, 195]],
  "Box splitter": [["PI004", 536, 194], ["VIP003", 662, 141]],
};

export function DictionaryFeature() {
  const network: GraphNode[] = nodes.flatMap(({ key, at, small, description, links }) => {
    const term = dictionary.entries.find(({ index }) => index.terms[0] === key)?.index;
    const post = archive.posts.find(({ entry }) => entry.codes[0] === key);
    const href = term ? `/dictionary/${buildDictionarySlug(term)}/` : post ? `/archives/${post.slug}/` : null;
    return href ? [{ key, at, small, description, links, href, design: post?.entry.name }] : [];
  });
  for (const [term, points] of Object.entries(designs)) {
    if (!network.some(node => node.key === term)) continue;
    for (const [code, x, y] of points) {
      const post = archive.posts.find(({ entry }) => entry.codes.includes(code));
      if (!post) continue;
      network.push({
        key: code,
        at: [x,y],
        outer: true,
        design: post.entry.name,
        links: [term],
        href: `/archives/${post.slug}/`,
        description: [code, post.entry.authors.join(", "), `References “${term}”`].filter(Boolean).join(" · "),
      });
    }
  }
  return <DefinitionGraph nodes={network} total={dictionary.entries.length} />;
}
