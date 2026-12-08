(() => {
'use strict';
const E=id=>document.getElementById(id), main=E('content');
const catalog=window.BENCHMARK_CATALOG||{};
const sourceDomains=catalog.domains||[];
const subdomains=window.ORTOPIA_SUBDOMAINS||{};
const sceneTopics=window.ORTOPIA_SCENE_TOPICS||{};
const sceneByProblem=new Map();
for(const groups of Object.values(subdomains)){
 for(const group of groups){
  for(const id of group.ids)sceneByProblem.set(id,group);
 }
}
const topicByProblem=new Map();
for(const topics of Object.values(sceneTopics)){
 for(const topic of topics){
  for(const id of topic.ids)topicByProblem.set(id,topic.label);
 }
}
const probs=(catalog.problems||[]).map(p=>{
 const scene=sceneByProblem.get(p.id);
 return {...p,domainId:scene?.key??p.domainId,domain:scene?.label??p.domain,topic:topicByProblem.get(p.id)??'Uncategorized'};
});
const byId=new Map(probs.map(p=>[p.id,p]));
const byDomain=id=>probs.filter(p=>p.domainId===id);
const domains=sourceDomains.flatMap(source=>{
 const children=(subdomains[source.id]||[]).map(group=>({id:group.key,name:group.label}));
 if(!children.length||byDomain(source.id).length)children.push({id:source.id,name:source.name});
 return children;
}).filter(d=>byDomain(d.id).length);
const s=x=>String(x??''), esc=x=>s(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const countLabel=(n,label)=>n+' '+label+(n===1?'':'s');
const route=(kind,id)=>'#/'+kind+(id!=null?'/'+encodeURIComponent(id):'');
const detail=p=>route('case',p.id), param=u=>esc(u), sortNames=(a,b)=>s(a).localeCompare(s(b),'en',{numeric:true});
const paths={
 book:'M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1z M12 6v14',
 stack:'m3 7 9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4',
 image:'M3 5h18v14H3z M4 17l5-5 4 3 3-4 4 6 M7.8 9h.4',
 math:'M3 12h3l3 6 4-14h8 M15 14l5 5 M20 14l-5 5', nodes:'M5 6h5v4H5z M15 15h5v4h-5z M3 15h5v4H3z M7 10v2h10v3 M5 15v-3', text:'M5 4h14v16H5z M8 9h8 M8 12h8 M8 15h5', full:'M4 10V4h6 M14 4h6v6 M20 14v6h-6 M10 20H4v-6', pdf:'M6 3h8l4 4v14H6z M14 3v5h4 M9 13h6 M9 16h4'
};
const ico=k=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[k]||paths.book)+'"/></svg>';
const seriesList=[['utd','UTD-24'],['trans','Transportation Research Parts'],['informs','INFORMS']];
const seriesNames={utd:'UTD-24',trans:'Transportation Research',informs:'INFORMS'};
const groupOf=p=>Array.isArray(p.series)?p.series.map(v=>s(v).toLowerCase()):[];
const topicLink=(domainId,label)=>route('domain',domainId)+'/'+encodeURIComponent(label);
const replayIds = new Set(window.ORTOPIA_REPLAY_IDS || []);
// Use the same release key for the scene preview and its full-size viewer.
const assetVersion = new URL(document.currentScript.src).search;
const sceneUrl = p => {
 if(!p.scene)return '';
 const revision = p.sceneVersion ? '?v='+encodeURIComponent(p.sceneVersion) : assetVersion;
 return p.scene + revision;
};
let domainSearch={id:null,query:''};
let series=seriesList[0][0], currentProblem=null, zoom=1;
const featuredSceneIds=[
 'P0012','P0122','P0174','P0020','P0110','P0190','P0154',
 'P0204','P0039','P0013','P0095','P0310','P0049','P0198'
];
const featuredByDomain=new Map();
for(const p of [...featuredSceneIds.map(id=>byId.get(id)),...probs]){
 if(p?.scene&&!featuredByDomain.has(p.domainId))featuredByDomain.set(p.domainId,p);
}
const featuredScenes=[...featuredByDomain.values()];
const sceneRotationMs=15000;
let featuredIndex=0, rotationChoice=null, closeCarousel=null;
function setNav(n){for(const k of ['domains','library'])E('nav-'+k).classList.toggle('active',k===n)}
function crumb(items){return '<div class="crumb" aria-label="Breadcrumb"><a href="../../">Home</a>'+items.map(([t,u])=>'<i>/</i>'+(u?'<a href="'+param(u)+'">'+esc(t)+'</a>':'<strong>'+esc(t)+'</strong>')).join('')+'</div>'}
function has(q,p){const hay=[p.id,p.title,p.paperTitle,p.domain,p.topic,p.journal,p.year,p.journalShort,...groupOf(p)].map(s).join(' ').toLowerCase(); return q.toLowerCase().trim().split(/\s+/).every(v=>hay.includes(v))}
function listItem(p){return '<a class="result" href="'+param(detail(p))+'"><span class="serial">'+esc(p.id)+'</span><span class="result-body"><strong>'+esc(p.title)+'</strong><span class="catalog-topic">'+esc(p.topic)+'</span><small>'+esc(p.paperTitle)+'</small><small>'+esc([p.domain,p.journalShort||p.journal,p.year].filter(Boolean).join(' · '))+'</small></span><span class="chev"></span></a>'}
function paperReference(p){
 if(!p.citation)return '';
 const doi=p.doiUrl?'<a href="'+param(p.doiUrl)+'">'+esc(p.doiUrl)+'</a>':'';
 return '<section class="paper-reference" data-problem="'+esc(p.id)+'" aria-labelledby="reference-heading">'+
  '<h2 id="reference-heading">Reference <span>'+esc(p.id)+'</span></h2>'+
  '<p><span lang="en">'+esc(p.citation)+'</span>'+(doi?' '+doi:'')+'</p></section>';
}
function mountSceneCarousel(container){
 const count=featuredScenes.length;
 if(!count)return;
 container.innerHTML=`<section class="scene-carousel" aria-label="Featured scenario" aria-roledescription="carousel">
  <a class="scene-feature">
   <span class="scene-visual"></span>
   <div class="scene-copy"><span class="scene-kicker">Featured scenario</span><h2 class="scene-title"></h2><p class="scene-meta"></p></div>
  </a>
  <div class="scene-controls">
   <button type="button" data-carousel="prev" aria-label="Previous scenario">‹</button>
   <span class="scene-position"></span>
   <button type="button" data-carousel="next" aria-label="Next scenario">›</button>
   <button type="button" data-carousel="play"></button>
  </div>
 </section>`;
 const section=container.firstElementChild;
 const link=section.querySelector('.scene-feature'), visual=link.querySelector('.scene-visual');
 const title=link.querySelector('.scene-title'), meta=link.querySelector('.scene-meta');
 const position=section.querySelector('.scene-position'), play=section.querySelector('[data-carousel="play"]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const events=new AbortController(), options={signal:events.signal};
 let timer;
 const wantsRotation=()=>rotationChoice??!reduced.matches;

 function show(index){
  featuredIndex=(index+count)%count;
  const problem=featuredScenes[featuredIndex];
  const img=new Image();
  img.alt=problem.title+' scenario diagram';
  img.onload=()=>{
   if(section.isConnected&&img===visual.firstChild&&count>1){
    const next=new Image();
    next.src=sceneUrl(featuredScenes[(featuredIndex+1)%count]);
   }
  };
  img.src=sceneUrl(problem);
  visual.replaceChildren(img);
  link.href=detail(problem);
  link.setAttribute('aria-label',problem.domain+' · '+problem.id+' · '+problem.title);
  title.textContent=problem.title;
  meta.textContent=problem.domain+' · '+problem.id;
  position.textContent=(featuredIndex+1)+' / '+count;
 }
 function schedule(){
  clearTimeout(timer);
  const rotate=wantsRotation();
  play.textContent=rotate?'Pause':'Play';
  play.setAttribute('aria-label',rotate?'Pause slideshow':'Start slideshow');
  position.setAttribute('aria-live',rotate?'off':'polite');
  if(count>1&&rotate&&section.isConnected&&!document.hidden){
   timer=setTimeout(()=>{show(featuredIndex+1);schedule();},sceneRotationMs);
  }
 }
 function step(delta){
  show(featuredIndex+delta);
  schedule();
 }
 section.querySelector('[data-carousel="prev"]').onclick=()=>step(-1);
 section.querySelector('[data-carousel="next"]').onclick=()=>step(1);
 play.onclick=()=>{rotationChoice=!wantsRotation();schedule();};
 section.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}
 };
 section.querySelector('.scene-controls').hidden=count<2;
 document.addEventListener('visibilitychange',schedule,options);
 reduced.addEventListener('change',schedule,options);
 closeCarousel=()=>{clearTimeout(timer);events.abort();};
 show(featuredIndex);
 schedule();
}
function domainIcon(id,label){
 const accessible=label?'role="img" aria-label="'+esc(label)+'"':'aria-hidden="true"';
 const title=label?'<title>'+esc(label)+'</title>':'';
 return '<svg class="ico" viewBox="0 0 24 24" focusable="false" '+accessible+'>'+title+'<use href="domain-icons.svg#domain-'+param(id)+'"></use></svg>';
}
function domainsPage(){
 document.title='Domains · ORtopia';
 const cards=domains.map(d=>{
  const rows=byDomain(d.id);
  const topicCount=new Set(rows.map(p=>p.topic)).size;
  return '<a class="domain-card" href="'+param(route('domain',d.id))+'"><span class="dicon">'+domainIcon(d.id)+
   '</span><span class="domain-body"><span class="domain-name">'+esc(d.name)+'</span><span class="domain-meta">'+
   countLabel(rows.length,'problem')+' · '+countLabel(topicCount,'topic')+'</span></span><span class="chev" aria-hidden="true"></span></a>';
 }).join('');
 main.innerHTML='<div class="wrap page" id="domain-index"><div class="domain-head"><h1>Domains</h1>'+
  '<p class="muted">'+domains.length+' domains · '+probs.length+' problems</p></div><div id="featured-scenes"></div><div class="domains-grid">'+cards+'</div></div>';
 mountSceneCarousel(E('featured-scenes'));
}
function libraryPage(){
 document.title='Papers · ORtopia';
 const journalCount=new Set(probs.map(p=>p.journal).filter(Boolean)).size;
 main.innerHTML='<div class="wrap page" id="library"><div class="domain-head"><h1>Papers</h1>'+
  '<p class="muted">'+journalCount+' journals · '+probs.length+' papers</p></div><div id="shelves"></div></div>';
 shelves();
}
function paperFileLink(p){
 if(p.pdf?.startsWith('https://'))return '<a href="'+param(p.pdf)+'" target="_blank" rel="noopener">View PDF</a>';
 if(p.pdf)return '<a href="'+param('../../dataset/'+p.pdf)+'" download="'+esc(p.pdfName||s(p.paperTitle)+'.pdf')+'">Download PDF</a>';
 if(!p.doiUrl)return '';
 return '<a href="'+param(p.doiUrl)+'" target="_blank" rel="noopener">Publisher</a>';
}
function shelves(){
 const container=E('shelves');if(!container)return;
 let groups=[...seriesList]; if(probs.some(p=>!groupOf(p).some(k=>seriesNames[k])))groups.push(['other','Other journals']);
 const selectBy=k=>probs.filter(p=>k==='other'?!groupOf(p).some(v=>seriesNames[v]):groupOf(p).includes(k));
 const filtered=selectBy(series), journals=new Map;
 for(const p of filtered){const name=p.journal||p.journalShort||'Other journals';if(!journals.has(name))journals.set(name,[]);journals.get(name).push(p)}
 container.innerHTML='<div class="tabs" role="group" aria-label="Journal groups">'+groups.map(([k,n])=>'<button type="button" data-series="'+k+'" aria-pressed="'+(series===k)+'" class="'+(series===k?'active':'')+'">'+esc(n)+' <em>'+selectBy(k).length+'</em></button>').join('')+'</div><div class="journals">'+[...journals.entries()].sort(([a],[b])=>sortNames(a,b)).map(([name,rows])=>'<details class="journal"><summary>'+ico('book')+'<span>'+esc(name)+'</span><span class="pill">'+rows.length+'</span><span class="chev"></span></summary>'+rows.sort((a,b)=>Number(b.year)-Number(a.year)||sortNames(a.paperTitle,b.paperTitle)).map(p=>'<div class="paper-row">'+domainIcon(p.domainId,p.domain)+'<div><a class="paper-title" href="'+param(detail(p))+'">'+esc(p.paperTitle)+'</a><div class="paper-info">'+esc([p.year,p.id,p.title].filter(Boolean).join(' · '))+'</div></div><div class="paper-actions"><a href="'+param(detail(p))+'">Problem details</a>'+paperFileLink(p)+'</div></div>').join('')+'</details>').join('')+(journals.size?'':'<div class="empty">No papers in this group.</div>')+'</div>';
 container.querySelectorAll('[data-series]').forEach(b=>b.onclick=()=>{series=b.dataset.series;shelves();container.querySelector('[data-series="'+series+'"]').focus({preventScroll:true})});
}
function domainPage(id,topicLabel){
 const legacyChildren=subdomains[id];
 if(legacyChildren&&topicLabel){
  const child=legacyChildren.find(g=>g.key===topicLabel);
  if(!child)return miss();
  history.replaceState(null,'',route('domain',child.key));
  return domainPage(child.key);
 }
 const domain=legacyChildren?sourceDomains.find(d=>d.id===id):domains.find(d=>d.id===id);
 if(!domain)return miss();
 const buckets=new Map();
 const addBucket=(label,link)=>buckets.set(label,{label,link,items:[]});
 for(const group of legacyChildren||sceneTopics[id]||[]){
  addBucket(group.label,legacyChildren?route('domain',group.key):topicLink(id,group.label));
 }
 const rows=legacyChildren?probs.filter(p=>p.domainId===id||legacyChildren.some(g=>g.key===p.domainId)):byDomain(id);
 for(const p of rows){
  const label=legacyChildren?p.domain:p.topic;
  if(!buckets.has(label))addBucket(label,legacyChildren?route('domain',p.domainId):topicLink(id,label));
  buckets.get(label).items.push(p);
 }
 const active=buckets.get(topicLabel);
 if(topicLabel&&!active)return miss();
 const groups=[...buckets.values()].filter(g=>g.items.length);
 const all={label:'All',link:route('domain',id),items:groups.flatMap(g=>g.items)};
 const selected=active||all;
 const tabs='<nav class="subdomain-nav catalog-subtopics" aria-label="'+(legacyChildren?'Domains':'Topics')+'">'+
   [all,...groups].map(g=>'<a href="'+param(g.link)+'"'+(g===selected?' aria-current="page"':'')+'>'+
    esc(g.label)+' <span>'+g.items.length+'</span></a>').join('')+'</nav>';
 const trail=[['Domains','#/domains'],[domain.name,active?all.link:undefined]];
 if(active)trail.push([active.label]);
 const inputLabel=active?'Search this topic':'Search this domain';
 main.innerHTML='<div class="wrap page">'+crumb(trail)+'<div class="domain-head">'+
   '<h1>'+esc(domain.name)+'</h1><p class="muted">'+rows.length+' optimization problems.</p></div>'+tabs+
   '<div class="tools"><label class="search-field"><span class="glass" aria-hidden="true"></span>'+
   '<input id="filter-domain" type="search" placeholder="'+inputLabel+'" aria-label="'+inputLabel+'"></label>'+
   '<span class="count-label" id="domain-count" aria-live="polite"></span></div><div id="domain-list"></div></div>';
 const input=E('filter-domain');
 input.value=domainSearch.query;
 function filter(){
  domainSearch.query=input.value;
  const results=selected.items.filter(p=>has(input.value,p));
  E('domain-count').textContent='Showing '+countLabel(results.length,'problem');
  E('domain-list').innerHTML=results.length?'<div class="result-list">'+results.map(listItem).join('')+'</div>':'<div class="no-hits">No matching problems.</div>';
 }
 input.addEventListener('input',filter);
 filter();
 document.title=(active?active.label+' · ':'')+domain.name+' · ORtopia';
}
function para(md){
 let text=s(md).trim().replace(/^#[^\n]*\n+/,'');const math=[];
 text=text.replace(/\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\\)\$(?!\$)[^$]*?(?<!\\)\$/g,token=>{math.push(token);return '\ue000'+(math.length-1)+'\ue001'});
 return text.split(/\r?\n\s*\r?\n/).filter(Boolean).map(v=>{v=v.trim();if(/^#{1,6}\s/.test(v))return '<h3>'+esc(v.replace(/^#{1,6}\s+/,''))+'</h3>';return '<p>'+esc(v).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\r?\n/g,'<br>')+'</p>'}).join('').replace(/\ue000(\d+)\ue001/g,(_,n)=>esc(math[Number(n)]));
}
function descriptionMode(mode){
 const el=E('description-text'),p=currentProblem;if(!el||!p)return;
 const raw=mode==='symbolic'?(p.description||p.plainDescription):(p.plainDescription||p.summary||p.description);
 el.innerHTML=para(raw||'No description available.');el.scrollTop=0;
 document.querySelectorAll('[data-description]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.description===mode)));
 if(mode==='symbolic'&&typeof window.renderMathInElement==='function')window.renderMathInElement(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$',right:'$',display:false}],throwOnError:false,trust:false,strict:'ignore'});
}
function panel(title,k,action,body){return '<section class="panel"><div class="panel-head"><div class="panel-title">'+ico(k)+'<h2>'+title+'</h2></div>'+action+'</div>'+body+'</section>'}
function zoomBtn(kind){return '<button class="panel-ctl" data-view="'+kind+'" aria-label="Enlarge '+({scene:'Scenario diagram',math:'Mathematical model'}[kind])+'">'+ico('full')+'Enlarge</button>'}
function pdfFile(u){return /\.pdf(?:[?#]|$)/i.test(u)}
// Pages share identical glyph outlines on disk. Rebuild standalone SVGs for image rendering.
const sharedGlyphTables = new Map();
let modelSession = null;
async function readModelAsset(url, signal) {
 const response = await fetch(url, {signal});
 if (!response.ok) throw new Error('Model asset unavailable');
 const bytes = new Uint8Array(await response.arrayBuffer());
 if (bytes[0] !== 31 || bytes[1] !== 139) return new TextDecoder().decode(bytes);
 if (typeof DecompressionStream === 'function') {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
 }
 const {gunzipSync, strFromU8} = await import('./vendor/fflate/browser.js');
 return strFromU8(gunzipSync(bytes));
}
function glyphTable(url) {
 if (!sharedGlyphTables.has(url)) {
  const request = readModelAsset(url).then(svg => {
   const paths = new Map();
   for (const match of svg.matchAll(/<path id="(m[0-9a-f]+)" d="([^"]+)"\/>/g)) paths.set(match[1], match[2]);
   if (!paths.size) throw new Error('Empty model glyph table');
   return paths;
  }).catch(error => { sharedGlyphTables.delete(url); throw error; });
  sharedGlyphTables.set(url, request);
 }
 return sharedGlyphTables.get(url);
}
function releaseModelPages() {
 if (!modelSession) return;
 modelSession.controller.abort();
 for (const url of modelSession.urls) URL.revokeObjectURL(url);
 modelSession = null;
}
function modelImageSource(url) {
 return url.endsWith('.svg.gz') ? 'data-model-src="'+param(url)+'"' : 'src="'+param(url)+'"';
}
async function loadModelImage(img) {
 const file = new URL(img.dataset.modelSrc, document.baseURI);
 modelSession ??= {controller:new AbortController(), pages:new Map(), urls:[]};
 const session = modelSession;
 if (!session.pages.has(file.href)) {
  const promise = (async () => {
   let svg = await readModelAsset(file, session.controller.signal);
   const ref = /<use id="([a-zA-Z0-9_.-]+)" xlink:href="(\.\.\/glyphs-[0-9a-f]{12}\.svg\.gz)#(m[0-9a-f]+)"\s*\/>/g;
   const sample = ref.exec(svg);
   if (sample) {
    const table = await glyphTable(new URL(sample[2], file).href);
    svg = svg.replace(ref, (_, id, path, glyph) => {
     if (path !== sample[2] || !table.has(glyph)) throw new Error('Missing model glyph');
     return '<path id="'+id+'" d="'+table.get(glyph)+'"/>';
    });
   }
   if (session.controller.signal.aborted) return null;
   const blob = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
   session.urls.push(blob);
   return blob;
  })();
  session.pages.set(file.href, promise);
 }
 try {
  const url = await session.pages.get(file.href);
  if (url && img.isConnected && session === modelSession) img.src = url;
 } catch {
  session.pages.delete(file.href);
  if (!img.isConnected || session !== modelSession) return;
  img.alt = 'This model page could not be loaded. Reopen it to try again.';
  const panel = img.closest('.panel-math');
  if (panel && currentProblem?.tex && !panel.querySelector('a[download]')) {
   const link = document.createElement('a');
   link.href = currentProblem.tex;
   link.download = '';
   link.className = 'tool';
   link.textContent = 'Download LaTeX model';
   panel.append(link);
  }
 }
}
function mathList(p){return (Array.isArray(p.mathPages)?p.mathPages:[]).map(v=>typeof v==='string'?v:v.url||v.src).filter(Boolean)}
function picBox(kind,url,desc){return url?'<button class="image-frame panel-'+kind+'" data-view="'+kind+'" aria-label="Enlarge '+desc+'"><img src="'+param(url)+'" alt="'+esc(desc)+'" decoding="async"></button>':'<div class="empty">Unavailable: '+desc+'.</div>'}
// Column numbers follow the public numeric modeling-scores.json format.
const scoreModels = [
 ['Codex + GPT-6.2-sol', 6],
 ['GPT-6.2-sol', 2],
 ['Claude Code + Opus 5.5', 5],
 ['Claude Opus 5.5', 1],
 ['Gemini 4 Neon', 3],
 ['DeepSeek V4.1 Flash', 4]
];
let modelingScores;

function loadModelingScores(){
 if(!modelingScores){
  modelingScores = fetch('../../benchmark/modeling-scores.json?v=c27308189168')
   .then(response=>{
    if(!response.ok) throw new Error('HTTP '+response.status);
    return response.json();
   })
   .then(rows=>new Map(rows.map(row=>[row[0],row])))
   .catch(error=>{modelingScores=undefined; throw error;});
 }
 return modelingScores;
}

async function showModelingScores(id, container){
 try{
  const row = (await loadModelingScores()).get(Number(id.slice(1)));
  if(!row || !container.isConnected) return;
  container.innerHTML = scoreModels.map(([name,column])=>
   '<span class="badge">'+esc(name)+' <strong>'+esc(row[column])+'</strong></span>'
  ).join('');
 }catch{
  // The heading still links to the benchmark if the score data is unavailable.
 }
}
function detailPage(id){
 const p=byId.get(id);if(!p)return miss();currentProblem=p;document.title=p.title+' · ORtopia';const mp=mathList(p);
 const switcher='<div class="desc-switch" role="group" aria-label="Description format"><button data-description="symbolic" aria-pressed="true">With notation</button><button data-description="plain" aria-pressed="false">Plain language</button></div>';
 const math=mp.length?mp.map((u,i)=>pdfFile(u)?'<object aria-label="Mathematical model PDF" type="application/pdf" data="'+param(u)+'"><a class="route-link" href="'+param(u)+'" target="_blank" rel="noopener">Open model PDF</a></object>':'<button class="math-img" data-view="math" data-page="'+i+'" aria-label="Enlarge model page '+(i+1)+'"><img '+modelImageSource(u)+' loading="lazy" alt="Model, page '+(i+1)+'"></button>').join(''):'<div class="empty">No model illustration available.'+(p.tex?'<a class="route-link" href="'+param(p.tex)+'" download>Download LaTeX source</a>':'')+'</div>';
 const trail=[['Domains','#/domains'],[p.domain,route('domain',p.domainId)],[p.topic,topicLink(p.domainId,p.topic)]];
 const headings=crumb([...trail,[p.id]]);
 const replay=replayIds.has(p.id)
   ? '<a class="primary replay-entry" href="../simulation/replay.html#'+param(p.id)+'">Open simulation <span aria-hidden="true">→</span></a>' : '';
 const paper=p.pdf
   ? '<a class="tool" href="'+param(p.pdf.startsWith('https://')?p.pdf:'../../dataset/'+p.pdf)+'" target="_blank" rel="noopener">'+ico('pdf')+'View PDF</a>' : '';
 const publisher=p.doiUrl?'<a class="tool" href="'+param(p.doiUrl)+'" target="_blank" rel="noopener">Publisher</a>':'';
 const source=p.sourceUrl?'<a class="tool" href="'+param(p.sourceUrl)+'" target="_blank" rel="noopener" title="Private repository requiring GitHub access">Problem on GitHub</a>':'';
 const metadata='<strong>'+esc(p.journal||p.journalShort)+'</strong><span>'+esc(p.year)+'</span>'+
   groupOf(p).map(k=>'<span class="badge">'+esc(seriesNames[k]||k)+'</span>').join('');
 main.innerHTML='<div class="wrap page">'+headings+
   '<header class="case-head"><div class="tagline"><span class="serial">'+esc(p.id)+'</span><span class="pill">'+esc(p.domain)+'</span></div>'+
   '<h1>'+esc(p.title)+'</h1><a class="catalog-topic" href="'+param(topicLink(p.domainId,p.topic))+'">'+esc(p.topic)+'</a><p class="eng-title">'+esc(p.paperTitle)+'</p>'+
   '<div class="bar"><div class="pmeta">'+metadata+'</div><div class="doc-actions">'+replay+paper+publisher+source+'</div></div></header>'+
   '<div class="case-grid">'+
   panel('Scenario diagram','image',p.scene?zoomBtn('scene'):'',picBox('scene',sceneUrl(p),p.title+' scenario diagram'))+
   panel('Mathematical model','math',mp.length?zoomBtn('math'):'','<div class="panel-math">'+math+'</div>')+
   panel('Problem description','text',switcher,'<div class="descpanel" id="description-text"></div>')+'</div>'+
   '<section class="paper-reference" aria-labelledby="modeling-score-title"><h2 id="modeling-score-title"><a href="../benchmark/#problems">Modeling results</a></h2><div class="pmeta" id="modeling-scores"></div></section>'+
   '<div class="case-nav"><a href="'+param(route('domain',p.domainId))+'">Back to '+esc(p.domain)+'</a></div>'+paperReference(p)+'</div>';
 showModelingScores(id, E('modeling-scores'));
 main.querySelectorAll('img[data-model-src]').forEach(loadModelImage);
 descriptionMode('symbolic');
}
function miss(){currentProblem=null;main.innerHTML='<div class="wrap page"><h1>Entry not found</h1><a class="route-link" href="#/">Back to Dataset</a></div>'}
function render(scroll=true){
 if(E('viewer').open)E('viewer').close();
 E('viewer-body').replaceChildren();
 releaseModelPages();
 if(closeCarousel){closeCarousel();closeCarousel=null;}
 const [kind,id,groupKey]=location.hash.replace(/^#\/?/,'').split('/').map(v=>{try{return decodeURIComponent(v)}catch{return v}});currentProblem=null;document.title='ORtopia';
 if(!probs.length){main.innerHTML='<div class="wrap page"><h1>Dataset unavailable</h1><p>Check that the data files are available alongside the website.</p></div>';return}
 if(kind!=='domain'||domainSearch.id!==id)domainSearch={id:kind==='domain'?id:null,query:''};
 setNav(kind==='library'?'library':'domains');
 if(!kind||kind==='domains')domainsPage();
 else if(kind==='library')libraryPage();
 else if(kind==='domain')domainPage(id,groupKey);
 else if(kind==='case')detailPage(id);
 else miss();
 if(scroll)window.scrollTo({top:0,behavior:'instant'});
}
function search(){if(!E('search-modal').open)E('search-modal').showModal();E('lookup').focus();lookup()}
function lookup(){const q=E('lookup').value.trim(),rs=probs.filter(p=>!q||has(q,p));const max=q?60:8;E('hits').innerHTML='<p style="padding:0 15px 8px;color:var(--sub);font-size:.85rem">'+(q?countLabel(rs.length,'problem')+(rs.length>max?', showing the first '+max+'':''):'Browse problems')+'</p>'+(rs.length?rs.slice(0,max).map(listItem).join(''):'<p class="no-hits">No matches. Try a paper title, problem ID or journal.</p>')}
function view(kind,index=0){
 if(!currentProblem || !['scene','math'].includes(kind))return;
 const items=kind==='scene'?[sceneUrl(currentProblem)].filter(Boolean):mathList(currentProblem);
 if(!items.length)return;
 const title=kind==='scene'?'Scenario diagram':'Mathematical model';
 const dialog=E('viewer'), body=E('viewer-body');
 dialog.classList.toggle('scene-viewer',kind==='scene');
 E('viewer-title').textContent=currentProblem.id+' · '+title;
 body.innerHTML=items.map((url,i)=>pdfFile(url)
   ? '<iframe title="Mathematical model PDF" src="'+param(url)+'"></iframe>'
   : '<img '+modelImageSource(url)+' alt="'+esc(kind==='scene'?currentProblem.title+' scenario diagram':title+', page '+(i+1))+'" data-view-index="'+i+'">').join('');
 zoom=1;
 dialog.showModal();
 const modelLoads=[...body.querySelectorAll('img')].map(img=>img.dataset.modelSrc?loadModelImage(img):Promise.resolve());
 body.scrollTo(0,0);
 applyZoom();
 if(kind==='scene'){
   const img=body.querySelector('img');
   if(img && !img.complete)img.addEventListener('load',applyZoom,{once:true});
 }else if(index>0){
   const page=body.querySelector('[data-view-index="'+index+'"]');
   if(page)Promise.all([...body.querySelectorAll('img')].slice(0,index+1).map((img,i)=>modelLoads[i].then(()=>img.decode()).catch(()=>{})))
     .then(()=>{if(page.isConnected && dialog.open)body.scrollTop=page.offsetTop-body.offsetTop});
 }
}
function applyZoom(){
 const body=E('viewer-body');
 const scene=E('viewer').classList.contains('scene-viewer');
 const images=body.querySelectorAll('img');
 E('zoom-value').textContent=Math.round(zoom*100)+'%';
 E('zoom-in').disabled=!images.length || zoom>=5;
 E('zoom-out').disabled=!images.length || zoom<=.5;
 E('zoom-fit').disabled=!images.length;
 images.forEach(img=>{
   if(scene && img.naturalWidth && img.naturalHeight){
     const fit=Math.min(body.clientWidth,body.clientHeight*img.naturalWidth/img.naturalHeight);
     img.style.width=Math.max(1,Math.floor(fit*zoom))+'px';
   }else img.style.width=zoom*100+'%';
 });
}
function changeZoom(direction){
 const body=E('viewer-body');
 const x=(body.scrollLeft+body.clientWidth/2)/Math.max(1,body.scrollWidth);
 const y=(body.scrollTop+body.clientHeight/2)/Math.max(1,body.scrollHeight);
 zoom=direction===0?1:Math.max(.5,Math.min(5,zoom+direction*.25));
 applyZoom();
 body.scrollLeft=x*body.scrollWidth-body.clientWidth/2;
 body.scrollTop=direction===0?0:y*body.scrollHeight-body.clientHeight/2;
}
window.addEventListener('resize',()=>{if(E('viewer').open)applyZoom()});
document.addEventListener('click',e=>{const el=e.target.closest('[data-close],[data-view],[data-description],#hits a,dialog,nav a,.brand');if(!el)return;
 if(el.dataset.description){descriptionMode(el.dataset.description);return}if(el.dataset.close){E(el.dataset.close).close();return}if(el.dataset.view){view(el.dataset.view,+(el.dataset.page||0));return}if(el.matches('#hits a'))E('search-modal').close();if(el.tagName==='DIALOG'&&e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()}
 if((el.matches('nav a')||el.matches('.brand'))&&el.origin===location.origin&&el.hash===location.hash)render();
});
E('zoom-in').onclick=()=>changeZoom(1);E('zoom-out').onclick=()=>changeZoom(-1);E('zoom-fit').onclick=()=>changeZoom(0);E('open-search').onclick=search;E('lookup').addEventListener('input',lookup);
document.addEventListener('keydown',e=>{if((e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&!E('viewer').open){e.preventDefault();search()}if(e.key==='Enter'&&e.target===E('lookup')){const a=E('hits').querySelector('a');if(a){e.preventDefault();a.click()}}});
window.addEventListener('hashchange',()=>render());render();
})();
