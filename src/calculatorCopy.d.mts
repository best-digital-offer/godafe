export const calculatorSlugs:string[];
export function isCalculatorTool(slug:string):boolean;
export function calculatorCopy(locale?:string):Record<string,string>;
export function calculatorDetails(slug:string,locale?:string):{name:string;title:string;description:string;note:string};
