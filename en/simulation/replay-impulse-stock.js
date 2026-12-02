/* P0523 medium/I001. Archived (q,Q,S) policy for two-sided inventory adjustment.
   The tank illustrates divisible inventory. All policy evaluations use the same
   sampled exogenous increments. Geometry never determines model state. */
(() => {
'use strict';
const en = document.documentElement.lang.startsWith('en');
const tr = (zh, english) => en ? english : zh;
const fixed = (n, digits = 2) => n.toFixed(digits);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a,b,t) => a + (b-a)*t;
// I001 instance and the exact rational policy in solution.json, rounded to binary64.
const variance = 2.008090606498531, M = 3.8100754486912107;
const K = 2.2145613809815776, k = .2363647988473377;
const L = .9673000635101501, ell = .5816216393022593, h = 1.1358548535716122;
const policies = [
  {q: 16098829409536113/11500000000000000, Q: 433097942058483423/230000000000000000, S: M},
  {q: .72, Q: M - .78, S: M},
  {q: 1.2, Q: 1.35, S: 2.7}
];
function expectedCost({q,Q,S}) {
  const down = S-Q, d = 2*S-q-down;
  const meanStock = (3*S*S-3*S*down+down*down-q*q)/(3*d);
  return h*meanStock + (K+k*q)*variance/(q*d) + (L+ell*down)*variance/(down*d);
}
const duration = 14, dt = 1/16, initial = 1.65;
function noise(seed) {
  function uniform() {
    let z = seed += 0x6d2b79f5;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  }
  return Array.from({length: duration/dt}, () => Math.sqrt(-2*variance*dt*Math.log(1-uniform()))*Math.cos(2*Math.PI*uniform()));
}
const increments = noise(9);
function run(policy) {
  const segments = [], events = [];
  let x = initial, area = 0, fees = 0, received = 0, released = 0;
  increments.forEach((dx, i) => {
    let t = i*dt;
    const end = (i+1)*dt, slope = dx/dt;
    while(t < end-1e-11) {
      const candidate = x + slope*(end-t);
      const up = candidate <= 0, down = candidate >= policy.S;
      const edge = up ? 0 : down ? policy.S : candidate;
      const stop = up || down ? clamp(t+(edge-x)/slope,t,end) : end;
      segments.push({start:t,end:stop,x,y:edge,area,fees,received,released});
      area += (x+edge)/2*(stop-t);
      x=edge; t=stop;
      if(up || down) {
        const after = up ? policy.q : policy.Q, amount = Math.abs(after-edge);
        const charge = up ? K+k*amount : L+ell*amount;
        fees += charge;
        if(up) received += amount; else released += amount;
        events.push({time:t,up,before:edge,after,amount,charge});
        x=after;
      }
    }
  });
  return {policy,segments,events,expected:expectedCost(policy),finalStock:x};
}
const runs = policies.map(run);
function activeIndex(rows, t, key) {
  let lo = 0, hi = rows.length;
  while(lo<hi) { const mid=(lo+hi)>>>1; if(rows[mid][key] <= t+1e-10) lo=mid+1; else hi=mid; }
  return lo-1;
}
function sample(r,t) {
  const seg=r.segments[Math.max(0,activeIndex(r.segments,t,'start'))];
  const fraction=clamp((t-seg.start)/(seg.end-seg.start || 1),0,1);
  const stock=mix(seg.x,seg.y,fraction);
  const eventIndex=activeIndex(r.events,t,'time'), last=r.events[eventIndex];
  const next=r.events[eventIndex+1];
  return {stock,t,seg,last,next,eventIndex,r,area:seg.area+(t-seg.start)*(seg.x+stock)/2,
    pathCost:seg.fees+h*(seg.area+(t-seg.start)*(seg.x+stock)/2),received:seg.received,released:seg.released};
}
function stateAt(_data,choice,f) {
  const r=runs[choice] || runs[0], t=clamp(f,0,1)*duration;
  const state=sample(r,t), {last,next}=state;
  const age=last ? t-last.time : Infinity;
  state.flash = last ? clamp(1-age/.54,0,1) : 0;
  state.near = next && next.time-t < .32;
  state.clock=tr('模型时间 ','Model time ')+fixed(t,1)+' / '+duration;
  if(state.flash) state.caption=last.up
    ? tr('库存触底，补入 ','Empty tank: admit ')+fixed(last.amount)+tr(' 单位，从 0 跳至 ',' units. The level jumps from 0 to ')+fixed(last.after)+tr('。本次费用 ','; this transfer costs ')+fixed(last.charge)+'.'
    : tr('库存触及上限 ','Upper trigger ')+fixed(last.before)+tr('，回收 ',' reached. Return ')+fixed(last.amount)+tr(' 单位，降至 ',' units to bring stock to ')+fixed(last.after)+tr('。本次费用 ','; this transfer costs ')+fixed(last.charge)+'.';
  else state.caption=tr('过程管线的净流量让库存波动。触底补至 ','The process line moves the stock. At zero, refill to ')+fixed(r.policy.q)+tr('；触及 ','; at ')+fixed(r.policy.S)+tr(' 时，回收至 ',' return stock to ')+fixed(r.policy.Q)+'.';
  state.metrics=[[tr('缓冲库存','Buffer stock'),fixed(state.stock)],[tr('已执行调节','Transfers so far'),String(state.eventIndex+1)],
    [tr('本路径累计成本','Path cost to date'),fixed(state.pathCost)],[tr('长期平均成本 / 时间','Long-run cost / time'),fixed(r.expected,4)]];
  return state;
}
function chapters(_data,choice) {
  const r=runs[choice] || runs[0];
  const lower=r.events.find(e=>e.up), upper=r.events.find(e=>!e.up);
  return [{at:0,label:tr('观察流量','Watch net flow')},
    ...[lower,upper].filter(Boolean).sort((a,b)=>a.time-b.time).map(e=>({at:(e.time+.035)/duration,label:e.up?tr('首次补入','First refill'):tr('首次回收','First return')})),
    {at:1,label:tr('比较长期成本','Compare long-run cost')}];
}

const ink='#203e43', cream='#f8edcf', teal='#13887e', orange='#c06e3d';
function rect(c,x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h); }
function line(c,pts,color,width=1) {
  c.beginPath(); pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.strokeStyle=color; c.lineWidth=width; c.lineJoin='round'; c.lineCap='round'; c.stroke();
}
function poly(c,pts,color) {c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();}
function oval(c,x,y,rx,ry,color,stroke,width=1) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if(color){c.fillStyle=color;c.fill();} if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function word(c,txt,x,y,size,color=ink,bold=600,align='left') {
  c.font=bold+' '+size+'px system-ui, "Microsoft YaHei", sans-serif';c.fillStyle=color;
  c.textAlign=align;c.textBaseline='middle';c.fillText(txt,x,y);
}
function gradient(c,x,y,x1,y1,stops) {
  const g=c.createLinearGradient(x,y,x1,y1);stops.forEach(([at,color])=>g.addColorStop(at,color));return g;
}
function drawPipe(c,pts,width,light='#aac0b5') {
  line(c,pts,'#334e50',width+3);line(c,pts,'#7d948f',width);line(c,pts,light,width*.54);
}
function dots(c,points,phase,color,spacing=35) {
  let offset=((phase%spacing)+spacing)%spacing;
  for(let i=1;i<points.length;i++) {
    const [a,b]=[points[i-1],points[i]], len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(;offset<len;offset+=spacing) {
      const t=offset/len;
      oval(c,mix(a[0],b[0],t),mix(a[1],b[1],t),3.3,3.3,color);
    }
    offset-=len;
  }
}
function valve(c,x,y,active,color) {
  poly(c,[[x-13,y-7],[x+13,y+7],[x+13,y-7],[x-13,y+7]],'#32494b');
  line(c,[[x,y-3],[x,y-18]],'#334849',3);
  oval(c,x,y-20,12,4,active?color:'#aab3a7','#344d4c',1.4);
  line(c,[[x-7,y-21],[x+7,y-20]],active?'#fff3d1':'#dde0ca',1.1);
}
function plate(c,label,x,y,w,active,color) {
  rect(c,x,y,w,23,active?color:'#304d4d');
  oval(c,x+9,y+11.5,3,3,active?'#ffe7a1':'#abb4a6');
  word(c,label,x+w/2+3,y+12,11,cream,700,'center');
}
function ladder(c,x,top,bottom) {
  line(c,[[x,top],[x,bottom]],'#536866',3);
  line(c,[[x+12,top],[x+12,bottom]],'#536866',3);
  for(let y=top+6;y<bottom;y+=10) line(c,[[x,y],[x+12,y]],'#91a097',2.4);
}
function background(c) {
  rect(c,0,0,960,365,gradient(c,0,0,0,365,[[0,'#d2e3df'],[.64,'#f8e7c8'],[1,'#ddccb1']]));
  oval(c,728,42,26,26,'#faf0cc');
  poly(c,[[0,118],[46,97],[120,112],[195,90],[262,102],[364,68],[455,112],[560,90],[637,99],[722,80],[795,107],[880,90],[960,105],[960,174],[0,174]],'#b7c9bf');
  for(let i=0;i<23;i++) {
    const x=i*44-5, y=95+((i*31)%32),w=22+(i*13)%24;
    rect(c,x,y,w,152-y,'#a8b9ae'); rect(c,x-2,y-2,w+4,3,'#9eaea5');
    for(let j=3;j<w-4;j+=8)rect(c,x+j,y+7,4,6,'#d5d9c7');
  }
  rect(c,0,151,960,20,'#c1cdc1');rect(c,0,167,960,4,'#98aba1');
  for(let x=5;x<960;x+=65)line(c,[[x,171],[x,194]],'#a2b3a4',3);
  rect(c,0,194,960,71,'#bac3af');
  poly(c,[[0,257],[960,247],[960,365],[0,365]],'#d3c5ac');
  for(let x=-75;x<1150;x+=95)line(c,[[x,258],[x-75,365]],'#c2b59e',1);
  [270,294,327,362].forEach(y=>line(c,[[0,y+10],[960,y-6]],'#bdaf99',1));
  // The gantry spans the complete bay, giving both impulse pumps a common shop floor.
  rect(c,0,17,960,11,'#48615f');rect(c,0,26,960,3,'#99a397');
  for(let x=0;x<960;x+=79)line(c,[[x,29],[x+37,45],[x+79,29]],'#778e83',2);
  line(c,[[0,45],[960,45]],'#799085',2.5);
  for(const x of [22,927]) {
    poly(c,[[x,27],[x+11,27],[x+15,259],[x,263]],'#7d9289');
    line(c,[[x+2,112],[x+60,46]],'#859b90',4);
  }
  [109,315,681,855].forEach(x=>{line(c,[[x,27],[x,54]],'#849389',1.4);poly(c,[[x-9,58],[x-5,52],[x+5,52],[x+9,58]],'#64796f');});
}
function reservoir(c,x,y,w,h,returnSide,activity) {
  const shade=returnSide?'#926547':'#547c78', mid=returnSide?'#c79568':'#84a79b';
  const r=8;
  oval(c,x+w*.56,y+h+14,w*.65,8,'#b5aa91');
  rect(c,x+11,y+h-1,9,15,'#566460');rect(c,x+w-20,y+h-1,9,15,'#566460');
  rect(c,x,y,w,h,gradient(c,x,0,x+w,0,[[0,shade],[.20,mid],[.39,returnSide?'#e5c39a':'#bacac0'],[.75,mid],[1,shade]]));
  oval(c,x+w/2,y+h,w/2,r,shade);oval(c,x+w/2,y,w/2,r,returnSide?'#dec29b':'#c4d2c8',shade,1.5);
  for(const frac of [.14,.66,.88]) {
    c.beginPath();c.ellipse(x+w/2,y+h*frac,w/2,6,0,0,Math.PI);c.strokeStyle=shade;c.lineWidth=2;c.stroke();
  }
  const top=y-9;rect(c,x+w*.35,top,w*.28,7,shade);
  oval(c,x+w*.49,top,w*.14,3,'#d6cbb2',shade);
  ladder(c,x+w-18,y+10,y+h+8);
  plate(c,returnSide?tr('回收罐','RECOVERY'):tr('供给罐','FEED RESERVE'),x+8,y+h*.35,w-34,activity,returnSide?orange:teal);
}
const Y = x => 283-178*x/M;
function tank(c,s) {
  const x=358, y=96, w=204, bottom=289, surface=Y(s.stock), p=s.r.policy;
  oval(c,470,312,134,11,'#ada791');
  for(const [a,b] of [[367,386],[530,554]]) {poly(c,[[a,bottom-4],[a+10,bottom-4],[b+5,309],[b-4,309]],'#5a6b65');}
  rect(c,x+2,y,w-4,bottom-y,gradient(c,x,0,x+w,0,[[0,'#bacac0'],[.1,'#e9eddd'],[.32,'#f8f1db'],[.7,'#e0e9da'],[1,'#a7bdb5']]));
  oval(c,x+w/2,bottom,w/2,10,'#91aaa1');
  c.save();c.beginPath();c.rect(x+3,y,w-6,bottom-y+7);c.clip();
  const fill=gradient(c,x,0,x+w,0,[[0,'#318c87'],[.19,'#55b3a3'],[.48,'#75c3ab'],[.78,'#4ca99a'],[1,'#318c87']]);
  rect(c,x+2,surface,w-4,Math.max(0,bottom-surface),fill);
  oval(c,x+w/2,bottom,w/2-3,7,fill);
  const ripple=Math.min(1,(bottom-surface)/16);
  oval(c,x+w/2,surface,w/2-3,6*ripple,'#a4dfbf','#468f7f',1);
  line(c,[[376,surface-1],[399,surface-3],[428,surface-3]],'#e0ead0',1.2);
  rect(c,x+13,y+2,7,bottom-y-5,'rgba(255,255,238,.34)');rect(c,x+w-23,y,4,bottom-y,'rgba(248,248,222,.3)');
  c.restore();
  for(const xe of [x,x+w])line(c,[[xe,y],[xe,bottom]],'#526e68',3);
  oval(c,x+w/2,y,w/2,10,'#a6bbb0','#5b736c',2);
  oval(c,x+w/2,y-2,w/2-8,6,'#c3d0bf');
  rect(c,432,y-12,57,8,'#82988d');oval(c,460,y-12,29,4,'#c9d4c1','#758b7d',1.3);
  line(c,[[x,bottom],[x+8,bottom+5],[x+33,bottom+9],[x+w-33,bottom+9],[x+w-8,bottom+5],[x+w,bottom]],'#526c64',2.3);
  const upper=Y(p.S);
  c.setLineDash([5,4]);line(c,[[x+8,upper],[x+w-2,upper]],orange,1.5);c.setLineDash([]);
  // The second meniscus is a short-lived outline of the pre-impulse state.
  if(s.flash>0) {
    c.save();c.globalAlpha=s.flash*.9;c.setLineDash([5,4]);line(c,[[x+6,Y(s.last.before)],[x+w-4,Y(s.last.before)]],s.last.up?teal:orange,2.8);c.restore();
  }
  const gaugeX=582;
  line(c,[[gaugeX,102],[gaugeX,Y(0)]],'#445e5a',2);
  for(let i=0;i<=16;i++)line(c,[[gaugeX, Y(M*i/16)],[gaugeX+(i%4===0?8:4),Y(M*i/16)]],'#6c8176',1.4);
  word(c,'S '+fixed(p.S),gaugeX+13,upper,12,'#784427',700);
  word(c,'0',gaugeX+13,Y(0),12,ink);
  poly(c,[[gaugeX-2,surface],[gaugeX-12,surface-4],[gaugeX-12,surface+4]],'#153f43');
  // A bolted analogue instrument mounted in front of the vessel.
  rect(c,407,159,107,47,'#2c484a');rect(c,410,162,101,41,'#354f4f');
  word(c,tr('工作罐库存','BUFFER STOCK'),460,172,9,'#c1d2be',680,'center');
  word(c,fixed(s.stock),460,190,20,'#fff2cf',730,'center');
  [411,510].forEach(z=>[163,202].forEach(v=>oval(c,z,v,1,1,'#aab7a6')));
}


const feedPath=[[130,249],[130,271],[247,271],[247,252],[358,252]];
const returnPath=[[562,237],[653,237],[653,183],[779,183],[779,145]];
const processPath=[[458,298],[458,332],[680,332]];
function pump(c,x,y,color,phase,active) {
  rect(c,x-23,y+12,49,6,'#52615c');
  rect(c,x-20,y-6,23,18,color);
  for(let i=0;i<4;i++)line(c,[[x-17+i*4,y-5],[x-17+i*4,y+9]],'#425c59',1.0);
  oval(c,x+9,y,13,13,color,'#405854',2);
  for(let j=0;j<4;j++){const angle=phase+j*Math.PI/2;line(c,[[x+9,y],[x+9+8*Math.cos(angle),y+8*Math.sin(angle)]],active?cream:'#b4c6ad',1.8);}
  oval(c,x+9,y,2,2,'#304c4b');
}
function inspector(s) {
  // Automatic valves execute the impulses. The technician walks the service aisle
  // towards the corresponding meter after a transfer, independently of stock.
  let x=393, target=393, previous=0, distance=0, direction=1, moving=false;
  function walk(until) {
    const delta=target-x, length=Math.min(Math.abs(delta),45*(until-previous));
    if(length>1e-8) { direction=Math.sign(delta); x+=direction*length; distance+=length; }
    moving=Math.abs(target-x)>1e-6;
    previous=until;
  }
  for(const e of s.r.events) {
    if(e.time>s.t)break;
    walk(e.time);target=e.up?307:645;
  }
  walk(s.t);
  return {x,direction,stride:moving?Math.sin(distance*.28):0};
}
function technician(c,s) {
  const {x,direction,stride}=inspector(s);
  c.save();c.translate(x,316);c.scale(direction,1);
  oval(c,0,0,9,2.3,'#a89e88');
  const swing=3.4*stride;
  line(c,[[-2,-11],[-2-swing,-6],[-2-1.4*swing,0]],'#304e51',3.2);
  line(c,[[1.5,-11],[2+swing,-5],[2+1.5*swing,0]],'#435a55',3.2);
  line(c,[[-2-1.4*swing,0],[-.2-1.4*swing,0]],'#273e42',2);
  line(c,[[2+1.5*swing,0],[4+1.5*swing,0]],'#273e42',2);
  poly(c,[[-3.5,-21],[2,-21],[4,-12],[-4,-11]],'#cb7c43');
  line(c,[[-3,-15],[3,-15]],'#f6d882',1.8);
  oval(c,.6,-24,3.1,3.8,'#ba8867');
  oval(c,.4,-27,3.5,2.5,'#f0c15d','#73634d',.6);
  line(c,[[-3.4,-26],[4.5,-26]],'#d39a44',1.25);
  line(c,[[2,-20],[5,-16],[6.6,-17.5]],'#455656',1.9);
  poly(c,[[5,-19],[9,-21],[11,-17],[7,-15]],'#e2d4ac');
  c.restore();
}
function scene(c,s) {
  background(c);
  const give=s.flash>0 && s.last.up, take=s.flash>0 && !s.last.up;
  reservoir(c,68,159,133,91,false,give);
  reservoir(c,715,146,131,113,true,take);
  drawPipe(c,feedPath,11);drawPipe(c,returnPath,11,'#c9b59b');
  drawPipe(c,processPath,9,'#b8c2b7');
  tank(c,s);
  const inColor=give?'#6cffe2':'#657773', outColor=take?'#ffdc89':'#766e5d';
  valve(c,306,252,give,teal);valve(c,690,183,take,orange);
  for(const z of [[335,252],[221,271],[587,237],[744,183],[498,332],[596,332]]) {
    line(c,[[z[0],z[1]-6],[z[0],z[1]+6]],'#455953',2);
  }
  if(give) dots(c,feedPath,(1-s.flash)*165,inColor,21);
  if(take) dots(c,returnPath,(1-s.flash)*230,outColor,21);
  pump(c,201,271,'#638b7e',give?(1-s.flash)*6.2:0,give);
  pump(c,617,237,'#bc8a5f',take?(1-s.flash)*6.2:0,take);
  // Process flow remains independent of the two policy-controlled lines.
  const increasing=s.seg.y>s.seg.x;
  dots(c,processPath,(increasing?-1:1)*s.t*40,'#fff3be',37);
  rect(c,677,317,120,27,'#677c71');rect(c,680,320,114,21,'#405953');
  word(c,increasing?tr('◂ 净流入','◂ NET INFLOW'):tr('净流出 ▸','NET OUTFLOW ▸'),736,331,12,'#e3e8c7',650,'center');
  // A mechanical floor scale records the instantaneous transaction beside its pipe.
  if(s.flash>0) {
    const ex=give?281:694, ey=give?195:133, color=give?'#156d64':'#965930';
    line(c,[[ex,ey+12],[ex,ey+21],[give?306:690,give?227:159]],color,1.8);
    rect(c,ex-34,ey-10,68,22,color);
    word(c,(give?'+':'−')+fixed(s.last.amount),ex,ey+2,14,'#fff2ce',700,'center');
  }
  // Caged lights indicate the pump that has just operated.
  for(const [px,py,active,colour] of [[100,144,give,teal],[830,130,take,orange]]) {
    rect(c,px-4,py,8,4,'#495a55');
    oval(c,px,py-3,3.5,6,active?colour:'#c5c3ab','#69746a',1);
    if(active){c.save();c.globalAlpha=.22*s.flash;oval(c,px,py-3,12,12,colour);c.restore();}
  }
  technician(c,s);
  // Perforated service catwalk and fall protection behind the inspection console.
  for(const x of [57,216,839,902]) {
    line(c,[[x,284],[x,305]],'#63766d',2);
    line(c,[[x,284],[x+23,284]],'#928b6b',2);
  }
}
function camera(c,left,top,width,height,s,zoom,center) {
  c.save();c.beginPath();c.rect(left,top,width,height);c.clip();
  const base=Math.min(width/960,height/365), k=base*zoom;
  const vx=clamp(center[0],Math.min(480,width/(2*k)),Math.max(480,960-width/(2*k)));
  const vy=clamp(center[1],Math.min(182.5,height/(2*k)),Math.max(182.5,365-height/(2*k)));
  rect(c,left,top,width,height,'#d3c5ac');
  c.translate(left+width/2-k*vx,top+height/2-k*vy);c.scale(k,k);scene(c,s);c.restore();
}
function strip(c,s,x,y,w,ht) {
  rect(c,x,y,w,ht,'#273f42');
  const narrow=w<600;
  word(c,tr('液位记录','LEVEL RECORDER'),x+13,y+13,narrow?12:13,'#e3e5cd',660);
  const event=s.last;
  const record=event?(event.up?tr('补入 +','Refill +'):tr('回收 −','Return −'))+fixed(event.amount)+tr('  ·  费用 ','  ·  fee ')+fixed(event.charge):tr('泵待命','Pumps on stand-by');
  word(c,record,x+w-12,y+13,narrow?11:13,'#e4d5aa',580,'right');
  const lx=x+17, ty=y+31, cw=w-34, ch=ht-40, r=s.r;
  const px=t=>lx+cw*t/duration, py=v=>ty+ch*(1-v/M);
  for(let i=0;i<=7;i++){
    const z=lx+cw*i/7;line(c,[[z,ty],[z,ty+ch]],'#435658',.8);
  }
  [0,r.policy.S].forEach(v=>{c.save();c.setLineDash([3,4]);line(c,[[lx,py(v)],[lx+cw,py(v)]],'#9b9481',.8);c.restore();});
  c.beginPath();c.moveTo(px(0),py(initial));
  for(const seg of r.segments){
    if(seg.start>s.t)break;
    const t=Math.min(s.t,seg.end), value=seg.x+(seg.y-seg.x)*(t-seg.start)/(seg.end-seg.start || 1);
    c.lineTo(px(seg.start),py(seg.x));c.lineTo(px(t),py(value));
  }
  c.strokeStyle='#a8d4c1';c.lineWidth=narrow?1.3:1.6;c.stroke();
  for(const e of r.events) {
    if(e.time>s.t)break;
    line(c,[[px(e.time),py(e.before)],[px(e.time),py(e.after)]],e.up?'#64e3c3':'#f9b373',2.1);
    oval(c,px(e.time),py(e.after),2.3,2.3,e.up?'#64e3c3':'#f9b373');
  }
  oval(c,px(s.t),py(s.stock),3.4,3.4,'#fff0be');
}
function draw(canvas,s,_data,_choice,_f,view) {
  const c=canvas.getContext('2d'),w=canvas.width,hgt=canvas.height;
  if(w<2||hgt<2)return;
  const narrow=w/hgt<1.35, U=narrow?480:960, scale=w/U, H=hgt/scale;
  const chartH=Math.min(narrow?108:82,H*.20), hdr=narrow?32:36, area=H-hdr-chartH;
  const target=s.last && s.flash>0 ? (s.last.up?345:592) : 474;
  c.save();c.scale(scale,scale);
  rect(c,0,0,U,H,'#d3c5ac');
  if(narrow && view===1 && area>250) {
    const small=Math.min(U*365/960,area*.49);
    camera(c,0,hdr,U,small,s,1,[480,182.5]);
    const bar=22;rect(c,0,hdr+small,U,bar,'#52675f');
    word(c,tr('工作罐 · 液位近景','BUFFER • SIGHT GLASS'),10,hdr+small+bar/2,11,cream,650);
    camera(c,0,hdr+small+bar,U,area-small-bar,s,2.25,[471,190]);
  } else {
    const fit=Math.max(U/960,area/365)/Math.min(U/960,area/365);
    const zoom=view===0?Math.max(1.74,Math.min(3.2,fit)):1;
    camera(c,0,hdr,U,area,s,zoom,view===0?[target,200]:[480,182.5]);
  }
  rect(c,0,0,U,hdr,ink);
  word(c,tr('工艺水缓冲站','Process-water buffer station'),13,hdr/2,narrow?15:17,cream,650);
  word(c,s.clock,U-13,hdr/2,narrow?12:14,'#d9d8bb',560,'right');
  strip(c,s,0,H-chartH,U,chartH);
  c.restore();
}
window.ORTOPIA_LABS.P0523={
  batch:null,title:tr('工艺水缓冲站：何时补入，何时回收？','At the buffer station: when to refill and when to return stock?'),
  action:tr('切换策略，观察同一条净流量路径如何引发不同的阀门动作。','Change the policy to see how the same net flow produces different pump orders.'),
  choices:[tr('归档网格策略','Archived grid policy'),tr('小批量调节','Small transfers'),tr('较低调节上限','Lower ceiling')],
  views:[tr('跟随调节阀','Follow the control valve'),tr('场景全景','Panorama')],duration:56,
  frame:stateAt,draw,chapters,
  scope:tr('水罐示意可连续分割的库存。初始库存 1.65，净流量采用方差率 2.00809 的零漂移布朗运动，经固定种子的高斯增量采样，以线段间的触界时刻展示瞬时调节。两种对照均满足补入量 ≤ 1.6099、回收量 ≤ 2.1106 和容量 ≤ 3.8101 的限制。每次补入的固定费为 2.2146，单位费为 0.2364；回收的固定费为 0.9673，单位费为 0.5816。持有费为每单位库存每单位时间 1.1359。路径累计成本计入实际转运及持有成本，长期平均成本按原始扩散模型的闭式公式计算。','The tank depicts divisible inventory. Every policy starts at 1.65 and uses an identical illustration of zero-drift Brownian flow with variance rate 2.00809. Seeded Gaussian increments are joined by straight lines; hitting a boundary triggers an instantaneous transfer. Both alternatives respect the 1.6099 refill limit, 2.1106 return limit and 3.8101 capacity. A refill costs 2.2146 plus 0.2364 per unit; a return costs 0.9673 plus 0.5816 per unit. Holding costs 1.1359 per unit of stock per unit of time. Path cost sums holding and transfer costs on the illustrated path. Long-run cost uses the original diffusion model’s closed-form average.')
};
})();
