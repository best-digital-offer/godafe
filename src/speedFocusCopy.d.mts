export const speedFocusSlugs:string[],speedFocusLocales:Record<string,Record<string,string>>;
export function isSpeedFocus(slug:string):boolean;
export function speedFocusDetails(slug:string,locale?:string):{title:string;description:string;method:string;example:string;limits:string};
export function speedFocusRelated(slug:string):string[];
export function speedFocusReferences(locale:string):string[][];
