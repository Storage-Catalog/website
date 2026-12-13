import type { ArchiveComment } from "@/lib/types";
import type { ArchiveListItem } from "@/lib/archive";
import { attachmentURL } from "@/lib/github";
import { replaceAttachmentsInText } from "@/lib/utils/attachments";
import { AttachmentCard } from "../ui/Attachments";
import { AuthorInline } from "../ui/Authors";
import { MarkdownText } from "../ui/LinkHelpers";
import { RelativeTime } from "../ui/RelativeTime";
import type { CsvViewerState, LightboxState, PdfViewerState } from "./types";

type Props = {
  post: ArchiveListItem;
  comments: ArchiveComment[];
  channelPath: string;
  entryPath: string;
  onLinkClick(e: React.MouseEvent<HTMLAnchorElement, MouseEvent>): void;
  setLightbox: (lightbox: LightboxState) => void;
  onViewPdf: (pdf: PdfViewerState) => void;
  onViewCsv: (csv: CsvViewerState) => void;
};

export function PostCommentsSection({
  post,
  comments,
  channelPath,
  entryPath,
  onLinkClick,
  setLightbox,
  onViewPdf,
  onViewCsv,
}: Props) {
  if (!comments.length) return null;

  return (
    <section className="post-comments">
      <h2>Comments</h2>
      <ol>
        {comments.map((c) => {
          const attachments = (c.attachments || []).map((att) => ({
            ...att,
            path: att.path ? attachmentURL(channelPath, entryPath, att) : att.path,
          }));
          return (
            <li key={c.id}>
              <div className="comment-meta">
                <AuthorInline a={c.sender} />
                <RelativeTime ts={c.timestamp} />
              </div>
              {c.content ? (
                <div className="reading-text">
                  <MarkdownText text={replaceAttachmentsInText(c.content, attachments)} onLinkClick={onLinkClick} />
                </div>
              ) : null}
              {attachments.length ? (
                <div className="attachment-list">
                  {(c.attachments || []).map((att) => (
                    <AttachmentCard
                      key={att.id}
                      att={att}
                      post={post}
                      context={{ location: "comment", commentId: c.id }}
                      onView={(img) =>
                        setLightbox({
                          src: img.path || img.url,
                          alt: att.description || att.name,
                          mode: "single",
                        })
                      }
                      onViewPdf={onViewPdf}
                      onViewCsv={onViewCsv}
                    />
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
