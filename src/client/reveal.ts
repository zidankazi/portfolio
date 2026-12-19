// the about page's intro, once per visit. the words arrive the way the thorns do: ink spreading in
// from two corners, each piece landing on its own beat as dots, then solid. the top sentence is
// split into letters and the small print into words, and the name is printed out of register, a
// red plate first and the black over it. once everything has landed the page is put back exactly
// as the server sent it

// these come in as one piece: pictures, and words that already paint themselves with a background
const whole='img, .sheen, .arrow, .swap';
// these are left alone: a label that is hidden until used, and the waiting shimmer
const skipped='.copy-done, .shimmer';

const span=480, jitter=80, lead=40, longest=490;
const scatter=(index:number)=>(Math.imul(index+1,2654435761)>>>0)/4294967296;

export function mountReveal():void {
  const root=document.documentElement;
  const say=document.querySelector<HTMLElement>('.say'), fine=document.querySelector<HTMLElement>('.fine');
  if (!root.classList.contains('enter') || !say || !fine) return;

  const units:HTMLElement[]=[], made:HTMLElement[]=[];
  const split=(node:Node,letters:boolean)=>{
    for (const child of [...node.childNodes]) {
      if (child instanceof Text) {
        const parent=child.parentElement!;
        // the name is already one element per letter
        if (parent.parentElement?.classList.contains('ch')) {parent.classList.add('g'); units.push(parent); continue;}
        const piece=document.createDocumentFragment();
        for (const part of letters ? [...child.data] : child.data.split(/(\s+)/)) {
          if (!part.trim()) {piece.append(part); continue;}
          const unit=document.createElement('span');
          unit.className='g'; unit.textContent=part;
          units.push(unit); made.push(unit); piece.append(unit);
        }
        child.replaceWith(piece);
      } else if (child instanceof HTMLElement && !child.matches(skipped)) {
        if (child.matches(whole)) {child.classList.add('g','whole'); units.push(child);}
        else split(child,letters);
      }
    }
  };

  const begin=()=>{
    // the page may have been left while the typefaces were loading
    if (!say.isConnected || !root.classList.contains('enter')) return;
    split(say,true); split(fine,false);
    // the same two corners the thorns spread from, but the top left leads here so the name lands first
    const width=innerWidth, height=innerHeight;
    const when=units.map(unit=>{
      const box=unit.getBoundingClientRect(), x=box.left+box.width/2, y=Math.min(height,box.top+box.height/2);
      return Math.min(Math.hypot(x,y),Math.hypot(width-x,height-y)*1.25);
    });
    const first=Math.min(...when), range=Math.max(...when)-first || 1;
    // a word of the name gets its red plate when its earliest letter is due
    const plates=new Map<Element,number>();
    units.forEach((unit,index)=>{
      const delay=Math.round(lead+(when[index]-first)/range*span+scatter(index)*jitter);
      unit.style.setProperty('--d',delay+'ms');
      const word=unit.closest('.word');
      if (word) plates.set(word,Math.min(delay,plates.get(word) ?? delay));
    });
    for (const [word,delay] of plates) (word as HTMLElement).style.setProperty('--w',delay+'ms');
    root.classList.add('split');
    setTimeout(()=>{
      if (!say.isConnected) return;
      for (const unit of made) unit.replaceWith(unit.textContent ?? '');
      for (const unit of units) {unit.classList.remove('g','whole'); unit.style.removeProperty('--d');}
      for (const word of plates.keys()) (word as HTMLElement).removeAttribute('style');
      say.normalize(); fine.normalize();
      root.classList.add('landed');
    },lead+span+jitter+longest+120);
  };
  // the letters should land in their own typeface, not in the fallback; half a second is the most it waits
  void Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,500))]).then(begin);
}
