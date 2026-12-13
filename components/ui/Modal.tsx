"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

type ModalProps = {
  label: string;
  className?: string;
  children: ReactNode;
  onClose(): void;
};

// Use the browser's focus trap, inert background and Escape handling.
export function Modal({ label, className, children, onClose }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={className}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
