var e=e=>{let t=1.5,n=Math.min(20,Math.max(0,parseFloat(e)||0)),r=Math.max(0,n-t),i=38.5,a=66.5,o=`A${r} ${r} 0 0 1`,s=`M20 ${t}H${i-r}${o} ${i} ${t+r}V${a-r}${o} ${i-r} ${a}H${t+r}${o} ${t} ${a-r}V${t+r}${o} ${t+r} ${t}Z`;return`<svg class="se-top-art" viewBox="0 0 40 68" aria-hidden="true">
    <linearGradient id="se-top-glow" x2="0" y2="1"><stop/><stop offset=".85" stop-opacity="0"/></linearGradient>
    <path class="se-top-glow" d="${s}" fill="url(#se-top-glow)"/>
    <path class="se-top-track" d="${s}"/><path class="se-top-trace" d="${s}" pathLength="100"/>
    <path class="se-top-up" d="M15 23.5l5-5 5 5"/><path class="se-top-down" d="M15 45.5l5 5 5-5"/>
    <g class="se-top-knob"><rect x="6" y="34" width="28" height="28" rx="${Math.min(14,Math.max(0,n-5))}"/><path class="se-top-spark" d="M50 0C53 32 68 47 100 50C68 53 53 68 50 100C47 68 32 53 0 50C32 47 47 32 50 0Z" transform="translate(12 40) scale(.16)"/></g>
  </svg>`};export{e as t};