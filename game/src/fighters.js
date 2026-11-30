import { makeCloth } from './fighter-rig.js';

// Sixty-Hz frame data: reach, damage, startup, active and recovery.
export const FIGHTERS = [
  { id:'ember',name:'Ember',title:'The kiln runner',role:'Rushdown',color:'#ff5b3a',light:'#ffedba',shade:'#9a2547',skin:'#e5ac84',speed:4.5,weight:1,width:25,height:170,
    special:'Kiln Rush',wave:'Cinder Bell',superName:'Solar Furnace',description:'Three quick body blows, a sliding sweep and a scorching bell wave. Forward-special closes distance.',
    lightMove:[100,58,5,4,13],heavyMove:[143,100,13,5,23],specialMove:[126,127,11,8,29],waveMove:[100,86,15,4,27],waveSpeed:9.5 },
  { id:'coil',name:'Coil',title:'The arc keeper',role:'Reach & zoning',color:'#16d6dd',light:'#d8fff0',shade:'#165c9b',skin:'#ba9277',speed:3.8,weight:1,width:23,height:182,
    special:'Spindle Lunge',wave:'Arc Spindle',superName:'Thousand Arcs',description:'Control space with a crescent spear and a slow, far-reaching bell wave. A rising cut catches jumps.',
    lightMove:[119,56,6,4,16],heavyMove:[203,105,16,6,28],specialMove:[161,116,13,8,29],waveMove:[100,105,18,4,31],waveSpeed:7.5 },
  { id:'brine',name:'Brine',title:'The salvage giant',role:'Grappler & counter',color:'#ffbf47',light:'#fff1bc',shade:'#82512b',skin:'#a5c6c3',speed:3.05,weight:1.45,width:37,height:179,
    special:'Anchor Drive',wave:'Tidal Bell',superName:'Dreadnought Toll',description:'Heavy anchor slams, a crushing wave and close throws. Back-special holds the Iron Reversal counter.',
    lightMove:[105,68,7,5,17],heavyMove:[151,145,18,6,32],specialMove:[160,150,16,8,29],waveMove:[100,114,23,5,33],waveSpeed:6 },
  { id:'luma',name:'Luma',title:'The signal thief',role:'Air & misdirection',color:'#c188ff',light:'#f7e1ff',shade:'#59378e',skin:'#d7a582',speed:5,weight:.85,width:23,height:164,
    special:'Feather Circuit',wave:'Prism Feather',superName:'Violet Requiem',description:'A fast three-strike string, a rising talon and a darting feather wave. Dash and air juggles reward timing.',
    lightMove:[99,49,4,4,12],heavyMove:[153,88,11,5,22],specialMove:[159,115,10,8,28],waveMove:[100,78,12,5,23],waveSpeed:11.5 }
];

export const STAGES = [
  {id:'foundry',name:'Sunset Foundry Rooftop',place:'Bellforge upper foundry',description:'Clockwork rooftops beneath a burning golden sky.',sky:['#1e1b4b','#ff4e50','#f9d423'],dark:'#25173f',mid:'#81365b',accent:'#ffd778',weather:'embers'},
  {id:'skyrail',name:'Azure Sky-Bell Sanctuary',place:'The sky-bell monastery',description:'Cobalt heavens, jade temples and crimson lanterns.',sky:['#0284c7','#35b5e8','#7dd3fc'],dark:'#0a365c',mid:'#258dbe',accent:'#c0fff1',weather:'petals'},
  {id:'moss',name:'Storm Citadel',place:'The thunder crown',description:'Violet storm towers cut by cyan lightning and fire.',sky:['#311042','#4b1b88','#6d28d9'],dark:'#1e153b',mid:'#54267d',accent:'#22d3ee',weather:'storm'}
];

export function createFighter(index,side,costume=0,weapon=0){
  const spec=FIGHTERS[index];
  return {spec,index,side,costume,weapon,x:side?870:410,y:0,vx:0,vy:0,facing:side?-1:1,hp:1000,guard:100,meter:0,wins:0,state:'idle',age:0,attack:null,stun:0,down:0,invulnerable:0,flash:0,dash:0,dashDir:1,parry:0,parryLock:0,lastGuard:false,low:false,buffer:[],combo:0,comboDamage:0,comboAge:0,receivedChain:0,recoverGuard:0,trail:[],lastMove:'',damageTaken:0,wallBounced:false,cloth:makeCloth()};
}

export function createAttack(fighter,command){
  const kind=command.kind,direction=command.direction??'neutral',airborne=fighter.y>12;
  const chainIndex=kind==='light'?Math.min(3,command.chainIndex||1):0;
  const superMove=kind==='special'&&fighter.meter>=100;
  const neutralWave=kind==='special'&&direction==='neutral'&&!airborne;
  const data=kind==='light'?fighter.spec.lightMove:kind==='heavy'?fighter.spec.heavyMove:kind==='throw'?[80,fighter.spec.id==='brine'?205:145,7,3,31]:neutralWave?fighter.spec.waveMove:fighter.spec.specialMove;
  let [reach,damage,startup,active,recovery]=data;
  let name=kind==='light'?['','Quick strike','Cross strike','Finishing hook'][chainIndex]:kind==='heavy'?'Overhead slam':kind==='throw'?'Anchor throw':neutralWave?fighter.spec.wave:fighter.spec.special;
  let pose=kind==='light'?['','jab','cross','hook'][chainIndex]:kind==='heavy'?'slam':kind==='throw'?'throw':neutralWave?'projectile':'drive';
  let level=kind==='heavy'||airborne?'high':'mid',knockdown=kind==='throw'?34:0,lift=0,projectile=neutralWave;
  let counter=kind==='special'&&fighter.spec.id==='brine'&&direction==='back'&&!airborne;
  if(chainIndex>1){reach+=chainIndex*6;startup=chainIndex===2?4:6;damage=Math.round(damage*(chainIndex===2?.9:1.18));}
  if(direction==='down'&&!airborne&&kind!=='throw'){
    level='low';name=kind==='light'?'Low strike':'Low sweep slide';pose='sweep';reach+=14;damage*=.88;startup+=2;knockdown=kind==='light'?0:30;projectile=false;counter=false;
  }
  if(direction==='up'&&kind==='special'){
    name='Rising launcher';pose='launcher';level='mid';reach=108;damage=112;startup=7;active=10;recovery=32;lift=15;knockdown=32;projectile=false;counter=false;
  }
  if(counter){name='Iron Reversal';pose='counter';startup=24;active=5;recovery=29;}
  if(airborne){name=kind==='heavy'?'Falling strike':kind==='special'?'Air circuit':name;pose=kind==='heavy'?'slam':pose;projectile=false;counter=false;level='high';}
  if(superMove){name=fighter.spec.superName;pose='super';damage=105;reach=1280;startup=10;active=22;recovery=35;knockdown=40;projectile=false;counter=false;}
  return {kind,direction,name,pose,chainIndex,reach,damage,startup,active,recovery,total:startup+active+recovery,level,knockdown,lift,projectile,counter,superMove,airborne,frame:0,connected:false,spent:false,nextHitFrame:0,hits:0};
}
