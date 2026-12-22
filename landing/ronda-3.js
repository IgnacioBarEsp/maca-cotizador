
(() => {
  "use strict";
  const body=document.body;
  const reduced=matchMedia("(prefers-reduced-motion:reduce)");
  let intro;
  let timeline;
  let started=0;
  let frame=0;
  let running=false;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function paint(now){
    frame=0;
    if (!running || !intro || body.dataset.activeView!=="nosotras") return;
    const box=intro.getBoundingClientRect();
    const past=clamp((Math.max(0,box.height*.18)-box.top)/Math.max(1,box.height*.55),0,1);
    const entered=clamp((now-started)/1380,0,1);
    const progress=reduced.matches ? 1 : Math.max(entered*.79,past);
    timeline?.(progress);
    intro.dataset.trazo=progress.toFixed(3);
    if(!reduced.matches && entered<1) queue();
  }
  function queue(){
    if(!frame && running) frame=requestAnimationFrame(paint);
  }
  function update(){
    if(body.dataset.activeView!=="nosotras") {running=false; return;}
    const next=document.querySelector(".r3-nosotras-entrada");
    if(!next || (next===intro && running)) return;
    intro=next;
    running=true;
    started=performance.now();
    // Cada pieza guarda cuándo empieza y cuánto dura; «timeline» las pone en su punto según el avance (0 a 1). Rendimiento
    // (21 dic): antes lo hacía GSAP, con los mismos tiempos y curvas.
    const strokes=[...intro.querySelectorAll("svg path")];
    const words=[...intro.querySelectorAll("h1 b")];
    const lead=intro.querySelector(".r3-nosotras-texto p");
    const parts=[
      ...strokes.map((el,i)=>({at:i*.031,dur:.48,ease:p=>p<.5?2*p*p:1-2*(1-p)*(1-p),put:e=>{el.style.strokeDashoffset=(100-100*e).toFixed(2);}})),
      ...words.map((el,i)=>({at:.09+i*.10,dur:.25,ease:p=>1-(1-p)**3,put:e=>{el.style.transform=e<1?`translateY(${(108-108*e).toFixed(2)}%)`:"none";el.style.opacity=e.toFixed(3);}})),
      ...(lead?[{at:.26,dur:.24,ease:p=>1-(1-p)*(1-p),put:e=>{lead.style.transform=e<1?`translateY(${(8-8*e).toFixed(2)}px)`:"none";lead.style.opacity=e.toFixed(3);}}]:[])
    ];
    const total=Math.max(...parts.map(({at,dur})=>at+dur));
    strokes.forEach(el=>{el.style.strokeDasharray="100 100";});
    timeline=progress=>parts.forEach(part=>{
      const raw=clamp((progress*total-part.at)/part.dur,0,1);
      if(raw===part.raw) return;
      part.raw=raw;
      part.put(part.ease(raw));
    });
    timeline(0);
    queue();
  }
  const observe=new MutationObserver(update);
  observe.observe(body,{attributes:true,attributeFilter:["data-active-view"]});
  addEventListener("scroll",queue,{passive:true});
  addEventListener("resize",queue,{passive:true});
  reduced.addEventListener("change",queue);
  update();
  let hushTimer;
  const hush = () => {
    clearTimeout(hushTimer);
    const root=document.documentElement;
    if(root.dataset.fase!=="madrugada" || root.hasAttribute("data-intro") || window.MacaSusurro?.visto()) return;
    hushTimer=setTimeout(()=>{
      if(root.dataset.fase==="madrugada") window.MacaSusurro?.susurrar();
    },420);
  };
  new MutationObserver(hush).observe(document.documentElement,{
    attributes:true,attributeFilter:["data-fase","data-intro"]
  });
  hush();
})();
