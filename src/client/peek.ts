// small cards that open over a word: the map behind "Hoboken", the game art, and so on
export function mountPeek():void {
  const words=[...document.querySelectorAll<HTMLElement>('[data-peek]')];
  if (!words.length) return;
  const card=document.createElement('div');
  card.className='peek-card'; card.setAttribute('aria-hidden','true'); document.body.append(card);
  let current:HTMLElement | null=null, closing=0;

  function open(word:HTMLElement) {
    clearTimeout(closing);
    if (current===word) return;
    const template=document.querySelector<HTMLTemplateElement>('#peek-'+word.dataset.peek);
    if (!template) return;
    current?.classList.remove('peeking');
    current=word; word.classList.add('peeking');
    card.replaceChildren(template.content.cloneNode(true));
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
  function close(now=false) {
    clearTimeout(closing);
    closing=window.setTimeout(()=>{card.classList.remove('on'); current?.classList.remove('peeking'); current=null;},now ? 0 : 80);
  }
  for (const word of words) {
    word.addEventListener('pointerenter',event=>{if (event.pointerType==='mouse') open(word);});
    word.addEventListener('pointerleave',()=>close());
    word.addEventListener('focus',()=>open(word));
    word.addEventListener('blur',()=>close(true));
  }
  addEventListener('scroll',()=>close(true),{passive:true});
  addEventListener('keydown',event=>{if (event.key==='Escape') close(true);});
}
