import type { ArchiveListItem } from "@/lib/archive";
import type { GlobalTag, IndexedDictionaryEntry } from "@/lib/types";
import { getPostPreview } from "@/lib/previews";
import { sortTagsForDisplay } from "@/lib/utils/tagDisplay";
import { LoadingImage } from "../ui/LoadingImage";
import { TagPill } from "../ui/Tags";
import { AuthorNames } from "../ui/ArchiveFilterLink";
import { ForesightPrefetchLink } from "../ui/ForesightPrefetchLink";

type Props = {
  href: string;
  post?: ArchiveListItem;
  term?: IndexedDictionaryEntry;
  globalTags?: GlobalTag[];
};

export default function ResultPreview({ href, post, term, globalTags }: Props) {
  if (term) {
    const { terms, summary } = term.index;
    return (
      <div className="preview-term">
        <span className="eyeline">Storage dictionary</span>
        <strong><ForesightPrefetchLink href={href} tabIndex={-1}>{terms[0]}</ForesightPrefetchLink></strong>
        {terms.length > 1 && <small>{terms.slice(1).join(" · ")}</small>}
        <p>{summary}</p>
      </div>
    );
  }
  if (!post) return null;
  const { entry, channel } = post;
  const src = getPostPreview(post);
  const tags = sortTagsForDisplay(entry.tags, globalTags);
  return (
    <>
      {src && (
        <div className="preview-image grid-paper">
          <LoadingImage key={src} src={src} fill unoptimized alt="" loading="eager" />
        </div>
      )}
      <div className="preview-description">
        <small><b>{entry.codes[0]}</b> {channel.name.replaceAll("-", " ")}</small>
        <strong><ForesightPrefetchLink href={href} tabIndex={-1}>{entry.name}</ForesightPrefetchLink></strong>
        {!!entry.authors.length && <p>by <AuthorNames names={entry.authors} /></p>}
        {!!tags.length && <div className="tag-list">
          {tags.slice(0, 2).map(name => <TagPill key={name} name={name} globalTags={globalTags} link />)}
        </div>}
      </div>
    </>
  );
}
