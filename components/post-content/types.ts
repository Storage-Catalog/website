export type LightboxState =
  | { mode: "gallery" }
  | { mode: "single"; src: string; alt: string };

export type PdfViewerState = {
  src: string;
  title?: string;
  description?: string;
};

export type CsvViewerState = {
  src: string;
  title?: string;
  description?: string;
};

export type PdfPageInfo = {
  page: number;
  total: number;
};
