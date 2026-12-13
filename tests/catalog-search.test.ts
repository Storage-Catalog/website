import assert from "node:assert/strict";
import test from "node:test";
import type { ArchiveListItem } from "../lib/archive";
import type { IndexedDictionaryEntry } from "../lib/types";
import {
  computeAuthorCounts, computeChannelCounts, computeTagCounts, filterByFacets, searchDesigns, searchTerms,
} from "../lib/filtering";
import { getArchiveSlugInfo, referenceKind } from "../lib/utils/urls";
import { siteConfig } from "../lib/siteConfig";

function design(codes: string[], name: string, author: string, tags: string[]): ArchiveListItem {
  const code = codes[0].replace(/\d+$/, "");
  return {
    slug: codes[0],
    channel: { code, name: code, category: "Systems", path: code, description: "", availableTags: [] },
    entry: {
      id: codes[0], codes, name, path: codes[0], authors: [author], tags,
      updatedAt: 1000, archivedAt: 1000, mainImagePath: null,
    },
  };
}

const posts = [
  design(["MF001"], "Sorting wall", "Builder", ["Functional"]),
  design(["CC002"], "Timer", "Red", ["Untested"]),
  design(["AC003", "OIP003"], "Crafter", "Builder", ["Functional", "Recommended"]),
];

test("exact text results come first, followed once by each related design in score order", () => {
  const { matches, related } = searchDesigns(posts, "wall", {
    mf001: .95, cc002: .5, ac003: .3, oip003: .7, unknown: .99,
  });
  assert.deepEqual(matches, [posts[0], posts[2], posts[1]]);
  assert.deepEqual(related, { ac003: .7, cc002: .5 });
  assert.deepEqual(searchDesigns(posts, "oip003").matches, [posts[2]]);
  assert.deepEqual(searchDesigns(posts, "functional builder").matches, [posts[0], posts[2]]);
});

test("AI-only matches participate in channel, tag and author counts and filtering", () => {
  const { matches } = searchDesigns(posts, "craft automatically", { ac003: .7, cc002: .52 });
  assert.deepEqual(computeChannelCounts(matches), { AC: 1, CC: 1 });
  assert.deepEqual(computeAuthorCounts(matches), { builder: 1, red: 1 });
  assert.deepEqual(computeTagCounts(matches), { functional: 1, recommended: 1, untested: 1 });
  const filters = {
    selectedAuthors: ["BUILDER"], selectedChannels: ["AC"], includeTags: ["functional", "recommended"],
    excludeTags: [], tagMode: "AND" as const,
  };
  assert.deepEqual(filterByFacets(matches, filters), [posts[2]]);
  assert.deepEqual(filterByFacets(matches, { ...filters, excludeTags: ["functional"] }), []);
  assert.deepEqual(filterByFacets(matches, { ...filters, selectedChannels: ["CC"] }), []);
  assert.deepEqual(filterByFacets(matches, { ...filters, selectedAuthors: ["Red"] }), []);
});

test("dictionary aliases and design codes can use the same set of search scores", () => {
  const terms: IndexedDictionaryEntry[] = [
    { index: { id: "101", terms: ["Multi Item Sorter", "MIS"], summary: "", updatedAt: 1 } },
    { index: { id: "102", terms: ["Hopper"], summary: "", updatedAt: 2 } },
  ];
  const { matches, related } = searchTerms(terms, "mis", { "101": .7, "102": .6, ac003: .9 });
  assert.deepEqual(matches, terms);
  assert.deepEqual(related, { "102": .6 });
});

test("numbered archive pages have no post slug", () => {
  const info = (path: string) => getArchiveSlugInfo(new URL(path, "https://catalog.example"));
  assert.equal(info("/archives/page/2/").slug, null);
  assert.equal(info("/archives/page/2?q=box").slug, null);
  assert.equal(info("/archives/MF005-Simple-Slot-Reservation-MIS/").slug, "MF005-Simple-Slot-Reservation-MIS");
});

test("inline links distinguish definitions, designs, Discord and other destinations", () => {
  assert.equal(referenceKind("/dictionary/123-Multi-Item-Sorter/"), "definition");
  assert.equal(referenceKind("/archives/MF005-Sorter/?did=123"), "definition");
  assert.equal(referenceKind(siteConfig.siteUrl + "/archives/MF005-Sorter/#files"), "design");
  assert.equal(referenceKind("/archives/page/2/"), "internal");
  assert.equal(referenceKind("/archives/?channels=MIS"), "internal");
  assert.equal(referenceKind("https://discord.gg/storage-tech"), "discord");
  assert.equal(referenceKind("//ptb.discord.com/channels/1/2"), "discord");
  assert.equal(referenceKind("https://discordapp.com/channels/1/2"), "discord");
  assert.equal(referenceKind("https://discord.com.example.org/archives/XYZ/?did=1"), "external");
  assert.equal(referenceKind("https://example.org/dictionary/123/"), "external");
});

test("the dictionary opens exact aliases before mentions, and respects explicit date sorting", () => {
  const mention = { index: { id: "1", terms: ["Box sorter"], summary: "Uses an MIS", updatedAt: 3 } };
  const partial = { index: { id: "2", terms: ["MIS input"], summary: "", updatedAt: 2 } };
  const exact = { index: { id: "3", terms: ["Multi Item Sorter", "MIS"], summary: "", updatedAt: 1 } };
  const list = [mention, partial, exact];
  assert.deepEqual(searchTerms(list, " mIs ").matches, [exact, partial, mention]);
  assert.deepEqual(searchTerms(list, "mis", undefined, "updated").matches, list);
  assert.deepEqual(searchTerms(list, "").matches, list);
});
