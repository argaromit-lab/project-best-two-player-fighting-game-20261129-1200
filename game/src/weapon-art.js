import { weaponFor } from './loadouts.js';

const TAU=Math.PI*2;
function path(c,points,fill,stroke='#142138',width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function line(c,points,color,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function disc(c,x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function metal(c){const g=c.createLinearGradient(-25,-40,28,10);g.addColorStop(0,'#819daf');g.addColorStop(.4,'#e8f5eb');g.addColorStop(.51,'#a4c7d6');g.addColorStop(.7,'#f9f3d4');g.addColorStop(1,'#40667e');return g;}
function shaft(c,low,high,trim){line(c,[[0,low],[0,high]],'#111d32',8);line(c,[[0,low],[0,high]],'#976235',5);line(c,[[-1,low],[-1,high]],trim,1);for(let y=-16;y<15;y+=5)line(c,[[-3,y],[3,y-2]],'#243348',3);}
function blade(c,points,trim){path(c,points,metal(c));line(c,points.slice(0,3),'#f6fff6',1.5);}
function fan(c,trim){const pts=[[0,6]];for(let i=0;i<=10;i++){const a=-2.7+i*.205;pts.push([Math.cos(a)*55,Math.sin(a)*55]);}path(c,pts,trim);for(let i=0;i<=8;i++){const a=-2.7+i*.255;line(c,[[0,6],[Math.cos(a)*53,Math.sin(a)*53]],i%2?'#fcf1d3':'#454a86',1);}disc(c,0,4,4,'#e9ca7b');}

export function weaponAngle(f,p){
  const id=weaponFor(f).id,a=f.attack,carry=['hammer','axe'].includes(id)?.58:.27;
  if(!a)return carry;
  const elapsed=a.frame-a.startup,weight=elapsed<-4?Math.max(0,Math.min(1,a.frame/Math.max(1,a.startup-4))):elapsed>=a.active?p.extension:1;
  const wind=p.id==='slam'?-.8:p.id==='launcher'?.65:carry+.12;
  const contact=p.id==='slam'?1.3:p.id==='launcher'?-.25:p.id==='sweep'?1.6:carry+.3;
  return carry+(wind+(contact-wind)*p.extension-carry)*weight;
}
export function paintWeapon(c,f,p){
  const id=weaponFor(f).id,trim=f.outfit?.metal||'#e5c685';
  const angle=weaponAngle(f,p);
  c.save();c.translate(...p.frontArm[2]);c.rotate(angle);
  if(id==='gauntlets'){
    path(c,[[-9,-13],[9,-16],[20,-5],[17,10],[-9,10]],'#bd6b31');for(let i=0;i<3;i++)path(c,[[-5+i*7,-11],[i*7,-14],[5+i*7,2],[i*7,6]],trim);disc(c,-5,3,3,'#ff7736');
  }else if(id==='saber'){
    shaft(c,15,-20,trim);blade(c,[[-4,-20],[-1,-98],[11,-116],[13,-66],[6,-20]],trim);line(c,[[-17,-16],[17,-20]],trim,5);line(c,[[4,-30],[7,-94]],'#ff9d50',2);
  }else if(id==='warpick'){
    shaft(c,30,-66,trim);blade(c,[[-7,-73],[-27,-86],[-24,-60],[-9,-53],[13,-57],[43,-77],[12,-68]],trim);path(c,[[-11,-75],[11,-75],[13,-52],[-11,-52]],'#ba6b36',trim);disc(c,0,-63,4,'#ffbe63');
  }else if(id==='glaive'||id==='trident'||id==='staff'){
    shaft(c,57,-101,trim);line(c,[[-5,-37],[5,-37]],trim,4);line(c,[[-5,35],[5,35]],trim,4);
    if(id==='glaive'){blade(c,[[-3,-100],[7,-134],[29,-157],[25,-135],[12,-113],[27,-119],[8,-94]],trim);line(c,[[5,-105],[13,-129],[25,-147]],'#5be7eb',2);}
    if(id==='trident'){blade(c,[[-4,-96],[-7,-140],[0,-157],[7,-140],[4,-96]],trim);for(const side of [-1,1]){blade(c,[[side*3,-99],[side*22,-108],[side*25,-138],[side*18,-128],[side*17,-114],[side*3,-110]],trim);}line(c,[[-13,-96],[13,-96]],trim,4);}
    if(id==='staff'){disc(c,0,-118,22,trim,'#162c43',2);disc(c,0,-118,17,'#173e66','#b9ffff');for(let i=0;i<6;i++){const an=i/6*TAU;path(c,[[Math.cos(an)*11,-118+Math.sin(an)*11],[Math.cos(an+.3)*29,-118+Math.sin(an+.3)*29],[Math.cos(an+.5)*18,-118+Math.sin(an+.5)*18]],metal(c));}disc(c,0,-118,8,'#8bfbef','#f7ffe6',2);}
  }else if(id==='anchor'){
    shaft(c,21,-74,trim);disc(c,0,-84,11,metal(c),'#263650',2);disc(c,0,-84,6,'#21334c');blade(c,[[-5,-62],[-5,10],[-23,2],[-32,-18],[-37,-5],[-26,24],[0,38],[28,22],[39,-8],[31,-20],[24,2],[5,10],[5,-62]],trim);line(c,[[-18,-51],[18,-51]],trim,6);
  }else if(id==='hammer'){
    shaft(c,40,-61,trim);path(c,[[-35,-86],[31,-86],[42,-75],[39,-45],[-37,-45],[-42,-56]],metal(c),'#18283a',2);path(c,[[-24,-85],[21,-85],[21,-46],[-24,-46]],'#526779',trim,2);disc(c,-2,-65,11,trim,'#26354b',2);disc(c,-2,-65,6,'#ff773a');for(const x of [-34,32])line(c,[[x,-79],[x,-52]],'#eaf3e8',3);
  }else if(id==='axe'){
    shaft(c,40,-88,trim);blade(c,[[-5,-91],[-33,-110],[-28,-88],[-46,-65],[-48,-46],[-23,-51],[-5,-68],[5,-68],[24,-53],[40,-56],[32,-85],[10,-96]],trim);disc(c,0,-81,9,trim,'#24324c',2);line(c,[[-36,-64],[-22,-70],[-11,-85]],'#9aedeb',2);
  }else if(id==='sickles'){
    shaft(c,18,-24,trim);blade(c,[[-5,-24],[7,-46],[26,-54],[43,-50],[30,-40],[18,-34],[8,-16]],trim);
  }else if(id==='fans'){fan(c,'#b080d9');}
  else if(id==='rapier'){
    shaft(c,16,-13,trim);blade(c,[[-2,-17],[0,-132],[3,-144],[4,-17]],trim);c.save();c.scale(1,.65);disc(c,0,-20,17,'#c2c4dc',trim,2);disc(c,0,-20,11,'#263552',trim);c.restore();line(c,[[-17,-13],[17,-13]],trim,3);
  }
  c.restore();
  if(id==='gauntlets'){c.save();c.translate(...p.backArm[2]);c.rotate(-.15);path(c,[[-9,-12],[9,-15],[18,-3],[15,10],[-9,10]],'#a75b2b');for(let i=0;i<3;i++)line(c,[[-4+i*7,-8],[-1+i*7,5]],trim,3);c.restore();}
  if(id==='sickles'||id==='fans'){
    c.save();c.translate(...p.backArm[2]);c.rotate(-.9-p.extension*.8);
    if(id==='fans')fan(c,'#e3b4d5');else{shaft(c,13,-19,trim);blade(c,[[-4,-20],[9,-42],[29,-48],[41,-40],[25,-35],[11,-21],[4,-13]],trim);}c.restore();
  }
}

export function paintAttackRibbon(c,f,p,time,motion=true){
  const a=f.attack;if(!a||a.counter||a.projectile||a.frame<a.startup-2||a.frame>a.startup+a.active+5)return;
  const age=(a.frame-a.startup+2)/(a.active+7),alpha=Math.sin(Math.max(0,Math.min(1,age))*Math.PI);
  if(alpha<=0)return;
  const reach=Math.min(220,a.reach)/1.12,y=a.level==='low'?-33:p.id==='launcher'?-205:-164;
  const accent=f.spec.light,color=f.spec.id==='ember'?'#ff632b':f.spec.id==='coil'?'#32e8f5':f.spec.id==='brine'?'#ffbc4a':'#e6a5ff';
  c.save();c.globalAlpha*=alpha*(motion?.9:.55);c.globalCompositeOperation='screen';
  const angle=p.id==='slam'?.3:p.id==='launcher'?-1.1:p.id==='sweep'?.1:-.2;
  c.translate(17,y);c.rotate(angle);
  for(let i=3;i>=0;i--){
    c.beginPath();c.ellipse(reach*.12,0,reach*.82+i*3,34+i*5,0,-1.2,1.05);
    c.strokeStyle=i===0?accent:i===1?color:color+(i===2?'77':'25');c.lineWidth=i===0?2:i===1?9:13;c.stroke();
  }
  // A filled tapered crescent gives the strike a leading edge and a readable direction.
  c.beginPath();c.ellipse(reach*.12,0,reach*.85,39,0,-.9,.95);c.ellipse(reach*.12-10,1,reach*.8,25,0,.95,-.9,true);c.closePath();c.fillStyle=color+'8c';c.fill();
  for(let i=0;i<6;i++){const q=(i/6+age*.5)%1;const an=-1+q*2;const x=reach*.12+Math.cos(an)*(reach*.85+9),yy=Math.sin(an)*45;line(c,[[x-10,yy+6],[x+4,yy-2]],i%2?accent:color,1.2);}
  c.restore();
}
