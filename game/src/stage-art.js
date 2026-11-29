// Hand-authored stage painting. Static architecture is cached; weather and light stay live.
const TAU = Math.PI * 2;
function poly(c, p, fill, stroke, width = 1) { c.beginPath(); p.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); c.closePath(); c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();} }
function line(c,p,color,width=1){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function oval(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();}
function gradient(c,y0,y1,colors){const g=c.createLinearGradient(0,y0,0,y1);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;}
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
function gear(c,x,y,r,angle,color){c.save();c.translate(x,y);c.rotate(angle);const points=[];for(let i=0;i<64;i++){const a=i/64*TAU;const radius=r*(i%4<2?1:.91);points.push([Math.cos(a)*radius,Math.sin(a)*radius]);}poly(c,points,color,'#17152d',2);c.strokeStyle='#f2ab652e';c.lineWidth=5;c.beginPath();c.arc(0,0,r*.73,0,TAU);c.stroke();for(let i=0;i<6;i++){const a=i/6*TAU;line(c,[[Math.cos(a)*r*.2,Math.sin(a)*r*.2],[Math.cos(a)*r*.73,Math.sin(a)*r*.73]],'#191931',r*.09);}oval(c,0,0,r*.17,r*.17,'#d28f43');oval(c,0,0,r*.08,r*.08,'#151a34');c.restore();}
function arch(c,x,y,w,h,fill,stroke){c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x-w/2,y-h+w/2);c.quadraticCurveTo(x,y-h-w*.18,x+w/2,y-h+w/2);c.lineTo(x+w/2,y);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function bell(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);line(c,[[0,-110],[0,-12]],'#20233b',4);oval(c,0,-14,9,9,'#ffd575');const metal=c.createLinearGradient(-35,0,35,0);metal.addColorStop(0,'#8e421c');metal.addColorStop(.25,'#ffdf91');metal.addColorStop(.53,'#cb8438');metal.addColorStop(1,'#6e361d');c.fillStyle=metal;c.beginPath();c.moveTo(-20,-7);c.bezierCurveTo(-27,6,-22,24,-42,39);c.quadraticCurveTo(0,51,42,39);c.bezierCurveTo(22,24,27,6,20,-7);c.closePath();c.fill();line(c,[[-34,35],[34,35]],'#ffe8a4',2);oval(c,0,41,40,6,'#512738');oval(c,0,44,6,12,'#ffd172');for(let i=0;i<3;i++)line(c,[[-16+i*13,5],[-20+i*16,28]],'#6e3b294a',1);c.restore();}
function cloud(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);const body=gradient(c,-60,42,['#fff9ce','#f9efbd','#b7d5ed']);c.fillStyle=body;c.beginPath();c.moveTo(-128,27);c.bezierCurveTo(-173,-1,-126,-42,-92,-30);c.bezierCurveTo(-97,-83,-23,-90,-1,-56);c.bezierCurveTo(39,-96,93,-62,91,-22);c.bezierCurveTo(130,-32,163,16,127,33);c.quadraticCurveTo(2,52,-128,27);c.fill();line(c,[[-122,27],[-65,33],[10,29],[95,29]],'#fff4bd',3);c.restore();}
function temple(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);poly(c,[[-104,0],[104,0],[92,-115],[-92,-115]],'#056e66','#033c50',2);for(const px of [-76,-31,31,76]){c.fillStyle=gradient(c,-120,0,['#52d7a8','#0d8c7a','#055e68']);c.fillRect(px-7,-112,14,112);line(c,[[px-5,-110],[px-5,-4]],'#b8f2b9',2);}arch(c,0,0,48,95,'#082e50','#77dbc0');for(const level of [0,1]){const ry=-112-level*61;const span=level?76:124;c.fillStyle=gradient(c,ry-49,ry+18,['#14d19c','#087969','#073f51']);c.beginPath();c.moveTo(-span,ry+12);c.quadraticCurveTo(-span*.6,ry-7,0,ry-52);c.quadraticCurveTo(span*.6,ry-7,span,ry+12);c.quadraticCurveTo(span*.86,ry+24,span*.63,ry+18);c.lineTo(-span*.63,ry+18);c.quadraticCurveTo(-span*.86,ry+24,-span,ry+12);c.fill();line(c,[[-span,ry+12],[-span*.66,ry+15],[0,ry+4],[span*.66,ry+15],[span,ry+12]],'#f8d173',3);for(let i=-4;i<=4;i++)line(c,[[i*span/5,ry+14],[i*span/5*.85,ry-8]],'#42bf9555',1);}bell(c,0,-193,.4);c.restore();}
function clockTower(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);poly(c,[[-42,40],[42,40],[37,-208],[-36,-208]],gradient(c,-205,70,['#402343','#672547','#341d42']),'#34213f',2);poly(c,[[-55,-207],[0,-267],[55,-207]],'#242047','#ffb65d88',1);line(c,[[0,-269],[0,-295]],'#32203f',3);oval(c,0,-166,31,31,'#e5a34e');oval(c,0,-166,27,27,'#ffdf80');for(let i=0;i<12;i++){const a=i/12*TAU;line(c,[[Math.cos(a)*23,-166+Math.sin(a)*23],[Math.cos(a)*26,-166+Math.sin(a)*26]],'#623540',2);}line(c,[[0,-185],[0,-166],[15,-158]],'#66333d',3);for(let i=0;i<5;i++){line(c,[[-42,-120+i*30],[42,-120+i*30]],'#eb9b572b',2);arch(c,0,-20-i*31,16,24,'#ffb23e','#58233b');}poly(c,[[-55,42],[55,42],[68,58],[-65,58]],'#3c1c3c');c.restore();}
function citadel(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);for(const offset of [-64,0,64]){poly(c,[[offset-25,20],[offset+25,20],[offset+23,-137-Math.abs(offset)*.4],[offset-23,-137-Math.abs(offset)*.4]],'#241347','#8541c5',1);poly(c,[[offset-32,-140-Math.abs(offset)*.4],[offset,-201-Math.abs(offset)*.4],[offset+32,-140-Math.abs(offset)*.4]],'#381761','#9c67df',1);arch(c,offset,-50,13,48,'#58dff6','#393282');line(c,[[offset,-205-Math.abs(offset)*.4],[offset,-232-Math.abs(offset)*.4]],'#9b6dc5',2);}poly(c,[[-97,23],[97,23],[112,50],[-112,50]],'#23123e');c.restore();}

export class StageArt {
  constructor(){this.cache=new Map();}
  prepare(stage){
    if(this.cache.has(stage.id))return this.cache.get(stage.id);
    const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=720;
    const c=canvas.getContext('2d');c.translate(80,0);c.lineJoin='round';c.lineCap='round';
    if(stage.id==='foundry')this.foundry(c);else if(stage.id==='skyrail')this.sanctuary(c);else this.storm(c);
    this.floor(c,stage);this.cache.set(stage.id,canvas);return canvas;
  }
  foundry(c){
    c.fillStyle=gradient(c,0,625,['#1e1b4b','#bd285b','#ff4e50','#f9d423']);c.fillRect(-80,0,1440,720);
    glow(c,1005,290,290,'#ffb23d88');oval(c,1005,287,96,96,'#fff4b1');oval(c,1005,287,79,79,'#fff7c8');
    for(let i=0;i<5;i++){c.save();c.globalAlpha=.035+i*.006;poly(c,[[990+i*9,235],[1020+i*12,245],[390+i*170,616],[240+i*145,616]],'#fff8c4');c.restore();}
    for(let i=0;i<20;i++){const x=i*75-90;const h=60+(i*47)%170;poly(c,[[x,518],[x+48,518],[x+48,518-h],[x+24,500-h],[x,518-h]],i%2?'#81365b':'#6b3055');if(i%3===0){c.fillStyle='#6b3055';c.fillRect(x+17,480-h,10,55);}}
    clockTower(c,293,462,.8);clockTower(c,1152,492,.54);
    gear(c,1050,473,139,.2,'#5e2d4c');gear(c,1190,471,77,-.4,'#733248');gear(c,128,490,108,-.1,'#6f2d47');
    for(let side=0;side<2;side++){c.save();c.translate(side?1280:0,0);c.scale(side?-1:1,1);poly(c,[[-80,295],[40,295],[62,328],[62,611],[-80,611]],gradient(c,320,600,['#43234a','#252040']),'#ef855055',2);for(let j=0;j<10;j++){line(c,[[-70,330+j*27],[53,330+j*27]],'#b65b4338',1);if(j%2)line(c,[[j%3*19,330+j*27],[j%3*19,357+j*27]],'#a7504838',1);}arch(c,0,602,66,145,'#ff782c','#d36f33');for(let k=0;k<4;k++)line(c,[[-24+k*16,478],[-24+k*16,607]],'#341f3a',5);bell(c,94,317,.88);c.restore();}
    line(c,[[-90,393],[1360,336]],'#5f27465c',4);line(c,[[-90,400],[1360,343]],'#f4bc6380',1);
    c.save();c.globalAlpha=.12;for(let i=0;i<8;i++)oval(c,i*195-30,375+(i*31)%112,103,8,'#ffeb9e');c.restore();
  }
  sanctuary(c){
    c.fillStyle=gradient(c,0,630,['#03529e','#0284c7','#7dd3fc']);c.fillRect(-80,0,1440,720);
    glow(c,1020,201,223,'#fff4b35c');oval(c,1020,201,64,64,'#fff4b1');
    cloud(c,140,252,.9);cloud(c,599,191,.72);cloud(c,1028,339,1.2);cloud(c,390,452,1.5);
    for(let i=0;i<8;i++){const x=i*200-90;poly(c,[[x,550],[x+40,360-(i%3)*47],[x+105,323-(i%3)*55],[x+157,545]],i%2?'#2489b9':'#3676a9');poly(c,[[x+40,360-(i%3)*47],[x+105,323-(i%3)*55],[x+91,477]],'#71c5cf77');}
    temple(c,327,530,.84);temple(c,965,524,.6);temple(c,642,444,.35);
    for(const side of [0,1]){c.save();c.translate(side?1280:0,0);c.scale(side?-1:1,1);poly(c,[[-80,234],[56,234],[57,610],[-80,610]],gradient(c,230,610,['#0d8d8b','#086574','#07364e']),'#98f4d180',2);c.fillStyle='#7cf4c8';c.fillRect(45,252,4,330);for(let i=0;i<7;i++){line(c,[[-60,270+i*46],[53,270+i*46]],'#3dc5af',2);poly(c,[[12,284+i*46],[28,300+i*46],[12,315+i*46],[-4,300+i*46]],'#056275','#5ed8b8',1);}poly(c,[[-82,234],[-30,188],[62,212],[79,239]],'#0a6f76','#e7d27c',3);bell(c,94,333,.9);c.restore();}
    line(c,[[0,290],[180,320],[372,285]],'#314360',2);line(c,[[895,270],[1080,305],[1300,263]],'#314360',2);
  }
  storm(c){
    c.fillStyle=gradient(c,0,630,['#150d37','#311042','#6d28d9','#5337aa']);c.fillRect(-80,0,1440,720);
    for(let i=0;i<7;i++){const x=i*223-80;oval(c,x,198+i%3*42,185,54,i%2?'#241347':'#39175b');oval(c,x+70,213+i%3*42,137,33,'#45256c');}
    for(let i=0;i<10;i++){const x=i*168-80;poly(c,[[x,585],[x+45,369-(i%3)*45],[x+76,352-(i%3)*45],[x+151,585]],i%2?'#392460':'#30204f');}
    citadel(c,337,491,.95);citadel(c,999,480,.69);citadel(c,693,470,.43);
    for(const side of [0,1]){c.save();c.translate(side?1280:0,0);c.scale(side?-1:1,1);poly(c,[[-80,260],[61,260],[67,612],[-80,612]],gradient(c,260,610,['#3b1965','#241748','#161335']),'#9d55d1',2);for(let j=0;j<10;j++){line(c,[[-70,288+j*32],[63,288+j*32]],'#7239a0',1);line(c,[[j%2?23:-31,288+j*32],[j%2?23:-31,320+j*32]],'#7239a0',1);}poly(c,[[-76,263],[-76,225],[-47,225],[-47,246],[-15,246],[-15,225],[14,225],[14,247],[46,247],[46,225],[73,225],[73,263]],'#281242','#b179e4',2);bell(c,109,321,.85);c.restore();}
    poly(c,[[450,515],[474,500],[800,500],[824,515]],'#45d4ee35');
  }
  floor(c,stage){
    const storm=stage.id==='moss';const azure=stage.id==='skyrail';
    const dark=storm?'#1a1237':azure?'#073554':'#251337';const top=storm?'#3b1b70':azure?'#0b6084':'#471e4c';
    poly(c,[[-80,613],[1360,613],[1400,642],[-120,642]],gradient(c,613,645,[top,storm?'#251847':azure?'#2a7b98':'#6e3046']),dark,2);
    line(c,[[-100,614],[1380,614]],'#fff1bd',4);line(c,[[-100,620],[1380,620]],stage.accent,2);
    for(let i=0;i<23;i++){line(c,[[i*63-80,615],[i*63-60,640]],dark,1);oval(c,i*63-44,627,2,2,stage.accent);}
    c.fillStyle=gradient(c,642,720,[dark,'#100f27']);c.fillRect(-100,642,1480,78);
    for(let i=0;i<11;i++){poly(c,[[i*130-55,645],[i*130+3,710],[i*130+50,645]],dark,stage.id==='skyrail'?'#2f8bb0':'#6a3763',2);}
    for(const x of [56,1224]){poly(c,[[x-13,605],[x+13,605],[x+20,640],[x-20,640]],'#241b3c',stage.accent,1);}
  }
  draw(c,world,t,target){
    const shift=(target-640)*.035;
    c.drawImage(this.prepare(world.stage),-80-shift,0);
    const focus=c.createRadialGradient(640,505,145,640,505,620);focus.addColorStop(0,'#07172b00');focus.addColorStop(.62,'#07172b14');focus.addColorStop(1,'#07172b78');c.fillStyle=focus;c.fillRect(-80,0,1440,720);
    const id=world.stage.id;
    if(id==='foundry'){
      c.save();c.globalAlpha=.8;gear(c,1100-shift,479,91,t*.08,'#733148');c.restore();
      for(let i=0;i<43;i++){const x=(i*73+t*(12+i%4*5))%1400-60;const y=610-((i*51+t*(19+i%6*5))%421);c.save();c.globalAlpha=.2+(i%5)*.13;c.fillStyle=i%3?'#ffd66d':'#ff6c31';c.translate(x,y);c.rotate(t+i);c.fillRect(-1,-1,i%4?2:4,i%4?4:7);c.restore();}
      glow(c,26,571,113,'#ff873d40');glow(c,1252,571,113,'#ff873d40');
    }else if(id==='skyrail'){
      for(const [x,y] of [[165,323],[1114,312],[358,278],[935,266]]){c.save();c.translate(x,y);c.rotate(Math.sin(t*1.6+x)*.045);line(c,[[0,-31],[0,-13]],'#343655',1);glow(c,0,9,39,'#ff593655');oval(c,0,6,13,21,'#e83a45');oval(c,-3,3,8,19,'#ff6752');for(let i=-1;i<=1;i++)line(c,[[i*6,-12],[i*8,22]],'#a51e50',1);line(c,[[-10,-14],[10,-14]],'#ffd481',4);line(c,[[-9,26],[9,26]],'#ffc469',3);line(c,[[0,26],[0,43]],'#f4b55c',2);c.restore();}
      for(let i=0;i<14;i++)oval(c,(i*111+t*18)%1380-50,466+(i*41)%126,2.5,1,'#fff4afaa');
    }else{
      const flash=(world.tick%311);if(flash<7){c.save();c.globalAlpha=(7-flash)*.025;c.fillStyle='#99eaff';c.fillRect(-80,0,1440,614);c.restore();const bx=760;const path=[[bx,125],[bx-36,193],[bx+2,193],[bx-49,272],[bx-25,265],[bx-81,349]];c.save();c.shadowColor='#22d3ee';c.shadowBlur=21;line(c,path,'#22d3ee',7);line(c,path,'#edffff',2);c.restore();}
      for(const x of [79,1200]){line(c,[[x,594],[x,473]],'#36244a',8);poly(c,[[x-18,478],[x+18,478],[x+11,499],[x-11,499]],'#8e4b65','#e2a878',2);glow(c,x,457,89,'#ff6c2d66');for(let i=0;i<4;i++){c.fillStyle=i%2?'#ffb437':'#ff4f32';c.beginPath();c.moveTo(x-15+i*5,478);c.quadraticCurveTo(x-31+Math.sin(t*12+i)*12,445,x+Math.sin(t*9+i)*12,416-i*2);c.quadraticCurveTo(x+22,449,x+12,478);c.fill();}oval(c,x,470,6,13,'#fff5a2');}
      c.save();c.globalAlpha=.2;for(let i=0;i<46;i++){const x=(i*91-t*61)%1400;const y=(i*51+t*310)%600;line(c,[[x,y],[x-13,y+25]],'#8ccfff',1);}c.restore();
    }
  }
}
