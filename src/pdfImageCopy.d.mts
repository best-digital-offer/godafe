export const pdfImageSlugs:string[];
export const pdfImageLocales:string[];
export function isPdfImageTool(slug:string):boolean;
export function pdfImageCopy(locale?:string):Record<string,string>;
export function pdfImageDetails(slug:string,locale?:string):{name:string;title:string;description:string;note:string;guide:string};
