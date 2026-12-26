export const photoSlugs:string[];
export function isPhotoTool(slug:string):boolean;
export function photoCopy(locale?:string):Record<"name"|"title"|"description"|"bulkName"|"bulkTitle"|"bulkDesc"|"quality"|"preserve"|"preserveHint"|"dims"|"size"|"original"|"results"|"downloadAll"|"remove"|"formatError"|"limits"|"outputLimit"|"heic"|"jfif"|"webp"|"jpg"|"toJpg"|"toPng"|"toWebp"|"metadata"|"guide",string>;
export function photoDetails(slug:string,locale?:string):{name:string;title:string;description:string;note:string;guide:string};
