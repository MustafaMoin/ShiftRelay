declare module "pdf-parse/lib/pdf-parse.js" {
  interface PdfParseResult {
    numpages: number;
    text: string;
  }
  const pdfParse: (dataBuffer: Buffer, options?: { max?: number }) => Promise<PdfParseResult>;
  export default pdfParse;
}
