export const fileUnits:Record<string,number>;
export const rateUnits:Record<string,number>;
export const timeUnits:Record<string,number>;
export function transferSeconds(size:string|number,sizeUnit:string,rate:string|number,rateUnit:string):number|null;
export function requiredMbps(size:string|number,sizeUnit:string,duration:string|number,timeUnit:string):number|null;
export function convertRate(rate:string|number,from:string,to:string):number|null;
export function transferVolume(rate:string|number,rateUnit:string,duration:string|number,timeUnit:string,outUnit:string):number|null;
export function activityPlan(rows:{count:string|number;down:string|number;up:string|number}[],headroom:string|number):{down:number;up:number;totalDown:number;totalUp:number}|null;
