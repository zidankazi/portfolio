// the serif names in the opening sentence scramble while the page is being scrolled, and how fast
// the letters change follows how fast the scroll is. a slow drag flips a few letters now and then;
// a hard flick churns every one of them. when the scroll dies down they settle back left to right.
// each letter keeps the exact width it had, so nothing around the names moves, and at rest the
// page is put back exactly as it was

type Slot={glyph:HTMLElement;real:string};
type Group={slots:Slot[];settled:number};

// one change of letters for every this many pixels scrolled, the speed at which every letter is
// in play, and the speed under which the names start to settle
const stride=30, flatOut=1800, idle=50;
// stand-ins come from letters of the same case and about the same width, so a scrambled word
// keeps its outline and the letters don't pile into each other
const sets=['fijlrt','mw','abcdeghknopqsuvxyz','IJLT','MW','ABCDEFGHKNOPQRSUVXYZ'];
function other(real:string,shown:string):string {
  const set=sets.find(letters=>letters.includes(real));
  if (!set) return real;
  const rest=[...set].filter(letter=>letter!==real), fresh=rest.filter(letter=>letter!==shown);
  const pool=fresh.length ? fresh : rest;
  return pool[Math.floor(Math.random()*pool.length)];
}
const element=(className:string,text='')=>{const node=document.createElement('span'); if (className) node.className=className; node.textContent=text; return node;};

export function mountScramble(signal:AbortSignal):void {
  const root=document.documentElement, say=document.querySelector<HTMLElement>('.say');
  if (!say || !root.classList.contains('motion')) return;
  // the intro has the words first
  const ready=()=>!root.classList.contains('enter') || root.classList.contains('landed');

  let groups:Group[]=[], undo:(()=>void)[]=[];
  let wheel=0, moved=0, level=scrollY, speed=0, phase=0, since=0, last=0, frame=0;

  function engage() {
    // measure everything first, then change the page once
    const names=[...say!.querySelectorAll<HTMLElement>('h1 .ch')].map(slot=>({slot,width:slot.getBoundingClientRect().width}));
    const range=document.createRange();
    const runs=[...say!.querySelectorAll<HTMLElement>('a, .nm')].map(target=>{
      const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT), texts:{text:Text;widths:number[]}[]=[];
      while (walker.nextNode()) {
        const text=walker.currentNode as Text;
        if (!text.data.trim()) continue;
        // a letter's slot runs from where it starts to where the next one starts, which keeps the kerning
        const boxes=Array.from(text.data,(_char,index)=>{range.setStart(text,index); range.setEnd(text,index+1); return range.getBoundingClientRect();});
        // (0 marks a space the line breaks at, which is left as it is)
        texts.push({text,widths:boxes.map((box,index)=>{
          const next=boxes[index+1], along=next && Math.abs(next.top-box.top)<1 && next.left>box.left;
          return along ? next.left-box.left : text.data[index].trim() ? box.width : 0;
        })});
      }
      return texts;
    });

    const name:Slot[]=[];
    for (const {slot,width} of names) {
      const glyph=slot.firstElementChild as HTMLElement, real=glyph.textContent ?? '';
      slot.style.width=width+'px'; slot.classList.add('slot');
      name.push({glyph,real});
      undo.push(()=>{glyph.textContent=real; slot.style.removeProperty('width'); slot.classList.remove('slot');});
    }
    groups=[{slots:name,settled:0}];
    for (const texts of runs) {
      const slots:Slot[]=[];
      for (const {text,widths} of texts) {
        // screen readers and the clipboard keep the real words; the letters on show are only for the eye
        const wrap=element('scr'), show=element('scr-show');
        show.setAttribute('aria-hidden','true');
        let word:HTMLElement | null=null;
        Array.from(text.data,(char,index)=>{
          if (!char.trim()) {
            word=null;
            if (!widths[index]) {show.append(char); return;}
            const gap=element('slot',char);
            gap.style.width=widths[index]+'px'; show.append(gap); return;
          }
          if (!word) {word=element('word'); show.append(word);}
          const slot=element('slot'), glyph=element('',char);
          slot.style.width=widths[index]+'px';
          slot.append(glyph); word.append(slot);
          slots.push({glyph,real:char});
        });
        wrap.append(element('sr',text.data),show);
        text.replaceWith(wrap);
        undo.push(()=>wrap.replaceWith(text));
      }
      groups.push({slots,settled:0});
    }
  }
  function rest() {
    for (const step of undo) step();
    groups=[]; undo=[];
  }
  const show=(slot:Slot,char:string)=>{if (slot.glyph.textContent!==char) slot.glyph.textContent=char;};

  function tick(now:number) {
    const elapsed=Math.max(1,Math.min(64,now-last)); last=now;
    // a wheel that scrolls the page reports both; take whichever saw more
    const travel=Math.max(wheel,moved); wheel=moved=0;
    speed+=(travel/elapsed*1000-speed)*Math.min(1,elapsed/110);
    if (speed>=idle) {
      if (!groups.length) engage();
      for (const group of groups) group.settled=0;
      phase+=speed*elapsed/1000/stride;
      if (phase>=1) {
        phase%=1;
        const share=0.25+0.75*Math.min(1,speed/flatOut);
        for (const group of groups) for (const slot of group.slots) show(slot,Math.random()<share ? other(slot.real,slot.glyph.textContent ?? '') : slot.real);
      }
    } else if (groups.length) {
      // settling: the real letters come back from the left while the rest keep turning over
      since+=elapsed;
      if (since>=34) {
        since=0;
        let open=false;
        for (const group of groups) {
          group.settled=Math.min(group.slots.length,group.settled+Math.max(1,Math.ceil(group.slots.length/10)));
          group.slots.forEach((slot,index)=>show(slot,index<group.settled ? slot.real : slot.glyph.textContent===slot.real ? slot.real : other(slot.real,slot.glyph.textContent ?? '')));
          if (group.settled<group.slots.length) open=true;
        }
        if (!open) rest();
      }
    }
    if (groups.length || speed>=1) frame=requestAnimationFrame(tick);
    else {frame=0; speed=0; phase=0;}
  }
  const wake=()=>{if (!frame && ready()) {last=performance.now(); frame=requestAnimationFrame(tick);}};

  addEventListener('wheel',event=>{
    wheel+=Math.abs(event.deltaY)*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? innerHeight : 1);
    wake();
  },{passive:true,signal});
  addEventListener('scroll',()=>{moved+=Math.abs(scrollY-level); level=scrollY; wake();},{passive:true,signal});
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame); frame=0; rest();});
}
