import { Background } from './backgrounds.js';
import { glow, roundRect } from './draw.js';
import { drawIcon } from './icons.js';

// Silhouettes and lighting for the objects the party actually encounters. Coordinates are on
// a 480 × 390 plate. Painting a plate only when resized keeps event menus free of a render loop.
const gold = '#e9c079', ice = '#a7d4e2', lilac = '#c0a3e0', ember = '#de8057';
function props(ctx) {
  const wire = (points, color = gold, size = 3) => {
    ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  };
  const plate = (x,y,w,h,color = '#2d2434', edge = '#8b6850', r = 7) => {
    roundRect(ctx,x,y,w,h,r); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
  };
  const disc = (x,y,r,color, rim = null) => {
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle = color; ctx.fill();
    if (rim) {ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke();}
  };
  const light = (x,y,r,color=gold) => { glow(ctx,x,y,r,color,.46); disc(x,y,r*.12,color); };
  const strips = (x,y,n,span,color=gold) => { for(let i=0;i<n;i++) wire([[x,y+i*8],[x+span-(i%4)*7,y+i*8]],color,1.5); };
  const shell = (x,y,w,h,color=gold) => {
    plate(x+7,y+9,w,h,'#120f19','#392b30'); plate(x,y,w,h,'#3e2a32',color,12);
    plate(x+8,y+8,w-16,h-16,'#191923','#806448');
    for(const [u,v] of [[x+6,y+6],[x+w-6,y+6],[x+6,y+h-6],[x+w-6,y+h-6]]) disc(u,v,2.5,color);
  };
  const card = (x,y,angle,color) => {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);plate(-24,-35,48,70,'#42303b',color,4);
    plate(-18,-29,36,58,'#211b26','#776143',2);drawIcon(ctx,'star',0,-2,10,color);ctx.restore();
  };
  const spiral = (x,y,r,color) => {
    for(let i=0;i<3;i++) {ctx.beginPath();ctx.ellipse(x,y,r-i*9,r*.78-i*6,i*.55-.5,.2,Math.PI*1.8);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();}
  };
  const gear = (x,y,r,color=gold) => {
    disc(x,y,r,'#28232c',color);
    for(let i=0;i<12;i++) {const a=i*Math.PI/6;wire([[x+Math.cos(a)*r*.83,y+Math.sin(a)*r*.83],[x+Math.cos(a)*(r+4),y+Math.sin(a)*(r+4)]],color,4);}
    disc(x,y,r*.32,'#15151d',color);
  };
  return {ctx,wire,plate,disc,light,strips,shell,card,spiral,gear};
}
const col = {
  tutorial_kiosk: gold, discard_belt: ember, save_point: ice, patch_notes: gold, rust_oracle: lilac,
  vending: ice, cable_garden: '#99d099', mech_archive: gold, duplicate_bug: lilac, signal_choir: ice,
  dev_door: ember, variant_press: gold, unfinished_npc: lilac, core_dump: ember, recursive_merchant: ice,
  dev_confession: lilac, frozen_frame: ice, echo_chamber_event: lilac, last_checkpoint: ice, stray_pack: gold, grease_monkey: ember,
};
const eventArt = {
  tutorial_kiosk({shell,plate,wire,light,ctx,strips}) {
    shell(-65,-105,130,158); plate(-43,-78,86,60,'#193c48',ice); drawIcon(ctx,'question',0,-48,28,ice);
    strips(-30,-2,4,62); wire([[-40,52],[-44,89],[-65,89]],gold,7);wire([[40,52],[44,89],[65,89]],gold,7);light(48,-94,20);
  },
  discard_belt({plate,wire,ctx,disc,card,light}) {
    plate(-142,-22,284,90,'#352730',ember);for(let i=-124;i<144;i+=31) disc(i,48,11,'#1c1a21',gold);
    for(let i=0;i<4;i++) card(-90+i*48,-31-i*10,i*.09-.45,i===3?ember:gold);
    for(let i=0;i<8;i++) wire([[-127+i*27,15],[-109+i*27,15]],ember,1.5);
    light(94,-62,64,ember);drawIcon(ctx,'flame',103,-82,30,ember);
  },
  save_point({plate,disc,spiral,light,wire}) {
    plate(-80,46,160,44,'#252433',ice);wire([[-65,66],[0,79],[65,66]],gold,3);
    for(let i=0;i<3;i++) disc(0,21-i*25,26-i*5,'#213745',ice);
    spiral(0,-21,54,ice);light(0,-30,96,ice);
  },
  patch_notes({plate,ctx,strips,disc,wire,light}) {
    ctx.rotate(-.11);plate(-65,-104,132,186,'#bd9969','#f2dca9');
    plate(-78,-113,156,15,'#47313a',gold);plate(-77,74,155,14,'#47313a',gold);
    strips(-43,-72,13,83,'#6d4a4c');disc(35,48,22,'#943d40',ember);wire([[25,47],[33,54],[46,39]],gold,3);light(44,50,42,ember);
  },
  rust_oracle({shell,plate,disc,spiral,light,wire}) {
    shell(-95,-62,190,133,lilac);plate(-62,-41,124,78,'#392747',lilac);
    spiral(0,-2,42,lilac);disc(0,-2,13,ice);disc(0,-2,6,'#151525');light(0,-2,59,lilac);
    wire([[-78,-59],[-104,-96],[-126,-99]],gold,4);wire([[72,-59],[98,-103],[122,-105]],gold,4);
  },
  vending({shell,plate,light,card,disc}) {
    shell(-79,-120,158,210,ice);plate(-55,-96,90,112,'#1f3642',ice);
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) {plate(-49+j*43,-91+i*34,39,28,'#414053','#93a2a5');disc(-30+j*43,-78+i*34,4,i%2?gold:lilac);}
    light(51,-48,33,ice);plate(43,-68,15,42,'#273a49',gold);plate(-51,44,99,24,'#171822',ice);card(-9,65,.17,gold);
  },
  cable_garden({wire,light,disc,plate}) {
    plate(-105,62,210,34,'#2c2730','#84a17b');
    for(let i=0;i<7;i++) {const x=(i-3)*29;const y=-73+(i%3)*18;wire([[x*.6,72],[x*1.15,23],[x*.82,-14],[x,y]],'#698c79',6);light(x,y,35,i%2?'#9ed39b':ice);disc(x+8,y-7,8,'#52775b',gold);}
  },
  mech_archive({shell,plate,strips,wire,light}) {
    for(let i=0;i<4;i++) {const x=-133+i*61;shell(x,-91+(i%2)*10,53,166);for(let j=0;j<5;j++) plate(x+12,-65+(i%2)*10+j*22,30,12,'#4b3942',gold,2);}
    wire([[-133,-110],[29,-110],[45,-93],[45,-41]],ice,5);light(45,-41,35,ice);strips(-110,87,2,212,gold);
  },
  duplicate_bug({spiral,card,light,wire}) {
    spiral(28,-10,83,lilac);spiral(-30,7,75,ice);card(-40,10,-.28,ice);card(40,-7,.33,lilac);
    light(8,-14,65,lilac);wire([[-110,52],[-57,53],[-12,-54],[24,57],[104,50]],ice,1.5);
  },
  signal_choir({shell,disc,wire,light}) {
    for(let i=0;i<3;i++) {const x=(i-1)*76;const h=118-Math.abs(i-1)*24;shell(x-29,-h+18,57,h,ice);disc(x,-h+40,13,'#263e4b',ice);disc(x,-10,18,'#253340',gold);light(x,-h+40,30,ice);}
    wire(Array.from({length:29},(_,i)=>[-110+i*8,43+18*Math.sin(i*.63)*Math.cos(i*.17)]),ice,3);
  },
  dev_door({shell,plate,wire,light}) {
    shell(-66,-120,132,205,ember);plate(-37,-98,74,155,'#382733',gold);
    wire([[0,-95],[0,56]],ember,2);plate(-13,-34,26,37,'#1d1925',gold);light(0,-14,42,ember);
    for(let i=0;i<6;i++) wire([[-60+i*21,85],[-46+i*21,69]],gold,4);
  },
  variant_press({shell,gear,plate,wire,card,light}) {
    shell(-99,-92,198,179,gold);gear(-68,-54,26);gear(67,-54,26);plate(-42,24,84,44,'#613746',ember);
    wire([[0,-79],[0,-35],[0,-10]],gold,17);card(19,38,.37,lilac);light(0,10,43,ember);
  },
  unfinished_npc({disc,wire,plate,light}) {
    light(0,-25,112,lilac);disc(-8,-62,26,'#313249',lilac);
    wire([[-8,-35],[-8,29],[-34,75]],lilac,9);wire([[-8,29],[15,76]],lilac,9);wire([[-8,-14],[-53,11]],ice,7);
    for(let i=0;i<13;i++) plate(15+(i*37)%105,-73+(i*27)%154,6+(i%3)*3,6,'#836d99',lilac,1);
  },
  core_dump({ctx,shell,plate,light,strips,wire}) {
    ctx.rotate(.1);shell(-106,-84,191,135,ember);plate(-78,-61,137,78,'#4f2836',ember);strips(-64,-43,6,98,'#e59875');
    wire([[-96,50],[-112,78],[-7,86],[88,76],[120,66]],gold,8);light(66,-39,70,ember);
    for(let i=0;i<6;i++) plate(-105+(i*43)%203,64+(i*11)%29,14,9,'#4a3844',gold,1);
  },
  recursive_merchant({shell,disc,plate,light,strips,gear}) {
    for(let i=2;i>=0;i--) {const s=1-i*.22; shell(-71*s+i*41,-95*s,131*s,117*s,i%2?gold:ice);disc(-5*s+i*41,-66*s,19*s,'#405463',ice);light(-5*s+i*41,-65*s,36*s,ice);strips(-38*s+i*41,-31*s,4,39*s);}
    plate(-120,43,240,43,'#382a34',gold);gear(81,29,12);gear(99,36,8);
  },
  dev_confession({shell,plate,light,wire,ctx}) {
    shell(-78,-119,156,208,lilac);plate(-52,-98,104,160,'#42335a',lilac);light(18,-20,116,lilac);
    ctx.save();ctx.transform(1,.19,0,1,0,0);plate(-62,-85,61,151,'#2a2436',gold);ctx.restore();
    wire([[-10,77],[73,77],[134,98]],ice,3);wire([[28,-34],[27,4],[48,30]],'#d8c1ee',9);
  },
  frozen_frame({disc,wire,light,card}) {
    disc(0,-8,86,'#262e42',ice);disc(0,-8,71,'#212535','#8975ae');
    for(let i=0;i<12;i++) {const a=i*Math.PI/6;wire([[Math.cos(a)*61,Math.sin(a)*61-8],[Math.cos(a)*67,Math.sin(a)*67-8]],ice,3);}
    wire([[3,-56],[0,-8],[42,1]],gold,5);light(0,-8,52,ice);card(55,65,.32,lilac);
  },
  echo_chamber_event({plate,wire,light,spiral}) {
    for(let i=0;i<7;i++) {const d=1-i*.12; plate(-125*d,-104*d,250*d,205*d,'#2b2032',i%2?lilac:ice,16);}
    spiral(0,-4,34,lilac);light(0,-4,58,ice);wire([[-124,103],[0,22],[122,102]],lilac,2);
  },
  last_checkpoint({plate,wire,spiral,light,disc}) {
    plate(-89,52,178,32,'#26233b',lilac);wire([[-104,30],[-35,66],[-23,37],[10,61],[47,48],[83,56]],gold,5);
    disc(0,-11,40,'#334359',ice);spiral(0,-11,54,ice);light(0,-19,114,ice);wire([[-8,-48],[-19,-21],[2,-7],[-7,25]],gold,2);
  },
  stray_pack({ctx,plate,card,wire,light}) {
    card(-44,13,-.34,ice);card(39,-8,.25,lilac);ctx.rotate(-.14);plate(-39,-91,87,152,'#624537',gold);
    plate(-30,-75,69,105,'#452d3c',gold);drawIcon(ctx,'star',3,-23,31,gold);
    for(let i=0;i<8;i++) wire([[-34+i*10,-89],[-34+i*10,-81]],gold,2);light(1,-16,48,gold);
  },
  grease_monkey({gear,wire,plate,light,ctx}) {
    plate(-135,29,270,63,'#473438',gold);gear(-71,-8,30,ember);gear(-21,9,24,gold);gear(100,14,15);
    ctx.save(); ctx.rotate(-.47); drawIcon(ctx,'wrench',50,-41,39,ice);ctx.restore();
    wire([[-105,74],[-91,54],[-64,70],[-45,58],[50,72]],ember,3);light(59,-25,43,ember);
  },
};
export const illustratedEvents = Object.freeze(Object.keys(eventArt));

export function eventPlate(canvas, id, act) {
  const ctx = canvas.getContext('2d');
  const background = new Background(act, 2);
  const paint = () => {
    const box = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(box.width)), h = Math.max(1, Math.floor(box.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    background.draw(ctx, 1.25, w, h, dpr);
    const shade = ctx.createLinearGradient(0,0,w,h);
    shade.addColorStop(0,'#1b1225d9'); shade.addColorStop(.57,'#21172862'); shade.addColorStop(1,'#120f19e9');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    const scale=Math.min(w/425,h/350);
    ctx.save();ctx.translate(w*.50,h*.53);ctx.scale(scale,scale);
    glow(ctx,0,-23,170,col[id]||gold,.32);
    ctx.beginPath();ctx.ellipse(0,101,137,12,0,0,Math.PI*2);ctx.fillStyle='#120e18bb';ctx.fill();
    eventArt[id]?.(props(ctx));
    ctx.restore();
  };
  const observer = new ResizeObserver(paint);
  observer.observe(canvas);
  paint();
  return () => observer.disconnect();
}
