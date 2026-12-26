export const networkCalculatorSlugs:string[];
export const networkCalcLocales:Record<string,Record<string,string>>;
export function isNetworkCalculator(slug:string):boolean;
export function networkCalcDetails(slug:string,locale?:string):{title:string;description:string;method:string;example:string;limits?:string};
