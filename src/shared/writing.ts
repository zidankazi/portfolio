export type Post = {slug:string;title:string;date:string;description:string;draft:boolean;minutes:number;html:string};

export const longDate=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
