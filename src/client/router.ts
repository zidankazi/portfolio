// switches between about, writing and projects without a full reload, so the nav stays
// on screen and the dot can actually travel. anything unexpected falls back to a normal load
const pages=/^\/(?:writing(?:\/[\w-]+)?|projects)?$/;
const ease='cubic-bezier(0.22, 1, 0.36, 1)';
const cache=new Map<string,Promise<string>>();

function load(path:string):Promise<string> {
  let html=cache.get(path);
  if (!html) {
    html=fetch(path,{headers:{accept:'text/html'}}).then(response=>{
      if (!response.ok || response.redirected) throw new Error('not a page');
      return response.text();
    });
    html.catch(()=>cache.delete(path));
    cache.set(path,html);
  }
  return html;
}

const internal=(link:HTMLAnchorElement | null)=>{
  if (!link || link.target || link.hasAttribute('download')) return null;
  const url=new URL(link.href,location.href);
  return url.origin===location.origin && pages.test(url.pathname) ? url : null;
};

// the dot is one element; move it to the new link, then play the distance back as a slide
// that stretches along the way, like a drop of ink being dragged
function moveDot(next:Document) {
  const nav=document.querySelector<HTMLElement>('.nav');
  const dot=nav?.querySelector<HTMLElement>('.dot');
  if (!nav) return;
  const links=[...nav.querySelectorAll<HTMLAnchorElement>('.links a')];
  const wanted=[...next.querySelectorAll<HTMLAnchorElement>('.nav .links a')];
  const from=dot?.getBoundingClientRect();
  links.forEach((link,index)=>{
    const current=wanted[index]?.getAttribute('aria-current');
    if (current) link.setAttribute('aria-current',current); else link.removeAttribute('aria-current');
  });
  const target=links.find(link=>link.hasAttribute('aria-current'));
  if (!dot || !from) return;
  if (!target) {dot.remove(); return;}
  dot.style.transition='none';
  nav.style.setProperty('--pull','0'); nav.style.setProperty('--stretch','0');
  target.prepend(dot);
  const to=dot.getBoundingClientRect();
  dot.style.transition='';
  const dx=from.left-to.left, dy=from.top-to.top;
  if (!document.documentElement.classList.contains('motion') || (!dx && !dy)) return;
  const across=Math.abs(dx)>Math.abs(dy);
  const stretch=1+Math.min(1.6,Math.hypot(dx,dy)/40);
  dot.animate([
    {transform:`translate(${dx}px, ${dy}px)`},
    {transform:`translate(${dx*0.45}px, ${dy*0.45}px) scale(${across ? stretch : 1}, ${across ? 1 : stretch})`,offset:0.45},
    {transform:'none'},
  ],{duration:560,easing:ease});
}

export function mountRouter(onPage:()=>void):void {
  if (!('fetch' in window) || !history.pushState) return;
  let turn=0;

  async function go(path:string,push:boolean) {
    const mine=++turn;
    let html:string;
    try {html=await load(path);} catch {location.href=path; return;}
    if (mine!==turn) return;
    const next=new DOMParser().parseFromString(html,'text/html');
    const fresh=next.querySelector('main'), main=document.querySelector('main');
    if (!fresh || !main) {location.href=path; return;}
    if (push) history.pushState({},'',path);
    document.title=next.title;
    for (const selector of ['meta[name="description"]','link[rel="canonical"]','meta[property="og:url"]','meta[property="og:title"]']) {
      const here=document.querySelector(selector), there=next.querySelector(selector);
      if (here && there) here.replaceWith(document.importNode(there,true));
    }
    const root=document.documentElement;
    root.classList.remove('enter');
    moveDot(next);
    const moving=root.classList.contains('motion');
    if (moving) await main.animate([{opacity:1},{opacity:0,filter:'blur(2px)',transform:'translateY(-2px)'}],{duration:130,easing:'ease',fill:'forwards'}).finished.catch(()=>{});
    if (mine!==turn) return;
    main.getAnimations().forEach(animation=>animation.cancel());
    main.replaceChildren(...[...fresh.childNodes].map(node=>document.importNode(node,true)));
    scrollTo({top:0,behavior:'instant'});
    onPage();
    if (moving) main.animate([{opacity:0,filter:'blur(2px)',transform:'translateY(4px)'},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:380,easing:ease});
    main.querySelector<HTMLElement>('h1')?.focus({preventScroll:true});
  }

  document.addEventListener('click',event=>{
    if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url=internal((event.target as Element).closest('a'));
    if (!url || (url.pathname===location.pathname && url.hash)) return;
    event.preventDefault();
    if (url.pathname!==location.pathname) void go(url.pathname,true);
  });
  // start fetching as soon as the pointer heads for a link, so the click feels instant
  document.addEventListener('pointerover',event=>{
    const url=internal((event.target as Element).closest?.('a') ?? null);
    if (url && url.pathname!==location.pathname) void load(url.pathname).catch(()=>{});
  },{passive:true});
  addEventListener('popstate',()=>{void go(location.pathname,false);});
}
