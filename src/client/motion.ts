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
