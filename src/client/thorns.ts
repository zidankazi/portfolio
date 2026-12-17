// thorns grow in from the edges behind the page, over the contour lines of a map. the shapes are
// filled off screen and only their edges are kept, printed as dots on a 2px grid, like a tracing
type Spot=[x:number,y:number,turn:number,along:number];
type Print={cells:Int16Array;tone:Uint8Array;when:Float32Array};

// levels is how many contour lines the map is cut into; under is how much ink survives beneath the words
const pitch=2, pad=30, deg=Math.PI/180, levels=9, under=0.3;

// the same drawing every visit: all the chance comes from one seed
let seed=1;
const random=()=>{seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296;};
const pick=(low:number,high:number)=>low+(high-low)*random();
const hash=(x:number,y:number)=>{let h=Math.imul(x,73856093)^Math.imul(y,19349663)^0x9e3779b9; h=Math.imul(h^h>>>16,0x85ebca6b); h=Math.imul(h^h>>>13,0xc2b2ae35); return ((h^h>>>16)>>>0)/4294967296;};
function noise(x:number,y:number):number {
  const col=Math.floor(x), row=Math.floor(y), fx=x-col, fy=y-row, u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy);
  const a=hash(col,row), b=hash(col+1,row), c=hash(col,row+1), d=hash(col+1,row+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function cloud(x:number,y:number):number {
  let sum=0, weight=0.5;
  for (let octave=0; octave<4; octave++) {sum+=weight*noise(x,y); [x,y]=[x*1.6+y*1.2+17.3,y*1.6-x*1.2+5.1]; weight/=2;}
  return sum/0.9375;
}
const ramp=(from:number,to:number,value:number)=>{const t=Math.max(0,Math.min(1,(value-from)/(to-from))); return t*t*(3-2*t);};

let pen:CanvasRenderingContext2D;

// walk a bending line and remember every step of it
function walk(x:number,y:number,turn:number,length:number,bend=0,curl=0,wobble=0):Spot[] {
  const steps=Math.max(8,Math.floor(length/4)), stride=length/steps, spots:Spot[]=[], phase=random()*1000;
  for (let step=0; step<=steps; step++) {
    const along=step/steps;
    spots.push([x,y,turn,along]);
    turn+=(bend+curl*along**3+wobble*(noise(phase+step*0.3,7.7)-0.5))*stride;
    x+=Math.cos(turn)*stride; y+=Math.sin(turn)*stride;
  }
  return spots;
}
// fill a strip along a walk; the edges shake a little so nothing looks ruled
function strip(spots:Spot[],size:number,width:(along:number)=>number,rough=0.2):void {
  const near:number[][]=[], far:number[][]=[], phase=random()*1000;
  spots.forEach(([x,y,turn,along],index)=>{
    const half=size*width(along)*(1+rough*2*(noise(phase+index*0.55,1.3)-0.5))/2;
    const lean=rough*size*0.7*(noise(phase+index*0.4,9.1)-0.5)*Math.min(1,width(along)*2);
    const nx=-Math.sin(turn), ny=Math.cos(turn);
    near.push([x+nx*(half+lean),y+ny*(half+lean)]); far.push([x-nx*(half-lean),y-ny*(half-lean)]);
  });
  pen.beginPath();
  for (const [x,y] of near.concat(far.reverse())) pen.lineTo(x,y);
  pen.closePath(); pen.fill();
}
const taper=(power:number)=>(along:number)=>(1-along)**power;
const lens=(along:number)=>Math.sin(Math.PI*along**0.7)**0.7;
const at=(spots:Spot[],along:number)=>spots[Math.min(spots.length-1,Math.floor(along*(spots.length-1)))];

// one hooked spike off a stem; side is which way it leans
function thorn(x:number,y:number,turn:number,length:number,size:number,side:number):void {
  const hook=-side*pick(0.003,0.015);
  strip(walk(x,y,turn,length,hook,hook*4,0.014),size,taper(pick(1.05,1.4)),0.16);
}
function needles(x:number,y:number,turn:number,count:number,spread:number,short:number,long:number,size:number):void {
  for (let n=0; n<count; n++) {
    const bend=pick(0.0008,0.003)*(random()<0.5 ? -1 : 1);
    strip(walk(x,y,turn+pick(-0.5,0.5)*spread,pick(short,long),bend,bend*4,0.016),size*pick(0.6,1),taper(pick(1,1.3)),0.14);
  }
}
function vine(x:number,y:number,turn:number,length:number,size:number,bend=0,fork=0,reach=1):void {
  const stem=walk(x,y,turn,length,bend,0,0.02);
  strip(stem,size,along=>0.25*(1-along)+0.75*(1-along)**0.6,0.24);
  let along=pick(0.03,0.08), side=random()<0.5 ? 1 : -1;
  while (along<0.96) {
    const [px,py,heading]=at(stem,along), spike=pick(28,84)*(1-along*0.4)*reach;
    thorn(px,py,heading+side*pick(40,76)*deg,spike,Math.max(7,size*pick(0.55,0.85)*(1-along*0.4)),side);
    if (random()<0.3) {const [qx,qy,back]=at(stem,Math.min(0.98,along+8/length)); thorn(qx,qy,back-side*pick(50,90)*deg,spike*pick(0.3,0.5),6,-side);}
    if (random()<fork) vine(px,py,heading+side*pick(24,52)*deg,length*pick(0.25,0.45)*(1-along*0.6),Math.max(8,size*0.7*(1-along*0.5)),-side*pick(0,0.006),0,0.75);
    side=random()<0.7 ? -side : side; along+=pick(22,56)/length;
  }
}
function ribbon(x:number,y:number,turn:number,length:number,size:number,bend:number,thorns=0):void {
  const band=walk(x,y,turn,length,bend,0,0.006);
  strip(band,size,lens,0.28);
  for (let n=0; n<thorns; n++) {
    const [px,py,heading]=at(band,pick(0.15,0.85)), side=random()<0.5 ? 1 : -1;
    thorn(px,py,heading+side*pick(42,74)*deg,pick(30,70),Math.max(7,size*0.7),side);
  }
}
function burst(x:number,y:number,count:number,short:number,long:number):void {
  for (let n=0; n<count; n++) {
    const angle=random()*Math.PI*2, off=pick(0,9), bend=pick(-0.012,0.012);
    strip(walk(x+Math.cos(angle)*off,y+Math.sin(angle)*off,angle+pick(-0.3,0.3),pick(short,long),bend,bend*3,0.014),pick(3.5,7),taper(pick(1,1.5)));
  }
}
// a stem that winds itself up at the end, thorns on the outside
function coil(x:number,y:number,turn:number,length:number,size:number,bend:number,curl:number):void {
  const stem=walk(x,y,turn,length,bend,curl,0.01), side=curl<0 ? 1 : -1;
  strip(stem,size,taper(0.8),0.2);
  for (let along=pick(0.04,0.1); along<0.8; along+=pick(30,60)/length) {
    const [px,py,heading]=at(stem,along);
    thorn(px,py,heading+side*pick(44,72)*deg,pick(26,64)*(1-along*0.6),Math.max(6,size*0.7*(1-along*0.5)),side);
  }
}
// the big growth climbs out of the bottom right and a smaller one answers from the top left;
// the other two corners and a few long stems across the middle are quieter
function grow(width:number,height:number,gutter:number):void {
  const unit=Math.max(0.55,Math.min(1.3,gutter/420));
  needles(width+30,height+40,228*deg,6,1.1,260*unit,560*unit,18);
  vine(width+24,height*0.46,112*deg,760*unit,20,0.0016,0.18,1.35);
  vine(width-70*unit,height+24,-97*deg,height*0.72,16,-0.0005,0.14,1.3);
  ribbon(width+30,height*0.2,118*deg,620*unit,13,0.0021,5);
  ribbon(width-gutter*0.95,height+20,-28*deg,520*unit,12,-0.0016,4);
  burst(width-gutter*0.62,height-70*unit,8,26,96);

  needles(-30,-40,48*deg,4,0.9,200*unit,430*unit,15);
  vine(-24,height*0.36,-52*deg,540*unit,17,0.0019,0.16,1.25);
  ribbon(-30,height*0.66,-80*deg,430*unit,12,0.004,4);

  vine(width-gutter*0.42,-24,104*deg,height*0.5,15,0.0012,0.14,1.1);
  coil(width+20,height*0.08,164*deg,520*unit,13,-0.0012,-0.05);
  vine(gutter*0.3,height+24,-76*deg,height*0.56,16,0.0011,0.16,1.2);
  coil(-20,height*0.9,-14*deg,470*unit,12,-0.0016,-0.06);
  coil(gutter*0.5,-20,82*deg,380*unit,11,0.0014,0.07);
  needles(width+30,height*0.3,152*deg,2,0.2,width*0.42,width*0.6,8);
  needles(-30,height*0.78,-34*deg,2,0.24,width*0.3,width*0.48,7);
  needles(width*0.56,height+30,-118*deg,2,0.3,height*0.5,height*0.8,7);
  burst(gutter*0.4,height*0.52,7,22,80);
}

function blur(source:Float32Array,cols:number,rows:number,reach:number):Float32Array {
  const across=new Float32Array(cols*rows), out=new Float32Array(cols*rows), span=2*reach+1;
  for (let y=0; y<rows; y++) {
    let sum=0;
    for (let x=-reach; x<cols; x++) {
      if (x+reach<cols) sum+=source[y*cols+x+reach];
      if (x-reach-1>=0) sum-=source[y*cols+x-reach-1];
      if (x>=0) across[y*cols+x]=sum/span;
    }
  }
  for (let x=0; x<cols; x++) {
    let sum=0;
    for (let y=-reach; y<rows; y++) {
      if (y+reach<rows) sum+=across[(y+reach)*cols+x];
      if (y-reach-1>=0) sum-=across[(y-reach-1)*cols+x];
      if (y>=0) out[y*cols+x]=sum/span;
    }
  }
  return out;
}

// the map under the thorns: a marbled noise field, worked out every few cells and smoothed between
function terrain(cols:number,rows:number):Float32Array {
  const step=4, wide=Math.ceil(cols/step)+2, tall=Math.ceil(rows/step)+2, coarse=new Float32Array(wide*tall);
  for (let y=0; y<tall; y++) for (let x=0; x<wide; x++) {
    const px=x*step*pitch, py=y*step*pitch;
    const pull=cloud(px*0.0013+31,py*0.0013+4)-0.5, push=cloud(px*0.0013+9,py*0.0013+57)-0.5;
    coarse[y*wide+x]=cloud(px*0.0021+pull*2.4,py*0.0021+push*2.4);
  }
  const field=new Float32Array(cols*rows);
  for (let row=0; row<rows; row++) for (let col=0; col<cols; col++) {
    const x=Math.floor(col/step), y=Math.floor(row/step), fx=col/step-x, fy=row/step-y, i=y*wide+x;
    const top=coarse[i]+(coarse[i+1]-coarse[i])*fx, bottom=coarse[i+wide]+(coarse[i+wide+1]-coarse[i+wide])*fx;
    field[row*cols+col]=top+(bottom-top)*fy;
  }
  return field;
}

// calm says how far a spot is from the words, 0 to 1; under them the ink goes faint
function trace(width:number,height:number,gutter:number,calm:(x:number,y:number)=>number):Print {
  const cols=Math.ceil(width/pitch)+2*pad, rows=Math.ceil(height/pitch)+2*pad;
  const sheet=document.createElement('canvas'); sheet.width=cols; sheet.height=rows;
  pen=sheet.getContext('2d',{willReadFrequently:true})!;
  pen.translate(pad,pad); pen.scale(1/pitch,1/pitch);
  seed=20261216; grow(width,height,gutter);
  const pixels=pen.getImageData(0,0,cols,rows).data, solid=new Float32Array(cols*rows);
  for (let i=0; i<solid.length; i++) solid[i]=pixels[i*4+3]/255;
  // a tight copy for the outline, and a loose one whose contour echoes it a little way out
  const tight=blur(solid,cols,rows,1), loose=blur(blur(solid,cols,rows,4),cols,rows,3);
  const rim=(field:Float32Array,i:number,level:number)=>field[i]>=level && (field[i-1]<level || field[i+1]<level || field[i-cols]<level || field[i+cols]<level);
  const land=terrain(cols,rows), band=(i:number)=>Math.floor(land[i]*levels);
  const kept=new Uint8Array(cols*rows), shade=new Uint8Array(cols*rows);
  for (let row=pad; row<rows-pad; row++) for (let col=pad; col<cols-pad; col++) {
    const i=row*cols+col;
    let ink=rim(tight,i,0.5) ? 1 : cloud(col*0.016+80,row*0.016+3)>0.585 && rim(loose,i,0.12) ? 0.62 : 0, weight=1;
    if (!ink && tight[i]<0.5) {
      const here=band(i);
      if (here>band(i-1) || here>band(i+1) || here>band(i-cols) || here>band(i+cols)) {ink=0.66; weight=0.8;}
    }
    if (!ink) continue;
    // the line breaks up where the noise is thin, like a worn print
    const near=calm((col-pad)*pitch,(row-pad)*pitch);
    ink*=0.5+cloud(col*0.05+7,row*0.05+2);
    if (ink>=0.5 || (ink>=0.36 && hash(col+5,row)>=0.5)) {kept[i]=1; shade[i]=255*weight*(under+(1-under)*near);}
  }
  // stray specks read as dirt on a white page: only runs of a dozen dots or more stay
  const cells:number[]=[], tone:number[]=[], when:number[]=[], far=Math.hypot(width,height)*0.62;
  const print=(i:number)=>{
    const col=i%cols, row=(i-col)/cols, x=(col-pad)*pitch, y=(row-pad)*pitch;
    cells.push(col-pad,row-pad); tone.push(shade[i]);
    when.push(Math.min(Math.hypot(width-x,height-y),Math.hypot(x,y)*1.3)/far+hash(col,row+31)*0.14);
  };
  for (let start=0; start<kept.length; start++) {
    if (kept[start]!==1) continue;
    const run=[start]; kept[start]=2;
    for (let n=0; n<run.length; n++) {
      for (const step of [-cols-1,-cols,-cols+1,-1,1,cols-1,cols,cols+1]) {
        const next=run[n]+step;
        if (kept[next]===1) {kept[next]=2; run.push(next);}
      }
    }
    if (run.length>=12) run.forEach(print);
  }
  // some of the map is shaded in halftone: a lattice of dots that fills in as the tone deepens
  for (let row=pad; row<rows-pad; row+=2) for (let col=pad; col<cols-pad; col+=2) {
    const i=row*cols+col;
    if (kept[i] || loose[i]>0.04) continue;
    const near=calm((col-pad)*pitch,(row-pad)*pitch);
    if (near<0.5) continue;
    const depth=ramp(0.5,0.7,cloud(col*0.0052+40,row*0.0052+11))*(band(i)%2 ? 0.5 : 1)*near;
    const spot=(col-pad)%4 ? ((row-pad)%4 ? 0.42 : 0.72) : (row-pad)%4 ? 0.72 : 0.16;
    if (depth>spot+(hash(col,row+9)-0.5)*0.1) {shade[i]=150; print(i);}
  }
  return {cells:Int16Array.from(cells),tone:Uint8Array.from(tone),when:Float32Array.from(when)};
}

export function mountThorns():void {
  const canvas=document.createElement('canvas');
  canvas.className='thorns'; canvas.setAttribute('aria-hidden','true');
  // a second sheet on top holds the dots the pointer has woken
  const glow=canvas.cloneNode() as HTMLCanvasElement; glow.classList.add('wake');
  document.body.prepend(canvas,glow);
  const context=canvas.getContext('2d'), light=glow.getContext('2d');
  const main=document.querySelector('main');
  if (!context || !light || !main) return;
  const root=document.documentElement;
  const wide=matchMedia('(min-width: 901px)'), mouse=matchMedia('(hover: hover) and (pointer: fine)');
  const block=24, reach=110;
  const blocks=new Map<number,number[]>(), lit=new Map<number,number>();
  let cells:Int16Array=new Int16Array(0), tone:Uint8Array=new Uint8Array(0), size='', timer=0, scale=1, dot=1, frame=0, last=0, printing=0;
  let first=root.classList.contains('enter');

  const stamp=(sheet:CanvasRenderingContext2D,i:number,level=1)=>{sheet.globalAlpha=level*tone[i/2]/255; sheet.fillRect(cells[i]*pitch*scale,cells[i+1]*pitch*scale,dot,dot);};

  function print() {
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if (!wide.matches || !width || !height) {canvas.width=glow.width=0; cells=new Int16Array(0); tone=new Uint8Array(0); blocks.clear(); lit.clear(); size=''; return;}
    const fit=[width,height,devicePixelRatio].join();
    if (size===fit) return;
    size=fit;
    const column=main!.getBoundingClientRect(), nav=document.querySelector('.nav')?.getBoundingClientRect();
    const calm=(x:number,y:number)=>{
      // the ink thins out toward the column of words, along a ragged edge instead of a wall
      const out=Math.max(column.left-x,x-column.right)+(cloud(x*0.006,y*0.006)-0.5)*70;
      let keep=ramp(6,90,out);
      if (nav && keep) keep*=ramp(16,64,Math.hypot(Math.max(nav.left-x,0,x-nav.right),Math.max(nav.top-y,0,y-nav.bottom)));
      return keep;
    };
    const traced=trace(width,height,column.left,calm);
    cells=traced.cells; tone=traced.tone;
    scale=Math.max(1,Math.min(3,Math.round(devicePixelRatio || 1))); dot=scale===1 ? 1 : scale===2 ? 3 : 4;
    canvas.width=glow.width=width*scale; canvas.height=glow.height=height*scale;
    context!.fillStyle=getComputedStyle(canvas).color; light!.fillStyle=getComputedStyle(glow).color;
    blocks.clear(); lit.clear();
    for (let i=0; i<cells.length; i+=2) {
      const key=Math.floor(cells[i+1]*pitch/block)*4096+Math.floor(cells[i]*pitch/block);
      const list=blocks.get(key);
      if (list) list.push(i); else blocks.set(key,[i]);
    }
    cancelAnimationFrame(printing);
    if (!first) {for (let i=0; i<cells.length; i+=2) stamp(context!,i); return;}
    // first visit: the ink spreads out of the two corners the biggest thorns grow from
    first=false;
    const order=Array.from(traced.when.keys()).sort((a,b)=>traced.when[a]-traced.when[b]);
    let done=0, began=0;
    const spread=(now:number)=>{
      began ||= now+260;
      const t=Math.max(0,Math.min(1,(now-began)/1700)), upTo=Math.floor((1-(1-t)**3)*order.length);
      for (; done<upTo; done++) stamp(context!,order[done]*2);
      if (done<order.length) printing=requestAnimationFrame(spread);
    };
    printing=requestAnimationFrame(spread);
  }

  // dots near the pointer darken at once and take a second to settle back
  function settle(now:number) {
    const fade=(now-last)/1100; last=now;
    for (const [key,level] of lit) {
      const x=(key%4096)*block*scale, y=Math.floor(key/4096)*block*scale;
      light!.clearRect(x,y,block*scale,block*scale);
      const next=level-fade;
      if (next<=0) {lit.delete(key); continue;}
      lit.set(key,next);
      for (const i of blocks.get(key)!) stamp(light!,i,next**1.5);
    }
    frame=lit.size ? requestAnimationFrame(settle) : 0;
  }
  function wake(event:PointerEvent) {
    if (event.pointerType!=='mouse' || !mouse.matches || !root.classList.contains('motion') || !blocks.size) return;
    const {clientX:x,clientY:y}=event;
    for (let row=Math.floor((y-reach)/block); row<=Math.floor((y+reach)/block); row++) {
      for (let col=Math.floor((x-reach)/block); col<=Math.floor((x+reach)/block); col++) {
        const key=row*4096+col;
        if (row<0 || col<0 || !blocks.has(key)) continue;
        const level=1-Math.hypot((col+0.5)*block-x,(row+0.5)*block-y)/reach;
        if (level>(lit.get(key) ?? 0)) lit.set(key,level);
      }
    }
    if (lit.size && !frame) {last=performance.now(); frame=requestAnimationFrame(settle);}
  }

  print();
  if (root.classList.contains('motion') && !root.classList.contains('enter')) canvas.animate([{opacity:0},{opacity:1}],{duration:600,easing:'ease'});
  addEventListener('resize',()=>{clearTimeout(timer); timer=window.setTimeout(print,160);});
  addEventListener('pointermove',wake,{passive:true});
}
