/* Medium-instance policy witnesses. Decisions come from the case pack; animation only
   interpolates the current handoff on the schematic layout. */
(() => {
'use strict';
const en = document.documentElement.lang.startsWith('en');
const tr = (zh, eng) => en ? eng : zh;
const palette = {ink:'#25494a',teal:'#417e72',ochre:'#b47d47',paper:'#f5edda'};
const stops = [[205,295],[558,204],[944,289],[782,426],[356,431]];
function drawEquipment(g, type, x, y, n) {
 const {building, person, tree, crate} = window.ORTOPIA_PAINT;
 if(type==='transit'){
  g.box(x-43,y-11,89,9,'#c1c5aa');g.box(x-32,y-66,5,56,'#6b887f');g.box(x+27,y-66,5,56,'#6b887f');
  g.poly([[x-43,y-66],[x-32,y-76],[x+43,y-76],[x+34,y-66]],'#66897c');g.box(x-20,y-25,32,6,'#9f7752');
  person(g,x+13,y-6,0,'#ae7554');tree(g,x+56,y-10,.8);
 }else if(type==='energy'){
  for(let j=0;j<3;j++){const xx=x-36+j*24;g.box(xx,y-47,17,45,'#94aba8');g.dot(xx+8.5,y-47,8.5,'#d9e0d1',4);}
  g.line([[x-30,y-55],[x+22,y-55],[x+22,y-40]],'#647b76',5);building(g,x+40,y-2,39,29,'','#c4b497');
 }else if(type==='inventory'){
  building(g,x-53,y-2,96,64,'','#acbfa6','#718a7f');
  for(let j=0;j<5;j++)crate(g,x-42+j*18,y-8-(j===2?10:0),15);
 }else if(type==='factory'){
  g.box(x-49,y-58,100,47,'#a0b3a8');g.box(x-52,y-15,106,10,'#617d78');
  for(let j=0;j<3;j++){g.box(x-42+j*32,y-52,20,27,'#547a77');g.dot(x-32+j*32,y-38,7,'#a9c4b7');}
  g.box(x-53,y-65,22,7,'#b48b51');person(g,x+57,y,0,'#ad8252');
 }else if(type==='market'||type==='store'){
  building(g,x-46,y,90,55,'','#d6c1a1');
  for(let j=0;j<6;j++)g.poly([[x-49+j*16,y-43],[x-31+j*16,y-43],[x-27+j*16,y-34],[x-46+j*16,y-34]],j%2?'#e0cfaa':'#728e81');
  person(g,x+52,y,0,'#758a9d');
 }else{
  building(g,x-48,y,87,60,'',n%2?'#c6bca4':'#b5c6ae');
  g.box(x+44,y-14,26,5,'#96795d');person(g,x+55,y,0,'#b38053');
 }
}
function workroom(canvas,s,d,choice,f,view,id) {
 const {scene,person,crate}=window.ORTOPIA_PAINT;
 const [actor,from,to,action]=s.row, run=d.runs[choice];
 const contract=['P0508','P0510','P0511','P0512','P0513'].includes(id);
 const workload=['P0506','P0507'].includes(id), queue=['P0504','P0505','P0509'].includes(id);
 const store=d.workplace==='store'||d.workplace==='market', stock=d.workplace==='inventory'||d.workplace==='energy';
 const ink=palette.ink, warm='#ab784d', pale='#f7efda', panel='#f8f2e1';
 const displays=run.map(r=>Number(r[4])).filter(Number.isFinite);
 const range=Math.max(1,...displays.map(Math.abs));
 const nextStation=s.phase>.56;
 const focus=contract||workload?[655,312]:[nextStation?774:373,328];
 const heading=contract?tr('合同记录','Contract ledger'):workload?tr('调度控制台','Dispatch console'):queue?tr('服务工作区','Service floor'):store?tr('销售柜台','Sales floor'):tr('库存与设备','Stock and equipment');
 scene(canvas,'operations-interior-'+id,g=>{
  g.box(0,0,1240,610,'#e9eadb');g.box(0,0,1240,206,'#bdccc2');
  // Clerestory glazing over a single indoor operations floor.
  for(let j=0;j<9;j++){const x=5+j*145;g.box(x,26,121,72,'#819b99');g.box(x+4,30,114,63,'#cddfdb');g.line([[x+64,30],[x+64,93]],'#8da4a0',3);}
  g.box(0,188,1240,18,'#788f82');g.box(0,206,1240,294,'#dad8c5');
  for(let j=-4;j<18;j++)g.line([[j*120,206],[j*120-185,500]],'#c8c9b8',2);
  for(let j=0;j<4;j++)g.line([[0,215+j*76],[1240,215+j*76]],'#c8c9b8',2);
  if(store||stock){
   for(let k=0;k<3;k++){const x=68+k*73;g.box(x,140,6,246,'#677f76');}
   for(let k=0;k<3;k++){const y=207+k*62;g.box(61,y,165,9,'#718b80');for(let j=0;j<5;j++)crate(g,65+j*31,y-23,25,k%2?'#b18a63':'#849d8c');}
  }else{
   for(let k=0;k<3;k++){const x=80+k*44;g.box(x,254,32,13,'#819c92');g.box(x,266,32,18,'#b5c8b8');g.box(x+4,281,3,11,ink);g.box(x+25,281,3,11,ink);}
  }
  // Three work surfaces give the schematic an identifiable production, retail or office interior.
  [362,678,966].forEach((x,k)=>{
   g.poly([[x-77,291],[x-48,271],[x+92,271],[x+67,294]],k===1?'#8caa9d':'#acac92');
   g.box(x-77,292,145,60,'#9dafa3');g.poly([[x+68,292],[x+92,271],[x+92,328],[x+68,352]],'#839b8c');
   if(store||contract){g.box(x-28,233,62,42,'#436361');g.box(x-23,238,52,30,'#cee0cc');g.box(x-1,274,7,11,'#50726a');}
   if(queue||workload){g.box(x-55,224,104,57,'#76968c');g.box(x-46,232,44,32,'#c2d2ac');for(let z=0;z<3;z++)g.dot(x+13+z*12,250,4,'#e6c77e');}
   if(stock){for(let z=0;z<3;z++){const bx=x-40+z*28;g.box(bx,224,21,55,'#8ba8a2');g.dot(bx+10,224,10.5,'#bed2bb',5);}}
  });
  g.box(0,498,1240,112,'#f7f2e5');g.box(0,496,1240,3,'#aab7a8');
 },focus,view,770,g=>{
  g.sign(heading,136,138,'#607b71',18);
  g.sign(from,350,191,ink,16);g.sign(to,960,191,'#537e67',16);
  const vals=s.row.slice(4);
  if(contract||workload){
   // A ledger updates in place when the contract or control state changes.
   person(g,473,354,0,'#667f94');person(g,794,350,0,'#977760');
   g.box(455,225,386,84,panel);g.text(actor,648,246,18,ink);
   const bar=Math.max(-1,Math.min(1,(Number(vals[0])||0)/range));g.line([[493,279],[797,279]],'#c3c6b4',7);
   if(bar<0)g.line([[644,279],[644+145*bar,279]],warm,8);
   else g.line([[493,279],[493+304*bar,279]],'#579584',8);
  }else{
   const moving=queue||stock||id==='P0514';
   const u=Math.max(0,Math.min(1,(s.phase-.12)/.73));
   const x=moving?360+558*u:680;
   if(stock||id==='P0514'){crate(g,x-14,360,30);}
   else person(g,x,373,moving?s.phase*12:0,'#42796e',false);
   person(g,967,325,0,'#9e785c');g.sign(actor,x,406,ink,16);
  }
  if(id==='P0518'){
   g.box(768,385,290,31,panel);g.box(778,393,186,15,'#d7d9c8');
   g.box(778,393,186*Number(vals[1])/100,15,'#6e988b');g.text(String(vals[1])+'%',1007,401,15,ink);
  }
  if(store||stock||queue)g.sign(String(vals[0]),660,250,'#487068',20);
  if(view){
   g.text(action,620,464,23,ink);
   vals.forEach((v,j)=>{const x=225+395*j;
    g.text(d.labels[j],x,523,17,'#597067');g.text(String(v),x,561,28,ink);
   });
   g.box(45,594,1150,4,'#d9d9c7');g.box(45,594,1150*(s.index+1)/run.length,4,warm);
  }
 });
}

function capacityWorld(canvas,s,d,choice,f,view,id) {
 const {scene,building,tree}=window.ORTOPIA_PAINT;
 const [unit,origin,destination,action,...values]=s.row;
 const isExpansion=id==='P0520',ink=palette.ink,run=d.runs[choice];
 const max=d.labels.map((_,k)=>Math.max(1,...d.runs.flatMap(rows=>rows.map(r=>r[k+4]))));
 scene(canvas,'capacity-campus-'+id,g=>{
  g.box(0,0,1240,610,'#d5e0ca');g.box(0,0,1240,130,'#c2d7cb');
  for(let j=0;j<19;j++)tree(g,16+67*j,115+(j*41%27),.85);
  g.line([[40,414],[1210,414]],'#afb5a6',35);g.line([[265,414],[265,299]],'#b7bdaf',16);
  building(g,107,332,198,146,'','#ceb994','#968a78');building(g,380,304,142,110,'','#b4bdab','#8b9b8d');
  g.box(575,167,557,211,'#f6f1df');g.box(575,167,557,7,'#839c8c');
 },[685,303],view,870,g=>{
  g.sign(origin,206,165,ink,15);g.sign(destination,450,177,'#577765',14);
  const modules=Math.round(values[isExpansion?0:1]);
  // One block corresponds to one installed module in these histories.
  for(let j=0;j<modules;j++){
   const x=116+(j%5)*35,y=365+Math.floor(j/5)*24;
   g.box(x,y,27,17,'#58877e');g.box(x+3,y+3,21,4,'#adcbc1');
  }
  g.sign(unit,850,195,ink,18);
  values.forEach((n,k)=>{
   const y=240+46*k;
   g.text(d.labels[k],606,y,15,ink,'left');
   g.box(817,y-6,185,13,'#d5d7c6');g.box(817,y-6,185*n/max[k],13,k===2?'#bb9061':'#6d998b');
   g.text(String(n),1105,y,18,ink,'right');
  });
  if(view){g.box(0,482,1240,128,'#f7f2e5');g.text(action,620,522,24,ink);g.box(126,555,988,6,'#d1d7c8');g.box(126,555,988*(s.index+1)/run.length,6,palette.teal);}
 });
}

function draw(canvas,state,d,choice,f,view,id){
 if(id==='P0520'||id==='P0521')return capacityWorld(canvas,state,d,choice,f,view,id);
 if(!['P0500','P0501','P0502','P0503'].includes(id))return workroom(canvas,state,d,choice,f,view,id);
 const {scene,person,car,crate,along,road,tree}=window.ORTOPIA_PAINT;
 const run=d.runs[choice], [actor,from,to,action]=state.row;
 const index=state.index,phase=state.phase,kind=d.workplace;
 const sites=[...new Set(run.flatMap(row=>[row[1],row[2]]))];
 // Keep repeated places stationary. Large routes advance one connected window at a time.
 const pageStart=sites.length<=5?0:Math.max(0,Math.min(sites.length-5,Math.min(sites.indexOf(from),sites.indexOf(to))-1));
 const visible=sites.slice(pageStart,pageStart+5);
 if(!visible.includes(from))visible[0]=from;
 if(!visible.includes(to))visible[visible.length-1]=to;
 const siteXY=(name)=>stops[visible.indexOf(name)];
 const a=siteXY(from),b=siteXY(to),path=[a,[(a[0]+b[0])/2,(a[1]+b[1])/2+28],b];
 const position=from===to?a:along(path,Math.max(0,Math.min(1,(phase-.1)/.72)));
 const bgkey='policy-'+id+'-'+kind+'-'+visible.length;
 scene(canvas,bgkey,g=>{
  g.box(0,0,1240,610,kind==='factory'?'#d3d3bd':kind==='transit'?'#cedec4':'#d8ddc3');
  for(let i=0;i<22;i++){const x=27+i*58,y=58+(i*73%68);if(i%4!==1)tree(g,x,y,.68+(i%3)/9);}
  const anchors=stops.slice(0,visible.length);
  for(let j=1;j<anchors.length;j++)road(g,[anchors[j-1],[.5*(anchors[j][0]+anchors[j-1][0]),.5*(anchors[j][1]+anchors[j-1][1])+28],anchors[j]],24);
  anchors.forEach(([x,y],n)=>drawEquipment(g,kind,x,y-23,n));
 },position,view,650,g=>{
  if(from!==to){g.line(path,'#bd8d4c',4,[8,7]);}
  visible.forEach((name,j)=>{const [x,y]=stops[j];g.sign(name,x,y-113,name===to?palette.teal:'#667970',14);});
  const [x,y]=position;const heading=b[0]<a[0]?-1:1;
  if(kind==='transit'||kind==='energy'||kind==='inventory'){car(g,x,y,heading,palette.teal,'van');}
  else if(kind==='factory'){crate(g,x-12,y-13,26);person(g,x+13,y,phase*11,palette.teal);}
  else person(g,x,y,phase*11,palette.teal,kind==='store');
  g.sign(actor,x,y+27,palette.ink,14);
  // A persistent strip records each completed decision and the current transition.
  if(view){g.box(0,524,1240,86,'#f3efdf');g.text(action,620,547,21,palette.ink);
   const w=1000/run.length;
   for(let i=0;i<run.length;i++)g.box(120+i*w,572,Math.max(1,w-2),8,i<index?palette.teal:i===index?palette.ochre:'#cdd2bc');
  }
 });
}
function renderer(id){
 const p=window.ORTOPIA_FIELD_CASES?.[id];if(!p?.lab)return;
 const d=p.lab;
 return {title:p.title,action:tr('选择要观察的情形','Select a case to inspect'),choices:d.cases,
  scope:d.notes,compareAtProgress:false,views:[tr('跟随当前交接','Follow current handoff'),tr('场景全景','Panorama of the scene')],
  duration: Math.max(16,Math.min(48,d.runs[0].length*1.8)),
  frame(data,choice,f){
   const run=data.runs[choice],index=Math.min(run.length-1,Math.floor(run.length*f)),row=run[index];
   return {row,index,phase:f===1?1:run.length*f-index,clock:(index+1)+' / '+run.length,metrics:data.labels.map((label,k)=>[label,row[k+4]])};
  },
  chapters:(data,choice)=>data.runs[choice].map((r,i,rs)=>({label:(i+1)+' · '+r[3],at:i/rs.length})),
  draw:(cv,s,data,choice,f,view)=>draw(cv,s,data,choice,f,view,id)};
}
for(let n=500;n<=523;n++){
 const id='P'+String(n).padStart(4,'0');
 if (!Object.hasOwn(window.ORTOPIA_LABS, id)) {
  Object.defineProperty(window.ORTOPIA_LABS, id, {get: () => renderer(id)});
 }
}
})();
