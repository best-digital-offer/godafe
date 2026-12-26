export const localNetworkSlugs:string[],localNetworkLocales:Record<string,Record<string,string>>;
export function isLocalNetworkTool(slug:string):boolean;
export function localNetworkDetails(slug:string,locale?:string):{title:string;description:string;method:string;example:string;limits:string};
export function localNetworkRelated(slug:string):string[];
export function localNetworkReferences(slug:string,locale:string):string[][];
