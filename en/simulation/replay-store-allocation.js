/* Two-period censored inventory allocation. Physical travel illustrates each simultaneous dispatch. */
(() => {
  'use strict';
  const en = document.documentElement.lang.startsWith('en');
  const tr = (zh, english) => en ? english : zh;
  const clamp = x => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b-a)*t;
  const ease = x => { const u=clamp(x); return u*u*(3-2*u); };
  const total = list => list.reduce((a,b)=>a+b,0);
  const fixed = n => Number(n.toFixed(2)).toString();
  const count=9, initial=48, focus=3;
  const holding=[.6981144003629146,1.0274923297576466,1.0252620765997111,.708893838722699,1.0415779657356676,.9912681427790111,1.08970920789874,1.0791243616803576,.7164777186836602];
  const shortage=[4.228504783348951,4.032160333612791,3.6220506363776996,5.098421188618525,4.076721330608105,3.228768071695405,4.6558534067347965,4.176968408962452,3.9991953718330033];
  const shipping=[.4247080333186391,.3042453678008952,.5049296659781441,.3957620912571862,.40475124382652083,.4450393450480866,.28790702428815307,.54541948907111,.3079289668931492];
  // A fixed, illustrative realization from the continuous support in medium/I001.
  const demands=[[1.25,5.5,1.5,6.5,2,5.75,3.75,1,2.25],[1.5,4.75,1,7,2.25,4.5,5,1.25,2.5]];
  const stores=Array.from({length:count},(_,i)=>({x:495+i%3*211,y:124+Math.floor(i/3)*132}));
  const palette=['#527e80','#aa714d','#637e65','#a04d39','#577688','#927451','#927267','#637d67','#a77651'];
  const flat = x=>Array(count).fill(x);
  function allocation(choice,day,warehouse,receipts) {
    if(choice===1 && day===1) {
      // Only the observable sales/available pairs enter the second decision.
      const soldOut=receipts.map(r=>r.sales>=r.available), n=soldOut.filter(Boolean).length;
      if(n) return soldOut.map(hit=>1+(hit?(warehouse-count)/n:0));
    }
    const dispatch=day===1?warehouse:choice===2?36:24;
    return flat(dispatch/count);
  }
  function run(choice) {
    let warehouse=initial,opening=flat(0),receipts=[],cost=0;
    return demands.map((draw,day)=>{
      const before=warehouse,ship=allocation(choice,day,warehouse,receipts);
      warehouse-=total(ship);
      const rows=opening.map((stock,i)=>{
        const available=stock+ship[i],sales=Math.min(available,draw[i]),left=available-sales,lost=draw[i]-sales;
        return {stock,ship:ship[i],available,sales,left,lost,demand:draw[i]};
      });
      const freight=total(rows.map((r,i)=>r.ship*shipping[i])),carry=total(rows.map((r,i)=>r.left*holding[i]));
      const missed=total(rows.map((r,i)=>r.lost*shortage[i])),startCost=cost;
      cost+=freight+carry+missed+(day===1?.12*warehouse:0);
      receipts=rows.map(({available,sales})=>({available,sales})); opening=rows.map(r=>r.left);
      return {rows,warehouse,before,startCost,freight,carry,missed,cost};
    });
  }
  const runs=[0,1,2].map(run);
  function frame(_,choice,f) {
    const day=f<.5?0:1,u=clamp(f*2-day), d=runs[choice][day],row=d.rows[focus];
    const dispatched=u>=.10,arrived=u>=.48,progress=clamp((u-.58)/.26),closed=u>=.84;
    const shops=d.rows.map(r=>{
      const seen=Math.min(r.available,r.demand*progress);
      return {stock:(arrived?r.available:r.stock)-seen,seen,out:arrived&&seen>=r.available-1e-9,sold:r.sales,allocation:r.ship};
    });
    const budget=dispatched?d.warehouse:d.before;
    const phase=!dispatched?tr('装货','Loading'):!arrived?tr('配送','Dispatch'):progress===0?tr('到货','Restocking'):!closed?tr('营业','Trading'):tr('关账','Close');
    const clock=tr('第 '+(day+1)+' 期 · '+phase,'Period '+(day+1)+' · '+phase);
    let caption;
    if(!dispatched) caption=day===0?tr('仓内有 48 单位货物。一次确定九店配额，留在仓内的货可以在下一期再分。','The depot starts with 48 units. One decision sets all nine allocations and keeps a reserve for the next period.'):
      choice===1?tr('调度员只看上期各店销了多少、是否售罄。先给每店 1 单位，再把其余库存均分给售罄店。','The dispatcher sees last period’s sales and stockout flags. Each shop gets 1 unit and the sold-out shops share the rest.'):
      tr('新一天从昨晚的店存开始。仓库将剩下的 '+fixed(d.before)+' 单位均分给九家门店。','The shops carry yesterday’s stock into today. The depot divides its remaining '+fixed(d.before)+' units equally.');
    else if(!arrived) caption=tr('同一张发运单已扣减仓库库存。车队把货送往九个门店，分给 04 店 '+fixed(row.ship)+' 单位。','One dispatch books all nine shipments against depot stock. The vans fan out. Market 04 receives '+fixed(row.ship)+' units.');
    else if(progress===0) caption=tr('九店收货上架。04 店现有 '+fixed(row.available)+' 单位，售出一件就从货架上扣一件。','The deliveries reach the shelves. Market 04 has '+fixed(row.available)+' units available for customers.');
    else if(!closed) caption=tr('顾客结账时货架逐步变空。售罄后收银记录停止增加，调度员无法从收据看到被截断的额外需求。','Purchases draw down each shelf. After a stockout, the register stops recording sales even if more customers arrive.');
    else caption=tr('04 店收银记录为 '+fixed(row.sales)+'。'+(row.lost>0?'顾客仍有未满足需求，店里只报告售罄。':'余货 '+fixed(row.left)+' 单位。')+(day?' 本路径的配送、持有和缺货成本已结清。':' 保留剩余库存并把销售反馈交给下一期。'),
      'Market 04 records sales of '+fixed(row.sales)+'. '+(row.lost>0?'It reports a stockout. The register cannot measure unmet demand.':'It carries '+fixed(row.left)+' units.')+(day?' Shipping, holding and shortage costs now close for this path.':' Sales feedback is ready for the next dispatch.'));
    return {clock,caption,day,u,d,shops,dispatched,arrived,progress,closed,budget,phase,metrics:[
      [tr('仓库余量','Depot balance'),fixed(budget)], [tr('04 店货架库存','Market 04 shelf'),fixed(shops[focus].stock)],
      [tr('04 店本期收银销量','Market 04 sales'),fixed(shops[focus].seen)],
      [tr('累计已结成本','Booked path cost'),(closed?d.cost:d.startCost+(dispatched?d.freight:0)).toFixed(2)]
    ]};
  }
  const ink='#263f42', cream='#fff2d6', asphalt='#788785';
  function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  function pill(g,x,y,w,h,fill){g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,Math.min(5,h/3));g.fill();}
  function poly(g,p,color){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=color;g.fill();}
  function line(g,p,color,width=1){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineJoin='round';g.lineCap='round';g.lineWidth=width;g.strokeStyle=color;g.stroke();}
  function oval(g,x,y,rx,ry,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);g.fillStyle=fill;g.fill();}
  function txt(g,text,x,y,size,color=ink,align='center',weight=650){g.font=weight+' '+size+'px system-ui, "Microsoft YaHei", sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(String(text),x,y);}
  function tree(g,x,y,k=1){g.save();g.translate(x,y);g.scale(k,k);oval(g,4,0,11,3,'#a9b49b');rect(g,-1,-15,3,15,'#796b53');oval(g,0,-17,10,13,'#719276');oval(g,-3,-21,7,8,'#87a484');g.restore();}
  function crate(g,x,y,w=12){rect(g,x,y,w,8,'#c39459');rect(g,x+2,y+2,w-4,1,'#86613d');rect(g,x,y+6,w,2,'#a87748');}
  function person(g,x,y,step,id,bag) {
    const clothes=['#ac5841','#3e7779','#967347','#797394','#4a6974'];
    const swing=Math.sin(step)*2.1;
    oval(g,x+2,y,5.8,1.8,'rgba(36,48,46,.18)');
    line(g,[[x-1,y-7],[x-2-swing,y]],'#425057',2);
    line(g,[[x+1,y-7],[x+2+swing,y]],'#36434a',2);
    pill(g,x-3,y-13,6,8,clothes[id%5]);oval(g,x,y-16,3,3.5,['#b78058','#e1ad83','#986b4d'][id%3]);
    line(g,[[x-2,y-18],[x+1,y-19],[x+3,y-17]],'#4f4540',1.6);
    if(bag){rect(g,x+3,y-8,5,6,'#c5a460');line(g,[[x+3,y-8],[x+5,y-10],[x+7,y-8]],'#745e42');}
  }
  function road(g,path,w){
    line(g,path,'#c3bba4',w+7);line(g,path,asphalt,w);
    g.setLineDash([9,9]);line(g,path,'#dfd8b9',1.4);g.setLineDash([]);
  }
  const spine=348, dock=[233,225];
  const roads=stores.map((p,i)=>{
    const lane=(i%3-1)*2.2, street=p.y+31;
    return [dock,[spine+lane,225+lane],[spine+lane,street+lane],[p.x+43,street+lane],[p.x+43,p.y+9]];
  });
  function point(path,u) {
    const lengths=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
    let d=total(lengths)*clamp(u);
    for(let i=0;i<lengths.length;i++){if(d<=lengths[i]||i===lengths.length-1){const k=lengths[i]?d/lengths[i]:0;return [mix(path[i][0],path[i+1][0],k),mix(path[i][1],path[i+1][1],k),path[i+1][0]>=path[i][0]?1:-1];}d-=lengths[i];}
  }
  function van(g,x,y,dir,color,k=1) {
    g.save();g.translate(x,y);g.scale(dir*k,k);
    oval(g,0,4,15,4,'rgba(22,40,43,.2)');pill(g,-14,-8,18,11,color);
    poly(g,[[3,-7],[9,-7],[14,-2],[15,3],[3,3]],'#eddbb4');
    poly(g,[[5,-6],[9,-6],[12,-2],[5,-2]],'#55747a');
    rect(g,-13,-2,16,2,'#f5e4c0');rect(g,12,1,3,1.5,'#ffe3a3');
    for(const xx of [-8,9]){oval(g,xx,4,3.2,3.2,'#39464b');oval(g,xx,4,1.25,1.25,'#b8c2b1');}
    g.restore();
  }
  function block(g,x,y,w,h,front,roof) {
    const d=11;
    rect(g,x,y-h,w,h,front);
    poly(g,[[x,y-h],[x+d,y-h-9],[x+w+d,y-h-9],[x+w,y-h]],roof);
    poly(g,[[x+w,y-h],[x+w+d,y-h-9],[x+w+d,y-9],[x+w,y]],'#acaa94');
  }
  function streetLife(g,i,x,y) {
    const shade=['#937d64','#9aa597','#b6a085'][i%3];
    // Rooftop housing, flues and a water tank give each block a different skyline.
    const bx=x-43+(i%3)*16;
    if(i%3===0){rect(g,bx,y-63,20,13,shade);poly(g,[[bx-1,y-63],[bx+6,y-68],[bx+25,y-68],[bx+20,y-63]],'#7b8981');
      rect(g,bx+4,y-61,11,5,'#98aba2');}
    else if(i%3===1){rect(g,bx+17,y-64,6,12,'#ac8a72');rect(g,bx+15,y-65,10,3,'#827e6e');}
    else {for(let j=0;j<2;j++){rect(g,bx+4+j*13,y-60,10,8,'#a9ad9d');line(g,[[bx+6+j*13,y-57],[bx+12+j*13,y-57]],'#7a8a80');}}
    // Vary storefront produce, parcel racks and street furniture by market.
    if(i%3===0){
      rect(g,x-70,y-4,15,7,'#97784e');for(let j=0;j<5;j++)oval(g,x-67+j*2.4,y-5-(j%2),2.1,2.1,j%2?'#d7a33d':'#a5603d');}
    else if(i%3===1){
      line(g,[[x-71,y-1],[x-69,y-12],[x-60,y-12],[x-58,y-1]],'#806f56',2);rect(g,x-68,y-10,8,7,'#536d64');line(g,[[x-66,y-7],[x-62,y-7]],cream);}
    else {rect(g,x-72,y-8,17,3,'#a47e55');rect(g,x-71,y-5,2,5,'#777f6d');rect(g,x-59,y-5,2,5,'#777f6d');}
    line(g,[[x+61,y+2],[x+61,y-25],[x+56,y-25]],'#778c7e',1.5);oval(g,x+56,y-24,3,1.4,'#ead5a3');
  }
  function sideYard(g,s) {
    // Parcels cross the depot apron once per wave. The fork truck returns empty.
    rect(g,46,247,190,2,'#baa988');for(let j=0;j<5;j++)rect(g,53+j*35,246,11,3,'#e4d9bb');
    const moving=s.u<.23,action=clamp(s.u/.23);
    const xx=moving?mix(102,213,ease(action)):s.u<.47?mix(213,155,ease((s.u-.23)/.24)):155;
    const yy=241;rect(g,xx-10,yy-6,13,6,'#bd8c47');rect(g,xx-7,yy-13,6,7,'#657367');rect(g,xx+2,yy-15,2,15,'#56665f');
    line(g,[[xx+3,yy-2],[xx+12,yy-2]],'#6d705c',1.6);oval(g,xx-7,yy,2.5,2.5,ink);oval(g,xx+2,yy,2.5,2.5,ink);
    if(moving)crate(g,xx+3,yy-10,9);
    for(let j=0;j<4;j++)crate(g,62+j%2*12,242-Math.floor(j/2)*8);
    // A shaded service strip, pocket garden and neighborhood facades between depot and road.
    for(let j=0;j<3;j++){
      const px=274+(j%2)*23,py=109+j*48;
      block(g,px-11,py,23,17,j%2?'#c8ad89':'#e0cfab',j%2?'#7d8a80':'#ad8c70');
      rect(g,px-8,py-12,6,6,'#8da39a');rect(g,px+3,py-11,5,11,'#77887b');
      tree(g,px+20,py+7,.55);
    }
    poly(g,[[38,381],[204,381],[221,395],[200,426],[43,426]],'#aabf9e');
    line(g,[[40,413],[108,389],[163,391],[216,410]],'#e1d7b7',5);
    for(let j=0;j<5;j++)tree(g,52+j*32,410+7*Math.sin(j),.78);
    line(g,[[228,371],[252,371],[280,401],[316,401]],'#b9b39a',2);
    for(let j=0;j<3;j++){rect(g,257+j*21,377+j*6,11,5,'#a29576');rect(g,259+j*21,382+j*6,2,3,'#837e69');}
  }

  function shop(g,s,i){
    const {x,y}=stores[i],o=s.shops[i],color=palette[i], chosen=i===focus;
    pill(g,x-82,y-66,170,88,'#dcd4b8');rect(g,x-79,y+7,161,11,'#eae1c7');
    if(chosen){g.setLineDash([4,4]);line(g,[[x-76,y+17],[x+68,y+17]],'#ab633c',2);g.setLineDash([]);}
    block(g,x-54,y,103,45,'#f2e4bf','#c2c5b0');
    rect(g,x-46,y-23,24,23,'#4c6868');rect(g,x-44,y-21,8,14,'#9db7b0');
    rect(g,x-17,y-23,58,20,'#485953');
    for(let j=0;j<7;j++){const filled=o.stock>j*.80;rect(g,x-14+j*7.6,y-19,5.4,5.3,filled?'#d9ad59':'#66746c');rect(g,x-14+j*7.6,y-12,5.4,5.3,filled?'#bd8250':'#66746c');}
    for(let j=0;j<10;j++){const xx=x-58+j*11;poly(g,[[xx+2,y-34],[xx+13,y-34],[xx+11,y-26],[xx,y-26]],j%2?'#f3dcaa':color);rect(g,xx,y-26,11,4,j%2?'#f5e3bd':color);}
    pill(g,x-38,y-50,72,15,chosen?'#864833':color);txt(g,tr('商店 ','MARKET ')+String(i+1).padStart(2,'0'),x-2,y-42,9.3,'#fffae9');
    streetLife(g,i,x,y);
    if(arrivalLoad(s)) {const crates=Math.ceil(s.d.rows[i].ship/1.5);for(let j=0;j<Math.min(crates,5);j++)crate(g,x+23+j%3*9,y+2-Math.floor(j/3)*7,8);}
    if(o.out){pill(g,x-41,y-17,21,9,'#98523a');txt(g,tr('售罄','OUT'),x-30,y-12,6.2,'#fff3dd');}
    for(let j=0;j<3;j++){
      const start=.51+j*.086,end=start+.23,p=clamp((s.u-start)/(end-start)), walk=ease(p);
      const door=x-32;
      if(s.u<start) {person(g,door-25-j*12,y+9-(j%2)*3,0,i+j,false);continue;}
      if(p>=1)continue;
      const xx=walk<.46?mix(door-25-j*12,door,walk/.46):mix(door,door+69,(walk-.46)/.54);
      const yy=walk<.46?mix(y+9,y-1,walk/.46):mix(y-1,y+13,(walk-.46)/.54);
      const served=s.d.rows[i].available>=s.d.rows[i].demand*(j+1)/3;
      person(g,xx,yy,p*18+i,i+j,p>.49&&served);
    }
    tree(g,x+77,y-26,.63);
  }
  function arrivalLoad(s){return s.arrived&&s.u<.61;}
  function depot(g,s) {
    rect(g,31,72,224,295,'#c8bda0');rect(g,37,76,213,282,'#d7cdb4');
    block(g,47,190,178,77,'#d1b58e','#838f88');
    for(let x=57;x<207;x+=11)line(g,[[x,109],[x+9,102]],'#9ea69a',1.3);
    rect(g,52,119,166,18,'#385957');txt(g,tr('鲜货配给仓','DISTRICT SUPPLY DEPOT'),135,128,11.5,'#f9eccd');
    for(let i=0;i<3;i++){rect(g,63+i*48,148,34,42,'#62746a');for(let k=0;k<6;k++)rect(g,65+i*48,151+k*5,30,1,'#94a093');}
    rect(g,43,188,187,8,'#8a8e7e');
    for(let i=0;i<8;i++)line(g,[[52+i*22,199],[46+i*22,204]],'#a79471',2);
    // Supply stacks drop when the outbound manifest is booked; one stack tile stands for two units.
    rect(g,61,265,153,64,'#a3997e');rect(g,59,262,153,62,'#b4aa90');
    const n=Math.ceil(s.budget/2);
    for(let j=0;j<n;j++)crate(g,66+(j%8)*17,305-Math.floor(j/8)*12,15);
    pill(g,57,327,164,19,'#52675f');txt(g,tr('仓内 ','DEPOT RESERVE  ')+fixed(s.budget),139,337,11,'#ffedcb');
    for(let i=0;i<3;i++){const x=61+i*43;rect(g,x,213,25,3,'#b4a98b');if(!s.dispatched)van(g,x+9,221,1,['#82774e','#527b79','#a96a4f'][i],.88);}
    person(g,181+38*(s.dispatched?1:ease(s.u/.1)),204,Math.min(s.u,.1)*60,6,!s.dispatched);
    tree(g,42,352,.9);tree(g,231,348,.85);
  }
  function landscape(g,s) {
    rect(g,0,0,1060,457,'#c7d1b7');
    for(let i=0;i<22;i++){
      const xx=15+i*50;poly(g,[[xx,34],[xx+7,20],[xx+43,20],[xx+40,34]],i%3?'#b4bca3':'#aeb99e');rect(g,xx+4,34,37,14,'#d7d7c0');
      if(i%2===0)tree(g,xx+39,49,.65);
    }
    for(let i=0;i<4;i++)for(let j=0;j<10;j++){
      const xx=17+j*112+(i%2)*13,yy=65+i*104;if(j<3&&i>0)continue;
      line(g,[[xx,yy],[xx+6,yy-2]],'#b0bca3',1.2);
    }
    // The main avenue and its three parallel market streets form a connected network.
    road(g,[[spine,54],[spine,440]],23);
    road(g,[[222,225],[spine,225]],22);
    for(let r=0;r<3;r++)road(g,[[spine,155+r*132],[1036,155+r*132]],22);
    for(let r=0;r<3;r++){const yy=155+r*132;for(let c=0;c<3;c++){
      const xx=stores[3*r+c].x+43;rect(g,xx-5,yy-22,10,11,'#c6bb9e');
      for(let k=0;k<4;k++)rect(g,xx+66+k*3-1,yy-9,1.5,18,'#e2dcc6');
    }}
    depot(g,s);sideYard(g,s);
    for(let i=0;i<count;i++)shop(g,s,i);
    if(s.dispatched&&s.u<.76){
      for(let i=0;i<count;i++){
        const path=roads[i],start=.105+.009*(i%3),p=ease((s.u-start)/(.46-start));
        if(s.u<start)continue;
        let pos=point(path,p);
        if(s.u>.54){const home=ease((s.u-.54)/.22);pos=point(path,1-home);pos[2]*=-1;}
        if(i===focus&&p<1){g.setLineDash([4,4]);line(g,path,'#e9c788',2.5);g.setLineDash([]);}
        van(g,pos[0],pos[1],pos[2],i===focus?'#a04d39':palette[i],i===focus?1.16:.89);
        const loadLabel=fixed(s.d.rows[i].ship)+tr(' 单位',' units');
        if(s.u<.48&&(p>.57||i===focus)){
          const width=loadLabel.length*5.8+9;
          pill(g,pos[0]-width/2,pos[1]-25,width,13,i===focus?'#7d4936':'#455f5c');
          txt(g,loadLabel,pos[0],pos[1]-18,8.7,'#fff0d0');
        }
      }
    }
    if(s.closed){for(let i=0;i<count;i++){const p=stores[i];oval(g,p.x+47,p.y-45,6,6,s.shops[i].out?'#a9573a':'#4d806b');txt(g,s.shops[i].out?'!':'✓',p.x+47,p.y-45,8,'#fff4db');}}
    pill(g,43,37,172,21,'#4e6d62');txt(g,tr('中央仓库与分拨场','CENTRAL DEPOT & YARD'),129,48,11,'#fff1d4');
    pill(g,788,36,204,20,'#637a69');txt(g,tr('集市街区 · 九家门店','MARKET DISTRICT  /  09 SHOPS'),890,46,10.5,'#fff2da');
  }
  function ledger(g,w,y,h,s) {
    rect(g,0,y,w,h,'#294444');
    const mob=w<560,pad=mob?12:25,mid=w*(mob?.53:.49),gap=mob?8:20;
    const top=y+h*.27,base=y+h*.69,a=s.shops[focus],b=s.d.rows[focus];
    txt(g,tr('04 店 · 店员可见','MARKET 04  /  REGISTER'),pad,top,mob?10:13,'#f2d9a4','left');
    txt(g,tr('销量 ','Sold ')+fixed(a.seen)+(a.out?tr(' · 售罄',' · sold out'):tr(' · 余 ',' · left ')+fixed(a.stock)),pad,base,mob?12:17,'#f9f5e8','left');
    rect(g,mid-gap,y+h*.18,1,h*.63,'#648079');
    txt(g,tr('回放观察 · 未满足需求','REPLAY OBSERVER  /  UNMET'),mid,top,mob?10:13,'#f2d9a4','left');
    const latent=s.closed?fixed(b.lost):'—';
    txt(g,tr('04 店  ','Market 04  ')+latent,mid,base,mob?12:17,'#faf5e7','left');
    if(!mob&&w>760){const x=w*.76;txt(g,tr('路径成本 · 配送 / 持有 / 缺货','COST  /  SHIP · HOLD · SHORT'),x,top,12,'#f2d9a4','left');
      txt(g,[s.dispatched?s.d.freight:0,s.closed?s.d.carry:0,s.closed?s.d.missed:0].map(fixed).join('  /  '),x,base,15,'#f9f5e8','left');}
  }
  function draw(canvas,s,_,choice,f,view) {
    const box=canvas.getBoundingClientRect(),w=box.width,h=box.height;if(!w||!h)return;
    const g=canvas.getContext('2d');g.save();g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    const mobile=w<600,foot=Math.min(h*.21,mobile?59:75),ph=h-foot,ww=1060,hh=457;
    const dest=roads[focus],drive=ease((s.u-.105)/.355),at=!s.dispatched?[142,183]:!s.arrived?point(dest,drive):[stores[focus].x,stores[focus].y-15];
    function paint(x,y,pw,phh,close){
      g.save();g.beginPath();g.rect(x,y,pw,phh);g.clip();rect(g,x,y,pw,phh,'#c7d1b7');
      const zoom=close?Math.min(pw/(mobile?370:645),phh/(mobile?156:265)):Math.min(pw/ww,phh/hh);
      const offset=(available,world,target)=>{const full=world*zoom;return full<=available?(available-full)/2:Math.max(available-full,Math.min(0,available/2-target*zoom));};
      g.translate(x+offset(pw,ww,at[0]),y+offset(phh,hh,at[1]));g.scale(zoom,zoom);landscape(g,s);g.restore();
    }
    const mapH=w/ww*hh,hasInset=view!==0&&mobile&&ph-mapH>77;
    if(hasInset){paint(0,0,w,mapH,false);paint(0,mapH,w,ph-mapH,true);rect(g,0,mapH,w,2,'#eee3c2');
      pill(g,8,mapH+6,en?83:64,17,'#3a5752');txt(g,tr('现场特写','CLOSE VIEW'),13,mapH+15,9.5,'#fff3d5','left');
    }else paint(0,0,w,ph,view===0);
    ledger(g,w,ph,foot,s);g.restore();
  }
  window.ORTOPIA_LABS.P0514={
    batch:null,duration:32,title:tr('九家商店如何分掉仓库最后 48 单位？','Which markets receive the depot’s last 48 units?'),
    views:[tr('跟随 04 店补货','Follow Market 04'),tr('市场街区全景','Market district panorama')],
    choices:[tr('档案 · 两期均分','Archived equal split'),tr('按首期售罄补货','Prioritize observed stockouts'),tr('首期多发货','Front-load deliveries')],
    action:tr('在同一需求路径上，切换 48 单位货物的两期分配办法。','Allocate the same 48 units over two periods and compare the policies on one demand path.'),
    scope:tr('medium/I001 有九店、两期和 48 单位仓存。档案连续策略每店每期发 8/3 单位。另两种策略与同一条支持集内的示例需求路径均用于比较；展示的是该路径的配送、持有与缺货成本。决策只读销售和剩余库存。街区、车程及顾客动作是示意，配额在每期同时确定。','medium/I001 has nine stores, two periods and 48 units at the depot. The archived continuous policy ships 8/3 units per store per period. Two illustrative alternatives face the same demonstration demand path in the instance support. The displayed costs are realized shipping, holding and shortage costs. Decisions use observable sales and stock only. Streets, travel and shoppers are illustrative. The model assigns all shipments simultaneously each period.'),
    chapters:()=>[{at:.07,label:tr('首期发运','First dispatch')},{at:.36,label:tr('跟踪 04 店的销量','Observe Market 04 sales')},{at:.47,label:tr('查看截尾销售记录','Inspect censored receipts')},{at:.55,label:tr('分配剩余仓存','Allocate the reserve')},{at:.96,label:tr('两期成本结算','Settle path costs')}],
    frame,draw
  };
})();
