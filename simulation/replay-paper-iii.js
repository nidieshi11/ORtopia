/* Paper-derived scenarios, each with an explicitly bounded teaching instance.
   Simulation time and all dashboard values use one deterministic event history. */
(() => {
'use strict';
const labs = window.ORTOPIA_LABS;
const en = document.documentElement.lang.toLowerCase().startsWith('en');
const L = (zh,eng) => en ? eng : zh;
const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x));
const mix=(a,b,t)=>a+(b-a)*t;
const round=(x,p=1)=>Number(x.toFixed(p));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const sum=xs=>xs.reduce((s,v)=>s+v,0);
const byTime=(xs,t)=>xs.filter(x=>x.end<=t);
function pathPoint(points,ratio){
 let left=clamp(ratio)*sum(points.slice(1).map((p,i)=>dist(points[i],p)));
 for(let i=1;i<points.length;i++){const len=dist(points[i-1],points[i]);if(left<=len&&len)return lerp(points[i-1],points[i],left/len);left-=len;}
 return points[points.length-1];
}
function movement(line,start,end,kind,id){return {line,start,end,kind,id};}
function atMotion(events,t,origin){
 let pos=origin,active=null;
 for(const e of events){if(e.start>t)break;
  if(e.end>t){active=e;pos=pathPoint(e.line,(t-e.start)/(e.end-e.start));break;}
  pos=e.line[e.line.length-1];
 }return {pos,active};
}
const ink='#243843',navy='#254b63',teal='#247c77',gold='#d99949',rust='#bf6246',paper='#fcf6e9',grass='#d6dfc8';
function poly(g,pts,fill,stroke=null,w=1){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}}
function line(g,pts,c,w=1,dash=[]){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.stroke();g.setLineDash([]);}
function fill(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
function dot(g,x,y,r,c,edge=null){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1;g.stroke();}}
function txt(g,x,y,s,size=11,color=ink,align='left',weight=600){g.font=weight+' '+size+'px system-ui, sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(String(s),x,y);}
function tag(g,x,y,s,bg=ink,fg=paper){g.font='600 10px system-ui,sans-serif';const w=g.measureText(s).width+12;fill(g,x-w/2,y-8,w,16,bg);txt(g,x,y,s,10,fg,'center');}
function house(g,x,y,w=16,h=14,c='#cf9875'){
 fill(g,x-w/2+3,y+2,w+4,4,'#a3b09a');
 poly(g,[[x-w/2,y],[x-w/2,y-h],[x+w/2,y-h],[x+w/2,y]],'#eee4c9');
 poly(g,[[x-w/2-2,y-h],[x,y-h-6],[x+w/2+2,y-h]],c);
 fill(g,x-w/4,y-h+3,3,4,'#64828b');fill(g,x+2,y-6,4,6,'#998c72');
}
function tree(g,x,y,r=4){fill(g,x-1,y,2,6,'#8b775b');dot(g,x,y-2,r,'#749482');dot(g,x-1,y-3,r*.6,'#8ca68c');}
function person(g,x,y,c=rust){line(g,[[x-2,y+4],[x,y],[x+2,y+4]],ink,1.1);fill(g,x-2,y-5,4,6,c);dot(g,x,y-7,2,'#a87952');}
function vehicle(g,p,c,kind){
 const [x,y]=p;g.save();g.translate(x,y);
 if(kind==='ship'){
  poly(g,[[-15,-2],[18,-2],[11,5],[-10,5]],navy);fill(g,-9,-8,18,6,paper);fill(g,-4,-12,9,4,paper);fill(g,1,-15,3,4,rust);
  for(let i=-7;i<=7;i+=4)fill(g,i,-7,2,2,teal);
 }else{const bus=kind==='bus',w=bus?25:18;fill(g,-w/2,-8,w,9,c);fill(g,-w/2+2,-10,w-4,3,c);
 for(let i=0;i<(bus?5:2);i++)fill(g,-w/2+2+4*i,-7,3,3,'#c9e6e8');dot(g,-w/2+3,2,2.4,ink);dot(g,w/2-3,2,2.4,ink);
 if(kind==='ems'){fill(g,0,-5,6,2,rust);fill(g,2,-7,2,6,rust);fill(g,-3,-12,5,2,'#4c89aa');}}
 g.restore();
}
function road(g,pts){line(g,pts,'#b5b5a7',11);line(g,pts,'#e0dccb',8);line(g,pts,'#fff5da',1,[5,6]);}
function ground(g){fill(g,0,0,548,340,grass);for(let i=0;i<72;i++){const x=14+(i*83)%527,y=25+(i*61)%300;tree(g,x,y,2+(i%3));}}
function blocks(g){ground(g);for(let x=65;x<510;x+=60)road(g,[[x,38],[x,310]]);for(let y=95;y<=275;y+=70)road(g,[[26,y],[510,y]]);for(let i=0;i<32;i++){let x=82+60*(i%7)+(i%2)*11,y=80+70*Math.floor(i/7);house(g,x,y,13+i%5,10+i%5);}}
function rack(g,x,y,levels,color=gold){for(let i=0;i<levels;i++){const xx=x+i%5*10,yy=y-Math.floor(i/5)*8;fill(g,xx,yy,8,7,color);fill(g,xx+3,yy,2,3,'#edd6a1');}line(g,[[x-4,y+8],[x+49,y+8]],ink,2);}
function warehouse(g,x,y,w=74){fill(g,x,y,w,37,'#d7ba90');poly(g,[[x-3,y],[x+10,y-13],[x+w+3,y-13],[x+w,y]],'#78918a');for(let i=0;i<3;i++){fill(g,x+8+i*(w-12)/3,y+12,12,25,'#536c6b');for(let j=0;j<4;j++)fill(g,x+9+i*(w-12)/3,y+14+j*4,10,1,'#93a8a1');}}
function floor(g,c='#e5dfcf'){fill(g,0,0,548,340,c);for(let x=-200;x<650;x+=35)line(g,[[x,340],[x+170,0]],'#d6d1c1',.6);for(let y=55;y<340;y+=32)line(g,[[0,y],[548,y]],'#d6d1c1',.65);}
function chart(g,x,y,w,h){fill(g,x,y,w,h,'#f9f6ed');for(let i=0;i<=4;i++)line(g,[[x,y+i*h/4],[x+w,y+i*h/4]],'#d7d5c8',.7);line(g,[[x,y],[x,y+h],[x+w,y+h]],'#748984',1);}
function world(canvas,focus,view,paint){
 const g=canvas.getContext('2d');if(!g||!canvas.width||!canvas.height)return;
 const w=canvas.width,h=canvas.height;g.setTransform(1,0,0,1,0,0);g.fillStyle='#e7e4d7';g.fillRect(0,0,w,h);
 const base=Math.min(w/548,h/340),z=view===0?1.53:1,sc=base*z;
 const dx=(w-548*base)/2,dy=(h-340*base)/2;g.save();g.translate(dx,dy);g.scale(base,base);g.beginPath();g.rect(0,0,548,340);g.clip();g.scale(z,z);
 if(!view){const fx=clamp(focus[0],274/z,548-274/z),fy=clamp(focus[1],170/z,340-170/z);g.translate(274/z-fx,170/z-fy);}
 paint(g);g.restore();
}
function m(z,e,v){return [L(z,e),v];}
function card(z,e){return L(z,e);}
function clock(t,h=8){let minutes=Math.floor(t);return String(h+Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');}
function seeded(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed+.5)/4294967296;};}
function gauss(r){return Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());}
function spec(id,cfg){const cache=new WeakMap();function obtain(d,choice){let arr=cache.get(d);if(!arr){arr=[];cache.set(d,arr);}return arr[choice]||(arr[choice]=cfg.build(d.inputs,choice));}
 labs[id]={batch:null,duration:cfg.duration||36,title:L(...cfg.title),scope:L(...cfg.scope),action:L(...cfg.action),choices:cfg.choices.map(a=>L(...a)),views:[L(...cfg.follow),L('场景全景','Panorama of the scene')],compareAtProgress:false,
 chapters(d,c){const plan=obtain(d,c);return plan.milestones.map(([label,t])=>({label,at:clamp(t/plan.horizon)}));},
 frame(d,c,f){const plan=obtain(d,c);return {...cfg.frame(plan,clamp(f)*plan.horizon),plan};},
 draw(cv,s,d,c,f,view){world(cv,s.focus,view,g=>cfg.render(g,s,clamp(f)*s.plan.horizon));}};
}
spec('S3001',{
 title:['沿航线决定每港加多少燃油','Bunkering on a six-leg coastal voyage'],follow:['跟随班轮','Follow the liner'],
 scope:['六段示意航线，各港到港报价和不同航段的耗油量固定为一条样本路径。购油时仅使用现价、油舱和下一段耗油上界。比较两种可行策略的实际支出。','Six illustrative legs use one fixed sequence of price quotes and burn realizations. Each policy sees the current quote, tank level and next-leg burn bound. Costs are realized voyage expenditure.'],
 action:['重放同一组报价，比较多买低价油与仅买安全续航量。','Replay the same quotes. Compare buying extra at cheap ports with buying just enough for a safe crossing.'],
 choices:[['低价港补足','Stock up at cheap ports'],['只满足下一航段','Cover the next leg']],build(d,c){let fuel=d.initial,cost=0;
 const legs=d.burn.map((burn,i)=>{const target=(!c&&d.price[i]<=d.cheap)?Math.min(d.capacity,sum(d.maxBurn.slice(i))):d.maxBurn[i];
 const qty=Math.max(0,target-fuel),entry={fuel,cost,qty,burn,i};cost+=qty*d.price[i];fuel+=qty-burn;return entry;});return {d,legs,horizon:legs.length,milestones:legs.map((x,i)=>[d.sites[i]+' · $'+d.price[i]+'/t',i])};},
 frame(p,t){const i=Math.min(p.legs.length-1,Math.floor(t)),a=clamp(t-i),v=p.legs[i],d=p.d,pump=clamp(a/.24),sail=clamp((a-.24)/.76),fuel=v.fuel+v.qty*pump-v.burn*sail,focus=lerp(d.locations[i],d.locations[i+1],sail);
 return {focus,i,pump,sail,clock:(a<.24?L('靠港 · ','In port · '):L('航段 · ','At sea · '))+d.sites[i]+' → '+d.sites[i+1],
 metrics:[m('船上余油','Fuel aboard',round(fuel)+' t'),m('本港购油','Bunkered here',round(v.qty*pump)+' t'),m('累计支出','Voyage expenditure','$'+Math.round(v.cost+v.qty*pump*d.price[i]).toLocaleString())]};},
 render(g,s){const {d,legs}=s.plan;fill(g,0,0,548,340,'#a6cdd1');for(let k=0;k<58;k++){const x=k*79%530,y=22+k*47%305;line(g,[[x,y],[x+10,y-1]],'#c3dbd9',1);}
 poly(g,[[0,0],[548,0],[548,206],[474,229],[447,209],[437,173],[383,156],[348,142],[309,125],[300,92],[235,83],[171,57],[130,91],[91,108],[71,153],[63,181],[40,207],[0,225]],'#d5d6ac');
 poly(g,[[0,340],[0,287],[58,278],[106,267],[144,269],[165,281],[214,293],[260,316],[336,319],[385,301],[428,316],[508,322],[548,305],[548,340]],'#d6c89f');
 for(let i=0;i<6;i++){const [x,y]=d.locations[i];line(g,[d.locations[i],d.locations[i+1]],i<s.i?teal:'#f4ebd2',i===s.i?3:1.4,[5,4]);fill(g,x-8,y-4,16,7,'#ad9269');house(g,x-8,y-8,13,9,'#ad765d');line(g,[[x+2,y-5],[x+2,y-20],[x+12,y-20],[x+12,y-14]],ink,1.3);tag(g,x,y+16,d.sites[i],i===s.i?teal:navy);}
 if(s.sail>0)line(g,[d.locations[s.i],s.focus],teal,2);vehicle(g,s.focus,'','ship');
 const v=legs[s.i];tag(g,s.focus[0],s.focus[1]-29,s.sail?L('航行','At sea'):('+'+round(v.qty*s.pump)+' t'),navy);
 fill(g,15,308,95,19,paper);txt(g,21,318,L('港口报价','Port quote')+'  $'+d.price[s.i],10);}
});
function streetTrip(a,b){return [a,[b[0],a[1]],b];}
function dispatch(d,mode,isEMS){
 const origin=isEMS?d.hospital:d.depot, depot=isEMS?(mode?d.bases[0]:d.bases[1]):d.depot,events=[],jobs=[],pending=[];
 const items=(isEMS?d.calls:d.requests).map(([at,x,y,service],i)=>({at,p:[x,y],service:service||d.service,id:i+1}));let t=0,p=origin,n=0;
 const travel=(points,kind,id)=>{const et=t+sum(points.slice(1).map((v,i)=>dist(v,points[i])))/d.speed;events.push(movement(points,t,et,kind,id));t=et;p=points.at(-1);};
 const wait=(dt,kind,id)=>{events.push(movement([p,p],t,t+dt,kind,id));t+=dt;};
 const way=(a,b)=>isEMS?streetTrip(a,b):[a,b];
 while(n<items.length||pending.length){
  if(n<items.length&&items[n].at>t&&!pending.length){const pts=way(p,depot),leg=sum(pts.slice(1).map((v,i)=>dist(v,pts[i])))/d.speed,gap=items[n].at-t;
   if(leg>0){const step=Math.min(leg,gap),dest=pathPoint(pts,step/leg),sub=isEMS?streetTrip(p,dest):[p,dest];travel(sub,'standby');}
   if(t<items[n].at)wait(items[n].at-t,'standby');}
  while(n<items.length&&items[n].at<=t+1e-7)pending.push(items[n++]);if(!pending.length)continue;
  if(!isEMS&&!mode)pending.sort((a,b)=>dist(p,a.p)-dist(p,b.p)||a.at-b.at);else pending.sort((a,b)=>a.at-b.at);
  const j=pending.shift(),depart=t;travel(way(p,j.p),'dispatch',j.id);const arrive=t;wait(j.service,'service',j.id);
  if(isEMS){travel(way(p,origin),'transfer',j.id);wait(3,'handover',j.id);}jobs.push({...j,depart,arrive,end:t});
 }return {d,mode,isEMS,origin,depot,events,items,jobs,horizon:t,milestones:jobs.slice(0,6).map(j=>[(isEMS?L('急救呼叫 ','Call '):L('故障单 ','Repair '))+j.id,j.at])};
}
function dispatchFrame(p,t){const track=atMotion(p.events,t,p.origin),arrived=p.jobs.filter(j=>j.arrive<=t),done=byTime(p.jobs,t);
 const pending=p.items.filter(j=>j.at<=t&&!arrived.some(a=>a.id===j.id));const response=arrived.length?sum(arrived.map(j=>j.arrive-j.at))/arrived.length:0;
 return {focus:track.pos,active:track.active,done,pending,clock:clock(t),metrics:p.isEMS?[m('响应时间超过9分钟','Responses over 9 min',arrived.filter(j=>j.arrive-j.at>p.d.late).length),m('平均响应','Mean response',round(response)+' min'),m('完成转运','Hospital handovers',done.length+'/'+p.items.length)]:[m('完成工单','Repairs closed',done.length+'/'+p.items.length),m('待响应','Awaiting arrival',pending.length),m('平均总历时','Mean time to completion',(done.length?round(sum(done.map(j=>j.end-j.at))/done.length):0)+' min')]};
}
spec('S3002',{title:['急救车交车后的驻点覆盖','Ambulance coverage after hospital handover'],follow:['跟随急救车','Follow ambulance'],
 scope:['单车、市区示意路网、六次固定呼叫。呼叫到达即分派，按先后排队，在医院交接后前往所选待命点；新呼叫可截停返站途中车辆。迟到阈值为9分钟。','One ambulance handles six calls on a schematic street grid. Calls queue in arrival order. After handover the unit repositions; a new call can interrupt the move. The demo late-response threshold is nine minutes.'],
 action:['选择每次交接后的驻点，观察下一次呼叫的路程和迟到。','Choose the post-handover base. Watch the response route and late-call count change.'],choices:[['驻东区','Stage east'],['驻西区','Stage west']],build:(d,c)=>dispatch(d,c,true),frame:dispatchFrame,
 render(g,s,t){const p=s.plan;blocks(g);p.d.bases.forEach(([x,y],i)=>{warehouse(g,x-18,y-20,36);tag(g,x,y+18,i?L('东站','East post'):L('西站','West post'),i===(p.mode?0:1)?teal:navy);});
 const [x,y]=p.origin;fill(g,x-20,y-32,40,30,'#ececdf');fill(g,x-7,y-22,14,4,rust);fill(g,x-2,y-26,4,12,rust);tag(g,x,y+12,L('医院','Hospital'));
 p.items.filter(j=>j.at<=t&&!s.done.some(a=>a.id===j.id)).forEach(j=>{dot(g,...j.p,8,'#fae5bd',rust);person(g,j.p[0]+4,j.p[1]-1);txt(g,j.p[0],j.p[1]+14,'C'+j.id,9);});
 if(s.active)line(g,s.active.line,rust,2,[4,3]);vehicle(g,s.focus,'#f8efe2','ems');
 const status={dispatch:L('出车','Responding'),service:L('现场处置','On scene'),transfer:L('转运','To hospital'),handover:L('医院交接','Handover'),standby:L('待命调位','Reposition')};
 tag(g,s.focus[0],s.focus[1]-22,status[s.active?.kind]||L('完成','Complete'),teal);}
});
spec('S3003',{title:['维修车在新故障到达后选择下一站','Dispatching a mobile repair workshop'],follow:['跟随维修车','Follow workshop van'],
 scope:['同一工业园中的八个故障随时间公布。按欧氏距离行驶，单车不可中断在做的维修。指标为这段回放已修工单的平均请求至完工时间。','Eight faults appear over time in an illustrative industrial estate. A single van travels by Euclidean distance; service in progress is non-preemptive. The mean uses completed requests on this trace.'],
 action:['车间选下一张已到达工单。比较就近维修和先到先修。','When the workshop becomes free, dispatch to the closest open fault or the oldest request.'],choices:[['最近的故障优先','Closest open fault'],['先到先修','Oldest request first']],build:(d,c)=>dispatch(d,c,false),frame:dispatchFrame,
 render(g,s,t){const p=s.plan;ground(g);for(let i=0;i<4;i++){const yy=70+65*i;line(g,[[42,yy],[490,yy]],'#babda9',4);}
 warehouse(g,p.origin[0]-16,p.origin[1]-22,34);tag(g,p.origin[0],p.origin[1]+21,L('维修库','Service depot'));
 p.items.forEach((j,i)=>{const [x,y]=j.p;fill(g,x-8,y-14,16,20,'#9cafaa');line(g,[[x-11,y-13],[x+11,y-13]],navy,2);for(let k=0;k<3;k++)fill(g,x-5+k*4,y-10,2,8,'#526973');const closed=s.done.some(a=>a.id===j.id);dot(g,x+10,y-10,3,j.at>t?'#adada4':closed?teal:rust);if(j.at<=t)tag(g,x,y+16,'M'+j.id,closed?teal:rust);});
 p.events.filter(e=>e.kind==='dispatch'&&e.start<t).forEach(e=>line(g,[e.line[0],pathPoint(e.line,clamp((t-e.start)/(e.end-e.start)))],e===s.active?rust:'#9c977d',1.8,[4,3]));vehicle(g,s.focus,'#d99949','van');if(s.active?.kind==='service')person(g,s.focus[0]+11,s.focus[1],teal);
 tag(g,s.focus[0],s.focus[1]-23,s.active?.id?'M'+s.active.id:L('车库','Depot'));}
});
function feeder(d,c){const lines=d.lines[c],intervals=d.headways[c],busRuns=[],riders=[];
 for(const [i,y] of lines.entries()){const pts=[[62,y],[369,y],[369,198],d.rail],length=sum(pts.slice(1).map((v,j)=>dist(pts[j],v))),duration=length/d.busSpeed;
 for(let n=0;n*intervals[i]<=46;n++){let start=n*intervals[i];busRuns.push({i,y,pts,start,end:start+duration,length});}}
 d.houses.forEach((home,j)=>{const i=lines.reduce((best,y,k)=>Math.abs(home[1]-y)<Math.abs(home[1]-lines[best])?k:best,0),y=lines[i];
 const stop=[clamp(85+Math.round((home[0]-85)/58)*58,85,317),y],walk=dist(home,stop)/d.walkSpeed,ready=d.arrivals[j]+walk;
 const run=busRuns.find(b=>b.i===i&&b.start+(stop[0]-62)/d.busSpeed>=ready-1e-9),board=run.start+(stop[0]-62)/d.busSpeed;
 riders.push({home,stop,ready,board,start:d.arrivals[j],end:run.end,run,walk,id:j+1});});
 const horizon=Math.ceil(Math.max(...riders.map(j=>j.end)));return {d,c,lines,intervals,busRuns,riders,horizon,milestones:[0,4,9].map(i=>[L('乘客 ','Passenger ')+(i+1)+' · '+L('上车','boards'),riders[i].board])};
}
spec('S3004',{title:['支线汇入轨道枢纽','Feeder services into the rail concourse'],follow:['跟随换乘旅客','Follow a rail passenger'],
 scope:['将连续线距和班距设计离散为两套支线方案。12名示意乘客步行至最近线路的站点，等第一班可乘的车并到达轨道枢纽。乘客分钟与运营里程分别统计。','Two discrete feeder layouts illustrate line spacing and headway design. Twelve riders walk to stops on the nearest line, board the first available inbound service and transfer to rail. Passenger minutes and service distance are measured separately.'],
 action:['比较密集线网与稀疏线网。观察住宅步行距离、等车队列和运营里程。','Choose a network. Trace the walk from each home, the wait at the stop and the feeder mileage.'],choices:[['四条分区线','Four neighborhood lines'],['两条骨干线','Two spine lines']],build:feeder,
 frame(p,t){const j=p.riders.find(r=>r.start<=t&&r.end>t)||p.riders.at(-1);let focus=j.home;if(t>=j.start)focus=t<j.ready?lerp(j.home,j.stop,(t-j.start)/j.walk):t<j.board?j.stop:t<j.end?pathPoint(j.run.pts,(t-j.run.start)/(j.end-j.run.start)):p.d.rail;
 const wait=sum(p.riders.map(r=>clamp(t-r.ready,0,r.board-r.ready))),walk=sum(p.riders.map(r=>clamp(t-r.start,0,r.walk))),miles=sum(p.busRuns.map(b=>clamp((t-b.start)/(b.end-b.start))*b.length))/100;
 return {focus,rider:j.id,clock:clock(t),metrics:[m('步行与候车','Walk + wait',round(walk+wait)+' pax·min'),m('线路运行距离','Service distance',round(miles)+' km'),m('已到枢纽','Transferred to rail',byTime(p.riders,t).length+'/12')]};},
 render(g,s,t){const p=s.plan;ground(g);for(const [i,y] of p.lines.entries()){road(g,[[62,y],[369,y],[369,198],p.d.rail]);line(g,[[62,y],[369,y],[369,198],p.d.rail],i%2?rust:teal,2.3);for(let x=85;x<=317;x+=58){fill(g,x-5,y-6,10,4,'#566c61');line(g,[[x-3,y-2],[x-3,y+3]],ink,1);}}
 for(let x=425;x<=444;x+=10){line(g,[[x,20],[x,324]],navy,2);}for(let y=24;y<=320;y+=9)line(g,[[423,y],[438,y]],'#779092',2);
 warehouse(g,393,166,39);tag(g,422,228,L('轨道枢纽','Rail hub'));
 p.riders.forEach(r=>{house(g,r.home[0],r.home[1]-7,12,12);if(t<r.start||t>=r.board)return;let pos=t<r.ready?lerp(r.home,r.stop,(t-r.start)/r.walk):r.stop;person(g,pos[0]+r.id%4*2,pos[1]+4,r.id===s.rider?rust:navy);});
 for(const b of p.busRuns.filter(b=>t>=b.start&&t<b.end)){const pos=pathPoint(b.pts,(t-b.start)/(b.end-b.start));vehicle(g,pos,b.i%2?rust:teal,'bus');}
 dot(g,...s.focus,9,'rgba(250,197,103,.20)',gold);tag(g,s.focus[0],s.focus[1]-25,'P'+s.rider);const n=byTime(p.riders,t).length;for(let k=0;k<n;k++)person(g,449+k%4*6,164+Math.floor(k/4)*12,teal);}
});
const circleStop=(k)=>[270+185*Math.cos(Math.PI+k*Math.PI/4),163+98*Math.sin(Math.PI+k*Math.PI/4)];
function skip(d,c){const runs=[],riders=[];
 for(let b=0;b<10;b++){const route=[],calls=[];let t=b*d.headway,kind=b%2;
 for(let k=0;k<=16;k++){const i=k%8,stop=!!c||i===0||i===4||i%2===kind;const a=t; if(stop){calls.push({i,at:t,leave:t+d.dwell});route.push(movement([circleStop(i),circleStop(i)],t,t+d.dwell,'dwell',i));t+=d.dwell;}
 if(k<16){route.push(movement([circleStop(i),circleStop((i+1)%8)],t,t+d.travel,'drive'));t+=d.travel;}}
 runs.push({b,kind,route,calls,start:b*d.headway,end:t});}
 for(let j=0;j<d.od.length;j++){const [start,from,to]=d.od[j];let best=null;
 for(const bus of runs){const bi=bus.calls.findIndex(c=>c.i===from&&c.leave>=start);if(bi<0)continue;const board=bus.calls[bi],exit=bus.calls.slice(bi+1).find(c=>c.i===to);
 if(exit&&(!best||exit.at<best.end))best={start,from,to,board:Math.max(start,board.at),end:exit.at,bus,id:j+1};}riders.push(best);}
 return {d,c,runs,riders,horizon:Math.ceil(Math.max(...riders.map(r=>r.end))),milestones:[0,5,10].map(j=>[L('出行 ','Trip ')+(j+1)+' · '+L('下车','alights'),riders[j].end])};}
spec('S3005',{title:['环线公交按服务模式停站','Skip-stop service on an orbital corridor'],follow:['跟随环线乘客','Follow a corridor rider'],
 scope:['八站单向环线是连续双向设计的离散示例。16组出行具有不同起终点，两个服务模式共用枢纽站。比较候车与在车时间，车辆每停一次占用两分钟。','An eight-stop one-way loop illustrates the continuous two-direction design. Sixteen trips have different origins and destinations. Two patterns share interchange stops. Each served stop takes two minutes.'],
 action:['将车辆编为交错停站或全站停靠。看哪一班可以接走等待的乘客。','Alternate A/B stop patterns or serve every station. Watch which bus can pick up a waiting rider.'],choices:[['A/B交错停站','A/B skip-stop'],['每班停所有站','All-stop service']],build:skip,
 frame(p,t){const r=p.riders.find(r=>r.start<=t&&r.end>t)||p.riders.at(-1);const focus=t<r.board?circleStop(r.from):t<r.end?atMotion(r.bus.route,t,circleStop(0)).pos:circleStop(r.to);
 return {focus,rider:r.id,clock:clock(t),metrics:[m('候车','Waiting',round(sum(p.riders.map(r=>clamp(t-r.start,0,r.board-r.start))))+' pax·min'),m('在车时间','On board',round(sum(p.riders.map(r=>clamp(t-r.board,0,r.end-r.board))))+' pax·min'),m('到站下车','Trips completed',byTime(p.riders,t).length+'/16')]};},
 render(g,s,t){const p=s.plan;ground(g);const ring=Array.from({length:9},(_,i)=>circleStop(i%8));road(g,ring);line(g,ring,'#b39b68',2);
 for(let i=0;i<8;i++){const pt=circleStop(i);const c=(p.c||i===0||i===4)?navy:i%2?rust:teal;dot(g,...pt,6,paper,c);tag(g,pt[0],pt[1]-18,String(i+1)+' '+(p.c?'':i===0||i===4?'A/B':i%2?'B':'A'),c);house(g,pt[0]+15,pt[1]+18,17,15);const waiting=p.riders.filter(r=>r.from===i&&r.start<=t&&r.board>t);waiting.forEach((r,k)=>person(g,pt[0]+k*4,pt[1]+14));}
 p.runs.filter(b=>b.start<=t&&b.end>t).forEach(b=>{const pos=atMotion(b.route,t,circleStop(0)).pos;vehicle(g,pos,b.kind?rust:teal,'bus');txt(g,pos[0],pos[1]-17,p.c?L('全站','All'):(b.kind?'B':'A'),10,ink,'center');});
 for(let i=0;i<12;i++)tree(g,213+(i*19)%107,125+(i*17)%80,5);tag(g,270,171,L('中央公园','Central park'),teal);dot(g,...s.focus,10,'rgba(251,200,112,.18)',gold);}
});
function diffusion(d,choice){const random=seeded(d.seed),rows=[],delta=d.dt;let z=d.initial.slice(),cost=0;
 for(let k=0;k<=d.steps;k++){const u=z.map((v,i)=>!choice&&v>(i?2:2.5)?d.upper:0);rows.push({z:z.slice(),u,cost});
 const a=gauss(random),b=gauss(random),s=Math.sqrt(2*delta);
 const raw=z[0]-u[0]*delta+s*a,reflection=Math.max(0,-raw);
 const next=Math.max(0,z[1]-u[1]*delta+s*(-.5*a+Math.sqrt(.75)*b)-d.routing*reflection);
 cost+=Math.exp(-d.discount*k*delta)*delta*sum(z.map((v,i)=>v*d.holding[i]+u[i]*d.controlCost[i]));z=[Math.max(0,raw),next];}
 return {d,rows,horizon:d.dt*d.steps,milestones:[0,6,14].map(t=>[L('查看负荷 ','Inspect workload at ')+t,t])};}
spec('S3006',{title:['双缓冲区的拥堵控制','Admission gates at a two-buffer sorting line'],follow:['观察负荷较高的工位','Inspect busier buffer'],
 scope:['分拣站是二维反射扩散网络的物理示意，缓冲区内堆叠高度表示连续负荷。固定布朗增量按时间步推进，用前馈反射保持两个状态非负。比较有限样本折现费用。','The sorting hall visualizes continuous workloads in a two-buffer reflected diffusion. Fixed correlated Brownian increments and feedforward reflection keep both states nonnegative. Costs are discounted over this finite trace.'],
 action:['切换外部附加流量的准入策略。当缓冲区拥堵，限流会减少后续积压并产生控制费用。','Switch admission policies for the optional arrivals. Restriction trims subsequent workload and incurs a control cost.'],choices:[['拥堵时限制准入','Throttle above threshold'],['始终接收附加流量','Always admit']],build:diffusion,
 frame(p,t){const k=Math.min(p.d.steps,Math.floor(t/p.d.dt)),a=clamp(t/p.d.dt-k),r=p.rows[k],n=p.rows[Math.min(k+1,p.d.steps)],z=r.z.map((v,i)=>mix(v,n.z[i],a));
 return {focus:z[0]>z[1]?[168,169]:[361,169],z,u:r.u,clock:L('扩散时间 ','Diffusion time ')+round(t),metrics:[m('上游负荷','Upstream workload',round(z[0],2)),m('下游负荷','Downstream workload',round(z[1],2)),m('折现累计成本','Discounted cost',round(mix(r.cost,n.cost,a),2))]};},
 render(g,s,t){floor(g);fill(g,23,44,501,237,'#cfcdba');fill(g,27,47,493,228,'#eae4cf');line(g,[[44,214],[506,214]],'#8a9690',18);line(g,[[44,214],[506,214]],'#c6c7ae',12);
 for(let i=0;i<2;i++){const x=148+i*207;line(g,[[x-64,96],[x-64,214],[x-8,214]],'#7f9189',12);const closed=s.u[i]>0;const barY=closed?144:120;line(g,[[x-76,144],[x-55,barY]],closed?rust:teal,4);dot(g,x-76,144,3,ink);
 fill(g,x-13,101,74,81,'#d1dacf');fill(g,x-9,105,66,73,'#edf1de');const level=clamp(s.z[i]/10)*70;
 fill(g,x-9,178-level,66,level,i?gold:teal);for(let j=0;j<6;j++)line(g,[[x+49,176-j*13],[x+56,176-j*13]],'#788b80',1);
 tag(g,x+21,82,i?L('复核缓冲区','Inspection buffer'):L('收件缓冲区','Intake buffer'));tag(g,x-65,63,closed?L('限流','Restricted'):L('放行','Admit'),closed?rust:teal);
 txt(g,x+24,191,round(s.z[i],2),13,ink,'center');}
 for(let i=0;i<11;i++){const x=49+i*42+((t*7)%24);line(g,[[x,211],[x+4,214],[x,217]],'#788b81',1.5);}tag(g,275,254,L('工位间输送方向','Feedforward routing'),navy);}
});
function inventory(d,c){let stock=d.start,cost=0;const orders=[],rows=[];
 for(let k=0;k<=d.increments.length;k++){
 const now=orders.filter(o=>o.due===k),arrived=sum(now.map(o=>o.qty));stock+=arrived;
 if(k>0)stock+=d.increments[k-1];const removed=Math.max(0,stock-d.high);stock-=removed;
 const pipeline=sum(orders.filter(o=>o.due>k).map(o=>o.qty));let qty=Math.max(0,d.low-(stock+(c?0:pipeline)));if(k===d.increments.length)qty=0;
 if(qty)orders.push({at:k,due:k+d.lag,qty});
 cost+=Math.exp(-d.discount*k)*(Math.max(stock,0)*d.h+Math.max(-stock,0)*d.b+qty*d.up+removed*d.down);
 rows.push({stock,cost,qty,removed,arrived});}
 return {d,c,rows,orders,horizon:d.increments.length,milestones:orders.slice(0,3).map(o=>[L('抵达 · ','Arrival · ')+o.qty+' u',o.due])};}
spec('S3007',{title:['到货有时滞的库存调节','Replenishment with a four-period delivery lead'],follow:['跟随在途补货','Follow an inbound order'],
 scope:['固定的有正负变化的库存扰动路径近似原模型，补货四期后抵达，超上限的库存可立即移出。按期计持有、缺货、补入和移出费用，不估计原无限期最优值。','A fixed signed inventory disturbance path approximates the original model. Orders arrive four periods later; surplus can be removed immediately. Discounted costs include holding, shortage and both adjustment directions.'],
 action:['比较按“现货加在途”订货与仅看现货。跟踪同一订单从供应商到货架。','Order against on-hand stock plus pipeline, or use on-hand alone. Follow each order from the supplier to the receiving rack.'],
 choices:[['计入在途订单','Count the pipeline'],['只看现货数量','Ignore the pipeline']],build:inventory,
 frame(p,t){const k=Math.min(p.rows.length-1,Math.floor(t)),r=p.rows[k],active=p.orders.filter(o=>o.at<=t&&o.due>t),first=active[0],focus=first?pathPoint([[97,158],[175,204],[314,204],[404,157]],(t-first.at)/(first.due-first.at)):[416,155];
 return {focus,r,active,clock:L('第 ','Period ')+k,metrics:[m('净库存','Net inventory',r.stock+' u'),m('在途补货','On order',sum(active.map(o=>o.qty))+' u'),m('折现总成本','Discounted cost',round(r.cost,2))]};},
 render(g,s,t){ground(g);const route=[[97,158],[175,204],[314,204],[404,157]];road(g,route);line(g,route,teal,1.8,[5,3]);warehouse(g,51,109,81);warehouse(g,371,106,90);tag(g,86,88,L('上游供应商','Supplier'));tag(g,416,85,L('收货库','Receiving depot'));for(const [i,o] of s.active.entries()){const p=pathPoint(route,(t-o.at)/(o.due-o.at));vehicle(g,p,i%2?rust:teal,'van');tag(g,p[0],p[1]-23,'+'+o.qty+' u',teal);}
 fill(g,313,242,196,60,'#ede5d2');rack(g,335,278,Math.max(0,s.r.stock),gold);txt(g,320,250,L('货架','Stock rack'),10);
 const backlog=Math.max(0,-s.r.stock);for(let j=0;j<backlog;j++)person(g,444+j%6*7,279-Math.floor(j/6)*12);txt(g,439,251,L('待交付','Backlog'),10);
 if(s.r.arrived)tag(g,417,177,'+'+s.r.arrived+' u',teal);if(s.r.removed)tag(g,419,196,'−'+s.r.removed+' u',rust);}
});
const distort=u=>u<=.5?2*u-2*u*u:1-2*u+2*u*u;
function pairing(d,c){const n=d.bins,perm=Array.from({length:n},(_,i)=>i);
 function score(v){const costs=v.map((j,i)=>(i+j+1)/n).sort((a,b)=>a-b);let last=0,val=0;for(let i=0;i<n;i++){val+=(costs[i]-last)*distort((n-i)/n);last=costs[i];}return val;}
 let best=perm.slice(),value=score(best);function visit(k){if(k===n){const v=score(perm);if(v<value-1e-10){value=v;best=perm.slice();}return;}for(let j=k;j<n;j++){[perm[k],perm[j]]=[perm[j],perm[k]];visit(k+1);[perm[k],perm[j]]=[perm[j],perm[k]];}}
 if(!c)visit(0);return {n,best,value,horizon:n,milestones:[0,3,7].map(i=>[L('配对 ','Pair ')+(i+1),i])};}
spec('S3008',{title:['风险权重下的分位数配对','Pairing two marginals under distorted risk'],follow:['跟随概率质量','Follow a mass transfer'],
 scope:['将两个均匀边缘各取八个等质量中点，仅允许一一配对。枚举40320种排列，最小化该离散问题的扭曲期望。每条带携带1/8的质量。','Two uniform marginals are represented by eight equally weighted midpoints. Enumerating all 40,320 permutations minimizes distorted expectation over these one-to-one couplings. Each ribbon carries 1/8 of the mass.'],
 action:['对比两种配对，观察每次配对的总成本及尾部权重。','Choose a coupling and trace each pair to its sum and the portfolio of tail weights.'],choices:[['枚举最优配对','Best discrete pairing'],['同分位配对','Match equal ranks']],build:pairing,
 frame(p,t){const k=Math.min(p.n-1,Math.floor(t)),a=clamp(t-k),y=i=>76+i*23,focus=lerp([75,y(k)],[255,y(p.best[k])],a);return {focus,k,a,clock:L('配对 ','Matching ')+(k+1)+' / '+p.n,metrics:[m('边缘质量','Mass per rank','1/'+p.n),m('当前配对成本','Current sum',round((k+p.best[k]+1)/p.n,3)),m('方案扭曲期望','Plan distorted expectation',round(p.value,4))]};},
 render(g,s){const p=s.plan;fill(g,0,0,548,340,'#e9e7da');txt(g,66,48,L('边缘 X','Marginal X'),12);txt(g,211,48,L('边缘 Y','Marginal Y'),12);
 const y=i=>76+i*23;for(let i=0;i<p.n;i++){const j=p.best[i],color=i===s.k?rust:i<s.k?teal:'#bfc5b9';g.beginPath();g.moveTo(75,y(i));g.bezierCurveTo(146,y(i),184,y(j),255,y(j));g.strokeStyle=color;g.lineWidth=i===s.k?6:3;g.stroke();dot(g,75,y(i),4,color);dot(g,255,y(i),4,navy);txt(g,62,y(i),round((i+.5)/p.n,2),9,ink,'right');txt(g,267,y(i),round((i+.5)/p.n,2),9);}
 const b=s.a,a=1-b;dot(g,a**3*75+3*a*a*b*146+3*a*b*b*184+b**3*255,(a**3+3*a*a*b)*y(s.k)+(3*a*b*b+b**3)*y(p.best[s.k]),6,'#f7daa0',rust);
 const x=331,top=83,w=179,h=135;chart(g,x,top,w,h);txt(g,x,53,L('扭曲后的尾部质量','Distorted tail mass'),12);
 const costs=p.best.map((v,i)=>(i+v+1)/p.n),pts=[];for(let j=0;j<=80;j++){const z=2*j/80,val=distort(costs.filter(a=>a>z).length/p.n);pts.push([x+j*w/80,top+h*(1-val)]);}
 poly(g,[[x,top+h],...pts,[x+w,top+h]],'#b5d1c3');line(g,pts,teal,2);const xx=x+w*costs[s.k]/2;line(g,[[xx,top],[xx,top+h]],rust,1.6,[3,2]);txt(g,x,top+h+16,'0',10);txt(g,x+w,top+h+16,'2',10,ink,'right');tag(g,420,259,L('面积 = 风险目标值','Area = risk objective'),teal);}
});
const density=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
function integral(a,b,fn){const n=128,step=(b-a)/n;let v=0;for(let i=0;i<=n;i++){const x=a+i*step;v+=(i===0||i===n?1:i%2?4:2)*fn(x);}return v*step/3;}
function bisect(a,b,fn,target){for(let j=0;j<46;j++){const x=(a+b)/2;if(fn(x)>target)b=x;else a=x;}return (a+b)/2;}
function riskDemo(d,c){const pdf=x=>density((x-d.mu)/d.sigma)/d.sigma;
 const a=bisect(d.mu-5*d.sigma,d.mu+5*d.sigma,x=>integral(d.mu-8*d.sigma,x,pdf),1-d.alpha);
 const budget=d.budgets[c],cost=q=>integral(a,q,x=>(q-x)*pdf(x)),q=bisect(a,a+8*d.sigma,cost,budget);
 return {d,a,q,budget,mass:integral(a,q,pdf),pdf,horizon:1,milestones:[[L('名义损失分布','Nominal law'),0],[L('半程转运','Half transfer'),.5],[L('达到预算','Budget exhausted'),1]]};}
spec('S3009',{title:['风险台上的最坏损失分布','Stress-testing the portfolio loss distribution'],follow:['跟随尾部概率','Follow tail mass'],
 scope:['固定标准正态组合损失、尾概率0.10。数值解标量积分方程求给定一阶Wasserstein预算下的最坏VaR，再将名义分位点与极值之间的质量逐步移到极值。','Standard-normal portfolio losses and tail probability 0.10 are fixed. A scalar integral equation yields the worst VaR for the selected 1-Wasserstein budget. Mass between the nominal quantile and worst-case boundary is transported to that boundary.'],
 action:['改变运输预算，看损失分布尾部需要移动多远。','Change the ambiguity budget. The distance and mass transferred determine the attainable risk boundary.'],choices:[['较大压力预算','Larger stress budget'],['较小压力预算','Smaller stress budget']],build:riskDemo,
 frame(p,t){const a=mix(p.a,p.q,t);return {focus:[44+(a+3.4)*459/7,170],a,clock:L('转运进度 ','Transport ')+Math.round(t*100)+'%',metrics:[m('名义VaR','Nominal VaR',round(p.a,3)),m('当前VaR','Current VaR',round(a,3)),m('已用运输预算','Transport budget spent',round(t*p.budget,4)+' / '+p.budget)]};},
 render(g,s,t){const p=s.plan;fill(g,0,0,548,340,'#e1e5da');const left=44,top=72,w=459,h=131,X=v=>left+(v+3.4)/7*w,Y=v=>top+h-h*v/.45;
 chart(g,left,top,w,h);const pts=Array.from({length:121},(_,i)=>{const v=-3.4+i*7/120;return [X(v),Y(p.pdf(v))];});poly(g,[[left,Y(0)],...pts,[left+w,Y(0)]],'#becfc6');line(g,pts,teal,2);for(let i=-3;i<=3;i++)txt(g,X(i),Y(0)+13,i,9,ink,'center');
 const strip=Array.from({length:36},(_,i)=>{const v=mix(p.a,p.q,i/35);return [X(v),Y(p.pdf(v))];});poly(g,[[X(p.a),Y(0)],...strip,[X(p.q),Y(0)]],'#dda968');line(g,[[X(p.q),top+13],[X(p.q),279]],rust,1.6,[4,3]);tag(g,X(p.q),top-13,'q* = '+round(p.q,2),rust);txt(g,44,36,L('名义组合损失密度','Nominal portfolio loss density'),14);
 line(g,[[X(p.a),262],[X(p.q),262]],'#bdc7ba',8);for(let i=0;i<21;i++){const origin=mix(p.a,p.q,(i+.5)/21);dot(g,X(mix(origin,p.q,t)),257-(i%5)*6*(t*.8+.2),2.8,teal);}
 tag(g,153,259,L('尾部运输','Tail transport'),navy);txt(g,279,303,L('损失单位','Loss units'),10,ink,'center');}
});
function stopping(d,c){let stop=d.price.length-1;for(let k=0;k<stop;k++)if(d.price[k]<=d.thresholds[c]){stop=k;break;}const discounts=[1];for(let k=1;k<d.price.length;k++)discounts.push(discounts.at(-1)*Math.exp(-d.rates[k-1]/12));
 return {d,stop,discounts,rule:d.thresholds[c],horizon:d.price.length-1,milestones:[[L('签发合约','Contract opens'),0],[L('执行行权','Exercise executed'),stop],[L('到期结算','Maturity'),d.price.length-1]]};}
spec('S3010',{title:['看跌期权的停止决策','When to exercise an American put'],follow:['观察行权关口','Follow the exercise decision'],
 scope:['在构造的十二期股价、利率和波动率路径上比较两个仅使用当期股价的可行停止规则。按过去短率逐期折现，首次行权后关闭合约。结果为单路径收益。','Two admissible spot-threshold rules use current quotes on a constructed twelve-period stock, short-rate and volatility path. Past short rates determine discounting. The contract closes on first exercise; payoffs refer to this path.'],
 action:['选择触发价。在首次满足条件的观察日锁定收益，比较等待的代价。','Choose an exercise trigger. The first qualifying observation locks cash; compare the payoff from waiting.'],choices:[['股价≤91时行权','Exercise at or below $91'],['股价≤87时行权','Exercise at or below $87']],build:stopping,
 frame(p,t){const k=Math.min(p.d.price.length-1,Math.floor(t)),settled=k>=p.stop,x=settled?p.stop:k;return {focus:[55+x*35,65+(104-p.d.price[x])*6],k,settled,clock:L('观察月 ','Observation month ')+k,metrics:[m('已观测现价','Observed spot','$'+p.d.price[k]),m('短率 / 波动率','Short rate / volatility',round(100*p.d.rates[k])+'% / '+round(100*p.d.vol[k])+'%'),m('已锁定折现收益','Discounted cash locked',settled?'$'+round(p.discounts[p.stop]*Math.max(0,p.d.strike-p.d.price[p.stop]),2):'—')]};},
 render(g,s,t){const p=s.plan,{d}=p;fill(g,0,0,548,340,'#e4e4d9');const x=i=>55+i*35,y=v=>65+(104-v)*6;chart(g,55,63,420,143);
 txt(g,55,36,L('交易观察窗','Exercise desk'),15);const ty=y(p.rule);line(g,[[55,ty],[477,ty]],rust,1.2,[4,3]);tag(g,454,ty-13,'$'+p.rule,rust);
 const pts=d.price.slice(0,s.k+1).map((v,i)=>[x(i),y(v)]);line(g,pts,teal,2.6);pts.forEach(([a,b],i)=>dot(g,a,b,2.8,i===p.stop?rust:teal));if(s.settled){const a=x(p.stop),b=y(d.price[p.stop]);dot(g,a,b,7,'#f8ce83',rust);tag(g,a,b+24,L('已行权','Exercised'),rust);}
 line(g,[[x(t),63],[x(t),204]],navy,1,[2,4]);txt(g,58,219,'0',9);txt(g,475,219,L('12月','12 mo'),9,ink,'right');
 fill(g,55,241,420,55,s.settled?'#c9dacc':'#f7edda');txt(g,69,255,'PUT  •  K = $'+d.strike,11,navy);txt(g,69,277,s.settled?L('已平仓 · 现金锁定','Contract closed · cash locked'):L('在持 · 可继续等待','Open position · may continue'),13,ink);txt(g,460,269,s.settled?('$'+round(p.discounts[p.stop]*(d.strike-d.price[p.stop]),2)):L('进行中','LIVE'),18,s.settled?teal:rust,'right');}
});
})();
