export const pdfTargetPresets: number[];
export const MAX_TARGET_KB:number;
export function targetBytesFromKB(value:string|number|null|undefined):number|null;
export type CompressionResult={blob:Blob;original:boolean;targetMet:boolean|null};
export function originalResult(source:Blob,targetBytes:number|null):CompressionResult;
export function compressRenderedPages<T extends {widthPt:number;heightPt:number}>(source:Blob,pages:T[],targetBytes:number|null,encode:(page:T,scale:number,quality:number)=>Promise<Uint8Array>,onProgress?:(attempt:number,total:number)=>void):Promise<CompressionResult>;
