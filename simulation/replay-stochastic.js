/* Medium/I004. Tracks are fixed paired experiments. Only the camera and markers interpolate. */
(() => {
'use strict';
const en=document.documentElement.lang.startsWith('en');
const t=(a,b)=>en?b:a;
const fmt=x=>!Number.isFinite(x)?String(x):x!==0&&Math.abs(x)<.0001?x.toExponential(4):
  x.toLocaleString('en-US',{maximumFractionDigits:Math.abs(x)>9999?1:5});
const pct=x=>+(x*100).toFixed(2)+'%';
const specs=[
['核心状态的逃逸与回返','Escaping the transient core','首步固定为纯策略','Fix the first row','沿前进边与捷径逐点检查下界矩阵。保证值取最不利列。','Probe forward and shortcut edges. The guarantee uses the least favorable column.'],
['先激活哪个项目','Which project should run first?','改选首个项目','Switch the first project','从项目的初始信念出发，只更新被激活的项目。十步收益使用同一组随机数。','Only the selected project updates its belief. Both ten-step runs use the same random draws.'],
['两种治疗方案的总体收益','Treatment shares under two models','仅用方案一','Use plan one alone','按信号历史传播各组人群的质量，再按悲观系数合并两个模型的累计收益。','Propagate cohort masses through signal histories and combine the two models with the pessimism weight.'],
['占用测度与状态迁移','From occupancy to transitions','首步改选相邻动作','Change the first action','各状态取占用量最大的动作，再按转移律抽样。路径成本未做占用测度归一化。','Use the most occupied action and sample transitions. The path cost is unnormalized.'],
['奖励序列中的匹配','Matching a reward sequence','更换第二步动作','Switch the second action','保留已知的两项奖励。每次匹配首项都增加折扣效用。','Keep the two known rewards. A match with the first earns discounted utility.'],
['高占用状态的成本与流向','Where stationary mass goes','换一个可行动作','Try other legal actions','逐一检查十个高占用状态的众数动作和转移分布。这些状态独立展示。','Inspect modal actions and transition laws in ten high-mass states, each examined independently.'],
['从观测修正成本判断','Cost decisions after each observation','换首个动作','Switch the first action','从概率最高的根观测出发，沿上界策略跟踪条件期望成本，截去尾项。','Start with the most likely initial observation. Follow the upper policy and omit the remaining tail cost.'],
['知情控制者的重复对局','An informed player in repeated play','首轮改用纯策略','Fix the opening row','从最可能的初始状态对出发，按控制者动作抽取下一对信号。','Start at the modal pair and draw the next signals conditional on the informed action.'],
['观测、决策与期末残值','Observation, action and salvage','更换首次决策','Switch the opening action','从最可能的根信号沿策略树更新信念，最后单独计入期末残值的条件期望。','Follow one observation branch from the modal root signal and add conditional expected salvage at the end.'],
['两条私有状态链的对局','A game with two private chains','固定首轮行策略','Fix the opening row','两位玩家各自观察一条独立演化的马尔可夫链。初态取各自的众数。','Each player sees an independent Markov chain. Both start at their modal states.'],
['两台机器的派工顺序','Dispatching jobs to two machines','交换首批派工','Swap the opening jobs','按机器、任务和加工时长固定完工抽样。每个任务在完工时计入加权时间。','Fix the draws by machine, job and processing age. Charge each job at completion.'],
['运营动作的折扣成本','Operating costs over time','首步改用相邻动作','Change the opening action','按局部或背景分布抽取后继状态，仅展示前十步的折扣成本。','Sample local or background transitions. Accumulate the first ten discounted costs.'],
['补货时机与配送里程','When should the truck restock?','缺货时才补货','Wait for a shortage','截取一条实际路线。需求按相同样本取值，尾部增量 Z 固定为零，里程按各段距离向上取整。','One route, shared demand draws, excess Z fixed at zero. Each leg distance rounds up to the next integer.'],
['系统配置的情景成本','System design across scenarios','使用给定可行解','Use the supplied feasible design','校验全部容量约束后，使用完整配置计算四个情景的加权成本。图中仅列前十二个分量。','Check capacity constraints and evaluate all four scenarios on the full design. Only its first twelve entries are drawn.'],
['沿均衡策略走到尾部','Following an equilibrium to its tail','根节点单次偏离','Deviate at the root','固定后续行动，比较当前玩家的收益下界。归档最大偏离收益上界适用于原策略。','Hold later actions fixed. Compare lower payoffs for the current player. The deviation bound applies to the archived profile.'],
['子博弈里的路径选择','A path through the subgames','改变根节点选择','Change the root move','每条边展示当前玩家在后续策略下的叶收益。路径数是归档均衡支持的根路径总数。','Edges show the mover’s induced leaf payoff. The archived count includes all supported root plays.'],
['冲击如何改变对局','Shocks in a discounted game','改用另一行开局','Start in a different row','按折扣策略抽取双方动作，再按冲击概率选择背景或局部状态转移。','Sample both discounted strategies, then draw the shock that selects a background or local transition.'],
['上下界在哪里一致','Where do the bounds agree?','加大两侧斜率','Steepen both slopes','沿两个信念顶点间的线段查看差值。重合体积在完整单纯形上重新积分，两侧斜率各改变 0.0001。','Inspect the gaps along a simplex edge. Integrate over the full simplex after changing both slopes by 0.0001 in opposite directions.'],
['可数状态中的折扣收益','Discounted rewards on a countable space','切换首步动作','Switch the opening action','从初始质量最大的头部状态开始，最多走十步，若进入几何尾部则停止。','Start at the highest-mass head state. Stop after ten steps or at entry into the geometric tail.'],
['可交换状态转移的对局','Play with commuting transitions','改用纯策略开局','Fix the opening row','从初始分布众数出发，抽取末轮策略的动作，按对应模运算转移状态。','Start at the modal initial state. Draw actions from the final policies and apply the modular transition.']
];
const kinds={visit:t('客户配送','Delivery'),restock:t('预防补货','Planned refill'),short:t('缺货回仓','Shortage'),back:t('返回补送','Redelivery'),return:t('收车回仓','Return')};
const game=k=>['A01','A08','A10','B07','B10'].includes(k);
const belief=k=>['A02','A07','A09'].includes(k);
const tree=k=>k==='B05'||k==='B06';
const idx=(e,i)=>e.labels?.[i]??i;
const stepName=(k,e)=>k==='B03'?kinds[e.kind]:k==='B01'?t('时段 ','Slot ')+e.src:k==='B08'?pct(e.mix):e.src+' → '+e.dst;
const length=d=>Math.max(...d.tracks.map(row=>row.length));
const status={bounds:t('归档区间','Archived interval'),optimal:t('归档最优值','Archived optimum'),feasible:t('归档可行解','Archived feasible solution')};
function evidence(d){
 const value=d.status==='bounds'&&d.bounds?d.bounds.join(' … '):d.anchor;
 const note=d.key==='B05'?t('偏离收益上界','Deviation bound'):d.key==='B06'?t('均衡路径数','Supported plays'):status[d.status];
 return note+' · '+value+t('。两组试算固定输入，切换方案会替换整条轨迹。局部观测量不代表全局最优值。','. Both runs use fixed inputs. Switching replaces the entire trace. Local observations do not establish an optimum.');
}
function frame(d,c,f){
 const a=d.tracks[c],k=d.key,l=length(d),u=f*l,i=Math.min(a.length-1,Math.floor(u+1e-8)),e=a[i],phase=Math.max(0,Math.min(1,u-i));
 const m=[],add=(cn,eng,x)=>m.push([t(cn,eng),fmt(x)]);
 let caption=stepName(k,e),detail='';
 if(game(k)){
   add('行','Row',e.at); add('列','Column',e.col??e.q.indexOf(Math.max(...e.q)));
   if(k==='A01'){add('首行概率','Row 0 share',pct(e.p[0]));add('最坏列下界','Row guarantee',e.score);}
   else{add('本轮收益','Stage payoff',e.score);add('样本均值','Sample mean',e.total/(i+1));detail=t('本轮期望 ','Stage expectation ')+fmt(e.mean);}
 }else if(k==='B01'){
   add('机器 1','Machine 1',e.active[0]||'–');add('机器 2','Machine 2',e.active[1]||'–');add('已完工','Completed',e.done.length+'/9');add('加权完工时间','Weighted time',e.weighted);
   detail=t('本段完工任务 ','Finished jobs ')+(e.end.join(', ')||'–');
 }else if(k==='B03'){
   add('需求 / 待补送','Demand / due',e.need);add('到站处理后库存','Load after stop',e.load);add('本段距离','Leg distance',e.score);add('累计距离','Total distance',e.total);
   detail=t('路线 ','Route ')+e.routeNo+' · '+e.src+' → '+e.dst+' · '+t('该路线归档期望距离 ','Expected route distance ')+fmt(e.expected);
 }else if(k==='B04'){
   add('情景成本','Scenario cost',e.values[i]);add('权重','Weight',pct(e.share));add('本项贡献','Contribution',e.score);add('累计成本','Running cost',e.total);
   detail=t('最高全局容量利用率 ','Peak global utilization ')+pct(Math.max(...e.budget));
 }else if(tree(k)){
   add('行动者','Player',e.owner);add('动作编号','Move',idx(e,e.at));add(k==='B05'?'收益下界':'收益',k==='B05'?'Payoff floor':'Payoff',e.score);add('所到叶节点','Induced leaf',e.leaf);
   detail=t('后续收益向量 ','Payoff vector ')+e.pay.map(fmt).join(' / ');
 }else if(k==='B08'){
   add('顶点权重','Vertex weight',pct(e.mix));add('上界差','Upper gap',e.values[0]);add('下界差','Lower gap',e.values[1]);add('一致体积','Agreement',pct(e.score));
   detail=e.at<0?t('界间未定','Undetermined'):t('共同动作 ','Shared action ')+e.at;
 }else if(k==='A03'){
   add('方案一占比','Plan 1 share',pct(e.p[0]));add('模型 1','Model 1',e.after[0]);add('模型 2','Model 2',e.after[1]);add('稳健收益','Robust gain',e.score);
   detail=t('采取动作 1 的人群占比 ','Cohort choosing action 1 ')+pct(e.before[1]);
 }else if(k==='A06'){
   add('动作','Action',idx(e,e.at));add('原策略概率','Policy mass',pct(e.before[e.at]));add('即时成本','Current cost',e.score);add('最大流向概率','Largest flow',pct(Math.max(...e.after)));
   detail=t('转移顺序为停留、前进、送出、重启和跳转','Flows follow stay, advance, send, reboot and jump.');
 }else{
   const cost=['A04','A07','B02'].includes(k);
   if(k==='A05'){
     add('目标 / 本次','Target / observed',e.target+' / '+e.outcome);add('匹配概率','Match chance',pct(e.values[e.at]));
     detail=t('动作 ','Action ')+e.at;
   }else{
     add(k==='A02'?'项目':'动作',k==='A02'?'Project':'Action',e.signal==='T'?'–':k==='A02'?e.src:e.at);
     if(belief(k)){add('观测','Signal',e.signal);detail=e.signal==='T'?t('期末残值','Salvage'):t('最大后验概率 ','Peak posterior ')+pct(Math.max(...e.after));}
     else add('后继状态','Next state',e.dst);
   }
   add(cost?'折扣成本':'折扣收益',cost?'Discounted cost':'Discounted gain',e.score);add(cost?'累计成本':'累计收益',cost?'Running cost':'Running gain',e.total);
 }
 return {e,a,i,k,phase,clock:(i+1)+' / '+a.length,metrics:m,caption:[caption,detail].filter(Boolean).join('  ·  ')};
}
// Common drawing primitives in scene coordinates, never in model units.
const worlds=Object.create(null);
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),lerp=(x,y,u)=>x+(y-x)*u;
function brush(canvas,follow,scene){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#e7e6d9';c.fillRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';
 function camera(x,y,zoom=1.25){
   const minWidth=scene==="B10"?695:450;
   // The full view always retains both endpoints. The tracking lens follows the active handoff.
   const fit=Math.min(W/1120,H/560);
   const z=follow?Math.max(fit,Math.min(Math.max(fit*zoom,H/560),W/minWidth)):fit;
   const dx=W<1120*z?clamp(W/2-z*x,W-1120*z,0):(W-1120*z)/2;
   const dy=H<560*z?clamp(H/2-z*y,H-560*z,0):(H-560*z)/2;
   c.setTransform(z,0,0,z,dx,dy);c.beginPath();c.rect(0,0,1120,560);c.clip();
 }
 function paint(fill,stroke,sw=1){if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
 function box(x,y,w,h,fill,r=0,stroke=null,sw=1){
   c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);paint(fill,stroke,sw);
 }
 function dot(x,y,r,fill,stroke,sw){c.beginPath();c.arc(x,y,Math.max(0,r),0,2*Math.PI);paint(fill,stroke,sw)}
 function oval(x,y,rx,ry,fill,stroke,sw){c.beginPath();c.ellipse(x,y,Math.abs(rx),Math.abs(ry),0,0,2*Math.PI);paint(fill,stroke,sw)}
 function drawPoints(points){c.beginPath();for(const [x,y] of points)c.lineTo(x,y)}
 function poly(points,fill,stroke,sw){drawPoints(points);c.closePath();paint(fill,stroke,sw)}
 function path(points,color,width=1,dash=[]){drawPoints(points);c.setLineDash(dash);paint(null,color,width);if(dash.length)c.setLineDash([])}
 function line(x,y,X,Y,color,width=1,dash=[]){path([[x,y],[X,Y]],color,width,dash)}
 const font=(sz,weight=700)=>weight+' '+sz+'px "Segoe UI","Microsoft YaHei",sans-serif';
 function txt(text,x,y,size=16,color='#203c3a',align='center',maxWidth=500,weight=700){
   c.fillStyle=color;c.font=font(size,weight);c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y,Math.max(1,maxWidth));
 }
 function tag(text,x,y,bg='#fffdf4',color='#243c38',size=16){
   c.font=font(size);const w=c.measureText(text).width+17,h=size+12;
   box(x-w/2,y-h/2+2,w,h,'#14262224',6);box(x-w/2,y-h/2,w,h,bg,6);txt(text,x,y+.6,size,color);
 }
 const shadow=(x,y,rx,ry)=>oval(x,y,rx,ry,'rgba(22,45,43,.19)');
 function person(x,y,s=1,shirt='#208f8c',walk=0,dir=1,hat=null){
   c.save();c.translate(x,y);c.scale(s*dir,s);
   const step=Math.sin(walk*2*Math.PI),skin='#efb37c',dark='#233e46';
   shadow(1,0,13,3.5);
   for(let j of [-1,1]){
    const k=step*j,px=j*3+6*k,py=-3-3*Math.max(0,k);
    path([[j*3,-18],[j*3+3*k+1,-11],[px,py]],j<0?'#203b48':'#365569',5);
    line(px-1,py,px+3,py,dark,4);
   }
   c.translate(0,-Math.abs(step)*1.5);
   line(4,-30,8+4*step,-19,skin,4);
   box(-8,-34,16,18,shirt,4);box(-8,-26,16,9,'#0a353322',2);
   line(-5,-31,-8-4*step,-23,shirt,5.5);line(-8-4*step,-23,-5-7*step,-18,skin,4.2);
   box(-3,-37,7,5,skin,1);dot(0,-41,9,dark);box(-4,-47,12,12,skin,4);dot(8,-40,1.7,skin);dot(5,-41,1.1,dark);
   if(hat){box(-10,-53,19,10,hat,6);box(-11,-46,24,3,hat,1.5);line(-7,-49,3,-49,'#ffffff70',1.7)}
   else path([[-7,-45],[-3,-48],[4,-48],[7,-46]],dark,5);
   c.restore();
 }
 function tree(x,y,s=1,variant=0){
   c.save();c.translate(x,y);c.scale(s,s);shadow(6,0,23,6);
   box(-3,-39,7,39,'#795c45',1);
   if(variant===1){
    for(let j=0;j<3;j++){const b=-12-15*j,w=24-j*4;
     poly([[-w,b],[0,b-37],[w,b]],['#326458','#397863','#579474'][j]);poly([[0,b-37],[w,b],[0,b-5]],'#1d443b38')}
   }else{
    dot(5,-37,20,'#39765a');dot(-9,-43,18,'#579762');dot(3,-56,20,'#75a963');
    oval(-5,-62,10,8,'#a5c776');dot(-17,-44,5,'#89b975');
   }c.restore();
 }
 function crate(x,y,s=1,color='#d89952'){
   c.save();c.translate(x,y);c.scale(s,s);shadow(3,0,19,4);
   box(-16,-24,28,24,color,1);poly([[12,0],[17,-5],[17,-29],[12,-24]],color);poly([[12,0],[17,-5],[17,-29],[12,-24]],'#52331555');
   poly([[-16,-24],[-11,-29],[17,-29],[12,-24]],color);poly([[-16,-24],[-11,-29],[17,-29],[12,-24]],'#fff6e05a');
   box(-5,-24,6,10,'#ffe0a2');line(-2,-25,2,-28,'#ffe3b0',5);box(1,-10,8,6,'#fff5df');c.restore();
 }
 function building(x,y,w,h,wall='#f7e8cd',roof='#598789',name=''){
   c.save();c.translate(x-w/2,y-h);c.scale(w/140,h/110);
   const ink='#2b4d50';
   poly([[0,110],[145,110],[157,98],[130,89],[0,94]],'#20393d32');
   box(6,28,117,82,wall);poly([[123,28],[135,13],[135,98],[123,110]],wall);poly([[123,28],[135,13],[135,98],[123,110]],'#23363736');
   box(6,28,117,9,'#4c36332b');box(6,104,117,6,'#81694e');
   poly([[0,28],[16,2],[140,2],[124,28]],roof);box(0,28,124,5,ink);
   for(let j=6;j<122;j+=9)line(j,25,j+12,5,'#ffffff36',1.4);
   box(50,67,28,43,ink);box(53,70,22,39,'#537879');line(64,71,64,109,ink,2);
   for(const j of [14,86]){box(j,65,29,27,ink,1);box(j+2,67,25,22,'#9cc9c7');line(j+14,67,j+14,90,ink,2);box(j-2,91,33,4,'#fff2df')}
   if(name){box(13,39,102,20,ink,3);txt(name,64,49,14,'#fff8df','center',94)}
   else for(let j=16;j<112;j+=20)box(j,42,14,13,'#6c8985',1);
   c.restore();
 }
 function truck(x,y,s=1,color='#dc7445',dir=1){
   c.save();c.translate(x,y);c.scale(s*dir,s);shadow(0,0,52,6);
   box(-47,-16,94,8,'#2a4147',2);box(-47,-51,63,36,'#fcf5dd',3,'#657773',1);
   box(-46,-25,61,9,color);box(-46,-50,61,4,'#ffffff');
   for(let j=-40;j<11;j+=7)line(j,-44,j,-28,'#dfd8bf',1.5);
   poly([[17,-12],[17,-44],[36,-44],[45,-27],[50,-25],[50,-12]],color);
   poly([[22,-40],[34,-40],[41,-27],[22,-27]],'#1b4853');line(24,-38,29,-38,'#9fdad8',2);
   box(43,-21,7,4,'#ffe580',1);box(42,-13,10,5,'#405258',1);
   for(let j of [-31,32]){dot(j,-9,10,'#243944');dot(j,-9,5.8,'#d4d5c6');dot(j,-9,3,'#697c7c')}
   c.restore();
 }
 function road(points,w=55){path(points,'#b0aa8e',w+14);path(points,'#f2e7cb',w+10);path(points,'#748486',w);path(points,'#f4e5b6',2,[16,14])}
 return {c,camera,box,dot,oval,line,path,poly,txt,tag,shadow,person,tree,crate,building,truck,road};
}

{
// A01–A05. Event interpolation is for travel only. The selected trace supplies all scores.
const ink='#213e47',cream='#fff3d4',jade='#197e76',coral='#dc6241',gold='#ffc152',white='#fffdfa';
const PI=Math.PI,sin=Math.sin,cos=Math.cos;
const tween=(p,start,end)=>smooth(clamp((p-start)/(end-start)));
function wash(g,y,h,top,bot){
 const grad=g.c.createLinearGradient(0,y,0,y+h);
 grad.addColorStop(0,top); grad.addColorStop(1,bot); g.box(0,y,1120,h,grad);
}
function place(g,x,y,s,f,rot=0,dir=1){
 const c=g.c;c.save();c.translate(x,y);c.rotate(rot);c.scale(s*dir,s);f();c.restore();
}
function clouds(g,x,y,r){
 const {oval}=g;
 for(const [u,v,w,h] of [[0,0,70,8],[-23,-8,24,11],[4,-12,17,15],[26,-7,18,10]])oval(x+r*u,y+r*v,r*w,r*h,'#fff6deaa');
}
function bird(g,x,y,n=1){
 g.path([[x-9*n,y-3*n],[x-4*n,y-3*n],[x,y],[x+4*n,y-4*n],[x+9*n,y-6*n]],'#315562',1.8*n);
}
function hill(g,y,height,color,phase){
 const points=[[0,y+95]];
 for(let x=0;x<=1120;x+=10)points.push([x,y-height*(.44+.27*sin(x*.013+phase)+.14*cos(x*.04+phase)+.09*sin(x*.073))]);
 points.push([1120,y+95]);g.poly(points,color);
}
function pennant(g,x,y,w,h,color,k){
 g.poly([[x,y],[x+w*.52,y+2],[x+w,y+sin(k)*3],[x+w-6,y+h*.42],[x+w,y+h],[x+w*.52,y+h+2],[x,y+h]],color);
}
const sea=[[170,184],[365,164],[622,174],[934,173],[862,297],[551,304],[278,292],[166,423],[411,421],[676,423],[994,425]];
function wake(j,u){
 const a=sea[j],b=sea[j+1],x=lerp(a[0],b[0],u),y=lerp(a[1],b[1],u);
 return [x-55+sin(PI*u)*(j===3?75:j===6?-58:0),y+53+sin(PI*u)*(j%3===0?9:15)];
}
function light(g,x,y,j,id,on,done,clock){
 const {box,oval,poly,line,dot,txt}=g;
 oval(x,y+7,76,21,'#ddffea4a');oval(x,y+7,63,18,'#71c1ac');
 poly([[x-58,y+8],[x-43,y-7],[x-22,y-13],[x+33,y-10],[x+57,y+7],[x+34,y+17],[x-26,y+18]],'#616967');
 oval(x,y,47,13,'#a7ad73');oval(x-6,y-3,39,8,'#d2ca86');
 for(let r of [-1,1]){
   const h=10+(j%3)*4;poly([[x+r*37,y],[x+r*27,y],[x+r*32,y-h]],'#28665c');
   oval(x+r*43,y+7,9,4,'#736b5a');
 }
 if(j%3===1){
   box(x+13,y-24,32,23,'#fff2cd',2);
   box(x+27,y-16,9,15,ink); box(x+17,y-15,6,7,'#64989a');
   poly([[x+9,y-22],[x+19,y-34],[x+39,y-34],[x+49,y-22]],'#ca583e');
  }else if(j%3===2){g.tree(x+30,y-2,.62,1);g.tree(x+43,y-1,.42,1);}
 const top=y-(on?66:52);
 poly([[x-17,y],[x-10,top+16],[x+10,top+16],[x+17,y]],'#fff4d5');
 poly([[x-14,y-17],[x-13,y-28],[x+13,y-28],[x+14,y-17]],j%3===0?coral:'#2b797c');
 poly([[x+7,top+16],[x+10,top+16],[x+17,y],[x+7,y]],'#4b4b5136');
 box(x-12,top,24,16,ink,2);box(x-9,top+3,18,10,on?gold:done?'#99e4cc':'#89b8ba',1);
 line(x,top+2,x,top+13,ink,2);box(x-17,top+14,34,5,ink,2);
 poly([[x-15,top],[x,top-11],[x+15,top]],coral);
 line(x,top-11,x,top-18,ink,2);dot(x,top-18,2,cream);
 if(on){
  const beam=g.c.createRadialGradient(x,top+7,0,x,top+7,42);beam.addColorStop(0,'#fffabaef');beam.addColorStop(1,'#ffe57f00');
  dot(x,top+7,42,beam);
 }
 box(x-25,y-6,52,19,on?gold:ink,4);txt(id,x,y+4,14,on?ink:white);
 if(done){line(x-26,y-8,x-26,y-40,ink,2);pennant(g,x-26,y-40,-23,10,jade,clock+j);}
}
function tug(g,x,y,k,dir,tilt,e){
 const {oval,box,poly,line,dot}=g;
 place(g,x,y,1,()=>{
  oval(-8,4,60,9,'#1b485552');
  for(let n=0;n<3;n++)oval(-30-(k*34+n*14)%40,5+sin(n*9+k*2)*3,14,2.2,'#e4f5d7aa');
  box(-22,-43,12,26,ink,1);box(-23,-44,14,7,coral,1);
  box(-16,-39,32,24,cream,4);box(-21,-41,40,6,'#245064',2);
  for(let n=-1;n<=1;n++)box(n*9-3,-33,7,10,'#357888',1);
  line(7,-42,7,-75,ink,2);
  e.p.forEach((v,n)=>{if(v>0)pennant(g,7,-75+n*13,-(10+28*v),9,n?gold:'#ff7850',k*4+n);});
  poly([[-44,-21],[15,-17],[48,-26],[36,-7],[22,3],[-31,3]],'#da5237',ink,2);
  line(-39,-14,38,-14,cream,3);
  for(let n=-1;n<=1;n++)dot(n*18,-8,4,ink,cream,1.5);
  line(-29,3,29,3,ink,4);
  for(let n=0;n<3;n++)oval(-17-n*9,-51-n*8+sin(k*7+n),5+n*2,4+n,'#fffbe8ac');
 },tilt,dir);
}
worlds.A01={
 title:t('穿过灯塔群岛','Through the lighthouse islands'),
 action:t('把首步改成纯策略，观察船上两面旗与首站保证值。','Fix the opening move. Watch the two flags and the first guarantee.'),
 scope:t('岛屿映射核心状态，航线依次检查捷径与前进边。船旗表示行策略权重，岸旗表示列众数。保证值按最不利列计算。','Islands represent core states along shortcut and forward probes. Boat flags show row weights, shore flags the modal column. The guarantee uses the worst column.'),
 caption:({e,i})=>(i%3===0?t('捷径','Shortcut'):t('前进','Forward'))+'  '+e.src+' → '+e.dst+'   ·   '+t('红旗 / 黄旗 ','Red / gold ')+e.p.map(pct).join(' / '),
 draw(g,s){
  const {e,a,i,phase:p}=s,{oval,dot,line,box,poly,txt}=g,k=i+p,u=tween(p,.15,.91),[x,y]=wake(i,u),dir=sea[i+1][0]>sea[i][0]?1:-1;
  g.camera(x,y-30,1.32);
  wash(g,0,120,'#7eb7ca','#ffe2ae');dot(872,60,40,'#fff6ba');
  clouds(g,223,45,1.2);clouds(g,642,44,.8);clouds(g,980,27,.7);
  hill(g,118,53,'#8eacaf',0);hill(g,127,38,'#658d93',5);
  wash(g,117,443,'#66bcb9','#22627b');
  for(let l=0;l<235;l++){
   const xx=(l*443)%1110+sin(k*2+l)*5,yy=119+(l*19)%441;
   line(xx,yy,xx+7+l%24,yy,l%4?'#cffcf041':'#0f586943',1+l%3*.7);
  }
  for(let l=0;l<7;l++)bird(g,330+23*l+4*k,52+sin(k+5*l)*8,.7);
  for(let j=0;j<3;j++){
   const xx=446+j*78,yy=519+(j%2)*13;
   oval(xx,yy,19,5,'#3c6671');
   poly([[xx-12,yy],[xx-6,yy-8],[xx+4,yy-6],[xx+11,yy]],'#496060');
   line(xx-28,yy+4,xx+25,yy+4,'#95d6ca8a',2);
  }
  for(let j=0;j<sea.length;j++){
   const [sx,sy]=sea[j]; light(g,sx,sy,j,j?a[j-1].dst:a[0].src,j===i,j<i||p===1,k);
  }
  const [bx,by]=sea[i],column=e.q.indexOf(Math.max(...e.q));
  line(bx+32,by,bx+32,by-69,ink,3);
  pennant(g,bx+32,by-69,45,23,column?'#323f72':'#8c4d80',k*4);
  txt('C'+column,bx+50,by-56,15,white);
  for(let j=Math.max(0,i-1);j<=i;j++){
   const tail=j===i?u:1;
   for(let q=.02;q<tail;q+=.03){
    let [xx,yy]=wake(j,q);oval(xx,yy+4*sin(q*31+k*3),5,2,j===i?'#eaffdcba':'#eaffdc46');
   }
  }
  tug(g,x,y+sin(k*8)*1.8,k,dir,sin(k*8)*.035,e);
  for(let l=0;l<2;l++){
   const x0=24+l*1070;for(let j=0;j<5;j++)oval(x0+j*14-24,565-j%3*6,37,17,'#3a5d60');
   g.tree(x0,560,1.3,1);
  }
 }
};

function gear(g,x,y,r,angle,paint){
 const {box,dot}=g;
 place(g,x,y,1,()=>{
  for(let i=0;i<8;i++)place(g,0,0,1,()=>box(-r*.19,-r*1.13,r*.38,.35*r,paint,2),i*PI/4);
  dot(0,0,r*.91,paint);dot(0,0,r*.65,'#4b6169');dot(0,0,r*.28,cream);
  for(let i=0;i<4;i++)dot(cos(PI*i/2)*r*.49,sin(PI*i/2)*r*.49,r*.095,paint);
 },angle);
}
function plant(g,x,y,S=1){
 place(g,x,y,S,()=>{
  for(let j=-2;j<3;j++)place(g,0,-15,1,()=>g.oval(0,-14,6,21,j%2?'#388771':'#72a972'),j*.48);
  g.poly([[-14,-22],[14,-22],[10,0],[-10,0]],'#c46e50');g.box(-16,-25,32,7,'#f6b584',2);
 });
}
const machineColors=['#d4683e','#5d8fb5','#539468','#917abb','#c18440'];
worlds.A02={
 title:t('五个项目共用一台机械臂','One arm, five projects'),
 action:t('改派首个项目，看机械臂去哪里，哪一台收到新信号。','Change the first assignment and follow the arm to its next signal.'),
 scope:t('每次只加工一个项目。指示灯保留各工位收到的信号，工位铭牌列出最近一次更新后概率最高的状态。两次试算共用随机数。','Only one project advances. Lamps store its signals. The plate names the most likely state after the latest update. Runs share random draws.'),
 caption:({e})=>e.src+'  →  '+e.dst+'   ·   '+t('最大后验概率 ','Peak posterior ')+pct(Math.max(...e.after)),
 draw(g,s){
  const {e,a,i,phase:p}=s,{line,box,dot,oval,poly,txt,path}=g;
  const x=j=>152+204*j,k=i+p;
  const arm=lerp(i?x(a[i-1].at)+36:555,x(e.at)-33,tween(p,0,.28))+69*tween(p,.56,.82);
  const drop=tween(p,.28,.44)-tween(p,.46,.56)*.48+tween(p,.69,.81)*.48-tween(p,.82,.97);
  const gripY=210+drop*66;
  g.camera(arm,282+24*drop,1.19);
  wash(g,0,422,'#739196','#e2d4ae');wash(g,407,153,'#9ab0ac','#ced3bd');
  for(let j=0;j<6;j++){
   let x0=j*196-24;
   box(x0,14,180,170,'#42575d',5);box(x0+6,20,168,158,'#b2dddc');
   for(let m=0;m<7;m++)box(x0+6+m*24,130+(m*19)%32,24,44,'#a2bdb7');
   poly([[x0+10,20],[x0+78,20],[x0+20,171],[x0+10,171]],'#fffad965');
   line(x0+90,18,x0+90,178,'#608382',6);line(x0,65,x0+180,65,'#608382',6);
   box(x0+185,0,12,404,'#627b7b');line(x0,0,x0+94,74,ink,6);line(x0+94,74,x0+186,0,ink,6);
  }
  for(let j=-2;j<12;j++)line(560+(j-5)*113,407,560+(j-5)*161,560,'#778f8d',1.4);
  for(let y of [433,472,526])line(0,y,1120,y,'#778f8d',1.4);
  line(0,461,1120,461,'#ffe49d',6);line(0,474,1120,474,'#ffe49d',2);
  for(let j=0;j<5;j++){
   const X=x(j),active=e.at===j,lit=active&&p>.25;
   let memory=a.slice(0,i+(p>=.81?1:0)).filter(v=>v.at===j),last=memory.at(-1);
   g.shadow(X+8,421,94,16);
   for(let m of [-62,62])box(X+m-8,354,16,65,ink,3);
   box(X-84,309,168,91,'#3b555d',6);
   box(X-79,316,158,78,lit?'#fce4aa':'#e4ddc6',4);
   box(X-89,302,178,13,machineColors[j],3);
   box(X-77,290,154,13,ink,5);
   for(let n=0;n<11;n++)dot(X-68+n*13.6,297,4,'#a6b3a7');
   box(X-74,324,49,38,machineColors[j],5);txt('P'+(j+1),X-50,343,24,white);
   box(X-18,324,90,38,ink,4);
   if(last){
    const peak=Math.max(...last.after);
    txt('S'+last.after.indexOf(peak),X+27,335,14,cream);txt(pct(peak),X+27,353,16,'#99f8be');
   }else txt('—',X+27,342,23,'#9baead');
   for(let m=0;m<10;m++)dot(X-64+m*14,378,5,memory[m]?(memory[m].signal?gold:'#50b9d4'):'#afa99b',ink,1);
   line(X-69,292,X-69,245,ink,5);box(X-80,229,22,22,lit?gold:'#b3c3b8',6,ink,2);
   const pick=active&&p>.43&&p<.82;
   const pos=pick?arm:X-33+(active?69*(1-tween(p,.83,1))*(p>=.82?1:0):0),height=pick?gripY+2:278;
   gear(g,pos,height,21,memory.length*.7+(active&&p<.81?tween(p,.43,.81)*(PI*2+.7):0),machineColors[j]);
   if(active&&p>=.64)g.tag(e.dst,X-28,202,ink,e.signal?gold:'#83eafa',19);
  }
  box(0,93,1120,36,ink);box(0,97,1120,21,'#62777a');line(0,99,1120,99,'#bcd4c9',3);
  for(let j=0;j<63;j++)line(j*18,112,j*18+7,112,'#343f45',3);
  box(arm-18,117,36,gripY-143,'#52636a',3,ink,2);
  box(arm-9,147,14,gripY-170,'#e4efe1',2);
  box(arm-59,83,118,65,'#ee9d35',8,ink,3);box(arm-48,95,96,38,ink,6);
  for(let m of [-34,34])dot(arm+m,114,7,'#99e4d4');
  txt('P'+(e.at+1),arm,115,21,white);
  for(const dir of [-1,1]){
   const open=(1-drop)*12;
   path([[arm,gripY-30],[arm+dir*(23+open),gripY-16],[arm+dir*(22+open),gripY+4]],ink,10);
   dot(arm+dir*(23+open),gripY-16,5,gold);
  }
  box(arm-27,gripY-47,54,22,gold,6,ink,3);
  if(p>.43&&p<.82)oval(arm,gripY,34,34,'#cbffdf40');
  for(let j of [14,1073]){g.crate(j,550,2);g.crate(j+34,548,1.2);}
  g.person(lerp(301,805,k/10),504,1.65,ink,k,1,gold);
 }
};

function clipboard(g,x,y,color,index){
 g.box(x-12,y-14,24,31,color,3,ink,1.3);g.box(x-8,y-11,16,24,white,2);
 g.box(x-5,y-16,10,7,ink,2);g.txt(index,x,y+2,15,ink);
}
function cross(g,x,y,r,color){g.box(x-r,y-r/3,2*r,r*.66,color,1);g.box(x-r/3,y-r,r*.66,2*r,color,1);}
worlds.A03={
 title:t('三次就诊的治疗选择','Following three clinic visits'),
 action:t('只用方案一，观察紫色方案退出后两种治疗的分流。','Use plan one alone. Watch the violet plan leave the patient mix.'),
 scope:t('青色与紫色衣服示意两套策略，卡片显示治疗动作。人物按每次就诊的人群比例抽取作示意，不追踪个体疗效。两模型共用相同策略。','Teal and violet represent plans. Cards show treatment actions. Figures approximate the cohort mix at each visit, not individual outcomes. Both models share the policy.'),
 caption:({e})=>t('就诊 ','Visit ')+e.src.slice(1)+'  ·  '+t('动作 1 人群占比 ','Action 1 share ')+pct(e.before[1])+'  ·  '+t('较低收益模型 ','Lower model ')+(e.after[0]===e.after[1]?t('相同','Tie'):e.dst),
 draw(g,s){
  const {i,e,a,phase:p}=s,k=i+p,{box,poly,line,dot,txt,oval}=g;
  const station=j=>224+j*325;
  const x=station(i)-100+tween(p,0,.35)*100+tween(p,.69,1)*(i===a.length-1?98:225);
  g.camera(x,278,1.12);
  wash(g,0,295,'#edddc4','#fdf3d9');wash(g,270,290,'#e0c8a6','#f4e8cd');
  for(let j=0;j<16;j++)line(560+(j-8)*71,265,560+(j-8)*142,560,'#bb997958',2);
  for(let y of [298,339,402,483])line(0,y,1120,y,'#c3a7897a',2);
  box(0,231,1120,52,'#7cae9d');box(0,229,1120,9,'#518980');
  box(0,0,1120,21,'#bbd4bf');box(0,21,1120,7,'#628589');
  for(let j=0;j<3;j++){
   const X=station(j);
   box(X-142,58,161,152,'#759895',7);
   box(X-135,65,147,138,'#abdcd9',4);if(j===2)dot(X-20,95,17,'#fff4b5');
   clouds(g,X-76+12*j,113-j*9,.53+j*.1);
   for(let n=0;n<4;n++)g.tree(X-111+32*n,201,.63+(n%2)*.23,n%2);
   line(X-62,64,X-62,203,white,6);line(X-135,128,X+11,128,white,5);
   box(X-145,201,166,9,'#668b89',2);
   box(X+38,79,109,196,'#688683',5);box(X+45,88,95,179,'#419188',3);
   box(X+58,104,68,72,'#d7e9da',4);line(X+56,200,X+71,200,cream,5);
   cross(g,X+93,139,21,'#1f8e83');
   box(X+37,39,110,32,j===i?ink:'#d0bba1',6);
   txt(['01','02','03'][j],X+92,55,20,j===i?white:ink);
   g.person(X-18,285,1.6,white,0,1,'#c6e9e1');
   cross(g,X-24,231,5,jade);
   box(X-93,259,155,61,'#427877',4);box(X-89,262,147,53,'#8ac6ac',2);
   box(X-99,253,166,10,'#eab779',3);cross(g,X-59,288,13,white);
   box(X+3,211,52,35,ink,4);box(X+8,216,42,25,'#355c63',2);
   g.path([[X+11,230],[X+21,230],[X+24,221],[X+30,237],[X+34,228],[X+46,228]],'#8ad9b5',2);
   line(X+29,246,X+29,253,ink,5);
   if(j===i||j<i){
    const r=a[j],done=j<i||p>=.62;
    if(done){
     const pair=r.after[0]===r.after[1];
     for(let n=0;n<2;n++){
      box(X-31+n*42,272,38,31,pair||n===r.at?'#ffe6a7':'#fff8e7',4);
      txt('M'+(n+1),X-12+n*42,288,15,ink);
     }
    }
   }
   plant(g,X-132,309,1.55);
  }
  for(let j of [42,1068]){
   box(j-21,162,42,108,cream,7,ink,2);
   box(j-15,165,30,31,'#90d0d3',4);box(j-12,210,24,33,'#658686',3);
  }
  // Deterministic quantiles of the cohort by policy and conditional action.
  // The two models score this same mix. No simulated patient outcomes.
  const cols=[jade,'#8566a9'],cards=['#91cfdd',gold];
  for(let n=0;n<10;n++){
   const z=(n+.5)/10,j=z<e.p[0]?0:1,v=(z-(j?e.p[0]:0))/e.p[j],action=v<e.q[j]?1:0;
   const u=tween(p,.29+.022*n,.48+.022*n),dx=(n%5-2)*46,dy=Math.floor(n/5)*80;
   let px=x+dx,py=389+dy+6*sin(n*9);
   if(n===0||n===5)px+=8;
   g.person(px,py,1.13+.05*(n%3),cols[j],(p<.34||p>.69)?x/50:0,1,n%4===0?'#c77c55':n%4===1?'#497b83':null);
   if(p>=.29+.022*n){
    const tx=lerp(station(i)-12+dx*.56,px+17,u),ty=lerp(248,py-30,u)-19*sin(PI*u);
    place(g,tx,ty,.55+.45*u,()=>clipboard(g,0,0,cards[action],action));
   }
  }
  for(let j of [183,493,803]){
   for(let n=0;n<3;n++){
    const X=j+n*62;
    box(X-26,512,52,28,'#689a97',6);box(X-28,531,56,12,'#3c716e',3);
    for(const h of [-20,20])line(X+h,543,X+h,552,ink,4);
   }
   plant(g,j-64,546,1.34);
  }
 }
};

const lanes=['#ef9151','#50c4bc','#a98bdb','#eece57'];
function packet(g,x,y,j,id,hot){
 const {box,line,poly,txt}=g;
 if(hot)g.oval(x,y,45,28,'#f9f4ad32');
 box(x-25,y-13,50,31,'#122d3a',5);
 box(x-25,y-17,50,30,lanes[j],5,hot?'#fff3ba':ink,hot?2:1.5);
 poly([[x-25,y-12],[x-18,y-21],[x+23,y-21],[x+25,y-13]],hot?'#ffebb6':'#d4dddc');
 if(id!=='')txt(id,x,y-1,16,ink);
 else{
  line(x-18,y-8,x,y+2,ink,2);line(x,y+2,x+18,y-8,ink,2);
 }
}
worlds.A04={
 title:t('交换机里的优先队列','Priority at the switch'),
 action:t('改变首步动作，看哪类数据包先进入交换机，首步成本如何变。','Switch the first priority. See which packet enters first and how the initial cost changes.'),
 scope:t('用彩色数据包映射各状态下的动作编号。排队长度与设备布置仅示意。后继按转移律抽取，十步折扣成本未作占用量归一化。','Packet colors represent local action numbers. Queue lengths and hardware are illustrative. Successors are sampled. The ten-step cost is discounted but unnormalized.'),
 caption:({e})=>e.src+' → '+e.dst+'  ·  '+t('动作 ','Action ')+e.at+'  ·  '+t('即时成本 ','Immediate cost ')+fmt(e.values[e.at]),
 draw(g,s){
  const {i,e,a,phase:p}=s,k=i+p,{box,line,poly,dot,txt,oval,path}=g;
  const Y=j=>201+69*j,idx=e.at,entry=Y(idx);
  const u=tween(p,.12,.45),out=tween(p,.56,.90),dx=lerp(353,561,u)+(281+59*(i%3))*out,dy=lerp(entry,310,clamp((dx-390)/(505-390)))+(200+59*Math.floor(i/3)-310)*clamp((dx-696)/(766-696));
  g.camera(clamp(dx,369,745),clamp(dy,245,294),1.19);
  wash(g,0,410,'#152b3d','#43596a');wash(g,400,160,'#576772','#243c48');
  for(let j=-7;j<=7;j++)line(560+j*81,400,560+j*173,560,'#283e4b',2);
  for(let y of [426,461,512])line(0,y,1120,y,'#263846',2);
  for(let j=0;j<11;j++){
   let X=j*108-32;
   box(X,68,97,380,'#112535',6,'#668794',3);
   for(let n=0;n<14;n++){
    let y=77+n*25;box(X+6,y,85,22,'#304759',2);
    for(let r=0;r<8;r++)box(X+10+r*6,y+6,3,10,'#102838',1);
    for(let r=0;r<4;r++)dot(X+65+r*6,y+12,1.9,sin(k*4+j*n+r*12)>.2?'#7ddbc5':'#7b97a2');
   }
   for(let n=0;n<4;n++)path([[X+30+n*7,68],[X+30+n*7,38+n*5],[X+137+n*7,38+n*5],[X+137+n*7,68]],n%2?'#5286a1':'#e9a654',3);
  }
  for(let X of [110,500,850])box(X,16,150,7,'#a6ece7',3);
  // Cutaway of the switch cabinet. The address plate changes at handoff.
  g.shadow(546,468,470,49);
  box(83,130,942,347,'#0a2635',19,'#6f8997',5);box(96,142,915,318,'#243e52',15);
  box(532,94,59,61,'#486977',5);box(482,80,160,54,ink,8,'#9ebebd',3);
  txt('S '+(p>.54?e.dst:e.src),562,106,24,'#bdf6d2');
  for(let j=0;j<4;j++){
   const y=Y(j),exists=j<e.values.length;
   let conn=[[147,y],[390,y],[505,310]];
   path(conn,'#0d293a',50);path(conn,exists?'#5d8396':'#35495c',37);
   path(conn,exists&&j===idx?lanes[j]:'#8ca4b2',3,[6,10]);
   if(!exists)continue;
   dot(123,y,15,lanes[j]);txt(j,123,y,17,ink);
   for(let n=0;n<3;n++)packet(g,353-n*61-(j===idx?61*(1-tween(p,.23,.66)):0),y,j,'',false);
   if(j===idx&&p<.59){
    line(392,y-27,392,y+27,'#122535',6);
    line(392,y+20,392+35*sin(PI*u),y+20-45*cos(PI*u*.58),gold,7);
   }
  }
  for(let m=0;m<4;m++){
   const r=200+m*59;
   path([[603,310],[696,310],[766,r],[981,r]],'#0d293a',40);
   path([[603,310],[696,310],[766,r],[981,r]],'#476276',29);
   for(let h=0;h<3;h++)box(815+h*59,r-22,55,44,'#193242',7,'#708e99',2);
  }
  for(let j=0;j<i;j++)packet(g,842+59*(j%3),200+Math.floor(j/3)*59,a[j].at,j+1,false);
  box(497,175,129,253,'#92b4b1',10,ink,5);
  box(508,191,107,222,'#193847',6);box(501,277,121,66,'#071f2b',4);
  for(let h=0;h<2;h++){
   const cy=228+h*151;
   dot(561,cy,30,ink,'#6e95a4',3);
   for(let j=0;j<6;j++)place(g,561,cy,1,()=>oval(10,-8,6,13,'#6e93a5'),k*3+j*PI/3);
   dot(561,cy,7,gold);
  }
  if(p>.35&&p<.68){box(501,273,121,9,lanes[idx],3);box(501,339,121,9,lanes[idx],3);}
  packet(g,dx,dy,idx,i+1,true);
  g.tag(t('动作 ','Action ')+idx+t(' · 成本 ',' · Cost ')+fmt(e.values[idx]),dx,dx>770?440:dy-45,cream,ink,15);
  for(let n=0;n<3;n++)path([[194+n*22,477],[194+n*22,503+n*9],[392+n*54,503+n*9],[472+n*54,560]],lanes[n],6);
  g.person(1051,500,1.72,'#df9f47',0,-1,'#acc9cb');
 }
};

function marble(g,x,y,r,n){
 const {c,dot,oval,txt}=g;
 let fill=c.createRadialGradient(x-r*.36,y-r*.45,r*.1,x,y,r);
 fill.addColorStop(0,['#96ffc9','#ffcc83','#baefff'][n]);fill.addColorStop(.5,['#26b893','#f37641','#5c9ed6'][n]);fill.addColorStop(1,['#07675c','#af392c','#354e9b'][n]);
 oval(x+3,y+r-2,r*.96,r*.31,'#3c211d63');dot(x,y,r,fill,'#623c32',1.6);
 oval(x-r*.38,y-r*.58,.26*r,.13*r,'#ffffffad');txt(n,x,y+1,r*1.05,white);
}
function lantern(g,x,y){
 g.line(x,0,x,y+5,'#563437',3);g.oval(x,y,32,40,'#ba403d');g.oval(x,y,24,40,'#e36243');
 g.oval(x,y,12,38,'#ff9b5c');
 for(let m of [-1,1])g.box(x-17,y+37*m-4,34,8,'#583541',2);
 g.line(x,y+42,x,y+62,gold,5);
}
worlds.A05={
 title:t('弹珠工坊的奖励序列','Matching marbles in the workshop'),
 action:t('换掉第二步动作，观察第二颗弹珠最终落进哪条槽。','Switch the second move and follow the second marble to its tray.'),
 scope:t('弹珠颜色和数字对应奖励标签。曲柄选择动作，抽样结果与首项相同才增加折扣效用。两条槽按原顺序保留匹配与未匹配的结果。','Each marble represents a reward. The crank selects the action. A sample matching the first label adds discounted utility. Both trays retain the order of draws.'),
 caption:({e})=>e.src+' → '+e.dst+'  ·  '+t('动作 ','Action ')+e.at+'  ·  '+(e.target===e.outcome?t('匹配','Matched'):t('未匹配','Different')),
 draw(g,s){
  const {i,e,a,phase:p}=s,{poly,line,box,dot,oval,txt,path}=g,k=i+p;
  const hit=e.target===e.outcome;
  function landing(j){
   const win=a[j].target===a[j].outcome;
   const n=a.slice(0,j).filter(h=>(h.target===h.outcome)===win).length;
   return [win?474-47*n:646+47*n,450];
  }
  const slot=landing(i),angle=(e.at+.5)*2*PI/e.values.length;
  const u=tween(p,.13,.34),v=tween(p,.34,.56),w=tween(p,.56,.93);
  const x=lerp(281,560,u)+w*(slot[0]-560),y=203+73*u+70*v+104*w-12*sin(PI*w);
  g.camera(clamp(x,434,679),clamp(y,242,306),1.1);
  wash(g,0,560,'#392c47','#bd6542');
  for(let j=0;j<11;j++){
   const X=j*109-35;
   box(X,71,98,293,'#663441',4);box(X+7,83,84,261,'#e49b62',3);
   for(let h=0;h<3;h++)line(X+25+h*23,84,X+25+h*23,340,'#aa5f4b',3);
   for(let h=0;h<9;h++)line(X+5,102+h*28,X+91,102+h*28,'#ac5e48',4);
   poly([[X-6,0],[X+105,0],[X+105,36],[X+48,66],[X-6,36]],j%2?'#288680':'#236765');
   dot(X+48,36,9,'#f9c367');
  }
  for(let j of [74,952,1054])lantern(g,j,93+sin(k*2+j)*5);
  for(let j=0;j<6;j++){box(0,368+j*33,1120,33,j%2?'#9c593f':'#a76144');line(0,369+j*33,1120,369+j*33,'#d18b5d',2);}
  g.shadow(555,488,470,41);
  // Wooden sorter, riveted ramp, fixed comparator and two collecting trays.
  box(144,187,246,207,'#793c37',15,ink,3);box(156,199,222,178,'#e79f55',8);
  dot(271,150,88,'#bdedebce','#723d36',8);dot(271,150,80,'#e1f4ec77',cream,3);
  for(let n=0;n<5;n++){
   const A=n*PI*2/5+u*PI;
   marble(g,271+51*cos(A),150+48*sin(A),20,e.after[n]);
  }
  oval(230,111,12,19,'#fffff780');box(180,212,183,20,'#9f4440',6);
  dot(227,302,63,'#925445',ink,4);dot(227,302,54,'#f7c56c',cream,2);
  for(let j=0;j<e.values.length;j++){
   let A=(j+.5)*2*PI/e.values.length;
   dot(227+44*cos(A),302+44*sin(A),11,j===e.at?ink:'#df9c4c');txt(j,227+44*cos(A),302+44*sin(A),14,j===e.at?white:ink);
  }
  const theta=angle-(1-tween(p,0,.25))*2*PI;
  line(227,302,227+24*cos(theta),302+24*sin(theta),'#743d37',8);
  dot(227,302,9,cream);dot(227+24*cos(theta),302+24*sin(theta),8,coral,ink,2);
  path([[285,226],[560,300],[560,358]],'#603640',21);
  path([[285,222],[560,296],[560,358]],'#ffcc73',11);
  for(let d of [-1,1]){
   const X=d===-1?183:619;
   box(X,414,313,81,'#643648',9,ink,3);box(X+9,426,295,53,'#854739',5);
   box(X-5,466,323,25,d===-1?'#297268':'#b26143',5,cream,2);
   txt(d===-1?t('匹配','Matches'):t('未匹配','Other rewards'),X+157,478,17,white);
   line(560,374,560+75*d,453,'#efad54',12);
  }
  box(507,342,106,39,'#844837',8,ink,3);
  line(560,360,560+(hit?-39:39)*tween(p,.38,.53),398,gold,8);dot(560,360,13,ink,cream,2);
  box(445,70,230,126,'#633c3a',13,ink,3);box(453,79,214,107,'#ffe4a3',7);
  txt(t('首项','Target'),506,115,21,ink);marble(g,603,130,38,e.target);
  txt('S '+e.src,506,149,15,ink);
  for(let j=0;j<i;j++)marble(g,...landing(j),21,a[j].outcome);
  if(p>=.12)marble(g,x,y,22,e.outcome);
  if(p>.56&&hit&&p<.91)for(let j=0;j<8;j++){
   const a=j*PI/4;dot(x+37*cos(a),y+37*sin(a),2+2*sin(PI*w),gold);
  }
  const turn=tween(p,.2,.56);
  box(676,312,91,54,'#874535',6,ink,3);
  box(666,311,115,11,gold,4,ink,2);
  line(723,313,765-37*turn,294-17*turn,ink,7);
  g.person(821,356,2.72,'#2d796a',0,-1,'#9b3938');
  line(807,280,765-37*turn,294-17*turn,'#216563',16);
  dot(765-37*turn,294-17*turn,9,'#e3a873');
  plant(g,1018,454,2.1);
 }
};
}


{
// P0549–P0553. Only the track supplies actions, observations and scores.
// World positions, clocks of mechanisms and colours are visual encodings.
const sea='#185c65', coral='#c74e30', cream='#fff7df', navy='#203d52', gold='#ffd269';
const S=(x,l=0,h=1)=>smooth(clamp((x-l)/(h-l)));
const w=Math.sin, cos=Math.cos, tau=Math.PI*2, hash=x=>Math.abs(w(x*71.45)*267.8)%1;
function fade(g,top,bottom,y=0,to=560){
 const v=g.c.createLinearGradient(0,y,0,to);v.addColorStop(0,top);v.addColorStop(1,bottom);return v;
}
function local(g,x,y,scale,dir,ang,fn){
 g.c.save();g.c.translate(x,y);g.c.rotate(ang);g.c.scale(scale*dir,scale);fn();g.c.restore();
}
function light(g,x,y,r,col){
 const v=g.c.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,col);v.addColorStop(1,col.slice(0,7)+'00');g.dot(x,y,r,v);
}
function spark(g,x,y,r,col){
 g.poly([[x,y-r],[x+r*.22,y-r*.22],[x+r*.8,y],[x+r*.2,y+r*.16],[x,y+r],[x-r*.2,y+r*.16],[x-r*.8,y],[x-r*.2,y-r*.2]],col);
}
function cloud(g,x,y,z){
 g.oval(x,y,48*z,10*z,'#fffce8');g.dot(x+9*z,y-8*z,14*z,'#fffce8');g.dot(x-14*z,y-13*z,20*z,'#fffce8');
}
const flow=e=>e.dst==='J'?t('跳转','Jump'):t('前进','Advance');
const stamp=['#c66138','#147b78','#675691','#b24253','#356ba1'];
worlds.A06={
 title:t('车队调度站的十次派车','Dispatch at the fleet depot'),
 action:t('切换派车指令，观察最可能的出仓方向。','Change the dispatch order and watch the most likely exit.'),
 scope:t('用车队调度示意占用测度。十个高占用状态各自独立，车身编号表示状态，印章表示动作。只演示概率最大的流向，不串成一条随机路径。','Fleet analogy. Each truck identifies an independent high-mass state and the stamp identifies an action. Each exit shows the most likely flow, not a sampled path.'),
 choices:[t('按占用量选动作','Modal action'),t('改选另一可行动作','Other legal action')],
 caption({e}){return t('状态 ','State ')+e.src+'  ·  '+t('指令 ','Command ')+e.labels[e.at]+'  ·  '+t('最可能的流向 ','Most likely exit ')+flow(e)+' '+pct(Math.max(...e.after));},
 draw(g,s){
  const {box,dot,oval,poly,line,path,txt,tag,person,crate,camera,shadow}=g,{i,e,a,phase:p}=s;
  const time=i+p,cmd=e.labels[e.at],col=stamp[cmd],route=e.dst==='J',z=S(p,.42,.88);
  const x=lerp(505,907,z)-300*(1-S(p,0,.32)),y=lerp(333,route?420:241,z);
  camera(x,y-45,1.21);
  box(0,0,1120,560,fade(g,'#87b9c7','#fbe3b4',0,220));
  for(let j=0;j<22;j++){
   const h=100*hash(j); box(j*56,190-h,53,h+60,'#829da5');
   for(let m=0;m<3;m++)box(j*56+m*14+4,198-h,9,11,'#ffdfa2');
  }
  box(0,160,1120,85,'#7faca8');box(0,237,1120,323,fade(g,'#bdc8bb','#eadbc2',237));
  for(let j=-12;j<=12;j++)line(560+j*45,237,560+j*115,560,'#516d6d30',2);
  for(let j=0;j<6;j++)line(0,237+j*j*12,1120,237+j*j*12,'#516d6d30',2);
  for(let j=0;j<1120;j+=140){
   box(j,0,11,238,'#315868');box(j+3,0,3,238,'#507786');
   line(j+10,160,j+138,44,'#436575',6);line(j,103,j+140,103,'#738e94',4);
  }
  box(0,0,1120,28,navy);box(0,156,1120,12,'#32535e');
  for(const j of [180,520,845]){
   line(j,0,j,65,navy,4);poly([[j-23,69],[j,47],[j+23,69]],navy);oval(j,70,18,4,'#fff2c2');
   poly([[j-17,71],[j+17,71],[j+100,320],[j-94,320]],'#fff6d328');
  }
  for(const j of [0,1]){
   const yy=j?420:241,bg=j?'#255d68':'#a86837';
   box(823,yy-124,316,147,bg,9);
   box(837,yy-80,284,111,'#193544',4);
   for(let m=0;m<5;m++)box(923,yy-77+m*10,197,7,'#3e5260',2);
   box(838,yy-114,229,29,'#fbebc9',4);
   txt(j?t('J   跳转库','J   Jump bay'):t('+1   前进库','+1   Advance'),950,yy-99,18,bg);
   dot(1093,yy-100,12,'#173440');dot(1093,yy-100,8,route===!!j?'#9dff8c':'#657479');
   if(route===!!j)light(g,1093,yy-100,30,'#cdff8c88');
   const batch=a.slice(0,i).filter(row=>(row.dst==='J')===!!j);
   batch.forEach((r,k)=>crate(1101-k%4*37,yy+9-Math.floor(k/4)*30,1.08,stamp[r.labels[r.at]]));
  }
  for(let j=0;j<3;j++){
   box(0,220-j*51,150,7,'#456474');
   for(let k=0;k<3;k++)crate(18+k*43,220-j*51,1.2,['#ca8350','#eab974','#d89358'][k]);
  }
  // The two service roads follow the same fork geometry as the active truck.
  function lane(x1,y1,x2,y2){
   for(const [dy,wd,bg] of [[36,80,'#4759593b'],[19,76,'#315268'],[8,76,'#f6b944'],[0,72,'#4d6f76']])
    line(x1,y1+dy,x2,y2+dy,bg,wd);
   line(x1,y1,x2,y2,'#fff0bf',3,[24,16]);
  }
  lane(505,333,907,241);lane(505,333,907,420);lane(-8,333,505,333);
  person(260,277,1.7,'#458886',0,1,gold);
  box(259,221,34,24,navy,3);box(263,224,26,8,'#83e0cc');
  person(593,530,1.55,'#c15f42',0,-1,cream);
  box(548,468,37,26,'#6a5241',4);box(551,471,30,19,cream);
  for(let j=0;j<4;j++)line(557,474+4*j,574,474+4*j,sea,1);
  const armY=173+90*(S(p,.14,.34)-S(p,.39,.54));
  box(366,99,345,21,navy,5);box(370,103,336,5,'#678692');
  box(373,115,28,140,'#426571',5);box(371,217,32,20,gold);
  box(461,96,87,47,'#cf6939',8);box(480,106,49,26,cream,4);txt('A'+cmd,504,119,20,col);
  box(491,141,26,armY-141,'#364e5f');box(498,141,7,armY-141,'#8fb7c5');
  box(468,armY-13,73,21,col,5);box(475,armY+8,59,6,navy,2);
  if(i+1<a.length)g.truck(30+132*S(p,.5,1),333,1.2,'#518580');
  g.truck(x,y,1.36,col);box(x-54,y-53,62,25,cream,3);txt(e.src,x-23,y-40,17,navy);
  if(p>.33){dot(x-3,y-20,11,navy);txt(cmd,x-3,y-20,14,cream);}
  const tagText=p<.4?t('签发指令','Dispatch')+'  A'+cmd:flow(e)+'  '+pct(Math.max(...e.after));
  
  for(let j=0;j<6;j++)crate(16+j*48,532-j%2*20,1.55,j%2?'#c77b48':'#d09e63');
  for(let j=0;j<4;j++)line(851+j*68,536,886+j*68,509,'#fff1bf',8);
  tag(tagText,x,Math.min(478,y+56),col,cream,17);
 }
};
function fish(g,x,y,z,dir,body,phase){
 local(g,x,y,z,dir,.05*w(phase),()=>{
  g.poly([[-10,0],[-24,-10],[-20,1],[-25,9]],body);
  g.oval(0,0,16,9,body);g.poly([[-6,1],[-12,-1],[-11,8]],'#fff7dc90');
  g.dot(8,-2,3,cream);g.dot(9,-2,1.9,navy);
 });
}
worlds.A07={
 title:t('潜航器检修海底泵组','Subsea pump service'),
 action:t('改变第一次调节，比较下一次读数后的判断和成本。','Change the first adjustment and compare the next estimate and cost.'),
 scope:t('海底泵组示意同一系统连续六次控制。阀位代表控制动作。读数用于更新隐含状态的概率，编号是最可能的状态。沿上界策略取样，未计入六步后的成本。','The pump line illustrates six controls on one system. Lever positions encode actions. The state label is the most likely estimate after the reading. This sample follows the upper policy and excludes later costs.'),
 choices:[t('沿用上界策略','Upper policy'),t('换首个阀位','Change first setting')],
 caption({e}){return t('调至阀位 ','Lever ')+e.at+t('，收到读数 ',' · Reading ')+e.signal+t('，估计状态 ',' · Estimate ')+e.dst+'  '+pct(e.confidence);},
 draw(g,s){
  const {box,dot,oval,poly,line,path,txt,tag,camera}=g,{i,e,a,phase:p}=s;
  const time=i+p,move=S(p,0,.42),k=i-1+move;
  const x=206+146*k+(1-move)*(i===0?92:0),y=215+22*w(k*1.9)+4*w(time*tau);
  const hx=206+146*i,turn=S(p,.51,.75);
  camera(x,y+50,1.18);
  box(0,0,1120,560,fade(g,'#39bcbe','#06304b'));
  for(let j=0;j<8;j++){
   let b=j*166+34*w(time*.38+j);poly([[b,0],[b+72,0],[b-123,370],[b-260,510]],fade(g,'#cdfff944','#d2ffea00',0,433));
   oval(b,5,103,8,'#b6eee977');
  }
  for(let j=0;j<26;j++){
   let h=72+hash(j+4)*160;oval(j*50,462,82,h,'#17577566');
   for(let m=0;m<4;m++)dot(1120*hash(j*4+m+15),(hash(412+j*4+m)*500-9*time+500)%500,1.7,'#b8fff96e');
  }
  for(let j=0;j<9;j++)fish(g,1180-((j*145+time*40)%1310),50+80*hash(j)+12*w(time+j),.48+.28*hash(j+8),-1,'#a4efd7',time*3);
  box(0,433,1120,130,fade(g,'#5ca6a3','#13435b',432));
  for(let j=0;j<38;j++)oval(j*31,432+w(j*6)*18,39,17+hash(j)*25,'#417c84');
  for(let j=0;j<109;j++)oval(hash(j+3)*1120,465+hash(j+121)*94,2+hash(71+j)*10,2+hash(j+7)*3,'#7ba6a180');
  for(const j of [20,60,119,996,1040,1090,1118])for(let a1=0;a1<5;a1++){
   const h=84+hash(j*a1)*140;path(Array.from({length:10},(_,t)=>[j+a1*10-20+15*w(time+t*.9+a1)*t/9,478-t*h/9]),a1%2?'#217d74':'#329880',9);
  }
  line(-5,412,1120,412,'#142f4f',58);line(-5,405,1120,405,'#578ca3',46);line(-5,392,1120,392,'#8cc0c8',9);
  for(let j=0;j<a.length;j++){
   const u=206+146*j,done=j<i||j===i&&p>.76;
   const theta=j<i?(a[j].at-1)*.85:j===i?(e.at-1)*.85*turn:0;
   box(u-46,437,92,17,'#173d4d',3);box(u-31,359,62,84,'#233d55',9);
   box(u-43,348,86,47,'#718e96',7);box(u-39,350,78,9,'#aacbd0',4);
   box(u-25,314,50,55,'#2a495c',4);dot(u,348,30,'#234660','#d39855',5);
   for(let r=-1;r<2;r++)dot(u+22*w(.85*r),348-22*cos(.85*r),3.6,r===a[j].at&&done?gold:'#7296a2');
   line(u,348,u+40*w(theta),348-40*cos(theta),'#a3cacc',9);dot(u+40*w(theta),348-40*cos(theta),9,done?'#aef49f':'#f9704c',navy,2);
   dot(u,348,11,'#f9c05a');txt(j+1,u,348,14,navy);
   box(u-23,385,46,31,'#092e43',5);txt(done?'S'+a[j].dst:'–',u,400,17,done?'#94f8ca':'#839da1');
   if(done)light(g,u,400,35,'#27efa447');
  }
  // One uninterrupted service dive. Each actuator marks a control epoch.
  const theta=(e.at-1)*.85*turn,reach=S(p,.34,.53)-S(p,.76,.97);
  const tx=lerp(x+60,hx+40*w(theta),reach),ty=lerp(y+38,348-40*cos(theta),reach);
  poly([[x+26,y+17],[x+53,y+24],[x+94,370],[x-46,364]],fade(g,'#fff7bb96','#fff7bb07',y+22,370));
  path([[x,y+10],[x+68,y+50],[tx,ty-3]],navy,15);
  path([[x,y+10],[x+68,y+50],[tx,ty-3]],gold,8);dot(x+68,y+50,9,navy,gold,3);
  path([[tx-10,ty+7],[tx-10,ty-6],[tx,ty-10],[tx+10,ty-6],[tx+10,ty+7]],'#ffe6a6',5);
  for(let j=0;j<9;j++){
   const b=(j*.13+time*.86)%1;
   dot(x-70-35*b+6*w(16*b),y-167*b,1+6*b,'#d3fff022','#c1f5ff87',1.5);
  }
  local(g,x,y,1,1,0,()=>{
   box(-73,-9,44,20,navy,6);oval(-74,0,6,11+13*Math.abs(w(28*time)),'#aedbe9');
   box(-28,-51,35,22,'#143a58',6);line(-10,-48,-10,-64,navy,5);dot(-10,-65,6,'#ff9c63');
   oval(0,0,66,39,'#d4772e',navy,4);oval(0,-7,64,31,'#f6b93b');
   box(-33,33,60,8,navy,4);box(-50,-12,34,23,navy,5);txt('A'+e.at,-33,0,15,cream);
   dot(24,-4,28,'#184664',cream,4);dot(24,-4,20,'#328393');dot(24,1,14,'#f5ba8f');
   box(11,-1,28,7,'#273947',4);dot(26,2,2,cream);dot(34,2,2,cream);oval(16,-15,9,5,'#bff5ed');
   dot(49,22,7,cream);light(g,49,22,32,'#fff9c0aa');
  });
  tag(p<.71?t('估计 ','Estimate ')+'S'+e.src+'  ·  A'+e.at:t('读数 ','Reading ')+e.signal+'  ·  S'+e.dst+'  '+pct(e.confidence),x,107,'#103950',cream,17);
  for(const [u,l] of [[54,68],[145,37],[437,35],[779,44],[1032,82]])for(let j=-2;j<3;j++){
   const cy=560-l*(1-.14*Math.abs(j));
   path([[u,564],[u+7*j,cy+22],[u+15*j,cy]],'#de795f',9);
   path([[u+8*j,cy+18],[u+14*j+9,cy+6]],'#f49a78',5);
  }
 }
};
function pennant(g,x,y,dir,code,col,time){
 g.line(x,y-8,x,y+71,'#553d43',5);g.dot(x,y-9,6,gold);
 const b=x+dir*62,v=4*w(time*11);
 g.poly([[x,y],[b,y+v],[b-13*dir,y+19+v],[b,y+38+v],[x,y+38]],col,'#ffdc98',2);
 g.txt(code,x+dir*26,y+18,20,cream);
}
function letter(g,x,y,code,colour=coral){
 g.box(x-27,y-17,54,34,cream,4,'#c39665',2);g.path([[x-26,y-15],[x,y+3],[x+26,y-15]],'#c5966a',2);
 g.box(x-17,y-10,34,22,colour,7);g.txt(code,x,y,15,cream);
}
worlds.A08={
 title:t('城堡信使与知情控制者','Couriers at the castle'),
 action:t('同时举旗。改变知情方首轮动作，观察下一封信送来的信号。','Both flags rise together. Change the informed opening move and follow the next message.'),
 scope:t('用城堡传信示意重复博弈。左方掌握完整信号对，右方只收到第一项。两面旗共同决定当期收益，只有左方动作影响下一轮信号分布。展示九轮抽样。','The castle is an analogy. The left player knows the signal pair, the right player only the first entry. Both flags set the stage payoff. Only the left action affects the next signal law. Nine rounds are sampled.'),
 choices:[t('混合策略开局','Mixed opening'),t('纯策略开局','Pure opening')],
 caption({e}){return t('双旗 ','Flags ')+e.at+' / '+e.col+'  ·  '+t('信号对 ','Signal pair ')+e.src+' → '+e.dst+'  ·  '+t('本轮收益 ','Payoff ')+fmt(e.score);},
 draw(g,s){
  const {box,dot,oval,poly,line,path,txt,tag,person,tree,camera}=g,{i,e,a,phase:p}=s,time=i+p;
  const fly=S(p,.46,.96),cx=560+142*w(fly*tau),cy=244-96*w(Math.PI*fly);
  camera(lerp(560,cx,.14),cy+61,1.22);
  box(0,0,1120,560,fade(g,'#796da4','#ffc697',0,270));
  light(g,890,90,158,'#ffda9599');dot(890,90,49,'#fff2c0');
  for(let j=0;j<42;j++)spark(g,hash(j)*1120,hash(j+42)*153,1+hash(j+24)*2,cream);
  for(let j=0;j<14;j++){
   const x=j*93;poly([[x-175,267],[x,112+103*hash(j)],[x+150,267]],'#8a7791');
  }
  box(0,258,1120,302,fade(g,'#c0968b','#f8d7ae',258));
  for(let j=-8;j<9;j++)line(560+43*j,266,560+120*j,560,'#8359543a',2);
  for(let j=0;j<6;j++)line(0,283+j*j*12,1120,283+j*j*12,'#8359543a',2);
  for(const x of [0,136,282,839,982,1118]){
   const h=(x%3===0?175:127);box(x-81,282-h,162,h,'#c78c76');box(x-71,282-h,119,h,'#e7b488');
   box(x-87,282-h,174,13,'#804b57');
   poly([[x-96,282-h],[x,185-h],[x+96,282-h]],'#703f63');poly([[x-95,282-h],[x,185-h],[x+32,282-h]],'#9d586d');
   dot(x,185-h,7,gold);
   for(let k=0;k<3;k++){
    const u=x-52+45*k;box(u-9,316-h,18,46,'#613f57',8);box(u-5,320-h,9,30,'#ffca80',6);line(u,320-h,u,350-h,'#774546',2);
   }
  }
  for(const x of [22,121,230,287,824,905,1020,1098])tree(x,334,1.2+hash(x),1);
  for(let j=0;j<2;j++){
   const dx=j?1:-1;path(Array.from({length:13},(_,k)=>[560+dx*(k*38),88+60*w(k*.25)]),'#643d4a',3);
   for(let k=1;k<=11;k++){
    const x=560+dx*k*38,y=88+60*w(k*.25);poly([[x-10,y],[x+10,y],[x,y+22]],k%3===0?gold:j?'#cf5c55':'#158980');
   }
  }
  oval(560,408,340,87,'#b77a68');oval(560,397,340,87,'#f5d4a5');oval(560,397,275,66,'#ddb48f');
  // A flag code identifies the public action. Sealed letters are observer-only.
  for(const side of [0,1]){
   const dir=side?-1:1,f=560-dir*141,col=side?'#b7454d':'#176e77',move=side?e.col:e.at;
   const up=S(p,.12,.32)-S(p,.46,.62);
   box(f-54,408,108,24,'#985842',3);box(f-58,398,116,14,'#f2b873',4);
   person(f,399,2.13,col,.08*w(time*6),dir,col);
   line(f+dir*29,300-95*up,f+dir*29,358,'#553d43',5);
   line(f+dir*14,340,f+dir*29,346-23*up,'#efb37c',8);
   pennant(g,f+dir*29,292-95*up,dir,move,col,time);
   tag(side?t('对手','Opponent'):t('知情方','Informed'),f,452,col,cream,16);
   const src=p>.88?e.dst:e.src;
   if(p<.58||p>.94)letter(g,f-dir*48,270,side?src.split('·')[0]:src,col);
   const u=fly*dir*Math.PI;
   const x=lerp(560-dir*31,f-dir*48,fly),y=lerp(253,249,fly)-125*Math.abs(w(u));
   if(p>=.44&&p<=.94){
    local(g,x,y,1,-dir,-.19*cos(u),()=>{
     const wing=w(time*46)*28;poly([[-13,-2],[-40,-11],[-33,3]],'#8286aa');
     oval(0,0,23,13,cream);dot(17,-9,11,cream);dot(20,-11,2,navy);
     poly([[26,-11],[37,-6],[26,-5]],'#e6993a');poly([[7,-4],[-20,-19+wing],[-38,-13+wing],[-9,6]],'#bac4d7',cream,2);
    });
    letter(g,x,y+28,side?e.dst.split('·')[0]:e.dst,col);
   }
  }
  box(509,327,102,84,'#9e594f',4);box(500,308,120,25,'#704052',5);box(511,306,98,10,'#ffd88f',3);
  box(529,336,62,69,'#c78352',4);dot(560,370,20,gold);spark(g,560,370,15,'#ab5634');
  if(p<.44){letter(g,560,289,e.src,navy);}
  if(p>.29&&p<.91)tag('+'+e.score.toFixed(3),560,p>.44?284:241,'#59334b',cream,19);
  for(let j=0;j<i+(p>.85?1:0);j++){
   let x=272+j*72;oval(x,514,26,9,'#96554a');oval(x,509,26,9,gold);
   dot(x,500,15,stamp[a[j].at],cream,2);txt(a[j].at+'·'+a[j].col,x,500,13,cream);
  }
  for(const x of [38,124,926,1057]){tree(x,529,1.8);for(let j=0;j<16;j++)dot(x+70*hash(j)-35,475+hash(j+80)*47,4,j%2?gold:'#e98276');}
 }
};
function fern(g,x,y,z,key){
 local(g,x,y,z,1,0,()=>{
  g.shadow(3,0,28,6);
  for(let j=-2;j<3;j++){
   const h=52+23*hash(j+key)*2,x1=j*10;
   g.line(0,-21,x1,-h,'#53764b',3);
   for(let k=1;k<5;k++){
    const dx=k%2===0?1:-1;
    local(g,x1*k/5,-20-(h-20)*k/5,1,dx,-.51,()=>g.oval(8,0,15,6,j%2===0?'#559354':'#81ae57'));
   }
   g.dot(x1,-h,7,key%2?'#ff9570':'#ffc543');g.dot(x1-1,-h-1,3,cream);
  }
  g.poly([[-19,-29],[19,-29],[14,0],[-14,0]],'#be603e');g.box(-22,-32,44,10,'#ed9960',3);
 });
}
worlds.A09={
 title:t('花房灌溉机的最后八期','Eight shifts on the greenhouse line'),
 action:t('先维护还是先运行？把灌溉机送到最后的回收台，比较折扣收益。','Service first or run first? Follow the irrigator to salvage and compare returns.'),
 scope:t('移动灌溉机示意同一设备的八次决策。0、1 分别画作运行和维护。读数只更新状态判断。最后单独计入条件期望残值，单条观测路径的收益有别于归档期望。','One mobile irrigator represents the equipment. Actions 0 and 1 are depicted as operating and servicing. Readings update beliefs. Conditional expected salvage enters once at the end. A single path differs from the archived expectation.'),
 choices:[t('先维护','Service first'),t('先运行','Run first')],
 caption({e}){return e.signal==='T'?t('回收台计入折扣残值 ','Discounted salvage at intake ')+fmt(e.score):(e.at?t('维护','Service'):t('运行','Run'))+t('  ·  读数 ','  ·  Signal ')+e.signal+'  ·  '+t('估计 ','Estimate ')+'S'+e.dst+'  '+pct(e.confidence);},
 draw(g,s){
  const {box,dot,oval,poly,line,path,txt,tag,person,camera}=g,{i,e,a,phase:p}=s,time=i+p;
  const final=e.signal==='T',run=!e.at,move=S(p,.01,.47),x=183+93*i-(1-move)*(i?93:55),y=376;
  camera(x,y-48,1.24);
  box(0,0,1120,560,fade(g,'#96d7dd','#fff3c6',0,294));
  for(let j=0;j<7;j++)cloud(g,j*190-16+time*1.2,75+32*w(j),.9);
  for(let j=0;j<16;j++)g.tree(j*77,248,1.45+hash(j),1);
  for(let j=0;j<9;j++){
   const u=j*140;box(u,0,138,258,'#a6e0cb55');
   line(u,0,u,258,'#597f76',7);line(u,100,u+134,0,'#688a7a',5);
   poly([[u+8,107],[u+70,107],[u+12,242],[u+7,242]],'#fffff334');
  }
  for(const j of [103,230])line(0,j,1120,j,'#3d6d68',9);
  box(0,258,1120,302,fade(g,'#c3cab5','#eed9ad',258));
  for(let j=-12;j<=12;j++)line(560+40*j,258,560+112*j,560,'#766c5636',2);
  for(let j=0;j<16;j++)fern(g,j*74,275,.93,j);
  for(let j=0;j<7;j++){
   const q=j*182+30;line(q,-4,q,59,'#547f72',3);line(q+52,-4,q+52,59,'#547f72',3);
   box(q-13,56,85,13,'#f9b557',3);box(q,69,52,7,cream,2);
   poly([[q,76],[q+55,76],[q+103,274],[q-64,274]],'#ffeda646');
  }
  for(const y1 of [363,385]){line(0,y1,1120,y1,'#465356',11);line(0,y1-3,1120,y1-3,'#c9d8ca',3);}
  for(let j=0;j<8;j++){
   const ux=183+j*93;
   line(ux,388,ux,400,'#84704e',6);
   dot(ux,411,17,j<i||i===j&&p>.78?a[j].at?coral:sea:'#997450',cream,3);txt(j+1,ux,411,17,cream);
  }
  box(840,274,220,24,'#674b43',5);box(853,292,17,89,'#845d42');box(1032,292,17,89,'#845d42');
  box(968,174,145,40,sea,7);txt(t('设备回收','Salvage bay'),1040,194,18,cream);
  person(1024,376,1.75,sea,0,-1,gold);
  box(971,322,35,28,navy,4);box(975,326,26,17,cream,3);
  const lift=final?S(p,.47,.83)*57:0;
  const op=S(p,.4,.53)-S(p,.76,.96);
  local(g,x,y-lift,1,1,0,()=>{
   box(-60,-39,120,29,'#284452',6);
   for(const u of [-40,40]){
    dot(u,-9,15,navy);dot(u,-9,9,'#bfdcd7');line(u,-9,u+7*w(move*tau),-9+7*cos(move*tau),navy,3);
   }
   box(-58,-105,116,74,'#dc772b',15);box(-58,-109,116,60,'#ffb940',14);
   box(-47,-97,48,40,'#2c5c5d',5);txt('S'+(p>.74&&!final?e.dst:e.src),-23,-77,21,'#bbfff0');
   for(let j=0;j<5;j++)box(9+8*j,-93,4,25,'#ba642c',2);
   box(-25,-132,50,24,'#547e85',4);dot(0,-128,8,p>.72?'#a4f2bc':'#f99a5e',navy,2);
   box(-25,-44,50,23,cream,4);txt(final?'T':'A'+e.at,0,-32,16,navy);
   if(!final&&run){
    path([[44,-64],[74,-64],[74+op*36,-35]],sea,9);box(58+op*36,-38,35,11,navy,4);
    if(op>.14)for(let j=0;j<23;j++){
     const f=(time*3+hash(j))%1;
     oval(74+op*36+f*(j-11)*6,-28+f*143,2,5,'#318bb7b0');
    }
   }else if(!final){
    local(g,-32,-54,1,1,-.65+.45*w(p*21),()=>{
     line(0,0,0,-89,'#24485b',16);line(0,0,0,-89,'#b6d6d9',10);dot(0,-89,17,navy);dot(0,-89,14,'#b6d6d9');
     poly([[-7,-111],[-7,-90],[0,-85],[7,-90],[7,-111]],'#fff1bb');dot(0,0,9,'#687982');
    });
    if(op>.3)for(let j=0;j<4;j++)spark(g,-25+j*17,-120-8*w(j+time*24),7,gold);
   }
  });
  if(!final){
   const col=run?sea:coral;
   tag(p>.74?t('读数 ','Reading ')+e.signal+'  ·  '+pct(e.confidence):run?t('灌溉 · A0','Irrigate · A0'):t('检修 · A1','Service · A1'),x,157,col,cream,18);
  }else{
   line(x-43,75,x-43,268-lift,navy,4);line(x+43,75,x+43,268-lift,navy,4);
   box(x-55,64,110,18,'#405d66',3);tag(t('残值 ','Salvage ')+fmt(e.score),x,119,sea,cream,18);
  }
  for(let j=0;j<18;j++)fern(g,24+j*65,572,.98+.44*hash(j),j);
 }
};
function dory(g,x,y,dir,col,cmd,state,time,position,sign){
 const {line,box,oval,dot,poly,path,person,txt}=g;
 local(g,x,y,1,dir,.016*w(time*6),()=>{
  oval(0,1,130,17,'#204b6155');
  line(-38,-38,-38,-176,'#5e4236',6);line(-42,-140,-92,-37,'#524a48',2);dot(-38,-176,7,gold);
  poly([[-41,-171],[-98,-152],[-41,-140]],col);
  box(-104,-111,94,69,cream,6);box(-111,-118,108,14,col,4);
  for(let j=0;j<3;j++)box(j*27-96,-99,22,31,'#285569',3);
  line(-88,-93,-94,-78,'#75b1b1',3);
  person(20,-41,1.71,col,0,1,gold);
  line(34,-89,81+37*position,-181+66*position,navy,5);
  box(-103,-62,50,24,'#846047');box(-107,-67,58,9,'#cc9464');
  poly([[-119,-51],[74,-51],[132,-68],[97,-10],[74,0],[-92,0]],col,navy,3);
  poly([[-118,-46],[76,-46],[125,-61],[118,-49],[77,-35],[-111,-35]],cream);
  line(-91,-8,88,-8,navy,8);
  for(let j=0;j<3;j++)dot(-81+j*38,-31,12,navy,'#526676',3);
  for(let j=0;j<sign;j++){dot(-98+j*15,-71,7,gold,cream,1);dot(-97+j*15,-71,2,'#715039');}
 });
 g.tag(t('私有 ','Private ')+state,x-14*dir,y-143,navy,cream,16);
 g.tag((dir===1?t('行 ','Row '):t('列 ','Col '))+cmd,x+47*dir,y-26,cream,col,16);
}
worlds.A10={
 title:t('双船渔场的私有信号','Private readings on the fjord'),
 action:t('同时抛钩。换掉左船的首轮动作，观察收益归属和后续私有状态。','Cast together. Change the left opening and compare payoffs and later private readings.'),
 scope:t('两船示意双边私有信息。船舱显示各自状态，浮标代表公开动作。鱼游向本轮收益为正的一方，仅供旁观者看，双方看不到对手状态或收益。两条链独立演变，抽样九轮。','Each skipper sees only their own reading. Floats show public actions. The fish moves to the positive-payoff side for the observer only. Neither player observes payoffs. Both private chains evolve independently for nine sampled rounds.'),
 choices:[t('按混合策略抛钩','Mixed opening'),t('固定首轮左船动作','Fix first left move')],
 caption({e}){return t('公开动作 ','Public moves ')+e.at+' / '+e.col+'  ·  '+t('左船收益 ','Left payoff ')+fmt(e.score)+'  ·  '+t('下轮私有状态 ','Next states ')+e.dst;},
 draw(g,s){
  const {box,dot,oval,line,poly,path,txt,tag,camera,tree}=g,{i,e,a,phase:p}=s,time=i+p;
  const catchDir=e.score>0?-1:1,haul=S(p,.54,.88),cast=S(p,.04,.43),turn=cast-haul;
  const x=560+catchDir*106*haul,y=430-154*haul-68*w(haul*Math.PI)+9*w(time*13);
  camera(lerp(560,x,.05),312,1.13);
  box(0,0,1120,560,fade(g,'#78b6d8','#f9e3c1',0,256));
  dot(244,74,43,'#ffedb4');light(g,244,74,90,'#ffecad80');
  for(let j=0;j<7;j++)cloud(g,135*j+40+time*2,50+w(j)*29,.85);
  for(let j=0;j<7;j++){
   const u=176*j-20,h=12+hash(j+4)*125;
   poly([[u-243,251],[u,h],[u+220,251]],'#7597ac');
   poly([[u,h],[u+220,251],[u+55,251]],'#577693');
   poly([[u-74,h+(251-h)*74/243],[u,h],[u+60,h+(251-h)*60/220],[u+34,h+29],[u+29,h+49],[u,h+25],[u-42,h+65],[u-37,h+39]],'#eff4eb');
  }
  for(const u of [0,209,921,1108]){
   oval(u,245,186,56,'#346665');
   for(let j=0;j<10;j++)tree(u-97+22*j,222+18*w(j*1.3),.61+.5*hash(u+j),1);
  }
  g.building(97,250,136,90,'#e3aa74','#9b4840');
  g.building(1023,249,128,77,'#f2d5b5','#b1453c');
  box(0,249,1120,311,fade(g,'#86c8c6','#164766',249));
  for(let j=0;j<114;j++){
   const u=1120*hash(j)+7*w(time*3+j),v=250+309*hash(j+17);
   line(u,v,u+6+hash(j)*34,v,'#e1fffb55',1+hash(j)*2);
  }
  for(let j=0;j<8;j++)fish(g,1180-(j*150+27*time)%1330,490+26*w(j+time),.53,-1,'#61b6c9',time);
  const code=(p>.92?e.dst:e.src).split('·');
  for(let j=0;j<2;j++){
   const dir=j?-1:1,u=560-dir*178,v=336+4*w(j*3+time*5),col=j?'#b14131':'#145d6f',cmd=j?e.col:e.at;
   const netX=lerp(u+dir*128,560-dir*(20+cmd*9),turn),netY=lerp(v-71,389+cmd*8,turn)-70*w(turn*Math.PI);
   const wins=a.slice(0,i+(p>.89?1:0)).filter(r=>dir*r.score>0).length;
   dory(g,u,v,dir,col,cmd,code[j],time,turn,wins);
   line(u+dir*(81+turn*37),v-181+66*turn,netX,netY,'#344d61',2);
   oval(netX,netY+17,25,6,'#f6fafc45');
   if(turn>.94){
    for(let r=0;r<2;r++)oval(netX,netY+16,30+r*12+6*w(time*8),7+r*5,null,'#e6ffffbc',2);
   }
   dot(netX,netY,16,col,cream,3);txt(cmd,netX,netY,18,cream);
   if(haul>.95&&dir*e.score>0)for(let k=0;k<3;k++)spark(g,u+49+25*k,v-107+10*w(k+time*21),8,gold);
  }
  if(p<.84)fish(g,x,y,1.3,catchDir,'#ffbc4a',time);
  if(p>.46)tag(t('左船 ','Left ')+(e.score>0?'+':'')+e.score.toFixed(3),560,465,navy,cream,18);
  for(const u of [-30,66,1016,1084]){
   box(u,445,37,115,'#6d4636',4);oval(u+18,445,19,7,'#d4a26c');
   for(let j=0;j<3;j++)line(u-1,460+j*6,u+38,460+j*6,'#eac895',4);
  }
 }
};
}

{
const steel='#344d54',gold='#f0af3b',paper='#fff6dd',aqua='#217b7c',orange='#cf5d31',tau=Math.PI*2;
const at=(x,a,b)=>smooth((x-a)/(b-a));
function hall(g,blue){
 const {line,path,box,dot,poly,oval}=g;
 box(0,0,1120,560,blue?'#c5d6d6':'#e0dbc9');
 for(let x=0;x<1120;x+=112){
  box(x+4,8,104,76,'#94babd');box(x+8,12,96,67,'#d6eeed');
  poly([[x+8,68],[x+43,43],[x+74,57],[x+104,35],[x+104,79],[x+8,79]],'#a6c4b5');
  for(let i=1;i<4;i++)line(x+8+i*24,10,x+8+i*24,78,'#719590',3);
  line(x+5,43,x+106,43,'#719590',3);box(x+1,80,110,5,steel);
 }
 box(0,90,1120,27,blue?'#569c9d':'#bf7450');box(0,108,1120,9,'#173e3a4d');
 for(let x=15;x<1120;x+=220){
  box(x-6,0,15,141,steel);box(x-2,0,4,134,'#759495');
  path([[x+34,2],[x+34,28],[x+145,28],[x+145,2]],steel,2);
  box(x+25,22,130,12,'#566d70',5);box(x+29,29,122,6,'#fffcdd',3);
 }
 for(let y=122;y<560;y+=36)line(0,y,1120,y,'#31595717',1.5);
 for(let x=-120;x<1280;x+=55)line(x,120,560+(x-560)*1.4,560,'#31595717',1.5);
 line(0,131,1120,131,'#515d532e',10);
}
function belt(g,x,y,len,time){
 const {box,line,dot}=g;
 for(let j=16;j<len-8;j+=91){box(x+j,y,9,34,steel);box(x+j-4,y+33,17,4,steel)}
 box(x,y-30,len,43,steel,9);box(x+5,y-27,len-10,26,'#819b9b',5);
 for(let j=7;j<len-9;j+=13){box(x+j,y-26,9,24,'#a6bbb6',3);line(x+j+1,y-22,x+j+1,y-7,'#d1e0d9',2)}
 for(let j=12+(time*30)%36;j<len-9;j+=36)line(x+j,y+4,x+j+7,y+4,gold,3);
}
function worker(g,x,y,shirt,dir=1){
 g.person(x,y,1.15,shirt,0,dir,gold);g.box(x-8,y-31,17,3,'#f7eebb');
}
worlds.B01={
 title:t('双机车间里的九件急单','Nine jobs on two machines'),
 action:t('把 1 号工单从 2 号机调到 1 号机，看看哪台机器先空出来、哪些工单要等。','Move job 1 to machine 1. Watch the next job enter the open machine.'),
 choices:[t('先上 2 号机','Start on M2'),t('先上 1 号机','Start on M1')],
 scope:t('按实际释放时刻、完工样本与权重重放。机器布局和工件移动仅示意交接。','Release times, sampled finishes and weights come from the instance. The shop layout illustrates the handoffs.'),
 caption(s){const e=s.e;return t('时段 ','Slot ')+e.src+'   ·   '+e.active.map((j,n)=>'M'+(n+1)+'  '+(j?'J'+j+(e.end.includes(j)?t(' 完工',' finished'):t(' 加工中',' processing')):t(' 待机',' idle'))).join('   /   ')+'   ·   '+t('累计加权完工时间 ','Weighted completion ')+e.weighted},
 draw(g,s,d,choice,follow){
  const {c,tag,box,poly,txt,dot,oval,line,path,shadow}=g,{e,a,i,phase:u}=s,time=i+u;
  const prev=a[i-1],old=prev?.done||[],release=[[0,1,1,1,2,0,2,0,2],[0,3,1,2,3,2,2,0,2]];
  const slot=(id,right)=>[(right?872:66)+((id-1)%3)*66,199+Math.floor((id-1)/3)*111];
  const parts=e.active.map((id,m)=>{
   if(!id)return null;
   const [sx,sy]=slot(id,false),[tx,ty]=slot(id,true),y=234+m*207;
   const enter=prev?.active[m]===id?1:at(u,0,.33),leave=e.end.includes(id)?at(u,.67,1):0;
   const x=lerp(lerp(sx,551,enter),tx,leave),py=lerp(lerp(sy,y,enter),ty,leave);
   return {id,m,x,py,y,leave,enter};
  });
  const busy=parts.filter(Boolean),hero=busy.find(p=>p.enter<1)||busy.find(p=>p.leave>0)||busy[0];
  g.camera(hero?.x??560,hero?.py??330,1.18);hall(g);
  const item=(id,x,y,finished,locked=false)=>{
    const color=locked?'#849194':finished?aqua:['#be7349','#d5a64e','#bd6550'][id%3];
    shadow(x+3,y,28,6);box(x-26,y-9,52,9,steel,3);
    box(x-22,y-42,44,35,color,5);box(x-19,y-48,38,9,finished?'#5db3a3':'#edd299',3);
    box(x-17,y-35,34,20,'#fff6db',2);txt('J'+id,x,y-25,15,steel);
    if(finished){dot(x+18,y-41,9,'#157653');path([[x+14,y-41],[x+17,y-37],[x+23,y-45]],paper,2)}
    if(locked){box(x+9,y-46,13,12,steel,2);oval(x+15,y-48,4,5,null,steel,2)}
  };
  for(let side=0;side<2;side++){
   const x=side?829:23;
   box(x+7,110,220,363,'#233c4230',7);box(x,103,220,361,steel,7);
   box(x+6,110,208,345,'#627979',2);
   box(x+7,96,206,35,side?aqua:'#98512e',5);
   txt(side?t('完工区','Finished'):t('待加工 · 权重','Staging · weight'),x+110,114,18,paper);
   for(let id=1;id<=9;id++){
    const [px,py]=slot(id,side);
    box(px-31,py-60,62,67,'#263c42',4);box(px-32,py,64,8,'#b0c0b6');
    if((side&&old.includes(id))||(!side&&e.pending.includes(id)&&!e.active.includes(id)))item(id,px,py,side,i<Math.min(release[0][id-1],release[1][id-1]));
    txt(side?(old.includes(id)?'✓':'·'):'w '+e.values[id-1],px,py+18,14,paper);
   }
  }
  for(let m=0;m<2;m++){
   const p=parts[m],y=234+m*207,ink=m?'#307884':'#99603f';
   belt(g,259,y+6,548,p?time:0);box(431,y-129,236,144,steel,10);
   box(443,y-110,212,114,'#1b333b',4);
   for(let n=0;n<4;n++)line(454,y-94+21*n,646,y-94+21*n,'#486362',3);
   box(420,y-145,260,42,ink,6);
   box(421,y-147,258,7,'#fffbde60',3);
   txt('M'+(m+1),437,y-124,21,paper,'left');
   txt(p?'J'+p.id+'  ·  '+(p.leave>0?t('完成','Done'):p.enter===1?t('加工','Working'):t('装载','Loading')):t('待机','Idle'),555,y-124,16,paper);
   dot(657,y-124,7,p?'#a3f1ad':'#b0bab3',steel,2);
   for(let x of [445,653]){box(x-8,y-104,16,117,'#9cadaa');box(x-3,y-104,4,111,'#e6e8d7')}
   const press=p?at(u,.31,.48)*(1-at(u,.55,.66)):0;
   for(let x of [515,587])box(x-8,y-103,16,18+press*26,'#c3d7d0');
   box(485,y-89+press*26,133,15,gold,2);
   for(let x=492;x<610;x+=16)line(x,y-77+press*26,x+6,y-86+press*26,steel,5);
   box(420,y+5,260,27,ink,4);box(512,y+10,78,14,'#243e43',3);
   for(let k=0;k<6;k++)dot(522+12*k,y+17,3,p?'#8ae2c0':'#657777');
   worker(g,m?748:356,y+43,m?aqua:orange,m?-1:1);
   if(p){
    item(p.id,p.x,p.py,p.leave>0);
    if(press>.82)for(let n=0;n<12;n++){const q=(n*.27+time*9)%1;line(551+(n%2?1:-1)*(28+27*q),y-45+20*q*Math.sin(n),551+(n%2?1:-1)*(33+27*q),y-44+20*q*Math.sin(n),'#ffe395',2)}
   }
  }
  tag(t('时段 ','Slot ')+i+'   ·   '+t('已入库 ','Stored ')+(old.length+(u>.96?e.end.length:0))+'/9',560,521,steel,paper,18);
 }
};
function landscape(g,time){
 const {box,poly,dot,oval,path,line,c}=g;
 const sky=c.createLinearGradient(0,0,0,320);sky.addColorStop(0,'#8acbdc');sky.addColorStop(1,'#fff4cc');box(0,0,1120,560,sky);
 dot(886,80,45,'#ffe598');dot(886,80,60,'#fffbe133');
 for(let j of [0,1,2,3]){const x=j*287+40+time*2,y=(j%2)*37+48;for(let n=0;n<4;n++)oval(x+20*n,y-[0,12,8,0][n],30,13,'#fff8e9')}
 for(let k=0;k<3;k++){
  const pts=Array.from({length:28},(_,j)=>[j*44,138+k*38+Math.sin(j*.78+k)*39+Math.cos(j*1.29+k)*15]);
  poly([[0,360],...pts,[1120,360]],['#85aaa1','#629c86','#56876e'][k]);
  if(!k)for(let j=1;j<26;j++)if(pts[j][1]<pts[j-1][1]&&pts[j][1]<pts[j+1][1])poly([pts[j],[pts[j][0]+36,lerp(pts[j][1],pts[j+1][1],.82)],[pts[j][0]+10,pts[j][1]+9],[pts[j][0],pts[j][1]+13],[pts[j][0]-27,lerp(pts[j][1],pts[j-1][1],.62)]],'#edf1df');
 }
 for(let j=0;j<7;j++){
  const x=(610+time*9+j*47)%1160-12,y=60+Math.sin(j)*17+x*.04;
  path([[x-6,y-2],[x,y+2],[x+5,y-3]],'#396674',1.8);
 }
}
worlds.B02={
 title:t('山谷水库的闸门调度','Reservoir gates in the valley'),
 action:t('试着把第一次操作换一档，跟踪后续的状态和折扣成本。','Change the opening gate setting and track the resulting states and costs.'),
 choices:[t('原调度','Planned setting'),t('首期换档','Change first setting')],
 scope:t('题面用水库解释运营决策。水面高度仅按状态编号在 10277 个状态中的位置绘制，档位对应动作编号，不表示实测水位或流量。','The reservoir illustrates operations. Heights encode indices among 10,277 states and settings encode action indices. They are schematic, not physical levels or flows.'),
 caption(s){return t('示意水库　状态 ','Reservoir illustration · state ')+s.e.src+' → '+s.e.dst+'  ·  '+t('操作档位 ','Setting ')+s.e.at+'  ·  '+t('即时成本 ','Current cost ')+fmt(s.e.values[s.e.at])},
 draw(g,s,d,choice,follow){
  const {e,i,phase:u}=s,{box,dot,oval,line,path,poly,person,tag,txt,c,building,tree}=g;
  const time=i+u,Y=j=>340-Number(j)/10276*132,water=lerp(Y(e.src),Y(e.dst),at(u,.34,.93)),before=i?s.a[i-1].at:0,act=lerp(before,e.at,at(u,0,.35));
  const gate=8+act*11,level=water+Math.sin(time*6)*1.2,mid=Math.sin(u*Math.PI)**2;
  g.camera(465+155*mid,293+65*mid,1.28);
  landscape(g,time);box(0,247,1120,313,'#83ac72');
  for(let n=0;n<35;n++)tree((n*73)%1130,252+16*Math.sin(n),.48+(n%3)*.11,1);
  poly([[0,181],[169,195],[379,319],[570,355],[800,304],[1120,291],[1120,560],[0,560]],'#aec785');
  path([[450,482],[675,451],[832,463],[920,501],[1130,523]],'#f2ddae',137);
  path([[450,482],[675,451],[832,463],[920,501],[1130,523]],'#438e9c',121);
  for(let k=0;k<50;k++){
    const x=625+(k*49+time*111)%520,y=449+clamp((x-828)/146)*56+Math.sin(k*32)*41;
    line(x,y,x+k%13+6,y+1,'#96d6cf',2);
  }
  for(let n=0;n<3;n++)building(818+104*n,329+15*Math.sin(n),90,81,'#f1ddad',n%2?'#985442':'#447578');
  for(let n=0;n<10;n++)tree(730+n*42,375+27*Math.sin(n),.74,n%2);
  box(0,194,486,348,'#a79e78');
  for(let j=0;j<32;j++){const x=9+j*15;tree(x,229+Math.sin(j)*12,.53+(j%4)*.09,1)}
  for(let j=0;j<78;j++)oval(19*j%435,236+(37*j)%96,8+j%7,2,'#8d826449');box(0,level,500,531-level,'#2c8396');
  for(let j=0;j<6;j++)box(0,level+(528-level)*j/6,498,(528-level)/6+1,'rgba(12,69,95,'+(.06*j)+')');
  box(0,level,498,15,'#5dc2bf');line(0,level,497,level,'#d6ffef',3);
  for(let j=0;j<52;j++){
   const x=(j*83+22*time)%475,y=level+7+(j*23%165)/165*(499-level);
   path([[x,y],[x+7,y+1],[x+17,y-1],[x+22,y]],'#b2e0d775',2);
  }
  const xboat=118+26*Math.sin(time*.8);
  poly([[xboat-37,level-9],[xboat+36,level-9],[xboat+21,level+4],[xboat-25,level+4]],'#b15335');
  box(xboat-20,level-27,27,18,paper,4);box(xboat-15,level-23,19,9,steel,1);line(xboat,level-27,xboat,level-46,steel,2);
  for(let x of [362,408]){
   box(x,180,9,230,'#dbc9a1');
   for(let j=0;j<18;j++)line(x,186+j*11,x+(j%3?6:11),186+j*11,steel,2);
  }
  path([[350,level],[386,level]],gold,6);
  poly([[460,181],[571,181],[622,402],[708,485],[714,527],[441,527]],'#708280');
  poly([[466,184],[549,184],[588,415],[671,499],[469,514]],'#cecbbc');
  for(let j=0;j<9;j++)line(470,211+j*31,550+j*6,211+j*31,'#9eaa9f',1.6);
  box(437,166,152,25,steel,3);box(479,99,69,79,'#f1d6a0');box(474,94,81,10,'#ae5b37',2);box(488,114,52,25,steel);
  for(let j=0;j<3;j++)box(491+j*16,117,13,17,'#8fc1bf');
  box(433,157,153,8,gold);for(let n=0;n<10;n++)line(438+n*16,157,438+n*16,178,steel,2);
  box(434,315,154,94,steel,6);box(434,391-gate,166,25,gold,3);
  const stream=[[459,407],[574,407],[638,426],[710,466],[797,458]];
  path(stream,'#328a9c',gate+11);path(stream,'#72d2d4',gate*.71+5);
  for(let n=0;n<34;n++){
   const z=(n*.73+time*2)%1,xx=475+z*285,yy=405+51*smooth((xx-548)/172)+Math.cos(n*18)*gate*.38;
   line(xx,yy,xx+9,yy+1,paper,2);
  }
  for(let n=0;n<26;n++){const z=(n*.476+time*1.6)%1;dot(664+(n%8)*10+z*24,457+Math.sin(n)*18-20*Math.sin(Math.PI*z),3+z*3,'#e7f9debb')}
  worker(g,573,166,aqua);tag(t('档位 ','Gate ')+e.at,511,71,steel,paper,18);
  tag(t('状态 ','State ')+e.src+' → '+e.dst,270,level-41,steel,paper,17);
  for(let n=0;n<18;n++)tree(n*58,578+Math.cos(n)*13,.66+(n%5)/12,1);
 }
};

worlds.B03={
 title:t('沿河配送，何时回仓补货','Restocking on the riverside route'),
 action:t('送完 70 号店，车上已经没货。现在回仓，还是先去下一家？留意 69 号店是否要等第二趟。','The truck leaves shop 70 empty. Should it restock first or visit shop 69 and make a second trip?'),
 choices:[t('先回仓再配送','Restock first'),t('缺货才回仓','Wait for shortage')],
 scope:t('商店编号、需求、顺序、余货与里程按实例。为看清相邻站点，画面放大客户区，以示意街道连接；距离仍按原坐标核算。','The customer district is enlarged and roads are schematic. IDs, order, requests, stock and distances follow the original route and coordinates.'),
 views:[t('跟车','Follow truck'),t('全镇','Whole town')],
 chapter(e){return e.src+' → '+e.dst+' · '+kinds[e.kind]},
 caption({e}){
   const head=e.src+' → '+e.dst+'   ·   ';
   const action=e.kind==='return'?t('全部送达，收车回仓','All orders delivered. Return to depot.'):e.kind==='short'?t('回仓取货，还欠 ','Return to restock. Still due ')+e.need:e.kind==='restock'?t('送完后先回仓补满 18 箱','Refill to 18 before the next stop'):t('交付 ','Deliver ')+(e.old-e.load)+(e.need>e.old?t(' 箱，还缺 ',' · shortage ')+(e.need-e.old):t(' 箱',' units'));
   return head+action+'   ·   '+t('车载 ','Truck load ')+e.old+' → '+e.load;
 },
 duration:44,
 draw(g,s,d,choice,follow){
  const {i,e,a,phase:u}=s,{c,box,dot,oval,line,path,road,poly,txt,tag,tree,building,person,truck,crate}=g;
  const stops=[[965,238],[282,244],[104,355],[427,370],[578,220],[675,376]];
  const [sx,sy]=stops[e.i],[dx,dy]=stops[e.j],time=i+u;
  const X=lerp(sx,dx,at(u,.02,.635));
  function street(x){
   for(const [j,k] of [[2,1],[1,3],[3,4],[4,5],[5,0]]){
    const [l,y]=stops[j],[r,Y]=stops[k];if(x<=r)return lerp(y,Y,(x-l)/(r-l));
   }return 238;
  }
  const Y=street(X),dir=dx>sx?1:-1,side=dx>sx?1:-1;
  const hand=clamp((u-.625)/.355),stride=Math.sin(Math.PI*hand),py=Y-52*stride;
  const served=[0,0,0,0,0,0],seen=new Set();
  a.forEach((l,j)=>{if((j<i||j===i&&hand>=.5)&&l.j){served[l.j]+=l.old-l.load;seen.add(l.j)}});
  g.camera(X,lerp(Y-66,py-48,.45),1.43);
  box(0,0,1120,560,'#bbcf91');
  for(let j=0;j<128;j++){const x=j*165.83%1120,y=j*117.6%562;oval(x,y,5+j%19,3+j%6,j%2?'#abc17e':'#c9d8a0')}
  const river=[[773,-36],[726,71],[744,182],[789,255],[821,344],[828,449],[777,590]];
  path(river,'#eeddb3',103);path(river,'#65b8bc',87);
  for(let n=0;n<53;n++){
   const y=(n*37+time*14)%562,x=777-48*Math.sin(y*.011)+Math.cos(n*92)*25;
   line(x,y,x+3,y+8,'#c9ede0',2);
  }
  for(let k=0;k<11;k++){
   const x=38+64*k;building(x,64+k%2*16,57,45+(k%3)*11,'#f1d8ab',k%2?'#c46b49':'#5e8781');
  }
  for(let j=0;j<10;j++){const x=58+j*70;tree(x,87+8*Math.sin(j),.55,j%2)}
  for(let j=0;j<5;j++)for(let k=0;k<3;k++){
   const x=884+j*50,y=409+k*47;box(x,y,44,42,'#9fb771',5);
   for(let l=0;l<5;l++)line(x+6,y+5+l*7,x+38,y+5+l*7,l%2?'#daae5e':'#80994d',4)
  }
  for(let k=0;k<5;k++)building(185+k*110,537,84,60+(k%2)*12,'#f5e4bc',k%2?'#54787d':'#bb7751');
  for(let j=0;j<23;j++){const x=24+j*32;tree(x,469+60*Math.sin(j*.7),.57+(j%3)*.11,j%2)}
  for(let x of [47,182,468,836,1086])tree(x,169,.94);
  road([[0,407],stops[2],stops[1],stops[3],stops[4],stops[5],stops[0],[1120,234]],63);
  for(let n=-1;n<=1;n+=2){const l=746,r=844;line(l,street(l)+35*n,r,street(r)+35*n,'#eee4cd',8);line(l,street(l)+35*n,r,street(r)+35*n,'#7c6453',3)}
  for(let j=0;j<6;j++){
   const [x,y]=stops[j],id=j?e.route[j-1]:'D',demand=e.values[j-1],active=j===e.j;
   box(x-(j?66:120),y-97,j?132:240,65,'#ded7be',7);
   if(j){
    building(x,y-63,110,85,'#fff2d4',['',aqua,'#a04b3c','#cc8b44','#326f84','#8b5b68'][j],t('商店 ','Shop ')+id);
    for(let n=0;n<9;n++)box(x-48+n*10,y-101,10,9,n%2?paper:'#df7845',2);
    person(x+33,y-41,.74,aqua,0,-1);
    const waiting=demand-served[j];
    if(seen.has(j)||active&&u>.6)tag(waiting?t('待送 ','Due ')+waiting:t('已收 ','Received ')+demand,x,y-166,waiting?'#b54628':'#166a58',paper,15);
    if(served[j])for(let n=0;n<Math.min(4,served[j]);n++)crate(x-49+n%2*16,y-43-Math.floor(n/2)*14,.53);
   }else{
     building(x,y-65,196,133,'#f5dcb4',aqua,t('配送仓库','DEPOT'));
     for(let k=0;k<6;k++)crate(x-77+k%3*22,y-44-20*Math.floor(k/3),.71);
     truck(1034,311,.78,'#879a97',-1);worker(g,x+45,y-45,aqua,-1);
   }
  }
  const route=[];for(let m=0;m<=48;m++){const x=lerp(sx,dx,m/48);route.push([x,street(x)+13])}
  path(route,'#fff1bf',6);path(route,orange,3,[9,10]);
  truck(X,Y+6,.98,orange,dir);
  const load=hand<.5?e.old:e.load;
  txt(load,X-15*dir,Y-27,18,steel);
  if(hand>.025&&hand<.975&&e.kind!=='return'){
   const hx=X-side*16+stride*13;
   person(hx,py,.82,orange,hand*3,1,gold);
   if((e.j&&hand<.5&&e.old)||(!e.j&&hand>=.5))crate(hx+12,py-10,.55);
  }
  const dest=e.j?t('商店 ','Shop ')+e.dst:t('配送仓库','Depot');
  tag(kinds[e.kind]+'  ·  '+dest,clamp(X,110,1010),Y+48,steel,paper,16);
 }
};
worlds.B04={
 title:t('装配线的十二个联动工位','Twelve stations on the assembly line'),
 action:t('切换整套设备配置，观察启用的夹具和每个情景的成本。灰色工位保持旁路。','Switch the design to see the active tool heads and the scenario cost. Idle stations are bypassed.'),
 choices:[t('归档配置','Archived design'),t('给定可行配置','Feasible reference')],
 scope:t('十二台机械臂示意配置向量的前十二项，亮灯数量对应整数档位。每个情景检验同一套配置。加工时长与零件移动仅作说明。','Each arm shows one of the first twelve settings. Illuminated sockets count the selected units. Timing and board motion are illustrative.'),
 chapter(e){return t('情景 ','Scenario ')+e.src+' · '+fmt(e.values[e.at])},
 caption({e}){return e.src+'   ·   '+t('前 12 个工位启用 ','First 12 stations active ')+e.design.filter(v=>v>0).length+'/12   ·   '+t('情景权重 ','Scenario weight ')+pct(e.share)+'   ·   '+t('成本计入 ','Cost charged ')+fmt(e.score)},
 duration:29,
 draw(g,s,d,choice,follow){
  const {i,e,phase:u}=s,{c,box,poly,dot,line,path,oval,tag,txt,person,crate,shadow}=g;
  const time=i+u,returning=i%2===1;
  const laneY=[254,459],dist=clamp(u*13,0,13),p=returning?13-dist:dist;
  const X=55+Math.min(6,p,13-p)*155,Y=lerp(laneY[0],laneY[1],smooth(p-6));
  g.camera(X,Y-48,1.42);hall(g,true);
  const stations=Array.from({length:12},(_,j)=>({x:210+Math.min(j,11-j)*155,y:laneY[+(j>=6)],v:e.design[j],j}));
  box(945,221,60,242,steel,8);for(let n=0;n<14;n++)box(949,232+n*16,52,10,'#a2b7b7',3);
  for(let y of laneY)belt(g,31,y,1047,time);
  for(let {x,y,j,v} of stations){
    const col=v?['', '#347778','#2e717a','#b56536','#ae563a'][v]||orange:'#939f9d';
    shadow(x,y-52,58,9);
    box(x-55,y-120,111,72,'#32535b',6);box(x-51,y-114,103,63,'#e9ebd9',4);
    box(x-52,y-115,105,23,col,4);
    txt('X'+j+'   ·   '+v,x,y-104,15,paper);
    for(let m=0;m<4;m++)dot(x+3+m*13,y-81,5,m<v?gold:'#bfc6bd','#657974',1.2);
    box(x-33,y-68,67,15,col,3);
  }
  const board=(x,y,r)=>{
    shadow(x,y,46,7);box(x-44,y-34,88,38,'#1c4846',4);box(x-42,y-33,84,33,'#29836c',3);
    for(let k=0;k<4;k++){line(x-37,y-27+k*6,x+35,y-27+k*6,'#c6cc88',1);dot(x-37,y-27+k*6,2,'#e4b969')}
    box(x-20,y-29,40,25,steel,2,'#aac9b1',1.5);txt('S'+(r+1),x,y-16,15,paper);
  };
  for(let n=0;n<i;n++)board(155+115*n,548,n);
  board(X,Y,i);
  for(const {x,y,j,v} of stations){
    const dist=Math.abs(X-x)+Math.abs(Y-y),active=v>0&&dist<79,work=active?smooth(1-dist/79):0;
    const upperX=x-37+10*work,upperY=y-85+23*work,tipX=x-11+11*work,tipY=y-62+31*work;
    const col=v?active?'#ed783b':'#edb344':'#94a4a9';
    path([[x-52,y-52],[upperX,upperY],[tipX,tipY-14]],steel,13);
    path([[x-52,y-52],[upperX,upperY],[tipX,tipY-14]],col,9);
    for(const [a,b] of [[x-52,y-52],[upperX,upperY],[tipX,tipY-14]]){dot(a,b,7,steel);dot(a,b,3,'#d6e0d4')}
    box(tipX-7,tipY-14,14,11,steel,2);line(tipX,tipY-2,tipX,tipY+4,gold,3);
    if(active)dot(tipX,tipY+4,3+work*5,'#ffe88ab0');
  }
  worker(g,1044,363,orange,-1);worker(g,79,180,aqua);crate(1058,516,1.1);crate(1018,517,.96);
  tag(t('情景 ','Scenario ')+e.src+'   '+t('成本 ','Cost ')+fmt(e.values[i]),clamp(X,142,972),Y+48,steel,paper,16);
 }
};

// Actual modular displacements from the archived I004 input.
const shifts=[[[3,4,3],[1,0,1],[9,8,5],[4,8,7],[5,1,6],[7,1,2],[6,1,4]],[[5,3,5],[2,5,4],[7,4,5],[6,9,1],[6,10,1],[9,3,3],[7,9,4]],[[5,6,5],[8,3,6],[8,8,5],[7,8,5],[5,9,6],[6,1,7],[0,7,3]],[[8,8,7],[9,6,3],[9,10,7],[5,2,7],[5,1,3],[6,10,4],[3,3,2]],[[6,6,5],[3,0,0],[8,8,3],[7,1,6],[3,10,1],[4,4,0],[0,4,6]],[[4,9,3],[5,3,0],[6,0,5],[0,0,0],[4,5,2],[6,3,3],[3,3,0]],[[1,2,0],[5,4,0],[8,3,5],[6,0,0],[4,8,1],[9,5,0],[2,10,5]]];
worlds.B10={
 title:t('双人机械锁与三组联动齿轮','Two players at a three-wheel lock'),
 action:t('两人同时扳下手柄。试着改变蓝方第一轮的选择，观察齿轮停在哪一格，以及每轮支付如何改变。','Both players pull a lever. Change Blue’s first move and follow the wheels and payoffs.'),
 choices:[t('归档开局','Archived opening'),t('蓝方改招','Change Blue’s move')],
 scope:t('机械锁演示原实例的三坐标模加，齿轮分别有 10、11、8 格。固定两轮的联合动作时，调换次序不改变最终位置，沿途支付可以不同。','The lock visualizes the actual shifts modulo 10, 11 and 8. Exchanging two fixed joint moves leaves the final state unchanged but may change the payoffs.'),
 caption({e}){return t('蓝方 ','Blue ')+e.at+'  ×  '+t('橙方 ','Orange ')+e.col+'    ·    '+t('位置 ','State ')+e.src+' → '+e.dst+'    ·    '+t('本轮支付 ','Payoff ')+fmt(e.score)},
 draw(g,s,d,choice,follow){
  const {i,e,phase:u}=s,{box,dot,oval,line,poly,path,txt,tag,person,c}=g;
  const from=Number(e.src),old=[Math.floor(from/88),Math.floor(from/8)%11,from%8],delta=shifts[e.at][e.col];
  const w=at(u,.2,.77),time=i+u,raise=at(u,0,.21)-at(u,.78,1);
  g.camera(560,273,1.22);
  const glow=c.createRadialGradient(555,245,0,550,242,600);glow.addColorStop(0,'#4f6973');glow.addColorStop(1,'#172d43');box(0,0,1120,560,glow);
  for(let j=0;j<9;j++)for(let n=0;n<13;n++)box(n*104-j%2*54,10+j*50,99,45,'#cb9c5922',4);
  for(let y of [74,113,374,399]){
   line(0,y,1120,y,'#1d303d',20);line(0,y,1120,y,'#a06340',12);line(0,y-4,1120,y-4,'#dda85c',3);
   for(let x=80;x<1120;x+=160)box(x,y-11,18,22,'#d8a055',3,'#633d35',2);
  }
  function gear(x,y,r,n,a,fill){
   c.save();c.translate(x,y);c.rotate(a);
   for(let j=0;j<n;j++){c.rotate(tau/n);box(-r*.072,-r*1.08,r*.144,r*.19,fill,2)}
   dot(0,0,r,fill,'#352e31',3);dot(0,0,r*.78,'#203946','#ffe2a2',2);
   for(let j=0;j<6;j++){c.rotate(tau/6);line(0,0,0,-r*.79,fill,Math.max(4,r*.12))}
   dot(0,0,r*.25,fill);dot(0,0,r*.12,'#503e37');c.restore();
  }
  for(let x of [101,1019]){gear(x,174,91,24,time*.7,'#956343');gear(x+(x<400?70:-70),276,40,13,-time*1.4,'#c68a42')}
  box(210,75,700,347,'#142838',46,'#aa774c',9);box(220,85,680,325,'#2b4950',42,'#e0b571',3);
  const final=[];
  for(let n=0;n<3;n++){
    const x=343+217*n,y=234,m=[10,11,8][n],z=old[n]+w*delta[n],v=Math.round(z)%m;
    final.push(v);gear(x,y,92,m*2,-z*tau/m,'#c79150');
    dot(x,y,81,'#193948','#ffe3a2',3);
    for(let k=0;k<m;k++){
      const ang=(k-z)*tau/m,px=x+Math.sin(ang)*64,py=y-Math.cos(ang)*64;
      if(v===k)dot(px,py,14,gold);txt(k,px,py,16,v===k?'#443421':paper);
    }
    dot(x,y,38,'#356061','#cf9951',4);txt(v,x,y,37,paper);
    poly([[x-10,y-108],[x+10,y-108],[x,y-85]],'#ff8b49',paper,1.7);
    tag(t('转动 ','Shift ')+delta[n]+' / '+m,x,371,'#193542',paper,16);
  }
  box(0,439,1120,121,'#946142');
  for(let y=445;y<560;y+=22)line(0,y,1120,y,'#654833',3);
  for(let n=0;n<2;n++){
    const dir=n?-1:1,x=n?947:173,col=n?'#e98142':'#338cd4';
    box(x-43,386,86,81,'#172c3c',6,'#d2a35f',4);dot(x,422,24,'#657d79','#e4c178',3);txt(n?e.col:e.at,x,422,22,paper);
    const kx=x-dir*38+dir*42*raise,ky=328+35*raise;
    line(x,390,kx,ky,'#162732',11);line(x,390,kx,ky,'#cb9959',5);dot(kx,ky,14,col,paper,2);
    person(x-dir*78,458,2.35,col,0,dir,col);
    path([[x-dir*69,389],[x-dir*43,403],[kx,ky]],'#df9c6b',10);
  }
  tag(t('齿轮室  ·  当前锁位 ','Clockwork hall   ·   State ')+(u<.77?e.src:e.dst),560,45,'#192e3f','#ffe4a6',21);
  tag(t('联合动作 ','Joint move ')+e.at+' × '+e.col+'   ·   '+t('支付 ','Payoff ')+fmt(e.score),560,489,'#293e47',paper,20);
 }
};
}

{
  // All locations and motion between observations are illustrations. Decisions,
  // scores and ownership are taken directly from the fixed medium/I004 traces.
  const {sin,cos,PI}=Math, S=x=>smooth(clamp(x)), R=(v,l,r)=>S((v-l)/(r-l));
  const rand=k=>{const u=sin(k*72.31+731.44)*12649.21;return u-Math.floor(u)};
  const ink='#233647', milk='#fff5dd', colors=['#de634a','#209984','#526dc8','#9355a0'];
  const xy=(p,q,u)=>[lerp(p[0],q[0],u),lerp(p[1],q[1],u)];
  function grad(g,y,h,...colors){
    const a=g.c.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));
    return a;
  }
  function aura(g,x,y,r,c){
    const l=g.c.createRadialGradient(x,y,1,x,y,r);
    l.addColorStop(0,c);l.addColorStop(1,c.slice(0,7)+'00');g.dot(x,y,r,l);
  }
  function place(g,x,y,r,s,fn){
    const c=g.c;c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore();
  }
  function hill(g,base,amp,seed,col){
    const p=[[-25,570]];
    for(let x=-25;x<=1150;x+=25)p.push([x,base+amp*(sin(x/83+seed)*.59+cos(x/162-seed)*.46+.21*rand(x+seed))]);
    g.poly([...p,[1150,570]],col);
  }
  function cloud(g,x,y,k,col='#ffffffb5'){
    const c=g.c;c.beginPath();
    for(const [u,v,r] of [[0,0,47],[-28,-9,15],[-7,-14,20],[17,-8,17],[32,-4,9]]){
      c.moveTo(x+(u+r)*k,y+v*k);c.ellipse(x+u*k,y+v*k,r*k,(u?r:7)*k,0,0,2*PI);
    }
    c.fillStyle=col;c.fill();
  }
  function sparkle(g,x,y,k,c){
    g.poly([[x,y-k],[x+k*.23,y-k*.22],[x+k*.78,y],[x+k*.23,y+k*.2],[x,y+k],[x-k*.23,y+k*.2],[x-k*.78,y],[x-k*.23,y-k*.22]],c);
  }
  function board(g,x,y,w,str){
    g.box(x-4,y-1,8,38,'#704941',2);g.box(x-2,y,2,37,'#ae734e');
    g.box(x-w/2,y-14,w,31,'#563936',5);g.box(x-w/2,y-16,w,29,'#a25e42',4,'#f3c17d',2);
    g.line(x-w/2+6,y-10,x-w*.21,y-10,'#c27a50',1.5);
    g.txt(str,x,y-1,17,milk,'center',w-8);
  }
  function sprig(g,x,y,s,col,col2){
    for(let k=-1;k<=1;k++)
      place(g,x,y,k*.78,s,()=>g.oval(0,-11,5,k===0?18:13,k===0?col2:col));
  }
  function fox(g,x,y,p,walk,scale=1,flip=1){
    const {c,dot,oval,line,poly,box,txt,path,shadow}=g;
    const fur=['#e88d49','#bec4d4','#cf8368','#e8ba6a'][p-1],coat=colors[p-1];
    place(g,x,y,0,scale,()=>{
      c.scale(flip,1);shadow(0,1,30,6);
      const dy=-Math.abs(sin(walk))*3;
      for(let k of [-1,1]){
        const step=k*sin(walk)*10;
        line(k*7,-19,k*7+step,-5,ink,10);oval(k*7+step+2,-4,7,4,ink);
      }
      c.translate(0,dy);
      const tail=-26+5*sin(walk*.5);
      path([[-8,-19],[-27,-20],[-41,tail],[-45,tail-7]],fur,17);
      line(-44,tail-6,-47,tail-12,milk,15);
      poly([[-18,-14],[-13,-43],[13,-43],[19,-14]],coat,ink,1.5);
      line(-10,-34,-22,-21,coat,10);dot(-22,-20,5,fur);
      box(-16,-43,34,9,'#ffcd6a',4);
      path([[-15,-40],[-29,-43],[-40,-39+sin(walk)*3]],'#ffcd6a',6);
      line(12,-31,23,-25,coat,11);dot(24,-25,5,fur);
      for(const k of [-1,1]){
        poly([[k*24,-57],[k*23,-89],[k*4,-72]],fur,ink,1.5);
        poly([[k*19,-63],[k*20,-81],[k*9,-69]],'#824845');
      }
      oval(1,-59,27,21,fur,ink,1.5);
      oval(-6,-51,15,10,milk);oval(13,-52,13,10,milk);
      for(const k of [-1,1]){dot(6+k*11,-61,3.5,ink);dot(5+k*11,-62,1,'white');}
      oval(8,-54,3.6,2.5,ink);
      if(flip<0)c.scale(-1,1);
      txt('P'+p,0,-25,13,milk);
    });
  }
  function lamp(g,x,y,label,r=1){
    place(g,x,y,0,r,()=>{
      aura(g,0,0,65,'#ffad3fba');
      g.path([[-9,-14],[0,-26],[9,-14]],'#70402c',2);
      g.oval(0,0,17,20,grad(g,-20,40,'#f69136','#fff8b2','#ffbd4c'),'#ffe894',2);
      for(const k of [-1,1])g.box(-10,k*19-2,20,4,'#854832',1);
      g.line(0,21,0,27,'#ffc353',2);g.box(-3,26,6,8,'#ee6244',2);
      if(label!==null)g.txt(label,0,0,17,'#73382d');
    });
  }
  worlds.B05={
    title:t('月下提灯接力','Lantern relay in the moonlight'),
    action:t('把开局从动作 2 换成 3，看灯交到谁手中。','Change move 2 to 3 and follow the next lantern bearer.'),
    scope:t('山道示意策略路径。狐狸代表行动者，灯号是动作，路牌是后继历史。保持后续策略不变，收益下界取自所到叶。','The trail illustrates histories. Foxes are players and lanterns show moves. Later strategies stay fixed. The leaf gives payoff floors.'),
    caption:({e},d)=>'P'+e.owner+t(' 提灯 ',' carries lantern ')+e.labels[e.at]+'   ·   '+e.src+' → '+e.dst+'   ·   '+t('P1 叶收益下界 ','P1 leaf floor ')+fmt(e.pay[0])+t('（归档 ',' (archive ')+fmt(d.tracks[0][0].pay[0])+t('）',')'),
    draw(g,{i,e,a,phase:p},d,choice,follow){
      const {box,oval,line,dot,path,poly,txt}=g,T=i+p,n=a.length;
      const loc=j=>[119+884*j/n,344+38*sin(j*1.21)+(j?20*(a[j-1].at-1.5):0)];
      const A=loc(i),B=loc(i+1),u=R(p,.055,.77),v=R(p,.76,1);
      const [x,y]=xy(A,B,u),next=a[i+1]?.owner,pass=next&&next!==e.owner;
      const carrierX=x-(pass?64*v:0);
      g.camera(x+8,y-65,1.45);
      box(0,0,1120,560,grad(g,0,330,'#182850','#514a85','#eb9b86'));
      for(let j=0;j<83;j++)dot(rand(j)*1120,rand(j+50)*160,1+sin(j+T)*.45,'#ffeace');
      aura(g,778,98,132,'#ffce9cbc');dot(778,98,52,'#ffe8b6');
      for(let j=0;j<6;j++)cloud(g,35+j*194+4*T,93+26*sin(j*4),.9+rand(j),'#b5a6ce42');
      hill(g,171,54,2,'#66618a');hill(g,201,49,1,'#404578');
      for(const [cx,cy,h] of [[171,230,105],[582,237,72],[968,233,131]]){
        for(let j=0;j<3;j++){
          const b=cy-29*j,w=(h-j*17)*.43;
          box(cx-w*.51,b-34,w*1.02,38,'#493755');
          for(let k=-1;k<2;k++)box(cx+k*11-3,b-19,6,10,'#f3b676');
          poly([[cx-w-6,b-36],[cx-w*.54,b-37],[cx,b-56],[cx+w*.6,b-36],[cx+w+6,b-36],[cx+w-4,b-26],[cx-w+5,b-26]],'#282b4b');
          line(cx-w+4,b-27,cx+w-4,b-27,'#ad6075',2);
        }
        line(cx,cy-110,cx,cy-127,'#302942',4);
      }
      hill(g,247,22,4,'#223852');
      box(0,248,1120,312,grad(g,248,312,'#556884','#2e586e','#172e48'));
      for(let j=0;j<148;j++){
        const py=251+rand(j+28)*271,px=rand(j)*1110;
        line(px,py,px+14+sin(j+T)*11,py,'#9abbd138',1.8);
        if(j<46){let w=2+30*rand(j);line(778-w+9*cos(T+j),py,778+w,py,'#ffbc7d60',2.3);}
      }
      const walk=Array.from({length:n+1},(_,j)=>loc(j));
      // The lantern crosses the same planks as its bearers.
      for(const [x0,y0] of walk){
        line(x0,y0,x0,y0+85,'#362942',18);line(x0-3,y0,x0-3,y0+85,'#865147',5);
        oval(x0,y0+87,21,3,'#7c96a46e');
      }
      path(walk.map(([x0,y0])=>[x0,y0+17]),'#30263e',57);
      path(walk,'#763f3e',63);path(walk,'#c58c66',56);
      for(let j=0;j<n;j++){
        const [sx,sy]=loc(j),[tx,ty]=loc(j+1);
        for(let h=0;h<6;h++){
          const [cx,cy]=xy([sx,sy],[tx,ty],h/6);
          line(cx,cy-24,cx,cy+24,'#986049',1.6);
          line(cx+3,cy-21,cx+3,cy+16,'#e8aa79',1.6);
        }
        line(sx,sy-24,tx,ty-24,'#f5b274',3);
      }
      for(let j=0;j<=n;j++){
        const [sx,sy]=loc(j);
        box(sx-6,sy-63,12,39,'#a0413c',3);
        if(j<=i||j===n&&p>.73)lamp(g,sx,sy-70,null,.5);
        else box(sx-9,sy-65,18,6,'#482c39',2);
      }
      const [ex,ey]=loc(n);
      for(let k of [-1,1])box(ex+k*56-6,ey-164,13,158,'#b93d36',2);
      box(ex-82,ey-163,164,19,'#c04e42',4);
      poly([[ex-95,ey-186],[ex,ey-176],[ex+95,ey-186],[ex+78,ey-162],[ex-78,ey-162]],'#241c37');
      line(ex-85,ey-143,ex+85,ey-143,'#f1a65c',3);
      txt(a[n-1].dst,ex,ey-154,16,milk);
      if(!e.terminal) line(B[0],B[1]-95,B[0],B[1]-54,'#704941',7);
      if(!e.terminal) board(g,B[0],B[1]-119,70,e.dst);
      if(pass){
        const nx=B[0]+54*(1-v),ny=lerp(B[1],loc(Math.min(i+2,n))[1],54*(1-v)/(884/n));
        fox(g,nx,ny,next,-v*PI*3,1);
      }
      const carrierY=lerp(y,A[1],pass?64*v/(884/n):0);
      fox(g,carrierX,carrierY,e.owner,(u*5+v*2)*PI,1);
      const hand=pass?v:0;
      lamp(g,carrierX+35+64*hand,y-29-56*sin(PI*hand)-4*sin(PI*u*4),e.labels[e.at]);
      for(let j=0;j<38;j++){
        const sx=rand(j)*1120,sy=500+rand(j+20)*89;
        sprig(g,sx,sy,1.5+rand(j+7),'#112d38','#27504f');
        if(j%3===0)sparkle(g,sx+9*sin(j+T),sy-36-29*rand(j),3+1.5*sin(j+T*3),'#fcdd78');
      }
      for(let k of [0,1])for(let j=0;j<4;j++){
        const bx=k?1123-j*19:j*19-4;
        line(bx,540,bx+12*sin(j),0,'#163947',14);
        for(let f=1;f<7;f++)line(bx-6+10*sin(j),f*77,bx+6+10*sin(j),f*77,'#2c5559',4);
        sprig(g,bx,90+rand(j)*90,2.1,'#224052','#245055');
      }
    }
  };

  function peak(g,x,y,w,h,base,shade,snow){
    const pt=(dx,dy)=>[x+dx*w,y+dy*h];
    g.poly([pt(-1,1),pt(-.44,.43),pt(-.36,.46),pt(0,0),pt(.27,.33),pt(.37,.29),pt(1,1)],base);
    g.poly([pt(0,0),pt(.27,.33),pt(.37,.29),pt(1,1),pt(.21,.83),pt(.28,.69),pt(.12,.62)],shade);
    g.poly([pt(-.52,.52),pt(-.44,.43),pt(-.36,.46),pt(0,0),pt(.27,.33),pt(.37,.29),pt(.61,.56),pt(.38,.44),pt(.31,.52),pt(.04,.28),pt(.06,.44),pt(-.11,.36),pt(-.28,.58),pt(-.3,.53)],snow);
    g.poly([pt(-.05,.5),pt(-.32,.93),pt(-.08,.7)],snow);
  }
  function lodge(g,x,y,q){
    place(g,x,y,0,q,()=>{
      g.shadow(2,3,60,9);g.box(-43,-46,85,47,'#995441',4);
      for(let j=1;j<7;j++)g.line(-43,-j*6,42,-j*6,'#794338',1);
      g.box(-10,-29,20,29,'#493738');
      g.box(24,-78,11,33,'#b47759');
      g.poly([[-53,-44],[-7,-80],[24,-80],[55,-44]],'#5a4850');
      g.poly([[-56,-49],[-8,-84],[27,-84],[56,-49],[40,-51],[23,-48],[0,-52],[-30,-47]],'#faffff');
      for(let k of [-1,1]){
        g.box(k*27-8,-34,16,19,'#ffd283',2,'#552f32',3);
        g.line(k*27,-33,k*27,-15,'#94553f',2);
      }
    });
  }
  worlds.B06={
    title:t('雪岭缆车换乘','The alpine cableway'),
    action:t('把首张票从 1 换为 4，比较二号玩家到站后的收益。','Swap ticket 1 for 4 and compare player 2’s final payoff.'),
    scope:t('缆车站示意博弈历史，车票代表合法动作。首步改选后沿既定策略前进。459 是均衡支持的根路径总数。','Stations stand for histories and tickets for legal moves. Later strategies stay fixed. The archive supports 459 root plays.'),
    caption:({e})=>'P'+e.owner+'   ·   '+t('可选票号 ','Available tickets ')+e.labels.join(' / ')+'   ·   '+e.src+' → '+e.dst+'   ·   '+t('叶收益 ','Leaf payoff ')+e.pay.join(' / '),
    draw(g,{e,i,a,phase:p},d,choice){
      const {box,poly,path,oval,line,dot,txt,person,tree}=g,T=i+p,n=a.length;
      const stop=j=>[128+j*864/n,j===0?237:Math.max(93,185+74*sin(j*.97)+(choice?28:-28)+(a[j-1].labels[a[j-1].at]-2)*18)];
      const u=R(p,.13,.88),[x,y0]=xy(stop(i),stop(i+1),u),y=y0+15*sin(u*PI);
      const arrival=R(p,.86,1),depart=1-R(p,0,.18);
      g.camera(x,y+56,1.34);
      box(0,0,1120,560,grad(g,0,415,'#61add2','#ffe4ce','#fffbed'));
      aura(g,263,93,127,'#fff7ddcd');dot(263,93,42,'#fffbdc');
      for(let j=0;j<6;j++)cloud(g,172*j+T*9,85+48*cos(4*j),1.3,'#fffaf2c7');
      for(let j=0;j<5;j++)peak(g,25+j*260,63+52*cos(j*2),320,355,'#a7bfd2','#7098b8','#edf5ff');
      peak(g,360,130,350,350,'#749ba9','#547b91','#f8eff2');
      peak(g,980,69,310,360,'#739ca7','#4e788c','#fcf5f2');
      hill(g,348,50,5,'#49778a');hill(g,391,48,2,'#82a7ad');
      for(let j=0;j<42;j++){
        const X=j*28,Y=412+32*sin(X/130);
        tree(X,Y,.5+.56*rand(j),1);
      }
      hill(g,415,43,3,'#d6ebee');
      const tops=Array.from({length:n+1},(_,j)=>stop(j));
      for(let j=0;j<=n;j++){
        const [X,Y]=tops[j],used=j<=i,active=j===i||j===i+1;
        poly([[X-8,Y+13],[X+8,Y+13],[X+26,518],[X-26,518]],'#6c878e');
        poly([[X+4,Y+13],[X+8,Y+13],[X+26,518],[X+6,518]],'#476277');
        for(let z=Y+139;z<447;z+=17)line(X-5,z,X+6,z,'#9ab0b5',3);
        if(j===0||j===n)lodge(g,X+5,Y+122,1.36);
        box(X-56,Y+120,112,12,'#406476',4);
        box(X-55,Y+115,110,6,'#f7ffff',4);
        line(X-32,Y-13,X+32,Y-13,'#406476',9);
        line(X,Y-13,X,Y+115,'#49697a',8);
        box(X-39,Y-24,78,8,'#f9fcfc',4);
        for(let k of [-1,1])dot(X+22*k,Y-6,8,'#e2eff5','#3a4e60',4);
        const id=j===0?a[0].src:a[j-1].dst;
        box(X-36,Y-56,72,32,active?'#a53c31':used?'#297667':'#537280',5,'#fff',2.2);
        txt(id,X,Y-40,18,milk);
        if(j>0&&j<n)person(X+38,Y+115,.84,colors[a[j].owner-1],0,-1,'#f8cc52');
        if(j===n)person(X+38,Y+115,.95,'#356378',0,-1,'#c14f4b');
        if(j===n)break;
        const cable=Array.from({length:21},(_,l)=>{let [u1,v1]=xy(tops[j],tops[j+1],l/20);return [u1,v1+15*sin(PI*l/20)];});
        path(cable,'#294c61',4);path(cable.map(([a,b])=>[a,b-2]),'#738894',1.3);
      }
      // The cabin keeps its occupants and picks up the move ticket at each stop.
      const sway=sin(u*PI*2)*.068;
      place(g,x,y,sway,1,()=>{
        box(-22,-6,44,13,ink,5);dot(-13,0,4,'#96a3ab');dot(13,0,4,'#96a3ab');
        path([[0,3],[0,21],[-30,31],[30,31],[0,21]],'#354557',5);
        box(-53,29,106,82,'#a43631',21,'#69313a',2);
        box(-54,27,108,74,'#e7503f',17);
        box(-50,37,100,48,'#a0dbe4',10,'#733832',3);
        poly([[-47,44],[-20,38],[1,38],[-37,83],[-48,81]],'#e1f6f582');
        for(let j=0;j<3;j++)person(-30+j*30,93,.9,colors[j],0,1,j+1===e.owner?'#ffca46':'#37526b');
        box(-52,81,104,19,'#e9523c',6);
        line(-16,38,-16,81,'#922f33',4);line(16,38,16,81,'#922f33',4);
        const open=(depart+arrival)*13;
        for(const side of [-1,1])line(side*open,40,side*open,98,'#e97448',2.5);
        box(-47,89,94,8,milk,3);
        const key=e.labels[e.at];
        place(g,-31+30*(e.owner-1)+40*depart,77-13*Math.sin(PI*depart),.15*(depart-arrival),1,()=>{
          box(-24,-12,48,24,'#ffe7a0',4,'#6c4234',1.6);
          txt('P'+e.owner+' · '+key,0,0,14,'#683c33');
        });
      });
      hill(g,480,32,2,'#f0f8fe');
      for(let j=0;j<8;j++)lodge(g,j*162-12,514+22*sin(j),.63+.35*rand(j));
      for(let j=0;j<20;j++){
        const X=rand(14+j)*1120,Y=535+rand(j)*42;
        tree(X,Y,.66+rand(j)*.64,1);oval(X,Y,16,4,'#e0eefb');
      }
      for(let j=0;j<106;j++)dot((rand(j)*1120+26*T)%1120,(rand(j+124)*560+61*T)%560,1+rand(j)*1.5,'#ffffffa6');
    }
  };

  function kite(g,x,y,k,u,id,winning){
    const cloth=k===1?'#ce4133':'#17768c',shade=k===1?'#ff9046':'#31b7b1',pale='#fff2bb';
    place(g,x,y,k*.14+.12*cos(u*4+k),1,()=>{
      let a=0,b=47;
      for(let h=1;h<7;h++){
        const q=sin(h*.7+u*5)*12-k*14,l=47+h*11;
        g.line(a,b,q,l,cloth,2.4);
        if(h%2===0)g.poly([[q-9,l-6],[q+9,l+7],[q+9,l-6],[q-9,l+7]],shade);
        a=q;b=l;
      }
      g.poly([[0,-59],[-48,-8],[0,53],[48,-8]],cloth,pale,3);
      g.poly([[0,-57],[0,51],[46,-8]],shade);
      g.poly([[-46,-8],[0,-52],[46,-8],[0,-30]],pale);
      g.poly([[-37,4],[0,41],[37,4],[0,25]],pale);
      g.dot(0,-3,18,milk);
      g.txt(id,0,-3,21,ink);
      if(winning){
        for(let j=0;j<5;j++)sparkle(g,56*cos(j*1.23),59*sin(j*1.23),6+2*sin(j+u*9),'#ffef6d');
      }
    });
  }
  function palm(g,x,y,q,u){
    place(g,x,y,0,q,()=>{
      g.path([[0,0],[11,-70],[2,-137],[-18,-178]],'#824e39',17);
      g.path([[5,-2],[15,-70],[6,-137],[-14,-178]],'#b37848',7);
      for(let j=0;j<9;j++){
        const θ=j*PI*2/9+sin(u+j)*.04,bx=cos(θ),by=sin(θ)*.55;
        g.poly([[-18,-176],[-18+bx*51-16*by,-213+by*50],[-18+bx*114,-163+by*116],[-18+bx*66,-186+by*60],[-2+bx*48,-182+by*52]],j%3===0?'#195b5c':j%2===0?'#25796c':'#388775');
      }
      for(let h=0;h<3;h++)g.dot(-29+12*h,-173-9*(h%2),10,'#b67b42');
    });
  }
  worlds.B07={
    title:t('海风中的双人风筝赛','Two kites in the sea breeze'),
    action:t('把红方首轮从第 2 行改为第 0 行，观察两只风筝的胜负和下一个风向标。','Switch red from row 2 to row 0. Follow the pennant and the next wind marker.'),
    scope:t('风筝示意双方同时行动，红方得正分时夺旗，负分时蓝方夺旗。风向标编号表示共同可见的随机状态，样本均值只计这段对局。','Kites represent simultaneous moves. Red wins the pennant on positive scores and blue on negative ones. Windsocks mark shared states. The mean covers this sample only.'),
    caption:({e})=>t('公共状态 ','Public state ')+e.src+' → '+e.dst+'   ·   '+t('红方收益 ','Red payoff ')+fmt(e.score)+'   ·   '+t('蓝方收益 ','Blue payoff ')+fmt(-e.score),
    draw(g,{i,e,a,phase:p},d,choice,follow){
      const {box,poly,line,path,dot,oval,txt}=g,T=i+p,u=R(p,.04,.48),v=R(p,.5,.89);
      const pos=(j,k)=>{
        if(j<0)return [560-k*123,180];
        const z=a[j],action=k>0?z.at:z.col;
        return [560-k*(85+Math.abs(sin(+z.src+action))*58),k>0?233-action*30:246-action*23];
      };
      const fly=k=>{const [x,y]=xy(pos(i-1,k),pos(i,k),u);return [x+9*sin(T*6+k),y+6*cos(T*6+k)-sin(u*PI)*23]};
      const red=fly(1),blue=fly(-1),winner=e.score>0?red:e.score<0?blue:[560,164];
      const fx=lerp(560,winner[0],v),fy=lerp(201,winner[1],v)-56*sin(PI*v)+24*v;
      g.camera(560+(fx-560)*.13,270,1.08);
      box(0,0,1120,560,grad(g,0,338,'#4faecf','#a0dfea','#ffe7c8'));
      dot(829,121,51,'#fff0b5');aura(g,829,121,139,'#fff2af9a');
      for(let j=0;j<7;j++)cloud(g,(j*193+T*21)%1370-125,76+45*sin(j*4),1.45,'#fffdf3b0');
      for(let j=0;j<7;j++){
        const X=(T*23+41*j)%1120,Y=80+27*sin(T+3*j);
        path([[X-10,Y-5],[X,Y],[X+10,Y-6]],'#427487',2);
      }
      hill(g,323,35,7,'#73afb0');hill(g,334,29,2,'#4e8885');
      box(0,323,1120,202,grad(g,323,199,'#258699','#61cfc8','#e0f9eb'));
      for(let j=0;j<90;j++){
        const X=rand(j+31)*1120,Y=324+rand(j)*87;
        line(X,Y,X+14+11*cos(j*32+T*5),Y,'#d1fff791',2);
      }
      for(let j=0;j<5;j++){
        const X=(135+j*199-T*13+1120)%1120,Y=355+9*sin(j+T*3);
        poly([[X-18,Y],[X+23,Y],[X+14,Y+9],[X-11,Y+9]],'#643e40');
        poly([[X-2,Y-43],[X-2,Y-3],[X-18,Y-3]],milk);
        poly([[X+2,Y-37],[X+2,Y-3],[X+23,Y-3]],j%2?'#ff8e5b':'#edf3e4');
      }
      const surf=Array.from({length:60},(_,j)=>[j*19,416+13*sin(j*.24)+5*sin(j*.89-T*4)]);
      path(surf,'#f8ffffb0',18);poly([...surf,[1130,560],[0,560]],'#ffdd9e');
      hill(g,492,21,2,'#f2be7f');
      for(let j=0;j<55;j++)oval(rand(j)*1120,445+rand(j+35)*115,3+2*rand(j+15),1.3,'#cb875d99');
      palm(g,99,492,1.57,T);palm(g,1084,476,1.8,T);palm(g,1011,468,.97,T);
      const wind=lerp(sin(+e.src),sin(+e.dst),R(p,.66,.85));
      line(562,451,562,292,'#7d6753',6);dot(562,291,6,'#fff1c2');
      place(g,563,296,.3*wind,1,()=>{
        for(let j=0;j<6;j++){
          const a=j*13,b=a+13;
          poly([[a,-14+j],[b,-13+j],[b,13-j],[a,14-j]],j%2?'#fffaf0':'#f66345');
        }
        oval(0,0,4,14,'#a1342d');
      });
      board(g,562,389,80,'S'+(p<.78?e.src:e.dst));
      for(let k of [1,-1]){
        const x=560-k*163,y=475,col=k>0?'#bf4430':'#167489',[X,Y]=k>0?red:blue;
        const handX=x+k*29,handY=y-54+sin(T*6+k)*3;
        path([[handX,handY],[(handX+X)/2+20*wind,(handY+Y)/2+22],[X,Y]],'#533e46',2);
        g.person(x,y,1.56,col,0,k,col);
        line(x,handY+4,handX,handY,col,10);dot(handX,handY,5,'#f3b077');
        kite(g,X,Y,k,T,k>0?e.at:e.col,v>.65&&e.score*k>0);
      }
      // The pennant goes to the positive-payoff side, preserving the signed score.
      if(p>.37){
        place(g,fx,fy,R(p,.42,.89)*.12,R(p,.37,.48),()=>{
          g.poly([[-27,-11],[27,-11],[19,1],[27,13],[-27,13],[-20,1]],'#fff3ba','#d6923e',2);
          g.txt((e.score>=0?'+':'')+fmt(e.score),0,1,13,'#6e402e','center',42);
        });
      }
      for(let j=0;j<12;j++)sprig(g,j<6?j*37:1120-(j-6)*39,558,1+rand(j),'#2a7567','#538b62');
    }
  };

  function blossom(g,x,y,k,col,heart,open=1){
    place(g,x,y,0,k,()=>{
      for(let j=0;j<8;j++)place(g,0,0,j*PI/4,1,()=>{
        g.oval(0,-9-open*8,7,8+open*6,col,'#6f4a411f',1);
        g.line(0,-6,0,-10-open*7,'#ffffff54',2);
      });
      g.dot(0,0,11,heart);
      for(let n=0;n<5;n++)g.dot(cos(n*2.51)*6,sin(n*2.51)*6,1.6,'#ffefaf');
    });
  }
  function bee(g,x,y,T,load){
    place(g,x,y,.17*sin(3*T),1,()=>{
      const {oval,dot,line,path,poly}=g;
      const wing=sin(T*51);
      for(const k of [-1,1])place(g,-8,-9,-.5+k*.42+.24*wing,1,()=>{
        oval(0,-19,12,23,'#f1ffffdd','#88c4cf',2);
        path([[0,-1],[-2,-21],[0,-37]],'#acd3d8',1.6);
      });
      for(let k of [-1,1])path([[k*10,11],[k*15,22],[k*12,26]],'#584031',3);
      poly([[-23,1],[-42,4],[-27,-5]],'#533936');
      oval(-5,0,29,20,'#ffbf2c','#523d2f',2.5);
      path([[-21,-15],[-18,-2],[-19,15]],'#543c2b',7);
      path([[-5,-17],[-2,-2],[-3,17]],'#543c2b',8);
      dot(19,-1,17,'#ffca45','#543c2b',2.3);
      for(let z of [14,29]){
        line(z,-16,z+4,-24,'#523b36',2.5);dot(z+4,-25,3,'#523b36');
        dot(z,-4,3,'#4b3830');dot(z-1,-5,1,'#fff');
      }
      oval(10,3,4,2,'#f99844');path([[20,3],[23,5],[26,3]],'#573a2b',2);
      if(load>0)dot(-12,18,7*load,'#f29d26','#ffff8c',2);
    });
  }
  worlds.B08={
    title:t('温室里的两种择花规则','Two rules for a greenhouse bee'),
    action:t('加大两侧斜率。沿途的选择仍相同，比较整座温室的透光变化。','Steepen both slopes. The sampled moves stay the same. Compare sunlight across the greenhouse.'),
    scope:t('花对示意上下界的选择，双色时蜜蜂悬停。屋顶遮帘开度示意全空间一致体积，不按沿途花朵计数。','The flower pair shows both rules. The bee hovers on disagreement. Roof shades open in proportion to global agreement, independently of the sampled flowers.'),
    choices:[t('归档斜率','Archived slopes'),t('加大两侧斜率','Steepen slopes')],
    caption:({e})=>t('上界 ','Upper ')+(e.values[0]<=0?0:1)+'   ·   '+t('下界 ','Lower ')+(e.values[1]<0?0:1)+'   ·   '+(e.at<0?t('未定，悬停','Unresolved, hover'):t('共同动作 ','Both choose ')+e.at)+'   ·   '+t('全空间一致体积 ','Full agreement volume ')+pct(e.score),
    draw(g,{e,a,i,phase:p},d,choice){
      const {c,box,line,poly,dot,oval,txt,path}=g,T=i+p;
      const position=j=>[126+864*a[j].mix,335+39*sin(1.62*j)+23*cos(j*3.1)];
      const target=j=>{const [x,y]=position(j);return [x-6,y-(a[j].at<0?114:53)]};
      const from=i?target(i-1):[78,218],to=target(i);
      const u=R(p,0,.69),[x,y0]=xy(from,to,u),y=y0-69*sin(PI*u)+sin(T*10)*4;
      g.camera(x,308+(y-232)*.25,1.2);
      const sun=e.score;
      box(0,0,1120,560,grad(g,0,355,'#8cced0','#d1e5c2','#fde8ba'));
      hill(g,240,70,2,'#9fc691');hill(g,320,63,6,'#528d76');
      for(let j=0;j<15;j++)g.tree(67*j+80,326+24*sin(j*2),1.28+rand(j),0);
      box(0,0,1120,370,'#d2eee158');
      // A partially unrolled woven shade on each glass pane. Its open fraction
      // comes from the integrated simplex, not the eleven inspected beliefs.
      for(let j=-1;j<9;j++){
        const l=144*j;
        const beam=144*sun;
        poly([[l,0],[l+beam,0],[l+beam-94,397],[l-94,397]],'#fff6b951');
        const end=l+144;
        poly([[l+beam,0],[end,0],[end-27,160],[l+beam-27,160]],'#4b7272');
        for(let h=0;h<14;h++){
          let y=10*h+7;
          line(l+beam-.17*y,y,end-.17*y,y,'#749590',3);
        }
        line(l,0,l-27,160,'#315951',10);line(l-1,0,l-28,160,'#8ea49a',3);
        line(l-27,160,l-27,377,'#46736a',7);
      }
      box(0,148,1120,20,'#375f53');line(0,150,1120,150,'#648979',3);
      for(let j=0;j<7;j++){
        const x=181*j+19,h=46+rand(j)*67;
        line(x,0,x,h,'#553f32',2);
        for(const q of [-1,1])line(x,h-34,x+q*27,h,'#493a2d',1.6);
        sprig(g,x,h,1.76,'#2b7558','#528f5b');
        poly([[x-26,h],[x+26,h],[x+18,h+27],[x-18,h+27]],'#b75c44');
        box(x-29,h,58,8,'#e29264',3);
        for(let k=0;k<3;k++)blossom(g,x+k*16-16,h-8-7*(k%2),.34,k%2?'#e26269':'#ffd663','#ec9731');
      }
      box(0,361,1120,199,grad(g,361,199,'#69a672','#285642'));
      for(let j=0;j<55;j++){
        const x=rand(7+j)*1120,y=377+rand(j)*68;
        sprig(g,x,y,1.6+rand(j),'#42875b','#68a158');
        blossom(g,x,y-24-rand(j+70)*65,.3+rand(j)*.22,'#e9e78c','#ca7546');
      }
      box(0,0,1120,560,'rgba(12,45,69,'+(.49*(1-sun))+')');
      box(0,457,1120,65,'#9a563b');
      for(let k=0;k<27;k++)line(k*44,463,k*44,521,'#783e30',2);
      box(0,455,1120,13,'#d08a55',2);
      for(let j=0;j<a.length;j++){
        const [mx,my]=position(j),active=j===i,r=a[j];
        const reached=j<i||active&&p>.65;
        const strength=active?1.12:.78;
        const flowers=[r.values[0]<=0?0:1,r.values[1]<0?0:1];
        sprig(g,mx,449,2.2,'#36724a','#628b36');
        for(let k=0;k<2;k++){
          const px=mx+(k?17:-17),py=my+(k?5:-10);
          path([[mx,448],[mx,410],[px,py]],'#315f3f',6);
          place(g,mx,405,k?1.09:-1.09,1,()=>oval(0,-17,9,22,'#6eaf50','#31603e',1.5));
          const tone=flowers[k]?'#ad82ef':'#ff7e6a';
          blossom(g,px,py,.79*strength,active||reached?tone:'#fce0b8',reached&&r.at>=0?'#f9c449':'#934b37',active||reached?1:.21);
          if(active||reached)txt(flowers[k],px,py,14,active&&p<.65?'#fff4be':r.at<0?milk:'#593724');
        }
        poly([[mx-29,427],[mx+29,427],[mx+21,460],[mx-21,460]],active?'#e88652':'#b76742');
        box(mx-32,421,64,11,'#e19a5e',3);
        txt(pct(r.mix),mx,444,14,milk);
        if(reached&&r.at>=0)for(let h=0;h<3;h++)sparkle(g,mx-20+h*18,my-34-7*sin(T*4+h),4.5,'#fff5a2');
      }
      for(let j=0;j<35;j++)sprig(g,j*34,561,1.1+rand(j)*1.4,'#264e3c','#448057');
      // The shelf sets global volume apart from the individual pots' weights.
      const signX=clamp(x,164,956);
      box(signX-111,476,222,36,'#244c45',6,'#f6db9f',2);
      txt(t('全空间一致 ','Global agreement ')+pct(sun),signX,494,17,milk);
      bee(g,x,y,T,e.at<0?0:R(p,.65,.94));
    }
  };

  function quartz(g,x,y,z,q,col,lit){
    place(g,x,y,q,z,()=>{
      const {poly,line}=g;
      poly([[-11,1],[-14,-40],[-3,-62],[12,-41],[11,2]],col,lit,1.8);
      poly([[-11,0],[-14,-40],[-3,-62],[-4,-37],[-5,1]],'#ffffff66');
      poly([[-3,-62],[12,-41],[8,0],[4,-36]],'#1425554a');
      line(-3,-60,-5,-16,lit,1.8);
      line(-14,-40,3,-35,lit,1.2);
    });
  }
  worlds.B09={
    title:t('晶洞里的折扣收益','Discounted rewards in the crystal mine'),
    action:t('把首步选项 7 改成 8，查看第一站的收支与矿车的去向。','Change action 7 to 8 and watch the first transfer and the cart’s destination.'),
    scope:t('矿站示意状态，车身编号是动作。晶体进出表示本步折扣收益的正负，数量不代表收益大小。','Mine stops represent states and the cart shows the move. A crystal entering or leaving shows the sign of the discounted reward, not its magnitude.'),
    caption:({e})=>e.src+' → '+e.dst+'   ·   '+t('折扣收益 ','Discounted reward ')+(e.score>0?'+':'')+fmt(e.score)+'   ·   '+t('累计 ','Running total ')+fmt(e.total),
    draw(g,{i,e,a,phase:p},d,choice){
      const {dot,oval,box,path,line,poly,txt}=g,T=i+p,n=a.length;
      const loc=j=>[119+884*j/n,351+33*sin(j*.97)+(j?(+a[j-1].dst%63-31)*.75:0)];
      const at=(i,u)=>{const [x0,y0]=loc(i),[x1,y1]=loc(i+1);return [lerp(x0,x1,u),lerp(y0,y1,S(u))]};
      const u=R(p,.39,.98),v=R(p,.03,.37),[x,y]=at(i,u);
      const tilt=Math.atan2(6*u*(1-u)*(loc(i+1)[1]-loc(i)[1]),884/n);
      g.camera(x,y-65,1.44);
      box(0,0,1120,560,grad(g,0,560,'#161528','#28345d','#416577','#131f37'));
      for(let j=0;j<13;j++){
        const px=j*105+14*rand(j),py=220+90*rand(j+5);
        aura(g,px,py,146,'#3fcee235');
        for(let h=-2;h<=2;h++)quartz(g,px+h*15,py+52,1+2.2*rand(29*h+j),h*.2,'#386690','#4784a5');
      }
      hill(g,318,32,4,'#1e3046');
      for(let j=0;j<12;j++){
        const left=93*j,offset=rand(j*4)*89;
        poly([[left-9,0],[left+103,0],[left+91,45],[left+56,48+offset*.4],[left+31,77+offset],[left+16,64]],'#17172b');
        poly([[left+31,77+offset],[left+52,45],[left+75,35],[left+56,48+offset*.4]],'#352d46');
      }
      for(let j=0;j<5;j++){
        const l=j*246+65;
        line(l,447,l-18,92,'#2b2531',38);line(l-9,447,l-26,92,'#5b4542',8);
        path([[l-9,206],[l+49,114],[l+202,128],[l+239,209]],'#583c3c',20);
        line(l-23,102,l+230,114,'#775247',21);line(l-26,101,l+231,112,'#b07d53',4);
        const ylight=156+32*rand(j);
        line(l+80,109,l+80,ylight,'#2a1828',4);
        aura(g,l+80,ylight+4,92,'#ffb45496');
        dot(l+80,ylight,10,'#fff7ba');
        poly([[l+62,ylight],[l+73,ylight-10],[l+87,ylight-10],[l+97,ylight]],'#bc743f');
      }
      for(let j=0;j<64;j++)dot(rand(j)*1120,145+rand(j+7)*291+9*sin(j+T),1.2,'#ffdd9f85');
      const rail=[[50,loc(0)[1]]];
      for(let j of [0,n]){
        const [X,Y]=loc(j),k=j===0?-1:1;
        line(X+54*k,Y+8,X+54*k,551,'#694537',19);
        line(X+54*k,Y+8,X,Y+100,'#81553c',9);
        line(X+60*k,Y,X+60*k,Y-42,'#915742',10);
        box(X+60*k-9,Y-45,18,15,'#f9ba5d',4);
      }
      for(let j=0;j<n;j++){
        const [X,Y]=loc(j),[U,V]=loc(j+1);
        line(X,Y+5,U,V+136,'#594035',12);line(X,Y+151,U,V+3,'#78523a',11);
        line(X,Y+3,X,Y+176,'#513838',20);line(X-4,Y+15,X-4,Y+174,'#ad7043',3);
        for(let q=0;q<9;q++)rail.push(at(j,q/9));
      }
      rail.push(loc(n),[1071,loc(n)[1]]);path(rail,'#211c27',24);path(rail,'#986246',17);
      path(rail.map(([x,y])=>[x,y-7]),'#b8c7cf',5);
      for(let h=0;h<rail.length;h+=3){
        const [tx,ty]=rail[h];dot(tx,ty+3,3,'#d89863');
      }
      for(let j=0;j<=n;j++){
        const [X,Y]=loc(j),active=j===i||j===i+1;
        const id=j===0?a[0].src:a[j-1].dst;
        if(active||j===0||j===n){
          const h=Y-172;
          line(X,h-35,X,h,'#6d5948',4);
          box(X-37,h-17,74,32,j<=i?'#276660':'#4b3c40',5,'#e8be7e',2);
          txt(id,X,h,17,milk);
          line(X-25,h+19,X-25,h+31,'#674c39',3);
          line(X+25,h+19,X+25,h+31,'#674c39',3);
        }
        if(j<=i||j===n&&u>.94){dot(X,Y+28,6,'#ffbe3c');aura(g,X,Y+28,18,'#ffc33e84');}
      }
      const [sx,sy]=loc(i);
      const pos=e.score>0;
      const progress=pos?v:1-v;
      const qx=lerp(sx-45,sx+20,progress),qy=sy-53-34*sin(PI*progress);
      // One signed transfer illustrates each discounted increment, never a stock count.
      poly([[sx-77,sy-3],[sx-26,sy-3],[sx-4,sy+43]],'#744837');
      box(sx-91,sy-7,70,10,'#aa704b',3);
      g.person(sx-61,sy-7,1.22,'#358682',0,1,'#fed563');
      place(g,x,y-10,tilt*.56,1,()=>{
        for(let k of [-1,1]){
          dot(24*k,-11,12,'#131d31','#9fa5ad',3);
          const θ=(i+u)*8;
          line(24*k-8*cos(θ),-11-8*sin(θ),24*k+8*cos(θ),-11+8*sin(θ),'#8c7773',3);
          dot(24*k,-11,3,'#fff2bd');
        }
        poly([[-49,-59],[48,-59],[36,-19],[-37,-19]],'#d17c3e','#4a2f2a',3);
        poly([[-37,-23],[36,-23],[41,-41],[-43,-41]],'#ac512e');
        box(-53,-61,106,9,'#e3a255',4);box(-48,-52,95,4,'#70432c');
        g.person(-17,-41,1.18,'#456e89',0,1,'#ffb835');
        dot(-9,-94,5,'#fff5b5');aura(g,-9,-94,17,'#fff8a7aa');
        box(-22,-48,44,24,'#263444',5,'#f1ba76',1.5);
        txt('A'+e.at,0,-36,16,milk);
        for(const k of [-1,1])dot(32*k,-37,3,'#eec381');
        dot(45,-39,6,'#fff4ba');aura(g,45,-39,27,'#ffe979a1');
        if(pos&&p>.37)quartz(g,20,-53,.56,.15,'#4edebe','#d6ffe2');
      });
      if((p<=.37||!pos)&&e.score!==0){
        quartz(g,qx,qy-10,.55,.2,pos?'#4edebe':'#f18c91','#fff0ce');aura(g,qx,qy-20,21,'#ffefbe73');
      }
      if(p>.13&&p<.9){
        const opacity=R(p,.13,.25)*(1-R(p,.68,.9));g.c.save();g.c.globalAlpha=opacity;
        const sx1=x+39,sy1=y-111-7*v;
        g.tag((pos?'+':'')+fmt(e.score),sx1,sy1,pos?'#123c3e':'#642e45',pos?'#8efce4':'#ffc5b4',16);g.c.restore();
      }
      hill(g,509,38,7,'#11152c');
      for(let j=0;j<23;j++){
        const x=rand(j)*1120,y=541+22*sin(j);
        for(let h=-1;h<=1;h++)quartz(g,x+h*11,y,.47+rand(h*21+j)*.88,h*.44,j%2?'#3196a1':'#8667b5',j%2?'#61e6e5':'#bd9ae3');
        oval(x,y+4,38,8,'#171929');
      }
    }
  };
}

function draw(canvas,s,d,choice,f,v){
 if(canvas.width<5||canvas.height<5)return;
 const c=canvas.getContext('2d');c.save();
 try{
   const g=brush(canvas,v===0,s.k);
   worlds[s.k].draw(g,s,d,choice,v===0);
 }finally{c.restore()}
}
specs.forEach(([cn,eng,trialZh,trialEn,scopeZh,scopeEn],j)=>{
 const id='P'+String(544+j).padStart(4,'0'),key=(j<10?'A':'B')+String(j%10+1).padStart(2,'0'),w=worlds[key];
 if(!w)return;
 window.ORTOPIA_LABS[id]={
   batch:null,title:w.title||t(cn,eng),action:w.action,world:true,branchStep:key==="B03"?6:key==="A05"?1:0,
   choices:w.choices||[t('归档方案','Archive'),t(trialZh,trialEn)],scope:w.scope+' '+(key==='A01'?'':t(scopeZh,scopeEn)),evidence,
   duration:w.duration||Math.max(18,[10,10,3,10,10,10,6,9,9,9,11,10,10,4,10,6,9,11,10,9][j]*3.8),views:w.views||[t('跟随','Follow'),t('全景','Overview')],
   chapters:(d,c)=>d.tracks[c].map((e,i)=>({label:(i+1)+' · '+(w.chapter?w.chapter(e,i,d,c):stepName(d.key,e)),at:i/length(d)})),
   frame(d,choice,f){const s=frame(d,choice,f);if(w.caption)s.caption=w.caption(s,d,choice);if(w.metrics)s.metrics=w.metrics(s,d,choice);return s},draw
 };
});
})();
