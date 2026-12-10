import type {Track} from '../shared/track.js';
import {mountPreview} from './preview.js';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); if (className) node.className=className; node.textContent=text; return node;
}

// hoboken time, redrawn on the minute
function mountClock() {
  const clock=document.querySelector<HTMLTimeElement>('#clock');
  if (!clock) return;
  const format=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'});
  const zone=new Intl.DateTimeFormat('en-US',{timeZoneName:'short',timeZone:'America/New_York'});
  function draw() {
    const now=new Date();
    const parts=format.formatToParts(now);
    clock!.replaceChildren(...parts.map(part=>part.type==='literal' && part.value===':' ? element('span','colon',':') : document.createTextNode(part.value)));
    clock!.dateTime=now.toISOString();
    clock!.title=zone.formatToParts(now).find(part=>part.type==='timeZoneName')?.value ?? '';
    setTimeout(draw,60_000-now.getSeconds()*1000-now.getMilliseconds()+20);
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

function mountSpotify() {
  const slot=document.querySelector<HTMLElement>('#now-playing');
  if (!slot) return;
  let signature='';
  let loading=false;
  let seen=false;
  function paint(track: Track) {
    const next=JSON.stringify([track.title,track.artist,track.albumArt,track.url,track.isPlaying]);
    if (next===signature) return;
    signature=next;
    if (!track.title) {slot!.replaceChildren(element('span','soft','Nothing lately.')); return;}
    const nodes: Node[]=[];
    if (track.albumArt?.startsWith('https://i.scdn.co/')) {const art=new Image(); art.src=track.albumArt; art.alt=''; nodes.push(art);}
    const song=element('span','song');
    const title=track.url ? element('a','',track.title) : element('span','',track.title);
    if (title instanceof HTMLAnchorElement) {title.href=track.url!; title.target='_blank'; title.rel='noopener noreferrer';}
    song.append(title);
    if (track.artist) song.append(element('span','note',', '+track.artist));
    const state=element('span','state');
    if (track.isPlaying) {const bars=element('span','bars'); bars.setAttribute('aria-hidden','true'); bars.append(element('i'),element('i'),element('i')); state.append(bars,'Now');}
    else state.append('Last played');
    nodes.push(song,state);
    slot!.replaceChildren(...nodes);
  }
  async function poll() {
    if (loading || document.hidden) return;
    loading=true;
    try {
      const response=await fetch('/api/spotify/now-playing',{signal:AbortSignal.timeout(12_000)});
      if (!response.ok) throw new Error('Unavailable');
      const track=await response.json() as Track;
      if (typeof track.isPlaying!=='boolean') throw new Error('Invalid track');
      seen=true; paint(track);
    } catch {
      if (!seen) slot!.replaceChildren(element('span','soft','Spotify isn’t answering.'));
    } finally {loading=false;}
  }
  setInterval(poll,30_000);
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) void poll();});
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

function mountCalendar() {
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
  addEventListener('scroll',hide,{passive:true});
  addEventListener('resize',hide);
  try {
    const cached=localStorage.getItem(cacheKey);
    if (cached) render(validDays(JSON.parse(cached)));
  } catch { /* fall back to the skeleton */ }
  void load();
}

mountClock(); mountCopy(); mountSpotify(); mountCalendar(); mountPreview();
