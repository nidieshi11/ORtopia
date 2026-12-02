/* P0519 · A one-period freight ropeway. Screen time stages the handoffs within
   each period. All orders and costs are computed from the same inventory ledger. */
(() => {
'use strict';
const en = document.documentElement.lang.startsWith('en');
const tr = (zh,english) => en ? english : zh;
const clamp = v => Math.max(0,Math.min(1,v));
const ramp = (x,a,b) => clamp((x-a)/(b-a));
const mix = (a,b,t) => a+(b-a)*t;
const ease = x => x*x*(3-2*x);
const num = (v,n=2) => Number(v.toFixed(n)).toLocaleString(en?'en-US':'zh-CN',{maximumFractionDigits:n});
const demandMass = [.19,.37,.44];
const sample = [0,1,2,2,0,0,2,1,2,2];
const plans = [
  {target:1.75,longRun:'1.320949–1.321854'},
  {target:.75,longRun:'2.563310–2.564078'},
  {target:2.75,longRun:'1.499999–1.500001'}
];
// solution.json: q = U - E[(I-D)+]. The stock invariant of each fixed target
// gives a nonnegative order. Only roundoff near 0 is clamped.
function simulate(target) {
  let carried=0,incoming=0,holding=0,loss=0;
  return sample.map((demand,index)=>{
    const opening=carried+incoming;
    const projected=demandMass.reduce((s,p,d)=>s+p*Math.max(opening-d,0),0);
    const order=Math.max(0,target-projected);
    const served=Math.min(opening,demand),short=demand-served,closing=opening-served;
    const row={day:index+1,demand,carried,incoming,opening,projected,order,served,short,closing,holding,loss};
    carried=closing;incoming=order;holding+=closing;loss+=short;
    return row;
  });
}
const runs=plans.map(p=>simulate(p.target));
function frame(_,choice,f){
  const step=Math.min(9,Math.floor(10*f)),t=f*10-step;
  const row=runs[choice][step],target=plans[choice].target;
  const docked=ramp(t,.015,.135),dispensed=ramp(t,.6,.72);
  const ordered=t>=.21,settled=t>=.74;
  const supply=row.carried+row.incoming*docked-row.served*dispensed;
  const lost=row.loss+(settled?row.short:0);
  const cost=row.holding+(settled?row.closing:0)+3.6*lost;
  const transit=ordered?row.order:row.incoming*(1-docked);
  let caption;
  if(t<.14)caption=row.incoming>1e-9
    ?tr('上一期发出的第 '+(row.day-1)+' 批货到站，向高山奶站卸下 '+num(row.incoming,3)+'。','Batch '+(row.day-1)+' from yesterday reaches the ridge and unloads '+num(row.incoming,3)+' units.')
    :tr('期初没有在途补给到站。奶站从已有的 '+num(row.carried)+' 单位开始。','No delivery is due. The station opens with '+num(row.carried)+' units carried over.');
  else if(!ordered)caption=tr('先看库存 '+num(row.opening,3)+'，按已知需求概率估算期末会剩 '+num(row.projected,3)+'。当天需求尚未揭晓。','With '+num(row.opening,3)+' units after delivery, expected leftovers are '+num(row.projected,3)+'. Today’s demand is still unknown.');
  else if(t<.54)caption=row.order>1e-9
    ?tr('预测余量 '+num(row.projected,3)+' 加上新订的 '+num(row.order,3)+' 达到目标 '+num(target)+'。这批奶明天开市才到。','Projected carryover '+num(row.projected,3)+' plus the new order of '+num(row.order,3)+' reaches '+num(target)+'. That milk arrives at tomorrow’s opening.')
    :tr('预计留存已经达到目标，本期没有新货厢发出。','Expected carryover already reaches the target. No new consignment leaves today.');
  else if(!row.demand)caption=tr('今天没有旅客要奶，'+num(row.closing,3)+' 单位留到下一期，并产生相应的持有成本。','No hiker requests milk today. The station carries '+num(row.closing,3)+' units forward and pays holding cost on them.');
  else if(row.short>1e-9)caption=tr('旅客要 '+row.demand+'，站里只能装出 '+num(row.served,3)+'；缺少 '+num(row.short,3)+'。明天的补货赶不上这笔买卖。','The hiker wants '+row.demand+' but only '+num(row.served,3)+' can be filled. The shortfall of '+num(row.short,3)+' is lost; tomorrow’s shipment cannot cover it.');
  else caption=tr('旅客带走 '+row.demand+' 单位。奶站剩 '+num(row.closing,3)+'，将作为明天接货前的结存。','The hiker takes '+row.demand+' units. '+num(row.closing,3)+' remain at the station for tomorrow.');
  return {row,t,target,choice,ordered,settled,supply,transit,cost,lost,docked,dispensed,caption,
    clock:tr('第 '+row.day+' 期 / 10','Period '+row.day+' / 10'),
    metrics:[[tr('站内现货','At the station'),num(supply,3)],[tr('在途货量','In transit'),num(transit,3)],
      [tr('累计失销','Lost units to date'),num(lost,3)],[tr('路径累计成本','Settled path cost'),num(cost,3)],
      [tr('归档长期每期成本界','Certified long-run cost / period'),plans[choice].longRun]]};
}

const ink='#20393b',cream='#fff2d5',cedar='#904f39',gold='#e6aa55',blue='#476778';
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function poly(c,pts,color){c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function line(c,pts,color,w=2){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke();}
function oval(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();}
function rectRound(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function text(c,word,x,y,size,color=ink,align='center',width=1000,bold=650){c.font=bold+' '+size+'px system-ui, "Microsoft YaHei", sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(word),x,y,width);}
function sign(c,word,x,y,w,color=ink){rectRound(c,x-w/2,y-11,w,22,4,color);text(c,word,x,y,12,cream,'center',w-9);}
function gradient(c,y,bottom,top,base){const g=c.createLinearGradient(0,y,0,bottom);g.addColorStop(0,top);g.addColorStop(1,base);return g;}
function pine(c,x,y,h,a,b){
  rect(c,x-h*.035,y-h*.27,h*.075,h*.27,'#69604a');
  for(let i=2;i>=0;i--){const top=y-h*(1-i*.24),r=h*(.14+.043*i);
    poly(c,[[x,top],[x+r,top+h*.43],[x-r,top+h*.43]],a);
    poly(c,[[x,top],[x-r,top+h*.43],[x-1,top+h*.38]],b);}
}
function mountain(c,x,y,w,h){
  poly(c,[[x-w*.55,y],[x-w*.20,y-h*.75],[x-w*.12,y-h*.69],[x,y-h],[x+w*.23,y-h*.58],[x+w*.31,y-h*.55],[x+w*.51,y]],'#839ba0');
  poly(c,[[x,y-h],[x+w*.23,y-h*.58],[x+w*.31,y-h*.55],[x+w*.51,y],[x+w*.12,y]],'#607d84');
  poly(c,[[x-w*.19,y-h*.73],[x-w*.12,y-h*.69],[x,y-h],[x+w*.21,y-h*.61],[x+w*.085,y-h*.73],[x+w*.11,y-h*.6],[x,y-h*.83],[x-w*.09,y-h*.66],[x-w*.065,y-h*.76]],'#e7ece1');
  for(const [a,b,e,f] of [[-.075,-.69,-.21,-.34],[-.045,-.70,-.11,-.39],[.071,-.64,.18,-.34],[.11,-.56,.20,-.35]]){
    line(c,[[x+a*w,y+b*h],[x+(a+e)*w*.5,y+(b+f)*h*.5-2],[x+e*w,y+f*h]],'#b2c2bf',1.25);
  }
}
function valley(c){
  rect(c,-30,-30,1160,590,gradient(c,0,360,'#b9d6db','#f8dfb5'));
  oval(c,707,53,24,24,'#fce7b3');
  for(const [x,y,size] of [[56,44,1],[354,23,.70],[968,43,.75]]){
    for(let j=0;j<4;j++)oval(c,x+j*19*size,y-Math.sin(j)*6*size,24*size,8*size,'#f7f2deaa');
  }
  mountain(c,188,252,476,217);mountain(c,471,254,477,196);mountain(c,614,238,366,184);mountain(c,956,221,453,205);
  poly(c,[[0,200],[132,180],[215,188],[343,245],[458,219],[613,186],[729,189],[932,138],[1100,138],[1100,478],[0,478]],'#91a899');
  for(let i=0;i<42;i++){const x=(i*137)%1110,y=217+24*Math.sin(x/145);pine(c,x,y,13+(i%5)*3,'#6c8f80','#819c89');}
  poly(c,[[0,270],[120,253],[255,295],[435,313],[527,302],[628,259],[742,237],[815,192],[1090,161],[1100,470],[0,470]],'#7e9981');
  poly(c,[[0,356],[153,343],[346,374],[476,361],[601,331],[726,279],[880,252],[1100,239],[1100,522],[0,522]],'#536f64');
  poly(c,[[425,350],[458,352],[420,369],[376,386],[311,401],[362,409],[399,421],[348,456],[258,499],[134,521],[75,521],[287,445],[318,426],[228,417],[233,397],[360,372]],'#8ab7b4');
  for(let j=0;j<9;j++)line(c,[[270+j*7,403-j*3],[298+j*7,402-j*3]],'#c2d4bb',1.5);
  poly(c,[[0,306],[189,312],[291,331],[352,374],[270,369],[221,383],[132,374],[93,392],[0,394]],'#aa987a');
  poly(c,[[0,299],[174,305],[264,318],[311,341],[254,346],[209,332],[0,328]],'#b3b893');
  poly(c,[[655,242],[732,225],[777,201],[901,190],[1080,205],[1080,313],[937,323],[878,306],[794,285],[719,287],[678,274]],'#a69b80');
  poly(c,[[681,247],[742,218],[821,206],[1079,203],[1079,240],[970,255],[882,251],[801,260],[737,254]],'#c4c397');
  for(let j=0;j<8;j++)line(c,[[712+j*41,269+j%2*11],[730+j*41,271+j%2*11],[738+j*41,279+j%2*11]],'#8c876f',2);
  // Branches of the hiking path meet at the refill window.
  line(c,[[1110,307],[1054,278],[1016,259],[982,254],[930,255]],'#cdbb91',15);
  line(c,[[930,255],[959,273],[1004,284],[1032,303],[1107,340]],'#cdbb91',13);
  for(const [x,y,h] of [[39,303,78],[19,331,55],[298,342,61],[316,351,45],[618,285,70],[647,272,56],[1041,214,63],[1072,217,88],[57,437,98],[88,426,61],[1091,369,109],[1037,391,79],[494,383,42]]){
    pine(c,x,y,h,'#45695c','#5f8069');
  }
}
// Silos, creamery, gabled ridge station and the milk tank are process locations.
function creamery(c){
  for(const [x,h] of [[52,61],[83,80]]){
    rect(c,x,300-h,27,h,gradient(c,211,301,'#c7cebf','#91a39e'));
    oval(c,x+13.5,300-h,13.5,5,'#e4e2c9');oval(c,x+13.5,299,13.5,4,'#748780');
    for(let j=1;j<=3;j++)line(c,[[x,300-h*j/4],[x+27,300-h*j/4]],'#889a94',1.4);
  }
  rect(c,97,222,160,88,'#a76d50');poly(c,[[83,225],[111,200],[243,200],[266,223]],'#4b6060');
  for(let j=0;j<14;j++)line(c,[[100+j*10,229],[100+j*10,307]],'#bd8160',2);
  rect(c,118,247,34,26,'#ccd4b8');rect(c,132,247,3,26,'#697d74');rect(c,117,259,36,3,'#697d74');
  rect(c,174,244,69,64,'#465650');rect(c,179,248,59,7,'#697970');
  rect(c,165,306,91,9,'#766c54');line(c,[[163,313],[270,313]],'#ded0ac',3);
  for(let j=0;j<3;j++){rectRound(c,144+j*12,285-j%2*3,10,20,2,'#aebeb3');rect(c,145+j*12,281-j%2*3,8,5,'#dddec8');}
  sign(c,tr('谷底奶站','VALLEY DAIRY'),145,234,105);
}
function dispatcher(c,t,ordered,quantity){
  const active=ordered&&quantity>1e-9;
  const arm=active?Math.sin(Math.PI*ramp(t,.21,.37)):0;
  const x=184+3*arm,y=307;
  line(c,[[x-3,y-14],[x-5,y-7],[x-7,y]],'#384e50',3);
  line(c,[[x+2,y-14],[x+5,y-8],[x+5,y]],'#354849',3);
  poly(c,[[x-6,y-30],[x+4,y-30],[x+6,y-14],[x-7,y-14]],'#e2aa62');
  line(c,[[x-3,y-22],[x+3,y-18-arm*7],[x+9+arm*4,y-19-arm*10]],'#bb8968',3);
  oval(c,x,y-35,5,5.5,'#c29a73');rect(c,x-5,y-40,12,3,'#40564f');
}
function cabin(c){
  rect(c,730,133,275,98,'#b78056');poly(c,[[718,139],[759,96],[955,87],[1020,123],[1009,139],[781,137]],'#364e50');
  poly(c,[[752,102],[956,84],[997,107],[841,114]],'#758982');
  for(let j=0;j<4;j++)line(c,[[738,149+j*18],[1002,147+j*18]],'#a56e49',2);
  rect(c,737,158,82,70,'#5c6d5d');rect(c,741,162,73,63,'#344b47');
  rect(c,900,154,87,50,'#405752');rect(c,906,158,74,29,'#b4c7b0');
  rect(c,938,156,3,33,'#6b8478');rect(c,893,198,101,8,'#574b41');
  sign(c,tr('山腰补给站','RIDGE REFILL'),909,138,132,'#524c3e');
  // Receiving gantry, jar platform and pipe into the station tank.
  rect(c,724,221,275,8,'#6b604a');rect(c,724,229,275,5,'#c7b492');
  for(const x of [727,783,968])rect(c,x,232,6,14,'#695e4d');
  line(c,[[771,198],[771,204],[841,204],[841,194]],'#6e8279',6);
  line(c,[[771,198],[771,204],[841,204]],'#d5d9c6',2);
}
function tank(c,x,y,w,h,amount,scale,liquid) {
  rectRound(c,x,y,w,h,5,'#465c58');
  rectRound(c,x+3,y+3,w-6,h-6,4,'#b0c6bc');
  const level=(h-7)*clamp(amount/scale);
  if(level>.1){rect(c,x+4,y+h-4-level,w-8,level,liquid);line(c,[[x+4,y+h-4-level],[x+w-4,y+h-4-level]],'#fff5cf',2);}
  for(let j=1;j<scale;j++)rect(c,x+w-13,y+h-3-(h-6)*j/scale,8,1.5,'#526a64');
  rect(c,x-2,y-1,w+4,4,'#72847b');rect(c,x-2,y+h-3,w+4,4,'#74857a');
}
const cableAt=u=>({x:210+559*u,y:184-88*u+32*4*u*(1-u)});
function rig(c) {
  for(const [x,y,foot] of [[210,184,306],[557,159,298],[769,96,222]]){
    line(c,[[x-19,foot],[x,y],[x+19,foot]],'#596b65',5);
    for(let j=0;j<3;j++){const a=(j+1)/4,b=(j+2)/4;line(c,[[x-19*a,mix(y,foot,a)],[x+19*b,mix(y,foot,b)]],'#78877b',2);}
    rect(c,x-17,y-4,33,4,'#4c605c');oval(c,x,y,5,5,'#455651');
  }
  const cable=[];for(let i=0;i<=46;i++){const q=cableAt(i/46);cable.push([q.x,q.y]);}
  line(c,cable,'#394d4e',2.4);
}
function gondola(c,u,amount,day){
  const {x,y}=cableAt(u);
  oval(c,x-3,y,3,3,'#293c3b');oval(c,x+4,y,3,3,'#293c3b');
  line(c,[[x,y],[x+1,y+12],[x-12,y+24]],'#394847',3);
  rectRound(c,x-28,y+20,55,6,2,'#844838');
  tank(c,x-24,y+26,48,36,amount,3,'#f5daa0');
  rect(c,x-26,y+58,53,5,'#8a523e');text(c,'B'+String(day).padStart(2,'0'),x,y+44,12,'#253d37');
  return [x,y+46];
}
function walkPoint(points,t){
  let lengths=[],sum=0;
  for(let i=1;i<points.length;i++){const len=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);lengths.push(len);sum+=len;}
  let n=clamp(t)*sum;
  for(let i=0;i<lengths.length;i++){if(n<=lengths[i]||i===lengths.length-1)return [mix(points[i][0],points[i+1][0],n/lengths[i]),mix(points[i][1],points[i+1][1],n/lengths[i])];n-=lengths[i];}
}
function traveller(c,x,y,stride,day,filled,face){
  const leg=Math.sin(stride)*3;
  const coat=['#bac15d','#bd7452','#627fa2','#bc6357'][day%4];
  c.save();c.translate(x,y);c.scale(face,1);
  oval(c,1,0,13,3,'#35494045');
  line(c,[[-3,-16],[-4-leg,-8],[-5-leg*1.5,0]],'#445553',4);
  line(c,[[3,-16],[3+leg,-8],[5+leg*1.5,0]],'#3c4947',4);
  rectRound(c,-12,-37,9,20,3,'#a4744f');poly(c,[[-5,-37],[4,-37],[9,-18],[-6,-15]],coat);
  rect(c,-1,-41,5,6,'#c79873');oval(c,1,-44,5,6,'#d1a17b');
  oval(c,0,-50,7,3,'#5c5b47');rectRound(c,-4,-54,8,5,2,'#716d51');
  line(c,[[0,-31],[7,-23],[13,-24]],'#be9271',3);
  rectRound(c,11,-23,8,14,2,'#9bbfb6');rect(c,12,-11-9*filled,6,9*filled,'#f6e3ad');rect(c,13,-26,4,4,'#636b52');
  line(c,[[-6,-26],[-10,-21],[-14+leg,-19]],coat,3);
  c.restore();
}
const incomingTrail=[[1100,303],[1052,282],[1012,264],[906,246]];
const departingTrail=[[906,246],[972,267],[1017,286],[1050,311],[1107,328]];
function hiker(s){
  const p=s.t;if(!s.row.demand||p<.35||p>.99)return null;
  if(p<.6)return walkPoint(incomingTrail,ease(ramp(p,.35,.6)));
  if(p<.74)return [906,246];
  return walkPoint(departingTrail,ease(ramp(p,.74,.99)));
}
function geography(c,s){
  valley(c);creamery(c);cabin(c);rig(c);
  const {row,t}=s;
  dispatcher(c,t,s.ordered,row.order);
  tank(c,832,149,49,67,s.supply,4.5,'#f5e4b9');
  line(c,[[879,197],[892,197],[892,209]],'#5d7068',5);
  if(t>.60&&t<.72&&row.served>0)line(c,[[892,209],[892,220]],'#fff4ce',3);
  text(c,num(s.supply,2),855,175,13,ink);
  if(row.incoming>1e-9&&t<.17){
    gondola(c,1,row.incoming*(1-s.docked),row.day-1);
    line(c,[[769,160],[769,176],[771,183],[771,198]],'#7d8b81',5);
    if(s.docked>0&&s.docked<1)line(c,[[769,160],[769,176],[771,183],[771,198]],'#f6e0aa',2);
  }
  if(s.ordered&&row.order>1e-9){const u=ease(ramp(t,.24,1));gondola(c,u,row.order,row.day);}
  const visitor=hiker(s);
  if(visitor){
    const moving=t<.60||t>=.74;
    traveller(c,visitor[0],visitor[1],moving?(row.day+t)*32:0,row.day,row.served/row.demand*s.dispensed,t<.74?-1:1);
  }
  // The unit-level shortfall is attached to the actual customer instead of a synthetic queue.
  if(visitor&&s.settled&&row.short>1e-9)sign(c,tr('少装 ','UNFILLED ')+num(row.short,2),Math.min(1013,visitor[0]),visitor[1]-71,111,'#965348');
}
function subject(s){
  const customer=hiker(s);
  if(customer&&s.t>=.57)return [Math.min(1045,customer[0]),customer[1]-25];
  if(!s.ordered)return [798,185];
  if(s.row.order<1e-9)return [852,190];
  const pos=cableAt(ease(ramp(s.t,.24,1)));return [pos.x,pos.y+43];
}
// In portrait, keep the panorama above an enlarged view of the current handoff.
function draw(canvas,s,_,choice,f,view){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  if(!w||!h)return;
  c.setTransform(1,0,0,1,0,0);
  const mobile=w/h<1.35,pixel=w/Math.max(1,canvas.clientWidth||w);
  const footer=Math.min(h*.25,(mobile?78:66)*pixel),sceneHeight=h-footer;
  const focus=subject(s);
  function panel(top,height,region,center,zoom){
    c.save();c.beginPath();c.rect(0,top,w,height);c.clip();
    rect(c,0,top,w,height,'#b8c9bd');
    const scale=zoom?Math.max(w/region,height/330):Math.min(w/1080,height/439);
    const shownW=w/scale,shownH=height/scale;
    const ox=shownW>=1080?(1080-shownW)/2:Math.min(1080-shownW,Math.max(0,center[0]-shownW*.5));
    const oy=shownH>=439?(439-shownH)/2:Math.min(439-shownH,Math.max(0,center[1]-shownH*.5));
    c.translate(-ox*scale,top-oy*scale);c.scale(scale,scale);geography(c,s);c.restore();
  }
  if(mobile&&view===1){const cut=Math.min(w*439/1080,sceneHeight*.55);panel(0,cut,1080,[540,220],false);panel(cut+2,sceneHeight-cut-2,460,focus,true);}
  else panel(0,sceneHeight,mobile?420:720,focus,view===0);
  rect(c,0,sceneHeight,w,footer,'#213f43');
  const labels=[tr('预测期末余量','Expected leftovers'),tr('下一期到货','Order for next period'),tr('目标预期库存','Target expected stock')];
  const values=s.ordered?[num(s.row.projected,3),num(s.row.order,3),num(s.target,2)]:['—','—',num(s.target)];
  const size=(mobile?11:13)*pixel,boxW=w/3;
  for(let j=0;j<3;j++){
    const x=(j+.5)*boxW;
    text(c,labels[j],x,sceneHeight+footer*.30,size,'#c9ddd4','center',boxW*.87,550);
    text(c,values[j],x,sceneHeight+footer*.69,size*1.56,j===1?'#f3c075':'#f4e9cc','center',boxW*.85);
    if(j<2)text(c,j?'=':'+',boxW*(j+1),sceneHeight+footer*.58,size*1.4,'#9cbaad');
  }
}
window.ORTOPIA_LABS.P0519={
  batch:null,title:tr('山腰补给站：下一厢奶该运多少？','The ridge refill station: how much milk goes in the next gondola?'),
  action:tr('改变下一期开市时的目标预期库存。对照同一组旅客，观察索道上的货、站内余量和没装满的瓶子。','Change the target expected opening stock. Follow the same hikers and compare the milk in transit, the station tank and unfilled bottles.'),
  choices:[tr('归档目标 1.75','Archived target 1.75'),tr('少备货 0.75','Lower target 0.75'),tr('多备货 2.75','Higher target 2.75')],
  views:[tr('跟随当期交接','Follow the handoff'),tr('山谷全景','Valley panorama')],
  duration:55,
  scope:tr('使用 medium/I001 的连续 PIL 策略，从空库开始。本期收货后、需求揭晓前订货，固定提前期为一期。三种目标共用十期演示需求 0、1、2、2、0、0、2、1、2、2；需求 0、1、2 的模型概率为 19%、37%、44%。每单位结存每期成本 1，失销罚费 3.6。累计成本按已结束的展示期结算；长期每期成本界取自归档证书并向外舍入。索道、奶与旅客用于展示可分割货量，场内距离与动画秒数不参与计算。','Uses the continuous PIL policy of medium/I001, starting empty. Orders placed after receipt and before demand arrive at the next opening. All three targets share ten illustrative demands: 0,1,2,2,0,0,2,1,2,2. The registered probabilities for 0,1,2 are 19%,37%,44%. Holding costs 1 per unit per period, lost sales cost 3.6 per unit. Path costs settle at the close of each displayed period. Certified long-run bounds are rounded outwards. The ropeway, milk and hikers illustrate divisible inventory; distances and screen seconds are schematic.'),
  chapters:()=>[
    {at:.028,label:tr('第一批离开谷底','First dispatch from the valley')},
    {at:.121,label:tr('第二期：先收货，再开单','Period 2: receive, then order')},
    {at:.279,label:tr('第三期：少装的那一瓶','Period 3: a partially filled bottle')},
    {at:.578,label:tr('第六期：空闲日的持有成本','Period 6: holding costs on a quiet day')},
    {at:.633,label:tr('第七期：是否还要发货？','Period 7: dispatch or skip?')},
    {at:1,label:tr('十期结算','Ten-period settlement')}],
  frame,draw
};
})();
