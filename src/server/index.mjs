import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assets from '../../dist/assets.json' with {type:'json'};
import {response} from './routes.ts';
import {SpotifyClient} from './spotify.ts';

const client=new SpotifyClient({id:process.env.SPOTIFY_CLIENT_ID??'',secret:process.env.SPOTIFY_CLIENT_SECRET??'',refresh:process.env.SPOTIFY_REFRESH_TOKEN??''});

const types={'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.mp4':'video/mp4','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};

const cacheFor=path=>path.startsWith('/assets/')||path.startsWith('/fonts/')?'public, max-age=31536000, immutable':path.startsWith('/shared/')?'public, max-age=300, stale-while-revalidate=604800':'public, max-age=3600';

async function serveFile(req,res,path) {
  const root=resolve(path.startsWith('/assets/')||path.startsWith('/shared/')?'dist':'public');
  const file=resolve(root,'.'+path);
  if(!file.startsWith(root+sep)) return false;
  try {
    const info=await stat(file);
    if(!info.isFile()) return false;
    const body=await readFile(file);
    const headers={'Accept-Ranges':'bytes','Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':cacheFor(path)};
    if(req.headers.range) {
      const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      let start=range?.[1]?Number(range[1]):Math.max(0,body.length-Number(range?.[2]??0));
      let end=range?.[1]?range[2]?Math.min(body.length-1,Number(range[2])):body.length-1:body.length-1;
      if(!range || !range[1]&&!range[2] || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start>end || start>=body.length) {res.writeHead(416,{'Content-Range':`bytes */${body.length}`});res.end();return true;}
      res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${body.length}`,'Content-Length':end-start+1});
      res.end(req.method==='HEAD'?undefined:body.subarray(start,end+1));return true;
    }
    res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':cacheFor(path),'Content-Length':body.length});
    res.end(req.method==='HEAD'?undefined:body);return true;
  } catch(error) { if(error.code==='ENOENT'||error.code==='ENOTDIR') return false;throw error; }
}

export async function handler(req,res) {
  try {
    const url=new URL(req.url,'http://localhost');
    let path;
    try { path=decodeURIComponent(url.pathname); } catch { res.writeHead(400);res.end('Bad request');return; }
    if(req.method!=='GET'&&req.method!=='HEAD') {res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
    if(process.env.INKLING_ORIGIN && /^\/inkling(\/|$)/.test(path)) {
      // local only: show a running copy of /inkling under this origin, like the real proxy does
      const upstream=await fetch(process.env.INKLING_ORIGIN+req.url,{redirect:'manual'});
      res.writeHead(upstream.status,{'Content-Type':upstream.headers.get('content-type')??'application/octet-stream',...(upstream.headers.get('location')?{Location:upstream.headers.get('location')}:{})});
      res.end(req.method==='HEAD'?undefined:Buffer.from(await upstream.arrayBuffer()));return;
    }
    if(await serveFile(req,res,path)) return;
    const result=await response(path,client,assets.script,assets.stylesheet);
    res.writeHead(result.status,{'Content-Type':result.content_type,'Cache-Control':result.cache_control,'X-Content-Type-Options':'nosniff',...result.headers});
    res.end(req.method==='HEAD'?undefined:result.body);
  } catch(error) {
    console.error('Request failed:',error.message);
    res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'});res.end('Something went wrong.');
  }
}

if(process.argv[1] && fileURLToPath(import.meta.url)===resolve(process.argv[1])) {
  const index=process.argv.indexOf('--port');
  const port=Number(index>=0?process.argv[index+1]:process.env.PORT??3000);
  createServer(handler).listen(port,()=>console.log(`Portfolio: http://localhost:${port}`));
}

export default handler;
