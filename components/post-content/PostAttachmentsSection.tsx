import type { Attachment } from "@/lib/types";
import type { ArchiveListItem } from "@/lib/archive";
import { AttachmentCard } from "../ui/Attachments";
import type { CsvViewerState, LightboxState, PdfViewerState } from "./types";

type Props = {
  post: ArchiveListItem;
  title?: string;
  id?: string;
  attachments: Array<Attachment & { path?: string }>;
  setLightbox: (lightbox: LightboxState) => void;
  onViewPdf: (pdf: PdfViewerState) => void;
  onViewCsv: (csv: CsvViewerState) => void;
};

export function PostAttachmentsSection({ post, attachments, setLightbox, onViewPdf, onViewCsv, id, title = "Files" }: Props) {
  if (!attachments.length) return null;

  return (
    <section id={id} tabIndex={id ? -1 : undefined} className="post-attachments">
      <h2>{title} {attachments.length > 1 && <small>{attachments.length}</small>}</h2>
      <div className="attachment-list">
        {attachments.map((att) => (
          <AttachmentCard
            key={att.id}
            att={att}
            post={post}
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
    </section>
  );
}
