import {cp,mkdir,rm,writeFile} from 'node:fs/promises';
await rm('.vercel/output',{recursive:true,force:true});
await mkdir('.vercel/output/functions/site.func',{recursive:true});
await cp('public','.vercel/output/static',{recursive:true});
await cp('dist/assets','.vercel/output/static/assets',{recursive:true});
await cp('dist/server.mjs','.vercel/output/functions/site.func/index.mjs');
await writeFile('.vercel/output/functions/site.func/.vc-config.json',JSON.stringify({runtime:'nodejs24.x',handler:'index.mjs',launcherType:'Nodejs',shouldAddHelpers:true}));
// /inkling is its own vercel project (zidankazi/inkling), proxied in before anything here
const inkling=[{src:'^/inkling$',status:308,headers:{Location:'/inkling/'}},{src:'^/inkling/(.*)$',dest:'https://inkling-phi-two.vercel.app/inkling/$1'}];
await writeFile('.vercel/output/config.json',JSON.stringify({version:3,routes:[...inkling,{handle:'filesystem'},{src:'/(.*)',dest:'/site'}]}));
