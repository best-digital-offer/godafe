export type PercentMode="of"|"ratio"|"change"|"increase"|"decrease";
export function percentage(mode:PercentMode,a:number,b:number):number;
export function parseDate(value:string):number;
export function isoDate(day:number):string;
export function dateDifference(start:number,end:number,inclusive?:boolean):{days:number;weeks:number;remainder:number;weekdays:number};
export function dateOffset(start:number,offset:{years:number;months:number;weeks:number;days:number},direction:1|-1):number;
