/* Medium I001: wait-sensitive service, performance suspension and continued effort.
   The three sets of constants are taken from the input and reference-policy
   blobs pinned in their respective field-scene records. Model time is never
   advanced by a rendering frame: the same event time always gives the same state. */
(() => {
'use strict';
const en = document.documentElement.lang.startsWith('en');
const say = (zh, english) => en ? english : zh;
const fixed = (n, digits=2) => n.toFixed(digits);
const clip = (n, lo=0, hi=1) => Math.max(lo, Math.min(hi,n));
const lerp = (a,b,f) => a+(b-a)*clip(f);
const cream='#fff2d5', ink='#20383c', brass='#e2af65';
function box(c,x,y,w,h,color,r=0) {
  c.fillStyle=color;
  if(!r){c.fillRect(x,y,w,h); return;}
  c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
}
function oval(c,x,y,rx,ry,color) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fillStyle=color; c.fill();
}
function line(c,points,color,width=2) {
  c.beginPath(); points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=color; c.lineWidth=width; c.lineCap='round'; c.lineJoin='round'; c.stroke();
}
function poly(c,points,color) {
  c.beginPath(); points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath(); c.fillStyle=color; c.fill();
}
function txt(c,text,x,y,size,color=ink,align='center',weight=650) {
  c.fillStyle=color; c.font=weight+' '+size+'px system-ui, "Microsoft YaHei", sans-serif';
  c.textAlign=align; c.textBaseline='middle'; c.fillText(text,x,y);
}
function grad(c,x,y,xx,yy,a,b) {
  const g=c.createLinearGradient(x,y,xx,yy); g.addColorStop(0,a); g.addColorStop(1,b); return g;
}
function route(points,f) {
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d=clip(f)*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]||i===lengths.length-1) return [lerp(points[i][0],points[i+1][0],d/lengths[i]),lerp(points[i][1],points[i+1][1],d/lengths[i])];
    d-=lengths[i];
  }
}
function person(c,x,y,shirt,skin,walk=0,working=false) {
  c.save();c.translate(x,y);c.scale(1.52,1.52);x=0;y=0;
  const swing=Math.sin(walk)*5;
  oval(c,x+2,y+2,16,4,'#24363835');
  line(c,[[x-4,y-23],[x-5-swing,y-12],[x-5-swing*.8,y]],'#34454b',5);
  line(c,[[x+3,y-23],[x+5+swing,y-11],[x+4+swing,y]],'#495256',5);
  line(c,[[x-6-swing*.8,y],[x-2-swing*.8,y]],'#29383d',4);
  line(c,[[x+3+swing,y],[x+9+swing,y]],'#29383d',4);
  poly(c,[[x-7,y-43],[x+5,y-43],[x+9,y-23],[x-9,y-23]],shirt);
  poly(c,[[x-5,y-42],[x-1,y-39],[x+2,y-43]],'#eee4cf');
  line(c,[[x+1,y-37],[x+2,y-25]],'#263c3b40',.8);
  line(c,[[x-5,y-39],[x-9,y-29],[x-5-swing,y-24]],shirt,4);
  line(c,[[x+5,y-39],[x+10,y-29],[x+(working?22:10)+swing,y-(working?32:23)]],skin,4);
  box(c,x-3,y-46,6,6,skin); oval(c,x,y-51,7,8,skin);
  oval(c,x-1,y-56,7,4.3,'#513e35'); box(c,x-7,y-55,3,6,'#513e35',1);
  oval(c,x+5,y-50,1,1,'#44352e');
  c.restore();
}
function windowBay(c,x,y,w,h,night=false) {
  box(c,x,y,w,h,'#526768'); box(c,x+4,y+4,w-8,h-8,grad(c,x,y,x,y+h,night?'#3f566d':'#a6c7c7',night?'#a79085':'#f0dbaf'));
  for(let i=0;i<9;i++){
    const bw=(w-10)/9,bh=h*(.15+(i*7%13)/42);
    box(c,x+5+i*bw,y+h-4-bh,bw-1,bh,night?'#515969':'#97a9a2');
    if(night && i%2===0)box(c,x+8+i*bw,y+h-2-bh+4,3,2,'#f0c881');
  }
  box(c,x+w*.53,y+3,3,h-6,'#586a68'); box(c,x-2,y+h,w+4,4,'#746f5c');
}
function floor(c,wall,floorLight,floorDark) {
  box(c,0,0,900,214,wall); box(c,0,207,900,9,'#645b53');
  box(c,0,216,900,174,grad(c,0,216,0,390,floorLight,floorDark));
  for(let j=0;j<5;j++)line(c,[[0,223+31*j],[900,223+31*j]],'#654f471a',1);
  for(let x=-150;x<1100;x+=70)line(c,[[x,215],[x*1.22-90,390]],'#654f471a',1);
}
function sign(c,text,x,y,w,bg,fg=cream) {box(c,x,y,w,23,bg,4);txt(c,text,x+w/2,y+12,12,fg);}
function kiosk(c,x,y,val,unit) {
  box(c,x-5,y-4,10,25,'#53625e');box(c,x-21,y+17,42,4,'#50605b',2);
  box(c,x-31,y-51,62,49,'#dabb86',5);box(c,x-26,y-45,52,37,'#284740',3);
  txt(c,val,x,y-31,17,'#f6db96');txt(c,unit,x,y-16,8,'#d3dfc6');
}
// Desktop uses a continuous cross-section. Portrait screens additionally get
// a close view, keeping both the floor plan and the current handoff visible.
function paint(canvas,draw,s,view,focus,bg) {
  const c=canvas.getContext('2d'), W=canvas.width,H=canvas.height;if(!W||!H)return;
  c.setTransform(1,0,0,1,0,0);box(c,0,0,W,H,bg);
  function panel(y,h,worldWidth,center,cy,zoom=false){
    c.save();c.beginPath();c.rect(0,y,W,h);c.clip();
    const scale=zoom?Math.min(W/worldWidth,h/205):Math.min(W/900,h/390);
    const width=W/scale,height=h/scale;
    const x=width>=900?(900-width)/2:clip(center-width/2,0,900-width);
    const top=height>=390?(390-height)/2:clip(cy-height/2,0,390-height);
    c.translate(-x*scale,y-top*scale);c.scale(scale,scale);
    box(c,x,top,width,height,bg);draw(c,s);c.restore();
  }
  if(W/H<1.45 && view===1){
    const split=Math.min(H*.53,W*390/900);panel(0,split,900,450,195);
    box(c,0,split,W,2,'#b3936c');panel(split+2,H-split-2,390,focus[0],focus[1],true);
  }else if(view===0){panel(0,H,540,focus[0],focus[1],true);}
  else panel(0,H,900,450,195);
}
const views = name=>[name,say('场景全景','Panorama')];

// P0509. Subject to the archived busy quote, only an empty booth sells time.
// Booked sample revenue and long-run renewal revenue have different units.
const service={arrivalRate:6/8, utilitySlope:33/8, duration:682201171353/500000000000};
const visits=[0,.32,1.12,1.55,2.4,3.55];
function boothFrame(data,mode,f) {
  const duration=mode?1:service.duration, idlePrice=service.utilitySlope-duration;
  const time=-.26+5.68*f; let available=0;
  const tickets=visits.map((at,id)=>{
    const wait=Math.max(0,available-at),admitted=wait===0;
    if(admitted)available=at+duration;
    return {id:id+1,at,wait,admitted,price:admitted?idlePrice:service.utilitySlope,end:at+(admitted?duration:0)};
  });
  const seen=tickets.filter(p=>time>=p.at), sold=seen.filter(p=>p.admitted);
  const active=sold.find(p=>time<p.end),last=seen.at(-1);
  const photoRevenue=sold.length*duration*idlePrice;
  return {time,tickets,sold,active,last,duration,idlePrice,
    clock:fixed(Math.max(0,time))+' min',
    caption:!last?say('第一位客人走向计价台。单间摄影棚按使用分钟收费。','The first customer approaches the tariff display. One portrait booth sells time by the minute.'):
      !last.admitted?say('顾客 '+last.id+' 看到还需等待 '+fixed(last.wait)+' 分钟；忙时报价 4.125，购买时长为零，转身离开。','Customer '+last.id+' finds '+fixed(last.wait)+' minutes of work ahead. At the busy price of 4.125 they buy zero minutes and leave.'):
      active?say('顾客 '+active.id+' 以每分钟 '+fixed(idlePrice,3)+' 买下 '+fixed(duration,3)+' 分钟；下一位能否入场取决于抵达时摄影棚是否空闲。','Customer '+active.id+' books '+fixed(duration,3)+' minutes at '+fixed(idlePrice,3)+' per minute. The next quote depends on whether the booth has cleared.'):
      say('拍摄结束，摄影棚重新接受空闲报价。','The session is over and the booth offers its idle tariff again.'),
    metrics:[[say('已购服务 / 已到达','Bookings / arrivals'),sold.length+' / '+seen.length],[say('现场累计收入','Receipts on this path'),fixed(photoRevenue,3)],[say('剩余占用（分钟）','Work remaining (min)'),fixed(active?active.end-time:0,3)],[say('长期期望收入 / 分钟','Expected revenue / min'),fixed(idlePrice*duration/(1/service.arrivalRate+duration),6)]]};
}
const walkIn=[[12,291],[88,287],[198,282]],enter=[[198,282],[280,288],[402,286],[500,256]],
  depart=[[500,256],[571,294],[675,303],[801,278],[899,280]],
  bypass=[[198,282],[258,318],[470,338],[720,331],[887,300]];
function boothVisitors(s) {
  return s.tickets.flatMap((p)=>{
    const dt=s.time-p.at;let xy,moving=true;
    if(dt<-.27)return [];
    if(dt<0)xy=route(walkIn,(dt+.27)/.27);
    else if(!p.admitted){if(dt>.72)return [];xy=route(bypass,dt/.72);}
    else if(dt<.22)xy=route(enter,dt/.22);
    else if(s.time<p.end){xy=[500,256];moving=false;}
    else if(s.time<p.end+.39)xy=route(depart,(s.time-p.end)/.39);
    else return [];
    return [{...p,xy,moving}];
  });
}
function boothDraw(c,s) {
  floor(c,'#e9d9b6','#e8d8bd','#bea685');
  windowBay(c,21,35,141,148);windowBay(c,694,29,184,151);
  box(c,0,0,900,16,'#544d46');
  for(const x of [32,693])poly(c,[[x,218],[x+93,218],[x+172,300],[x+69,300]],'#fff3c93c');
  // The framed prints and counter clock identify the service before the
  // first visitor buys time. The hands are driven by the visit clock.
  for(const [i,x] of [276,660].entries()){
    box(c,x,83,29,43,'#715842');box(c,x+2,85,25,39,'#f9eace');
    box(c,x+5,88,19,30,i?'#9baca7':'#b9bfaa');
    oval(c,x+14,98,4,5,'#986e50');oval(c,x+15,111,7,7,i?'#7d5a55':'#488073');
  }
  oval(c,267,156,14,14,'#8a6d50');oval(c,267,156,11,11,'#fff2d6');
  line(c,[[261,154],[267,156],[267+8*Math.sin(s.time),156-8*Math.cos(s.time)]],ink,1.5);
  // Entrance portico and ticket counter.
  box(c,0,68,38,147,'#416766');box(c,5,76,26,133,'#b9d2c1');line(c,[[12,80],[23,80],[10,125]],'#e4ecda',2);
  poly(c,[[118,20],[276,20],[295,62],[100,62]],'#9d5340');
  for(let x=115;x<273;x+=24)poly(c,[[x,20],[x+11,20],[x+2,62],[x-11,62]],'#eed7a9');
  box(c,101,61,194,8,'#74483a');sign(c,say('取号 · 报价','TICKETS & RATES'),144,84,115,'#3f615d');
  box(c,137,186,113,66,'#a67850',3);box(c,132,180,122,12,'#e5c598',2);
  for(let x=145;x<243;x+=13)box(c,x,205,6,44,'#b68d61');
  kiosk(c,191,178,fixed(s.active?service.utilitySlope:s.idlePrice,3),say('每分钟','PER MINUTE'));
  // Single portrait bay: cyclorama, soft boxes, lens and occupied floor mark.
  box(c,322,29,334,211,'#645553');box(c,331,37,315,196,'#987d6f');box(c,353,46,266,182,grad(c,0,48,0,226,'#a6bcb0','#e5d6b0'));
  poly(c,[[353,202],[619,202],[653,251],[323,251]],'#d5c09b');
  for(let i=0;i<6;i++){box(c,331+i*5,38,3,175,i%2?'#b2846d':'#9b705e');box(c,617+i*4,38,3,172,i%2?'#ae8068':'#926954');}
  sign(c,say('单人摄影棚','PORTRAIT STUDIO'),418,8,152,'#404e48');
  for(const [xx,dir] of [[396,1],[579,-1]]){
    line(c,[[xx,154],[xx,231],[xx-10,243]],'#505452',3);line(c,[[xx,224],[xx+12,243]],'#505452',3);
    poly(c,[[xx-18,127],[xx+8,117],[xx+22,137],[xx+12,161],[xx-15,158],[xx-24,141]],'#595859');
    poly(c,[[xx-12*dir,130],[xx+6*dir,124],[xx+16*dir,140],[xx+9*dir,153],[xx-10*dir,151]],s.active?'#fff3ca':'#b4b7a8');
  }
  oval(c,503,258,38,8,'#b5a185');line(c,[[478,258],[528,258]],'#eadbbf');
  box(c,643,186,11,45,'#5e7464');box(c,635,174,26,15,s.active?'#dd9667':'#95c58f',3);
  box(c,737,196,97,47,'#835a45',3);box(c,730,188,110,13,'#b7845d',3);
  box(c,744,154,54,32,'#e6d4ac',3);box(c,752,171,35,6,'#394746');box(c,755,179,32,14,'#fff5d5');
  sign(c,say('照片领取','PRINT PICKUP'),730,124,106,'#5e6250');
  const people=boothVisitors(s).sort((a,b)=>a.xy[1]-b.xy[1]);
  people.forEach(p=>{person(c,...p.xy,['#a9513d','#466c87','#b1833d','#537b68','#9c596c','#52655a'][p.id-1],['#b88463','#e2b38a','#ce9675'][p.id%3],p.moving?s.time*28+p.id:0);
    oval(c,p.xy[0]+16,p.xy[1]-86,8,8,'#fff2d6');txt(c,p.id,p.xy[0]+16,p.xy[1]-86,10);});
  line(c,[[420,234],[437,272],[443,272]],'#3c5052',3);line(c,[[420,234],[410,275]],'#3c5052',3);
  box(c,405,216,34,21,'#293f40',4);box(c,435,221,10,11,'#192c30',2);
  box(c,411,212,11,6,'#435756',2);oval(c,443,226,3,4,'#699392');
  if(s.active&&s.time-s.active.at>.3&&Math.abs((s.time-s.active.at)/s.duration-.62)<.022){
    poly(c,[[446,223],[511,181],[522,231],[446,227]],'#fff9d68a');
  }
  const photos=s.tickets.filter(p=>p.admitted&&s.time>=p.end);
  photos.forEach((p,i)=>{box(c,736+14*i,206,17,22,'#ffedcc');box(c,739+14*i,208,11,14,'#99b4a6');oval(c,744+14*i,214,3,4,'#88664c');});
  // A small physical tariff board identifies the two policy states.
  sign(c,say('空闲','IDLE')+'  '+fixed(s.idlePrice,3),310,325,110,'#486c61');
  sign(c,say('忙碌','BUSY')+'  4.125',429,325,110,'#835d49');
}

// P0512. Conditional last four successes of the 10,001-stage contract.
// Each activation buys another working spell. No extra setup fee on suspension.
const press={n:10001,salt:628,w:1.125,r:1,rho:2,mu:20002,low:10001,b:1.125,c:1.625,R:0.001999800019998,K:0.0001124887511248875};
function schedulePress(closeEarly) {
  let start=0;
  const jobs=[];
  const serviceDraws=[.82,1.26,.93,1.14]; // fixed examples in units of one mean working spell
  for(let i=0;i<4;i++){
    const j=press.n-4+i,finish=start+serviceDraws[i]/press.mu;
    const terminal=closeEarly||j===press.n-1;
    const delta=1-(.25+((773*j+press.salt)%press.n)/press.n)/press.n;
    const ready=terminal?Infinity:finish-Math.log(delta)/press.r;
    const retained=terminal?0:press.w*Math.pow(delta,press.rho/press.r);
    const bonus=(1+press.rho/press.mu)*press.w-retained;
    jobs.push({stage:j+1,start,finish,ready,terminal,retained,bonus,delta});
    if(terminal)break;
    start=ready;
  }
  return jobs;
}
const shifts=[schedulePress(false),schedulePress(true)];
const pressHorizon=shifts[0].at(-1).finish+0.000055;
function pressFrame(data,mode,f) {
  const time=f*pressHorizon,jobs=shifts[mode],opened=jobs.filter(p=>p.start<=time);
  const job=opened.at(-1), done=jobs.filter(p=>p.finish<=time);
  const state=time<job.finish?'running':job.terminal?'closed':'cooldown';
  const phase=state==='running'?clip((time-job.start)/(job.finish-job.start)):state==='cooldown'?clip((time-job.finish)/(job.ready-job.finish)):clip((time-job.finish)/0.000052);
  const setup=opened.length*press.K;
  const untilRestart=state==='cooldown'?job.ready-time:0;
  const paid=done.reduce((n,p)=>n+p.bonus,0);
  return {time,jobs,job,state,phase,done,setup,paid,mode,
    clock:'t × 10⁶ = '+fixed(time*1e6,1),
    caption:state==='running'?say('第 '+job.stage+' 阶段已启动：本次启机收取 '+fixed(press.K,7)+'，工人操作印刷机，等待一次可观察的成功。','Stage '+job.stage+' is active. Setup costs '+fixed(press.K,7)+' and the operator works until a success is observed.'):
      state==='cooldown'?say('本张印样通过验收。发放 '+fixed(job.bonus,6)+' 奖金，合同锁住设备；冷却完毕才能付费重启。','This print passed inspection. A bonus of '+fixed(job.bonus,6)+' is paid. The contract locks the press until the cooldown expires and another setup is paid.'):
      say('合同结清 '+fixed(job.bonus,6)+' 终期奖金，印刷工离岗。余下阶段不再产生启机费。','The contract settles the final bonus of '+fixed(job.bonus,6)+'. The operator leaves and no further setup fees accrue.'),
    metrics:[[say('已完成 / 终段上限','Accepted prints / window'),done.length+' / 4'],[say('本段累计启机费','Setup fees in window'),fixed(setup,7)],[say('本段累计成功奖金','Success bonuses paid'),fixed(paid,6)],[say('剩余冷却（×10⁻⁶）','Cooldown left (×10⁻⁶)'),fixed(untilRestart*1e6,1)]]};
}
function cog(c,x,y,r,angle,color){
  c.save();c.translate(x,y);c.rotate(angle);
  for(let i=0;i<10;i++){c.rotate(Math.PI/5);box(c,-3,-r-2,6,7,color,1);}
  oval(c,0,0,r,r,color);oval(c,0,0,r*.64,r*.64,'#263e41');
  for(let i=0;i<4;i++){c.rotate(Math.PI/2);box(c,-2,-r*.68,4,r*.68,color);}
  oval(c,0,0,4,4,brass);c.restore();
}
function sheet(c,x,y,w,h,printed=false){
  poly(c,[[x,y],[x+w,y-5],[x+w+6,y+h-5],[x+5,y+h]],'#ffedcb');
  if(printed){
    poly(c,[[x+6,y+h*.74],[x+w*.36,y+4],[x+w*.55,y+h*.49],[x+w*.76,y+1],[x+w,y+h*.62]],'#5c8277');
    oval(c,x+w*.28,y+3,3,3,'#d1955c');
  }
}
function pressDraw(c,s) {
  floor(c,'#c9c4b0','#c9c5b0','#a59f85');
  for(let i=0;i<12;i++){
    const row=i%2;for(let j=0;j<10;j++)line(c,[[j*104+row*51,i*17],[j*104+row*51,i*17+16]],'#968b7026',1);
    line(c,[[0,i*17],[900,i*17]],'#95887138',1);
  }
  windowBay(c,38,23,223,120);windowBay(c,634,22,233,117);
  // Service lines, belts and the framed press proof show the operator's work area.
  box(c,409,72,59,53,'#9d825d');box(c,412,75,53,47,'#eee0bf');
  sheet(c,418,87,33,24,true);
  oval(c,325,87,9,9,'#eff0d2');oval(c,325,87,1.8,1.8,'#435b53');
  line(c,[[325,87],[328,82]],ink,1.6);
  line(c,[[0,18],[325,18],[325,56],[610,56],[610,12],[900,12]],'#807668',6);
  for(let i=0;i<8;i++)box(c,34+i*118,15,5,8,'#9f927c');
  box(c,33,215,180,44,'#7c553c');box(c,25,207,196,11,'#ab855a');
  for(let i=0;i<9;i++)sheet(c,50,204-i*2,80,7);
  box(c,160,188,26,18,'#a65a42',3);box(c,163,181,20,10,'#5e4b40',2);
  sign(c,say('纸张与油墨','PAPER & INK'),47,155,143,'#5a6255');
  // Cast-iron cylinder press. A single numbered sheet moves from the feed
  // board through impression to the drying rack for each observed success.
  const run=s.state==='running',turn=run?s.phase*5*Math.PI:5*Math.PI;
  poly(c,[[282,228],[346,182],[442,218],[374,250]],'#b49c75');
  box(c,351,157,178,96,'#4a716a',9);box(c,347,251,198,13,'#3a504d',3);
  poly(c,[[366,159],[372,129],[397,118],[446,122],[473,157]],'#567f74');box(c,437,148,59,46,'#354e4b',5);
  for(let i=0;i<4;i++)box(c,452,155+i*8,27,3,'#6e8f7c');
  box(c,348,185,142,15,'#51443b',5);box(c,346,190,142,6,'#b08a62',3);
  for(let i=0;i<5;i++)oval(c,360+i*23,188,2.5,2.5,'#d3bd90');
  cog(c,381,220,27,turn,'#c69c5d');cog(c,425,231,17,-turn*1.6,'#ab8d60');
  box(c,475,207,29,25,'#2e4c48',2);oval(c,482,214,3,3,run?'#b9d88f':'#91665a');
  oval(c,492,215,3,3,run?'#74775e':'#e7a366');
  line(c,[[520,201],[542,188],[550,151]],'#4c5149',5);oval(c,550,151,7,7,'#ab624a');
  const paper=route([[100,197],[280,225],[348,185],[399,184],[526,201],[635,198]],s.phase);
  if(run)sheet(c,...paper,39,15,s.phase>.58);
  // Stable evidence of completed work: each print takes a slot on the rack.
  [635,801].forEach(x=>box(c,x,162,7,104,'#655a48'));
  for(let j=0;j<4;j++){
    box(c,625,178+j*19,192,5,'#b38d61');
    if(j<s.done.length)sheet(c,653,170+j*19,86,9,true);
  }
  sign(c,say('验收架','PROOF RACK'),653,143,128,'#5c6252');
  box(c,261,109,72,51,'#47605c',6);txt(c,say('工段','STAGE'),297,121,9,cream);txt(c,s.job.stage,297,143,19,'#ffe1a2');
  // A withdrawn work permit is physical: the gate lowers over the operator lane.
  const locked=s.state!=='running';
  box(c,559,209,12,49,'#606557',3);box(c,554,204,23,12,'#757868',3);
  const angle=locked?0:-1.06;
  c.save();c.translate(564,208);c.rotate(angle);box(c,0,0,59,6,locked?'#aa5943':'#809269',2);
  for(let i=0;i<4;i++)box(c,4+i*14,0,6,6,'#edce94');c.restore();
  const xy=run?route([[293,295],[340,282],[384,275],[453,275],[515,281]],s.phase):
    s.state==='cooldown'?route([[515,281],[574,292],[590,285],[297,294]],s.phase):
    route([[515,281],[610,301],[766,293],[896,301]],s.phase);
  if(s.state!=='closed'||s.phase<1)person(c,...xy,'#5d7885','#bc896e',s.phase*14,run);
  if(s.state==='cooldown'){
    box(c,460,92,109,30,'#453e35',4);txt(c,'◷ '+fixed((s.job.ready-s.time)*1e6,1)+' µt',514,108,14,'#ffdc97');
  }
  sign(c,run?say('许可 · 运行','PERMIT ACTIVE'):s.state==='cooldown'?say('锁定 · 冷却','INTERLOCK ON'):say('合约终止','CONTRACT CLOSED'),358,313,182,run?'#3c6b5d':'#915f4b');
}

// P0513, equal discount rates. Under continued effort, the conditional promise
// drifts between observable successes. The same two potential success times
// are used in both contracts; once effort ends those events are not attributed
// to the terminated contract. Baseline arrivals beyond termination are omitted.
const lab={r:1,mu:2,low:.5,c:2.25,beta:1.5,R:6.5,optimal:.6130693606237085};
const cap=(lab.mu*lab.beta-lab.c)/lab.r;
const potential=[.93533,1.55], horizon=1.88;
function expectedReturn(w) {
  const upper=(lab.mu*lab.R-lab.c)/lab.r, lower=lab.low*lab.R/lab.r;
  return upper-(upper-lower)*Math.pow(1-w/cap,1+lab.mu/lab.r)-w;
}
function promiseState(w0,time) {
  const deadline=-Math.log1p(-w0/cap)/lab.r;
  let last=0,w=w0,paid=0;
  const results=[];
  for(const at of potential){
    if(at>time)break;
    const before=cap+(w-cap)*Math.exp(lab.r*(at-last));
    if(before<=0)break;
    const amount=Math.max(0,before+lab.beta-cap);
    w=Math.min(cap,before+lab.beta);last=at;paid+=amount;results.push({at,amount,before});
  }
  w=Math.max(0,cap+(w-cap)*Math.exp(lab.r*(time-last)));
  const closed=!results.length&&time>=deadline;
  return {w:closed?0:w,w0,deadline,paid,results,closed};
}
function experimentFrame(data,mode,f){
  const time=horizon*f,w0=mode?.36:lab.optimal;
  const state=promiseState(w0,time);
  const last=state.results.at(-1);
  return {...state,time,mode,clock:'t = '+fixed(time,3),
    caption:state.closed?say('没有按时取得成果，承诺在 t = '+fixed(state.deadline,3)+' 耗尽。研究员退出合同，稍后的成果机会不再触发奖金。','No result arrived before the promise ran out at t = '+fixed(state.deadline,3)+'. The researcher exits; later opportunities do not trigger contract bonuses.'):
      last?say('第 '+state.results.length+' 次成果通过检验。以事前承诺 '+fixed(last.before,3)+' 计算本次支付 '+fixed(last.amount,3)+'；剩余承诺补至 '+fixed(cap,2)+'，实验继续。','Result '+state.results.length+' was verified. The pre-result promise of '+fixed(last.before,3)+' triggers a payment of '+fixed(last.amount,3)+'; the remaining promise refills to '+fixed(cap,2)+' and research continues.'):
      say('研究员仍在调试样件，尚未出现可核验的成果。没有成功时，合同承诺随时间下降；降到零就停止资助。','The researcher is aligning the specimen. Until a verifiable result arrives the contract promise decays; reaching zero ends funding.'),
    metrics:[[say('当前承诺效用','Continuation promise'),fixed(state.w,4)],[say('已验收成果','Verified results'),state.results.length],[say('累计奖金','Bonuses paid'),fixed(state.paid,4)],[say('合同起始期望价值','Ex ante contract value'),fixed(expectedReturn(w0),6)]]};
}
// Side elevation of an optical bench. Observable detector events are distinct
// from effort: the shutter goes dark on termination, archived samples remain.
function experimentDraw(c,s){
  floor(c,'#324c55','#718078','#576e68');
  box(c,0,0,900,213,grad(c,0,0,0,213,'#253b4c','#526b6c'));
  for(let i=0;i<22;i++)line(c,[[0,8+i*10],[900,8+i*10]],'#badac00d',1);
  windowBay(c,25,25,202,98,true);windowBay(c,674,25,192,98,true);
  for(let i=0;i<3;i++){
    const x=304+i*49;
    box(c,x,68,39,44,'#7b8780',2);box(c,x+2,70,35,40,'#e2d8bf');
    oval(c,x+19,89,11,9,'#70898a');oval(c,x+18,88,7,6,'#acbfaf');
    line(c,[[x+6,104],[x+25,104]],'#929888');
  }
  for(let j=0;j<2;j++){
    box(c,248+j*273,12,99,6,'#bdc4ac',2);box(c,255+j*273,18,86,3,'#eee5bf');
    poly(c,[[254+j*273,20],[341+j*273,20],[406+j*273,209],[195+j*273,209]],'#dde7c40b');
  }
  // Specimen archive and its numbered drawers.
  box(c,32,153,154,107,'#4b605b',3);box(c,27,146,165,11,'#9caa98',3);
  for(let i=0;i<6;i++){
    const x=40+(i%3)*46,y=160+Math.floor(i/3)*43;
    box(c,x,y,40,32,'#75877b',2);box(c,x+11,y+9,17,6,'#d3cba6',1);box(c,x+13,y+20,13,3,'#4a5c56',2);
  }
  sign(c,say('样件柜','SPECIMENS'),51,119,117,'#344a4c');
  // Beam source, optical mounts, prism, detector. The scan sweeps up to the
  // next potential result, then a dated exposure is retained in the tray.
  for(const x of [216,410,606]){box(c,x,190,15,71,'#3b5151');box(c,x-8,256,32,6,'#344c4e');}
  line(c,[[588,159],[602,196],[610,208],[658,208],[674,194],[754,194],[762,177]],'#344c4e',3);
  poly(c,[[200,177],[253,151],[643,151],[610,184]],'#acb5a3');
  box(c,199,181,415,11,'#677e74');
  for(let i=0;i<23;i++)for(let j=0;j<3;j++)oval(c,231+i*16+j*6,163+j*5,1.6,1,'#697e75');
  box(c,228,132,79,33,'#405d60',4);box(c,234,135,17,22,'#acb7a0',2);
  for(let i=0;i<4;i++)box(c,258+i*7,137,3,20,'#2f454b');
  box(c,304,142,14,12,'#273e45',2);
  const progress=s.closed?0:s.time, wave=Math.sin(progress*16)*4;
  for(const x of [369,442,521]){
    box(c,x-12,161,24,4,'#54625c');box(c,x-2,148,4,14,'#736f5b');
    oval(c,x,143,9,16,'#b7a176');oval(c,x,143,6,13,'#7ca5a9');line(c,[[x-3,137],[x+3,145]],'#cee6dc',1);
  }
  poly(c,[[435,152],[446,131],[457,152]],'#a9cacc');
  const sensor=576;
  box(c,sensor,129,37,33,'#334c54',3);box(c,sensor,135,8,20,'#b8c4ac',2);
  if(!s.closed){
    line(c,[[317,147],[368,146],[443,143],[522,145+wave],[sensor,144+wave]],'#a0ffae36',7);
    line(c,[[317,147],[368,146],[443,143],[522,145+wave],[sensor,144+wave]],'#cdffb2',1.8);
  }
  // A live detector trace and two archived photographic exposures.
  box(c,536,43,114,66,'#1f313b',4);box(c,542,48,102,55,'#203c46',3);
  for(let i=0;i<8;i++)line(c,[[546+i*13,51],[546+i*13,100]],'#456167',.7);
  for(let i=0;i<5;i++)line(c,[[544,52+i*12],[641,52+i*12]],'#456167',.7);
  const last=s.results.at(-1),pulse=last?Math.max(0,1-(s.time-last.at)/.38):0;
  const trace=Array.from({length:85},(_,i)=>[547+i,88-(s.closed?0:(3+2*Math.sin(i*.14+s.time*15))*(1+Math.cos(i*.1+s.time*7))+pulse*27*Math.exp(-((i-45)**2)/32))]);
  line(c,trace,s.closed?'#83949b':'#c1e694',2);
  box(c,684,186,166,13,'#a59d81',4);box(c,692,199,12,63,'#485b56');box(c,829,199,12,63,'#485b56');
  box(c,727,148,69,36,'#5c6c68',3);box(c,733,153,55,18,'#d2c8a5',2);box(c,737,173,47,5,'#243b40');
  s.results.forEach((result,i)=>{
    const p=clip((s.time-result.at)/.23);
    const x=lerp(751,687+i*36,p), y=lerp(176,208,p);
    box(c,x,y,31,22,'#f0ead0',1);box(c,x+3,y+3,25,13,'#334e55');
    oval(c,x+16,y+9,7,3,'#90be95');oval(c,x+16,y+9,2,2,'#efffd0');
  });
  sign(c,say('成果记录','EXPOSURES'),706,120,118,'#344a4c');
  const xy=s.closed?route([[400,260],[311,287],[154,297],[0,302]],(s.time-s.deadline)/.46):
    last?route([[433,256],[573,276],[725,258],[585,267],[430,256]],(s.time-last.at)/.56):
    route([[111,265],[210,283],[333,269],[399,257],[430,257]],s.time/.7);
  if(!s.closed||s.time-s.deadline<.46)person(c,...xy,'#e4e2cd','#bf8e73',s.time*12,!s.closed);
  // Time and utility share one ordinate history with jumps rendered at the
  // exact event, never smoothed through either the closing or payment decision.
  box(c,180,307,521,60,'#293f46',6);
  txt(c,say('承诺效用','PROMISE'),193,321,10,'#ded9ba','left');
  const left=267,right=680,top=316,bottom=355;
  line(c,[[left,top],[left,bottom],[right,bottom]],'#788c87',1);
  const point=(t,w)=>[left+(right-left)*t/horizon,bottom-(bottom-top)*w/cap];
  const times=[0,s.time,...Array.from({length:61},(_,i)=>i*horizon/60).filter(t=>t<s.time)];
  for(const at of potential)if(s.time>=at)times.push(at-1e-8,at);
  times.sort((a,b)=>a-b);
  line(c,times.map(t=>point(t,promiseState(s.w0,t).w)),s.closed?'#d0a285':'#d3da8b',2.2);
  oval(c,...point(s.time,s.w),3,3,'#fff2cb');
}
function ch(label,at){return {label,at:clip(at)};}
const regs=window.ORTOPIA_LABS;
regs.P0509={
  batch:null,title:say('摄影棚该按每分钟收多少钱？','What should one minute in a portrait booth cost?'),
  views:views(say('跟随顾客','Follow customers')),duration:29,
  action:say('保持六位顾客的到达时刻相同，改变空闲报价；忙时都按 4.125 报价。','Keep the same six arrivals and change the idle tariff. Both policies quote 4.125 when busy.'),
  choices:[say('归档 · 2.761 / 分钟','Archived · 2.761 / min'),say('短场次 · 3.125 / 分钟','Short session · 3.125 / min')],
  scope:say('medium/I001 的泊松到达率为每分钟 0.75。按归档可行策略和原参考的一分钟策略计算精确续期平均收入。摄影棚和六个到达时刻用于展示一条固定路径，接待数量与路径收入只统计该路径。','The medium/I001 Poisson rate is 0.75 per minute. The renewal formula evaluates the archived feasible policy and the one-minute reference policy. The portrait booth and six arrival times illustrate a fixed sample. Booking counts and receipts cover that sample.'),
  chapters:()=>[ch(say('第一位客人报价','First quote'),.26/5.68),ch(say('顾客 3 抵达','Customer 3 arrives'),(1.12+.26)/5.68),ch(say('所有场次结束','All sessions complete'),1)],
  frame:boothFrame,draw(canvas,s,data,mode,f,view){const people=boothVisitors(s);const target=people.find(p=>p.id===s.last?.id)||people.at(-1);
    paint(canvas,boothDraw,s,view,target?target.xy:[187,198],'#e3d6ba');}
};
regs.P0512={
  batch:null,title:say('成功后，印刷工何时可以重新开工？','When can the press operator restart after a success?'),
  views:views(say('跟随印样','Follow the proof')),duration:32,
  action:say('从倒数第四个工段观察合同。选择按约重启，或在本次成功后支付结清奖金并永久停工。','Enter the last four stages. Restart on schedule, or settle the promise and end the contract at the next success.'),
  choices:[say('归档 · 冷却后重启','Archived · cool down and restart'),say('下次成功后结清','Settle at the next success')],
  scope:say('medium/I001 共 10,001 阶段。这里条件于已到达第 9,998 阶段，工作时长为固定的成功样本。奖金和冷却逐阶段按归档公式计算，原合同完整期望价值为 22.674694。提前结束将最后一次奖金调为包含未履行承诺的终值。指标仅累计此窗口内的实际费用，印刷流程为合同履约示意。µt 为百万分之一模型时间。','Conditional on reaching stage 9,998 of 10,001 in medium/I001. Illustrative fixed success times are shared up to termination. Cooldowns and payments follow the archived formula. The full archived contract has expected value 22.674694. Early settlement uses the terminal bonus to discharge the outstanding promise. Displayed payments and setup costs cover this window. Print production illustrates contract execution. µt is one millionth of a model time unit.'),
  chapters:(d,mode)=>[ch(say('启动','Start'),0),ch(say('第一次验收','First acceptance'),shifts[mode][0].finish/pressHorizon+.001),...(mode?[]:[ch(say('冷却结束并重启','Restart after cooldown'),shifts[0][1].start/pressHorizon+.001)]),ch(say('最终结清','Final settlement'),shifts[mode].at(-1).finish/pressHorizon+.002)],
  frame:pressFrame,draw(canvas,s,d,m,f,v){const x=s.state==='running'?lerp(285,555,s.phase):s.state==='cooldown'?554:680;paint(canvas,pressDraw,s,v,[x,198],'#c8c2aa');}
};
regs.P0513={
  batch:null,title:say('实验多久没有成果，合同会停止资助？','How long can research continue without a result?'),
  views:views(say('跟随实验','Follow the experiment')),duration:27,
  action:say('同一组潜在成功时刻，改变签约时承诺的效用，比较资助期限、成功支付和起始期望价值。','Keep potential success times fixed. Change the initial promise and compare funding duration, success bonuses and expected contract value.'),
  choices:[say('归档 · 初始承诺 0.613','Archived · promise 0.613'),say('较低承诺 · 0.360','Lower promise · 0.360')],
  scope:say('采用 medium/I001 的等贴现率合同。实验场所与两个条件成功时刻 0.93533、1.55 用于演示。无成果时承诺按精确指数公式下降；成功时支付超出上限 0.75 的部分。起始期望价值来自原实例的闭式公式，其他指标仅为该条件路径。','The equal-discount contract of medium/I001 is evaluated exactly. The optics lab and potential success times 0.93533 and 1.55 illustrate a conditional path. The promise decays exponentially without a result, then a success pays the excess over the cap of 0.75. Ex ante value uses the source closed form; other metrics describe this path.'),
  chapters:(d,mode)=>[ch(say('开始签约','Sign contract'),0),ch(say('低承诺耗尽','Low promise expires'),(-Math.log1p(-.36/cap)+.001)/horizon),ch(say('首次成果机会','First potential result'),(potential[0]+.001)/horizon),ch(say('第二次成果机会','Second potential result'),(potential[1]+.001)/horizon)],
  frame:experimentFrame,draw(canvas,s,d,m,f,v){const x=s.closed?lerp(400,135,(s.time-s.deadline)/.5):s.results.length?660:lerp(180,449,s.time/.7);paint(canvas,experimentDraw,s,v,[x,191],'#425a5e');}
};
})();
