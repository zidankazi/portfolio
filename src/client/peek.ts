// small cards that open over a word, like the map behind "Hoboken"
export function mountPeek(signal:AbortSignal):void {
  const words=[...document.querySelectorAll<HTMLElement>('[data-peek]')];
  if (!words.length) return;
  const card=document.createElement('div');
  card.className='peek-card'; card.setAttribute('aria-hidden','true'); document.body.append(card);
  let current:HTMLElement | null=null, closing=0, at=0, cycling=0;
  signal.addEventListener('abort',()=>{card.remove(); clearInterval(cycling);});
  // fetch the cards' images once the page is idle so the first hover doesn't open on an empty card
  const later=(run:()=>void)=>'requestIdleCallback' in window ? requestIdleCallback(run) : setTimeout(run,1500);
  later(()=>{
    if (signal.aborted) return;
    for (const word of words) {
      const template=document.querySelector<HTMLTemplateElement>('#peek-'+word.dataset.peek);
      for (const img of template?.content.querySelectorAll('img') ?? []) new Image().src=img.getAttribute('src')!;
    }
  });

  function open(word:HTMLElement) {
    clearTimeout(closing);
    if (current===word) return;
    const template=document.querySelector<HTMLTemplateElement>('#peek-'+word.dataset.peek);
    if (!template) return;
    current?.classList.remove('peeking');
    current=word; word.classList.add('peeking');
    card.replaceChildren(template.content.cloneNode(true));
    card.dataset.kind=word.dataset.peek;
    show(0);
    card.style.setProperty('--mx','0'); card.style.setProperty('--my','0');
    card.classList.remove('on');
    // measure, then place above the word, or below it when the top is too close
    const box=word.getBoundingClientRect(), size=card.getBoundingClientRect();
    const above=box.top-size.height-10>8;
    const left=Math.max(8,Math.min(innerWidth-size.width-8,box.left+box.width/2-size.width/2));
    card.style.left=left+'px';
    card.style.top=(above ? box.top-size.height-10 : box.bottom+10)+'px';
    card.style.transformOrigin=`${box.left+box.width/2-left}px ${above ? '100%' : '0%'}`;
    card.dataset.side=above ? 'above' : 'below';
    void card.offsetWidth;
    card.classList.add('on');
  }
  // food: show the photo for wherever the pointer is along the word
  function show(n:number) {
    const photos=card.querySelectorAll('.plates img'), steps=card.querySelectorAll('.steps i');
    if (!photos.length) return;
    at=(n+photos.length)%photos.length;
    photos.forEach((photo,i)=>photo.classList.toggle('up',i===at));
    steps.forEach((step,i)=>step.classList.toggle('up',i===at));
  }
  function scrub(x:number) {
    const count=card.querySelectorAll('.plates img').length;
    if (count) show(Math.min(count-1,Math.floor(Math.max(0,x)*count)));
  }
  function close(now=false) {
    clearTimeout(closing);
    clearInterval(cycling);
    closing=window.setTimeout(()=>{card.classList.remove('on'); current?.classList.remove('peeking'); current=null;},now ? 0 : 80);
  }
  for (const word of words) {
    word.addEventListener('pointerenter',event=>{if (event.pointerType==='mouse') open(word);});
    word.addEventListener('pointerleave',()=>close());
    // the map leans a little toward wherever the pointer is on the word
    word.addEventListener('pointermove',event=>{
      if (current!==word) return;
      const box=word.getBoundingClientRect();
      scrub((event.clientX-box.left)/box.width);
      card.style.setProperty('--mx',(((event.clientX-box.left)/box.width)*2-1).toFixed(3));
      card.style.setProperty('--my',(((event.clientY-box.top)/box.height)*2-1).toFixed(3));
    },{passive:true});
    // a mouse already opened it on hover; otherwise flip through on a timer
    word.addEventListener('focus',()=>{
      if (current===word) return;
      open(word);
      if (card.querySelector('.plates')) cycling=window.setInterval(()=>show(at+1),1600);
    });
    word.addEventListener('blur',()=>close(true));
  }
  addEventListener('scroll',()=>close(true),{passive:true,signal});
  addEventListener('keydown',event=>{if (event.key==='Escape') close(true);},{signal});
}
