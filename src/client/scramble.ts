// the serif names in the opening sentence scramble into symbols while the page is being scrolled.
// symbols wipe across each name from the left and then keep changing, one change for every short
// stretch of scrolling, so they turn over exactly as fast as the scroll. the moment the scroll
// lets up, the real letters are typed back in from the left behind a blinking underscore, once.
// a trackpad keeps coasting long after the fingers have lifted, so "lets up" means slowing well
// below the recent top speed, and only a fresh push scrambles the names again. each letter keeps
// the exact width it had, so nothing around the names moves, and at rest the page is put back
// exactly as it was

type Slot={glyph:HTMLElement;real:string};
type Group={slots:Slot[];covered:number};

// one change of symbols for every `stride` pixels scrolled, and the wipe takes `wiped` of them.
// scrambling starts above `start` px/s. it gives way once the speed is under `floor`, or under
// `ease` of the recent top speed, and then a letter comes back every two beats of `beat` ms.
// while coasting, only a speed `push` times what it has been counts as scrolling again
const stride=14, wiped=10, start=160, floor=110, ease=0.72, beat=18, push=1.6;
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
  // turn counts the beats of coming back, and is -1 when the names are not on their way back
  let wheel=0, moved=0, level=scrollY, speed=0, peak=0, coast=0, phase=0, since=0, last=0, frame=0, step=0, turn=-1;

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

  // scrambling: the symbols reach further across with each step until they cover the name, and all of them change
  function scramble(at:number) {
    for (const group of groups) {
      const {slots}=group;
      group.covered=Math.min(slots.length,Math.ceil(slots.length*(at+1)/wiped));
      churn(slots,0,group.covered);
      for (let index=group.covered; index<slots.length; index++) show(slots[index],slots[index].real);
    }
  }
  // coming back: the underscore sits where the next letter will land and blinks on every other
  // beat, while the symbols still to go keep changing. says whether anything is still to come
  function back(at:number):boolean {
    let open=false;
    for (const {slots,covered} of groups) {
      const done=Math.min(covered,Math.floor(at/2)*Math.ceil(slots.length/10));
      for (let index=0; index<done; index++) show(slots[index],slots[index].real);
      if (done<covered) {
        show(slots[done],at%2 ? symbol('_') : '_',true);
        churn(slots,done+1,covered);
        open=true;
      }
    }
    return open;
  }

  function tick(now:number) {
    const elapsed=Math.max(1,Math.min(64,now-last)); last=now;
    // a wheel that scrolls the page reports both; take whichever saw more
    const travel=Math.max(wheel,moved); wheel=moved=0;
    speed+=(travel/elapsed*1000-speed)*Math.min(1,elapsed/70);
    peak=Math.max(speed,peak*Math.exp(-elapsed/1500));
    if (groups.length && turn<0) {
      if (speed<Math.max(floor,peak*ease)) {turn=0; coast=speed; since=beat;}
      else {
        phase+=speed*elapsed/1000/stride;
        if (phase>=1) {phase=Math.min(phase-1,1); scramble(step++);}
      }
    }
    if (turn>=0 || !groups.length) {
      // coast trails the speed on its way down, so the long tail of a flick never looks like a push
      coast=speed>coast ? coast : coast+(speed-coast)*Math.min(1,elapsed/250);
      if (speed>=start && speed>coast*push) {
        if (!groups.length) {engage(); step=0;}
        turn=-1; peak=speed; phase=1;
      } else if (turn>=0) {
        since+=elapsed;
        if (since>=beat) {
          since=Math.min(since-beat,beat);
          if (!back(turn++)) {rest(); turn=-1;}
        }
      }
    }
    if (groups.length || speed>=1) frame=requestAnimationFrame(tick);
    else {frame=0; speed=0; peak=0; coast=0; phase=0;}
  }
  const wake=()=>{if (!frame && ready()) {last=performance.now(); frame=requestAnimationFrame(tick);}};

  addEventListener('wheel',event=>{
    wheel+=Math.abs(event.deltaY)*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? innerHeight : 1);
    wake();
  },{passive:true,signal});
  addEventListener('scroll',()=>{moved+=Math.abs(scrollY-level); level=scrollY; wake();},{passive:true,signal});
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame); frame=0; rest();});
}
