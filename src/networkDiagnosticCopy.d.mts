export const networkDiagnosticSlugs:string[];
export const networkDiagnosticLocales:Record<string,Record<string,string>>;
export function isNetworkDiagnostic(slug:string):boolean;
export function diagnosticDetails(slug:string,locale:string):{title:string;description:string;method:string;example:string;limits:string;manual:string};
export function diagnosticReferences(slug:string):[string,string][];
