/* Medium/I004. Tracks are fixed paired experiments. Only the camera and markers interpolate. */
(() => {
'use strict';
const en=document.documentElement.lang.startsWith('en');
const t=(a,b)=>en?b:a;
const fmt=x=>!Number.isFinite(x)?String(x):x!==0&&Math.abs(x)<.0001?x.toExponential(4):
  x.toLocaleString('en-US',{maximumFractionDigits:Math.abs(x)>9999?1:5});
const pct=x=>+(x*100).toFixed(2)+'%';
const specs=[
['核心状态的逃逸与回返','Escaping the transient core','首步固定为纯策略','Fix the first row','沿前进边与捷径逐点检查下界矩阵。深色格标出众数动作，保证值取最不利列。','Probe forward and shortcut edges. The dark cell marks modal actions. The guarantee uses the least favorable column.'],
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
function draw(canvas,state,data,choice,f,view){
 const {e,a,i,k,phase}=state,ctx=canvas.getContext('2d'),W=canvas.clientWidth,H=canvas.clientHeight;
 if(W<100||H<100)return;
 const tiny=W<620,narrow=W<440,follow=view===0;
 const ink='#183e3c',teal='#12786d',light='#d3ebe3',gray='#54716d',edge='#d9e2d9',orange='#c45424',sand='#fae1c6',white='#fffef8';
 const ease=x=>x*x*(3-2*x),u=ease(Math.min(1,phase*1.23)),lerp=(x,y,p=u)=>x+(y-x)*p;
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 function box(x,y,w,h,c,r=8,stroke){
  if(!(w>0&&h>0))return;
  ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(h/2,w/2,r));ctx.fillStyle=c;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
 }
 function label(text,x,y,size=14,color=ink,align='center',max=W-18,weight=600){
  ctx.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillStyle=color;
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(text),x,y,Math.max(1,max));
 }
 function dot(x,y,r,color,stroke){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
 }
 function line(x,y,x2,y2,c,w=1,dash=[]){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.setLineDash(dash);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke();ctx.setLineDash([]);
 }
 const pad=tiny?10:20,top=52,foot=44,space=H-top-foot,ww=W-2*pad;
 const share=follow?.68:.57,vertical=follow?.62:.55;
 const L=tiny?[pad,top,ww,space*vertical-4]:[pad,top,ww*share-6,space];
 const R=tiny?[pad,top+space*vertical+4,ww,space*(1-vertical)-4]:[pad+ww*share+6,top,ww*(1-share)-6,space];
 box(0,0,W,H,'#edf1e9',0);
 box(pad,12,6,24,choice?orange:teal,3);
 label(stepName(k,e),pad+15,24,narrow?16:20,ink,'left',ww*.55);
 label(choice?t('对照试算','Trial'):t('归档方案','Archive'),W-pad,24,14,choice?orange:teal,'right',ww*.4);
 function panel(rect,title,tag=''){
   const [x,y,w,h]=rect;box(x,y,w,h,white,12,edge);
   label(title,x+13,y+19,14,ink,'left',w*(tag?.64:1)-23,700);
   label(tag,x+w-12,y+19,12,teal,'right',w*.36);
   return [x+12,y+35,w-24,h-46];
 }
 function bars(rect,title,values,focus,opts={}){
  const [x,y,w,h]=panel(rect,title,opts.tag),n=values.length;
  const lo=Math.min(0,...values),hi=Math.max(opts.max??1e-12,...values,...(opts.from||[])),range=hi-lo;
  const cell=w/n,base=y+17+(h-38)*hi/range;
  line(x,base,x+w,base,edge);
  values.forEach((v,j)=>{
   const cx=x+cell*(j+.5),bw=Math.min(48,cell*.68);
   const end=base-(h-38)*v/range,chosen=focus===j,col=chosen?orange:follow&&focus>=0?gray:teal;
   if(chosen)box(cx-cell*.46,y,cell*.92,h,sand,6);
   if(opts.from!=null){
    const y0=base-(h-38)*opts.from[j]/range;
    box(cx-bw*.48,y0,bw*.43,base-y0,'#9cbcb6',3);
    const yt=lerp(y0,end);
    box(cx+.5,yt,bw*.5,base-yt,col,3);
   }else box(cx-bw*.5,Math.min(base,end),bw,Math.max(Math.abs(base-end),2),col,4);
   if(cell>31||chosen)label(opts.percent?pct(v):fmt(v),cx,end+(v<0?9:-9),tiny?11:13,chosen?orange:ink,'center',cell-2);
   label(opts.labels?.[j]??j,cx,y+h-8,12,chosen?orange:gray,'center',cell-1);
  });
 }
 // A bead follows the selected edge. The branch fan keeps the alternatives visible.
 function branches(rect,title,values,names,dest){
   const [x,y,w,h]=panel(rect,title,t('动作 ','Action ')+idx(e,e.at));
   const n=values.length,cx=x+w*.5,lx=x+w*.1,rx=x+w*.9,cy=y+h/2;
   const hh=Math.min(h/n,48),visible=follow?Math.min(3,n):hh<17?Math.max(3,Math.floor(h/20)):n;
   const start=Math.max(0,Math.min(n-visible,e.at-Math.floor(visible/2))),dy=h/visible;
   const by=j=>y+(j-start+.5)*dy;
   for(let j=start;j<start+visible;j++){
     line(lx,cy,cx,by(j),j===e.at?teal:edge,j===e.at?3:1.5);
   }
   const ey=by(e.at);line(cx,ey,rx,cy,teal,3);
   for(let j=start;j<start+visible;j++){
     const selected=j===e.at,bw=Math.min(144,w*.47),bh=Math.min(dy-2,32);
     box(cx-bw/2,by(j)-bh/2,bw,bh,selected?teal:'#e9f2eb',6);
     label(names[j]+'   '+fmt(values[j]),cx,by(j),Math.min(14,bh*.72),selected?white:gray,'center',bw-6);
   }
   [lx,rx].forEach((px,j)=>{
     dot(px,cy,Math.min(29,w*.099),j?light:ink);
     label(j?dest:e.src,px,cy,13,j?ink:white,'center',w*.18);
   });
   dot(lerp(lx,rx),lerp(cy,ey,1-Math.abs(u*2-1)),6,orange,white);
 }
 if(game(k)){
   const [x,y,w,h]=panel(L,k==='A01'?t('下界矩阵','Lower values'):t('本轮收益矩阵','Stage payoffs'),e.p.length+' × '+e.q.length);
   const row=e.at,col=e.col??e.q.indexOf(Math.max(...e.q));
   const rows=e.p.length,cols=e.q.length,nr=follow?Math.min(3,rows):rows,nc=follow?Math.min(3,cols):cols;
   const r0=Math.min(rows-nr,Math.max(0,row-1)),c0=Math.min(cols-nc,Math.max(0,col-1));
   const dx=(w-32)/nc,dy=(h-23)/nr;
   const peak=Math.max(...e.matrix.flat().map(Math.abs),.001);
   for(let b=c0;b<c0+nc;b++){
     const tx=x+32+(b-c0+.5)*dx;
     label(b,tx,y+7,12,b===col?orange:gray);
     box(tx-dx*.4,y+15,dx*.8,4,edge);box(tx-dx*.4,y+15,dx*.8*e.q[b],4,orange);
   }
   e.matrix.forEach((rowValues,r)=>{
    if(r<r0||r>=r0+nr)return;
    const ty=y+23+(r-r0)*dy;label(r,x+6,ty+dy*.5,12,r===row?orange:gray);
    box(x+14,ty+.5*dy-3,14,6,edge);box(x+14,ty+.5*dy-3,14*e.p[r],6,teal);
    rowValues.forEach((v,b)=>{
     if(b<c0||b>=c0+nc)return;
     const tx=x+32+(b-c0)*dx,selected=b===col&&r===row;
     const bg=v<0?'rgba(208,96,47,':'rgba(33,150,133,';
     box(tx+1,ty+1,dx-2,dy-2,selected?ink:bg+(.07+.28*Math.abs(v)/peak)+')',6);
     label(v.toFixed(dx<42?1:3),tx+dx/2,ty+dy/2,Math.min(16,dy*.65),selected?white:ink,'center',dx-5);
    });
   });
   const tx=x+32+dx*(col-c0+.5),ty=y+23+dy*(row-r0+.5);
   dot(lerp(x+30,tx),ty-dy*.39,tiny?2:4,orange,white);dot(tx+dx*.40,lerp(y+22,ty),tiny?2:4,orange,white);
   bars(R,t('行策略概率','Row strategy'),e.p,row,{tag:t('对手列 ','Column ')+col,percent:true,max:1});
 }else if(belief(k)){
   const terminal=e.signal==='T';
   bars(L,t('先验与后验','Prior and posterior'),e.after,e.after.indexOf(Math.max(...e.after)),{from:e.before,percent:true,tag:terminal?t('期末','Terminal'):t('信号 ','Signal ')+e.signal});
   if(follow&&!terminal)bars(R,t('信念变动','Belief change'),e.after.map((x,b)=>x-e.before[b]),-1,{percent:true});
   else bars(R,terminal?t('各状态残值','Salvage by state'):k==='A07'?t('动作期望成本','Action costs'):t('即时收益','Immediate gains'),e.values,terminal?-1:e.at,{labels:k==='A02'?e.values.map((_,j)=>'P'+(j+1)):null});
 }else if(k==='B01'){
   const [x,y,w,h]=panel(L,t('并行机工作记录','Machine assignments'),'J1 – J9');
   const shown=follow?Math.min(5,a.length):a.length,start=Math.min(a.length-shown,Math.max(0,i-2));
   const step=(w-34)/shown,bh=Math.min(h/3,58);
   for(let j=0;j<2;j++){
    const yy=y+h*(.26+j*.46);
    label('M'+(j+1),x,yy,13,ink,'left');
    a.forEach((v,l)=>{
      if(l<start||l>=start+shown)return;const xx=x+34+step*(l-start),job=v.active[j];
      box(xx,yy-bh/2,step-2,bh,l>i||!job?'#e9eee7':l===i?orange:teal,5);
      if(l<=i&&job)label(job,xx+step/2,yy,14,white);
      if(l<=i&&v.end.includes(job))dot(xx+step*.5,yy+bh/2+5,3,ink);
    });
   }
   const now=x+34+(i-start+u)*step;line(now,y,now,y+h,orange,2);
   const [X,Y,B,D]=panel(R,t('任务权重','Job weights'),t('完工 ','Done ')+e.done.length+'/9');
   for(let j=0;j<9;j++){
    const bx=X+(j%3)*B/3,by=Y+Math.floor(j/3)*D/3;
    box(bx,by,B/3-4,D/3-4,e.done.includes(j+1)?teal:e.active.includes(j+1)?sand:'#edf2ec');
    label('J'+(j+1)+' · '+e.values[j],bx+B/6,by+D/6-2,13,e.done.includes(j+1)?white:ink,'center',B/3-9);
   }
 }else if(k==='B03'){
   const [x,y,w,h]=panel(L,t('客户分布','Customer locations'),t('仓库 D','Depot D'));
   const xs=e.xy.map(pt=>pt[0]),ys=e.xy.map(pt=>pt[1]),xmin=Math.min(...xs),ymin=Math.min(...ys);
   const scale=Math.min((w-46)/(Math.max(...xs)-xmin),(h-38)/(Math.max(...ys)-ymin));
   const coords=e.xy.map(([px,py])=>[x+22+(px-xmin)*scale,y+h-19-(py-ymin)*scale]);
   const [ax,ay]=coords[e.i],[bx,by]=coords[e.j],mx=lerp(ax,bx),my=lerp(ay,by),zoom=follow?Math.max(1,Math.min(9,scale>0?Math.min((w-35)/(Math.abs(ax-bx)+1),(h-32)/(Math.abs(ay-by)+1))*1.6:1)):1;
   const points=coords.map(([px,py])=>follow?[x+w/2+(px-mx)*zoom,y+h/2+(py-my)*zoom]:[px,py]);
   ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
   for(let tx=x;tx<x+w;tx+=24)for(let ty=y;ty<y+h;ty+=24)dot(tx,ty,1,edge);
   a.forEach((l,j)=>line(...points[l.i],...points[l.j],j<i?teal:'#b5c8bf',j<i?3:1.5,[4,5]));
   line(...points[e.i],...points[e.j],orange,3);
   points.forEach(([px,py],j)=>{
    const active=j===e.j||j===e.i;
    dot(px,py,active?7:4,active?orange:teal,white);
    if(j===e.j||(!j&&e.j))label(j?e.route[j-1]:'D',px,py+(j?-14:13),12,ink);
   });
   const [tx,ty]=follow?[x+w/2,y+h/2]:[mx,my];
   ctx.translate(tx,ty);ctx.rotate(Math.atan2(by-ay,bx-ax));
   box(-15,-8,20,16,ink,3,white);box(5,-7,10,14,orange,2,white);dot(-9,8,3,ink);dot(9,8,3,ink);ctx.restore();
   const [X,Y,B,D]=panel(R,t('各站需求与车载量','Demand and load'),e.old+' → '+e.load);
   const bw=B/(e.route.length+1),py=Y+D*.68;
   line(X+bw/2,py,X+B-bw/2,py,edge,3);
   [0,...e.route].forEach((j,l)=>{
     const px=X+(l+.5)*bw,active=e.j===l;
     if(l){const height=e.values[l-1]/Math.max(...e.values)*D*.4;
      box(px-bw*.25,py-16-height,bw*.5,height,active?orange:teal,4);
      label(e.values[l-1],px,py-26-height,12);
     }
     dot(px,py,active?9:6,active?orange:ink);label(l?j:'D',px,py+19,12);
   });
   dot(X+(lerp(e.i,e.j)+.5)*bw,py,5,orange,white);
 }else if(k==='B04'){
   if(follow)bars(L,t('全局容量利用率','Global utilization'),e.budget,-1,{max:1,percent:true});
   else bars(L,t('配置分量','Design entries'),e.design,-1,{tag:'x₀ … x₁₁'});
   bars(R,t('情景成本','Scenario costs'),e.values,e.at,{labels:e.values.map((_,j)=>'S'+(j+1))});
 }else if(tree(k)){
   branches(L,t('当前玩家的可选收益','Payoffs by move'),e.values,e.labels,e.dst);
   bars(R,k==='B05'?t('叶收益下界','Leaf payoff floors'):t('叶收益','Leaf payoffs'),e.pay,e.owner-1,{labels:e.pay.map((_,j)=>'P'+(j+1))});
 }else if(k==='B08'){
   const [x,y,w,h]=panel(L,t('界差与权重','Gaps by belief weight'),e.src+' → '+e.dst);
   const peak=Math.max(...a.flatMap(v=>v.values.map(Math.abs))),px=j=>x+20+(w-40)*j/(a.length-1),py=v=>y+(h-22)*(.5-.43*v/peak);
   line(x,py(0),x+w,py(0),gray,1,[3,4]);
   for(let j=0;j<2;j++)a.forEach((v,l)=>{
     const cx=px(l),cy=py(v.values[j]),col=j?orange:teal;
     if(l)line(px(l-1),py(a[l-1].values[j]),cx,cy,col,2);
     dot(cx,cy,l===i?6:2,col);
     if(!j&&l%5===0)label(pct(v.mix),cx,y+h-6,12);
   });
   const cur=px(Math.max(0,i-1+u));line(cur,y,cur,y+h-18,ink,1.5);
   if(follow)bars(R,t('当前两界之差','Current gaps'),e.values,e.at,{labels:[t('上界差','Upper'),t('下界差','Lower')]});
   else bars(R,t('全空间体积占比','Simplex shares'),[...e.area,1-e.score],e.at<0?2:e.at,{percent:true,labels:[t('动作 0','Move 0'),t('动作 1','Move 1'),t('未定','Open')]});
 }else if(k==='A03'){
   bars(L,t('两模型累计收益','Model totals'),e.after,e.at,{labels:['M1','M2'],from:i?a[i-1].after:[0,0]});
   if(follow)bars(R,t('本阶段收益','Stage gains'),e.values,e.at,{labels:['M1','M2']});
   else bars(R,t('人群动作占比','Treatment shares'),e.before,-1,{percent:true,max:1,from:i?a[i-1].before:[0,0]});
 }else{
   branches(L,k==='A05'?t('匹配概率','Match probabilities'):k==='B09'?t('动作期望收益','Action rewards'):t('即时成本','Immediate costs'),e.values,e.values.map((_,j)=>idx(e,j)),e.dst);
   if(k==='A05')bars(R,t('奖励的分支概率','Reward branches'),e.before,-1,{percent:true,labels:e.after});
   else if(e.after)bars(R,t('下一步的去向','Transition law'),e.after,e.after.indexOf(Math.max(...e.after)),{percent:true,labels:k==='A04'?['1','2',t('均匀','Uniform')]:['↺','+1','T','R','J']});
   else bars(R,k==='B02'?t('已发生成本','Costs to date'):t('已获收益','Gains to date'),a.map((v,j)=>j<=i?v.score:0),i,{labels:a.map((_,j)=>j+1)});
 }
 const dx=ww/a.length;
 a.forEach((row,j)=>{
   const x=pad+dx*(j+.5),y=H-29;
   box(x-dx*.45,y-2,dx*.9,4,j<i?teal:'#cbd8d0');
   if(j===i){box(x-dx*.45,y-2,dx*.9*u,4,orange);dot(x+dx*.9*(u-.5),y,5,orange);}
   label(j+1,x,y+16,11,j===i?orange:gray);
 });
}
specs.forEach(([cn,eng,trialZh,trialEn,scopeZh,scopeEn],j)=>{
 const id='P'+String(544+j).padStart(4,'0');
 window.ORTOPIA_LABS[id]={
   batch:null,title:t(cn,eng),action:t('切换方案，对比同一实例的两次试算。','Compare two runs on the same instance.'),
   choices:[t('归档方案','Archived policy'),t(trialZh,trialEn)],scope:t(scopeZh,scopeEn),evidence,
   duration:j===2?12:j===13?15:28,views:[t('跟随决策','Follow'),t('全局','Overview')],
   chapters:(d,c)=>d.tracks[c].map((e,i)=>({label:(i+1)+' · '+stepName(d.key,e),at:i/length(d)})),
   frame,draw
 };
});
})();
