export const PDF_PAGE_LIMITS:{files:number;fileBytes:number;totalBytes:number;pages:number;outputs:number;ranges:number};
export type PdfPageResult={bytes:Uint8Array;name:string;mime:string;pages:number;outputs:number};
export type PdfSplitMode="extract"|"ranges"|"each";
export function countPdfPages(file:File):Promise<number>;
export function parsePdfRanges(value:string,total:number):number[][];
export function mergePdfFiles(files:File[]):Promise<PdfPageResult>;
export function splitPdf(file:File,mode:PdfSplitMode,value?:string):Promise<PdfPageResult>;
