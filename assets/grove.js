/* The tree is modelled in a 1000-unit square elevation, +Z towards the clearing.
   Each station gives x, y, depth and radius. The same paths drive the branch
   meshes, sap trails, camera targets and keyboard-accessible landmarks. */
(function () {
 'use strict';
 const limbs = {
  bole:[[465,827,-10,126],[477,714,0,154],[499,577,18,131],[527,484,5,113],[508,339,0,94],[462,244,-14,68],[387,176,-40,48],[420,106,-53,26],[374,48,-65,6]],
  jarvis:[[492,344,4,75],[438,268,12,48],[389,232,18,32],[301,217,32,24],[231,215,46,16],[151,182,55,9],[83,162,68,2]],
  aether:[[456,289,-21,61],[503,229,-12,43],[572,195,-4,30],[625,200,9,19],[685,135,22,13],[762,116,32,4]],
  sentinel:[[496,472,2,71],[417,435,15,45],[344,398,29,31],[286,407,42,22],[204,448,57,17],[145,444,63,10],[58,487,76,3]],
  aerosense:[[487,557,4,76],[593,494,17,46],[679,489,27,37],[743,465,49,33],[805,494,66,24],[870,470,73,18],[930,406,86,10],[946,340,78,4]],
  urbanreality:[[463,504,42,55],[550,472,56,40],[620,431,64,34],[659,351,79,22],[741,302,76,14],[818,268,74,4]],
  musicos:[[459,473,0,46],[351,503,12,40],[282,559,30,26],[206,570,38,19],[143,615,56,9],[81,622,52,1]],
  studentmgmt:[[507,618,-10,125],[426,696,21,91],[344,765,33,65],[234,814,67,42],[148,856,91,26],[67,899,98,6]],
  dsa:[[510,605,-24,101],[569,674,19,87],[646,723,33,68],[710,773,65,49],[795,805,84,34],[855,861,89,23],[951,892,106,5]],
  heart:[[538,467,51,62],[494,580,92,72],[421,701,111,64],[370,776,142,44],[282,838,171,28],[233,945,189,9]],
  base:[[454,672,51,88],[541,730,97,73],[593,811,125,51],[641,873,161,35],[729,902,184,22],[838,942,202,7]],
  rock:[[11,977,0,12],[169,942,41,94],[354,932,56,84],[532,969,59,102],[735,925,53,100],[870,942,24,73],[995,967,0,7]]
 };
 // Distinct horizontal shelves leave windows of sky between the major forks.
 const crowns = [
  [147,118,-106,161,136,55],[385,78,-42,234,89,128],[286,117,-55,158,93,95],[485,99,-87,171,103,101],
  [653,128,-60,166,76,118],[551,175,-111,186,100,97],[174,182,-13,177,81,95],
  [291,187,25,111,63,64],[176,274,-66,155,71,102],[112,394,0,160,105,92],
  [321,409,-36,116,59,51],[274,351,-9,125,56,94],[381,339,-106,146,89,90],[216,526,-28,166,70,72],
  [128,581,16,124,105,54],[622,300,91,232,64,86],[802,260,6,199,100,133],
  [916,351,-11,90,95,78],[728,345,31,159,72,69],[671,528,-48,216,80,64],
  [701,382,-87,234,140,92],[404,410,-106,170,156,100],[467,541,-86,196,150,85],
  [149,637,-16,53,94,40],[289,640,8,50,117,45],[725,569,-35,37,67,34],[994,445,-18,105,98,78],
  [425,774,-84,194,107,82],[261,870,-56,183,84,96],[738,879,-33,175,91,96]
 ];
 const anchors = {jarvis: [4,1],aether:[4,1],sentinel:[4,1],aerosense:[4,1],musicos:[3,1],urbanreality:[3,1],studentmgmt:[3,1],dsa:[4,1],trunk:['heart',1],roots:['base',3]};
 const stations = {};
 for(const [key,[i,j]] of Object.entries(anchors)){
  const [x,y,z,r]=typeof i==='number'?limbs[key][i]:limbs[i][j];
  stations[key]=[x,y,z+r];
 }
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
 function sample(path,u) {
  const t=clamp(u)*(path.length-1), k=Math.min(path.length-2,Math.floor(t)), f=t-k;
  return path[k].map((b,i)=>{
   const a=path[Math.max(k-1,0)][i], c=path[k+1][i],d=path[Math.min(k+2,path.length-1)][i];
   return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  });
 }
 function model(lite) {
  const points=[], faces=[];
  const {sin,cos,PI}=Math;
  function shell(rows,cols,place) {
   let n=points.length/3;
   for(let y=0;y<=rows;y++){
    for(let x=0;x<=cols;x++,n++){
     points.push(...place(y/rows,x*2*PI/cols));
     if(x&&y) faces.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1);
    }
   }
  }
  Object.values(limbs).forEach((path,id)=>{
   const trunk=id===0||id>6;
   shell((path.length-1)*(lite?6:12),trunk?(lite?32:60):(lite?18:36),(t,a)=>{
    const [x,y,z,r]=sample(path,t), before=sample(path,t-.002),after=sample(path,t+.002);
    const angle=Math.atan2(after[1]-before[1],after[0]-before[0]);
    const grain=a+1.8*t+.12*sin(17*t+id);
    const radius=r*(1+.074*sin(grain*7)+.04*sin(grain*13+2*sin(t*8))+.022*sin(grain*23+t*16));
    return [x-sin(angle)*radius*cos(a),y+cos(angle)*radius*cos(a),z+sin(a)*radius];
   });
  });
  crowns.forEach(([x,y,z,w,h,d],i)=>{
   shell(lite?14:26,lite?28:48,(t,a)=>{
    const b=PI*(t-.5),p=cos(b)*cos(a),q=sin(b),r=cos(b)*sin(a);
    const s=1+.056*sin(8*p+i)*cos(q*11)*sin(r*6+i)+.022*sin(q*20+13*p+i);
    return [x+w*s*p,y+h*q*s+sin(i*6)*p*14,z+d*r*s];
   });
  });
  return {vertices:new Float32Array(points),indices:new Uint32Array(faces)};
 }
 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 position;
 uniform vec4 pose;
 uniform vec4 lens;
 uniform vec2 viewport;
 out vec2 uv;
 out vec3 wp;
 void main(){
  vec3 p=position-pose.xyz;
  float c=cos(pose.w), s=sin(pose.w), a=cos(lens.x), b=sin(lens.x);
  float z=s*p.x+c*p.z;
  vec3 eye=vec3(c*p.x-s*p.z,a*p.y-b*z,b*p.y+a*z);
  vec2 pixel=lens.yz+eye.xy*lens.w;
  gl_Position=vec4(pixel/viewport*vec2(2.,-2.)+vec2(-1.,1.),-eye.z/1600.,1.);
  uv=position.xy*.001;
  wp=position;
 }`;
 const fragment=`#version 300 es
 precision highp float;
 uniform sampler2D paint;
 uniform float time;
 uniform vec3 light;
 in vec2 uv;
 in vec3 wp;
 out vec4 color;
 void main(){
   vec4 tex=texture(paint,uv);
   if(tex.a<.045||any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1)))) discard;
   vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
   if(n.z<0.) n=-n;
   float key=max(0.,dot(n,normalize(vec3(-.65,-.68,.4))));
   float crest=smoothstep(.013,.19,tex.r-tex.b)*smoothstep(.095,.44,tex.r);
   float sap=pow(.5+.5*cos(uv.y*19.+uv.x*8.+time*.74),5.)*crest;
   float local=exp(-length(wp.xy-light.xy)/74.)*light.z;
   vec3 rgb=tex.rgb*vec3(.92,1.,1.06)*(.86+key*.23);
   rgb+=vec3(.025,.09,.103)*key*key+vec3(.42,.24,.05)*sap;
   rgb+=vec3(.67,.36,.09)*local*(.26+tex.r);
   rgb=mix(rgb,vec3(.03,.18,.24),smoothstep(10.,190.,-wp.z)*.54);
   color=vec4(rgb,tex.a*(1.-smoothstep(.935,1.,uv.y)));
 }`;
 function renderer(canvas,texture) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl) return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(program,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const lite=innerWidth<720||(navigator.hardwareConcurrency||8)<=4;
  const {vertices,indices}=model(lite);
  for(const [target,data] of [[gl.ARRAY_BUFFER,vertices],[gl.ELEMENT_ARRAY_BUFFER,indices]]){
   gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.enable(gl.DEPTH_TEST);
  const [pose,lens,viewport,time,light]=['pose','lens','viewport','time','light'].map(k=>gl.getUniformLocation(program,k));
  return (view,t,highlight)=>{
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform4fv(pose,view.slice(0,4));gl.uniform4fv(lens,view.slice(4));
   gl.uniform2f(viewport,canvas.clientWidth||innerWidth,canvas.clientHeight||innerHeight);gl.uniform1f(time,t);gl.uniform3fv(light,highlight);
   gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0);
  };
 }
 function project([x,y,z],[tx,ty,tz,yaw,pitch,cx,cy,scale]){
  x-=tx;y-=ty;z-=tz;
  return [cx+(Math.cos(yaw)*x-Math.sin(yaw)*z)*scale,cy+(Math.cos(pitch)*y-Math.sin(pitch)*(Math.sin(yaw)*x+Math.cos(yaw)*z))*scale];
 }
 window.Grove={limbs,anchors,stations,model,vertex,fragment,renderer,project,sample,clamp};
})();
