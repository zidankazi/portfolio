import {mountScene} from './scene.js';
import type {Track} from '../shared/track.js';
import {mountProjectPreviews} from './project-previews.js';
import {mountTicker} from './ticker.js';
import {mountPaintingGallery} from './painting-gallery.js';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); node.className=className; node.textContent=text; return node;
}
function mountSpotify() {
  const surface = document.querySelector<HTMLElement>('#manuscript-scene');
  if (!surface) return;
  let track: Track | null = null;
  let synced = Date.now();
  let signature = '';
  let loading = false;
  let ended = false;

  function paint(next: Track) {
    track=next; synced=Date.now(); ended=false;
    surface!.dataset.spotifyState=next.title ? 'track' : 'empty';
    const nextSignature=JSON.stringify([next.title, next.artist, next.albumArt, next.url, next.isPlaying]);
    if (nextSignature === signature) return;
    signature=nextSignature;
    document.dispatchEvent(new CustomEvent('manuscript-track',{detail:{title:next.title,artist:next.artist,isPlaying:next.isPlaying,albumArt:next.albumArt}}));
  }
  async function poll() {
    if (loading || document.hidden) return;
    loading=true;
    try {
      const response=await fetch('/api/spotify/now-playing', {signal:AbortSignal.timeout(12_000)});
      if (!response.ok) throw new Error('Unavailable');
      const next=await response.json() as Track;
      if (typeof next.isPlaying !== 'boolean' || !(typeof next.title === 'string' || next.title === null)) throw new Error('Invalid track');
      paint(next);
    } catch {if (track) paint({...track, isPlaying:false, progressMs:null});}
    finally {loading=false;}
  }
  setInterval(() => {
    if (!track?.isPlaying || !track.durationMs || typeof track.progressMs !== 'number') return;
    const progress=Math.min(track.durationMs, track.progressMs+Date.now()-synced);
    if (progress >= track.durationMs && !ended) {ended=true; setTimeout(poll, 2000);}
  }, 1000);
  setInterval(poll, 30_000);
  document.addEventListener('visibilitychange', () => {if (!document.hidden) void poll();});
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
  const placeholder=[...container.childNodes].map(node=>node.cloneNode(true));
  let renderedDays='',loading=false;
  let tooltip: HTMLElement | null=null;
  function hideTooltip() {tooltip?.remove(); tooltip=null;}
  function showTooltip(button: HTMLButtonElement) {
    hideTooltip();
    tooltip=element('div', 'calendar-tooltip', button.getAttribute('aria-label')!); tooltip.role='tooltip'; tooltip.id='calendar-tooltip';
    document.body.append(tooltip); button.setAttribute('aria-describedby', tooltip.id);
    const bounds=button.getBoundingClientRect();
    const tip=tooltip.getBoundingClientRect();
    tooltip.style.left=Math.max(8, Math.min(innerWidth-tip.width-8, bounds.left+bounds.width/2-tip.width/2))+'px';
    tooltip.style.top=Math.max(8, bounds.top-tip.height-9)+'px';
  }
  function render(days:Day[]) {
    const signature=JSON.stringify(days);
    if(signature===renderedDays) return;
    const previousScroll=container!.querySelector('.calendar-scroll')?.scrollLeft;
    const focusedDate=container!.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.date : undefined;
    hideTooltip();
    const firstDay=new Date(days[0].date+'T00:00:00Z').getUTCDay();
    const weeks=Math.ceil((firstDay+days.length)/7);
    const scroll=element('div', 'calendar-scroll');
    const months=element('div', 'calendar-months'); months.style.gridTemplateColumns=`repeat(${weeks}, 1fr)`;
    let previousMonth=-1;
    for (let week=0; week<weeks; week++) {
      const date=new Date(days[Math.min(days.length-1, Math.max(0, week*7-firstDay))].date+'T00:00:00Z');
      const label=element('span');
      if (date.getUTCMonth() !== previousMonth) {label.textContent=date.toLocaleDateString('en-US', {month:'short', timeZone:'UTC'}); previousMonth=date.getUTCMonth();}
      months.append(label);
    }
    const grid=element('div', 'calendar-grid'); grid.setAttribute('role','group'); grid.setAttribute('aria-label','Daily GitHub contributions');
    grid.style.gridTemplateColumns=`repeat(${weeks}, 1fr)`;
    for (let i=0; i<firstDay; i++) {const spacer=element('span', 'day-spacer'); spacer.setAttribute('aria-hidden','true'); grid.append(spacer);}
    const buttons=days.map((day,i) => {
      const button=element('button', 'calendar-day'); button.type='button'; button.dataset.date=day.date; button.dataset.level=String(day.level);
      button.tabIndex=i===days.length-1 ? 0 : -1;
      const date=new Date(day.date+'T00:00:00Z').toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric', timeZone:'UTC'});
      button.setAttribute('aria-label', `${day.count} ${day.count===1 ? 'contribution' : 'contributions'} on ${date}`);
      button.addEventListener('pointerenter', () => showTooltip(button));
      button.addEventListener('pointerleave', hideTooltip);
      button.addEventListener('focus', () => {buttons.forEach(item => {item.tabIndex=item===button ? 0 : -1;}); showTooltip(button);});
      button.addEventListener('blur', () => {button.removeAttribute('aria-describedby'); hideTooltip();});
      button.addEventListener('keydown', event => {
        if (event.key==='Escape') {hideTooltip(); return;}
        const movement: Record<string,number>={ArrowLeft:-7, ArrowRight:7, ArrowUp:-1, ArrowDown:1};
        let index=i;
        if (event.key==='Home') index=0;
        else if (event.key==='End') index=buttons.length-1;
        else if (event.key in movement) index=Math.max(0, Math.min(buttons.length-1, i+movement[event.key]));
        else return;
        event.preventDefault(); buttons[index].focus();
      });
      return button;
    });
    grid.append(...buttons); scroll.append(months, grid);
    const caption=element('div','calendar-caption');
    caption.append(element('span','', `${days.reduce((total,day) => total+day.count,0).toLocaleString()} contributions in the last year`));
    container!.replaceChildren(scroll, caption);
    scroll.scrollLeft=previousScroll ?? scroll.scrollWidth;
    if(focusedDate) buttons.find(button=>button.dataset.date===focusedDate)?.focus({preventScroll:true});
    renderedDays=signature;
  }
  async function load() {
    if(loading) return;
    loading=true;container!.setAttribute('aria-busy','true');
    if(!renderedDays) container!.replaceChildren(...placeholder.map(node=>node.cloneNode(true)));
    try {
      const response=await fetch('https://github-contributions-api.jogruber.de/v4/zidankazi?y=last', {signal:AbortSignal.timeout(12_000)});
      if (!response.ok) throw new Error('Unavailable');
      const days=validDays(await response.json());
      render(days);
      try {localStorage.setItem(cacheKey,JSON.stringify({contributions:days}));} catch { /* Storage can be disabled or full. */ }
    } catch {
      if(renderedDays) return;
      const error=element('div','calendar-error'); error.append(element('p','',"Couldn't load GitHub contributions."));
      const retry=element('button','','Try again'); retry.type='button'; retry.addEventListener('click', () => {void load();}); error.append(retry); container!.replaceChildren(error);
    } finally {loading=false;container!.setAttribute('aria-busy','false');}
  }
  window.addEventListener('scroll',hideTooltip,{passive:true});
  window.addEventListener('resize',hideTooltip);
  try {
    const cached=localStorage.getItem(cacheKey);
    if(cached) render(validDays(JSON.parse(cached)));
  } catch { /* Invalid or unavailable storage falls back to the skeleton. */ }
  void load();
}

const scrollHint=document.querySelector<HTMLElement>('.scroll-hint');
if (scrollHint) {
  const updateHint=()=>{scrollHint.dataset.hidden=String(window.scrollY>12);};
  updateHint();window.addEventListener('scroll',updateHint,{passive:true});
}
mountPaintingGallery(); mountSpotify(); mountCalendar(); mountProjectPreviews(); mountTicker();
void mountScene().catch(() => {
  document.querySelector('#manuscript-scene')?.setAttribute('data-ready','false');
});
