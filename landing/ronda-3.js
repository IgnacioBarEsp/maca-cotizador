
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
    timeline?.progress(progress);
    intro.dataset.trazo=progress.toFixed(3);
    if(!reduced.matches && entered<1) queue();
  }
  function queue(){
    if(!frame && running) frame=requestAnimationFrame(paint);
  }
  function update(){
    if(body.dataset.activeView!=="nosotras") {running=false; return;}
    const next=document.querySelector(".r3-nosotras-entrada");
    if(!next || !window.gsap || (next===intro && running)) return;
    timeline?.kill();
    intro=next;
    running=true;
    started=performance.now();
    const strokes=intro.querySelectorAll("svg path");
    const words=intro.querySelectorAll("h1 b");
    timeline=gsap.timeline({paused:true});
    timeline.fromTo(strokes,{strokeDasharray:"100 100",strokeDashoffset:100},
      {strokeDashoffset:0,duration:.48,stagger:.031,ease:"power1.inOut"},0);
    timeline.fromTo(words,{yPercent:108,opacity:0},{yPercent:0,opacity:1,duration:.25,stagger:.10,ease:"power2.out"},.09);
    timeline.fromTo(intro.querySelector(".r3-nosotras-texto p"),{opacity:0,y:8},{opacity:1,y:0,duration:.24,ease:"power1.out"},.26);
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
