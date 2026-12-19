// the serif names in the opening sentence scramble into symbols while the page is being scrolled,
// and the scroll plays it like a film: symbols wipe across each name from the left, churn, and
// then the real letters are typed back in behind a blinking underscore. every step of that is
// one short stretch of scrolling, so it runs exactly as fast as the scroll does, and scrolling on
// plays it again. if the scroll stops partway, the names finish coming back on their own. each
// letter keeps the exact width it had, so nothing around the names moves, and at rest the page
// is put back exactly as it was

type Slot={glyph:HTMLElement;real:string};
type Group={slots:Slot[];covered:number};

// one step for every this many pixels scrolled, the speed under which the names finish on their
// own, and how long each step lasts when they do
const stride=14, idle=80, beat=22;
// a run through, in steps: the symbols have wiped across by `wiped`, they churn until `churned`,
// the letters are typed back by `typed`, and the names are left readable until `held`
const wiped=10, churned=18, typed=40, held=48;
const symbols='_!X$0-+*#';
function symbol(avoid=''):string {
  let next=avoid;
  while (next===avoid) next=symbols[Math.floor(Math.random()*symbols.length)];
  return next;
}
// the letters of a word are all different widths, but its symbols are spaced evenly across it,
// like type from a typewriter: each one is told how far to sit from the middle of its own slot
function spread(glyphs:HTMLElement[],widths:number[]):void {
  const whole=widths.reduce((sum,width)=>sum+width,0);
  let left=0;
  glyphs.forEach((glyph,index)=>{
    glyph.style.setProperty('--x',((index+0.5)*whole/glyphs.length-left-widths[index]/2).toFixed(2)+'px');
    left+=widths[index];
  });
}
const element=(className:string,text='')=>{const node=document.createElement('span'); if (className) node.className=className; node.textContent=text; return node;};

export function mountScramble(signal:AbortSignal):void {
  const root=document.documentElement, say=document.querySelector<HTMLElement>('.say');
  if (!say || !root.classList.contains('motion')) return;
  // the intro has the words first
  const ready=()=>!root.classList.contains('enter') || root.classList.contains('landed');

  let groups:Group[]=[], undo:(()=>void)[]=[];
  let wheel=0, moved=0, level=scrollY, speed=0, phase=0, since=0, last=0, frame=0, step=0;

  function engage() {
    // measure everything first, then change the page once
    const names=[...say!.querySelectorAll<HTMLElement>('h1 .word')].map(word=>[...word.querySelectorAll<HTMLElement>('.ch')].map(slot=>({slot,width:slot.getBoundingClientRect().width})));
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
    for (const word of names) {
      for (const {slot,width} of word) {
        const glyph=slot.firstElementChild as HTMLElement, real=glyph.textContent ?? '';
        slot.style.width=width+'px'; slot.classList.add('slot');
        name.push({glyph,real});
        undo.push(()=>{glyph.textContent=real; glyph.classList.remove('sym','caret'); glyph.removeAttribute('style'); slot.style.removeProperty('width'); slot.classList.remove('slot');});
      }
      spread(word.map(({slot})=>slot.firstElementChild as HTMLElement),word.map(({width})=>width));
    }
    groups=[{slots:name,covered:0}];
    for (const texts of runs) {
      const slots:Slot[]=[];
      for (const {text,widths} of texts) {
        // screen readers and the clipboard keep the real words; the letters on show are only for the eye
        const wrap=element('scr'), show=element('scr-show');
        show.setAttribute('aria-hidden','true');
        let word:HTMLElement | null=null, glyphs:HTMLElement[]=[], sizes:number[]=[];
        const close=()=>{if (glyphs.length) spread(glyphs,sizes); glyphs=[]; sizes=[];};
        Array.from(text.data,(char,index)=>{
          if (!char.trim()) {
            word=null; close();
            if (!widths[index]) {show.append(char); return;}
            const gap=element('slot',char);
            gap.style.width=widths[index]+'px'; show.append(gap); return;
          }
          if (!word) {word=element('word'); show.append(word);}
          const slot=element('slot'), glyph=element('',char);
          slot.style.width=widths[index]+'px';
          slot.append(glyph); word.append(slot);
          slots.push({glyph,real:char}); glyphs.push(glyph); sizes.push(widths[index]);
        });
        close();
        wrap.append(element('sr',text.data),show);
        text.replaceWith(wrap);
        undo.push(()=>wrap.replaceWith(text));
      }
      groups.push({slots,covered:0});
    }
  }
  function rest() {
    for (const step of undo) step();
    groups=[]; undo=[];
  }
  const show=(slot:Slot,char:string,caret=false)=>{
    slot.glyph.classList.toggle('caret',caret);
    if (slot.glyph.textContent===char) return;
    slot.glyph.textContent=char; slot.glyph.classList.toggle('sym',char!==slot.real);
  };
  // no symbol repeats the one before it, in place or in the row
  const churn=(slots:Slot[],from:number,to:number)=>{
    for (let index=from; index<to; index++) {
      let next=symbol(slots[index].glyph.textContent ?? '');
      if (index>from && next===slots[index-1].glyph.textContent) next=symbol(next);
      show(slots[index],next);
    }
  };

  // one frame of the run
  function draw(at:number) {
    for (const group of groups) {
      const {slots}=group, count=slots.length;
      if (at<churned) {
        group.covered=Math.min(count,Math.ceil(count*(at+1)/wiped));
        churn(slots,0,group.covered);
        for (let index=group.covered; index<count; index++) show(slots[index],slots[index].real);
      } else if (at<typed) {
        // the underscore sits where the next letter will land, and blinks on every other step
        const turn=at-churned, back=Math.min(group.covered,Math.floor(turn/2)*Math.ceil(count/((typed-churned)/2)));
        for (let index=0; index<back; index++) show(slots[index],slots[index].real);
        if (back<group.covered) {
          show(slots[back],turn%2 ? symbol('_') : '_',true);
          churn(slots,back+1,group.covered);
        }
      } else {
        group.covered=0;
        for (const slot of slots) show(slot,slot.real);
      }
    }
  }

  function tick(now:number) {
    const elapsed=Math.max(1,Math.min(64,now-last)); last=now;
    // a wheel that scrolls the page reports both; take whichever saw more
    const travel=Math.max(wheel,moved); wheel=moved=0;
    speed+=(travel/elapsed*1000-speed)*Math.min(1,elapsed/70);
    if (speed>=idle) {
      if (!groups.length) {engage(); step=0;}
      phase+=speed*elapsed/1000/stride;
      if (phase>=1) {
        phase=Math.min(phase-1,1); since=0;
        draw(step);
        step=(step+1)%held;
      }
    } else if (groups.length) {
      // the scroll has stopped: skip what is left of the wipe and type the names back at a steady pace
      since+=elapsed;
      if (since>=beat) {
        since=Math.min(since-beat,beat);
        step=Math.max(step,churned);
        draw(step);
        if (step++>=typed) rest();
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
