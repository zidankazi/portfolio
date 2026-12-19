// thorns grow in from the edges behind the page, over the contour lines of a map. the shapes are
// filled off screen and only their edges are kept, printed as dots on a 2px grid, like a tracing.
// every page on the domain shows it, /inkling included, so it is served on its own at
// /shared/thorns.js and loaded as a deferred script
type Spot=[x:number,y:number,turn:number,along:number];
type Print={cells:Int16Array;tone:Uint8Array;when:Float32Array;red:Uint8Array};

// levels is how many contour lines the map is cut into; under is how much ink survives beneath
// the words, which a page can set on the script tag: data-under="0" keeps it to the margins
const pitch=2, pad=30, deg=Math.PI/180, levels=24, key='thorns';
const under=Number((document.currentScript as HTMLScriptElement | null)?.dataset.under ?? 0.3);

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
const at=(spots:Spot[],along:number)=>spots[Math.min(spots.length-1,Math.floor(along*(spots.length-1)))];

// one hooked spike off a stem; side is which way it leans
function thorn(x:number,y:number,turn:number,length:number,size:number,side:number):void {
  const hook=-side*pick(0.004,0.009)*80/Math.max(40,length);
  strip(walk(x,y,turn,length,hook,hook*5,0),size,taper(pick(0.85,1.05)),0.04);
}
function needles(x:number,y:number,turn:number,count:number,spread:number,short:number,long:number,size:number):void {
  for (let n=0; n<count; n++) {
    const bend=pick(0.0004,0.0014)*(random()<0.5 ? -1 : 1);
    strip(walk(x,y,turn+((n+pick(0.2,0.8))/count-0.5)*spread,pick(short,long),bend,bend*3,0.003),size*pick(0.7,1),taper(pick(0.9,1.15)),0.04);
  }
}
// a cane: a long stem that narrows to a point, thorns down both sides at an even pace
function vine(x:number,y:number,turn:number,length:number,size:number,bend=0):Spot[] {
  const stem=walk(x,y,turn,length,bend,0,0.003), width=(along:number)=>0.2*(1-along)+0.8*(1-along)**0.5;
  strip(stem,size,width,0.05);
  let along=pick(0.03,0.07), side=random()<0.5 ? 1 : -1;
  while (along<0.95) {
    // a thorn starts at the heart of the stem, so it is cut long enough to clear the bark
    const [px,py,heading]=at(stem,along), girth=size*Math.max(0.3,width(along));
    thorn(px,py,heading+side*pick(52,70)*deg,girth*pick(2.3,3.1),girth*0.95,side);
    side=-side; along+=girth*pick(1.9,2.7)/length;
  }
  return stem;
}
// a caltrop: spikes of two lengths around a small heart, cut as one shape
function star(x:number,y:number,points:number,inner:number,outer:number):void {
  const spin=random()*Math.PI*2;
  pen.beginPath();
  for (let n=0; n<points*2; n++) {
    const angle=spin+n*Math.PI/points, far=n%2 ? inner : outer*(n%4 ? 0.62 : 1);
    pen.lineTo(x+Math.cos(angle)*far,y+Math.sin(angle)*far);
  }
  pen.closePath(); pen.fill();
}
// a four pointed glint with hollow sides
function glint(x:number,y:number,size:number):void {
  pen.beginPath(); pen.moveTo(x,y-size);
  for (const [tx,ty] of [[size*0.72,0],[0,size],[-size*0.72,0],[0,-size]]) pen.quadraticCurveTo(x,y,x+tx,y+ty);
  pen.fill();
}
// a strand of barbed wire, pulled almost straight
function wire(x:number,y:number,toX:number,toY:number):void {
  const length=Math.hypot(toX-x,toY-y), strand=walk(x,y,Math.atan2(toY-y,toX-x)-0.00006*length,length,0.00012);
  strip(strand,3,()=>1,0);
  for (let along=30/length; along<1; along+=74/length) {
    const [px,py,heading]=at(strand,along);
    for (const lean of [62,118,242,298]) strip(walk(px,py,heading+lean*deg,19),5,taper(0.9),0);
  }
}
// one heavy cane rises in each margin, with a fan of needles in the corner across from it. caltrops,
// glints and two strands of wire sit in the space between; nothing is mirrored and little overlaps.
// the answer is where the flower on the right cane goes, and how big it is
function grow(width:number,height:number,gutter:number):[x:number,y:number,turn:number,size:number] {
  const unit=Math.max(0.6,Math.min(1.35,gutter/420)), right=width-gutter;
  const cane=vine(width-gutter*0.1,height+70,-100*deg,height*0.8,66*unit,-0.0005);
  needles(width+40,-50,133*deg,5,0.85,170*unit,330*unit,22*unit);
  star(right+gutter*0.27,height*0.8,7,13*unit,62*unit);
  glint(width-gutter*0.15,height*0.53,22*unit); glint(right+gutter*0.13,height*0.6,13*unit);
  wire(width+40,height*0.44,width*0.5,-40);

  vine(gutter*0.8,height+60,-118*deg,height*0.72,52*unit,0.0004);
  needles(-40,-50,50*deg,4,0.8,180*unit,380*unit,20*unit);
  star(gutter*0.2,height*0.76,6,11*unit,52*unit);
  glint(gutter*0.62,height*0.5,36*unit); glint(gutter*0.5,height*0.31,18*unit); glint(gutter*0.12,height*0.52,13*unit);
  wire(-40,height*0.58,width*0.62,height+40);
  // it opens as near the tip of the cane as it can without leaning over the words
  const size=54*unit;
  let spot=cane.length-1;
  while (spot && cane[spot][0]<right+size+22) spot--;
  const [x,y,turn]=cane[spot];
  return [x,y,turn,size];
}

// the one flower in the thicket: a wild rose at the end of the right cane, the only thing printed
// in colour. each of its five petals is cut on its own, later ones lying over earlier ones, so the
// lines between them survive; the answer says which piece owns each cell, 0 for none.
// 1 to 5 are the petals, 6 the heart, 7 the stamens inside it
function bloom(cols:number,rows:number,x:number,y:number,turn:number,size:number):Uint8Array {
  const owner=new Uint8Array(cols*rows), reach=Math.ceil(size*1.2/pitch)+2, span=2*reach+1;
  const left=Math.round(x/pitch)+pad-reach, top=Math.round(y/pitch)+pad-reach;
  const sheet=document.createElement('canvas'); sheet.width=sheet.height=span;
  const cut=sheet.getContext('2d',{willReadFrequently:true})!;
  const claim=(piece:number)=>{
    const alpha=cut.getImageData(0,0,span,span).data;
    for (let row=0; row<span; row++) for (let col=0; col<span; col++) {
      if (alpha[(row*span+col)*4+3]<128 || top+row<1 || top+row>=rows-1 || left+col<1 || left+col>=cols-1) continue;
      owner[(top+row)*cols+left+col]=piece;
    }
  };
  // the flower is turned a little away, so it is drawn squashed along its stem
  const place=(spin:number)=>{
    cut.setTransform(1,0,0,1,0,0); cut.clearRect(0,0,span,span);
    cut.translate(pad-left,pad-top); cut.scale(1/pitch,1/pitch); cut.translate(x,y); cut.rotate(turn); cut.scale(0.84,1); cut.rotate(spin);
  };
  for (let petal=0; petal<5; petal++) {
    // a heart with its point at the middle of the flower: wide enough to lap its neighbours near
    // the base, narrow enough that each one shows as its own lobe at the rim
    const long=size*(0.93+0.14*hash(petal,91)), wide=0.92+0.16*hash(petal,57);
    place((petal*72+26+10*(hash(petal,13)-0.5))*deg);
    cut.beginPath(); cut.moveTo(0,0);
    cut.bezierCurveTo(long*0.25,-long*0.44*wide,long*0.74,-long*0.66*wide,long,-long*0.24);
    cut.quadraticCurveTo(long*1.06,-long*0.06,long*0.9,0);
    cut.quadraticCurveTo(long*1.06,long*0.06,long,long*0.24);
    cut.bezierCurveTo(long*0.74,long*0.66*wide,long*0.25,long*0.44*wide,0,0);
    cut.fill(); claim(petal+1);
  }
  place(0); cut.beginPath(); cut.arc(0,0,size*0.21,0,Math.PI*2); cut.fill(); claim(6);
  for (let n=0; n<6; n++) {
    const angle=(n+hash(n,5)*0.4)/5*Math.PI*2, far=n<5 ? size*0.11 : 0;
    const px=x+Math.cos(turn)*Math.cos(angle)*far*0.84-Math.sin(turn)*Math.sin(angle)*far, py=y+Math.sin(turn)*Math.cos(angle)*far*0.84+Math.cos(turn)*Math.sin(angle)*far;
    owner[(Math.round(py/pitch)+pad)*cols+Math.round(px/pitch)+pad]=7;
  }
  return owner;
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

// the map under the thorns: smooth hills, stirred into a spiral in a few places. it is worked
// out every few cells and smoothed between
function terrain(cols:number,rows:number,width:number,height:number,gutter:number):Float32Array {
  const swirls=[[gutter*0.5,height*0.27,gutter*0.62,6.5],[width-gutter*0.4,height*0.72,gutter*0.58,-7.5],[width*0.6,height*1.04,330,5]];
  const step=3, wide=Math.ceil(cols/step)+2, tall=Math.ceil(rows/step)+2, coarse=new Float32Array(wide*tall);
  for (let y=0; y<tall; y++) for (let x=0; x<wide; x++) {
    let px=(x*step-pad)*pitch, py=(y*step-pad)*pitch;
    for (const [cx,cy,size,twist] of swirls) {
      const dx=px-cx, dy=py-cy, far=Math.hypot(dx,dy);
      if (far>=size) continue;
      const angle=twist*(1-far/size)**2, cos=Math.cos(angle), sin=Math.sin(angle);
      px=cx+dx*cos-dy*sin; py=cy+dx*sin+dy*cos;
    }
    const pull=noise(px*0.0016+31,py*0.0016+4)-0.5, push=noise(px*0.0016+9,py*0.0016+57)-0.5;
    px=px*0.0023+pull*0.9+3.1; py=py*0.0023+push*0.9+8.7;
    coarse[y*wide+x]=noise(px,py)*0.7+noise(px*2.3+5.2,py*2.3+1.3)*0.3;
  }
  const field=new Float32Array(cols*rows);
  for (let row=0; row<rows; row++) for (let col=0; col<cols; col++) {
    const x=Math.floor(col/step), y=Math.floor(row/step), fx=col/step-x, fy=row/step-y, i=y*wide+x;
    const top=coarse[i]+(coarse[i+1]-coarse[i])*fx, bottom=coarse[i+wide]+(coarse[i+wide+1]-coarse[i+wide])*fx;
    field[row*cols+col]=top+(bottom-top)*fy;
  }
  return field;
}

// tone is printed as a halftone: dots on every other cell, filled in by an ordered screen
const mesh=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const toned=(col:number,row:number,tone:number)=>!(col&1) && !(row&1) && mesh[(row>>1&3)*4+(col>>1&3)]<tone*16;
// the high ground of the map is tinted, a step heavier with each rise
const tint=(rise:number)=>rise<0.56 ? 0 : rise<0.61 ? 0.07 : rise<0.66 ? 0.13 : rise<0.71 ? 0.26 : 0.5;
// numerals for the heights marked on the summits, three cells wide and five tall
const digits=[0x7b6f,0x2c97,0x73e7,0x73cf,0x5bc9,0x79cf,0x79ef,0x7249,0x7bef,0x7bcf];

// the drawing is a sundial. the light crosses the top of the page with the clock in the sidebar,
// which keeps New York time: it comes up on the left at six, stands overhead at noon and goes down
// on the right at six, and the moon makes the same trip overnight with less to give. the answer is
// which way a shadow falls, in cells, and how dark it is; long shadows are low and pale
type Light=[x:number,y:number,strength:number];
const clock=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'numeric',hourCycle:'h23',timeZone:'America/New_York'});
function daylight():Light {
  const [hour,minute]=clock.formatToParts(new Date()).filter(part=>part.type==='hour' || part.type==='minute').map(part=>Number(part.value));
  const time=hour+minute/60, angle=Math.PI*((time+18)%12)/12, reach=5/Math.max(0.38,Math.sin(angle));
  return [Math.round(Math.cos(angle)*reach),Math.round(Math.sin(angle)*reach),(time>=6 && time<18 ? 0.95 : 0.65)*Math.min(1,7/reach)**0.5];
}

// calm says how far a spot is from the words, 0 to 1; under them the ink goes faint
function trace(width:number,height:number,gutter:number,calm:(x:number,y:number)=>number,[sunX,sunY,strength]:Light):Print {
  const cols=Math.ceil(width/pitch)+2*pad, rows=Math.ceil(height/pitch)+2*pad;
  const sheet=document.createElement('canvas'); sheet.width=cols; sheet.height=rows;
  pen=sheet.getContext('2d',{willReadFrequently:true})!;
  pen.translate(pad,pad); pen.scale(1/pitch,1/pitch);
  seed=20261216;
  const [tipX,tipY,heading,spread]=grow(width,height,gutter), flower=bloom(cols,rows,tipX,tipY,heading,spread);
  // the flower counts as solid too, so it throws a shadow like everything else
  const pixels=pen.getImageData(0,0,cols,rows).data, solid=new Float32Array(cols*rows);
  for (let i=0; i<solid.length; i++) solid[i]=flower[i] ? 1 : pixels[i*4+3]/255;
  // a tight copy for the outline, and a loose one for the shading and the shadow
  const tight=blur(solid,cols,rows,1), loose=blur(blur(solid,cols,rows,4),cols,rows,3);
  const rim=(field:Float32Array,i:number,level:number)=>field[i]>=level && (field[i-1]<level || field[i+1]<level || field[i-cols]<level || field[i+cols]<level);
  const land=terrain(cols,rows,width,height,gutter), band=(i:number)=>Math.floor(land[i]*levels);
  // kept: 1 a line waiting to be checked, 2 a line that stays, 3 nothing may print here
  const kept=new Uint8Array(cols*rows), shade=new Uint8Array(cols*rows), near=new Float32Array(cols*rows);
  for (let row=pad; row<rows-pad; row++) for (let col=pad; col<cols-pad; col++) {
    const i=row*cols+col;
    near[i]=calm((col-pad)*pitch,(row-pad)*pitch);
    // the flower is printed on its own further down, and nothing grey may touch it
    if (flower[i] || flower[i-1] || flower[i+1] || flower[i-cols] || flower[i+cols]) {kept[i]=3; continue;}
    let ink=rim(tight,i,0.5) ? 1 : 0;
    if (!ink && tight[i]<0.5) {
      // contour lines: every fourth is drawn whole, the ones between are dotted and stop short of the words.
      // they are printed well under the weight of the thorns, so the two never read as one tangle
      const here=band(i);
      if (here>band(i-1) || here>band(i+1) || here>band(i-cols) || here>band(i+cols)) ink=here%4 ? ((col+row)&1 || near[i]<0.35 ? 0 : 0.34) : 0.46;
    }
    const weight=255*ink*(under+(1-under)*near[i]);
    if (weight>=12) {kept[i]=1; shade[i]=weight;}
  }
  const cells:number[]=[], tone:number[]=[], when:number[]=[], red:number[]=[], far=Math.hypot(width,height)*0.62;
  // the flower is the last thing to arrive when the ink spreads in
  const print=(i:number,weight?:number,rose=false)=>{
    const col=i%cols, row=(i-col)/cols, x=(col-pad)*pitch, y=(row-pad)*pitch;
    cells.push(col-pad,row-pad); tone.push(weight ?? shade[i]); red.push(rose ? 1 : 0);
    when.push(rose ? 2+hash(col,row+31) : Math.min(Math.hypot(width-x,height-y),Math.hypot(x,y)*1.3)/far+hash(col,row+31)*0.14);
  };
  // stray specks read as dirt on a white page: only lines of a dozen dots or more stay.
  // dotted lines are joined across their gaps for the count
  for (let start=0; start<kept.length; start++) {
    if (kept[start]!==1) continue;
    const run=[start]; kept[start]=2;
    for (let n=0; n<run.length; n++) {
      for (const step of [-cols-1,-cols,-cols+1,-1,1,cols-1,cols,cols+1,-2,2,-2*cols,2*cols]) {
        const next=run[n]+step;
        if (kept[next]===1) {kept[next]=2; run.push(next);}
      }
    }
    if (run.length>=12) run.forEach(i=>print(i)); else for (const i of run) kept[i]=0;
  }
  // summits get a small cross and their height, like a surveyed map
  const span=44;
  for (let row=pad+span; row<rows-pad-span; row+=4) for (let col=pad+span; col<cols-pad-span; col+=4) {
    const i=row*cols+col, peak=land[i];
    if (peak<0.66 || near[i]<1 || loose[i]>0) continue;
    let top=true;
    for (let dy=-span; dy<=span && top; dy+=4) for (let dx=-span; dx<=span; dx+=4) if (land[i+dy*cols+dx]>peak || (land[i+dy*cols+dx]===peak && (dy<0 || (dy===0 && dx<0)))) {top=false; break;}
    if (!top) continue;
    for (let dy=-6; dy<=8; dy++) for (let dx=-6; dx<=20; dx++) if (kept[i+dy*cols+dx]!==2) kept[i+dy*cols+dx]=3;
    for (let arm=-3; arm<=3; arm++) {print(i+arm,150); if (arm) print(i+arm*cols,150);}
    String(Math.round(peak*1000)).split('').forEach((digit,place)=>{
      for (let bit=0; bit<15; bit++) if (digits[+digit]>>14-bit&1) print(i+(bit/3|0)*cols+bit%3+6+place*4,130);
    });
  }
  // then the tone: bodies of the thorns shaded on the side away from the light, their shadows on the
  // map, and the map's own tints. a shadow is looked for at three spots back toward the light, so a
  // long one stays joined to the thing that throws it
  const long=Math.hypot(sunX,sunY), dark=Math.round(sunY*7/long)*cols+Math.round(sunX*7/long);
  const back=[0.4,0.7,1].map(part=>Math.round(sunY*part)*cols+Math.round(sunX*part));
  for (let row=pad; row<rows-pad; row++) for (let col=pad; col<cols-pad; col++) {
    const i=row*cols+col;
    if (kept[i]) continue;
    const x=col-pad, y=row-pad;
    if ((x|y)&1 || near[i]<0.15) continue;
    const fade=ramp(0.15,1,near[i]);
    if (tight[i]>=0.5) {if (tight[i-1]+tight[i+1]+tight[i-cols]+tight[i+cols]>3.99 && toned(x,y,(0.06+0.7*(1-loose[i+dark])**1.6)*fade)) print(i,120); continue;}
    const cast=Math.max(loose[i-back[0]]*0.8,loose[i-back[1]]*0.9,loose[i-back[2]])*strength;
    if (toned(x,y,Math.max(cast,tint(land[i]))*fade)) print(i,cast>0.08 ? 138 : 88);
  }
  // last the flower: every petal outlined where it lies over the one before or the open page, the
  // stamens whole, and a tone inside that deepens toward the heart
  // it is inked evenly, as faint or as full as the page allows at its middle, so it never fades on one side
  const middle=(Math.round(tipY/pitch)+pad)*cols+Math.round(tipX/pitch)+pad, weight=under+(1-under)*(near[middle] || 0);
  for (let row=pad; row<rows-pad; row++) for (let col=pad; col<cols-pad; col++) {
    const i=row*cols+col, piece=flower[i];
    if (!piece) continue;
    if (piece===7 || flower[i-1]<piece || flower[i+1]<piece || flower[i-cols]<piece || flower[i+cols]<piece) {print(i,255*weight,true); continue;}
    const out=Math.hypot((col-pad)*pitch-tipX,(row-pad)*pitch-tipY)/spread;
    if (piece<6 && toned(col-pad,row-pad,0.04+0.6*Math.max(0,1-out)**1.7)) print(i,190*weight,true);
  }
  return {cells:Int16Array.from(cells),tone:Uint8Array.from(tone),when:Float32Array.from(when),red:Uint8Array.from(red)};
}

function mount():void {
  const canvas=document.createElement('canvas');
  canvas.className='thorns'; canvas.setAttribute('aria-hidden','true');
  // a second sheet on top holds the dots the pointer has woken
  const glow=canvas.cloneNode() as HTMLCanvasElement; glow.classList.add('wake');
  document.body.prepend(canvas,glow);
  const context=canvas.getContext('2d'), light=glow.getContext('2d');
  const main=document.querySelector('main');
  if (!context || !light || !main) return;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide=matchMedia('(min-width: 901px)'), mouse=matchMedia('(hover: hover) and (pointer: fine)');
  const block=24, reach=110;
  const blocks=new Map<number,number[]>(), lit=new Map<number,number>();
  let cells:Int16Array=new Int16Array(0), tone:Uint8Array=new Uint8Array(0), red:Uint8Array=new Uint8Array(0), size='', timer=0, scale=1, dot=1, frame=0, last=0, printing=0;
  // a first visit spreads the ink in. coming from another page on the domain a moment ago it is
  // simply there, as if it never left, and the old page writes down when it went for that
  let seen=0;
  try {seen=Number(sessionStorage.getItem(key)); sessionStorage.setItem(key,'1');} catch {}
  // on this site the page has already decided whether its intro plays, and the ink goes with it
  const root=document.documentElement;
  let first=(root.classList.contains('js') ? root.classList.contains('enter') : !seen) && !still;
  const spreading=first;

  // each sheet has two inks, grey and the flower's red, and only changes pots when it has to
  const inks=new Map<CanvasRenderingContext2D,string[]>(), loaded=new Map<CanvasRenderingContext2D,number>();
  const stamp=(sheet:CanvasRenderingContext2D,i:number,level=1)=>{
    const ink=red[i/2];
    if (loaded.get(sheet)!==ink) {sheet.fillStyle=inks.get(sheet)![ink]; loaded.set(sheet,ink);}
    sheet.globalAlpha=level*tone[i/2]/255; sheet.fillRect(cells[i]*pitch*scale,cells[i+1]*pitch*scale,dot,dot);
  };

  function print() {
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if (!wide.matches || !width || !height) {canvas.width=glow.width=0; cells=new Int16Array(0); tone=new Uint8Array(0); blocks.clear(); lit.clear(); size=''; return;}
    const sun=daylight(), fit=[width,height,devicePixelRatio,sun].join();
    if (size===fit) return;
    size=fit;
    const column=main!.getBoundingClientRect(), navs=[...document.querySelectorAll('nav')].map(nav=>nav.getBoundingClientRect()).filter(nav=>nav.width);
    const calm=(x:number,y:number)=>{
      // the ink thins out toward the column of words, along a ragged edge instead of a wall,
      // and around anything in the margins that is there to be read
      const out=Math.max(column.left-x,x-column.right)+(cloud(x*0.006,y*0.006)-0.5)*70;
      let keep=ramp(6,90,out);
      for (const nav of navs) if (keep) keep*=ramp(16,64,Math.hypot(Math.max(nav.left-x,0,x-nav.right),Math.max(nav.top-y,0,y-nav.bottom)));
      return keep;
    };
    const traced=trace(width,height,column.left,calm,sun);
    cells=traced.cells; tone=traced.tone; red=traced.red;
    scale=Math.max(1,Math.min(3,Math.round(devicePixelRatio || 1))); dot=scale===1 ? 1 : scale===2 ? 3 : 4;
    canvas.width=glow.width=width*scale; canvas.height=glow.height=height*scale;
    for (const [sheet,element] of [[context!,canvas],[light!,glow]] as const) {
      const style=getComputedStyle(element);
      inks.set(sheet,[style.color,style.getPropertyValue('--rose').trim() || style.color]); loaded.delete(sheet);
    }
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
    if (event.pointerType!=='mouse' || !mouse.matches || still || !blocks.size) return;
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
  if (seen && !spreading && !still && Date.now()-seen>4000) canvas.animate([{opacity:0},{opacity:1}],{duration:600,easing:'ease'});
  addEventListener('resize',()=>{clearTimeout(timer); timer=window.setTimeout(print,160);});
  // the shadows are checked against the clock once a minute, and printed again only when they have moved a cell
  setInterval(()=>{if (!document.hidden) print();},60000);
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) print();});
  addEventListener('pointermove',wake,{passive:true});
  addEventListener('pagehide',()=>{try {sessionStorage.setItem(key,String(Date.now()));} catch {}});
}

// wait for the page's own scripts, which may still be adding things to the margins
let mounted=false;
const start=()=>{if (!mounted) {mounted=true; mount();}};
if (document.readyState==='complete') start();
else {document.addEventListener('DOMContentLoaded',start,{once:true}); addEventListener('load',start,{once:true});}

export {};
