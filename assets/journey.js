/* Native scroll remains the timeline. Camera stops are measured from content,
   including changes to the workshop, type metrics and expanded notes. */
window.createJourney = function createJourney(prefs) {
 'use strict';
 const {stations,limbs,anchors,sample,clamp,project}=Grove;
 const byId=id=>document.getElementById(id);
 const tree=byId('t3'), spark=byId('spark'), still=byId('still'), ctx=spark.getContext('2d');
 const hero=byId('top'), stage=byId('world'), vale=byId('vale'), shade=byId('shade');
 const rail=[...document.querySelectorAll('#jrail a')];
 let w,h,small,stops,marks,nodes,render,view,selected,branches,start=0,drag,turn=0,tilt=0;
 let raf,last=0,quality=1,slow=0,px=-500,py=-500,changed=true;
 const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
 const ease=x=>x*x*(3-2*x);
 const visible=()=>prefs.tree&&!document.hidden;
 const animate=()=>prefs.motion&&prefs.core;
 const request=()=>{if(!raf&&!document.hidden)raf=requestAnimationFrame(frame);};
 function fallback(){
  render=null;tree.hidden=true;still.hidden=false;
  hero.classList.add('flat');request();
 }
 function init(){
  if(!still.naturalWidth)return fallback();
  try{render=Grove.renderer(tree,still);}catch(e){console.warn('Using the still tree',e);}
  if(!render)return fallback();
  changed=true;
  hero.classList.remove('flat');tree.hidden=false;request();
 }
 tree.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
 tree.addEventListener('webglcontextrestored',init);
 if(still.complete&&still.naturalWidth)init();
 else{
  still.addEventListener('load',init,{once:true});
  still.addEventListener('error',()=>{fallback();hero.classList.add('no-art');},{once:true});
 }

 function size(){
  const dpr=Math.min(devicePixelRatio||1,small?1.6:1.4,Math.sqrt(2600000/(w*h)))*quality;
  for(const c of [spark,tree]){
   if(c.width!==Math.round(w*dpr))c.width=Math.round(w*dpr);
   if(c.height!==Math.round(h*dpr))c.height=Math.round(h*dpr);
  }
  ctx?.setTransform(dpr,0,0,dpr,0,0);
 }
 function refresh(){
  w=document.documentElement.clientWidth||innerWidth;h=innerHeight;small=innerWidth<760;size();
  const H=hero.offsetHeight,dim=small?Math.min(w*1.07,H*.485):Math.min(w*.632,H*.922);
  const base=[500,500,60,0,0,small?w*.5:w*.683,small?H*.325:H*.529,dim/1000];
  nodes=[...stage.querySelectorAll('[data-node]')];
  const at=el=>el.getBoundingClientRect().top+scrollY;
  marks=rail.map(a=>at(byId(a.hash.slice(1))));
  stops=[[0,base]];
  function stop(y,x,v,yaw,pitch,zoom){
   const s=Math.min(w*(small?1.4:.92),h*1.46)/1000*zoom;
   stops.push([y,[x,v,70,yaw,pitch,small?w*.54:w*.875,small?h*.31:h*.465,s]]);
  }
  // On a short screen let the full introduction clear before zooming.
  if(H>h)stops.push([H-h,[...base.slice(0,6),base[6]-(H-h),base[7]]]);
  stop(H-h*.38,430,155,-.07,-.04,.86);
  stop(at(byId('work')),442,204,-.11,-.055,.98);
  branches=[];
  for(const el of document.querySelectorAll('[data-project]')){
   const p=stations[el.dataset.project];if(!p)continue;
   const side=p[0]<500?-1:1,y=at(el)-h*.12;
   branches.push({id:el.dataset.project,y,height:el.offsetHeight});
   stop(y,p[0]-side*48,p[1]+18,side*.17,-.042,1.16);
   stop(y+el.offsetHeight*.45,p[0]-side*75,p[1]+40,side*.21,-.025,1.19);
  }
  const route=[
   ['more',544,460,.055,-.01,.95],['now',372,503,-.15,.035,1.22],
   ['github',593,542,.11,.045,1.06],['about',486,597,.21,.06,1.24],
   ['timeline',490,675,-.19,.034,1.32],['workshop',387,743,-.21,.02,1.21],
   ['terminal',532,790,.03,-.05,1.25],['expertise',669,812,.2,-.03,1.29],
   ['personal',464,853,-.1,.06,1.13],['contact',578,821,-.21,.04,.88]
  ];
  for(const [id,...values] of route)stop(at(byId(id)),...values);
  stops.sort((a,b)=>a[0]-b[0]);
  guide(scrollY);changed=true;request();
 }
 function destination(y){
  const i=stops.findIndex(k=>k[0]>y);
  let target;
  if(selected){
   const [x,v,z]=stations[selected];
   target=[x,v,z,x<500?-.135:.135,.035,w*(small ? .5 : .68),h*(small ? .193 : .465),Math.min(w*(small?1.55:1.16),h*1.56)/1000];
  }else if(!prefs.motion||y<=0)target=stops[0][1].slice();
  else if(i<0)target=stops.at(-1)[1].slice();
  else{
   const [a,A]=stops[i-1],[b,B]=stops[i];
   target=mix(A,B,ease(clamp((y-a)/(b-a))));
  }
  const influence=selected?0:1-ease(clamp(y/(h*.64)));
  target[3]+=turn*influence;target[4]+=tilt*influence;
  if(!render){target[3]=0;target[4]=0;}
  return target;
 }
 function guide(y){
  const active=marks.reduce((a,b,i)=>b<=y+h*.38?i:a,0);
  rail.forEach((el,i)=>i===active?el.setAttribute('aria-current','location'):el.removeAttribute('aria-current'));
  byId('return').classList.toggle('shown',y>h*.55);
  const fade=clamp(1-y/(h*.27));
  stage.style.opacity=fade;
  stage.inert=!fade||!prefs.tree;
 }
 const seeds=Array.from({length:64},(_,i)=>[Math.sin(i*387.08)*.5+.5,(i*.618)%1,1+i%5*.23]);
 function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 function branchPoint(id,fraction){
  const path=limbs[id];
  const [x,y,z,r]=sample(path,fraction*anchors[id][0]/(path.length-1));
  return [x,y,z+r];
 }
 function trace(id,progress,bolt){
  let end;
  ctx.save();ctx.beginPath();
  for(let i=0;i<=48;i++){
   end=project(branchPoint(id,i/48*progress),view);
   ctx.lineTo(end[0],end[1]+Math.sin(i*12.9)*Math.cos(i*9.1)*(bolt?7:2));
  }
  ctx.lineWidth=bolt?1:1.8;
  ctx.strokeStyle=bolt?'#92eeff':'#ffe6a4';
  ctx.shadowColor=bolt?'#4dcaff':'#ffae32';ctx.shadowBlur=8;ctx.stroke();
  if(!bolt)glow(...end,34,'#ffda80');
  ctx.restore();
 }
 function magic(t,phase){
  if(!ctx)return;
  ctx.clearRect(0,0,w,h);ctx.save();
  if(animate()){
   for(const [u,v,r] of seeds.slice(0,small?30:64)){
    const x=u*w+15*Math.cos(v*76+t*.26),y=((v+1-t*.007*r%1)%1)*h;
    const near=clamp(1-Math.hypot(px-x,py-y)/165);
    ctx.globalAlpha=.42+.28*Math.sin(t*.78+u*82)+near*.28;
    const X=x+(x-px)*near*.46,Y=y+(y-py)*near*.46;
    glow(X,Y,6+near*10,u>.43?'#ffce77':'#79efd8');
    ctx.fillStyle='#fff6ca';ctx.beginPath();ctx.arc(X,Y,r*.62+near,0,Math.PI*2);ctx.fill();
   }
   if(!selected&&t%17<1.7){
    ctx.globalAlpha=.42*Math.sin(Math.PI*(t%17)/1.7);
    trace(['jarvis','aerosense','dsa','sentinel','studentmgmt'][Math.floor(t/17)%5],clamp(t%17),true);
   }
  }
  if(prefs.core){
   const [x,y]=project([487,677,147],view);
   ctx.translate(x,y);ctx.scale(view[7],view[7]);
   ctx.globalAlpha=.54+.18*Math.cos(t);
   ctx.lineWidth=1.5;ctx.strokeStyle='#ffda8a';ctx.shadowColor='#ffb146';ctx.shadowBlur=5;
   ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(0,18);ctx.moveTo(-7,-8);ctx.lineTo(0,-2);ctx.lineTo(7,-8);
   ctx.moveTo(0,0);ctx.lineTo(-6,7);ctx.lineTo(0,14);ctx.lineTo(6,7);ctx.closePath();ctx.stroke();
  }
  ctx.restore();
  if(selected){
   ctx.globalAlpha=.72;trace(selected,ease(phase),false);ctx.globalAlpha=1;
   const [x,y]=project(stations[selected],view);
   ctx.beginPath();ctx.arc(x,y,13+Math.sin(phase*Math.PI)*20,0,2*Math.PI);
   ctx.strokeStyle='#ffe9b1';ctx.stroke();
  }
 }
 function frame(ms){
  raf=0;
  if(document.hidden)return;
  const dt=ms-last;
  if(!changed&&dt<32&&animate()&&(!selected||ms-start>1250)){request();return;}
  if(changed)guide(scrollY);
  if(!visible())return;
  const target=destination(Math.max(scrollY,0));
  const factor=prefs.motion?(1-Math.exp(-Math.min(64,dt)/(selected?155:95))):1;
  const moving=view&&target.some((v,i)=>Math.abs(v-view[i])>([3,4,7].includes(i) ? .0002 : .14));
  view=moving?mix(view,target,factor):target;
  if(render&&dt>66&&dt<220&&quality>.69&&++slow>24){quality*=.82;slow=0;size();}
  last=ms;
  const [x,y,,yaw,,cx,cy,s]=view,t=animate()?ms*.001:0;
  const phase=prefs.motion?clamp((ms-start)/1250):1;
  if(render){
   try{
    let light=[0,0,0];
    if(selected){
     const [u,v]=branchPoint(selected,ease(phase));
     light=[u,v,.72+.44*Math.sin(phase*Math.PI)];
    }else if(prefs.motion){
     const current=branches.find(b=>scrollY>=b.y&&scrollY<b.y+b.height);
     if(current){
      const progress=(scrollY-current.y)/current.height;
      light=[...stations[current.id].slice(0,2),.55*Math.sin(progress*Math.PI)];
     }
    }
    render(view,t,light);
    still.hidden=true;
   }catch(e){fallback();}
  }
  if(!render){
   still.style.width=1000*s+'px';
   still.style.transform='translate('+(cx-x*s)+'px,'+(cy-y*s)+'px)';
  }
  if(changed||moving){
   vale.style.transform='translate('+(-yaw*10)+'%,'+((500-y)*.006)+'%)';
   const root=project([500,935,80],view);
   shade.style.transform='translate('+root[0]+'px,'+root[1]+'px) scale('+s+')';
   if(!stage.inert&&!selected)for(const el of nodes){
    const p=stations[el.dataset.node];if(!p)continue;
    const [u,v]=project(p,view);
    el.style.left=u+'px';el.style.top=v+scrollY+'px';
   }
  }
  magic(t,phase);changed=false;
  if((moving&&prefs.motion)||animate()||(selected&&phase<1))request();
 }
 function invalidate(){changed=true;request();}
 hero.addEventListener('pointerdown',e=>{
  if(!render||!prefs.tree||!e.isPrimary||e.button!==0||e.target.closest('a,button,.hleft'))return;
  drag=[e.clientX,e.clientY,turn,tilt];hero.setPointerCapture(e.pointerId);
 });
 addEventListener('pointermove',e=>{
  px=e.clientX;py=e.clientY;
  if(!drag||!e.isPrimary)return;
  turn=clamp(drag[2]+(px-drag[0])/w*.96,-.22,.22);
  tilt=clamp(drag[3]-(py-drag[1])/h*.28,-.075,.075);invalidate();
 },{passive:true});
 hero.addEventListener('lostpointercapture',()=>{drag=null;});
 document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-turn],a[href="#top"]');
  if(!btn)return;
  const dir=Number(btn.dataset.turn)||0;
  turn=dir?clamp(turn+dir*.11,-.22,.22):0;
  if(!dir)tilt=0;
  invalidate();
 });
 addEventListener('scroll',invalidate,{passive:true});
 addEventListener('resize',refresh);
 document.addEventListener('visibilitychange',invalidate);
 if(window.ResizeObserver){
  const observer=new ResizeObserver(refresh);
  for(const el of document.querySelectorAll('main>section,[data-project]'))observer.observe(el);
 }
 return {refresh,select(id){selected=Object.hasOwn(anchors,id)&&limbs[id]?id:null;start=performance.now();invalidate();}};
};
