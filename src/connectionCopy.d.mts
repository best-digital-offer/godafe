export const connectionSlugs:string[],connectionLocales:Record<string,Record<string,string>>;
export function isConnectionTool(slug:string):boolean;
export function connectionDetails(slug:string,locale?:string):{title:string;description:string;method:string;example:string;limits:string};
export function connectionRelated(slug:string):string[];
export function connectionReferences(slug:string,locale:string):string[][];
