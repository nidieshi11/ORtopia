(() => {
'use strict';
const labs=window.ORTOPIA_LABS=Object.create(null);
function el(name,cls,txt){const node=document.createElement(name);if(cls)node.className=cls;if(txt!=null)node.textContent=txt;return node;}
function link(url,txt){const node=el('a','',txt);node.href=url;return node;}
const collectionTitle=batch=>batch==='remaining'?'新增连续仿真':batch==='world20'?'连续世界仿真':'首批重制仿真';
function list(host,cases,batch,simulationList){
 const main=el('article','wrap replay-page sim-directory batch-index');
 const nav=el('div','replay-breadcrumb');nav.append(link('index.html','实例仿真'));main.append(nav);
 const entriesForBatch=Object.entries(labs).filter(([,lab])=>(lab.batch||'lab20')===batch);
 const title=collectionTitle(batch);
 const head=el('header','replay-heading');head.append(el('h1','',title),el('p','',entriesForBatch.length+' 个中等规模实例 · 按场景选择'));main.append(head);
 const byScene=new Map();
 for(const [id,lab] of entriesForBatch){
  const p=cases.get(id);if(!p)continue;
  if(!byScene.has(p.sceneName))byScene.set(p.sceneName,[]);
  byScene.get(p.sceneName).push({...p,title:lab.title});
 }
 for(const [name,entries] of byScene){
  const section=el('section');
  section.append(el('h2','',name));
  entries.sort((a,b)=>a.id.localeCompare(b.id));
  section.insertAdjacentHTML('beforeend',simulationList(entries));
  main.append(section);
 }
 host.replaceChildren(main);document.title=title+' · ORtopia';scrollTo(0,0);
}
function mount(host,p,pack,step){
 const lab=labs[p.id],data=pack.lab,ctl=new AbortController();
 const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:ctl.signal});
 host.innerHTML=`<article class="wrap atlas medium-world batch-world"><div class="replay-breadcrumb"></div>
 <header class="atlas-title"><div><small class="lab-meta"></small><h1></h1></div></header>
 <section class="atlas-stage"><div class="atlas-stage-head"><h2></h2><output class="lab-clock"></output><button class="lab-expand">放大现场</button></div>
 <div class="atlas-window"><canvas class="lab-canvas"></canvas></div>
 <p class="lab-caption" hidden></p>
 <div class="lab-decisions"><p></p><div class="lab-choices" aria-label="选择决策"></div></div>
 <div class="atlas-control"><button class="lab-play"></button><input class="lab-scrub" type="range" min="0" max="1000" aria-label="仿真进度"><select class="lab-speed" aria-label="播放速度"><option>0.5×</option><option selected>1×</option><option>2×</option><option>4×</option></select><button class="lab-reset">恢复归档方案</button></div></section>
 <dl class="lab-metrics"></dl><details class="atlas-proof"><summary>实例与试算范围</summary><p></p><code></code></details></article>`;
 const q=sel=>host.querySelector(sel),stage=q('.atlas-stage'),map=q('.lab-canvas'),btn=q('.lab-play'),scrub=q('.lab-scrub'),group=q('.lab-choices'),dl=q('.lab-metrics');
 const heading=q('.atlas-stage-head'),clock=q('.lab-clock'),article=q('article');
 const caption=q('.lab-caption');
 const breadcrumb=q('.replay-breadcrumb');
 breadcrumb.append(link('index.html#scene/'+p.sceneId,p.sceneName));
 if(pack.sample==='paper-demo'||p.id==='P0524'||pack.lab?.tracks)breadcrumb.append(' / ',link('../dataset/index.html#/case/'+p.id,'论文与数学模型'));
 if(lab.batch!==null)breadcrumb.append(' / ',link('replay.html#'+(lab.batch||'lab20'),collectionTitle(lab.batch)));
 q('article').dataset.problem=p.id;q('.lab-meta').textContent=p.id+' · '+pack.sample;q('h1').textContent=p.title;q('h2').textContent=lab.title;
 q('.lab-decisions p').textContent=lab.action;map.setAttribute('aria-label',lab.title);
 q('.atlas-proof p').textContent=lab.scope;
 if(pack.sample==='paper-demo'){
  q('.lab-meta').textContent=p.id+' · 论文模型演示';
  q('.lab-reset').textContent='重置方案比较';
  q('.atlas-proof code').remove();
 }else{
 q('.atlas-proof code').textContent='实例 '+pack.instance+' · 解 '+pack.solution+' · '+pack.variables.toLocaleString()+' 个决策变量 · '+(pack.lower?'至少 ':'')+pack.constraints.toLocaleString()+' 条约束';
 }
 if(pack.lab?.tracks)map.dataset.trace=pack.lab.key;
 const baseline=[{at:0,choice:0}];
 let history=baseline.slice(),mode=0,f=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,rate=1,last=0,raf=0;
 // Multi-camera scenes register their follow view first and their panorama second.
 let viewIndex=lab.world?0:lab.views?.length>1?1:0,chapterSelect,chapterMode;
 if(lab.views){
  article.classList.add('district-world');
  q('h1').textContent=lab.title;
  q('.atlas-proof p').textContent=p.title+'。'+lab.scope;
  heading.querySelector('h2').remove();
  const cameras=el('div','lab-views');cameras.setAttribute('role','group');cameras.setAttribute('aria-label','观察视角');
  for(const [i,label] of lab.views.entries()){
   const button=el('button','',label);button.type='button';button.setAttribute('aria-pressed',String(i===viewIndex));
   on(button,'click',()=>{
    viewIndex=i;
    if(lab.world)map.toggleAttribute("data-wide",viewIndex===1);
    Array.from(cameras.children).forEach((other,j)=>other.setAttribute('aria-pressed',String(j===i)));
    paint();
   });
   cameras.append(button);
  }
  heading.insertBefore(cameras,q('.lab-expand'));
 }
 if(lab.evidence)q('.atlas-proof p').append(' ',lab.evidence(data));
 if(lab.chapters){
  chapterSelect=el('select','lab-chapters');chapterSelect.setAttribute('aria-label','定位到现场事件');
  q('.lab-speed').after(chapterSelect);
  on(chapterSelect,'change',()=>{
   if(chapterSelect.value==='')return;
   f=Number(chapterSelect.value);chapterSelect.selectedIndex=0;start();
  });
 }
 function selected(){return lab.live?(history.findLast(v=>v.at<=f+1e-12)?.choice??0):mode;}
 function endTime(){return lab.endAt?lab.endAt(data,selected()):1;}
 const choices=lab.choices.map((name,i)=>{
  const b=el('button','',name);group.append(b);on(b,'click',()=>{
   if(lab.live){
    if(f===1){f=0;history=[];playing=true;}
    history=history.filter(h=>h.at<f);history.push({at:f,choice:i});
    }else{
    if(lab.world&&playing&&mode!==i&&lab.branchStep!=null){
     const size=Math.max(...data.tracks.map(track=>track.length));
     f=lab.branchStep/size;
    }
    mode=i;
   }
   start();
  });return b;
 });
 function paint(){
  const choice=selected(),s=lab.frame(data,choice,f,history),ref=(!choice&&(!lab.live||history.every(h=>!h.choice)))?s:lab.frame(data,0,f,baseline);
  lab.draw(map,s,data,choice,f,viewIndex);
  if (caption.textContent !== (s.caption || '')) {
   caption.textContent = s.caption || '';
   caption.hidden = !s.caption;
  }
  if(chapterSelect && chapterMode!==choice){
   chapterMode=choice;
   chapterSelect.replaceChildren(new Option('定位到事件',''));
   for(const {label,at} of lab.chapters(data,choice))chapterSelect.add(new Option(label,String(at)));
  }
  const end=endTime(),finished=f>=end;
  clock.textContent=s.clock??('进度 '+Math.round(100*f)+'%');
  scrub.max=Math.ceil(end*1000);scrub.value=finished?scrub.max:Math.round(f*1000);btn.textContent=playing?'暂停':finished?'重播':'播放';
  choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(choice===i)));
  while(dl.children.length<s.metrics.length){const card=el('div');card.append(el('dt'),el('dd'),el('small'));dl.append(card);}
  for(let j=0;j<dl.children.length;j++){
   const card=dl.children[j],m=s.metrics[j];card.hidden=!m;if(!m)continue;
   const [label,value]=m;const [dt,dd,compare]=card.children;
   if(dt.textContent!==String(label))dt.textContent=label;
   if(dd.textContent!==String(value))dd.textContent=value;
   const reference=lab.compareAtProgress===false?null:ref.metrics.find(v=>v[0]===label)?.[1],text=reference!=null&&String(value)!==String(reference)?(pack.sample==='paper-demo'?'方案一同刻 ':'归档同刻 ')+reference:'';
   if(compare.textContent!==text)compare.textContent=text;
  }
 }
 function tick(now){
  if(!playing||document.hidden)return;
  const end=endTime();
  f=Math.min(end,f+Math.min(120,now-(last||now))*rate/(1000*(lab.duration||23)));
  last=now;if(f>=end)playing=false;paint();if(playing)raf=requestAnimationFrame(tick);
 }
 function start(){cancelAnimationFrame(raf);last=0;const end=endTime();if(f>=end){f=end;playing=false;}paint();if(playing&&!document.hidden)raf=requestAnimationFrame(tick);}
 on(btn,'click',()=>{if(f>=endTime())f=0;playing=!playing;start();});
 on(scrub,'input',()=>{f=Number(scrub.value)/1000;playing=false;start();});
 on(q('.lab-reset'),'click',()=>{history=baseline.slice();mode=0;f=0;playing=false;start();});
 on(q('.lab-speed'),'change',e=>rate=parseFloat(e.target.value));
 const dialog=el('dialog','atlas medium-world batch-world lab-dialog'),anchor=document.createComment('simulation stage');stage.before(anchor);host.append(dialog);
 if(lab.views)dialog.classList.add('district-world');
 dialog.setAttribute('aria-label',lab.title);const expand=q('.lab-expand');
 on(expand,'click',()=>{if(dialog.open){dialog.close();return;}dialog.append(stage);dialog.showModal();expand.textContent='收起现场';});
 on(dialog,'close',()=>{anchor.after(stage);expand.textContent='放大现场';expand.focus();});
 function resize(){const r=map.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);map.width=Math.max(1,Math.round(r.width*d));map.height=Math.max(1,Math.round(r.height*d));paint();}
 const ro=new ResizeObserver(resize);ro.observe(map);on(document,'visibilitychange',start);
 if(step>1 && pack.events.length>1)f=Math.min(1,(step-1)/(pack.lab?.tracks?Math.max(...pack.lab.tracks.map(track=>track.length)):pack.events.length-1));
 resize();start();document.title=p.title+' · ORtopia';scrollTo(0,0);
 return ()=>{ctl.abort();ro.disconnect();cancelAnimationFrame(raf);};
}
window.ORTOPIA_LAB_PLAYER={list,mount};
})();
