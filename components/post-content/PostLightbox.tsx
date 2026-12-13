import type { Image as ArchiveImage } from "@/lib/types";
import type { LightboxState } from "./types";
import { Modal } from "../ui/Modal";
import { PostGallery } from "./PostGallery";

type Props = {
  lightbox: LightboxState;
  images: ArchiveImage[];
  activeImageIndex: number;
  setActiveImageIndex(index: number): void;
  onClose(): void;
};

export function PostLightbox({ lightbox, images, activeImageIndex, setActiveImageIndex, onClose }: Props) {
  const single = lightbox.mode === "single";
  return (
    <Modal className="gallery-modal" label="Full-size image" onClose={onClose}>
      <PostGallery
        images={single ? [{ id: "attachment", url: lightbox.src, description: lightbox.alt, name: lightbox.alt }] : images}
        activeImageIndex={single ? 0 : activeImageIndex}
        setActiveImageIndex={setActiveImageIndex}
        onClose={onClose}
      />
    </Modal>
  );
}
