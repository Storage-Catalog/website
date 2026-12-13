"use client";

import { ArrowLeft } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Definition, type DefinitionProps } from "../dictionary/Definition";
import { Modal } from "../ui/Modal";

type Props = DefinitionProps & {
  onClose(): void;
  variant?: "modal" | "inline";
};

export function DictionaryModal({ variant = "modal", onClose, ...props }: Props) {
  const content = useRef<HTMLDivElement>(null);
  const id = props.entry.index.id;
  useLayoutEffect(() => {
    if (content.current) content.current.scrollTop = 0;
  }, [id]);

  if (variant === "inline") {
    return (
      <div className="definition-inline">
        <button className="inline-link" onClick={onClose}><ArrowLeft size={16} /> All terms</button>
        <Definition key={id} {...props} />
      </div>
    );
  }

  return (
    <Modal label="Dictionary definition" className="definition-modal" onClose={onClose}>
      <div className="definition-scroll" ref={content}>
        <Definition key={id} {...props} onClose={onClose} />
      </div>
    </Modal>
  );
}
