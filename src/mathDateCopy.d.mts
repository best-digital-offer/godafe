export const mathDateSlugs:string[];
export const mathDateLocales:string[];
export function isMathDateTool(slug:string):boolean;
export function mathDateCopy(locale?:string):Record<string,string>;
export function mathDateDetails(slug:string,locale?:string):{name:string;title:string;description:string;note:string};
