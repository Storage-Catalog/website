"use client";

import { Suspense, type ReactNode } from "react";
import { Download, X } from "lucide-react";
import dynamic from "next/dynamic";
import { Modal } from "../ui/Modal";
import type { CsvViewerState, PdfPageInfo, PdfViewerState } from "./types";

const PdfViewer = dynamic(() => import("../archive/PdfViewer").then(mod => mod.PdfViewer), { ssr: false });
const CsvViewer = dynamic(() => import("../archive/CsvViewer").then(mod => mod.CsvViewer), { ssr: false });

function AttachmentViewer({ file, title, children, page, onClose }: {
  file: PdfViewerState | CsvViewerState;
  title: string;
  children: ReactNode;
  page?: PdfPageInfo;
  onClose(): void;
}) {
  const label = file.title || title;
  return (
    <Modal label={label} className="viewer-modal" onClose={onClose}>
      <header className="viewer-controls">
        <strong title={label}>{label}</strong>
        {!!page?.total && <span role="status">{page.page} / {page.total}</span>}
        <a href={file.src} target="_blank" rel="noreferrer" aria-label="Download">
          <Download size={16} /> <span>Download</span>
        </a>
        <button type="button" aria-label="Close viewer" onClick={onClose}><X size={18} /></button>
      </header>
      <div className="viewer-content">
        <Suspense fallback={<p role="status">Loading {title}…</p>}>{children}</Suspense>
      </div>
      {file.description && <p>{file.description}</p>}
    </Modal>
  );
}

export function PostPdfModal({ pdfViewer, pdfPageInfo, onClose, onPageChange }: {
  pdfViewer: PdfViewerState;
  pdfPageInfo: PdfPageInfo;
  onClose(): void;
  onPageChange(page: number, total: number): void;
}) {
  return (
    <AttachmentViewer file={pdfViewer} title="PDF" page={pdfPageInfo} onClose={onClose}>
      <PdfViewer key={pdfViewer.src} src={pdfViewer.src} onPageChange={onPageChange} />
    </AttachmentViewer>
  );
}

export function PostCsvModal({ csvViewer, onClose }: { csvViewer: CsvViewerState; onClose(): void }) {
  return (
    <AttachmentViewer file={csvViewer} title="Spreadsheet" onClose={onClose}>
      <CsvViewer key={csvViewer.src} src={csvViewer.src} title={csvViewer.title} />
    </AttachmentViewer>
  );
}
