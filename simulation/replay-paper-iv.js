/* Nine small, reproducible, paper-inspired operations labs. Each scene solves its own
   finite model from the numeric pack. Screen time is a presentation clock. */
(() => {
'use strict';
const en = document.documentElement.lang.toLowerCase().startsWith('en');
const t = (zh, english) => en ? english : zh;
const sum = xs => xs.reduce((a,b) => a+b, 0);
const mean = xs => sum(xs)/xs.length;
const fmt = n => Number(n.toFixed(2)).toString();
const clamp = x => Math.max(0, Math.min(1, x));
const range = n => Array.from({length:n}, (_,i)=>i);
const stages = (f,n) => ({k:Math.min(Math.floor(f*n),n-1),p:f===1?1:(f*n)%1});
const mix = (a,b,p)=>a+(b-a)*clamp(p);
const models = {};
const artwork = {};
const specs = {};
function recipe(n, title, action, choices, scope) {
 specs[n]={title,action,choices,scope};
}
recipe(1,t('面包房 · 当日订货','Bakery · the morning order'),
 t('观察开门前的订货量怎样改变货架余量、缺货与报废成本。','Choose the opening stock and watch sales, shortages and closing waste.'),
 [t('经验分位数','Sample quantile'),t('按中位数订货','Median order'),t('按历史最大订货','Maximum order')],
 t('独立教学算例。12 个历史销量等权；每缺一件损失 5，每剩一件损失 2。按 5/7 分位数优化样本平均成本。图上是独立展示的一天，只有关店后才计报废。','Illustrative dataset. Twelve equally weighted historical days, shortage cost 5 and disposal cost 2. The 5/7 quantile minimizes empirical mean cost. The replay follows a separate sales day; leftovers count as waste at close.'));
models[1] = d => {
 const hist=d.history.slice().sort((a,b)=>a-b);
 const cost=(q,x)=>d.underage*Math.max(x-q,0)+d.overage*Math.max(q-x,0);
 const choices=[hist[Math.ceil(hist.length*d.underage/(d.underage+d.overage))-1],hist[Math.ceil(hist.length/2)-1],hist.at(-1)];
 return (i,f)=>{
  const q=choices[i], {k,p}=stages(f,d.arrivals.length+2);
  const completed=Math.max(0,Math.min(d.arrivals.length,k-1+(p>.62?1:0)));
  const demand=sum(d.arrivals.slice(0,completed)), sold=Math.min(demand,q),left=q-sold,short=demand-sold;
  const cash=short*d.underage+(k===d.arrivals.length+1&&p>=.7?left*d.overage:0);
  return {k,p,q,sold,left,short,clock:k===0?t('开门前','Before opening'):k>d.arrivals.length?t('闭店盘点','Closing count'):(8+k)+':00',
   metrics:[[t('订货量','Opening order'),q],[t('已售 / 缺货','Sold / unfilled'),sold+' / '+short],[t('当日结算成本','Realized cost'),cash],[t('样本平均成本','Mean training cost'),fmt(mean(hist.map(x=>cost(q,x))))]]};
 };
};
recipe(2,t('手术中心 · 单室交接','Surgery center · single-room handoffs'),
 t('三位患者的手术顺序固定。调整预约表，看等候、手术间闲置与日终加班如何此消彼长。','Keep the operating order fixed and compare appointment spacing, patient waits and room idle time.'),
 [t('样本最小成本','Minimum sample cost'),t('紧排预约','Tight bookings'),t('预留大缓冲','Wide buffers')],
 t('教学样本有 6 组联合时长。三个手术和收台时刻按 15 分钟计，每个空闲时段成本 1，每个延迟时段成本 3。枚举从 0 至 15 格的非降预约表，展示第 3 个工作日。','Illustrative sample of six joint duration vectors. One slot is 15 minutes. Idle slots cost 1 and overruns cost 3. All nondecreasing appointment grids through slot 15 are enumerated, including the planned end. The third sample day is animated.'));
models[2] = d => {
 function run(a,dur) {
  let end=0,idle=0,late=0;
  const starts=[],ends=[];
  dur.forEach((x,j)=>{const start=Math.max(a[j],end);starts.push(start);end=start+x;ends.push(end);late+=Math.max(0,end-a[j+1]);idle+=Math.max(0,a[j+1]-end);});
  return {starts,ends,idle,late,cost:idle*d.idle+late*d.overrun};
 }
 const expected=a=>mean(d.observations.map(obs=>run(a,obs).cost));
 let best=null,lowest=Infinity;
 for(let x=0;x<=d.maxSlot;x++)for(let y=x;y<=d.maxSlot;y++)for(let z=y;z<=d.maxSlot;z++){
  const a=[0,x,y,z],v=expected(a);if(v<lowest){lowest=v;best=a;}
 }
 const alts=[best,[0,2,4,7],[0,5,10,15]];
 return (i,f)=>{
  const a=alts[i], day=run(a,d.observations[d.replaySample]),now=f*15;
  const completed=day.ends.filter(x=>x<=now).length;
  const idle=sum(day.ends.map((x,j)=>Math.max(0,Math.min(a[j+1],now)-x)));
  const over=sum(day.ends.map((x,j)=>Math.max(0,Math.min(x,now)-a[j+1])));
  const minute=Math.round(8*60+now*15);
  return {...day,a,now,k:completed,p:f,clock:Math.floor(minute/60)+':'+String(minute%60).padStart(2,'0'),
   metrics:[[t('预约间隔起点 / 收台','Booking slots / close'),a.join(' · ')],[t('已完成手术','Cases completed'),completed+'/3'],[t('空闲 / 延迟（分钟）','Idle / late minutes'),Math.round(idle*15)+' / '+Math.round(over*15)],[t('样本平均成本','Mean sample cost'),fmt(expected(a))]]};
 };
};
// Cholesky solve for a noiseless Gaussian-process posterior. The policy receives
// only previous observations; the simulator owns the scalar evaluation oracle.
const kernel=(a,b,d)=>d.priorScale**2*Math.exp(-.5*((a-b)/d.length)**2);
function posterior(points,values,d){
 const n=points.length,L=range(n).map(()=>Array(n).fill(0));
 for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
  let v=kernel(points[i],points[j],d)+(i===j?1e-10:0);
  for(let k=0;k<j;k++)v-=L[i][k]*L[j][k];
  L[i][j]=i===j?Math.sqrt(Math.max(v,1e-12)):v/L[j][j];
 }
 function forward(v){const out=[];for(let i=0;i<n;i++){let x=v[i];for(let j=0;j<i;j++)x-=L[i][j]*out[j];out.push(x/L[i][i]);}return out;}
 const y=forward(values.map(x=>x-d.priorMean));
 return x=>{const v=forward(points.map(a=>kernel(a,x,d)));return {m:d.priorMean+sum(v.map((a,i)=>a*y[i])),v,s2:Math.max(0,kernel(x,x,d)-sum(v.map(a=>a*a)))};};
}
function nextPair(known,obs,d,kind){
 const candidates=range(d.designs.length).filter(i=>!known.includes(i));
 if(kind===1)return candidates.slice(0,2);
 const post=posterior(known.map(i=>d.designs[i]),obs,d);
 const pred=new Map(candidates.map(i=>[i,post(d.designs[i])]));
 if(kind===2)return candidates.slice().sort((i,j)=>pred.get(i).m-pred.get(j).m).slice(0,2);
 // Tensor quadrature approximates the two-point expected improvement.
 const z=[-2.856970,-1.355626,0,1.355626,2.856970],w=[.01125741,.22207592,.53333333,.22207592,.01125741];
 let best=-1,pair;const incumbent=Math.min(...obs);
 for(let a=0;a<candidates.length;a++)for(let b=a+1;b<candidates.length;b++){
  const i=candidates[a],j=candidates[b],A=pred.get(i),B=pred.get(j);
  const cov=kernel(d.designs[i],d.designs[j],d)-sum(A.v.map((v,k)=>v*B.v[k]));
  const sd=Math.sqrt(A.s2),coef=cov/Math.max(sd,1e-10),indep=Math.sqrt(Math.max(0,B.s2-coef*coef));let ei=0;
  z.forEach((u,h)=>z.forEach((v,k)=>{ei+=w[h]*w[k]*Math.max(0,incumbent-Math.min(A.m+sd*u,B.m+coef*u+indep*v));}));
  if(ei>best){best=ei;pair=[i,j];}
 }
 return pair;
}
recipe(3,t('材料实验室 · 两台并行试验机','Materials lab · paired test benches'),
 t('每轮只能装入两种未测试的配比，测量完成后才能决定下一轮。目标是找到尽可能低的磨耗值。','Load two untested recipes per batch. Each wear reading becomes available only after both tests finish.'),
 [t('并行预期改进','Batch expected improvement'),t('顺序扫描','Left-to-right sweep'),t('仅看预测均值','Lowest predicted mean')],
 t('确定性教学台架。14 个配比中先给 3 个实测值，再进行 3 轮双机实验。预期改进在高斯过程后验下对候选对枚举，以 5×5 数值求积近似。显示已测最优，不声称连续全局最优。','Illustrative deterministic bench. Three seed readings on a 14-recipe grid, followed by three pairs of tests. The joint expected-improvement rule enumerates pairs and uses 5×5 quadrature under a Gaussian-process posterior. The score is the best observed reading.'));
models[3]=d=>{
 const all=range(3).map(kind=>{
  let known=d.initial.slice(),values=known.map(i=>d.measurements[i]);const stages=[];
  for(let b=0;b<d.batches;b++){const pair=nextPair(known,values,d,kind);stages.push({known:known.slice(),values:values.slice(),pair});known.push(...pair);values.push(...pair.map(i=>d.measurements[i]));}return stages;
 });
 return (i,f)=>{const {k,p}=stages(f,d.batches),{known,values,pair}=all[i][k],done=p>=.84;
  const seen=done?[...known,...pair]:known,readings=done?[...values,...pair.map(j=>d.measurements[j])]:values;
  return {k,p,seen,readings,pair,done,phase:p<.27?t('装样','Loading'):p<.84?t('测量磨耗','Testing wear'):t('读数入档','Readings logged'),
   clock:t('批次 ','Batch ')+(k+1)+' / '+d.batches,metrics:[[t('当前配比','Current blends'),pair.map(j=>Math.round(d.designs[j]*100)+'%').join(' / ')],[t('已测设计','Tested designs'),seen.length+'/'+d.designs.length],[t('已测最小磨耗','Best wear observed'),fmt(Math.min(...readings))]]};
 };
};
recipe(5,t('分拣中心 · 无反馈的双线分流','Sorting depot · dispatch without feedback'),
 t('调度员看不到料流状态。改变派往上层分拣线的概率，比较对方选择最不利进料方式时还能按时分出的比例。','The dispatcher cannot see the load state. Set the upper-line probability and compare throughput against the least favorable feed setting.'),
 [t('混合保底策略','Maximin mix'),t('全部进上层','Upper line only'),t('全部进下层','Lower line only')],
 t('教学特例。隐藏负载独立于动作，由两态马尔可夫链驱动，初始即稳态。双方看到以往的联合动作，但看不到状态或收益，示意画面为事后回放。稳态期望矩阵给出每期可担保的比例。','Illustrative blind game. A stationary two-state chain drives hidden loads independently of the actions. Past joint actions are public; neither player sees states or rewards. The floor is a retrospective view. The stationary payoff matrix determines the per-stage guarantee.'));
models[5]=d=>{
 const m=[0,1].map(i=>[0,1].map(j=>sum(d.stationary.map((w,k)=>w*d.payoff[k][i][j]))));
 const guarantees=p=>[0,1].map(j=>p*m[0][j]+(1-p)*m[1][j]);
 const cross=(m[1][1]-m[1][0])/(m[0][0]-m[1][0]-m[0][1]+m[1][1]);
 const candidates=[0,1,clamp(cross)],guarantee=p=>Math.min(...guarantees(p));
 const best=candidates.sort((a,b)=>guarantee(b)-guarantee(a))[0];
 const modes=[best,1,0].map(prob=>{
  const g=guarantees(prob),feed=g[1]<g[0]-1e-9?1:0;let state=0;const trace=[];
  for(let k=0;k<d.draws.length;k++){
   const u=d.stateDraws[k];state=k===0?(u<d.stationary[0]?0:1):(u<d.transition[state][0]?0:1);
   const line=d.draws[k]<prob?0:1;trace.push({state,line,yield:d.payoff[state][line][feed]});
  }return {g,prob,feed,trace};
 });
 return (i,f)=>{const mode=modes[i],{k,p}=stages(f,d.draws.length),box=mode.trace[k],n=k+Number(p>.84);
  return {...mode,...box,k,p,clock:t('班次 ','Lot ')+(k+1)+' / '+d.draws.length,metrics:[[t('上层分流概率','Upper-line mix'),fmt(mode.prob*100)+'%'],[t('保底期望分出率','Guaranteed yield'),fmt(Math.min(...mode.g)*100)+'%'],[t('已结批次平均分出率','Yield of completed lots'),n?fmt(mean(mode.trace.slice(0,n).map(x=>x.yield))*100)+'%':'—']]};
 };
};
recipe(6,t('港区 · 两支班组的私有调度信号','Harbor · two crews with private dispatch signals'),
 t('两辆牵引车各自收到靠泊提示，再各自选北泊位或南泊位。观察班组分离或会合时的联合卸货收益。','Each tug gets its own berth call before choosing a pier. Joint unloading depends on where the two crews actually meet the ship.'),
 [t('最优本地规则','Best local rules'),t('都去北泊位','Always go north'),t('固定分守两岸','Split the crews')],
 t('教学有限期、不折扣 DEC-POMDP，各班组只有自己的二值信号，无法相互通信。每艘船先发信号，再进行一次协同装卸；图上为六次独立靠泊示例。枚举 4×4 组本地规则，对船位和信号联合求期望。','Illustrative finite-horizon, undiscounted two-stage DEC-POMDP with private binary signals and no communication. Each call signals then unloads; six independent calls are shown. All 4×4 pairs of local rules are evaluated over the joint law of berth and signals.'));
models[6]=d=>{
 const rules=[[0,0],[0,1],[1,0],[1,1]];
 function value(pair){let score=0;for(const h of [0,1])for(const a of [0,1])for(const b of [0,1]){
  const pr=(h===0?d.priorNorth:1-d.priorNorth)*(a===h?d.accuracy[0]:1-d.accuracy[0])*(b===h?d.accuracy[1]:1-d.accuracy[1]);
  score+=pr*d.rewardByCorrect[Number(rules[pair[0]][a]===h)+Number(rules[pair[1]][b]===h)];
 }return score;}
 const policies=range(4).flatMap(a=>range(4).map(b=>[a,b])).sort((a,b)=>value(b)-value(a));
 const choices=[policies[0],[0,0],[0,3]];
 return (i,f)=>{const {k,p}=stages(f,d.episodes.length),[h,a,b]=d.episodes[k],pair=choices[i],aim=[rules[pair[0]][a],rules[pair[1]][b]];
  const reward=d.rewardByCorrect[aim.filter(x=>x===h).length],port=x=>x===0?t('北','N'):t('南','S');
  return {h,a,b,aim,k,p,clock:t('靠泊 ','Port call ')+(k+1)+' / '+d.episodes.length,metrics:[[t('各自收到的信号','Private calls A / B'),p>.18?port(a)+' / '+port(b):'—'],[t('本次卸货收益','Cargo credit this call'),p>.84?reward:'—'],[t('策略期望收益','Expected team credit'),fmt(value(pair))]]};
 };
};
recipe(7,t('输水泵站 · 隐故障检修','Pump station · finding a hidden fault'),
 t('停机时只有一台泵故障。可以先检测，再决定派人拆修哪台；误修后必须再到另一台泵。','Exactly one pump has failed. Inspect first or send a technician directly. A mistaken repair requires another trip.'),
 [t('最低期望成本策略','Minimum expected cost'),t('直接修 A','Repair A first'),t('直接修 B','Repair B first')],
 t('教学隐状态模型。故障先验 P(A)=0.4，检测准确率 90%，只允许一次检测。维修 A、B 分别花 4、5，误修中断另花 6。修复后进入零成本吸收态；枚举直接修或检测后按信号行动的六种策略。','Illustrative hidden-state model. Prior P(A)=0.4, one optional 90%-accurate inspection. Repairs cost 4 or 5, a failed attempt adds 6 in disruption. A successful repair enters a zero-cost absorbing state. Six deterministic policies are enumerated.'));
models[7]=d=>{
 const policies=[{test:false,rule:[0,0]},{test:false,rule:[1,1]},...range(4).map(k=>({test:true,rule:[k>>1,k%2]}))];
 const planned=(p,h,s)=>Number(p.test)*d.inspectionCost+d.repairCost[p.rule[s]]+(p.rule[s]===h?0:d.unsuccessfulCost+d.repairCost[h]);
 function expected(p){return sum([0,1].flatMap(h=>[0,1].map(s=>(h===0?d.priorA:1-d.priorA)*(h===s?d.accuracy:1-d.accuracy)*planned(p,h,s))));}
 const best=policies.slice().sort((x,y)=>expected(x)-expected(y))[0],alts=[best,policies[0],policies[1]];
 return (i,f)=>{const opt=alts[i],h=d.hiddenFault,s=d.reportedFault,first=opt.rule[s];
  const steps=[];if(opt.test)steps.push({part:'test',idx:null,cost:d.inspectionCost});
  steps.push({part:'repair',idx:first,cost:d.repairCost[first]+(first===h?0:d.unsuccessfulCost)});if(first!==h)steps.push({part:'repair',idx:h,cost:d.repairCost[h]});
  steps.push({part:'flow',idx:h,cost:0});const {k,p}=stages(f,steps.length),current=steps[k];
  const shown=steps.slice(0,k+(p>.78?1:0)),total=sum(shown.map(x=>x.cost));
  const posteriorA=s===0?d.priorA*d.accuracy/(d.priorA*d.accuracy+(1-d.priorA)*(1-d.accuracy)):d.priorA*(1-d.accuracy)/(d.priorA*(1-d.accuracy)+(1-d.priorA)*d.accuracy);
  const pA=shown.some(x=>x.part==='repair')?(h===0?1:0):shown.some(x=>x.part==='test')?posteriorA:d.priorA;
  return {h,k,p,current,steps,shown,clock:[t('检测','Inspect'),t('现场检修','Repair'),t('恢复供水','Flow restored')][{test:0,repair:1,flow:2}[current.part]],
   metrics:[[t('据已知信息故障在 A 的概率','Fault A probability given evidence'),fmt(pA*100)+'%'],[t('累计成本','Cost incurred'),total],[t('策略期望总成本','Expected total cost'),fmt(expected(opt))]]};
 };
};
recipe(8,t('冷链车队 · 风险敏感配送','Cold chain · risk-sensitive dispatch'),
 t('温度预警可能误报。选择干线直送或带制冷保障的中转路线，看罕见高温的损失如何改变最划算的策略。','A heat warning can be wrong. Compare direct dispatch with a refrigerated transfer and see how rare losses affect the policy.'),
 [t('最小化成本平方期望','Minimize expected squared cost'),t('最小化平均成本','Minimize mean cost'),t('全部走干线直送','Always use direct dispatch')],
 t('教学两阶段决策。高温先验 20%，预警准确率 80%。出库成本 2，隧道直送或冷链中转的到货损失随气温变化，折现率 0.9；之后各期固定花费 0.1，尾项按几何级数精确求和。按信号枚举四种策略，先逐路径平方总成本，再取期望。','Illustrative dispatch. Heat prior 20%, alert accuracy 80%, dispatch fee 2 and discount 0.9. Transfer losses depend on the hidden heat state. A constant cost of 0.1 follows forever; its discounted tail is summed exactly. All four signal-dependent policies are scored by the mean of squared path costs.'));
models[8]=d=>{
 const rules=[[0,0],[0,1],[1,0],[1,1]],tail=d.tailPerStep*d.discount**2/(1-d.discount);
 const cost=(h,route)=>d.dispatchFee+d.discount*[d.directCost,d.chilledCost][route][h]+tail;
 const stats=rules.map(rule=>{let m=0,q=0;for(let h=0;h<2;h++)for(let sig=0;sig<2;sig++){const prob=(h?d.hotProbability:1-d.hotProbability)*(h===sig?d.signalAccuracy:1-d.signalAccuracy),v=cost(h,rule[sig]);m+=prob*v;q+=prob*v*v;}return {m,q,rule};});
 const alts=[stats.slice().sort((a,b)=>a.q-b.q)[0],stats.slice().sort((a,b)=>a.m-b.m)[0],stats[0]];
 return (i,f)=>{const {m,q,rule}=alts[i],h=Number(d.replayHot),sig=Number(d.replayAlarm),route=rule[sig];
  return {p:f,k:Math.min(3,Math.floor(f*4)),h,sig,route,clock:f<.16?t('出库','Dispatch'):f<.8?t('运输中','In transit'):t('到货验收','Receiving'),
   metrics:[[t('预警','Heat alert'),sig?t('有','On'):t('无','Off')],[t('本车次折现总成本','Trip discounted cost'),f>=.82?fmt(cost(h,route)):'—'],[t('期望成本','Mean cost'),fmt(m)],[t('期望成本平方','Mean squared cost'),fmt(q)]]};
 };
};
recipe(9,t('水利试验场 · 任意切换下的安全储量','Waterworks · reserves safe under switching'),
 t('开阀前一次设定两罐储量。比较不同初始配置在交换水路及混合放水时是否溢流，并衡量可利用的初始储备价值。','Set the initial tank levels before valves switch. Compare reserve value and the headroom left under both pipe configurations.'),
 [t('最高安全价值','Best safe reserve'),t('均分安全储量','Balanced reserve'),t('只检查初始容量','Nominal capacity only')],
 t('教学线性系统。初值非负，总量上限 7，单罐上限 7 与 4。开关可以交换两罐或按非负次随机矩阵混合排水。交换要求两罐都不超过 4；此条件连同总量约束在两模式下均不变，故足以证明任意长切换的安全性。第 3 个选项是演示违反约束的反例。','Illustrative linear dynamics. Initial volume ≤7, tank capacities 7 and 4. A switch swaps tank contents or applies a draining mixture. The swap forces both levels ≤4; this and total volume ≤7 are invariant under both matrices. The third option deliberately demonstrates a nominally feasible but unsafe start.'));
models[9]=d=>{
 const cap=Math.min(...d.caps),limit=d.totalMax;
 const frontier=[[0,0],[cap,0],[0,cap],[cap,limit-cap],[limit-cap,cap]].filter(row=>row.every(x=>x>=0&&x<=cap)&&sum(row)<=limit);
 const value=x=>sum(x.map((v,j)=>v*d.prices[j])),best=frontier.sort((a,b)=>value(b)-value(a))[0];
 const alts=[best,[limit/2,limit/2],[Math.min(limit,d.caps[0]),0]];
 return (i,f)=>{const start=alts[i],{k,p}=stages(f,d.sequence.length),path=[start];
  for(const key of d.sequence){const prev=path.at(-1);path.push(d.matrices[key].map(row=>sum(row.map((a,j)=>a*prev[j]))));}
  const x=path[k].map((v,j)=>mix(v,path[k+1][j],p)),violation=Math.max(0,...path.slice(0,k+1).flatMap(row=>row.map((v,j)=>v-d.caps[j])),...x.map((v,j)=>v-d.caps[j]));
  return {start,x,k,p,mode:d.sequence[k],path,violation,clock:t('阀序 ','Valve cycle ')+(k+1)+' / '+d.sequence.length,
   metrics:[[t('初始储备价值','Initial reserve value'),fmt(value(start))],[t('储量 A / B','Volume A / B'),x.map(fmt).join(' / ')],[t('历时最大超限','Peak overflow'),fmt(violation)],[t('任意切换安全','Robustly feasible'),start.every(v=>v<=cap)?t('是','Yes'):t('否','No')]]};
 };
};
recipe(10,t('计量台 · 秩一整数校准','Metrology bench · rank-one integer calibration'),
 t('给两只传感器配置整数增益，总增益必须等于五。台架依次测九对通道响应，比较满足秩一约束的矩阵与加权能耗。','Assign integer gains totaling five. The bench reads nine channel pairs and compares their rank-one response matrices and weighted power.'),
 [t('最小加权能耗','Minimum weighted power'),t('接近均分','Near-even split'),t('仅用 A 通道','A channel only')],
 t('教学特例。原论文定理以线性目标优化秩至多一的整数半正定矩阵；这里选用加权能耗这一线性目标。X 为整数半正定秩一矩阵，固定 X₀₀=1、X₀₁+X₀₂=5，故 X=vvᵀ，v=(1,u,5−u)。目标 X₁₁+3X₂₂ 是严格凸二次式，只需比较实数驻点两侧整数。扫描次序用于展示静态解，不代表论文求解迭代。','The source uses a linear objective on integer PSD matrices of rank at most one. This illustrative instance uses weighted power as that linear objective. Its rank-one X has X₀₀=1 and X₀₁+X₀₂=5, hence X=vvᵀ for v=(1,u,5−u). Minimizing X₁₁+3X₂₂ reduces to testing the two integers around the quadratic minimizer. The sequence is an instrument readout of the fixed solution.'));
models[10]=d=>{
 const continuous=d.target*d.weights[1]/sum(d.weights);
 const energy=u=>d.weights[0]*u*u+d.weights[1]*(d.target-u)**2;
 const best=[Math.floor(continuous),Math.ceil(continuous)].sort((a,b)=>energy(a)-energy(b))[0];
 const alts=[best,Math.ceil(d.target/2),d.target];
 return(i,f)=>{const u=alts[i],v=d.target-u,amp=[1,u,v],{k,p}=stages(f,9),row=Math.floor(k/3),col=k%3;
  const matrix=amp.map(a=>amp.map(b=>a*b));
  return {u,v,amp,matrix,k,p,row,col,clock:t('测点 ','Contact ')+(k+1)+' / 9',
    metrics:[[t('增益 A / B','Gain A / B'),u+' / '+v],[t('总增益 / 指标','Gain / target'),(u+v)+' / '+d.target],[t('矩阵秩','Matrix rank'),1],[t('加权能耗','Weighted power'),energy(u)]]};
 };
};
// The same scene geometry drives the live panorama, follow camera and generated thumbnail.
const ink='#253e40',sub='#486460',green='#3f7565',blue='#45798c',gold='#dba85e',brick='#ae6250',cream='#fbf5df',steel='#91a7a3',rail='#58746e';
function rect(c,x,y,w,h,col,r=0){c.fillStyle=col;c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill();}
function poly(c,pts,col){c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();}
function line(c,pts,col,width=2,dashes=[]){c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.setLineDash(dashes);c.stroke();c.setLineDash([]);}
function oval(c,x,y,rx,ry,col){if(rx<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();}
function label(c,s,x,y,size=14,col=ink,align='left',max=280,weight=600){c.fillStyle=col;c.font=weight+' '+size+'px system-ui,"Microsoft YaHei",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,max);}
function tag(c,s,x,y,w,col=ink){rect(c,x,y,w,22,col,5);label(c,s,x+w/2,y+11,12,'#fff9e9','center',w-8);}
function bench(c,x,y,w){rect(c,x,y,w,10,'#638680',2);rect(c,x+7,y+10,8,31,'#8ba29a');rect(c,x+w-14,y+10,8,31,'#8ba29a');line(c,[[x+9,y+33],[x+w-10,y+33]],'#a5b3a7',3);}
function floor(c,wall='#dbebe5',tiles='#dce0cf'){
 rect(c,0,0,900,260,wall);rect(c,0,260,900,150,tiles);rect(c,0,255,900,8,'#9dada4');
 for(let x=-120;x<1100;x+=74)line(c,[[x,262],[x-66,410]],'#bec9ba',1);
 for(const y of [282,313,353,404])line(c,[[0,y],[900,y]],'#bec9ba',1);
}
function pane(c,x,y,w,h){rect(c,x,y,w,h,'#8aa5a0',3);rect(c,x+4,y+4,w-8,h-8,'#d3e8e6');
 line(c,[[x+w/2,y+3],[x+w/2,y+h-3]],'#95afa9',4);line(c,[[x+2,y+h*.66],[x+w-2,y+h*.66]],'#95afa9',3);}
function human(c,x,y,scale=1,color=green,stride=0){
 c.save();c.translate(x,y);c.scale(scale,scale);oval(c,0,1,12,3,'#9ba99a');
 line(c,[[-3,-15],[-4-stride,0]],ink,4);line(c,[[3,-15],[4+stride,0]],ink,4);
 rect(c,-7,-33,14,20,color,4);oval(c,0,-40,6.5,7.5,'#c99573');oval(c,-1,-44,6.5,3.5,'#564e40');line(c,[[-5,-29],[-10,-19],[-5,-16]],color,4);line(c,[[5,-28],[12,-23],[16,-24]],color,4);c.restore();
}
function van(c,x,y,col=green,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale);oval(c,1,1,32,5,'#a6ad97');
 rect(c,-30,-26,35,20,col,3);poly(c,[[5,-23],[15,-23],[25,-13],[28,-7],[5,-7]],col);
 poly(c,[[8,-20],[14,-20],[21,-13],[8,-13]],'#d5ebdf');rect(c,-31,-9,59,6,ink,2);
 for(const a of [-19,16]){oval(c,a,-3,5.5,5.5,ink);oval(c,a,-3,2.5,2.5,'#c1ccbf');}c.restore();
}
function crate(c,x,y,col=gold,s=1){rect(c,x,y,15*s,13*s,col,1);line(c,[[x+6*s,y+1],[x+6*s,y+7*s]],'#f6d8a0',2);}
function tree(c,x,y,s=.8){rect(c,x-2*s,y-18*s,4*s,18*s,'#8c7758');oval(c,x,y-22*s,10*s,14*s,'#8ba685');oval(c,x-4*s,y-26*s,6*s,9*s,'#aec19c');}
function loc(points,p){
 const lens=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1])),total=sum(lens);let remaining=clamp(p)*total;
 for(let i=0;i<lens.length;i++){if(remaining<=lens[i]||i===lens.length-1){const a=points[i],b=points[i+1],u=remaining/lens[i];return [mix(a[0],b[0],u),mix(a[1],b[1],u)];}remaining-=lens[i];}return points[0];
}
function road(c,pts){line(c,pts,'#c8c7ae',26);line(c,pts,'#78867f',20);line(c,pts,'#eee8ca',1.5,[8,8]);}
function guide(c,text){rect(c,0,378,900,32,'#f7f3e5');line(c,[[0,378],[900,378]],'#b1bba9',1);label(c,text,450,394,14,ink,'center',875);}
function arm(c,x,y,tx,ty){const mx=(x+tx)/2,my=Math.min(y,ty)-30;line(c,[[x,y],[mx,my],[tx,ty]],'#41595b',10);line(c,[[x,y],[mx,my],[tx,ty]],'#aab8ad',5);oval(c,mx,my,5,5,gold);oval(c,tx,ty,4,4,brick);}

function loaf(c,x,y,s=1){oval(c,x,y,10*s,5.5*s,'#b5753c');oval(c,x,y-1.4*s,9*s,4*s,'#e4b36e');line(c,[[x-5*s,y-2*s],[x-3*s,y-4*s]],cream,1.3*s);line(c,[[x+1*s,y-2*s],[x+3*s,y-4*s]],cream,1.3*s);}
artwork[1]=(c,s,d)=>{
 floor(c,'#f0e2c9','#dcd7bf');pane(c,609,64,211,111);
 // Masonry oven, cooling rack, service counter and street entrance.
 rect(c,41,111,162,140,'#bb9b79',7);for(let n=0;n<4;n++)line(c,[[42,128+n*26],[202,128+n*26]],'#d6b997',2);
 rect(c,64,150,118,69,'#5a4c42',25);oval(c,122,205,47,8,'#da8e47');bench(c,37,241,208);
 tag(c,t('烘焙间','Bakehouse'),48,76,119);
 const stock=s.k===0?Math.round(s.q*clamp(s.p/.7)):s.left;
 rect(c,277,120,228,144,'#9b8770',5);rect(c,284,127,214,131,'#e8d6b4',3);
 for(let j=0;j<3;j++){rect(c,286,159+j*42,211,7,'#997452');}
 for(let j=0;j<stock;j++)loaf(c,306+(j%7)*29,154+Math.floor(j/7)*43,.94);
 tag(c,t('现货货架','Available stock'),301,83,144);
 const bakerX=s.k===0?mix(161,264,s.p):246;human(c,bakerX,287,1.12,'#b99064',s.k===0?3*Math.sin(s.p*10):0);
 if(s.k===0){rect(c,bakerX+7,263,33,4,'#867668');loaf(c,bakerX+23,258);}
 rect(c,484,240,165,61,'#c1976f',3);rect(c,478,234,180,10,'#8a6e50',2);
 rect(c,515,208,29,25,'#576a62',3);rect(c,518,211,23,15,'#abcebc');human(c,576,237,.88,'#8a705c');
 rect(c,818,107,54,154,'#918878');rect(c,824,114,42,110,'#c9e0d8');rect(c,856,233,5,12,'#887456');
 if(s.k>0&&s.k<=d.arrivals.length){
  const path=[[846,302],[710,303],[653,278],[705,329],[870,332]],point=loc(path,s.p);
  human(c,...point,1.03,[blue,brick,green][s.k%3],4*Math.sin(s.p*23));
  if(s.p>.62&&s.sold>0&&sum(d.arrivals.slice(0,s.k-1))<s.q){rect(c,point[0]+9,point[1]-23,15,16,'#c6a26d',2);}
  for(let j=0;j<2;j++)human(c,776+j*30,299+j*8,.83,[green,blue][j],0);
  tag(c,'× '+d.arrivals[s.k-1],point[0]-19,point[1]-73,48);
 } else if(s.k===d.arrivals.length+1){rect(c,696,248,55,50,steel,3);if(s.p>.4&&s.left)loaf(c,mix(470,719,s.p),mix(204,252,s.p));tag(c,t('闭店盘点','Closing count'),660,175,118);}
 return {focus:[s.k===0?228:529,218],caption:s.k===0?t('开门前按历史需求决定烘焙量','Commit the entire order before customers arrive.'):t('到店需求依次扣减货架库存，卖完后的订单记为缺货','Each arrival consumes shelf stock; demand after the last loaf is recorded as lost.')};
};
function bed(c,x,y,col){rect(c,x-20,y-6,44,9,'#718b88',2);rect(c,x-18,y-10,40,5,'#f4e9d5',2);oval(c,x-13,y-14,4.5,4.5,'#ce9e80');rect(c,x-7,y-16,24,8,col,3);for(const a of [-14,16]){line(c,[[x+a,y+2],[x+a,y+9]],ink,2);oval(c,x+a,y+10,3,3,ink);}}
artwork[2]=(c,s,d)=>{
 floor(c,'#dae9e3','#d6ddce');const sections=[[38,215],[309,252],[645,211]];
 for(let j=0;j<3;j++){const [x,w]=sections[j];rect(c,x,73,w,145,['#eadcc5','#c1d8ce','#ccddd9'][j],4);pane(c,x+19,91,w-38,73);
  tag(c,[t('术前候诊','Pre-op holding'),t('手术间 01','Operating room 01'),t('恢复室','Recovery bay')][j],x+14,46,w-28);}
 line(c,[[268,68],[268,227]],steel,7);line(c,[[603,68],[603,227]],steel,7);
 // Each bed has a different admission, room occupancy and discharge time.
 for(let j=0;j<3;j++){
  const col=[blue,brick,green][j],a=s.a[j],start=s.starts[j],end=s.ends[j];let x,y;
  if(s.now<a){continue;}else if(s.now<start){x=78+j*57;y=199;}
  else if(s.now<start+.3){x=mix(122+j*30,433,(s.now-start)/.3);y=202;}
  else if(s.now<end){x=433;y=200;}
  else if(s.now<end+.32){x=mix(433,667+j*66,(s.now-end)/.32);y=202;}
  else{x=667+j*66;y=203;}
  bed(c,x,y,col);label(c,'P'+(j+1),x,y-30,12,ink,'center');}
 human(c,467,195,.86,'#608a81');rect(c,510,142,32,24,ink,2);line(c,[[512,155],[518,155],[521,147],[525,161],[531,153],[538,153]],'#80ccaf',2);
 rect(c,34,250,830,110,'#f7f4e6',5);const sx=152,unit=44;
 for(let k=0;k<=15;k+=3){const x=sx+k*unit;line(c,[[x,262],[x,345]],'#d2d8c9');label(c,''+k,x,350,10,sub,'center');}
 for(let j=0;j<3;j++){const y=267+j*24;label(c,'P'+(j+1),54,y+6,12);
  line(c,[[sx+s.a[j]*unit,y],[sx+s.a[j]*unit,y+12]],ink,2);
  const visible=Math.max(0,Math.min(s.now,s.ends[j])-s.starts[j]);if(visible>0)rect(c,sx+s.starts[j]*unit,y,visible*unit,10,[blue,brick,green][j],2);}
 line(c,[[sx+s.now*unit,256],[sx+s.now*unit,345]],'#84613f',2);
 return {focus:[434,178],caption:t('时轴短线是预约时刻，色条记录实际占用手术间的时间','Schedule ticks mark bookings. Colored bars grow only while an operation occupies the room.')};
};
artwork[3]=(c,s,d)=>{
 floor(c,'#dae7e4','#dce0d3');tag(c,t('待测试样','Recipe rack'),38,48,164);tag(c,t('耐磨试验机 A','Wear tester A'),302,48,167);tag(c,t('耐磨试验机 B','Wear tester B'),600,48,167);
 rect(c,41,91,173,141,'#a8b4a6',4);for(let r=0;r<2;r++){rect(c,47,149+r*59,160,8,rail);for(let j=0;j<7;j++){const n=r*7+j,measured=s.seen.includes(n);rect(c,52+j*21,127+r*58,13,18,measured?green:'#d6b678',2);}}
 for(let b=0;b<2;b++){const x=327+300*b,n=s.pair[b];bench(c,x-54,244,186);rect(c,x-25,163,100,80,'#6a8987',4);
 rect(c,x-18,167,85,47,'#cadbd2',3);rect(c,x-7,172,10,35,steel);rect(c,x+47,172,10,35,steel);
 const travel=s.p<.27?clamp(s.p/.27):1,puckX=mix(125,x+20,travel),puckY=mix(150,207,travel);
 if(s.p<.84){rect(c,puckX-11,puckY,22,7,gold,2);}
 const stroke=s.p<.27||s.p>.84?0:Math.sin((s.p-.27)/.57*Math.PI);
 rect(c,x+15,170,12,13+15*stroke,ink,2);rect(c,x-9,219,43,13,ink,2);
 label(c,s.done?fmt(d.measurements[n]):s.p<.27?'···':'∿',x+12,225,11,'#afdfc7','center');
 label(c,Math.round(d.designs[n]*100)+'%',x+28,142,20,ink,'center');}
 rect(c,32,286,831,72,'#eff1e1',5);const gx=75,gw=744;line(c,[[gx,344],[gx+gw,344]],rail);
 s.seen.forEach((n,j)=>{const x=gx+d.designs[n]*gw,y=340-(14-s.readings[j])*5.5;line(c,[[x,344],[x,y]],steel,2);oval(c,x,y,5,5,s.readings[j]===Math.min(...s.readings)?brick:green);});
 label(c,'0%',38,343,10);label(c,'100%',823,344,10);
 return {focus:[s.p<.27?200:493,180],caption:s.phase+t(' · 图中每个点都是已经完成的实测读数',' · Each dot is a completed measurement. Unqueried values stay hidden.')};
};
artwork[5]=(c,s,d)=>{
 floor(c,'#dce2d2','#d3d5be');
 for(let j=0;j<5;j++)pane(c,40+j*170,49,85,47);
 const begin=[70,246],fork=[306,246],dest=[824,230],branches=[[[432,155],[666,155]],[[432,303],[666,303]]];
 for(let i=0;i<2;i++){const pts=[begin,fork,...branches[i],dest];line(c,pts,'#455a57',19);line(c,pts,'#9da89a',12);line(c,pts,'#6e8177',3,[4,6]);
  const [x,y]=branches[i][0];rect(c,x+45,y-44,120,45,'#a6ada0',4);rect(c,x+54,y-35,104,27,'#55746b',4);
  tag(c,[t('上层分拣','Upper sorter'),t('下层分拣','Lower sorter')][i],x+41,y-67,133,i===s.line?green:sub);}
 rect(c,38,187,58,48,'#859289',4);rect(c,48,198,34,24,'#d7c8a3',4);
 const path=[begin,fork,...branches[s.line],dest],status=s.p>.84;
 for(let j=0;j<5;j++){const u=clamp((s.p-.024*j)/.88),[x,y]=loc(path,u);crate(c,x-10,y-14-j%2*5,j%2===0?gold:'#b28b62',.86);}
 const armPt=loc([fork,branches[s.line][0]],.36);line(c,[[fork[0],fork[1]],[armPt[0],armPt[1]]],gold,6);
 rect(c,792,107,62,72,'#768983',4);for(let j=0;j<5;j++)rect(c,802,120+j*9,Math.round(42*(status?s.yield:0)),4,'#a8cf8d');
 tag(c,t('批次读数','Lot readout'),772,80,99);label(c,status?fmt(s.yield*100)+'%':'—',824,194,18,ink,'center');
 tag(c,t('事后负载 ','Load in replay ')+(s.state?'B':'A'),39,113,141);
 return {focus:loc(path,s.p),caption:t('控制台只用预先选定的分流概率；输送带把每批货送到实际抽到的分拣线','The precommitted mixture determines the gate. Each lot physically follows its sampled line.')};
};
function ship(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);poly(c,[[-42,0],[44,0],[32,13],[-28,13]],'#456b72');rect(c,-33,-12,53,12,'#b36c4e',2);rect(c,9,-21,17,20,cream,2);rect(c,13,-18,7,5,blue);for(let j=0;j<3;j++)rect(c,-29+j*11,-18,9,12,[gold,green,brick][j]);c.restore();
}
artwork[6]=(c,s,d)=>{
 rect(c,0,0,900,380,'#ced5bb');poly(c,[[435,0],[900,0],[900,380],[483,380],[431,320],[461,230],[423,110]],'#a9cbd0');
 for(let j=0;j<9;j++)line(c,[[550+j*34,46+(j%4)*65],[565+j*34,46+(j%4)*65]],'#d0e2da',2);
 const north=[516,116],south=[553,293],targets=[north,south],center=[269,205];
 road(c,[[100,205],center,[369,116],north]);road(c,[center,[388,293],south]);
 for(const [j,[x,y]] of targets.entries()){
  rect(c,x-49,y-17,147,35,'#a89070',3);for(let k=0;k<9;k++)line(c,[[x-45+k*17,y-16],[x-45+k*17,y+16]],'#c4b294',1);
  tag(c,j===0?t('北泊位','North berth'):t('南泊位','South berth'),x-65,y-52,120);
  for(let k=0;k<3;k++)crate(c,x+14*k,y+5,['#bc865e','#b4a16c',green][k],.65);
 }
 for(let j=0;j<2;j++){const x=57+j*123;rect(c,x,76,94,58,'#b3bda6',3);poly(c,[[x-3,77],[x+45,55],[x+96,77]],'#7d9389');rect(c,x+38,103,21,30,'#738982');
 tag(c,t('车组 ','Crew ')+(j?'B':'A'),x,143,82);}
 const berth=targets[s.h],shipAt=loc([[853,209],[755,berth[1]-1],[berth[0]+99,berth[1]-2]],clamp(s.p*1.6));ship(c,...shipAt,.93);
 const pts=[];for(let j=0;j<2;j++){
  const [x,y]=targets[s.aim[j]],path=[[101+120*j,194+j*21],[270,204+j*13],[365, y+j*9],[x-17+j*26,y+j*10]];
  const pos=loc(path,clamp((s.p-.20)/.59));pts.push(pos);van(c,...pos,j?brick:green,.69);
  if(s.p>.17)tag(c,(j?'B':'A')+' · '+([s.a,s.b][j]===0?'N':'S'),pos[0]-28,pos[1]-48,57,j?brick:green);
  if(s.p>.79&&s.aim[j]===s.h){const xy=loc([[berth[0]+47,berth[1]],[pos[0],pos[1]-18]],(s.p-.79)/.21);crate(c,...xy,gold,.8);}
 }
 return {focus:pts[0],caption:t('先亮私有信号，再派出两支班组；只有抵达实际靠泊地点的车辆才能装货','Each private call precedes dispatch. Only crews that reach the occupied berth can take cargo.')};
};
artwork[7]=(c,s,d)=>{
 floor(c,'#dbe8df','#d5dbcb');tag(c,t('振动检测柜','Vibration analyzer'),44,55,162);
 rect(c,63,118,99,114,blue,5);rect(c,75,130,76,46,'#304f53',3);
 if(s.shown.some(x=>x.part==='test'))line(c,[[80,153],[91,152],[97,140],[102,160],[113,133],[121,163],[130,150],[140,151]],'#98d5ac',2);
 rect(c,80,190,56,11,'#d5dbba',2);const pumps=[[367,195],[641,195]],restored=s.current.part==='flow'||s.shown.some(x=>x.part==='repair'&&x.idx===s.h);
 line(c,[[212,259],[827,259],[827,133]],'#5b807f',18);line(c,[[212,259],[827,259],[827,133]],restored?'#91bfc3':'#91a5a0',9);
 pumps.forEach(([x,y],j)=>{line(c,[[x-73,y],[x-90,y],[x-90,259]],steel,14);line(c,[[x,y+18],[x,259]],steel,13);
  rect(c,x-60,y-37,58,69,'#789891',6);for(let i=0;i<5;i++)line(c,[[x-53+i*10,y-29],[x-53+i*10,y+21]],'#9db2a6',3);
  oval(c,x+6,y,35,35,rail);oval(c,x+6,y,27,27,'#b4c5b7');
  const spin=restored?5*s.p:0;
  for(let k=0;k<3;k++){const a=spin+k*2*Math.PI/3;line(c,[[x+6,y],[x+6+Math.cos(a)*21,y+Math.sin(a)*21]],'#6f8e86',5);}
  tag(c,'PUMP '+(j?'B':'A'),x-50,99,93);rect(c,x-63,y+31,97,8,ink,2);
  if(s.shown.some(step=>step.part==='repair'&&step.idx===j))tag(c,j===s.h?t('已修复','Repaired'):t('误修','Fault elsewhere'),x-52,61,103,j===s.h?green:brick);
 });
 const at=step=>step.part==='test'?[175,300]:step.part==='flow'?[803,280]:[pumps[step.idx][0]+60,287];
 const goal=at(s.current),origin=s.k===0?[40,313]:at(s.steps[s.k-1]),u=clamp(s.p/.55),x=mix(origin[0],goal[0],u),y=mix(origin[1],goal[1],u);
 human(c,x,y,1.12,'#9f784d',u<1?Math.sin(s.p*19)*4:0);rect(c,x+11,y-23,15,9,ink,2);
 if(restored){for(let i=0;i<6;i++)oval(c,238+i*93+s.p*25,259,4,3,'#dfefda');}
 return {focus:[x,200],caption:t('每次检修都会产生费用；拆开错误的泵后必须排查另一台，恢复供水后停止计费','Every repair incurs a charge. A wrong first repair requires work at the other pump.')};
};
function depot(c,x,y,name,col){
 rect(c,x-42,y-48,85,46,'#e7dabc',3);poly(c,[[x-48,y-47],[x-8,y-69],[x+45,y-50],[x+47,y-44]],col);
 rect(c,x-19,y-30,36,28,'#849687');for(let i=0;i<3;i++)line(c,[[x-17,y-25+i*6],[x+15,y-25+i*6]],'#b3bd9f',1);
 tag(c,name,x-63,y-93,128);
}
artwork[8]=(c,s,d)=>{
 rect(c,0,0,900,380,'#d5dec4');poly(c,[[566,0],[648,0],[585,95],[610,164],[579,213],[615,290],[589,379],[513,379],[548,290],[518,211],[554,155],[527,95]],'#a8c9c7');
 for(let j=0;j<17;j++){const x=28+((j*149)%835),y=56+((j*61)%255);tree(c,x,y,.76);}
 const routes=[[[85,221],[244,218],[408,187],[604,158],[769,194],[824,224]],[[85,221],[252,286],[403,316],[523,304],[659,280],[824,224]]];
 routes.forEach(p=>road(c,p));line(c,routes[s.route],s.route===0?'#a96d43':'#48837f',3,[7,8]);
 depot(c,88,209,t('食品仓','Food depot'),green);depot(c,808,211,t('验收月台','Receiving'),brick);
 depot(c,405,311,t('制冷中转站','Cold transfer'),blue);
 const u=clamp((s.p-.12)/.71),p=s.route===1?(u<.45?u*.99:u<.56?.446:.446+(u-.56)*1.258):u,point=loc(routes[s.route],p);
 van(c,...point,s.route?blue:brick,1.07);
 if(s.route&&u>.44&&u<.57){for(let j=0;j<3;j++)crate(c,point[0]-20+j*11,point[1]-43,'#8dbcb9',.58);}
 rect(c,44,21,202,39,'#faf5e7',4);label(c,t('车载警报','Truck warning')+' · '+(s.sig?t('高温','HOT'):t('正常','NORMAL')),55,41,13);
 rect(c,653,24,204,39,'#faf5e7',4);
 label(c,s.p>.80?(s.h?t('到货确认 · 高温','Receiving · hot load'):t('到货确认 · 常温','Receiving · normal')):t('温控记录封存中','Thermal log sealed'),754,44,13,s.p>.80&&s.h?brick:sub,'center');
 if(s.p>.82){const xy=loc([[800,224],[834,204]],(s.p-.82)/.18);crate(c,...xy,s.route?steel:gold);}
 return {focus:point,caption:t('司机只能按预警选路；真实温度在收货检查时揭示，损失计入这次运送的总成本','The route uses the alert only. The hidden heat load is revealed when the receiver opens the shipment.')};
};
function tank(c,x,g,cap,m){
 const bottom=268,h=155,w=85,max=7;
 rect(c,x-w/2,bottom-h,w,h,'#d5dfd5',9);oval(c,x,bottom-h,42,9,'#cad5cc');
 const liquid=h*g/max;
 if(liquid>.1){rect(c,x-w/2+4,bottom-liquid,w-8,liquid,'#70a8ad');oval(c,x,bottom-liquid,w/2-4,5,'#9ec7c3');}
 line(c,[[x-w/2,bottom-h],[x-w/2,bottom],[x+w/2,bottom],[x+w/2,bottom-h]],rail,4);
 const cy=bottom-h*cap/max;line(c,[[x-w/2-10,cy],[x+w/2+11,cy]],brick,2,[5,4]);label(c,'MAX '+cap,x+48,cy-6,10,brick);
 for(let j=0;j<=7;j++)line(c,[[x-41,bottom-h*j/max],[x-33,bottom-h*j/max]],'#688c89',1);
 tag(c,m+' · '+fmt(g),x-50,74,100);
}
artwork[9]=(c,s,d)=>{
 floor(c,'#dce8dd','#d6ddcc');
 const a=229,b=548;tank(c,a,s.x[0],d.caps[0],'A');tank(c,b,s.x[1],d.caps[1],'B');
 const routes=[[[a,271],[a,315],[b,315],[b,271]],[[a,271],[a,347],[660,347],[660,278]]];
 for(const [i,path] of routes.entries()){line(c,path,rail,12);line(c,path,i===s.mode?'#7fb2b2':'#adbaac',7);
  if(i===s.mode)for(let k=0;k<7;k++){const [x,y]=loc(path,((s.p+k/7)%1));oval(c,x,y,3,3,'#e1ead5');}}
 const vX=366,vY=s.mode?347:315;oval(c,vX,vY,14,14,ink);
 line(c,[[vX-9,vY-7],[vX+9,vY+7]],gold,4);line(c,[[vX-9,vY+7],[vX+9,vY-7]],gold,4);
 rect(c,691,94,157,160,'#eceddc',5);label(c,t('阀位记录','Valve log'),770,112,15,ink,'center');
 for(let j=0;j<Math.min(5,s.k+1);j++){const ix=Math.max(0,s.k-4)+j;label(c,(ix+1)+'   '+(d.sequence[ix]===0?t('交换管路','Swap'):t('混合排水','Mix & drain')),706,137+j*21,13);}
 if(s.violation>.01)tag(c,t('越过容量线','Capacity exceeded'),706,267,144,brick);
 return {focus:[s.mode?545:371,217],caption:t('红色虚线为罐容边界。开关是外部输入，操作者只能在开阀前选择初值','Dashed red lines show capacity. The valve sequence is external; only the initial fill can be chosen.')};
};
artwork[10]=(c,s,d)=>{
 floor(c,'#d9e6e0','#d7dbca');
 tag(c,t('信号发生器','Signal generator'),43,55,160);tag(c,t('自动探针台','Probe station'),322,55,170);tag(c,t('实测响应矩阵','Response matrix'),633,55,180);
 bench(c,37,259,191);rect(c,51,119,162,134,'#648582',6);rect(c,63,133,139,47,'#2c4b4d',4);
 const wave=[];for(let j=0;j<60;j++){wave.push([69+2.1*j,155+Math.sin(j*.32+s.p*4+s.k)*10*(s.amp[s.row]/Math.max(...s.amp))]);}line(c,wave,'#a0d7b0',2);
 for(const [j,a] of [s.u,s.v].entries()){const x=90+j*77;oval(c,x,212,16,16,ink);line(c,[[x,212],[x+Math.cos(a*.3)*11,212-Math.sin(a*.3)*11]],gold,3);label(c,(j?'B':'A')+' '+a,x,240,12,cream,'center');}
 line(c,[[213,219],[240,219],[254,278],[318,278],[329,228]],'#a77043',4);
 rect(c,321,158,200,102,'#72908c',5);rect(c,332,169,178,79,'#e0dcc5',3);
 for(let j=0;j<3;j++){const x=361+j*59;oval(c,x,215,10,10,'#ab8b57');label(c,['REF','A','B'][j],x,241,11,ink,'center');}
 const prevRow=s.k===0?s.row:Math.floor((s.k-1)/3),prevCol=s.k===0?s.col:(s.k-1)%3,settle=clamp(s.p/.42);
 arm(c,308,132,mix(361+59*prevRow,361+59*s.row,settle),210);arm(c,534,132,mix(361+59*prevCol,361+59*s.col,settle),220);
 rect(c,600,104,240,187,'#f5f1de',4);
 for(let j=0;j<3;j++){label(c,['REF','A','B'][j],665+j*64,123,12,sub,'center');label(c,['REF','A','B'][j],618,160+j*49,11,sub,'center');}
 for(let j=0;j<9;j++){const row=Math.floor(j/3),col=j%3,x=640+col*64,y=140+row*49,done=j<s.k||(j===s.k&&s.p>=.52);
  rect(c,x,y,53,38,j===s.k?'#d6b078':done?'#c5d7bd':'#e6e6d7',4);label(c,done?String(s.matrix[row][col]):'·',x+26,y+19,19,ink,'center');}
 label(c,t('固定参考通道 1','Fixed reference channel = 1'),421,311,15,sub,'center');
 return {focus:[468,192],caption:t('探针每次读取一对通道的增益乘积；九格完成后得到同一个向量的外积','Each probe pair measures a gain product. The nine readings reconstruct the outer product of a single gain vector.')};
};
// Machinery details use the same state as the objective and the replay clock.
function detail(c,n,s,d) {
 if(n===1){
  // Flour bins, open tray racks and the striped shop awning.
  for(let j=0;j<3;j++){rect(c,53+j*41,264,34,21,'#d5bc90',4);line(c,[[57+j*41,269],[82+j*41,269]],'#b29973');}
  for(let j=0;j<9;j++){rect(c,606+j*24,58,24,12,j%2?'#efe1bc':'#b98163');oval(c,618+j*24,70,12,4,j%2?'#efe1bc':'#b98163');}
  for(let j=0;j<4;j++){line(c,[[54,107+j*13],[169,107+j*13]],'#a88f71',1);}
  const transacted=s.k>0&&s.k<=d.arrivals.length&&s.p>.62;
  if(transacted){rect(c,523,213,13,4,s.short>0?'#db9469':'#a8d4a1');}
 }else if(n===2){
  // Surgical lamp, portable IV stands, recovery curtain and actual occupancy beacon.
  line(c,[[431,75],[422,85],[432,97]],'#74958f',3);
  oval(c,433,99,15,5,'#77938b');for(let j=0;j<3;j++)oval(c,424+7*j,100,2.4,1.6,'#fbf0c4');
  const active=s.starts.some((a,j)=>s.now>=a&&s.now<s.ends[j]);
  oval(c,550,92,4,4,active?'#cf8b63':'#90b69d');
  for(const x of [383,788]){line(c,[[x,203],[x,147],[x+8,147]],'#788f8c',1.8);rect(c,x+4,148,7,10,'#a1cac6',2);line(c,[[x+8,158],[x+8,174],[x+3,182]],'#a7c4be');}
  for(let j=0;j<6;j++)line(c,[[654+j*4,106],[654+j*4,166+(j%2)*2]],'#adc6bf',2);
 }else if(n===3){
  for(const x of [327,627]){
   rect(c,x-39,155,6,74,'#7a938e');rect(c,x-50,140,27,14,'#3b5553',2);
   const phase=s.p>.27&&s.p<.84?(s.p-.27)/.57:0;
   for(let j=0;j<4;j++){rect(c,x-47+j*5,147-Math.abs(Math.sin(phase*9+j))*4,2,4+Math.abs(Math.sin(phase*9+j))*4,phase?'#b6c778':'#a2b5ae');}
   line(c,[[x+74,222],[x+89,223],[x+89,237]],'#b69672',2);
  }
 }else if(n===5){
  // Different incoming mixes enter the switch; a counting sensor lights as a lot crosses it.
  const count=Math.max(0,5-Math.floor(s.p*8));for(let j=0;j<count;j++)crate(c,40+j*7,178-(j%2)*3,s.state?brick:gold,.55);
  for(const [x,y] of [[639,155],[639,303]]){
   rect(c,x-2,y-24,4,19,'#526f6b');rect(c,x-4,y-26,9,5,'#3f5b58');
   const current=(y===155)===(s.line===0);
   if(current&&s.p>.55&&s.p<.84)line(c,[[x,y-19],[x,y+4]],'#e4b463',2);}
 }else if(n===6){
  // Quayside cranes, fenders, navigation lights and cargo laid out on each apron.
  for(let j=0;j<2;j++){const x=j?574:537,y=j?293:116;
   rect(c,x+32,y-31,5,23,'#8b8066');line(c,[[x+34,y-31],[x+58,y-56],[x+76,y-55]],'#a58d57',3);
   line(c,[[x+34,y-30],[x+68,y-55]],'#b99d62',1.5);line(c,[[x+72,y-54],[x+72,y-34]],'#687975',1);
   oval(c,x+71,y-32,3,2,'#6d776e');for(let i=0;i<5;i++)rect(c,x-40+i*23,y+14,6,5,ink,1);}
  for(let j=0;j<3;j++){const x=741+j*38,y=205+(j%2)*30;oval(c,x,y+2,7,2,'#8ab2b3');poly(c,[[x-2,y+1],[x,y-5],[x+2,y+1]],j===1?brick:green);}
 }else if(n===7){
  for(const [x,y] of [[315,155],[586,155]]){oval(c,x,y,10,10,rail);oval(c,x,y,8,8,cream);const ang=s.current.part==='flow'?-.6:-2.4;
   line(c,[[x,y],[x+6*Math.cos(ang),y+6*Math.sin(ang)]],brick,1.6);line(c,[[x,y+10],[x,y+16]],rail,2);}
  const testing=s.current.part==='test'&&s.p>.54&&s.p<.9;
  if(testing){line(c,[[79,151],[89,151],[97,143],[101,155],[109,139],[116,162],[129,144],[142,149]],'#9fdfb8',2);}
 }else if(n===8){
  // Bridge abutments and road-side insulation markers appear where each road crosses water.
  for(const [x,y] of [[568,160],[553,296]]){line(c,[[x-19,y-8],[x+14,y-13]],'#95a7a1',2);line(c,[[x-15,y+12],[x+18,y+7]],'#95a7a1',2);}
  for(let j=0;j<5;j++){crate(c,741+j*10,250+(j%2)*3,j%2?gold:'#b29a75',.65);}
  rect(c,110,161,13,12,'#b9c3b0',2);for(let j=0;j<3;j++)line(c,[[113,163+j*3],[120,163+j*3]],'#7f958d',1);
 }else if(n===9){
  for(const x of [155,480]){line(c,[[x,258],[x,133]],'#7c9187',2);line(c,[[x+9,258],[x+9,133]],'#7c9187',2);
   for(let j=0;j<9;j++)line(c,[[x,141+j*14],[x+9,141+j*14]],'#80958a',1.6);}
  for(const x of [283,597]){oval(c,x,295,10,10,rail);oval(c,x,295,8,8,cream);const level=x<300?s.x[0]:s.x[1],ang=-2.7+2.4*level/7;line(c,[[x,295],[x+6*Math.cos(ang),295+6*Math.sin(ang)]],brick,1.6);}
 }else if(n===10){
  for(let j=0;j<8;j++)line(c,[[65+j*16,247],[73+j*16,247]],'#3d5d60',1.6);
  for(let j=0;j<3;j++){const x=361+j*59;line(c,[[x-4,225],[x-4,229],[x+10,229]],'#a68f59',1);}
  for(const [x,y] of [[321,163],[515,163],[321,254],[515,254]]){oval(c,x,y,2.2,2.2,ink);}
 }
}
const modelCache=new WeakMap();
for(const key of Object.keys(specs)){
 const n=Number(key),spec=specs[n],id='S'+(4000+n);
 const frame=(d,i,f)=>{
  if(!modelCache.has(d))modelCache.set(d,models[n](d));
  return modelCache.get(d)(i,clamp(f));
 };
 window.ORTOPIA_LABS[id]={...spec,batch:null,compareAtProgress:false,duration:n===2?37:29,
  views:[t('跟随关键作业','Follow the operation'),t('场景全景','Panorama of the scene')],
  frame,draw(canvas,s,d,choice,f,view){
   const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;if(!w||!h)return;
   c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle='#e4e8d9';c.fillRect(0,0,w,h);
   const scale=Math.min(w/900,h/410);c.translate((w-900*scale)/2,(h-410*scale)/2);c.scale(scale,scale);
   const render=artwork[n];c.save();c.beginPath();c.rect(0,0,900,378);c.clip();
   let info;
   if(view===0){
    // Render the current frame once and use its own position even on a large seek.
    const plane=canvas._ortopiaFollowBuffer||(canvas._ortopiaFollowBuffer=document.createElement('canvas'));
    const bw=Math.max(1,Math.ceil(900*scale)),bh=Math.max(1,Math.ceil(378*scale));
    if(plane.width!==bw||plane.height!==bh){plane.width=bw;plane.height=bh;}
    const scene=plane.getContext('2d');scene.setTransform(bw/900,0,0,bh/378,0,0);
    info=render(scene,s,d);detail(scene,n,s,d);
    const cx=Math.max(348,Math.min(552,info.focus[0])),cy=Math.max(148,Math.min(230,info.focus[1]));
    c.translate(450,189);c.scale(1.3,1.3);c.translate(-cx,-cy);c.drawImage(plane,0,0,900,378);
   }else{info=render(c,s,d);detail(c,n,s,d);}
   c.restore();guide(c,info.caption);c.restore();
  }
 };
}
})();
