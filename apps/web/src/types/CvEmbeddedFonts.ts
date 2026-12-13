import type { PDFFont } from 'pdf-lib';

export interface CvEmbeddedFonts {
  regular: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
  boldItalic: PDFFont;
}
