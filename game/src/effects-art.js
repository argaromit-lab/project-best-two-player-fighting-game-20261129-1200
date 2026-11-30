// Render-only combat feedback. All shapes derive from simulation events, never new randomness.
const TAU=Math.PI*2;
function line(c,points,color,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function ellipse(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,TAU);c.fillStyle=color;c.fill();}
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,'#ffffeccc');g.addColorStop(.18,color+'99');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
function ring(c,x,y,r,squash,color,width){c.beginPath();c.ellipse(x,y,Math.max(.01,r),Math.max(.01,r*squash),0,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();}

export function paintProjectiles(c,world){
  for(const shot of world.projectiles){
    const id=shot.archetype,sgn=Math.sign(shot.vx)||1,color=id==='ember'?'#ff672b':id==='coil'?'#3ce8f1':id==='brine'?'#65d8ed':'#d8a5ff';
    c.save();c.translate(shot.x,615-shot.y);c.scale(sgn,1);c.globalCompositeOperation='screen';
    glow(c,0,0,53,color);
    for(let i=3;i>0;i--){c.globalAlpha=.15/i;ellipse(c,-i*20,Math.sin(world.tick*.3+i)*3,28+i*4,9+i*3,color);}c.globalAlpha=1;
    if(id==='ember'){
      for(let i=2;i>=0;i--){c.fillStyle=['#fff1a1','#ffbd4c','#f84f2d'][i];c.beginPath();c.moveTo(27,0);c.bezierCurveTo(13,-32,-19,-23,-57-i*8,-10+Math.sin(world.tick*.5+i)*6);c.quadraticCurveTo(-22,-1,-45-i*9,16);c.bezierCurveTo(-9,11,14,27,27,0);c.fill();}ellipse(c,8,0,15,9,'#fffadd');
    }else if(id==='coil'){
      c.rotate(world.tick*.17);ring(c,0,0,24,1,'#b3ffff',3);ring(c,0,0,18,1,'#268bcb',7);
      for(let i=0;i<3;i++){c.save();c.rotate(i/3*TAU);line(c,[[0,-29],[9,-19],[22,-11],[11,-6],[6,7]],'#e6ffff',2);c.restore();}ellipse(c,0,0,6,6,'#ffffff');
    }else if(id==='brine'){
      for(let i=0;i<3;i++){c.beginPath();c.ellipse(-i*10,0,31-i*5,24-i*3,0,-1.2,1.2);c.strokeStyle=i===0?'#f0fff3':i===1?'#6ff3ee':'#2b93c7';c.lineWidth=7-i*2;c.stroke();}for(let i=0;i<6;i++)ellipse(c,-24-i*6,Math.sin(i*3+world.tick*.2)*19,3,2,'#d0ffff');
    }else{
      for(let i=-1;i<=1;i++){c.save();c.translate(-Math.abs(i)*16,i*15);c.rotate(i*.18);c.beginPath();c.moveTo(26,0);c.quadraticCurveTo(-1,-14,-32,2);c.lineTo(-15,5);c.lineTo(-29,12);c.quadraticCurveTo(-1,11,26,0);c.fillStyle=i?'#d395f5':'#fff2ff';c.fill();line(c,[[-24,7],[22,0]],'#8454ce',1);c.restore();}
    }
    c.restore();
  }
}

export function paintImpact(c,e){
  const p=Math.min(1,e.age/e.life),fade=1-p,r=e.radius*(1-Math.pow(1-p,3));
  c.save();c.globalAlpha*=fade;
  if(e.type==='particle'){
    c.globalCompositeOperation='screen';if(e.eventKind==='shockwave')c.globalAlpha*=.28;line(c,[[e.x,e.y],[e.x-e.vx*1.6,e.y-e.vy*1.6]],e.color,Math.max(.5,e.radius*fade));
  }else if(e.type==='dust'){
    for(let i=0;i<5;i++)ellipse(c,e.x+(i-2)*r*.28,e.y-Math.sin(i+1)*5,r*.35,5+9*fade,'#dfc9ad32');
  }else if(['parry','guard','super','shockwave'].includes(e.type)){
    c.globalCompositeOperation='screen';const flat=e.type==='shockwave';ring(c,e.x,e.y,r,flat?.17:1,e.color,e.type==='parry'?3:1.8);
    ring(c,e.x,e.y,r*.77,flat?.2:1,e.color+'66',4);
    if(flat){for(let i=0;i<7;i++){const side=i%2?-1:1;const x=e.x+side*r*(.3+i*.11),y=e.y-9-Math.sin(p*Math.PI)*((i*13)%30);line(c,[[x-3,y+4],[x,y-3],[x+5,y+3]],'#f8c879',2);}}
    else if(e.type==='parry'){line(c,[[e.x-r,e.y],[e.x+r,e.y]],'#f2ffff',2);line(c,[[e.x,e.y-r],[e.x,e.y+r]],'#a2f7ff',1.5);glow(c,e.x,e.y,32*fade+3,'#54d9ff');}
  }else{
    // A solid silhouette, white core, directional shards and shock ring read at hitstop.
    const radius=e.radius*(.4+fade*.4);
    c.beginPath();for(let i=0;i<24;i++){const a=i/24*TAU+.16;const d=radius*(i%2?.12:(i%6===0?1.15:.61));const x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d*.7;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.strokeStyle='#17233c';c.lineWidth=4;c.stroke();c.fillStyle='#fff7d6';c.fill();c.strokeStyle=e.color;c.lineWidth=1.4;c.stroke();
    c.globalCompositeOperation='screen';glow(c,e.x,e.y,radius*.7,e.color);
    ring(c,e.x,e.y,radius*(.2+p*.9),.7,e.color,1.5);
    for(let i=0;i<8;i++){const a=i/8*TAU+.3;const d=radius*(.55+p*.7);line(c,[[e.x+Math.cos(a)*d,e.y+Math.sin(a)*d*.7],[e.x+Math.cos(a)*(d+15*fade),e.y+Math.sin(a)*(d+15*fade)*.7]],i%2?e.color:'#fffcec',2*fade+.4);}
    ellipse(c,e.x,e.y,7*fade,10*fade,'#ffffff');
  }
  c.restore();
}
