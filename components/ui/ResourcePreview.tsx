"use client";

import Image from "next/image";
import { Maximize2, X } from "lucide-react";
import { useState } from "react";
import { Modal } from "./Modal";

type Props = { src: string; alt: string };

export function ResourcePreview({ src, alt }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="resource-image" onClick={() => setOpen(true)} aria-label={`Enlarge ${alt}`}>
        <Image src={src} alt={alt} fill unoptimized />
        <span className="gallery-control"><Maximize2 size={16} /></span>
      </button>
      {open && (
        <Modal className="gallery-modal resource-modal" onClose={() => setOpen(false)} label={alt}>
          <Image src={src} alt={alt} fill unoptimized />
          <button type="button" aria-label="Close preview" className="gallery-control gallery-close" onClick={() => setOpen(false)}>
            <X size={19} />
          </button>
        </Modal>
      )}
    </>
  );
}
