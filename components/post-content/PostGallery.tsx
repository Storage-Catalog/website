import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import type { Image as ArchiveImage } from "@/lib/types";
import { LoadingImage } from "../ui/LoadingImage";

type Props = {
  images: Pick<ArchiveImage, "id" | "name" | "description" | "url" | "path">[];
  activeImageIndex: number;
  setActiveImageIndex(index: number): void;
  preloadImage?: boolean;
  onOpen?(): void;
  onClose?(): void;
};

export function PostGallery({ images, activeImageIndex, setActiveImageIndex, preloadImage, onOpen, onClose }: Props) {
  const index = Math.max(0, Math.min(images.length - 1, activeImageIndex));
  const active = images[index];
  const strip = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  // Reveal the thumbnail without scrolling the document or the open dialog.
  useEffect(() => {
    const row = strip.current;
    const thumb = row?.children[index] as HTMLElement | undefined;
    if (!row || !thumb) return;
    const left = thumb.offsetLeft;
    const right = left + thumb.offsetWidth;
    if (left < row.scrollLeft) row.scrollLeft = left;
    if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth;
  }, [index]);

  if (!active) return null;
  const many = images.length > 1;
  function step(delta: number) {
    setActiveImageIndex(Math.min(images.length - 1, Math.max(0, index + delta)));
  }

  return (
    <figure className="gallery" aria-label="Design images" onKeyDown={event => {
      if (!many || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    }}>
      <div className="gallery-frame grid-paper">
        {onClose && <button type="button" aria-label="Close image" className="gallery-control gallery-close" onClick={onClose}><X size={20} /></button>}
        <div
          className="gallery-image"
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            dragged.current = false;
            if (!many) return;
            origin.current = { x: event.clientX, y: event.clientY };
            (event.target as Element).setPointerCapture(event.pointerId);
          }}
          onPointerCancel={() => { origin.current = null; }}
          onPointerUp={event => {
            if (!origin.current || !event.isPrimary) return;
            const dx = event.clientX - origin.current.x;
            const dy = event.clientY - origin.current.y;
            origin.current = null;
            if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
            dragged.current = true;
            step(dx < 0 ? 1 : -1);
          }}
        >
          <LoadingImage
            src={active.path || active.url}
            alt={active.description || active.name}
            draggable={false}
            fill unoptimized
            preload={preloadImage}
            fetchPriority={preloadImage ? "high" : "auto"}
          />
          {onOpen && (
            <button className="gallery-enlarge" aria-label="View full-size image" type="button"
              onClick={event => { if (!dragged.current || event.detail === 0) onOpen(); }}>
              <span className="gallery-control"><Maximize2 size={17} /></span>
            </button>
          )}
        </div>
        {many && (
          <>
            <button type="button" className="gallery-control gallery-prev" aria-label="Previous image"
              disabled={index === 0} onClick={() => step(-1)}><ChevronLeft size={21} /></button>
            <button type="button" className="gallery-control gallery-next" aria-label="Next image"
              disabled={index === images.length - 1} onClick={() => step(1)}><ChevronRight size={21} /></button>
            <span className="gallery-count" role="status">{index + 1} / {images.length}</span>
          </>
        )}
      </div>
      {active.description && <figcaption>{active.description}</figcaption>}
      {many && (
        <div ref={strip} className="gallery-strip">
          {images.map((image, i) => (
            <button key={image.id} type="button" aria-pressed={index === i}
              aria-label={`Show image ${i + 1}`} className="grid-paper"
              title={image.description || image.name} onClick={() => setActiveImageIndex(i)}>
              <LoadingImage src={image.path || image.url} alt="" fill unoptimized />
            </button>
          ))}
        </div>
      )}
    </figure>
  );
}
