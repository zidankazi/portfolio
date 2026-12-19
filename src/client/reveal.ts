// trial intros for the home page, picked with ?reveal=print, register or both. the words arrive
// the way the thorns do: ink spreading in from two corners, each letter landing on its own beat.
// the top sentence is split into letters and the small print into words; once everything has
// landed the page is put back exactly as the server sent it

// these come in as one piece: pictures, and words that already paint themselves with a background
const whole='img, .sheen';
// these are left alone: a label that is hidden until used, and the waiting shimmer
const skipped='.copy-done, .shimmer';

const span=480, jitter=80, lead=40, longest=400;
const scatter=(index:number)=>(Math.imul(index+1,2654435761)>>>0)/4294967296;

export function mountReveal():void {
  const root=document.documentElement;
  const say=document.querySelector<HTMLElement>('.say'), fine=document.querySelector<HTMLElement>('.fine');
  if (!root.dataset.reveal) return;
  if (!root.classList.contains('enter') || !say || !fine) {delete root.dataset.reveal; return;}

  // every unit belongs to a word, so that a whole word's red plate can land at once
  const units:HTMLElement[]=[], made:HTMLElement[]=[], words:number[]=[];
  const names=new Map<Element,number>();
  let word=0;
  const split=(node:Node,letters:boolean)=>{
    for (const child of [...node.childNodes]) {
      if (child instanceof Text) {
        const parent=child.parentElement!;
        // the name is already one element per letter
        const name=parent.parentElement?.closest('.word');
        if (name) {
          if (!names.has(name)) names.set(name,++word);
          parent.classList.add('g'); units.push(parent); words.push(names.get(name)!); continue;
        }
        const piece=document.createDocumentFragment();
        for (const part of letters ? [...child.data] : child.data.split(/(\s+)/)) {
          if (!part.trim()) {word++; piece.append(part); continue;}
          const unit=document.createElement('span');
          unit.className='g'; unit.textContent=part;
          units.push(unit); made.push(unit); words.push(word); piece.append(unit);
        }
        child.replaceWith(piece);
      } else if (child instanceof HTMLElement && !child.matches(skipped)) {
        if (child.matches(whole)) {child.classList.add('g','whole'); units.push(child); words.push(++word); word++;}
        else split(child,letters);
      }
    }
  };

  const begin=()=>{
    if (!say.isConnected) return;
    split(say,true); split(fine,false);
    // the same two corners the thorns spread from, but the top left leads here so the name lands first
    const width=innerWidth, height=innerHeight;
    const when=units.map(unit=>{
      const box=unit.getBoundingClientRect(), x=box.left+box.width/2, y=Math.min(height,box.top+box.height/2);
      return Math.min(Math.hypot(x,y),Math.hypot(width-x,height-y)*1.25);
    });
    const first=Math.min(...when), range=Math.max(...when)-first || 1;
    const delays=when.map((value,index)=>Math.round(lead+(value-first)/range*span+scatter(index)*jitter));
    const plates=new Map<number,number>();
    delays.forEach((delay,index)=>plates.set(words[index],Math.min(delay,plates.get(words[index]) ?? delay)));
    units.forEach((unit,index)=>{unit.style.setProperty('--d',delays[index]+'ms'); unit.style.setProperty('--w',plates.get(words[index])+'ms');});
    root.classList.add('split');
    setTimeout(()=>{
      if (!say.isConnected) return;
      for (const unit of made) unit.replaceWith(unit.textContent ?? '');
      for (const unit of units) {unit.classList.remove('g','whole'); unit.style.removeProperty('--d'); unit.style.removeProperty('--w');}
      say.normalize(); fine.normalize();
      root.classList.add('landed');
    },lead+span+jitter+longest+120);
  };
  // the letters should land in their own typeface, not in the fallback; half a second is the most it waits
  void Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,500))]).then(begin);
}
