import type {Track} from '../shared/track.js';
import {mountPreview} from './preview.js';
import {mountPeek} from './peek.js';
import {mountName,mountNavPull,mountSpotlight,mountUnderlines} from './motion.js';
import {mountRouter} from './router.js';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); if (className) node.className=className; node.textContent=text; return node;
}

// hoboken time; the seconds are there all along and slide out when you hover the clock
function mountClock() {
  const clock=document.querySelector<HTMLTimeElement>('#clock');
  if (!clock) return;
  const format=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',timeZone:'America/New_York'});
  const hm=element('span'), sec=element('span','sec'), ampm=element('span');
  clock.replaceChildren(hm,sec,ampm);
  function draw() {
    const now=new Date();
    const part=(type:string)=>format.formatToParts(now).find(item=>item.type===type)?.value ?? '';
    hm.replaceChildren(part('hour'),element('span','colon',':'),part('minute'));
    sec.textContent=':'+part('second');
    ampm.textContent=' '+part('dayPeriod');
    clock!.dateTime=now.toISOString();
    setTimeout(draw,1000-now.getMilliseconds()+5);
  }
  draw();
}

function mountCopy() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
    let timer=0;
    button.addEventListener('click',async()=>{
      try {await navigator.clipboard.writeText(button.dataset.copy!);} catch {location.href='mailto:'+button.dataset.copy; return;}
      button.classList.add('copied'); button.setAttribute('aria-label','Copied');
      clearTimeout(timer);
      timer=window.setTimeout(()=>{button.classList.remove('copied'); button.setAttribute('aria-label','Copy email address');},1600);
    });
  }
}

const spotifyIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>';

// two strong colors from the cover, for the glow behind the card
function palette(image:HTMLImageElement):string[] {
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=12;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  if (!context) return [];
  context.drawImage(image,0,0,12,12);
  const data=context.getImageData(0,0,12,12).data;
  const pixels:{rgb:number[];score:number}[]=[];
  for (let i=0; i<data.length; i+=4) {
    const [r,g,b]=[data[i],data[i+1],data[i+2]];
    const max=Math.max(r,g,b), min=Math.min(r,g,b);
    pixels.push({rgb:[r,g,b],score:(max-min)+(max>40 && max<235 ? 40 : 0)});
  }
  pixels.sort((a,b)=>b.score-a.score);
  const first=pixels[0].rgb;
  const second=pixels.find(pixel=>Math.abs(pixel.rgb[0]-first[0])+Math.abs(pixel.rgb[1]-first[1])+Math.abs(pixel.rgb[2]-first[2])>90)?.rgb ?? pixels[Math.floor(pixels.length/3)].rgb;
  return [first,second].map(rgb=>rgb.join(' '));
}

function mountSpotify(signal:AbortSignal) {
  const slot=document.querySelector<HTMLElement>('#now-playing');
  if (!slot) return;
  let signature='';
  let loading=false;
  function paint(track: Track) {
    const next=JSON.stringify([track.title,track.artist,track.albumArt,track.url,track.isPlaying]);
    if (next===signature || !track.title) return;
    signature=next;
    const lead=element('p','soft lead');
    lead.append('I listen to a lot of music, and ',track.isPlaying ? 'right now I’m listening to' : 'I last listened to',':');
    const card=element('a','track'); card.href=track.url ?? 'https://open.spotify.com/'; card.target='_blank'; card.rel='noopener noreferrer';
    const glow=element('span','glow'), spot=element('span','spot'), grain=element('span','grain');
    const art=element('span','art');
    if (track.albumArt?.startsWith('https://i.scdn.co/')) {
      const cover=new Image(); cover.crossOrigin='anonymous'; cover.alt=''; cover.src=track.albumArt;
      cover.addEventListener('load',()=>{
        try {const [a,b]=palette(cover); if (a) {card.style.setProperty('--a',a); card.style.setProperty('--b',b); card.classList.add('tinted');}} catch { /* tainted canvas, keep it plain */ }
      },{once:true});
      art.append(cover);
    }
    const meta=element('span','meta');
    meta.append(element('span','song',track.title),element('span','artist',track.artist ?? ''));
    const side=element('span','side'); side.innerHTML=spotifyIcon;
    if (track.isPlaying) {const bars=element('span','bars'); bars.setAttribute('aria-hidden','true'); bars.append(element('i'),element('i'),element('i'),element('i')); side.append(bars);}
    card.append(glow,spot,grain,art,meta,side);
    slot!.replaceChildren(lead,card);
  }
  async function poll() {
    if (loading || document.hidden) return;
    loading=true;
    try {
      const response=await fetch('/api/spotify/now-playing',{signal:AbortSignal.timeout(12_000)});
      if (!response.ok) throw new Error('Unavailable');
      const track=await response.json() as Track;
      if (typeof track.isPlaying!=='boolean') throw new Error('Invalid track');
      paint(track);
    } catch { /* keep whatever is showing */ } finally {loading=false;}
  }
  const timer=setInterval(poll,30_000);
  signal.addEventListener('abort',()=>clearInterval(timer));
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) void poll();},{signal});
  void poll();
}

type Day = {date: string; count: number; level: number};
function validDays(body: unknown): Day[] {
  if (!body || typeof body !== 'object' || !('contributions' in body) || !Array.isArray(body.contributions)) throw new Error('Invalid calendar');
  const days=body.contributions.filter((day: unknown): day is Day => {
    if (!day || typeof day !== 'object') return false;
    const candidate=day as Day;
    return /^\d{4}-\d{2}-\d{2}$/.test(candidate.date) && Number.isFinite(Date.parse(candidate.date)) && Number.isSafeInteger(candidate.count) && candidate.count >= 0 && Number.isInteger(candidate.level) && candidate.level >= 0 && candidate.level <= 4;
  });
  if (!days.length) throw new Error('Empty calendar');
  return [...new Map(days.map(day => [day.date, day])).values()].sort((a,b) => a.date.localeCompare(b.date)).slice(-365);
}

function mountCalendar(signal:AbortSignal) {
  const container=document.querySelector<HTMLElement>('#github-activity');
  if (!container) return;
  const cacheKey='portfolio:github-contributions:v1';
  let rendered='';
  let tooltip: HTMLElement | null=null;
  function hide() {tooltip?.remove(); tooltip=null;}
  function show(button: HTMLButtonElement) {
    hide();
    tooltip=element('div','calendar-tooltip',button.getAttribute('aria-label')!); tooltip.role='tooltip'; tooltip.id='calendar-tooltip';
    document.body.append(tooltip); button.setAttribute('aria-describedby',tooltip.id);
    const box=button.getBoundingClientRect(), tip=tooltip.getBoundingClientRect();
    tooltip.style.left=Math.max(8,Math.min(innerWidth-tip.width-8,box.left+box.width/2-tip.width/2))+'px';
    tooltip.style.top=Math.max(8,box.top-tip.height-8)+'px';
  }
  function render(days: Day[]) {
    const signature=JSON.stringify(days);
    if (signature===rendered) return;
    hide();
    const scroll=element('div','calendar-scroll');
    const grid=element('div','calendar-grid'); grid.setAttribute('role','group'); grid.setAttribute('aria-label','Daily GitHub contributions');
    const offset=new Date(days[0].date+'T00:00:00Z').getUTCDay();
    for (let i=0; i<offset; i++) {const spacer=element('span','day-spacer'); spacer.setAttribute('aria-hidden','true'); grid.append(spacer);}
    const buttons=days.map((day,i)=>{
      const button=element('button','calendar-day'); button.type='button'; button.dataset.level=String(day.level);
      button.tabIndex=i===days.length-1 ? 0 : -1;
      const date=new Date(day.date+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
      button.setAttribute('aria-label',`${day.count===0 ? 'No' : day.count} ${day.count===1 ? 'contribution' : 'contributions'} on ${date}`);
      button.addEventListener('pointerenter',()=>show(button));
      button.addEventListener('pointerleave',hide);
      button.addEventListener('focus',()=>{buttons.forEach(item=>{item.tabIndex=item===button ? 0 : -1;}); show(button);});
      button.addEventListener('blur',()=>{button.removeAttribute('aria-describedby'); hide();});
      button.addEventListener('keydown',event=>{
        const step: Record<string,number>={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1};
        let index=i;
        if (event.key==='Escape') {hide(); return;}
        if (event.key==='Home') index=0;
        else if (event.key==='End') index=buttons.length-1;
        else if (event.key in step) index=Math.max(0,Math.min(buttons.length-1,i+step[event.key]));
        else return;
        event.preventDefault(); buttons[index].focus();
      });
      return button;
    });
    grid.append(...buttons); scroll.append(grid);
    const total=days.reduce((sum,day)=>sum+day.count,0);
    const caption=element('p','calendar-caption soft',`${total.toLocaleString('en-US')} contributions in the last year`);
    container!.replaceChildren(scroll,caption);
    scroll.scrollLeft=scroll.scrollWidth;
    rendered=signature;
  }
  async function load() {
    container!.setAttribute('aria-busy','true');
    try {
      const response=await fetch('https://github-contributions-api.jogruber.de/v4/zidankazi?y=last',{signal:AbortSignal.timeout(12_000)});
      if (!response.ok) throw new Error('Unavailable');
      const days=validDays(await response.json());
      render(days);
      try {localStorage.setItem(cacheKey,JSON.stringify({contributions:days}));} catch { /* storage can be off */ }
    } catch {
      if (rendered) return;
      const error=element('p','calendar-error soft','Couldn’t load GitHub. ');
      const retry=element('button','','Try again'); retry.type='button'; retry.addEventListener('click',()=>{void load();});
      error.append(retry); container!.replaceChildren(error);
    } finally {container!.setAttribute('aria-busy','false');}
  }
  // a focused day keeps its tooltip through the scroll that focusing caused
  const follow=()=>{
    const day=document.activeElement;
    if (day instanceof HTMLButtonElement && day.classList.contains('calendar-day') && container!.contains(day)) show(day);
    else hide();
  };
  addEventListener('scroll',follow,{passive:true,signal});
  addEventListener('resize',follow,{signal});
  signal.addEventListener('abort',hide);
  try {
    const cached=localStorage.getItem(cacheKey);
    if (cached) render(validDays(JSON.parse(cached)));
  } catch { /* fall back to the skeleton */ }
  void load();
}

// everything inside <main> gets set up again after each page switch; the nav and clock stay put
let page=new AbortController();
function mountPage() {
  page.abort(); page=new AbortController();
  const signal=page.signal;
  mountCopy(); mountSpotify(signal); mountCalendar(signal); mountPreview(signal); mountPeek(signal);
  mountName(signal); mountUnderlines(); mountSpotlight();
}
mountClock(); mountNavPull(); mountPage(); mountRouter(mountPage);
