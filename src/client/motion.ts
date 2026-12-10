const calm=()=>!document.documentElement.classList.contains('motion');

// the name reacts to the cursor like a field: letters near it lift, lean toward it and thicken.
// springs instead of transitions, so leaving mid-motion just eases back from wherever it was
export function mountName(signal:AbortSignal):void {
  const name=document.querySelector<HTMLElement>('.signature');
  if (!name || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const letters=[...name.querySelectorAll<HTMLElement>('.ch')].map(box=>({box,glyph:box.firstElementChild as HTMLElement,y:0,vy:0,r:0,vr:0,w:400,vw:0}));
  let pointer:{x:number;y:number} | null=null, frame=0;
  const reach=38;

  function step() {
    let moving=false;
    for (const letter of letters) {
      let ty=0, tr=0, tw=400;
      if (pointer) {
        const box=letter.box.getBoundingClientRect();
        const dx=pointer.x-(box.left+box.width/2), dy=pointer.y-(box.top+box.height/2);
        const pull=Math.exp(-(dx*dx+dy*dy*1.6)/(2*reach*reach));
        ty=-6*pull; tr=7*pull*Math.tanh(dx/reach); tw=400+240*pull;
      }
      letter.vy=(letter.vy+(ty-letter.y)*0.09)*0.76; letter.y+=letter.vy;
      letter.vr=(letter.vr+(tr-letter.r)*0.09)*0.76; letter.r+=letter.vr;
      letter.vw=(letter.vw+(tw-letter.w)*0.12)*0.72; letter.w+=letter.vw;
      if (Math.abs(ty-letter.y)+Math.abs(tr-letter.r)+Math.abs(tw-letter.w)/40+Math.abs(letter.vy)+Math.abs(letter.vr)>0.01) moving=true;
      letter.glyph.style.transform=`translateY(${letter.y.toFixed(2)}px) rotate(${letter.r.toFixed(2)}deg)`;
      letter.glyph.style.fontVariationSettings=`'wght' ${letter.w.toFixed(1)}`;
    }
    frame=moving || pointer ? requestAnimationFrame(step) : 0;
  }
  addEventListener('pointermove',event=>{
    if (calm()) return;
    const box=name.getBoundingClientRect();
    const near=event.clientX>box.left-60 && event.clientX<box.right+60 && event.clientY>box.top-50 && event.clientY<box.bottom+50;
    pointer=near ? {x:event.clientX,y:event.clientY} : null;
    if (near && !frame) frame=requestAnimationFrame(step);
  },{passive:true,signal});
  document.addEventListener('pointerleave',()=>{pointer=null;},{signal});
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame));
}

// underlines come in from the side the pointer entered and leave through the side it exited
export function mountUnderlines():void {
  const side=(link:HTMLElement,x:number)=>{
    const box=link.getBoundingClientRect();
    return x<box.left+box.width/2 ? 'left' : 'right';
  };
  for (const link of document.querySelectorAll<HTMLElement>('.intro a:not(.peek), .prose a, .name > a, a.handle, .posts a, .pager a')) {
    link.addEventListener('pointerenter',event=>link.style.setProperty('--from',side(link,event.clientX)));
    link.addEventListener('pointerleave',event=>link.style.setProperty('--from',side(link,event.clientX)));
  }
}

// the nav dot leans toward the page you're hovering, then springs back when you don't pick it
export function mountNavPull():void {
  const nav=document.querySelector<HTMLElement>('.nav');
  if (!nav) return;
  const links=[...nav.querySelectorAll<HTMLAnchorElement>('.links a')];
  links.forEach((link,index)=>{
    link.addEventListener('pointerenter',()=>{
      const here=links.findIndex(item=>item.hasAttribute('aria-current'));
      if (here<0) return;
      nav.style.setProperty('--pull',String(Math.sign(index-here)));
      nav.style.setProperty('--stretch',index===here ? '0' : '1');
    });
  });
  nav.querySelector('.links')!.addEventListener('pointerleave',()=>{
    nav.style.setProperty('--pull','0');
    nav.style.setProperty('--stretch','0');
  });
}

// a pool of the album's color follows the pointer across the spotify card
export function mountSpotlight():void {
  const slot=document.querySelector<HTMLElement>('#now-playing');
  slot?.addEventListener('pointermove',event=>{
    const card=(event.target as Element).closest<HTMLElement>('.track');
    if (!card) return;
    const box=card.getBoundingClientRect();
    card.style.setProperty('--sx',`${event.clientX-box.left}px`);
    card.style.setProperty('--sy',`${event.clientY-box.top}px`);
  },{passive:true});
}
