import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assets from '../../dist/assets.json' with {type:'json'};
import {response} from './routes.ts';
import {SpotifyClient} from './spotify.ts';

const client=new SpotifyClient({id:process.env.SPOTIFY_CLIENT_ID??'',secret:process.env.SPOTIFY_CLIENT_SECRET??'',refresh:process.env.SPOTIFY_REFRESH_TOKEN??''});

const types={'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.mp4':'video/mp4','.svg':'image/svg+xml','.ico':'image/x-icon'};

// fingerprinted builds last forever; /shared is linked by name from /inkling; everything else
// revalidates (on vercel, public/ is served by the platform and never reaches this)
const cacheFor=path=>path.startsWith('/assets/')?'public, max-age=31536000, immutable':path.startsWith('/shared/')?'public, max-age=300, stale-while-revalidate=604800':'no-cache';

// "bytes=start-end", "bytes=start-" or "bytes=-suffix"; null if it can't be satisfied
function byteRange(header,size) {
  const match=/^bytes=(\d*)-(\d*)$/.exec(header);
  if(!match || (!match[1] && !match[2])) return null;
  const start=match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]));
  const end=match[1] && match[2] ? Math.min(size-1,Number(match[2])) : size-1;
  return start<=end && start<size ? {start,end} : null;
}

async function serveFile(req,res,path) {
  const root=resolve(path.startsWith('/assets/')||path.startsWith('/shared/')?'dist':'public');
  const file=resolve(root,'.'+path);
  if(!file.startsWith(root+sep)) return false;
  let body;
  try {
    if(!(await stat(file)).isFile()) return false;
    body=await readFile(file);
  } catch(error) {
    if(error.code==='ENOENT'||error.code==='ENOTDIR') return false;
    throw error;
  }
  const headers={'Accept-Ranges':'bytes','Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':cacheFor(path)};
  let status=200;
  if(req.headers.range) {
    const range=byteRange(req.headers.range,body.length);
    if(!range) {res.writeHead(416,{'Content-Range':`bytes */${body.length}`});res.end();return true;}
    headers['Content-Range']=`bytes ${range.start}-${range.end}/${body.length}`;
    body=body.subarray(range.start,range.end+1);
    status=206;
  }
  res.writeHead(status,{...headers,'Content-Length':body.length});
  res.end(req.method==='HEAD'?undefined:body);
  return true;
}

export async function handler(req,res) {
  try {
    const url=new URL(req.url,'http://localhost');
    let path;
    try { path=decodeURIComponent(url.pathname); } catch { res.writeHead(400);res.end('Bad request');return; }
    if(req.method!=='GET'&&req.method!=='HEAD') {res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
    if(process.env.INKLING_ORIGIN && /^\/inkling(\/|$)/.test(path)) {
      // local only: show a running copy of /inkling under this origin, like the real proxy does
      const upstream=await fetch(process.env.INKLING_ORIGIN+req.url,{redirect:'manual',headers:{Accept:req.headers.accept??'*/*'}});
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
