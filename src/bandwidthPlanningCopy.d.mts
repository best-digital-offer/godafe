export const planningSlugs:string[];
export const planningLocales:Record<string,Record<string,string>>;
export function isPlanningTool(slug:string):boolean;
export function planningDetails(slug:string,locale?:string):{title:string;description:string;method:string;example:string;limits:string};
export function planningReferences(slug:string):string[][];
