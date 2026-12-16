// the sidebar, shared by every page on the domain. /inkling is a separate app, so this is
// served on its own at /shared/nav.js and loaded as a plain script in <head>
import {slide} from './slide.js';

const root=document.documentElement;
const key='nav-dot';

// a full page load can't keep the dot on screen, so the old page writes down where it was
// and the new one starts it from there. chrome and safari do it with a view transition instead
type Spot={x:number;y:number;width:number;at:number};
let carried:Spot | null=null;
try {
  carried=JSON.parse(sessionStorage.getItem(key) ?? 'null');
  sessionStorage.removeItem(key);
} catch {}
if (carried && (Date.now()-carried.at>4000 || carried.width!==innerWidth)) carried=null;

function land() {
  const dot=document.querySelector<HTMLElement>('.nav-dot');
  root.classList.remove('carry');
  if (!dot || !carried) return;
  const box=dot.getBoundingClientRect();
  slide(dot,carried.x-box.left,carried.y-box.top);
  carried=null;
}
// pagereveal says whether a view transition is already taking the dot across. it can come
// after DOMContentLoaded, so where it exists the dot waits for it
const reveal='onpagereveal' in window;
if (carried) {
  root.classList.add('carry');
  if (reveal) addEventListener('pagereveal',event=>{
    if ((event as Event & {viewTransition?:unknown}).viewTransition) carried=null;
    land();
  },{once:true});
}

function mountClock(nav:HTMLElement) {
  const clock=nav.querySelector<HTMLTimeElement>('#clock');
  if (!clock) return;
  const format=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',timeZone:'America/New_York'});
  const span=(className='',text='')=>Object.assign(document.createElement('span'),{className,textContent:text});
  const hm=span(), sec=span('sec'), ampm=span();
  clock.replaceChildren(hm,sec,ampm);
  function draw() {
    const now=new Date();
    const part=(type:string)=>format.formatToParts(now).find(item=>item.type===type)?.value ?? '';
    hm.replaceChildren(part('hour'),span('colon',':'),part('minute'));
    sec.textContent=':'+part('second');
    ampm.textContent=' '+part('dayPeriod');
    clock!.dateTime=now.toISOString();
    setTimeout(draw,1000-now.getMilliseconds()+5);
  }
  draw();
}

// the dot leans toward the page you're hovering, then springs back when you don't pick it
function mountPull(nav:HTMLElement) {
  const links=[...nav.querySelectorAll<HTMLAnchorElement>('.links a')];
  links.forEach((link,index)=>{
    link.addEventListener('pointerenter',()=>{
      const here=links.findIndex(item=>item.hasAttribute('aria-current'));
      if (here<0) return;
      nav.style.setProperty('--pull',String(Math.sign(index-here)));
      nav.style.setProperty('--stretch',index===here ? '0' : '1');
    });
  });
  nav.querySelector('.links')?.addEventListener('pointerleave',()=>{
    nav.style.setProperty('--pull','0');
    nav.style.setProperty('--stretch','0');
  });
}

// the other app's pages can't be fetched in place, but they can be warmed up on hover
const app=(path:string)=>path==='/inkling' || path.startsWith('/inkling/') ? 'inkling' : 'site';
function mountPrefetch() {
  const warm=new Set<string>();
  document.addEventListener('pointerover',event=>{
    const link=(event.target as Element).closest?.('a');
    if (!link || link.target) return;
    const url=new URL(link.href,location.href);
    if (url.origin!==location.origin || app(url.pathname)===app(location.pathname) || warm.has(url.pathname)) return;
    warm.add(url.pathname);
    document.head.append(Object.assign(document.createElement('link'),{rel:'prefetch',href:url.pathname}));
  },{passive:true});
}

function mount() {
  if (!reveal) land();
  const nav=document.querySelector<HTMLElement>('.nav');
  if (!nav) return;
  mountClock(nav); mountPull(nav); mountPrefetch();
  addEventListener('pagehide',()=>{
    const box=nav.querySelector('.nav-dot')?.getBoundingClientRect();
    if (!box || box.bottom<0 || box.top>innerHeight) return;
    try {sessionStorage.setItem(key,JSON.stringify({x:box.left,y:box.top,width:innerWidth,at:Date.now()} satisfies Spot));} catch {}
  });
}

if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
else mount();
