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
