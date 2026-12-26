export const networkLookupSlugs:string[];
export function isNetworkLookup(s:string):boolean;
export const networkLookupLocales:Record<string,Record<string,string>>;
export function lookupDetails(slug:string,locale:string):{title:string;description:string;method:string;example:string;limits:string};
export function lookupReferences(s:string):[string,string][];
