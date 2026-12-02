/* Three medium/I001 policy replays. Prices are posted before each demand realization.
   State is computed without canvas coordinates; motion only stages the transfers. */
(() => {
'use strict';
const labs = window.ORTOPIA_LABS;
const en = document.documentElement.lang.startsWith('en');
const tr = (zh, english) => en ? english : zh;
const fmt = (n, digits = 2) => n.toLocaleString(en ? 'en-US' : 'zh-CN', { maximumFractionDigits: digits });
const clamp = x => Math.max(0, Math.min(1, x));
const ramp = (x, lo, hi) => clamp((x - lo) / (hi - lo));
const mix = (a, b, t) => a + (b - a) * t;
const unitPrice = d => (6.15 - d) / 0.77;

// On the +1 demand-shock path the archived NPZ selects mean demand 2
// for periods 1–36 and 1 thereafter until sale of the last copy at period 87.
function bookRun(choice) {
  const rows = [];
  let stock = 210, revenue = 0;
  for (let day = 1; day <= 105; day++) {
    const mean = choice === 2 ? 3 : choice === 1 || day <= 36 ? 2 : 1;
    const price = unitPrice(mean), demand = mean + 1, sold = Math.min(stock, demand);
    rows.push({ day, before: stock, sold, demand, price, cash: revenue });
    stock -= sold;
    revenue += sold * price;
  }
  return rows;
}
const bookRuns = [0,1,2].map(bookRun);
// A display clock slows down first opening, feedback repricing, and sellout.
// The skipped visual time still includes every checkout in the stock and till.
const bookPace = [[0,0],[.12,1],[.26,35],[.34,36],[.45,37],[.55,52],[.62,53],[.70,69],[.77,70],[.83,86],[.94,87],[1,105]];
function mapTime(f, knots) {
  const j = knots.findIndex((v,i) => i && f <= v[0]);
  if (j < 1) return knots.at(-1)[1];
  const [lo,a] = knots[j-1], [hi,b] = knots[j];
  return mix(a,b,(f-lo)/(hi-lo));
}
function tick(rows, time) {
  const i = Math.min(rows.length-1, Math.floor(time));
  return { ...rows[i], phase: clamp(time-i), index:i };
}
function bookFrame(data, choice, f) {
  const s = tick(bookRuns[choice], mapTime(f,bookPace));
  // One visitor per requested copy. Shelves release at pickup, cash at checkout.
  s.picked = 0; s.paid = 0;
  for(let i=0;i<s.sold;i++) {
    const progress = visitorProgress(s.phase,i,s.demand);
    if(progress >= .36) s.picked++;
    if(progress >= .73) s.paid++;
  }
  s.stock = s.before - s.picked;
  s.revenue = s.cash + s.paid*s.price;
  s.clock = tr('销售期 ','Period ') + s.day + ' / 105';
  s.caption = !s.before ? tr('本批书已经售罄，余下销售期无法补货。','The edition has sold out. No new copies can arrive before the deadline.')
    : choice === 0 && s.day === 37 ? tr('第 37 期开始时只剩 102 本。反馈策略提价，同一需求冲击下本期购买量从三本降至两本。','Period 37 opens with 102 copies. The feedback policy raises the price; the same demand shock now brings two buyers instead of three.')
    : tr('开期库存 ','Opening stock ') + fmt(s.before) + tr('，本期需求 ',' · requests ') + fmt(s.demand) + tr('。读者取书后到收银台结账。',' copies. Readers collect their copies before paying at the till.');
  s.metrics = [[tr('挂牌价','Posted price'),s.before?fmt(s.price):'—'], [tr('期初库存','Opening stock'),fmt(s.before)],
    [tr('货架余书','Copies on shelf'),fmt(s.stock)], [tr('累计实收','Till receipts'),fmt(s.revenue)]];
  return s;
}
function visitorProgress(phase,i,total) {
  const start = .13*i/Math.max(1,total-1);
  return ramp(phase,start,.85+start);
}

// An explicit common shock path in the continuous support [0,3] for fixed-policy
// comparison. Stock is immediately topped up and sales are the only demand feedback.
const refillShocks = [.5,2.875,3,.25,1.25,2.75,.75,1.75,2.625];
const refillPlans = [[5,4],[5,2.5],[6,4]];
function refillRun([price,target]) {
  let stock = 0, profit = 0;
  return refillShocks.map((shock,day) => {
    const demand = 4-price/2+shock, sold = Math.min(target,demand);
    const leftover = target-sold, lost=demand-sold, order=target-stock;
    const row = {day:day+1, before:stock, target, order, price, demand, sold, leftover, lost, profit};
    stock = leftover;
    profit += price*sold - 1.7*lost - .58*leftover;
    row.closedProfit = profit;
    return row;
  });
}
const refillRuns = refillPlans.map(refillRun);
function refillFrame(data,choice,f) {
  const s=tick(refillRuns[choice],f*refillShocks.length);
  const unloading=ramp(s.phase,.18,.36), filling=ramp(s.phase,.48,.73);
  s.stock=s.before+s.order*unloading-s.sold*filling;
  s.observed=s.phase>=.75?s.sold:0;
  s.closed=s.phase>=.8;
  s.clock=tr('营业日 ','Day ')+s.day+' / 9';
  s.caption=s.phase<.38
    ? tr('先补货，再看当天需求。店员从上日余量补到 ','Before demand arrives, the clerk tops up yesterday’s stock to ')+fmt(s.target)+tr(' 单位。',' units.')
    : s.lost>0 && s.phase>=.73
    ? tr('货罐售空。收银记录只有 ','The dispenser is empty. The till records ')+fmt(s.sold)+tr('；另有 ',' units; ')+fmt(s.lost,3)+tr(' 的需求离店，只有观察者看得见。',' units of unmet demand leave unseen by the seller.')
    : tr('顾客按量分装。收银机记录实际装出的量，剩余存货留到下一天。','The customer fills a container by weight. The till records the amount dispensed; leftover stock carries into tomorrow.');
  s.metrics=[[tr('补货量','Refill order'),fmt(s.order)], [tr('收银记录','Recorded sale'),fmt(s.observed,3)],
    [tr('店内余量','In dispenser'),fmt(s.stock,2)],[tr('累计利润（观察者）','Observer: settled profit'),fmt(s.closed?s.closedProfit:s.profit)]];
  return s;
}

// Direct serialization of solution.variables.policy_tree. Branch 1 is no order,
// branch 2 is an order. Decisions depend on the observed branch, never the latent law.
const ticketTree = [1,[1,[0,[0,[0,[0,[0,null,null],[0,null,null]],[0,[0,null,null],[0,null,null]]],[1,[0,[0,null,null],[0,null,null]],[1,[0,null,null],null]]],[1,[1,[0,[0,null,null],[0,null,null]],[1,[0,null,null],null]],[1,[1,[0,null,null],null],null]]],[1,[1,[1,[1,[0,null,null],[0,null,null]],[1,[0,null,null],null]],[1,[1,[0,null,null],null],null]],[1,[1,[1,[1,null,null],null],null],null]]],[1,[1,[1,[1,[1,[0,null,null],[1,null,null]],[1,[1,null,null],null]],[1,[1,[0,null,null],null],null]],[1,[1,[1,[1,null,null],null],null],null]],[1,[1,[1,[1,[0,null,null],null],null],null],null]]];
const windows = [70,91,74,85,80,81,88], batches=[2338,3039,2472,2839,2672,2705,2939];
const draws=[.85,.77,.70,.39,.26,.71,.16]; // common illustrative uniforms, curve A
const benchmarks=[60000,36000], slopes=[600,1000];
function posted(node,mode) { return mode===0 ? [6,10,20][node[0]] : mode===1 ? 10 : 6; }
function orderProbability(t,price,slope) { return price===20?0:(12000-slope*price)*windows[t]/(569*batches[t]); }
function expectedRevenue(mode,slope,t,stock,node) {
  if(t===7||!stock) return 0;
  const price=posted(node,mode), prob=orderProbability(t,price,slope),sold=Math.min(stock,batches[t]);
  const next=which=>mode===0?node[which]:null;
  const without=expectedRevenue(mode,slope,t+1,stock,next(1));
  if(!prob) return without;
  return (1-prob)*without+prob*(sold*price+expectedRevenue(mode,slope,t+1,stock-sold,next(2)));
}
const ticketRisk=[0,1,2].map(mode=>Math.max(...slopes.map((s,i)=>1-expectedRevenue(mode,s,0,6000,ticketTree)/benchmarks[i])));
function ticketRun(mode) {
  let stock=6000, cash=0,node=ticketTree;
  return windows.map((width,t)=>{
    const price=stock?posted(node,mode):20,yes=stock>0&&draws[t]<orderProbability(t,price,slopes[0]);
    const sold=yes?Math.min(stock,batches[t]):0;
    const row={day:t+1,before:stock,price,yes,sold,cash};
    if(stock&&mode===0)node=node[yes?2:1];
    stock-=sold;cash+=price*sold;
    return row;
  });
}
const ticketRuns=[0,1,2].map(ticketRun);
function ticketFrame(data,choice,f) {
  const s=tick(ticketRuns[choice],f*7);
  s.booked=s.phase>=.57?s.sold:0;
  s.stock=s.before-s.booked;s.revenue=s.cash+s.price*s.booked;
  s.clock=tr('报价窗口 ','Offer window ')+s.day+' / 7';
  s.caption=!s.before ? tr('最后一席已售出，余下窗口停止报价。','The last seat is sold. The office closes its remaining sales windows.')
    : s.phase<.55 ? tr('票务经理先公布本轮报价。只有收到团体订单，预留席位才会转为已售。','The office posts a quote before hearing from the group-sales desk. Seats change to sold only when an order arrives.')
    : s.yes ? tr('订单批量 ','Group request: ')+fmt(batches[s.index])+tr(' 席。库存上限允许出票 ',' seats. Available capacity releases ')+fmt(s.sold)+tr(' 席。',' tickets.')
    : tr('本窗口无人下单。这个零成交信号会进入下一次报价决策。','No order this window. The zero-sale observation is available for the next quote.');
  s.metrics=[[tr('本轮报价','Offer'),s.before?fmt(s.price):'—'],[tr('剩余席位','Seats available'),fmt(s.stock)],
    [tr('这条路径的收入','Receipts on path'),fmt(s.revenue)], [tr('两条需求曲线最坏期望遗憾','Worst expected regret, two curves'),fmt(100*ticketRisk[choice],2)+'%']];
  return s;
}

const ink='#263936', cream='#fff5db', brass='#d8a45c', wood='#805643';
function box(c,x,y,w,h,color,r=0) {
  c.fillStyle=color;
  if(r){ c.beginPath(); c.roundRect(x,y,w,h,r); c.fill(); } else c.fillRect(x,y,w,h);
}
function path(c,points,color,width) {
  c.beginPath(); points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  if(width){c.lineCap='round';c.lineJoin='round';c.lineWidth=width;c.strokeStyle=color;c.stroke();}
  else { c.closePath();c.fillStyle=color;c.fill(); }
}
function oval(c,x,y,rx,ry,color) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fillStyle=color; c.fill();
}
function word(c,text,x,y,size,color=ink,weight=650,align='center',width=900,serif=false) {
  c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+size+'px '+(serif?'Georgia, serif':'system-ui, sans-serif');
  c.fillStyle=color;c.fillText(text,x,y,width);
}
function grad(c,y,h,a,b){ const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
function walk(points,t){
  const pos=clamp(t)*(points.length-1),i=Math.min(points.length-2,Math.floor(pos));
  return [mix(points[i][0],points[i+1][0],pos-i),mix(points[i][1],points[i+1][1],pos-i)];
}
function person(c,x,y,k,seed,step,parcel=false,face=1) {
  const coat=['#447b82','#a45141','#be904b','#526e56','#655476'][seed%5],skin=['#d2a280','#a97454','#e3ba96','#bb8065'][seed%4];
  c.save();c.translate(x,y);c.scale(k*face,k);
  const stride=4*Math.sin(step*7),bob=Math.abs(stride)*.32;
  oval(c,0,0,16,4,'#342c2726');c.translate(0,-bob);
  path(c,[[-4,-19],[-5-stride,-8],[-7-stride*1.6,-1]],'#344445',4.5);
  path(c,[[4,-19],[4+stride,-8],[7+stride*1.6,-1]],'#4d5451',4.5);
  box(c,-10-stride*1.6,-3,8,3,'#2c3531',1.3);box(c,5+stride*1.6,-3,9,3,'#2c3531',1.3);
  path(c,[[-5,-42],[5,-42],[9,-32],[7,-17],[-8,-17],[-9,-31]],coat);
  path(c,[[-5,-37],[-9,-29],[-6-stride,-23]],skin,2.8);
  path(c,[[6,-37],[10,-30],[parcel?16:8+stride,-28]],skin,2.8);
  box(c,-3,-45,5,6,skin,1);oval(c,0,-49,7,8,skin);
  oval(c,-1,-53,7,4.5,'#463a35');box(c,-6,-54,3,8,'#463a35',1);
  if(seed%3===0)oval(c,-6,-50,3.2,4.6,'#463a35');
  oval(c,5.7,-49,1.6,2,skin);oval(c,3.5,-50,0.75,.72,'#463a35');
  path(c,[[-2,-40],[0,-34],[4,-40]],'#e7d9bc',1.6);
  if(seed%3!==1)path(c,[[-4,-31],[-4,-20]],'#ffffff32',1.4);
  box(c,2,-31,4,1.2,'#f6e2c47e');
  if(parcel==='jar'){
    box(c,9,-31,10,15,'#a9c5bd',2);box(c,10,-26,8,8,'#d7ae62');box(c,10,-32,8,3,'#637c71',1);
  }else if(parcel==='tickets'){
    box(c,8,-32,17,10,'#f4d49c',1.8);for(let j=0;j<3;j++)box(c,20,-31+j*3,1,1.5,'#8d6a49');
  }else if(parcel){box(c,9,-32,12,12,cream,1);box(c,10,-31,10,10,'#bc774c');box(c,11,-29,7,1.5,'#e9c28c');}
  c.restore();
}
function tileFloor(c,y,color,seam) {
  box(c,-300,y,1600,520-y,color);
  for(let i=-13;i<=13;i++) path(c,[[480+i*65,y],[480+i*150,530]],seam,1);
  for(const u of [.08,.21,.4,.66,.99])path(c,[[-60,mix(y,530,u)],[1030,mix(y,530,u)]],seam,1);
}
function lamp(c,x,y,tone) {
  path(c,[[x,-5],[x,y-17]],'#605a4c',2);
  path(c,[[x-5,y-18],[x+5,y-18],[x+16,y-3],[x+16,y],[x-16,y],[x-16,y-3]],tone);
  oval(c,x,y,13.5,2.8,'#ffe2a5');
}
function plant(c,x,y,k=1) {
  c.save();c.translate(x,y);c.scale(k,k);
  for(let j=-2;j<=2;j++){path(c,[[0,-15],[j*4,-31],[j*7,-50+Math.abs(j)*7]],'#667052',2);
    oval(c,j*6,-38+Math.abs(j)*4,4,9,j%2?'#708063':'#87916f');}
  path(c,[[-10,-16],[11,-16],[8,0],[-7,0]],'#ac7758');c.restore();
}
function book(c,x,y,shade) {
  const spines=['#bc7158','#5f7b70','#c6aa66','#61838d','#a39190','#b99c7a'];
  box(c,x,y,5.8,19,spines[shade%spines.length],.6);
  box(c,x+1,y+4,3.5,1.5,'#dfd2a9');box(c,x+1,y+16,3.5,1,'#e7d7b1');
}
function library(c,s) {
  box(c,-20,-25,1040,495,grad(c,0,360,'#e4cfa9','#f3e5cc'));
  tileFloor(c,310,'#d7bb93','#c6a986');
  // Afternoon light falls through the panes onto the aisle.
  path(c,[[27,315],[143,315],[390,443],[253,443]],'#fff3ca65');
  path(c,[[78,315],[87,315],[334,443],[321,443]],'#987b5a2e');
  path(c,[[203,350],[207,354],[96,354],[90,350]],'#987b5a2e');
  // Front door and fanlight overlook the pavement. The clerk works opposite the stacks.
  box(c,18,68,144,252,'#565e50',3);box(c,26,76,128,235,'#b7c3b2');
  box(c,31,100,118,158,grad(c,100,160,'#b9d5cb','#e4e2c9'));
  for(let j=0;j<4;j++){box(c,34+j*27,180-j%2*16,22,74+j%2*16,'#aeb9ab');box(c,37+j*27,187-j%2*16,7,13,'#cdd6c6');}
  path(c,[[92,77],[92,309]],'#596758',5);path(c,[[27,104],[154,104]],'#596758',5);
  box(c,129,213,4,20,brass,2);box(c,16,314,151,8,'#837f68');
  box(c,190,54,440,44,'#284d48',2);word(c,tr('限量书店','THE EDITION BOOKSHOP'),410,76,24,'#f8e5b5',550,'center',420,true);
  box(c,199,110,425,185,'#785a44',2);box(c,204,115,415,175,'#4d4135');
  let left=s.stock;
  for(let row=0;row<4;row++){
    for(let bay=0;bay<3;bay++){
      const shelfX=212+bay*138,base=151+row*38;
      for(let j=0;j<18;j++){
        const slot=row*54+bay*18+j;
        if(slot<left)book(c,shelfX+j*6.8,base-20,(row*3+bay+j)%9);
      }
      box(c,shelfX-5,base,136,5,'#bb8b60');box(c,shelfX-5,base+5,136,3,'#463c32');
    }
  }
  for(let j=0;j<4;j++)box(c,201+j*139,112,5,181,'#987650');
  box(c,196,290,433,15,wood);plant(c,177,306,.87);
  // Price board belongs to the shop; the date changes when a new offer is posted.
  box(c,670,74,191,97,'#80573f',4);box(c,675,79,181,87,'#30483f',2);
  word(c,tr('今日书价','TODAY’S PRICE'),766,98,12,'#d0c8a8',600);
  word(c,s.before?fmt(s.price):tr('售罄','SOLD OUT'),766,133,31,cream,650);
  lamp(c,119,49,'#7a8c76');lamp(c,484,34,'#8d7b59');lamp(c,757,47,'#758474');
  person(c,795,277,1.27,1,0);
  // Stacked wrapping paper, brass desk bell and the till at the pickup counter.
  for(let j=0;j<3;j++){box(c,712+j%2,238-j*4,34,4,j%2?'#a49a7c':'#dad3a8',1);box(c,714,239-j*4,29,1,'#ece3c5');}
  oval(c,759,238,5,3,'#cdaf70');box(c,756,239,8,2,'#795b3f');
  box(c,702,247,162,44,'#a66f4d',2);box(c,699,241,170,8,'#614e42',2);
  box(c,807,222,26,16,'#405657',2);box(c,811,224,19,9,'#a2bfaa');box(c,820,237,4,5,'#405657');
  for(let j=0;j<6;j++)box(c,710+j*24,258,2,24,'#bc8760');plant(c,915,307,1.4);
  const route=[[38,345],[192,335],[366,316],[516,316],[699,340],[787,306],[861,333],[961,387]];
  for(let i=0;i<s.demand;i++){
    const t=visitorProgress(s.phase,i,s.demand);
    if(s.before===0)break;
    const [x,y]=walk(route,t);
    person(c,x-i*9,y+i*5,.9+i*.035,(s.day+i)%17,t*6,i<s.sold&&t>=.36);
  }
  if(!s.before){box(c,317,180,167,49,'#b98c5a',2);word(c,tr('本批已售罄','EDITION SOLD OUT'),400,205,18,'#342f29',650);}
  word(c,tr('库存','ON SHELF')+'  '+fmt(s.stock),412,282,16,cream,680);
}

function dispenser(c,x,y,level) {
  const h=104;
  box(c,x-32,y,64,h,'#9da9a0',7);box(c,x-27,y+4,54,h-10,'#d5e1d9',6);
  const fill=clamp(level/6)*(h-12);
  box(c,x-24,y+h-9-fill,48,fill,'#dcae55');
  for(let j=0;j<55;j++){const xx=x-20+(j*17%40), yy=y+h-11-(j*31%(h-15));if(yy>y+h-9-fill)oval(c,xx,yy,1.4,.85,'#ac823f');}
  for(let j=1;j<6;j++)box(c,x+12,y+h-8-j*(h-12)/6,11,1.6,'#66776a');
  box(c,x-32,y-5,64,9,'#70837c',4);path(c,[[x-23,y+h-5],[x+22,y+h-5],[x+5,y+h+13],[x-5,y+h+13]],'#758680');
  box(c,x-5,y+h+9,10,9,'#445c58');box(c,x+4,y+h,13,3,'#a94e38');
}
function refill(c,s) {
  box(c,-25,-25,1040,500,grad(c,0,270,'#bdc9be','#f4e4bc'));
  // Street-facing bulk grocer, shuttered receiving bay and a separate service counter.
  for(let i=0;i<9;i++){const x=-30+i*128;box(c,x,70+i%3*13,120,160,'#a4aea1');for(let j=0;j<3;j++)box(c,x+10+j*34,99+i%3*13,18,32,'#c5cbb7');}
  tileFloor(c,280,'#d3c7ae','#bfb49d');
  box(c,39,96,213,184,'#7c8272');box(c,48,105,195,171,'#777e71');
  for(let j=0;j<12;j++)box(c,49,110+j*12,193,1.8,'#a4a797');
  box(c,21,74,244,32,'#53675d',2);word(c,tr('后场收货','RECEIVING'),142,90,18,'#f5e7c4');
  for(let j=0;j<4;j++){let x=57+j*29,y=275-j%2*6;box(c,x,y-23,28,23,'#af8d64',3);path(c,[[x+2,y-15],[x+25,y-15]],'#ceb18a',2);}
  // A handcart lane connects the receiving shutter to the scale.
  path(c,[[33,303],[289,303],[410,353],[115,353]],'#f3e0b83b');
  for(let i=0;i<7;i++)box(c,49+i*28,282,14,2,'#986b42');
  box(c,301,88,545,195,'#b7644c');box(c,321,106,504,169,'#424f47');
  box(c,345,119,455,150,'#e9dbb7');
  for(let j=0;j<9;j++){
    const x=324+j*55;
    path(c,[[x,79],[x+55,79],[x+65,113],[x+7,113]],j%2?'#d38b69':'#f1ddae');
    box(c,x+7,113,55,11,j%2?'#af6b50':'#e1c892',2);
  }
  box(c,302,48,550,32,'#34584f');word(c,tr('谷物散装铺','THE GRAIN REFILL'),576,65,22,'#f7e8c4',600,'center',520,true);
  box(c,801,166,37,114,'#855e47');box(c,382,245,357,57,'#9a7450',2);box(c,378,238,367,10,'#655e4c',2);
  // Containers on the rear display, with lids and paper bands; the centre hopper alone meters the modelled product.
  box(c,349,208,109,5,'#816f54');
  for(let j=0;j<4;j++){const x=356+j*24;box(c,x,181,17,26,'#bbc8ad',3);box(c,x+2,188+j%3*2,13,17-j%3*2,'#ccaa6b',2);box(c,x-1,179,19,4,'#82826d',1);box(c,x+3,191,11,6,'#eee0b9');}
  person(c,722,280,1.22,3,0);
  dispenser(c,497,129,s.stock);
  box(c,597,151,117,54,'#3d514b',3);word(c,tr('收银记录','TILL RECORD'),655,164,12,'#ccd9c9');
  word(c,fmt(s.observed,3),655,187,23,cream);
  box(c,684,238,61,10,'#655e4c',2);box(c,684,248,57,38,'#98724f');plant(c,912,286,.83);
  const delivery=ramp(s.phase,.02,.22), unload=ramp(s.phase,.18,.36);
  const cartX=mix(116,451,delivery);
  if(s.phase<.42){
    person(c,cartX-22,344,1,2,delivery*6);
    box(c,cartX-4,324,65,5,'#586861');path(c,[[cartX-8,307],[cartX-4,327]],'#586861',3);
    for(let j=0;j<2;j++)oval(c,cartX+4+j*45,333,5,5,ink);
    const bags=Math.ceil(s.order*(1-unload));
    for(let j=0;j<bags;j++){const x=cartX+(j%3)*17,y=321-Math.floor(j/3)*16;oval(c,x+11,y-7,10,9,'#c6a472');box(c,x+6,y-17,9,3,wood);}
  }
  if(s.phase>.18&&s.phase<.36){
    c.save();c.translate(479,127);c.rotate(.8);box(c,-19,-24,32,26,'#c4a06d',5);box(c,6,-4,9,5,'#8b7253');c.restore();
    const flow=ramp(s.phase,.18,.36);
    for(let j=0;j<8;j++){const u=(flow*3+j/8)%1;oval(c,486+u*10,129+u*22,1.35,.95,'#d5a441');}
  }
  if(s.phase>=.3){
    const t=ramp(s.phase,.30,.99);
    const [x,y]=s.phase<.49 ? walk([[842,350],[659,338],[521,305]],ramp(s.phase,.30,.49))
      : s.phase<.73 ? [521,305] : walk([[521,305],[661,328],[800,355],[958,378]],ramp(s.phase,.73,1));
    person(c,x,y,1.1,7,t*5,s.phase>.72?'jar':false);
    // A transparent measuring jar visibly fills only under the dispensing nozzle.
    if(s.phase>=.40&&s.phase<=.76){box(c,482,250,30,33,'#a6bcb3',3);const h=ramp(s.phase,.48,.73)*24;box(c,486,278-h,22,h,'#d7a94f');
      if(s.phase>=.49&&s.phase<.73)path(c,[[497,245],[497,268]],'#cc9f4b',2);}
    if(s.lost>0&&s.phase>=.74){
      const away=ramp(s.phase,.74,1);
      person(c,mix(650,944,away),mix(321,350,away),.96,9,away*6,false,1);
      word(c,tr('空手离店','UNFILLED'),mix(650,944,away)-5,mix(321,350,away)-66,13,'#904b37',750,'center',100);
    }
  }
  box(c,849,200,77,61,'#6e5944',4);box(c,853,204,69,52,'#3f5549');
  word(c,tr('单价','PRICE'),888,216,11,cream);word(c,fmt(s.price),888,240,23,cream);
}

function theatre(c,s) {
  box(c,-40,-20,1050,485,grad(c,0,340,'#162d43','#638283'));
  for(let i=0;i<84;i++)oval(c,(17+i*113)%960,9+(i*59)%109,i%4?1:1.5,1,'#cfccb0');
  oval(c,872,42,17,17,'#f6d99a');oval(c,880,38,16,16,'#203d4f');
  // A cutaway auditorium with balcony, stage curtain, aisles and a street box office.
  box(c,33,75,585,240,'#39404c',7);
  box(c,46,82,559,218,'#703e46');
  path(c,[[47,85],[604,85],[570,115],[78,115]],'#ba885f');
  path(c,[[52,83],[130,84],[122,129],[94,173],[60,180]],'#9d5252');
  path(c,[[602,83],[529,84],[537,129],[566,170],[598,180]],'#9d5252');
  for(let j=0;j<9;j++){let x=58+j*8;path(c,[[x,89],[x-3,142-j*3]],'#82434a',2);}
  box(c,145,111,357,30,'#323d44');word(c,tr('预售座席','RESERVED SEATING'),323,127,17,'#f0d4a0',600,'center',345,true);
  // A small lamp denotes 50 seats; cutoff of a partially sold block is drawn fractionally.
  const booked=(6000-s.stock)/50;
  for(let r=0;r<6;r++){
    const y=151+r*22;
    path(c,[[67,y+14],[576,y+14]],'#785455',2);
    for(let col=0;col<20;col++){
      const x=79+col*23+(col>=10?17:0),fraction=clamp(booked-(r*20+col));
      box(c,x,y+1,16,10,'#5b6570',3);box(c,x-1,y+11,18,3,'#87908b',1.4);
      if(fraction){oval(c,x+8,y+5,12,8,'#e8b86218');box(c,x,y+1,fraction*16,10,'#deb063',2);box(c,x+1,y+2,Math.max(.8,13*fraction),2,'#f1ce87');}
    }
  }
  // Footlights and gilt balcony moulding.
  for(let j=0;j<23;j++)oval(c,54+j*24,303,1.6,1.3,'#dfba7d');
  box(c,41,284,569,16,'#ad875e');word(c,tr('每盏座席灯代表 50 席','ONE SEAT LIGHT = 50 SEATS'),325,293,10,'#322c31',650);
  for(const x of [41,592]){box(c,x,78,13,210,'#9d795f');box(c,x-4,75,21,7,brass);}
  tileFloor(c,313,'#52696a','#617677');
  path(c,[[649,312],[906,312],[960,380],[818,383]],'#f1c98918');
  for(let j=0;j<2;j++){const x=634+j*287;path(c,[[x,313],[x,198]],'#35484b',4);
    box(c,x-6,307,12,8,'#35484b',2);path(c,[[x-8,196],[x+8,196],[x+6,211],[x-6,211]],'#e8c998');
    path(c,[[x-10,196],[x,186],[x+10,196]],'#3a4b4e');oval(c,x,202,14,14,'#ffe3aa12');}
  box(c,650,95,249,214,'#a57254',3);box(c,662,147,225,104,'#e3c298');
  box(c,651,91,247,48,'#b68e5c',6);box(c,659,98,231,34,'#5d3e3a',4);
  word(c,tr('剧场售票','BOX OFFICE'),775,115,23,cream,600,'center',200,true);
  for(let j=0;j<19;j++){oval(c,660+j*12,93,2,2,'#ffe8ae');oval(c,660+j*12,137,2,2,'#ffe8ae');}
  box(c,675,154,111,85,'#536762',3);box(c,681,160,99,71,'#90a6a0',2);
  person(c,737,259,1.08,3,0);box(c,674,231,114,17,'#705448');
  path(c,[[689,166],[708,166],[685,213]],'#f2eadb45');path(c,[[718,166],[726,166],[687,226]],'#f2eadb28');
  box(c,795,155,82,83,'#334b49',3);word(c,tr('本轮票价','OFFER'),836,173,12,'#eadaba');
  word(c,s.before?fmt(s.price):'—',836,204,28,'#ffdf92');
  box(c,648,249,253,11,'#6b4b41');for(let i=0;i<12;i++)box(c,665+i*19,271,2,32,'#c39b77');
  const t=s.phase;
  // The illuminated dispatch line is an offer to a group agent, not a guaranteed sale.
  const signal=walk([[734,186],[712,178],[681,186],[650,205],[619,211]],ramp(t,.16,.50));
  if(s.before&&t>.16&&t<.50)oval(c,signal[0],signal[1],5,3,'#ffe5a2');
  if(s.before){
    const buyer=walk([[953,355],[861,336],[790,315],[750,308],[784,324],[854,353],[945,379]],t);
    person(c,buyer[0],buyer[1],1.12,s.index+4,t*7,s.booked>0?'tickets':false);
    if(t>=.57){
      const msg=s.yes?'+'+fmt(s.sold):tr('未下单','NO ORDER');
      box(c,679,259,100,25,s.yes?'#345f56':'#5b4f4b',3);word(c,msg,729,272,14,'#ffedc4',700);
    }
  }else{
    box(c,673,169,116,33,'#67463f',3);word(c,tr('售罄','SOLD OUT'),731,186,17,cream);
  }
  for(let j=0;j<3;j++){
    const x=48+j*44;oval(c,x,353,7,3,'#384c4e');path(c,[[x,351],[x,327]],'#beaa78',3);oval(c,x,325,4,4,'#d5ba7e');
    if(j<2)path(c,[[x,327],[x+22,338],[x+44,327]],'#974f49',3);
  }
}

const themes = {
  book:{ draw:library, bg:'#dbbf9b',ink:'#334f46',pale:'#eee2c9',focus:s=>[s.phase<.50?377:735,260],
    name:tr('限量版图书 · 库存与定价','Limited edition · stock & pricing'),
    detail:s=>[tr('当前货架','COPIES ON SHELF'),fmt(s.stock)+' / 210',tr('累计实收','TILL RECEIPTS'),fmt(s.revenue)] },
  refill:{ draw:refill, bg:'#d5c8ac',ink:'#36564d',pale:'#ece4cf',focus:s=>[s.phase<.32?275:548,240],
    name:tr('散装谷物 · 补货与销售记录','Bulk goods · replenishment & sales'),
    detail:s=>[tr('店员可见的销量','SALE VISIBLE TO CLERK'),fmt(s.observed,3),tr('罐中余量','IN DISPENSER'),fmt(s.stock,2)] },
  ticket:{ draw:theatre, bg:'#52696a',ink:'#273e49',pale:'#d7d6bd',focus:s=>[s.phase<.57?758:370,s.phase<.57?220:197],
    name:tr('剧场预售 · 七次报价','Theatre advance sales · seven offers'),
    detail:s=>[tr('可售席位','SEATS AVAILABLE'),fmt(s.stock),tr('本窗口出票','TICKETS THIS WINDOW'),fmt(s.booked)] }
};
function scenePart(c,pane,draw,state,zoom,focus){
  const [x,y,w,h]=pane;
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  const scale=zoom*Math.min(w/960,h/405);
  let tx=x+w/2-focus[0]*scale, ty=y+h/2-focus[1]*scale;
  if(scale*960>w)tx=Math.min(x,Math.max(x+w-960*scale,tx));
  if(scale*405>h)ty=Math.min(y,Math.max(y+h-405*scale,ty));
  c.translate(tx,ty);c.scale(scale,scale);draw(c,state);c.restore();
}
function paintScene(kind,canvas,s,view) {
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,theme=themes[kind];
  if(w<2||h<2)return;
  const narrow=w/h<1.38, units=narrow?520:960, k=w/units, H=h/k;
  c.save();c.scale(k,k);box(c,0,0,units,H,theme.bg);
  const header=narrow?35:40,footer=narrow?59:62;
  box(c,0,0,units,header,theme.ink);
  word(c,theme.name,18,header/2,narrow?16:18,'#f5e9ca',600,'left',units-159,true);
  word(c,s.clock,units-16,header/2,15,'#e0c89b',550,'right',152);
  const usable=H-header-footer, focus=theme.focus(s);
  if(narrow&&view===1) {
    const top=Math.min(usable*.52,units*405/960);
    scenePart(c,[0,header,units,top],theme.draw,s,1,[480,200]);
    const band=26;
    box(c,0,header+top,units,band,theme.ink);
    word(c,tr('交易近景','TRANSACTION DETAIL'),16,header+top+band/2,13,cream,600,'left',250);
    scenePart(c,[0,header+top+band,units,usable-top-band],theme.draw,s,2.35,focus);
  }else{
    scenePart(c,[0,header,units,usable],theme.draw,s,view===0?(narrow?2.8:1.52):1,view===0?focus:[480,199]);
  }
  box(c,0,H-footer,units,footer,theme.ink);
  const details=theme.detail(s);
  [[.08,0],[.56,2]].forEach(([x,j])=>{
    word(c,details[j],units*x,H-footer+16,12,'#dacaa7',600,'left',units*.40);
    word(c,details[j+1],units*x,H-footer+39,23,'#fff5d9',650,'left',units*.40,true);
  });
  c.restore();
}
const cameras=[tr('跟随交易','Transaction detail'),tr('场景全景','Panorama')];
labs.P0515={
  batch:null,title:tr('限量书店：库存吃紧时何时提价？','The limited-edition bookshop: when should the price rise?'),
  action:tr('在同一条旺销路径上比较三种定价规则。','Compare three price rules on the same strong-demand path.'),
  choices:[tr('归档反馈定价','Archived feedback'),tr('锁定开售价','Hold opening price'),tr('全程折价','Markdown throughout')],
  views:cameras,duration:40,frame:bookFrame,draw:(c,s,d,m,f,v)=>paintScene('book',c,s,v),
  chapters:()=>[[.01,tr('首次开售','Opening quote')],[.345,tr('第 37 期提价','Period 37 repricing')],[.779,tr('开售价方案售罄','Opening-price sellout')],[.945,tr('反馈方案售罄','Feedback sellout')]].map(([at,label])=>({at,label})),
  scope:tr('图书是单品零售的场景示意。105 期从 210 件开始，保持连续 +1 的共同需求冲击；归档四价反馈表在第 37 期提价。展示路径实收，归档在完整随机模型中的期望收入为 1,124.0220。','Books illustrate one non-replenishable product. All 105 periods start from the same 210 copies and use a repeated +1 demand shock. The archived four-price table raises the quote in period 37. Receipts are pathwise; the archive’s full expected revenue is 1,124.0220.')
};
labs.P0516={
  batch:null,title:tr('散装谷物柜台：售罄后，收银机能看到什么？','At the grain counter: what can the till see after a stockout?'),
  action:tr('在同一组需求冲击下改变定价或开市备货量。','Change the shelf target or price under identical demand shocks.'),
  choices:[tr('归档：价 5，备 4','Archive: price 5, stock 4'),tr('少备货：价 5，备 2.5','Lean stock: 5 / 2.5'),tr('提价：价 6，备 4','Raise price: 6 / 4')],
  views:cameras,duration:42,frame:refillFrame,draw:(c,s,d,m,f,v)=>paintScene('refill',c,s,v),
  chapters:()=>[[.023,tr('首日补货','First refill')],[1.76/9,tr('第二日售罄反馈','Day 2 receipt')],[3.89/9,tr('第四日剩货','Day 4 carryover')],[8.94/9,tr('最后日结','Last close')]].map(([at,label])=>({at,label})),
  scope:tr('谷物展示可分割的库存。回放 30 期中的前 9 期，使用连续噪声允许区间中的同一组示例取值。价格和备货目标取自归档的固定策略。丢失需求和已结利润仅供观察者查看，不能反馈给店员。归档两种环境的 30 期期望利润分别为 378.1333 和 423.5。','Bulk grain represents divisible stock. Nine of 30 days use one illustrative shock sequence within the continuous support. The archived fixed policy sets price 5 and stock target 4. Only the observer sees unmet demand and settled profit. Over all 30 days, archived expected profits are 378.1333 and 423.5 under the two environments.')
};
labs.P0522={
  batch:null,title:tr('剧场票房：七轮报价如何管理六千个席位？','At the box office: seven quotes for 6,000 seats'),
  action:tr('保持同一潜在需求曲线及随机抽签，比较反馈报价和固定票价。','Compare the feedback tree with a fixed price under the same hidden curve and order draws.'),
  choices:[tr('归档报价树','Archived quote tree'),tr('固定高价 10','Always quote 10'),tr('固定低价 6','Always quote 6')],
  views:cameras,duration:40,frame:ticketFrame,draw:(c,s,d,m,f,v)=>paintScene('ticket',c,s,v),
  chapters:()=>[[.02,tr('首次挂牌','First quote')],[2.2/7,tr('连续空单后','After two quiet windows')],[3.63/7,tr('第四窗口回单','Window 4 reply')],[6.85/7,tr('最后窗口','Last window')]].map(([at,label])=>({at,label})),
  scope:tr('剧场座席是单一易失库存的示意。每一盏灯代表 50 席。有限模型含两条需求曲线、七个窗口和成批订单，回放在第一条曲线上使用固定示例抽签。最坏期望遗憾单独遍历两条曲线及全部可能的订单历史，归档为 27.56%。','Theatre seats represent one perishable product. Each light stands for 50 seats. The finite model has two curves and seven batch-order windows. Playback uses illustrative common draws on curve one. Worst expected regret separately integrates all possible order histories on both curves; the archived value is 27.56%.')
};
})();
