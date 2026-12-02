/* P0524: operating floor for four incoming call classes and four skill pools.
   Colored circuits show the activity allocation recorded by the dispatcher. */
(() => {
'use strict';
const english = document.documentElement.lang.startsWith('en');
const tr = (zh, en) => english ? en : zh;
const ink = '#213d43', wall = '#b4c7c5', jade = '#347266', clay = '#ad663b';
const colors = ['#477b83','#b97139','#7067a1','#47794e'];
const letters = ['A','B','C','D'];
const fmt = n => Number(n).toLocaleString(english?'en':'zh-CN',{maximumFractionDigits:2});
const clamp = n => Math.max(0,Math.min(1,n));
function rectangle(c,x,y,w,h,fill,r=0) {
 c.fillStyle=fill;
 if(!r){c.fillRect(x,y,w,h);return;}
 c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function line(c,points,color,width=1) {
 c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();
 points.forEach(([x,y],i)=>{if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.stroke();
}
function oval(c,x,y,rx,ry,fill) {
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function text(c,s,x,y,size,color=ink,align='left',weight=550,maxWidth) {
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
 c.font=weight+' '+size+'px system-ui,"Microsoft YaHei",sans-serif';
 c.fillText(s,x,y,maxWidth);
}
// Headset operator at a dispatch console. Console ring is busy fraction, not a headcount.
function consoleDesk(c,x,y,k,load,pool) {
 c.save();c.translate(x,y);c.scale(k,k);
 oval(c,9,17,46,5,'#b0b7a6');
 rectangle(c,-18,-10,19,26,'#718b88',6);
 line(c,[[-5,14],[-10,24],[-16,25]],ink,4);line(c,[[-1,15],[3,24],[10,24]],ink,4);
 rectangle(c,-13,-12,20,22,load>0?colors[pool]:'#9caeab',7);
 oval(c,-3,-20,8,10,'#bf9273');oval(c,-5,-25,8,6,'#4e4841');
 c.strokeStyle='#233c40';c.lineWidth=2;c.beginPath();c.arc(-3,-20,9,Math.PI,2*Math.PI);c.stroke();
 rectangle(c,2,-20,5,7,ink,2);line(c,[[6,-15],[10,-12],[5,-11]],ink,1.5);
 line(c,[[2,-6],[11,0],[21,-1]],'#bb9276',4);
 rectangle(c,9,5,39,4,'#7a694e');rectangle(c,12,9,4,14,'#737f76');rectangle(c,41,9,4,14,'#737f76');
 rectangle(c,21,-13,25,17,'#354d51',2);rectangle(c,23,-11,20,11,load>0?'#91cec2':'#9faead');
 rectangle(c,31,4,5,2,'#4c5956');line(c,[[31,2],[31,4]],'#465658',3);
 c.restore();
}
function drawFloor(c,w,small) {
 rectangle(c,0,0,w,610,'#e4e4d7');
 rectangle(c,0,0,w,106,wall);
 for(let x=25;x<w;x+=112){
  rectangle(c,x,19,100,62,'#879f9f');rectangle(c,x+2,21,96,58,'#d0dfd8');
  rectangle(c,x+10,59,13,20,'#b8c9c3');rectangle(c,x+24,50,20,29,'#c0cec7');
  rectangle(c,x+49,21,3,58,'#91aaa8');
 }
 rectangle(c,0,86,w,15,'#a1b4ad');
 for(let y=112;y<508;y+=48)line(c,[[0,y],[w,y]],'#d1d6c8');
 for(let x=-70;x<w+110;x+=89)line(c,[[x+100,101],[x,506]],'#d7dacd');
 rectangle(c,0,500,w,110,'#eae7d9');
 rectangle(c,0,501,w,3,'#c7cbbd');
 const xL=small?18:47,xR=small?w*.52:700;
 text(c,tr('来电队列','Incoming queues'),xL,121,small?18:23);
 text(c,tr('技能坐席组','Agent pools'),xR+4,121,small?18:23);
 text(c,tr('占用 / 排班','Busy / staffed'),w-(small?17:43),121,small?13:17,ink,'right');
}
function connectors(c,rowY,left,right,edges,alloc,t) {
 edges.forEach(([a,b],i)=>{
  const x1=left,x2=right, y1=rowY(a),y2=rowY(b);
  const active=alloc[i]>0.00001,mid=(x1+x2)/2;
  c.beginPath();c.moveTo(x1,y1);c.bezierCurveTo(mid,y1,mid,y2,x2,y2);
  c.lineWidth=active?2+Math.min(4,Math.sqrt(alloc[i])/2):1.4;c.strokeStyle=active?colors[a]:'#b6bdb0';
  c.setLineDash(active?[]:[4,4]);c.stroke();c.setLineDash([]);
  if(active){
   const u=(t*.055+i*.17)%1,v=1-u;
   const x=v**3*x1+3*u*v*mid+u**3*x2;
   const y=(v**3+3*v*v*u)*y1+(3*v*u*u+u**3)*y2;
   oval(c,x,y,3.9,3.9,'#f6edcd');oval(c,x,y,2.2,2.2,colors[a]);
  }
 });
}
function meter(c,x,y,width,fraction,color) {
 rectangle(c,x,y,width,5,'#d0d5c9',2);
 if(fraction>0)rectangle(c,x,y,Math.max(1,width*clamp(fraction)),5,color,2);
}
function drawRoom(c,w,small,s) {
 const {queues,allocated,edges,capacities,minute}=s;
 const xL=small?16:46, widthL=small?w*.34:348;
 const xR=small?w*.55:696,widthR=w-xR-(small?16:42);
 const rowY=i=>177+i*83;
 drawFloor(c,w,small);
 rectangle(c,xL,30,small?210:315,45,'#304e52',3);
 text(c,tr('呼叫调度中心','Call dispatch floor'),xL+15,52,small?19:26,'#f8f0d9');
 rectangle(c,w-(small?122:175),32,small?106:132,39,'#304e52',4);
 text(c,'t = '+fmt(minute),w-(small?70:109),52,small?17:20,'#ebdfb8','center',640);
 connectors(c,rowY,xL+widthL,xR,edges,allocated,s.flowTime);
 for(let i=0;i<queues.length;i++){
  const cy=rowY(i),q=queues[i];
  rectangle(c,xL+2,cy-22,widthL,61,'#b9baab',7);
  rectangle(c,xL,cy-26,widthL,61,'#f7f3e6',7);
  rectangle(c,xL,cy-19,5,45,colors[i],2);
  text(c,tr('业务 ','Class ')+letters[i],xL+13,cy-5,small?16:19,colors[i]);
  text(c,fmt(q),xL+widthL-12,cy-4,small?19:24,ink,'right',680);
  meter(c,xL+13,cy+17,widthL-26,q/s.queueMax,colors[i]);
  const poolLoad=allocated.reduce((sum,n,j)=>sum+(edges[j][1]===i?n:0),0);
  const frac=capacities[i]?poolLoad/capacities[i]:0;
  rectangle(c,xR+1,cy-21,widthR,61,'#b7b8aa',7);
  rectangle(c,xR,cy-26,widthR,61,'#f4f0e2',7);
  if(!small){
   const agents=3;
   for(let j=0;j<agents;j++)consoleDesk(c,xR+40+j*75,cy+5,.85,frac>j/agents,i);
  }else consoleDesk(c,xR+20,cy+5,.61,poolLoad,i);
  const xText=small?xR+56:xR+272;
  text(c,tr('坐席组 ','Pool ')+(i+1),xText,cy-9,small?16:19,ink);
  text(c,fmt(poolLoad)+' / '+fmt(capacities[i]),xText,cy+11,small?14:17,jade);
  meter(c,xText,cy+26,xR+widthR-xText-12,frac,jade);
 }
 // Both totals update on the same simulation clock as queue and activity allocation.
 const panels=[
   [tr('已接完','Completed calls'),s.completed,jade],
   [tr('已弃呼','Abandoned calls'),s.abandoned,clay]
 ];
 panels.forEach(([name,total,color],i)=>{
  const x=small?17+i*(w/2-4):46+i*304;
  text(c,name,x,536,small?17:18,ink);text(c,fmt(total),x,575,30,color,'left',700);
 });
 if(!small){
  const x0=714,w0=w-x0-57,y=561;
  text(c,tr('班次进度','Shift progress'),x0,534,18,ink);
  meter(c,x0,y,w0,minute/s.horizon,jade);
  text(c,'0',x0,y+23,14,ink,'left');text(c,'t = '+fmt(s.horizon),x0+w0,y+23,14,ink,'right');
 }
}

function paint(canvas,state,view){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const compact=w/h<1.35,logicalWidth=compact?600:1200;
 const scale=view?Math.min(w/logicalWidth,h/610):Math.min(w/(compact?415:820),h/397);
 const pool=state.queues.indexOf(Math.max(...state.queues));
 const centerX=view?logicalWidth/2:logicalWidth*.28;
 const centerY=view?305:177+pool*83;
 const offset=(viewport,total,center)=>viewport>=total*scale?(viewport-total*scale)/2:Math.max(viewport-total*scale,Math.min(0,viewport/2-center*scale));
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#e6e5d8';c.fillRect(0,0,w,h);
 c.setTransform(scale,0,0,scale,offset(w,logicalWidth,centerX),offset(h,610,centerY));
 drawRoom(c,logicalWidth,compact,state);
}
function register(){
 const p=window.ORTOPIA_FIELD_CASES?.P0524;
 if(!p?.lab?.staff)return;
 const d=p.lab,staff=d.staff;
 const horizon=staff.frames[0].at(-1)[0];
 const queueMax=Math.max(1,...staff.frames.flatMap(run=>run.flatMap(frame=>frame[1])));
 function inspect(data,choice,fraction){
  const frames=data.staff.frames[choice],index=Math.min(frames.length-1,Math.floor(fraction*(frames.length-1)+1e-9));
  const [minute,queues,allocated,[completed,abandoned]]=frames[index];
  const row=data.runs[choice][index];
  return {minute,queues,allocated,completed,abandoned,queueMax,horizon,
    edges:data.staff.activities,capacities:data.staff.capacities[choice],flowTime:fraction*horizon,
    clock:'t = '+fmt(minute)+' / '+fmt(horizon),
    metrics:data.labels.map((label,i)=>[label,row[4+i]])};
 }
 return {title:p.title,batch:null,action:tr('在同一需求路径上比较排班与调度策略','Compare staffing and dispatch policies on the same demand path'),
  scope:d.notes,choices:d.cases,compareAtProgress:true,
  views:[tr('聚焦积压队列','Focus on the busiest queue'),tr('场景全景','Panorama of the scene')],
  duration:48,
  chapters:(data,choice)=>data.staff.frames[choice].flatMap((frame,i)=>i%5===0?[{label:'t = '+fmt(frame[0]),at:frame[0]/horizon}]:[]),
  draw:(canvas,state,data,choice,fraction,view)=>paint(canvas,state,view),
  frame:inspect};
}
Object.defineProperty(window.ORTOPIA_LABS,'P0524',{get:register});
})();
