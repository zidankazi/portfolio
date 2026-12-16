export type Post = {slug:string;title:string;date:string;description:string;draft:boolean;minutes:number;html:string;href?:string};

// a post can live somewhere else on the site, like /inkling
export const postPath=(post:Post)=>post.href ?? '/writing/'+post.slug;

export const longDate=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
