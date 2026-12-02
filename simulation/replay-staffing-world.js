/* P0524. View of an aggregate call center, driven by the archived CTMC path.
   Each bank of desks represents a skill pool. Illuminated seats sample the fraction in service. */
(() => {
'use strict';
const en=document.documentElement.lang.startsWith('en');
const say=(zh,eng)=>en?eng:zh;
const ink='#243740',floor='#d9d5ba',dark='#20393f',cream='#fff6dc';
const tones=['#197777','#b6652e','#76558c','#4d7346'], muted=['#95b8b0','#dcb693','#b6a5c3','#a6b69a'];
const letters='ABCD', fmt=(v,d=1)=>Number(v).toLocaleString(en?'en':'zh-CN',{maximumFractionDigits:d});
function rect(c,x,y,w,h,fill,r=0){
 c.fillStyle=fill;if(!r){c.fillRect(x,y,w,h);return;}
 c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function stroke(c,points,color,width=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
}
function shape(c,points,color){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
}
function ellipse(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fillStyle=color;c.fill();
}
function label(c,str,x,y,size,color=ink,weight=550,align='left',width){
 c.fillStyle=color;c.font=weight+' '+size+'px system-ui,"Microsoft YaHei",sans-serif';
 c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y,width);
}
function workstation(c,x,y,k,kind,seat,pulse){
 c.save();c.translate(x,y);c.scale(k,k);
 const accent=kind<0?'#9ba7a3':tones[kind], busy=kind>=0;
 const skin=['#bb896a','#d4a184','#94684d','#d9b096'][seat%4];
 ellipse(c,5,23,35,7,'#aeae97');
 // Two perspective desk edges and keyboard, with monitors oriented toward the agent.
 stroke(c,[[-18,4],[-18,21]],'#77786b',3);stroke(c,[[38,5],[38,20]],'#74776e',3);
 shape(c,[[-25,1],[-7,-9],[46,-4],[28,7]],'#e5be85');shape(c,[[-25,1],[28,7],[28,11],[-25,5]],'#b68e62');
 shape(c,[[28,7],[46,-4],[46,0],[28,11]],'#997e5c');
 stroke(c,[[22,-3],[22,-12]],ink,3);
 shape(c,[[5,-31],[38,-27],[38,-7],[5,-11]],'#314951');shape(c,[[8,-28],[35,-25],[35,-10],[8,-13]],busy?'#bce2d8':'#758b8b');
 if(busy){for(let j=0;j<3;j++)stroke(c,[[12,-23+3*j],[17+((seat+2*j)%9),-22+3*j]],accent,1.2);}
 shape(c,[[1,-2],[17,-1],[11,2],[-5,1]],'#7b8580');
 stroke(c,[[-11,13],[-8,21],[-1,23]],'#465559',4);stroke(c,[[-19,11],[-17,19],[-15,22]],'#48575b',4);
 ellipse(c,-19,12,11,4,'#596a68');stroke(c,[[-19,13],[-19,19],[-26,23]],'#536460',2);
 stroke(c,[[-19,19],[-14,23]],'#536460',2);
 rect(c,-30,-6,18,18,'#657b78',5);
 rect(c,-25,-11,17,21,busy?accent:'#84938b',6);
 const nod=busy?Math.sin(pulse+seat)*.7:0;
 ellipse(c,-16,-18+nod,7,8.3,skin);ellipse(c,-17,-22+nod,7.3,4.8,['#514036','#393a36','#695041'][seat%3]);
 stroke(c,[[-22,-17+nod],[-22,-22+nod],[-17,-26+nod],[-12,-24+nod],[-9,-19+nod]],'#263e45',2);
 rect(c,-12,-19+nod,4,6,'#243b41',2);stroke(c,[[-9,-15+nod],[-6,-12+nod],[-10,-12+nod]],'#293c40',1);
 stroke(c,[[-12,-4],[-6,0],[3,Math.sin(pulse)*1.3]],skin,3.2);
 c.restore();
}
function plant(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);ellipse(c,2,8,15,4,'#a9a995');shape(c,[[-8,-1],[9,-1],[6,9],[-5,9]],'#a77954');
 for(let i=0;i<8;i++){const a=i*2.25;const dx=Math.cos(a)*16,dy=-14-Math.sin(a)*7;
  stroke(c,[[0,0],[dx,dy]],'#627755',1.4);c.save();c.translate(dx,dy);c.rotate(a);ellipse(c,0,0,6,2.5,i%2?'#5f7c64':'#7a9271');c.restore();}
 c.restore();
}
function interior(c){
 const sky=c.createLinearGradient(0,0,0,148);sky.addColorStop(0,'#92b9c1');sky.addColorStop(1,'#f6e9c9');
 rect(c,0,0,830,461,floor);rect(c,0,0,830,119,'#d9d4bd');
 for(let i=0;i<7;i++){const x=10+i*120;rect(c,x,13,111,82,'#586f71');rect(c,x+4,17,103,74,sky);
   for(let j=0;j<5;j++){const h=12+(i*23+j*13)%29;rect(c,x+5+j*21,90-h,18,h,['#9cadaa','#aeb7ab','#c0c1af'][j%3]);}
   rect(c,x+53,16,3,77,'#788781');rect(c,x,94,113,5,'#b2a489');
 }
 rect(c,0,107,830,8,'#a1977c');rect(c,0,115,830,4,'#8e9582');
 for(let j=0;j<8;j++){const y=122+j*44;stroke(c,[[0,y],[830,y]],'#c3c3ac',1);}
 for(let i=-2;i<11;i++)stroke(c,[[i*103+62,119],[i*120-22,460]],'#c6c5af',1);
 // Sunlit window bays and a central aisle.
 for(let i=0;i<6;i++)shape(c,[[i*130+15,120],[i*130+93,120],[i*130+39,171],[i*130-45,171]],'#eae0bd');
 rect(c,405,131,9,306,'#c4c2a8');plant(c,16,119,.85);plant(c,808,119,.9);plant(c,405,445,.9);
}
const desks=[[0,0],[55,0],[110,0],[165,0],[220,0],[4,46],[59,46],[114,46],[169,46],[224,46]];
function bank(c,g,st,now){
 const x=20+(g%2)*411,y=158+Math.floor(g/2)*145;
 const cap=st.cap[g],busy=st.byPool[g].reduce((v,a)=>v+a[1],0);
 rect(c,x+3,y+13,378,103,'#bcbca5',8);rect(c,x,y+10,378,103,['#ccd7c7','#d9ccba','#cfc9d4','#cbd4bd'][g],8);
 rect(c,x+8,y+5,157,24,'#365051',5);label(c,say('坐席组 ','Pool ')+(g+1)+'  ·  '+st.skills[g],x+15,y+17,14,cream,640);
 label(c,fmt(busy)+' / '+fmt(cap),x+365,y+18,15,ink,650,'right');
 const seats=Math.max(1,Math.min(10,Math.ceil(cap/7)));
 // Desk banks are installed in proportion to the actual staffing capacity.
 if(seats<=2){
  rect(c,x+163,y+42,144,12,'#9d947b',2);
  stroke(c,[[x+169,y+53],[x+169,y+74]],'#747e72',3);stroke(c,[[x+299,y+53],[x+299,y+74]],'#747e72',3);
  for(let j=0;j<8;j++)rect(c,x+175+j*10,y+24+((j*3)%9),7,18-((j*3)%9),muted[j%4],1);
  plant(c,x+320,y+93,.8);
 }
 desks.slice(0,seats).forEach(([dx,dy],i)=>{
  const column=i%5, seatOrder=(i+g)%seats, mass=cap*(seatOrder+.5)/seats;
  let sum=0,kind=-1;for(const [cls,n] of st.byPool[g]){sum+=n;if(mass<sum){kind=cls;break;}}
  workstation(c,x+46+dx*1.27,y+60+dy*.95,.80+(dy?0.04:0),kind,10*g+i,now*3+column);
 });
}
function queueBoard(c,x,y,w,h,s){
 rect(c,x,y,w,h,'#253e43',7);
 label(c,say('呼入等候台','Incoming calls'),x+18,y+24,21,cream,650);
 label(c,say('业务    等候量','Class   ·   In queue'),x+18,y+52,13,'#c5d6c8');
 for(let i=0;i<4;i++){
  const yy=y+82+i*47;
  ellipse(c,x+29,yy,11,11,muted[i]);label(c,letters[i],x+29,yy,13,'#142f38',700,'center');
  rect(c,x+53,yy-3,w-127,6,'#526368',2);
  const frac=Math.max(0,Math.min(1,s.queue[i]/s.queueMax));
  if(frac>0)rect(c,x+53,yy-3,(w-127)*frac,6,muted[i],2);
  label(c,fmt(s.queue[i]),x+w-15,yy,18,cream,650,'right');
 }
 stroke(c,[[x+16,y+257],[x+w-16,y+257]],'#5c716f');
 label(c,say('已接完','Completed'),x+18,y+286,15,'#d1ded0');label(c,fmt(s.done,0),x+w-16,y+285,22,cream,700,'right');
 label(c,say('已弃呼','Abandoned'),x+18,y+322,15,'#d1ded0');label(c,fmt(s.lost,0),x+w-16,y+321,22,'#ffc4a5',700,'right');
 label(c,say('班次成本与弃呼损失','Staffing + loss to date'),x+18,y+372,15,'#d1ded0');
 label(c,fmt(s.cost,2),x+18,y+409,30,cream,680);
}
function describe(e){
 if(!e)return say('开班，四组坐席按方案入席。','Shift opens. Four skill pools take their stations.');
 const [,kind,cls,pool]=e,name=letters[cls];
 if(kind===0){if(pool>=0)return en?'Class '+name+' arrives. Pool '+(pool+1)+' increases its allocation.':name+' 类来电到达，坐席组 '+(pool+1)+' 增加了这一类的服务份额。';
 return en?'Class '+name+' arrives. No new service capacity is assigned to this class.':name+' 类来电到达，这一类的服务份额没有增加。';}
 if(kind===1)return en?'A class '+name+' call completes service. The dispatcher reallocates the available capacity.':name+' 类业务完成一次服务，调度随即重新分配可用坐席。';
 return en?'A waiting class '+name+' caller hangs up. Its class penalty is added.':name+' 类一位等待者挂断，本班次按该类的权重计入弃呼损失。';
}
function paint(canvas,s,view){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,compact=w/h<1.38;
 const W=compact?830:1160,H=compact?635:558,k=Math.min(w/W,h/H);
 c.setTransform(1,0,0,1,0,0);rect(c,0,0,w,h,'#eee8d7');c.setTransform(k,0,0,k,(w-k*W)/2,(h-k*H)/2);
 c.save();c.beginPath();c.rect(0,0,830,461);c.clip();
 if(view===0){const pool=s.event&&s.event[3]>=0?s.event[3]:s.dominant;let cx=pool%2?618:216,cy=pool<2?208:339;
 c.translate(415,230);c.scale(1.52,1.52);c.translate(-Math.max(273,Math.min(557,cx)),-Math.max(151,Math.min(310,cy)));}
 interior(c);for(let g=0;g<4;g++)bank(c,g,s,s.time);c.restore();
 if(!compact)queueBoard(c,850,9,300,443,s);
 else{
  rect(c,0,461,W,80,dark);
  for(let i=0;i<4;i++){const x=15+i*201;label(c,say('队列 ','Queue ')+letters[i],x,480,18,'#dce7db');label(c,fmt(s.queue[i]),x,513,25,cream,650);}
 }
 const y=compact?544:465;
 rect(c,0,y,W,90,'#ede5d0');rect(c,0,y,5,88,s.event?tones[s.event[2]]:'#71877b');
 label(c,say('现场事件选读','Event spotlight')+'   ·   t = '+fmt(s.event?.[0]??0,2),18,y+22,16,'#48635a',650);
 label(c,describe(s.event),18,y+56,compact?20:22,ink,600,'left',W-36);
}
function register(){
 const pack=window.ORTOPIA_FIELD_CASES?.P0524;if(!pack)return;
 const staff=pack.lab.staff;
 const series=staff.log.map(run=>{let done=0,lost=0,loss=0;return run.map(e=>{
  if(e[1]===1)done++;else if(e[1]===2){lost++;loss+=staff.lossRates[e[2]];}
  return [done,lost,loss];});});
 const spotlights=staff.log.map(run=>{
  const hits=[run[0],run.find(e=>e[1]===2)];let last=0;
  for(let start=4;start<120;start+=4){
   while(last<run.length&&run[last][0]<start)last++;
   const kind=Math.floor(start/4)%3;
   const chunk=run.slice(last,last+40).filter(e=>e[0]<start+2);
   const e=chunk.find(e=>e[1]===kind && (kind!==0||e[3]>=0))||chunk[0];
   if(e)hits.push(e);
  }
  return hits.filter(Boolean).sort((a,b)=>a[0]-b[0]);
 });
 const queueMax=Math.max(1,...staff.frames.flatMap(run=>run.flatMap(f=>f[1])));
 const skills=staff.capacities[0].map((_,g)=>staff.activities.filter(a=>a[1]===g).map(a=>letters[a[0]]).join('/'));
 function frame(data,choice,fraction){
  const time=fraction*120,events=staff.log[choice];let lo=0,hi=events.length;
  while(lo<hi){let mid=(lo+hi)>>1;if(events[mid][0]<=time)lo=mid+1;else hi=mid;}
  const event=spotlights[choice].findLast(e=>e[0]<=time),[done,lost,loss]=series[choice][lo-1]||[0,0,0],cap=staff.capacities[choice];
  const [,queue,alloc]=staff.frames[choice][Math.min(60,Math.floor(time/2+1e-9))];
  const byPool=cap.map((_,g)=>staff.activities.flatMap(([a,b],j)=>b===g?[[a,alloc[j]]]:[]));
  const dominant=byPool.map((edges,g)=>edges.reduce((v,a)=>v+a[1],0)/Math.max(1,cap[g])).reduce((best,v,g,all)=>v>all[best]?g:best,0);
  const wages=cap.reduce((v,n,g)=>v+n*staff.staffRates[g],0);
  return {queue,cap,byPool,dominant,done,lost,cost:wages+loss,time,event,skills,queueMax,
   clock:'t = '+fmt(time)+' / 120',
   metrics:[[say('排班成本','Staffing cost'),fmt(wages,2)],[say('加权弃呼损失','Abandonment loss'),fmt(loss,2)],[say('本路径累计成本','Path cost to date'),fmt(wages+loss,2)],[say('已完成通话','Completed calls'),done]]};
 }
 const scope=say('桌位代表技能组的连续服务份额，颜色标示业务 A–D。等候量和占用每两单位模型时间采样，台账逐事件更新。','Desks sample each pool’s fractional capacity. Colors represent call classes A–D. Queues and occupancy are sampled every two model-time units. The ledger updates at each event. ');
 return {title:pack.title,batch:null,action:say('切换班前排班和接听优先级，看哪些业务排队、哪一组有资格接听，以及等待过久的代价。','Switch the pre-shift staffing and dispatch rule. Follow eligible pools, waiting calls and the cost of abandonment.'),scope:scope+' '+pack.lab.notes,
  choices:pack.lab.cases,views:[say('跟随调度','Follow dispatch'),say('场景全景','Panorama of the scene')],duration:65,frame,
  chapters:(data,i)=>{const ev=staff.log[i];const loss=ev.find(a=>a[1]===2);const peak=staff.frames[i].reduce((a,b)=>a[1].reduce((v,n)=>v+n,0)>=b[1].reduce((v,n)=>v+n,0)?a:b);return [
   {label:say('首个弃呼','First abandonment'),at:loss[0]/120},{label:say('队列高峰','Peak sampled queue'),at:peak[0]/120},{label:say('班末结算','Shift totals'),at:1}];},
  draw:(canvas,state,data,choice,f,view)=>paint(canvas,state,view)};
}
Object.defineProperty(window.ORTOPIA_LABS,'P0524',{get:register});
})();
