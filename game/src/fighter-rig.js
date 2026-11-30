import { dressFighter } from './loadouts.js';
import { paintWeapon, paintAttackRibbon } from './weapon-art.js';
// A 240-unit human rig with a 32-unit head: 7.5 heads tall, independent of armor or hair.
// Two-bone limbs retain length in every pose; layered contour shading is applied per segment.
export const RIG_HEIGHT=240, HEAD_HEIGHT=32;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
function color(hex,factor){const v=parseInt(hex.slice(1),16);return '#'+[v>>16,(v>>8)&255,v&255].map(n=>Math.round(clamp(n*factor,0,255)).toString(16).padStart(2,'0')).join('');}
function path(c,fn,fill,stroke='#11172c',width=1.1){c.beginPath();fn(c);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function line(c,points,paint,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=paint;c.lineWidth=width;c.stroke();}
function oval(c,x,y,rx,ry,paint,stroke){path(c,p=>p.ellipse(x,y,rx,ry,0,0,TAU),paint,stroke,1);}
function metallic(c,x0,y0,x1,y1,base){const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,color(base,1.2));g.addColorStop(.26,base);g.addColorStop(.52,color(base,.65));g.addColorStop(.76,base);g.addColorStop(1,color(base,.72));return g;}
function shaped(c,fn,base,bounds,rim='#fff4c3'){
  // Single-pass cel material avoids a clip-mask allocation for every animated limb.
  const [x,y,w]=bounds,grad=c.createLinearGradient(x,y,x+w,y);
  grad.addColorStop(0,rim);grad.addColorStop(.075,color(base,1.18));grad.addColorStop(.2,base);grad.addColorStop(.53,base);grad.addColorStop(.54,color(base,.65));grad.addColorStop(1,color(base,.78));
  path(c,fn,grad,'#10152b',1.1);
}
function segment(c,a,b,r0,r1,base,{armor=false,rim='#fff4c3',seam=false}={}){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2;const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  c.save();c.translate(...a);c.rotate(angle);
  const fn=p=>{p.moveTo(-r0,0);p.bezierCurveTo(-r0*1.35,length*.28,-r1*1.2,length*.72,-r1,length);p.quadraticCurveTo(0,length+r1*.48,r1,length);p.bezierCurveTo(r1*1.2,length*.7,r0*1.2,length*.28,r0,0);p.quadraticCurveTo(0,-r0*.7,-r0,0);p.closePath();};
  shaped(c,fn,base,[-r0*1.4,-r0*.7,r0*2.8,length+r0],rim);
  line(c,[[-r0*.84,3],[-r0*.95,length*.34],[-r1*.78,length*.88]],rim+'b0',armor?1.6:.8);
  if(armor){line(c,[[-r0*.82,length*.24],[r0*.8,length*.25]],color(base,1.45),1);line(c,[[-r1*.85,length*.84],[r1*.85,length*.85]],'#13182e',2);}
  if(seam)line(c,[[r0*.15,7],[r1*.2,length-5]],color(base,.5),.8);
  c.restore();
}
export function solveLimb(root,target,upper,lower,bend=1){
  const dx=target[0]-root[0],dy=target[1]-root[1];const distance=clamp(Math.hypot(dx,dy),Math.abs(upper-lower)+.01,upper+lower-.01);
  const theta=Math.atan2(dy,dx)-bend*Math.acos(clamp((upper*upper+distance*distance-lower*lower)/(2*upper*distance),-1,1));
  const joint=[root[0]+Math.cos(theta)*upper,root[1]+Math.sin(theta)*upper];
  const endAngle=Math.atan2(target[1]-joint[1],target[0]-joint[0]);
  return [root,joint,[joint[0]+Math.cos(endAngle)*lower,joint[1]+Math.sin(endAngle)*lower]];
}

export function fighterPose(f,time){
  const a=f.attack;const stride=f.state==='walk'?Math.sin(time*13+f.side*Math.PI):0;
  const air=f.y>3;const crouch=f.low||f.state==='crouch';const sink=crouch?40:0;
  const breath=Math.sin(time*3.2+f.side)*1.4;
  const elapsed=a?a.frame-a.startup:0;
  const extension=a?elapsed<0?clamp((elapsed+4)/4,0,1):elapsed<a.active?1:Math.max(0,1-(elapsed-a.active)/Math.max(1,a.recovery)):0;
  const wind=a&&elapsed<0?Math.sin(a.frame/a.startup*Math.PI*.5):0;
  const id=a?.pose|| (a?.superMove?'super':a?.lift?'launcher':a?.level==='low'?'sweep':a?.projectile?'projectile':a?.kind==='heavy'?'slam':a?.kind==='throw'?'throw':a?'jab':'idle');
  const leftFoot=[-24-stride*23, -4-Math.max(0,stride)*17-(air?21:0)];
  const rightFoot=[29+stride*24,-4-Math.max(0,-stride)*17-(air?9:0)];
  let hand=[47+stride*13,-147];let rear=[-30-stride*9,-128];let lean=stride*.025;
  let hip=[0,-107+sink+breath],shoulderY=-185+sink+breath;
  if(f.state==='dash'){lean=.24;hand=[46,-156];rear=[-57,-162];leftFoot[0]=-49;rightFoot[0]=47;}
  if(air){leftFoot[0]=-32;rightFoot[0]=34;leftFoot[1]-=18;rightFoot[1]-=30;lean=-.06;rear=[-47,-159];}
  if(['guard','block','counter'].includes(f.state)){hand=[39,-189];rear=[14,-162];lean=-.06;}
  if(['hit','break'].includes(f.state)){hand=[55,-165];rear=[-47,-170];lean=-.19;}
  if(f.state==='victory'){hand=[28,-254];rear=[-32,-132];lean=-.04;}
  if(a){
    lean=-wind*.15+extension*.12;
    if(id==='jab'||id==='cross'||id==='hook'){
      hand=[mix(43-wind*24,id==='hook'?83:101,extension),mix(-158,id==='hook'?-178:-151,extension)];
      rear=[id==='cross'?9:-26,-158];if(id==='cross')lean+=extension*.08;
    }else if(id==='slam'){
      hand=[mix(10,89,extension),mix(-255,-117,extension)];rear=[mix(-20,55,extension),mix(-237,-124,extension)];lean=-wind*.21+extension*.25;hip[1]+=extension*6;
    }else if(id==='launcher'){
      hand=[mix(31,53,extension),mix(-133,-258,extension)];rear=[-25,-150];lean=-.2+extension*.14;rightFoot[1]-=24;
    }else if(id==='sweep'){
      hip[1]=-79;shoulderY=-151;rightFoot[0]=44+extension*66;rightFoot[1]=-9;leftFoot[0]=-35;hand=[45,-110];rear=[-45,-112];lean=-.23;
    }else if(id==='projectile'){
      // Lower into the cast so the palm meets the simulation's unchanged muzzle (84, -117).
      shoulderY+=21*extension;hip[1]+=10*extension;
      hand=[mix(26,76,extension),mix(-156,-113,extension)];rear=[mix(-11,41,extension),mix(-150,-129,extension)];lean=-wind*.1+extension*.1;
    }else if(id==='super'){
      hand=[mix(26,101,extension),mix(-196,-171,extension)];rear=[-31,-152];lean=extension*.15;
    }else if(id==='throw'){
      hand=[90,-153];rear=[59,-168];lean=.18;
    }else if(id==='counter'){
      hand=[35,-184];rear=[5,-159];lean=-.14;
    }else {hand=[mix(33,99,extension),mix(-146,-158,extension)];rear=[-46,-166];lean=.22;}
    const settle=elapsed<-4?clamp(a.frame/Math.max(1,a.startup-4),0,1):elapsed>=a.active?extension:1;
    hand=[mix(47,hand[0],settle),mix(-147,hand[1],settle)];rear=[mix(-30,rear[0],settle),mix(-128,rear[1],settle)];lean*=settle;
  }
  const broad=f.spec.id==='brine'?1.34:f.spec.id==='luma'?.87:1;
  const leftHip=[hip[0]-11*broad,hip[1]],rightHip=[hip[0]+11*broad,hip[1]];
  const frontShoulder=[24*broad,shoulderY],backShoulder=[-23*broad,shoulderY+3];
  return {hip,shoulderY,broad,lean,id,extension,wind,stride,
    leftLeg:solveLimb(leftHip,leftFoot,54,57,1),rightLeg:solveLimb(rightHip,rightFoot,54,57,1),
    frontArm:solveLimb(frontShoulder,hand,43,39,-1),backArm:solveLimb(backShoulder,rear,43,39,1)};
}

export function makeCloth(){return Array.from({length:9},(_,i)=>({x:-16-i*10,y:-198+i*3,px:-16-i*10,py:-198+i*3}));}
export function stepCloth(f,tick){
  if(!f.cloth)f.cloth=makeCloth();const points=f.cloth;const anchor={x:-16,y:-198};
  points[0].x=anchor.x;points[0].y=anchor.y;
  for(let i=1;i<points.length;i++){const p=points[i];const vx=(p.x-p.px)*.9;const vy=(p.y-p.py)*.91;p.px=p.x;p.py=p.y;p.x+=vx-.17-f.vx*f.facing*.055+Math.sin(tick*.06+i)*.08;p.y+=vy+.18;}
  for(let pass=0;pass<4;pass++)for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];const dx=b.x-a.x,dy=b.y-a.y;const length=Math.hypot(dx,dy)||1;const correction=(length-10.5)/length;
    if(i>1){a.x+=dx*correction*.45;a.y+=dy*correction*.45;}b.x-=dx*correction*.55;b.y-=dy*correction*.55;
  }
}

function cloth(c,f,pose){
  const spec=f.spec;const points=f.cloth||makeCloth();
  const outfit=f.outfit;
  if(['cape','fur','pirate'].includes(outfit?.cut)){
    const top=pose.shoulderY-4,bottom=pose.hip[1]+57,flutter=Math.sin(f.age*.12)*7-f.vx*f.facing*1.4;
    shaped(c,q=>{q.moveTo(-17,top);q.quadraticCurveTo(-50,top+26,-57+flutter,bottom);q.lineTo(-41+flutter,bottom-7);q.lineTo(-31+flutter,bottom+4);q.quadraticCurveTo(-16,bottom-35,10,top+12);q.closePath();},outfit.cloth,[-65,top,87,bottom-top+8],spec.light);
    line(c,[[-24,top+13],[-36+flutter*.5,bottom-24]],outfit.metal,1.3);
  }
  if(['robe','coat','ceremony','samurai','pirate'].includes(outfit?.cut)){
    const y=pose.hip[1];const flutter=Math.sin(f.age*.14)*5;
    shaped(c,p=>{p.moveTo(-18,y-11);p.bezierCurveTo(-29,y+12,-35-flutter,y+53,-43-flutter,y+62);p.lineTo(-15,y+49);p.lineTo(1,y+16);p.lineTo(17,y+51);p.lineTo(37+flutter,y+64);p.bezierCurveTo(22,y+35,30,y+13,24,y-12);p.closePath();},outfit.cloth,[-56,y-15,110,86],spec.light);
    for(let i=0;i<3;i++)line(c,[[-17-i*4,y+3],[-24-i*6,y+40]],spec.light+'55',1);
  }
  const offset=pose.shoulderY+185+8;
  path(c,p=>{p.moveTo(points[0].x,points[0].y-5+offset);for(let i=1;i<points.length;i++)p.lineTo(points[i].x,points[i].y-5+i*.15+offset);for(let i=points.length-1;i>=0;i--)p.lineTo(points[i].x,points[i].y+5-i*.3+offset);p.closePath();},outfit?.cloth||spec.color,'#17213a',.7);
  line(c,points.map(p=>[p.x,p.y-3+offset]),spec.light+'99',1.2);
}

function boot(c,point,base,front){
  const [x,y]=point;shaped(c,p=>{p.moveTo(x-7,y-12);p.quadraticCurveTo(x+2,y-16,x+7,y-8);p.lineTo(x+16,y-4);p.quadraticCurveTo(x+24,y+1,x+17,y+3);p.lineTo(x-10,y+3);p.quadraticCurveTo(x-11,y-4,x-7,y-12);p.closePath();},base,[x-11,y-14,35,18]);
  line(c,[[x-8,y+2],[x+18,y+2]],'#11152b',2);if(front)line(c,[[x-4,y-7],[x+7,y-4]],'#ffd7a9',1);
}
function hand(c,point,paint,angle=0){
  c.save();c.translate(...point);c.rotate(angle);shaped(c,p=>{p.moveTo(-5,-6);p.quadraticCurveTo(1,-10,7,-5);p.lineTo(12,0);p.quadraticCurveTo(14,5,7,6);p.lineTo(-4,5);p.quadraticCurveTo(-8,2,-5,-6);p.closePath();},paint,[-8,-9,23,17]);
  for(let i=0;i<3;i++)line(c,[[4+i*2,-2],[5+i*2,3]],color(paint,.6),.6);c.restore();
}
function arm(c,limb,f,front){
  const s=f.spec;const heavy=s.id==='brine',bare=['vest','pirate'].includes(f.outfit.cut);const skin=bare?s.skin:color(s.color,front?.9:.68);
  segment(c,limb[0],limb[1],heavy?13:8.7,heavy?10.5:6.8,skin,{rim:s.light});
  segment(c,limb[1],limb[2],heavy?11:8.6,heavy?8:5.8,['robe','coat','ceremony'].includes(f.outfit.cut)?f.outfit.cloth:s.color,{armor:['armor','diver','samurai'].includes(f.outfit.cut),rim:s.light});
  oval(c,...limb[1],heavy?9:6.5,heavy?8:6,color(s.color,.7),'#11182e');
  if(front)line(c,[[limb[1][0]-3,limb[1][1]-4],[limb[1][0]+3,limb[1][1]-6]],s.light,1);
  hand(c,limb[2],heavy?'#e5b269':s.id==='ember'?'#f5a463':s.skin,-.14);
}
function head(c,f,p){
  const s=f.spec;const sy=p.shoulderY+193,h=f.outfit.head,m=f.outfit.metal;
  c.save();c.translate(-1,sy);
  // The trapezius bridges the clavicles; the neck overlaps both collar and jaw.
  shaped(c,q=>{q.moveTo(-18,-183);q.quadraticCurveTo(-6,-191,-7,-211);q.lineTo(6,-215);q.quadraticCurveTo(5,-192,21,-183);q.quadraticCurveTo(0,-173,-18,-183);q.closePath();},s.skin,[-18,-215,39,42],s.light);
  shaped(c,q=>{q.moveTo(-12,-235);q.quadraticCurveTo(1,-243,12,-234);q.lineTo(13,-225);q.lineTo(18,-221);q.lineTo(12,-218);q.quadraticCurveTo(10,-207,1,-208);q.quadraticCurveTo(-11,-210,-13,-223);q.closePath();},s.skin,[-14,-240,32,34]);
  oval(c,-11,-222,4,5,color(s.skin,.85),'#482e3b');
  line(c,[[3,-226],[10,-225]],'#372737',1.2);line(c,[[5,-223],[10,-223]],'#fff5dc',1.1);oval(c,8,-223,1.2,1.3,'#16203a');line(c,[[8,-214],[12,-215]],'#7f3e3e',.8);
  line(c,[[-8,-214],[-1,-210],[5,-211]],color(s.skin,.6),.6);
  if(s.id==='ember'){
    path(c,q=>{q.moveTo(-16,-219);q.bezierCurveTo(-25,-231,-15,-245,-5,-244);q.lineTo(0,-253);q.lineTo(7,-242);q.lineTo(16,-245);q.lineTo(10,-233);q.lineTo(4,-235);q.lineTo(-9,-233);q.closePath();},'#29243a','#13172c',1);
    line(c,[[-16,-233],[9,-235]],'#ffba53',3);line(c,[[-11,-240],[-4,-247]],'#835549',1.4);
    line(c,[[-8,-209],[-1,-207]],'#87454a',1);
  }else if(s.id==='coil'){
    shaped(c,q=>{q.moveTo(-17,-224);q.quadraticCurveTo(-20,-242,-1,-247);q.quadraticCurveTo(14,-244,17,-231);q.lineTo(5,-235);q.lineTo(-10,-231);q.lineTo(-12,-216);q.closePath();},'#0a607a',[-20,-247,38,34],s.light);
    if(h==='crest'||h==='open')path(c,q=>{q.moveTo(-9,-245);q.bezierCurveTo(-11,-267,6,-268,12,-280);q.quadraticCurveTo(22,-256,1,-240);q.closePath();},'#f0e2af','#4b3b60',.8);
    line(c,[[-9,-239],[11,-238]],'#f5d897',2);
  }else if(s.id==='brine'){
    shaped(c,q=>{q.moveTo(-17,-231);q.lineTo(-17,-240);q.quadraticCurveTo(0,-250,16,-237);q.lineTo(17,-229);q.lineTo(-17,-229);q.closePath();},'#ac702a',[-18,-246,38,18],s.light);
    line(c,[[-17,-232],[14,-232]],'#ffe195',2);path(c,q=>{q.moveTo(-12,-216);q.lineTo(-4,-217);q.lineTo(1,-212);q.lineTo(11,-215);q.lineTo(7,-205);q.lineTo(-1,-203);q.lineTo(-9,-208);q.closePath();},'#3c2c37',null);
    oval(c,-13,-221,2.5,4,'#ffd175','#603a3b');
  }else{
    path(c,q=>{q.moveTo(-15,-218);q.bezierCurveTo(-24,-233,-18,-249,0,-249);q.lineTo(7,-245);q.lineTo(17,-242);q.lineTo(10,-231);q.lineTo(1,-237);q.lineTo(-10,-232);q.lineTo(-9,-214);q.closePath();},'#311b50','#10152a',1);
    if(h==='feather'||h==='open')path(c,q=>{q.moveTo(-13,-244);q.quadraticCurveTo(-25,-254,-26,-271);q.quadraticCurveTo(-6,-262,-5,-243);q.closePath();},'#dcd4ff','#512d75',.8);
    line(c,[[-10,-236],[8,-236]],'#e9beff',2);
  }
  if(['hood','diver'].includes(h)){
    shaped(c,q=>{q.moveTo(-17,-204);q.quadraticCurveTo(-31,-229,-13,-247);q.quadraticCurveTo(9,-259,22,-232);q.lineTo(14,-227);q.quadraticCurveTo(5,-243,-7,-235);q.quadraticCurveTo(-20,-222,-7,-207);q.lineTo(16,-202);q.lineTo(-17,-204);q.closePath();},h==='diver'?m:f.outfit.cloth,[-25,-252,48,54],s.light);
    if(h==='diver'){oval(c,2,-223,14,15,'#163e53',m);line(c,[[-5,-232],[8,-235]],'#a7eff1',2);for(const y of [-229,-223,-217])line(c,[[-9,y],[14,y]],'#c1d4c4',1);}
  }
  if(['captain','admiral','pirate','ronin'].includes(h)){
    shaped(c,q=>{q.moveTo(-23,-237);q.lineTo(h==='pirate'?-31:-17,h==='ronin'?-250:-254);q.quadraticCurveTo(-1,-242,h==='admiral'?27:20,-252);q.lineTo(18,-236);q.lineTo(27,-231);q.quadraticCurveTo(-1,-232,-23,-237);q.closePath();},f.outfit.cloth,[-31,-256,62,28],m);line(c,[[-20,-239],[15,-239],[24,-233]],m,2);oval(c,1,-244,3,4,m);
  }
  if(['visor','horns','winged'].includes(h)){
    shaped(c,q=>{q.moveTo(-16,-221);q.lineTo(-20,-237);q.quadraticCurveTo(-1,-254,17,-237);q.lineTo(21,-223);q.lineTo(11,-220);q.lineTo(10,-233);q.lineTo(-9,-232);q.lineTo(-8,-212);q.closePath();},f.outfit.body,[-20,-249,43,38],m);line(c,[[-12,-231],[15,-232]],m,3);
    if(h!=='visor')for(const side of [-1,1])path(c,q=>{q.moveTo(side*12,-240);q.quadraticCurveTo(side*32,-244,side*27,-264);q.lineTo(side*20,-247);q.lineTo(side*10,-245);q.closePath();},m,'#172238');
  }
  if(h==='crown'){line(c,[[-16,-237],[-14,-246],[-7,-239],[0,-250],[7,-240],[14,-247],[14,-237]],m,3);oval(c,0,-241,2.5,3.5,s.light);}
  if(h==='fox'){
    shaped(c,q=>{q.moveTo(-13,-230);q.lineTo(-15,-248);q.lineTo(-3,-237);q.lineTo(9,-247);q.lineTo(18,-229);q.lineTo(13,-216);q.lineTo(5,-210);q.lineTo(-8,-218);q.closePath();},'#f3e7e6',[-16,-249,36,42],m);line(c,[[-7,-227],[-1,-224],[1,-228]],'#b52a49',2);line(c,[[6,-226],[12,-228]],'#af2846',2);
  }
  line(c,[[-10,-234],[-6,-238],[1,-238]],'#fff4c2',.9);c.restore();
}
function torso(c,f,p){
  const s=f.spec,w=p.broad,top=p.shoulderY;
  const shape=q=>{q.moveTo(-23*w,top);q.bezierCurveTo(-13*w,top-8,13*w,top-8,25*w,top);q.quadraticCurveTo(34*w,top+22,23*w,top+43);q.lineTo(15*w,p.hip[1]+1);q.quadraticCurveTo(0,p.hip[1]+10,-17*w,p.hip[1]+1);q.lineTo(-23*w,top+44);q.quadraticCurveTo(-32*w,top+16,-23*w,top);q.closePath();};
  shaped(c,shape,s.color,[-33*w,top-9,66*w,90],s.light);
  path(c,q=>{q.moveTo(-20*w,top+7);q.quadraticCurveTo(-4*w,top-2,0,top+13);q.quadraticCurveTo(8*w,top-2,23*w,top+8);q.lineTo(19*w,top+30);q.lineTo(1,top+34);q.lineTo(-19*w,top+29);q.closePath();},s.color,'#14182e',1);
  line(c,[[0,top+10],[1,top+34]],color(s.color,.58),1.3);
  for(let i=0;i<3;i++)if(['armor','samurai','diver','fur'].includes(f.outfit.cut)){
    const y=top+39+i*10;path(c,q=>{q.moveTo(-15*w,y);q.quadraticCurveTo(0,y-4,15*w,y);q.lineTo(13*w,y+7);q.quadraticCurveTo(0,y+4,-13*w,y+7);q.closePath();},color(s.color,.76+i*.04),'#18213c',.7);
    line(c,[[-11*w,y],[9*w,y-1]],s.light+'66',.9);
  }
  if(s.id==='ember'){line(c,[[-23*w,top+2],[-6,top+41],[-9,p.hip[1]]],'#ffd17b',5);for(let i=0;i<3;i++)oval(c,-17+i*4,top+14+i*11,1.3,1.3,'#553145');}
  if(s.id==='coil'){line(c,[[23*w,top+3],[4,top+29],[-18*w,p.hip[1]-4]],'#ffe2a1',5);line(c,[[22*w,top+5],[3,top+31],[-19*w,p.hip[1]-2]],'#a47535',1);}
  const beltY=p.hip[1]-3;segment(c,[-20*w,beltY],[21*w,beltY],4.5,4.5,'#b48239',{armor:true,rim:'#ffe4a2'});oval(c,0,beltY,6,7,'#ffd88b','#342439');oval(c,0,beltY,2,3,'#4c3b4a');
  const o=f.outfit;
  if(o.cut==='vest'||o.cut==='pirate'){
    shaped(c,q=>{q.moveTo(-12,top-4);q.lineTo(13,top-4);q.lineTo(8,top+33);q.lineTo(0,top+39);q.lineTo(-11,top+27);q.closePath();},s.skin,[-13,top-5,27,45],s.light);
    for(const side of [-1,1])line(c,[[side*14,top-3],[side*20,top+21],[side*11,top+47]],o.metal,2);
    line(c,[[-9,top+18],[0,top+20],[8,top+15]],color(s.skin,.65),1);
  }
  if(['robe','ceremony'].includes(o.cut)){
    for(let i=0;i<3;i++)line(c,[[-17,top+39+i*8],[4,top+46+i*6],[15,top+34+i*8]],color(o.cloth,1.4),1.2);
    if(o.cut==='ceremony')for(let i=0;i<3;i++){const y=top+30+i*12;path(c,q=>{q.moveTo(0,y-4);q.lineTo(4,y);q.lineTo(0,y+5);q.lineTo(-4,y);q.closePath();},o.metal,null);}
  }
  if(['robe','ceremony','coat','pirate'].includes(o.cut)){
    for(const side of [-1,1]){path(c,q=>{q.moveTo(side*7,top-8);q.lineTo(side*23*w,top+4);q.lineTo(side*12,top+47);q.lineTo(side*3,top+28);q.closePath();},o.cloth,'#172038');line(c,[[side*7,top-7],[side*18*w,top+5],[side*7,top+31]],o.metal,1.6);}
    if(o.cut==='coat'||o.cut==='pirate')for(let i=0;i<4;i++)for(const x of [-9,9])oval(c,x,top+39+i*8,1.5,1.5,o.metal);
  }
  if(['armor','samurai','diver'].includes(o.cut)){
    shaped(c,q=>{q.moveTo(-19*w,top+9);q.lineTo(0,top+18);q.lineTo(21*w,top+8);q.lineTo(18*w,top+39);q.lineTo(0,top+48);q.lineTo(-18*w,top+37);q.closePath();},o.body,[-23*w,top,48*w,54],o.metal);
    for(let i=0;i<3;i++)line(c,[[-14,top+47+i*8],[0,top+50+i*8],[14,top+47+i*8]],o.metal,1);
    if(o.cut==='samurai')for(let i=0;i<3;i++)for(const side of [-1,1]){path(c,q=>{q.moveTo(side*20*w,top+i*8);q.lineTo(side*41*w,top+4+i*9);q.lineTo(side*38*w,top+13+i*9);q.lineTo(side*20*w,top+9+i*8);q.closePath();},o.body,o.metal,.8);}
  }
  if(o.cut==='fur')for(let i=0;i<12;i++){const x=-27+i*5;path(c,q=>{q.moveTo(x,top-6+Math.abs(x)*.2);q.lineTo(x+5,top-12+Math.abs(x)*.2);q.lineTo(x+9,top+11);q.lineTo(x+1,top+5);q.closePath();},i%2?'#e6e1d5':'#c2d0d4','#536477',.5);}
  // Raised collar closes into the neck instead of floating below it.
  path(c,q=>{q.moveTo(-15,top-9);q.quadraticCurveTo(0,top+2,14,top-9);q.lineTo(13,top+1);q.quadraticCurveTo(0,top+10,-15,top+1);q.closePath();},o.cloth,o.metal,.8);
  if(s.id==='brine'&&o.cut!=='vest')for(const x of [-29,29])shaped(c,q=>{q.moveTo(x-14,top-6);q.quadraticCurveTo(x,top-22,x+18,top-1);q.lineTo(x+14,top+20);q.quadraticCurveTo(x-1,top+25,x-16,top+11);q.closePath();},s.color,[x-17,top-20,37,47],s.light);
  else for(const x of [-24*w,24*w])shaped(c,q=>{q.moveTo(x-10,top-5);q.quadraticCurveTo(x,top-12,x+13,top+1);q.lineTo(x+10,top+14);q.lineTo(x-11,top+12);q.closePath();},color(s.color,.9),[x-13,top-12,28,30],s.light);
}
function weapon(c,f,p){
  const s=f.spec,a=f.attack;const hand=p.frontArm[2];
  if(s.id==='coil'){
    c.save();c.translate(...hand);c.rotate(a?.pose==='slam'?-.9+p.extension*1.8:a?.lift?-.8:a?.pose==='sweep'?1.25:a?-.25+p.extension*.7:-.18);
    segment(c,[-7,58],[13,-119],2.9,2.1,'#b9853d',{armor:true,rim:'#f6df9b'});
    shaped(c,q=>{q.moveTo(10,-119);q.bezierCurveTo(38,-143,49,-153,45,-177);q.bezierCurveTo(73,-143,44,-119,17,-110);q.closePath();},'#95e9ef',[8,-179,53,75],'#f0ffff');
    line(c,[[18,-123],[38,-138],[45,-156]],'#fffbe5',2);line(c,[[-3,-8],[4,-48]],'#113c68',5);c.restore();
  }else if(s.id==='brine'){
    const back=p.backArm[2];c.save();c.translate(back[0]-8,back[1]+21);c.rotate(a?.kind==='heavy'?-p.extension*.9:-.32);
    segment(c,[0,-25],[0,64],3.8,4.3,'#b8c5d9',{armor:true});
    shaped(c,q=>{q.moveTo(-31,34);q.quadraticCurveTo(-19,62,0,65);q.quadraticCurveTo(24,56,34,27);q.lineTo(25,33);q.lineTo(20,25);q.lineTo(17,43);q.lineTo(4,49);q.lineTo(4,-17);q.lineTo(-4,-17);q.lineTo(-4,49);q.lineTo(-19,42);q.lineTo(-22,31);q.lineTo(-29,24);q.closePath();},'#c1c9df',[-34,-26,70,95],'#fff5c3');
    oval(c,0,-31,10,11,'#9bb3cb','#17213a');oval(c,0,-31,5,6,'#253454');c.restore();
  }else if(s.id==='luma'){
    c.save();c.translate(...hand);c.rotate(-.35-p.extension*.4);shaped(c,q=>{q.moveTo(-4,-6);q.bezierCurveTo(19,-12,39,-27,51,-38);q.quadraticCurveTo(43,-11,24,3);q.lineTo(2,5);q.closePath();},'#e9e3ff',[-6,-39,59,47],'#ffffff');line(c,[[5,-3],[35,-20]],'#b096f5',2);c.restore();
  }else{
    c.save();c.translate(...hand);path(c,q=>{q.moveTo(-7,-8);q.quadraticCurveTo(8,-17,16,-5);q.lineTo(17,8);q.lineTo(-5,10);q.closePath();},metallic(c,-7,0,17,0,'#e39336'),'#3c2336',1);for(let i=0;i<3;i++)line(c,[[i*5,-6],[i*5+2,7]],'#ffcf6e',1);c.restore();
  }
}

export function paintFighter(c,f,time,{opacity=1,motion=true,portrait=false}={}){
  f=dressFighter(f);const p=fighterPose(f,motion?time:0);const s=f.spec;const down=f.state==='down'||f.state==='ko';
  c.save();c.globalAlpha=opacity;c.translate(f.x,portrait?0:615-f.y);c.scale(f.facing*1.12,1.12);
  if(down){c.translate(0,-19);c.rotate(1.47*(f.x>640?-1:1)*f.facing);}
  cloth(c,f,p);
  const legColor=color(f.outfit.cloth,.75);const wide=s.id==='brine'?1.23:1;
  for(const [limb,front] of [[p.leftLeg,false],[p.rightLeg,true]]){
    segment(c,limb[0],limb[1],13.8*wide,8.2*wide,front?legColor:color(legColor,.8),{seam:true,rim:s.light});
    segment(c,limb[1],limb[2],8.8*wide,5.4*wide,color(s.color,front?.8:.59),{armor:true,rim:s.light});
    const [kx,ky]=limb[1];shaped(c,q=>{q.moveTo(kx-7*wide,ky-8);q.quadraticCurveTo(kx+2,ky-12,kx+9*wide,ky-3);q.lineTo(kx+7,ky+7);q.lineTo(kx,ky+10);q.lineTo(kx-8,ky+3);q.closePath();},front?s.color:color(s.color,.75),[kx-10,ky-12,22,24],f.outfit.metal);
    boot(c,limb[2],front?'#26364c':'#1c283e',front);
  }
  // Continuous tailored pelvis covers both femur roots and follows the waist.
  shaped(c,q=>{const y=p.hip[1];q.moveTo(-22*p.broad,y-8);q.lineTo(22*p.broad,y-8);q.lineTo(23*p.broad,y+21);q.lineTo(9,y+25);q.lineTo(0,y+10);q.lineTo(-9,y+25);q.lineTo(-24*p.broad,y+18);q.closePath();},legColor,[-33,p.hip[1]-8,66,36],s.light);
  c.save();c.translate(...p.hip);c.rotate(p.lean);c.translate(-p.hip[0],-p.hip[1]);
  if(opacity>.5)paintAttackRibbon(c,f,p,time,motion);
  arm(c,p.backArm,f,false);head(c,f,p);torso(c,f,p);arm(c,p.frontArm,f,true);paintWeapon(c,f,p);hand(c,p.frontArm[2],s.skin,-.14);
  if(f.flash>0){c.globalAlpha*=.7;line(c,[[19,p.shoulderY-2],[28,p.shoulderY+21],[20,p.hip[1]-10]],'#fffbed',2);}
  if(['guard','block','counter'].includes(f.state)){c.save();c.globalAlpha*=f.parry?.9:.5;c.shadowBlur=f.parry?15:0;c.shadowColor=s.light;c.strokeStyle=f.parry?'#f0ffff':s.light;c.lineWidth=f.parry?3:1.5;c.beginPath();c.ellipse(29,-164+(f.low?40:0),42,63,.08,-1.5,1.4);c.stroke();c.restore();}
  c.restore();c.restore();
  return p;
}
