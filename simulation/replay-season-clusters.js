/* Bilingual, case-specific witnesses for the medium/I001 policies. */
(() => {
'use strict';
const en = document.documentElement.lang.startsWith('en');
const t = (zh, eng) => en ? eng : zh;
const clamp = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ease = x => { const u=clamp(x); return u*u*(3-2*u); };
const pct = x => (100*x).toFixed(1)+'%';
const logistic = x => 1/(1+Math.exp(-x));

function rect(g,x,y,w,h,fill){ g.fillStyle=fill;g.fillRect(x,y,w,h); }
function rounded(g,x,y,w,h,r,fill){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();
}
function path(g,points,fill){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();
}
function stroke(g,points,color,width=2){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.stroke();
}
function oval(g,x,y,rx,ry,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
}
function label(g,value,x,y,size,color='#223c40',align='center',weight=650){
  g.font=weight+' '+size+'px system-ui, "Microsoft YaHei", sans-serif';g.fillStyle=color;
  g.textAlign=align;g.textBaseline='middle';g.fillText(String(value),x,y);
}
function gradient(g,y1,y2,from,to){
  const a=g.createLinearGradient(0,y1,0,y2);a.addColorStop(0,from);a.addColorStop(1,to);return a;
}
function pill(g,value,x,y,color){
  g.font='650 15px system-ui, "Microsoft YaHei", sans-serif';
  const w=g.measureText(value).width+22;rounded(g,x-w/2,y-12,w,24,10,color);
  label(g,value,x,y,15,'#fff9e8');
}
function walker(g,x,y,step,id,bag=true,direction=1,scale=1){
  const coats=['#ab5038','#2e7777','#bd8843','#545d89','#967288'];
  const skin=['#cc976e','#ebba93','#9d684d','#e7ac7d'][id%4], dark='#374348';
  const d=Math.sin(step)*4;
  g.save();g.translate(x,y);g.scale(scale*direction,scale);
  oval(g,1,1,17,4,'rgba(32,44,45,.16)');
  stroke(g,[[-5,-24],[-5+d,-12],[-6+2*d,-2]],dark,5);
  stroke(g,[[4,-23],[4-d,-11],[5-2*d,-2]],'#485058',5);
  stroke(g,[[-7+2*d,-1],[-2+2*d,-1]],'#383637',4);
  stroke(g,[[4-2*d,-1],[10-2*d,-1]],'#383637',4);
  path(g,[[-7,-43],[3,-46],[10,-39],[8,-20],[-10,-20]],coats[id%5]);
  stroke(g,[[-3,-39],[-7,-31],[-12-d,-25]],coats[id%5],5);
  stroke(g,[[4,-38],[7,-31],[11+d,-26]],skin,4);
  rect(g,-2,-49,6,7,skin);oval(g,1,-54,8,9,skin);
  path(g,[[-7,-52],[-9,-57],[-4,-64],[2,-65],[8,-60],[9,-56],[0,-59],[-3,-54]],dark);
  if(bag){
    stroke(g,[[-12-d,-24],[-19,-14]],'#666661',2);
    rounded(g,-29,-17,15,16,3,'#927652');rect(g,-25,-16,2,13,'#d3b98c');oval(g,-25,0,2,2,dark);oval(g,-17,0,2,2,dark);
  }
  g.restore();
}
function stage(canvas,follow,focus,sky,paint,footer){
  const box=canvas.getBoundingClientRect(),w=box.width,h=box.height;
  if(!w||!h)return;
  const g=canvas.getContext('2d');g.save();
  g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  const mobile=w<650,foot=mobile?Math.min(138,h*.35):Math.max(65,Math.min(100,h*.18));
  const ph=h-foot, worldW=1080, worldH=415;
  const zoom=follow?(mobile?Math.min(w/405,ph/214):Math.min(w/725,ph/291)):Math.min(w/worldW,ph/worldH);
  // Keep panorama intact. On narrow screens use the extra vertical space for the instrument.
  const x=follow?Math.min(0,Math.max(w-worldW*zoom,w/2-focus[0]*zoom)):(w-worldW*zoom)/2;
  const hasInset=mobile&&!follow&&ph-worldH*zoom>58;
  const y=follow?Math.min(0,Math.max(ph-worldH*zoom,ph*.51-focus[1]*zoom)):hasInset?0:(ph-worldH*zoom)*.5;
  rect(g,0,0,w,h,sky);g.save();g.beginPath();g.rect(0,0,w,ph);g.clip();g.translate(x,y);g.scale(zoom,zoom);paint(g);g.restore();
  if(hasInset){
    const top=worldH*zoom, ih=ph-top, detailZoom=w/425;
    g.save();g.beginPath();g.rect(0,top,w,ih);g.clip();
    const insetX=Math.max(w-worldW*detailZoom,Math.min(0,w*.52-focus[0]*detailZoom));
    const insetY=top+Math.max(ih-worldH*detailZoom,Math.min(0,ih*.52-focus[1]*detailZoom));
    g.translate(insetX,insetY);g.scale(detailZoom,detailZoom);paint(g);g.restore();
    rect(g,0,top,w,2,'#f4e9cc');
    const badge=t('现场特写','DETAIL');rounded(g,5,top+5,en?57:62,18,3,'#33494b');label(g,badge,10,top+14,11,'#fff4da','left');
  }
  footer(g,w,ph,h-ph,mobile);g.restore();
}

// Published policy.npz, positive-stock keys along the demonstration draw path.
// Each key encodes stock and four historical price/outcome counts in base 32.
const rooms = 2, periods=6;
const uniforms=[.5118216247,.9504636963,.1441596127,.9486494471,.3118314520,.4233264490,
  .8277025938,.4091991364,.5495936877,.0275591132,.7535131087,.5381433132,
  .3297317165,.7884287034,.3031948293,.4534978895,.1340416972,.4031129864];
const archivedPrices=[2,2,2,2,2,2, 2,2,2,1,2,1, 2,2,1,2,2,null];
function roomRun(plan){
  let stock=rooms,cash=0,belief=.5;
  return uniforms.map((u,i)=>{
    if(i%periods===0)stock=rooms;
    const before=stock, previousCash=cash, prior=belief;
    const price=stock?(plan===0?archivedPrices[i]:plan===1?2:1):null;
    const bought=price!==null&&u<logistic(1.375-1.1875*price);
    if(price!==null){
      const odds=[2.5*(.25**price),5.25*(.4**price)];
      const l=odds.map(x=>bought?x/(1+x):1/(1+x));
      belief=prior*l[1]/((1-prior)*l[0]+prior*l[1]);
    }
    if(bought){stock--;cash+=price;}
    return {season:1+Math.floor(i/periods),period:1+i%periods,price,bought,before,stock,cash,previousCash,belief,prior};
  });
}
const roomRuns=[0,1,2].map(roomRun);
const roomTitle=t('海湾旅馆的两间可订房','Two rooms at the harbour inn');
function roomFrame(_,choice,f){
  const index=Math.min(17,Math.floor(f*18)), phase=Math.min(1,f*18-index);
  const row=roomRuns[choice][index],settled=phase>=.56,stock=settled?row.stock:row.before;
  const money=settled?row.cash:row.previousCash, belief=settled?row.belief:row.prior;
  const closed=row.period===6 && phase>.85;
  const when=t('第 '+row.season+' 季 · 时段 '+row.period,'Season '+row.season+' · Period '+row.period);
  let caption;
  if(row.price===null)caption=t('两个房晚已订完。这一时段没有报价，也没有新的需求观测。','Both room nights are booked. This period generates no offer and no demand observation.');
  else if(!settled)caption=t('一名旅客询价。前台可以报 1 或 2；成交会占用本季一个房晚。','A traveller requests a room. The clerk can quote 1 or 2. A booking uses one of this season’s room nights.');
  else if(row.bought)caption=t('旅客接受报价 '+row.price+'，带走订房凭证。本季还可订 '+stock+' 间。','The traveller accepts '+row.price+' and takes a reservation slip. '+stock+' room nights remain this season.');
  else caption=t('旅客放弃报价 '+row.price+'，从码头离开。房晚留给后面的旅客，这次拒绝仍会影响学习。','The traveller declines '+row.price+' and leaves by the pier. The room stays available and the refusal still informs future pricing.');
  if(row.season===3&&row.period===6&&phase>.85)caption=t('最后一季结束。未订房晚失效，三季收入已结算。','The final selling season has closed. Unsold room nights expire and the three-season revenue is settled.');
  else if(row.period===6&&phase>.85&&row.stock>0)caption=t('本季结束，剩余 '+row.stock+' 个房晚失效。下一季有两间新房可订，前台仍保留之前的反馈。','The date closes with '+row.stock+' unsold room night(s). Next season starts with two fresh rooms and carries the sales history forward.');
  return {index,phase,row,stock,money,belief,settled,closed,clock:when,caption,
    metrics:[[t('本期报价','Posted price'),closed?'—':(row.price??'—')],[t('本季可订房晚','Room nights left'),closed?0:stock],[t('累计实收','Revenue collected'),money],[t('旺需求模型的后验权重','High-demand model weight'),pct(belief)]]};
}
function hills(g,y,color,amp){
  const pts=[[0,210],[0,y]];
  for(let i=0;i<=60;i++)pts.push([18*i,y-amp*(.48+.26*Math.sin(i*.31)+.22*Math.sin(i*.52+1.3))]);
  pts.push([1080,210]);path(g,pts,color);
}
function harbour(g,s){
  const sky=['#dae8eb','#f0dbc4','#cadbe0'][s.row.season-1], horizon=['#f6e5cb','#f5cca2','#f3e4da'][s.row.season-1];
  rect(g,0,0,1080,192,gradient(g,0,190,sky,horizon));oval(g,160,51,25,25,'#faeac1');
  hills(g,145,'#9bb4b3',72);hills(g,162,'#71999b',48);
  rect(g,0,162,1080,110,gradient(g,162,266,'#88b7bd','#58979e'));
  for(let i=0;i<45;i++){
    const x=(35+i*73)%1077,y=170+(i*17)%86,d=(i%5)*3;
    stroke(g,[[x,y],[x+9+d,y-1],[x+16+d,y]],'#b8d5cf',1);
  }
  const ferryX=36+s.index*7+s.phase*7;path(g,[[ferryX,195],[ferryX+54,195],[ferryX+43,204],[ferryX+8,204]],'#525c5b');
  rect(g,ferryX+12,184,29,11,'#f8e9cd');rect(g,ferryX+17,188,8,5,'#63898a');rect(g,ferryX+29,188,8,5,'#63898a');
  stroke(g,[[ferryX+28,184],[ferryX+28,170]],'#5f625e',2);
  // Timber pier, older quay and curved stone promenade in front of the inn.
  rect(g,0,257,471,13,'#987a60');rect(g,0,269,471,7,'#6b6758');
  for(let x=10;x<465;x+=69){rect(g,x,271,8,43,'#655e4f');rect(g,x,253,5,10,'#665e4f');}
  path(g,[[0,315],[334,275],[680,242],[1080,226],[1080,415],[0,415]],'#d1bd9f');
  for(let i=0;i<12;i++)stroke(g,[[i*116-210,415],[i*92,285]],'#bbab91',1);
  stroke(g,[[0,314],[334,275],[680,242]],'#ded1b2',5);
  for(let j=0;j<3;j++){
    const x=36+j*92;rect(g,x,222,4,38,'#5a665e');oval(g,x+2,219,4,4,'#eee1ba');
    if(j<2)stroke(g,[[x+4,229],[x+47,239],[x+91,228]],'#6f7568',1.8);
  }
}
function inn(g,s){
  const ink='#29494b',cream='#f9ebca',wall='#c0a37b', wood='#756353';
  // Waterfront boarding house with gabled slate roof, working shutters and a recessed key desk.
  path(g,[[345,125],[427,89],[561,112],[561,285],[345,316]],'#ae8d70');
  rect(g,416,119,609,166,wall);path(g,[[401,124],[461,71],[979,71],[1035,124]],'#526d71');
  path(g,[[348,127],[424,80],[467,72],[406,127]],'#435e64');
  stroke(g,[[344,127],[406,127],[1035,124]],'#344f52',5);
  for(let j=0;j<8;j++)stroke(g,[[474+j*63,78],[447+j*70,118]],'#6f8685',1.5);
  rect(g,927,47,23,39,'#a27862');rect(g,924,44,29,6,'#835f50');
  for(let j=0;j<3;j++){
    const x=479+j*193;path(g,[[x,91],[x+22,66],[x+44,91]],'#374e52');rect(g,x+4,90,36,23,'#efe0bc');
    rect(g,x+12,90,20,18,'#72949a');rect(g,x+21,90,2,18,cream);
  }
  rect(g,412,122,618,11,'#786853');rect(g,522,136,484,5,cream);rect(g,516,266,496,11,'#9d896c');
  for(let j=0;j<2;j++){
    const x=719+j*132,booked=j<2-s.stock;
    rounded(g,x,144,119,104,5,'#766f5b');rect(g,x+4,149,111,65,booked?'#d3ae71':'#bdd5c9');
    for(let k=0;k<2;k++)rect(g,x+7+k*85,149,15,65,booked?'#ab785c':'#8ea79b');
    rect(g,x+58,149,3,65,'#f1e5c4');rect(g,x+5,180,109,3,'#e4d8b9');
    rect(g,x+4,216,111,28,booked?'#8a634d':s.closed?'#6f6b67':'#396e65');
    label(g,(j?'02':'01')+' · '+(booked?t('已订','HELD'):s.closed?t('到期','EXPIRED'):t('可订','OPEN')),x+59,230,14,cream);
  }
  rect(g,875,250,55,5,'#6d674f');
  // Service awning with striped fabric, recessed reception and the actual price slate.
  rect(g,461,154,229,119,'#876d54');rect(g,470,164,212,86,'#4b625e');
  rect(g,478,173,68,53,'#a6926d');
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=488+i*15,y=183+j*20;oval(g,x,y,2,2,'#ddcc93');stroke(g,[[x,y],[x,y+7],[x+3,y+7]],'#e1c48c',1.6);}
  walker(g,589,273,0,3,false,1,.93);
  rect(g,460,231,231,56,'#a47953');rect(g,453,229,244,7,'#634d3e');
  for(let j=0;j<10;j++)stroke(g,[[464+j*23,240],[464+j*23,284]],'#926b4c',1.5);
  for(let j=0;j<8;j++){
    const x=451+j*31;path(g,[[x+11,132],[x+42,132],[x+31,157],[x,157]],j%2?'#dfc899':'#517b75');
    rounded(g,x,154,31,10,3,j%2?'#d3bc8c':'#456c67');
  }
  rounded(g,525,101,160,27,4,'#344f50');label(g,t('海湾旅馆','HARBOUR INN'),605,114,17,'#f1dcab');
  rounded(g,646,187,56,39,3,'#263f43');label(g,s.closed?'—':(s.row.price??'—'),674,207,24,'#ffe2a3');
  // The reservation file on the right is the destination of completed bookings.
  rect(g,1020,136,8,159,wood);rect(g,424,135,7,161,wood);
  const boardX=302;rect(g,boardX,213,7,63,wood);
  rounded(g,boardX-62,187,131,42,5,'#f5e4bd');label(g,t('预订码头','BOOKING PIER'),boardX+3,208,14,ink);
}
function roomTraveller(s){
  const p=s.phase;
  if(s.row.price===null)return {x:684,y:273,visible:false};
  if(p<=.5)return {x:lerp(-24,563,ease(p/.5)),y:lerp(314,293,ease(p/.5)),visible:true,dir:1};
  if(p<=.62)return {x:563,y:293,visible:true,dir:1};
  const u=ease((p-.62)/.38);
  return s.row.bought?{x:lerp(563,1110,u),y:lerp(293,322,u),visible:true,dir:1}:
    {x:lerp(563,-28,u),y:lerp(293,371,u),visible:true,dir:-1};
}
function roomDraw(canvas,s,data,choice,f,view){
  const a=roomTraveller(s),p=s.phase;
  stage(canvas,view===0,[a.x,a.y-51],'#d7e3df',g=>{
    harbour(g,s);inn(g,s);
    if(a.visible){
      walker(g,a.x,a.y,p>.5&&p<.62?0:p*19,s.index+1,true,a.dir,1.08);
      if(s.row.bought&&p>=.56){
        const u=ease((p-.56)/.08), handX=lerp(591,a.x+9,u);
        rounded(g,handX-6,lerp(234,a.y-32,u),15,9,2,'#f8d687');
      }
    }
    if(!a.visible)pill(g,t('售罄 · 停止报价','SOLD OUT · NO OFFER'),595,206,'#875c49');
    // Small date flag at the front of the quay. The inn and water span the same continuous space.
    rect(g,807,300,5,53,'#68746b');path(g,[[811,300],[900,300],[889,314],[900,327],[811,327]],'#496e72');
    label(g,t('预订季 ','SEASON ')+s.row.season,850,314,15,'#fff1cf');
    for(const x of [78,244,1004]){
      rect(g,x-14,357,29,21,'#97775f');rect(g,x-16,354,33,5,'#ae8f6a');
      for(let j=-2;j<=2;j++){stroke(g,[[x,354],[x+j*5,343-Math.abs(j)*2]],'#5e7668',2);oval(g,x+j*5,344-Math.abs(j)*2,5,8,'#748473');}
    }
    for(const x of [116,903]){
      rect(g,x,345,77,6,'#826753');rect(g,x,354,77,6,'#8b735e');
      stroke(g,[[x+5,342],[x+5,371]],'#61716a',4);stroke(g,[[x+69,342],[x+69,371]],'#61716a',4);
    }
  },(g,w,y,h,mobile)=>{
    rect(g,0,y,w,h,'#234b50');const left=w*(mobile?.05:.06);
    const cw=(w-2*left)/18;
    label(g,t('订房日历','BOOKING CALENDAR'),left,y+h*.2,mobile?11:13,'#f4e2b9','left');
    for(let k=0;k<18;k++){
      const row=roomRuns[choice][k],done=k<s.index||(k===s.index&&s.settled);
      const x=left+k*cw+(k%6===0?2:0),ww=cw-(mobile?2:4);
      const color=done?(row.price===null?'#667a7a':row.bought?'#ebbf74':'#839fa0'):k===s.index?'#f3ead6':'#426367';
      rounded(g,x,y+h*.37,Math.max(3,ww),h*.23,2,color);
      if(k%6===0)label(g,t('季 ','S')+(1+k/6),x,y+h*.77,mobile?10:12,'#e8ddbc','left');
    }
  });
}
window.ORTOPIA_LABS.P0517={
  batch:null,title:roomTitle,duration:60,views:[t('跟随询价旅客','Follow the traveller'),t('海湾全景','Harbour panorama')],
  action:t('同一组旅客到访。选择旅馆的报价规则，比较售罄、错过的房晚和实收。','Use the same booking requests. Choose a price rule and compare bookings, expired rooms and receipts.'),
  choices:[t('归档学习策略','Archived adaptive policy'),t('始终报价 2','Always quote 2'),t('始终报价 1','Always quote 1')],
  scope:t('medium/I001 含三季，每季六期、两间可订房。沿一组固定随机数读取 policy.npz 的归档动作；常价试算共用同组随机数和评价需求参数。旅馆是房晚易逝的示意场所。路径收益与归档策略期望收益 8.079068 分开。','medium/I001 has three seasons, six periods and two units each. Archived actions were decoded from policy.npz along a fixed sample path. Both constant-price policies use the same uniforms and evaluation demand parameters. The inn illustrates perishable room nights. The archived expected revenue is 8.079068; receipts here describe one path.'),
  frame:roomFrame,draw:roomDraw,chapters:()=>[
    {label:t('首次预订窗口','First reservation window'),at:.5/18},
    {label:t('第一季余房失效','First date expires'),at:5.9/18},
    {label:t('第二季第四期报价','Season 2, fourth quote'),at:9.58/18},
    {label:t('第三季最后一个房晚','Season 3, last room night'),at:16.67/18},
    {label:t('最后一期结账','Final close'),at:1}]
};

// Two real browses: SKU 40 and then SKU 15. These products share coefficients
// in every candidate catalog of this seeded instance, although the catalogs
// assign the pair to different demand types.
const prior=[.23,.32,.45], priceMenu=[1.5,3.5,6];
const catalogCoefs=[[1.2,.65,-.43],[.3,.9,-.29],[2.1,-.8,-.67]];
const context40=-.9604506973659761,context15=-.9736611725104218;
const shopInk='#24354b', gold='#e9b772';
const colors=['#c4a6d4','#7bb7ad','#e8ad75'];
const dot=(a,b)=>a.reduce((sum,v,j)=>sum+v*b[j],0);
function conditionalDemand(z,price){
  return catalogCoefs.map(([alpha,slope,discount])=>logistic(alpha+slope*z+discount*price));
}
function productFrame(_,choice,f){
  const sale=choice!==0, quote=priceMenu[choice===2?0:choice===3?2:1];
  const first=conditionalDemand(context40,3.5);
  const mass=first.map((v,i)=>prior[i]*(sale?v:1-v)),total=mass.reduce((a,b)=>a+b,0);
  const updated=mass.map(v=>v/total);
  const observed=f>=.36,received=f>=.52,published=f>=.79;
  const weights=received?updated:prior;
  const yields=priceMenu.map(p=>dot(weights,conditionalDemand(context15,p))*p);
  const prob=dot(weights,conditionalDemand(context15,quote));
  const phase=f<.19?0:!observed?1:!received?2:!published?3:4;
  const captions=[
    t('第一位顾客浏览 40 号灯具。商家按归档策略报价 3.5，只能看到是否成交。','The first shopper opens lamp 40. The archived offer is 3.5. The retailer can observe whether it sells.'),
    t('买入或放弃同一个报价，将提供不同的需求证据。顾客偏好始终不可见。','A purchase and a refusal at the same price provide different evidence. The shopper’s private preferences stay hidden.'),
    sale?t('第一单成交。网站将浏览与成交记录送回定价台。','The first sale completes. The shop sends the viewed item and purchase record to its pricing desk.'):t('顾客关闭商品页。网站记下一次浏览和拒购，传回定价台。','The shopper closes the listing. The shop records one view without a sale and sends it to the pricing desk.'),
    t('三种候选商品目录的可信度随反馈改变。40 号与 15 号在每种目录里都同簇，因此一次反馈也会改变另一件商品的预测。','The feedback changes the weights of three possible catalogs. Lamps 40 and 15 share a demand type in all three, so evidence from one informs the other.'),
    t('另一名顾客浏览 15 号灯具，收到报价 '+quote+'。此时只知道条件成交概率和预期收入。','Another shopper views lamp 15 and sees '+quote+'. At this point the model gives a conditional purchase probability and expected revenue.')
  ];
  return {f,sale,quote,weights,yields,prob,observed,received,published,phase,caption:captions[phase],
    clock:[t('第一期 · 浏览','Period 1 · Browse'),t('第一期 · 挂牌','Period 1 · Offer'),t('第一期 · 反馈','Period 1 · Feedback'),t('期际 · 定价','Between periods · Reprice'),t('第二期 · 新报价','Period 2 · New offer')][phase],
    metrics:[[t('首期实收','Period 1 receipt'),observed?(sale?'3.5':'0'):'—'],
      [t('15 号商品报价','Lamp 15 offer'),published?quote:'—'],
      [t('15 号成交概率','Lamp 15 purchase chance'),published?pct(prob):'—'],
      [t('15 号条件预期收入','Lamp 15 expected revenue'),published?(quote*prob).toFixed(4):'—']]};
}
function lamp(g,x,y,kind,scale=1,on=true){
  g.save();g.translate(x,y);g.scale(scale,scale);
  const light=on?'#f4d495':'#bdb8a4',highlight=on?'#ffeabd':'#d3ccbd';
  if(kind===0){ // A dome reading lamp on an articulated brass neck.
    oval(g,2,-1,18,4,'#775b49');stroke(g,[[0,-3],[1,-30],[10,-43],[22,-46]],'#9a7855',4);
    g.fillStyle=light;g.beginPath();g.arc(22,-45,15,Math.PI,Math.PI*2);g.fill();
    oval(g,22,-45,15,3,highlight);
  }else if(kind===1){
    oval(g,0,-3,12,3,'#705d51');stroke(g,[[0,-4],[0,-32]],'#9e8462',4);
    path(g,[[-9,-50],[9,-50],[17,-28],[-17,-28]],light);oval(g,0,-28,17,3,highlight);
  }else{
    oval(g,0,-2,15,4,'#94755e');rect(g,-3,-20,6,16,'#9a8066');
    oval(g,0,-32,14,17,light);oval(g,-5,-38,4,6,highlight);
  }
  g.restore();
}
function plant(g,x,y){
  path(g,[[x-10,y-23],[x+11,y-23],[x+8,y],[x-7,y]],'#a87764');
  for(let i=0;i<5;i++){
    const tip=[x+(i-2)*8,y-31-(i%3)*7];
    stroke(g,[[x,y-22],tip],'#597c6e',2);oval(g,tip[0],tip[1],5,9,i%2?'#799082':'#6a8274');
  }
}
function shopper(g,x,y,n,reach){
  const arm=6*reach;g.save();g.translate(x,y);
  // Seated in profile, distinct from street pedestrians.
  rect(g,-25,-48,9,45,'#8d736f');stroke(g,[[-23,-4],[-23,20]],'#7e6b60',4);
  rect(g,-25,-6,40,7,'#9f7f73');
  stroke(g,[[-10,-10],[10,-7],[17,15],[28,15]],'#4e5362',7);
  path(g,[[-20,-48],[-6,-49],[1,-38],[4,-8],[-20,-10]],n===1?'#98748d':'#507c82');
  oval(g,-12,-58,10,12,n===1?'#d69a78':'#ae795b');
  path(g,[[-23,-58],[-25,-66],[-19,-72],[-9,-73],[-2,-68],[-1,-61],[-11,-65],[-17,-57]],'#403941');
  stroke(g,[[-8,-41],[4,-27],[21+arm,-29]],n===1?'#d69a78':'#ae795b',5);g.restore();
}
function loft(g,x,n,s){
  const left=n===1,wall=left?'#c8b2b5':'#bfd2c7',casing=left?'#795d67':'#607b72';
  rect(g,x,54,271,277,wall);rect(g,x,53,271,8,casing);
  rect(g,x+12,65,91,120,casing);rect(g,x+17,70,81,109,left?'#b8c9dc':'#cadacb');
  for(let j=0;j<6;j++){
    const h=17+(j*19)%45;rect(g,x+18+j*13,179-h,11,h,left?'#8e9eb3':'#9cada4');
  }
  rect(g,x+56,69,4,112,casing);rect(g,x+17,116,81,4,casing);rect(g,x+8,183,99,5,'#87746e');
  // The shoppers see two different electronic listings, each anchored to a real home desk.
  const a=x+150;rect(g,a-48,260,137,8,'#956f5e');rect(g,a-43,267,7,58,'#866e64');rect(g,a+74,267,7,59,'#866e64');
  const working=left?clamp((s.f-.08)/.12)*(1-ease((s.f-.36)/.12)):clamp((s.f-.76)/.12);
  shopper(g,x+81,296,n,working*(.65+.35*Math.sin(s.f*35)));
  rect(g,x+39,281,78,7,'#8e7062');rect(g,x+45,286,6,38,'#7e675f');
  const show=left||s.published;
  rect(g,a-46,152,115,94,'#393843');rounded(g,a-42,157,107,82,2,show?'#fff1d9':'#667077');
  rect(g,a+7,245,9,11,'#615967');rounded(g,a-8,254,42,4,2,'#685f67');
  path(g,[[a-47,253],[a-21,253],[a-14,258],[a-48,258]],'#655e60');
  if(show){lamp(g,a-8,214,left?0:2,.68);label(g,left?'40':'15',a+45,177,14,'#656174');
    rounded(g,a-34,219,89,16,6,left&&s.observed?(s.sale?'#3a796e':'#786a75'):'#62597b');
    const screenLabel=left?(s.observed?(s.sale?t('已成交','ORDERED'):t('已关闭','CLOSED')):'3.5'):String(s.quote);
    label(g,screenLabel,a+10,227,13,'#fff8e9');
    const active=left?s.f<.36:s.published;
    if(active){
      const progress=left?ease((s.f-.1)/.24):ease((s.f-.79)/.17);
      const px=lerp(a-24,a+27,progress),py=lerp(180,222,progress);
      path(g,[[px,py],[px+2,py+10],[px+5,py+7],[px+8,py+7]],'#393d47');
    }
    if(left&&s.observed&&s.sale){
      const extension=15*ease((s.f-.36)/.09);
      rect(g,a+75,246,16,13,'#716d6b');rect(g,a+77,247-extension,12,extension,'#f5ddac');
      for(let j=0;j<Math.floor(extension/5);j++)rect(g,a+79,248-extension+4*j,7,1,'#aa9778');
    }
  }
  else{stroke(g,[[a+2,193],[a+12,199],[a+25,187]],'#b9cbbd',2);}
  rect(g,x+20,319,230,6,'#816e66');plant(g,x+235,313);
}
function catalogStudio(g,s){
  const x=287;
  rect(g,x,39,505,299,'#4c5c69');rect(g,x+8,52,489,104,'#657480');
  // A sample gallery contains 42 lights, matching the catalog size.
  for(let i=0;i<42;i++){
    const q=i%21, r=Math.floor(i/21),xx=x+18+q*23,yy=100+r*49;
    rect(g,xx-7,yy-31,22,32,'#84918f');lamp(g,xx+1,yy-1,i%3,.35,i===14||i===39);
    rect(g,xx-7,yy,22,2,'#c5b394');
  }
  const slate='#273b4c';rounded(g,315,166,448,135,6,slate);
  label(g,t('候选商品目录','CANDIDATE CATALOGS'),539,183,16,'#f3e1c0');
  for(let i=0;i<3;i++){
    const y=209+i*33;
    label(g,['A','B','C'][i],352,y,16,colors[i]);rounded(g,378,y-6,267,12,3,'#4c5967');
    rounded(g,378,y-6,267*s.weights[i],12,3,colors[i]);
    label(g,pct(s.weights[i]),698,y,16,'#f2ebdd');
  }
  rect(g,302,307,472,8,'#b6a184');rect(g,304,315,468,15,'#746b67');
}
function movingEnvelope(g,p,points,status){
  const z=clamp(p)*(points.length-1),i=Math.min(points.length-2,Math.floor(z)),u=ease(z-i);
  const [x,y]=[0,1].map(k=>lerp(points[i][k],points[i+1][k],u));
  rounded(g,x-14,y-11,28,22,4,status?'#f7c97d':'#dbc8d9');stroke(g,[[x-11,y-6],[x,y+2],[x+11,y-6]],'#705c59',2);
}
function studioDraw(canvas,s,data,choice,f,view){
  const focus=s.phase<2?[168,200]:s.phase===2?[lerp(168,536,ease((f-.36)/.16)),197]:s.phase===3?[528,207]:[913,204];
  stage(canvas,view===0,focus,'#d9dddb',g=>{
    rect(g,0,0,1080,415,gradient(g,0,415,'#ced8d7','#e0cfbe'));
    path(g,[[0,56],[53,34],[260,34],[283,52],[283,337],[0,337]],'#ad929b');
    path(g,[[795,52],[830,32],[1039,32],[1080,53],[1080,339],[795,339]],'#95aea5');
    loft(g,5,1,s);loft(g,804,2,s);catalogStudio(g,s);
    // Single data handoff between domiciles and merchant. Only the first click/sale creates an observation.
    rect(g,0,330,1080,85,'#b3a598');
    for(let i=0;i<12;i++)stroke(g,[[i*114-50,415],[i*97+12,330]],'#a69a90',1);
    const a=[[164,279],[164,357],[535,357],[535,313]], b=[[535,313],[535,357],[960,357],[960,278]];
    for(const route of [a,b]){stroke(g,route,'#51606c',8);stroke(g,route,'#b6c1bd',3);}
    if(f>=.36&&f<.52)movingEnvelope(g,(f-.36)/.16,a,s.sale);
    if(f>=.65&&f<.79)movingEnvelope(g,(f-.65)/.14,b,true);
    pill(g,t('首次浏览 · 40 号','FIRST VIEW · SKU 40'),144,41,'#795f72');
    pill(g,t('在线定价台','PRICING STUDIO'),540,40,shopInk);
    pill(g,t('次期浏览 · 15 号','NEXT VIEW · SKU 15'),931,41,'#506e64');
    if(s.phase===2)pill(g,s.sale?t('购买反馈','PURCHASE'):t('拒购反馈','NO SALE'),338,392,'#62536b');
    if(s.phase===4)pill(g,t('新挂牌 ','OFFER ')+s.quote,936,308,'#415e5a');
  },(g,w,y,h,mobile)=>{
    rect(g,0,y,w,h,shopInk);const gap=mobile?10:18,left=w*(mobile?.045:.055),start=y+(mobile?28:h*.37);
    label(g,s.received?t('第二期 · 三档价格的条件预期收入','PERIOD 2 · EXPECTED REVENUE BY OFFER'):t('首期 · 等待浏览反馈','PERIOD 1 · AWAITING BROWSING FEEDBACK'),left,y+(mobile?14:h*.17),mobile?11:13,'#f5e4c7','left');
    const ww=(w-2*left-2*gap)/3;
    for(let i=0;i<3;i++){
      const xx=left+i*(ww+gap);const on=s.published&&s.quote===priceMenu[i];
      rounded(g,xx,start,ww,Math.max(31,h*.48),4,on?'#5a6071':'#34495b');
      label(g,priceMenu[i].toFixed(1),xx+9,start+13,mobile?12:15,'#e6c093','left');
      label(g,s.received?s.yields[i].toFixed(3):'—',xx+ww-8,start+13,mobile?12:15,'#f5efe1','right');
      rect(g,xx+8,start+26,(ww-16),3,'#65727b');
      if(s.received)rect(g,xx+8,start+26,(ww-16)*s.yields[i]/2,3,on?'#fac982':'#8ca9ac');
    }
  });
}
window.ORTOPIA_LABS.P0518={
  batch:null,title:t('灯具网店的一次成交，怎样改变另一件商品的报价依据？','How one lamp sale informs the next offer'),
  duration:23,views:[t('跟随浏览与报价','Follow the offer'),t('网店全景','Shop panorama')],
  action:t('选择首位顾客对 3.5 报价的反馈，也可以对第二位顾客试一个不同的报价。','Choose the first shopper’s response to 3.5, or try a different price for the second shopper.'),
  choices:[t('首单拒购','First offer declined'),t('首单成交','First offer accepted'),t('成交后试价 1.5','Accept, then quote 1.5'),t('成交后试价 6','Accept, then quote 6')],
  scope:t('medium/I001 是 42 件商品、两期、三种候选商品目录的有限模型。展示 40 号和 15 号两次浏览。灯具造型属于示意。档案给两期的所有状态都定价 3.5，反馈改变的是目录后验与条件预期收入。另两档试价只替换次期报价。底部数值均以已经浏览 15 号为条件，未加入其他商品的浏览概率。','medium/I001 has 42 products, two periods and three candidate catalogs. The replay conditions on views of SKUs 40 and 15. Lamp designs are illustrative. All archived price actions are 3.5. Feedback changes catalog beliefs and expected revenue. The two price trials replace only the second offer. Terminal revenues condition on viewing SKU 15 and omit the other products’ view probabilities.'),
  frame:productFrame,draw:studioDraw,chapters:()=>[
    {label:t('商品 40 首次挂牌','First offer for SKU 40'),at:.2},{label:t('记录首次反馈','First response logged'),at:.38},
    {label:t('查看三个目录的后验','Updated catalog weights'),at:.55},{label:t('商品 15 的次期报价','Second offer for SKU 15'),at:.84}]
};
})();
