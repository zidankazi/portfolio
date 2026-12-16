// the dot is already where it belongs; play the distance back as a slide that stretches
// along the way, like a drop of ink being dragged
export function slide(dot:HTMLElement,dx:number,dy:number):void {
  if (Math.hypot(dx,dy)<1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const across=Math.abs(dx)>Math.abs(dy);
  const stretch=1+Math.min(1.6,Math.hypot(dx,dy)/40);
  dot.animate([
    {transform:`translate(${dx}px, ${dy}px)`},
    {transform:`translate(${dx*0.45}px, ${dy*0.45}px) scale(${across ? stretch : 1}, ${across ? 1 : stretch})`,offset:0.45},
    {transform:'none'},
  ],{duration:560,easing:'cubic-bezier(0.22, 1, 0.36, 1)'});
}
