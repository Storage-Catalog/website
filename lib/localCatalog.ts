// The preview build writes both files. The landing page can render without
// fetching the live archive or loading a search model.
import archiveSnapshot from "./generated/archive-index.json";
import dictionarySnapshot from "./generated/dictionary-index.json";
import type { ArchiveIndex, DictionaryIndex } from "./archive";

export const archive = archiveSnapshot as ArchiveIndex;
export const dictionary = dictionarySnapshot as DictionaryIndex;
