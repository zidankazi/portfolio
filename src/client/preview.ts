import {projects} from '../shared/projects.ts';

// a small card beside the list that trails the pointer while you hover a project
export function mountPreview(signal:AbortSignal):void {
  const list=document.querySelector<HTMLElement>('.projects');
  if (!list) return;
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const card=document.createElement('div');
  card.className='preview'; card.setAttribute('aria-hidden','true'); document.body.append(card);
  signal.addEventListener('abort',()=>card.remove());
  let active=-1, y=0, target=0, frame=0, height=0;

  function step() {
    y+=(target-y)*(calm.matches ? 1 : 0.18);
    if (Math.abs(target-y)<0.5) y=target;
    card.style.translate=`${card.dataset.x}px ${Math.round(y)}px`;
    frame=y===target ? 0 : requestAnimationFrame(step);
  }
  function place(pointer:number) {
    target=Math.max(16,Math.min(innerHeight-height-16,pointer-height/2));
    if (!frame) frame=requestAnimationFrame(step);
  }
  function hide() {
    card.classList.remove('on'); active=-1;
    card.querySelector('video')?.pause();
  }
  function show(index:number,pointer:number) {
    const project=projects[index];
    const box=list!.getBoundingClientRect();
    const [w,h]=project.size;
    const scale=Math.min(240/w,280/h);
    const width=Math.round(w*scale);
    height=Math.round(h*scale);
    const x=box.right+40;
    if (!fine.matches || x+width>innerWidth-16) {hide(); return;}
    if (index!==active) {
      const fresh=active<0;
      active=index;
      card.dataset.x=String(Math.round(x));
      card.style.width=width+'px'; card.style.height=height+'px';
      const poster=new Image(); poster.src=project.preview; poster.alt='';
      const nodes:HTMLElement[]=[poster];
      if (project.motion && !calm.matches) {
        const clip=project.motion.type==='video' ? Object.assign(document.createElement('video'),{muted:true,loop:true,playsInline:true,autoplay:true}) : new Image();
        clip.className='motion';
        clip.addEventListener(clip instanceof HTMLVideoElement ? 'playing' : 'load',()=>clip.classList.add('ready'),{once:true});
        clip.src=project.motion.src; nodes.push(clip);
      }
      card.replaceChildren(...nodes);
      if (fresh) {y=target=Math.max(16,Math.min(innerHeight-height-16,pointer-height/2)); step();}
      card.classList.add('on');
    }
    place(pointer);
  }

  list.addEventListener('pointermove',event=>{
    if (event.pointerType!=='mouse') return;
    const row=(event.target as Element).closest<HTMLElement>('[data-project]');
    if (row) show(Number(row.dataset.project),event.clientY);
  },{passive:true});
  list.addEventListener('pointerleave',hide);
  list.addEventListener('focusin',event=>{
    const row=(event.target as Element).closest<HTMLElement>('[data-project]');
    if (!row) return;
    const box=row.getBoundingClientRect();
    show(Number(row.dataset.project),box.top+box.height/2);
  });
  list.addEventListener('focusout',event=>{if (!list.contains(event.relatedTarget as Node | null)) hide();});
  addEventListener('scroll',hide,{passive:true,signal});
  addEventListener('resize',hide,{signal});
  addEventListener('keydown',event=>{if (event.key==='Escape') hide();},{signal});
}
