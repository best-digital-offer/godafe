export function localTarget(value:string,ipOnly?:boolean):{host:string;version:number|null}|null;
export function localCommands(kind:string,value:string,port?:string|number):string[][]|null;
export function traceRows(text:string):{hop:number;line:string}[]|null;
export function signalNoise(signal:string|number,noise:string|number):number|null;
export function lowestChannel(values:(string|number)[]):{value:number;channels:number[]}|null;
export function linkRatio(measured:string|number,link:string|number):number|null;
