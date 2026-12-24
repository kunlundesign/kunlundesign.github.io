// One repeat of the curved wall, including its architectural finishes. The
// design grid is 200 units per metre high. The centre of each picture is at
// y = 850, so decoration stays outside the largest frame's sight line.
export const FINISHES = {
  song: {
    ceiling:'#091e20', plaster:'#204944', haze:'#47615a', light:'#e5efcb', wash:.31,
    timber:'#39251d', trim:'#dfb471', dado:1106, panels:3,
    frame:{width:.044,side:'#291a16',edge:'#ab814b',bead:'#edd89f',face:'#593928',lip:'#d2b67b'}
  },
  gothic: {
    ceiling:'#0f1126', plaster:'#202a52', haze:'#383b5c', light:'#edce9d', wash:.25,
    timber:'#392126', trim:'#d6ac65', dado:1094, panels:3,
    frame:{width:.071,side:'#634118',edge:'#dfac56',bead:'#fff3c0',face:'#936328',lip:'#f3c975'}
  },
  enlightenment: {
    ceiling:'#422e36', plaster:'#936e70', haze:'#977771', light:'#ffeac6', wash:.39,
    timber:'#715047', trim:'#f4ce8c', dado:1092, panels:2,
    frame:{width:.061,side:'#905c35',edge:'#deb16b',bead:'#ffeab7',face:'#c6914c',lip:'#fce0ac'}
  },
  midcentury: {
    ceiling:'#0a181e', plaster:'#193744', haze:'#334951', light:'#dce9cb', wash:.31,
    timber:'#473427', trim:'#c49254', dado:1128, panels:4,
    frame:{width:.032,side:'#141312',edge:'#ab754c',bead:'#eaca96',face:'#2b2724',lip:'#9e856b'}
  },
  renaissance: {
    ceiling:'#0a1c17', plaster:'#103b2d', haze:'#30483a', light:'#e6d99b', wash:.31,
    timber:'#4b3021', trim:'#c1985b', dado:1098, panels:2,
    frame:{width:.057,side:'#79512d',edge:'#d5a15c',bead:'#ffe2a2',face:'#b78846',lip:'#f7ce86'}
  },
  baroque: {
    ceiling:'#240d13', plaster:'#651d2b', haze:'#5a2f32', light:'#ffca83', wash:.32,
    timber:'#421d19', trim:'#edbd73', dado:1086, panels:2,
    frame:{width:.084,side:'#6b3d1d',edge:'#e5a954',bead:'#fff1bd',face:'#966126',lip:'#ffd68b'}
  },
  romantic: {
    ceiling:'#0d1925', plaster:'#223f57', haze:'#425369', light:'#e4e8dc', wash:.31,
    timber:'#1e3243', trim:'#b5bdc4', dado:1100, panels:3,
    frame:{width:.059,side:'#705033',edge:'#c89660',bead:'#fee5b8',face:'#ab8052',lip:'#ffe1a8'}
  },
  impressionism: {
    ceiling:'#45584c', plaster:'#879989', haze:'#84958a', light:'#fff2ce', wash:.6,
    timber:'#bdb89d', trim:'#fff1ce', dado:1090, panels:2,
    frame:{width:.044,side:'#83633a',edge:'#d8b572',bead:'#fff0c9',face:'#c6a468',lip:'#fcedbe'}
  },
  post: {
    ceiling:'#311b16', plaster:'#82412c', haze:'#805444', light:'#ffd797', wash:.33,
    timber:'#50291d', trim:'#ddab68', dado:1106, panels:3,
    frame:{width:.055,side:'#442318',edge:'#cd9957',bead:'#eec487',face:'#75432b',lip:'#f7d08d'}
  },
  modern: {
    ceiling:'#1a1714', plaster:'#524334', haze:'#635443', light:'#ffdb9b', wash:.32,
    timber:'#272320', trim:'#bc9159', dado:1158, panels:1,
    frame:{width:.036,side:'#171817',edge:'#a28453',bead:'#eac897',face:'#252421',lip:'#dab479'}
  }
};

const HEIGHT=1240;
let grain;
function grainTile(){
  if(grain)return grain;
  const c=grain=document.createElement('canvas');c.width=c.height=160;
  const g=c.getContext('2d'),px=g.createImageData(160,160);
  let seed=41;
  for(let j=0;j<px.data.length;j+=4){
    seed=(seed*16807)%2147483647;
    const v=seed/2147483647;
    px.data[j]=px.data[j+1]=px.data[j+2]=v>.5?255:0;
    px.data[j+3]=Math.round(Math.abs(v-.5)*19);
  }
  g.putImageData(px,0,0);return c;
}

function gradient(c,x,y,X,Y,stops){
  const g=c.createLinearGradient(x,y,X,Y);
  for(const [pos,col] of stops)g.addColorStop(pos,col);
  return g;
}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
function line(c,x,y,X,Y,col,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function relief(c,path,light,dark,width=2,offset=2){
  c.save();c.lineWidth=width;c.translate(0,offset);c.strokeStyle=dark;c.stroke(path);
  c.translate(0,-offset);c.strokeStyle=light;c.stroke(path);c.restore();
}
function oval(c,x,y,rx,ry,col,rotation=0){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);c.fill();
}
function mirror(c,x,y,draw){
  for(const direction of [1,-1]){
    c.save();c.translate(x,y);c.scale(direction,1);draw();c.restore();
  }
}
function rosette(c,x,y,r,tint,n=8){
  c.save();c.translate(x,y);
  for(let i=0;i<n;i++){
    c.rotate(Math.PI*2/n);oval(c,0,r*.58,r*.18,r*.42,tint);
  }
  oval(c,0,0,r*.23,r*.23,tint);c.restore();
}
function pool(c,x,y,rx,ry,col,strength){
  c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha=strength;
  const g=c.createRadialGradient(0,0,0,0,0,1);
  for(const [t,alpha] of [[0,'ff'],[.29,'ed'],[.52,'af'],[.78,'3e'],[.94,'07'],[1,'00']])g.addColorStop(t,col+alpha);
  rect(c,-1,-1,2,2,g);c.restore();
}
// An ogee moulding with a narrow light-catching edge and a cast shadow.
function rail(c,w,y,h,paint,rim){
  rect(c,0,y-5,w,h+22,gradient(c,0,y-5,0,y+h+17,[[0,'#09030100'],[.18,'#09030152'],[.67,'#09030199'],[1,'#09030100']]));
  rect(c,0,y,w,h,paint);
  rect(c,0,y,w,h,gradient(c,0,y,0,y+h,[[0,'#fffbd676'],[.08,'#ffeac428'],[.28,'#00000069'],[.32,'#100a0460'],[.42,'#ffe6ba2e'],[.78,'#11080016'],[.87,'#160d044d'],[1,'#0e0704a0']]));
  if(rim)rect(c,0,y+h*.32,w,1.7,rim);
}
function upright(c,x,y,w,h,colour){
  rect(c,x,y,w,h,colour);
  rect(c,x,y,w,h,gradient(c,x,y,x+w,y,[[0,'#07050465'],[.08,'#fff2cc24'],[.17,'#21170750'],[.23,'#f8db9c24'],[.62,'#00000005'],[.83,'#13080049'],[.91,'#f2daa12c'],[1,'#0906009a']]));
}
function inset(c,x,y,w,h,light,dark,radius=0,weight=2){
  const path=new Path2D();
  if(!radius)path.rect(x,y,w,h);
  else{
    const r=radius;
    path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w-r,y+r,x+w,y+r);
    path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w-r,y+h-r,x+w-r,y+h);
    path.lineTo(x+r,y+h);path.quadraticCurveTo(x+r,y+h-r,x,y+h-r);
    path.lineTo(x,y+r);path.quadraticCurveTo(x+r,y+r,x+r,y);path.closePath();
  }
  relief(c,path,light,dark,weight,1.7);
}

function lowerWall(c,w,s,style,blank){
  const y=s.dado,n=blank?1:s.panels,pw=w/n,base=s.timber;
  rect(c,0,y,w,HEIGHT-y,base);
  if(style==='midcentury'){
    const n=blank?18:44;
    for(let i=0;i<n;i++)upright(c,i*w/n,y,w/n+1,HEIGHT-y,base);
    rail(c,w,y,13,'#40332b',s.trim);rail(c,w,HEIGHT-19,18,'#192123','#aa7347');
  }else if(style==='modern'){
    // Blackened bronze skirting and reeded oak beneath the light slot.
    for(let i=0;i<w;i+=5)upright(c,i,y,5,HEIGHT-y,base);
    rect(c,0,y-14,w,15,'#171512');
    rect(c,0,y-14,w,2,s.trim+'b0');rect(c,0,y,w,2,'#ffda837a');
    rect(c,0,y+1,w,26,gradient(c,0,y,0,y+27,[[0,'#ffcc7761'],[1,'#ffcc7700']]));
  }else{
    const pale=style==='impressionism',carved=style==='baroque';
    const hilite=pale?'#fff7dba8':'#ffdeb445',low=pale?'#23190a4d':'#1008039f';
    for(let i=0;i<n;i++){
      const x=i*pw,top=y+35,h=HEIGHT-top-42;
      rect(c,x+10,top-5,pw-20,h+10,'#1208010f');
      inset(c,x+10,top-5,pw-20,h+10,low,hilite,0,3.5);
      inset(c,x+18,top+3,pw-36,h-6,hilite,low,carved?12:0,4);
      inset(c,x+23,top+8,pw-46,h-16,s.trim+(carved?'aa':'4a'),low,carved?11:0,1.4);
      if(carved)rosette(c,x+pw/2,top+h/2,15,s.trim+'8a');
      if(style==='renaissance'){
        const cx=x+pw/2,cy=top+h/2;
        const diamond=new Path2D();diamond.moveTo(cx-39,cy);diamond.lineTo(cx,cy-15);diamond.lineTo(cx+39,cy);diamond.lineTo(cx,cy+15);diamond.closePath();
        relief(c,diamond,s.trim+'89',low,1.6);rosette(c,cx,cy,8,s.trim+'ab');
      }
    }
    rail(c,w,y,25,base,s.trim+'b4');rail(c,w,HEIGHT-34,31,base,s.trim+'50');
    if(carved||pale)rect(c,0,y-6,w,2,s.trim+'77');
  }
  rect(c,0,y,w,HEIGHT-y,gradient(c,0,y,0,HEIGHT,[[0,'#08060200'],[.7,'#0b07051a'],[1,'#0d0806b8']]));
}

// Repeating velvet damask. Both sides of a medallion share one carved vine.
function damask(c,w,y,h,ink){
  c.save();c.beginPath();c.rect(0,y,w,h);c.clip();c.globalAlpha=.105;
  const sprig=new Path2D('M0 -46 C4 -26 28 -25 16 -5 C38 -21 39 8 29 12 C42 -13 18 -4 19 12 C18 23 4 21 0 36 C-1 21 9 14 9 4 C9 -11 0 -15 0 -20 Z');
  const curl=new Path2D('M0 48 C2 26 41 32 40 7 C38 -19 15 -29 20 -43 C24 -52 35 -40 27 -37 M3 45 Q35 34 43 21');
  c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=2;
  const step=w/(w>300?5:2);
  for(let j=0;j<Math.ceil(h/65)+2;j++)for(let k=-1;k<=w/step;k++){
    const cx=step*(k+.5*(j%2)),cy=y+65*j;
    mirror(c,cx,cy,()=>{c.scale(.86,.86);c.fill(sprig);c.stroke(curl);oval(c,36,29,3,7,ink,.8)});
    rosette(c,cx,cy-51,5,ink,5);
  }
  c.restore();
}
function renaissance(c,w,s,blank){
  // Dark green intonaco, recessed fields and a walnut dentil cornice.
  const y=512;
  rect(c,0,y,w,40,'#312319');
  const count=blank?5:12;
  for(let k=0;k<count;k++){
    const x=(k+.5)*w/count;
    inset(c,x-w/count*.41,y+6,w/count*.82,26,'#130c07c2','#fcdba335');
    rosette(c,x,y+19,8,s.trim+'95',6);
  }
  rail(c,w,y-14,17,'#503727',s.trim+'82');rail(c,w,y+36,19,'#483124',s.trim+'a4');
  for(const x of [-10,w-10])upright(c,x,y+55,20,s.dado-y-55,'#173b2e');
  inset(c,26,y+75,w-52,s.dado-y-94,'#09191194','#d4dcb044',0,2.5);
  inset(c,33,y+82,w-66,s.dado-y-108,'#c1b27346','#13180e4a',0,1.1);
}
function baroque(c,w,s,blank){
  damask(c,w,510,s.dado-510,s.trim);
  const y=492;
  rail(c,w,y-26,27,s.timber,s.trim+'87');rail(c,w,y+6,12,s.timber,s.trim+'b8');
  inset(c,13,y+33,w-26,s.dado-y-44,'#dbaf62a8','#260d058c',29,3);
  inset(c,20,y+40,w-40,s.dado-y-58,'#eac2828a','#38170993',28,1.5);
  const swash=new Path2D('M0 35 C20 56 57 71 69 47 C76 32 55 29 53 42 C53 49 63 48 62 44 M18 53 C40 87 88 46 104 54 Q124 65 150 54 M8 23 C14 38 55 43 48 24 C40 9 25 24 36 27');
  mirror(c,w/2,y+14,()=>{
    if(blank)c.scale(.62,.82);
    relief(c,swash,'#deb05ec7','#1a0905bd',3,3);
    oval(c,23,44,5,14,'#edca78a6',-1.15);oval(c,80,50,4,12,'#edca78a6',-.86);
    for(let n=0;n<3;n++)oval(c,8*n,21,4,18-n*2,'#deb568ca',-n*.31);
  });
  rosette(c,w/2,y+53,11,'#f6ce7d');
  for(const x of [32,w-32])for(const v of [y+51,s.dado-31])rosette(c,x,v,11,s.trim+'ba');
}
function romantic(c,w,s,blank){
  // Recessed round arches, blue-grey pilasters and a pale stone spring line.
  const stone='#32495c',y=681,rx=w*.453;
  const arch=(offset)=>{
    const p=new Path2D();p.moveTo(w/2-rx+offset,s.dado);
    p.ellipse(w/2,y,rx-offset,blank?141-offset:228-offset,0,Math.PI,2*Math.PI);
    p.lineTo(w/2+rx-offset,s.dado);return p;
  };
  const field=arch(0);c.fillStyle='#0d1d3022';c.fill(field);
  relief(c,arch(-7),'#516578','#07141e9c',12,6);
  relief(c,field,'#808b8e','#142437a6',3,3);
  relief(c,arch(7),'#c1cace58','#0e1b2d98',1.5);
  for(const x of [0,w]){
    upright(c,x-15,y,30,s.dado-y,stone);
    for(let k=-2;k<=2;k++)line(c,x+5*k,y,x+5*k,s.dado,'#10203361',1.8);
    rect(c,x-25,y-3,50,14,'#152b42');rect(c,x-25,y-4,50,3,'#809197');rect(c,x-21,y+7,42,3,'#a6afa772');
  }
  rail(c,w,382,24,stone,'#adb9ba8b');
}
function impressionism(c,w,s){
  // A bright salon. Pale painted beadwork and scalloped corners.
  const y=514,bright='#f9f6d5a0';
  for(let i=0;i<w;i+=10)line(c,i,y,i,s.dado,'#fff3ce10',1.2);
  rail(c,w,y-16,22,'#b0af92','#f7edd5b3');
  inset(c,22,y+29,w-44,s.dado-y-50,bright,'#16251965',20,5);
  inset(c,34,y+40,w-68,s.dado-y-72,bright,'#3f503c5b',14,1.5);
  for(const x of [36,w-36])for(const v of [y+42,s.dado-35])rosette(c,x,v,10,bright,5);
}
function post(c,w,s,blank){
  // S-curves and leaf sprays in the spirit of turn-of-the-century Paris.
  const y=538;
  rail(c,w,y-20,18,s.timber,s.trim);rail(c,w,y+1,5,s.timber);
  const vine=new Path2D('M0 0 C44 76 152 18 173 72 C188 113 134 106 148 78 C178 56 221 126 216 186 M20 20 C109 90 267 2 267 151 L267 515 Q266 565 202 554');
  const inner=new Path2D('M0 7 C28 90 91 59 116 88 Q133 103 108 111 M248 80 Q267 114 255 178 M266 419 C264 536 174 483 157 556');
  mirror(c,w/2,y,()=>{
    c.scale(w/620,1);
    relief(c,vine,'#e4b472b0','#38160856',2.1);
    relief(c,inner,'#e1ac62b0','#38160866',1.4);
    oval(c,87,46,18,5,s.trim+'b6',-.13);oval(c,129,50,12,4,s.trim+'a4',.22);
    oval(c,245,112,5,22,s.trim+'ab',-.53);oval(c,227,129,5,17,s.trim+'a4',-.57);
    oval(c,252,175,3,11,s.trim+'99',-.11);
    if(!blank)rosette(c,161,87,11,s.trim+'93',5);
  });
  oval(c,w/2,y+21,10,21,'#482a21');oval(c,w/2,y+22,8,18,'#d6a25e');oval(c,w/2,y+22,4,14,'#8c4c27');
  for(const x of [19,w-19])line(c,x,y+8,x,s.dado,s.trim+'63',2);
}
function modern(c,w,s){
  // The bronze reveal conceals a continuous, warm wall-washer.
  const y=553;
  rect(c,0,y-64,w,64,gradient(c,0,y-64,0,y,[[0,'#1b140f00'],[1,'#17120b8c']]));
  rect(c,0,y,w,18,'#1a1511');rect(c,0,y,w,1.5,'#af854f');
  rect(c,0,y+17,w,216,gradient(c,0,y+17,0,y+233,[[0,'#ffdf9ed9'],[.038,'#ffdc9058'],[.2,'#ffda8833'],[1,'#ffda8600']]));
  rect(c,0,y+17,w,3,'#ffe2aa');
  for(const x of [0,w]){
    line(c,x,y+21,x,s.dado-14,'#100c0aba',3);
    line(c,x+2,y+21,x+2,s.dado-14,'#ffde973f',1.5);
  }
  // A restrained stepped brass detail echoes the geometry of the period.
  mirror(c,w/2,0,()=>{
    const x=w/2;
    for(let j=0;j<3;j++){
      const ht=100-21*j;
      const path=new Path2D();path.moveTo(x-11-j*5,s.dado-15);path.lineTo(x-11-j*5,s.dado-ht);path.lineTo(x-55-10*j,s.dado-ht);
      relief(c,path,s.trim+'aa','#1c171222',1.8,1);
    }
  });
}
// Celadon plaster, an openwork timber frieze and gilt key frets.
function song(c,w,s,blank){
  const y=518,brown='#2b1a15',n=blank?4:10,unit=w/n;
  rect(c,0,y-14,w,63,'#152a27');
  for(let k=0;k<n;k++){
    const x=unit*k;
    inset(c,x+2,y-4,unit-4,39,'#845534',brown,0,4);
    inset(c,x+unit*.24,y+6,unit*.52,19,'#aa8456',brown,0,2.5);
    line(c,x+2,y-3,x+unit*.24,y+6,'#836144',3);
    line(c,x+unit-2,y+34,x+unit*.76,y+25,'#836144',3);
  }
  rail(c,w,y-28,18,s.timber,s.trim+'90');rail(c,w,y+38,21,s.timber,s.trim);
  inset(c,24,y+79,w-48,s.dado-y-99,'#101e19a8','#a9c8a34a',0,3);
  for(const x of [0,w])upright(c,x-14,y+60,28,s.dado-y-60,s.timber);
  const key=new Path2D('M0 90V0H90M8 77V28H42V52H28V40M28 27V8H78M0 17H17V0');
  for(const x of [1,-1])for(const v of [1,-1]){
    c.save();c.translate(x===1?36:w-36,v===1?y+90:s.dado-31);c.scale(x,v);
    relief(c,key,s.trim+'94','#17130964',2.2,1);c.restore();
  }
  // Ink-wash ridges repeat without a visible joint above the frieze.
  for(let k=0;k<3;k++){
    const ridge=new Path2D();ridge.moveTo(0,y-26);
    for(let i=0;i<=160;i++){
      const a=2*Math.PI*i/160;
      const v=Math.sin(a*2+k)+.45*Math.sin(5*a+.7*k)+.2*Math.cos(13*a)+.075*Math.sin(31*a+9*k);
      ridge.lineTo(w*i/160,360+k*51+v*35);
    }
    ridge.lineTo(w,y-26);ridge.closePath();c.fillStyle=['#74978b21','#132e2a48','#13282056'][k];c.fill(ridge);
  }
}

// Pointed stone tracery with gold stars on a deep lapis field.
function gothic(c,w,s,blank){
  const stone='#65574c',ox=w/2,top=404,reach=blank?101:275;
  const tracery=pad=>{
    const r=reach-pad,tip=top+pad;
    const arc=new Path2D();arc.moveTo(ox-r,s.dado);arc.lineTo(ox-r,732);
    arc.bezierCurveTo(ox-r,566,ox-r*.58,tip+84,ox,tip);
    arc.bezierCurveTo(ox+r*.58,tip+84,ox+r,566,ox+r,732);arc.lineTo(ox+r,s.dado);return arc;
  };
  relief(c,tracery(-13),'#55483e','#0f0c1bea',24,7);
  relief(c,tracery(-5),'#c79d5e','#1b1825d9',4,3);
  relief(c,tracery(4),stone,'#0e101b85',10,4);
  relief(c,tracery(14),s.trim+'ae','#0d10156e',2,2);
  for(const x of [0,w]){
    upright(c,x-16,726,32,s.dado-726,stone);
    rect(c,x-28,714,56,22,'#453a33');rect(c,x-30,712,60,5,'#ccb372');rect(c,x-24,727,48,3,'#b88b51');
  }
  const star=new Path2D('M0 -8L1.5 -2 6 -5 2 0 6 5 1.5 2 0 8-1.5 2-6 5-2 0-6 -5-1.5 -2Z');
  c.fillStyle=s.trim+'89';for(let j=0;j<11;j++)for(let k=0;k<(blank?4:9);k++){
    const x=(k+.5*(j%2))*w/(blank?4:9),y=90+j*53;
    if(y>380&&Math.abs(x-ox)>reach*(y-435)/310)continue;
    c.save();c.translate(x,y);c.fill(star);c.restore();
  }
  rosette(c,ox,508,31,s.trim+'ba');oval(c,ox,508,7,7,'#ffe1a6');
}

// Rococo shellwork and fine champagne mouldings on powder rose silk.
function enlightenment(c,w,s,blank){
  const y=522;
  rail(c,w,y-24,14,'#855d45',s.trim);rail(c,w,y-8,8,s.timber,s.trim);
  const gold='#f7da9abf',shade='#381e1473';
  inset(c,19,y+36,w-38,s.dado-y-54,gold,shade,43,4);
  inset(c,27,y+45,w-54,s.dado-y-73,'#f6ce8ca7',shade,38,1.8);
  const flower=new Path2D('M0 64 C21 26 65 88 78 55 C94 19 42 18 54 45 C66 57 70 37 62 38 M0 67 C51 123 83 44 148 61 Q173 65 206 52 M60 79 C104 84 107 39 133 43');
  mirror(c,w/2,y,()=>{
    c.scale(w/620,1);relief(c,flower,gold,shade,2.8);
    for(let i=1;i<7;i++)oval(c,78+i*12,75-i*2,3.4,10,gold,.8);
    for(let i=0;i<5;i++)oval(c,i*6,38+2*i,5,25-i*2,gold,i*.22);
    oval(c,0,66,9,8,'#ffebbf');
  });
  for(const x of [39,w-39]){
    rosette(c,x,y+58,17,gold);rosette(c,x,s.dado-39,15,gold);
    if(!blank)for(let i=0;i<4;i++)oval(c,x,y+95+i*14,2.3,4,gold);
  }
}

// A streamlined canopy and opal wall lights, with walnut slats below.
function midcentury(c,w,s,blank){
  const y=560;
  for(const x of [0,w]){
    pool(c,x,y+262,144,390,'#ffb965',.21);
    rect(c,x-8,y,w>300?16:12,s.dado-y,'#11232c');
    for(const side of [-1,1])line(c,x+side*8,y,x+side*8,s.dado,s.trim+'b8',2);
    rect(c,x-14,y+109,28,299,'#453325');rect(c,x-12,y+113,24,291,'#875e3a');
    rect(c,x-6,y+128,12,260,'#ffe8b3');pool(c,x,y+256,60,230,'#ffcc76',.47);
    for(let i=0;i<3;i++)rect(c,x-14,y+145+i*114,28,4,'#776145');
  }
  rect(c,0,y-42,w,43,'#12262e');
  for(const dy of [-37,-29,-4])line(c,0,y+dy,w,y+dy,s.trim+'bf',2);
  rect(c,0,y,w,84,gradient(c,0,y,0,y+84,[[0,'#ffdda35c'],[1,'#ffdda300']]));
  for(let k=0;k<(blank?6:15);k++){
    const x=(k+.5)*w/(blank?6:15);line(c,x,y-111,x,y-43,'#c4d7cf39',1.5);
  }
}
const artists={song,gothic,renaissance,baroque,enlightenment,romantic,impressionism,post,modern,midcentury};

// One artwork bay and one short return per finish, shared by every wall
// segment in WebGL and the perspective Canvas fallback. Never tint the art.
export function wallCanvas(style,blank,scale=1){
  const c=document.createElement('canvas'),w=blank?260:620,s=FINISHES[style];
  c.width=Math.round(w*scale);c.height=Math.round(HEIGHT*scale);
  const g=c.getContext('2d',{alpha:false});g.scale(c.width/w,c.height/HEIGHT);
  rect(g,0,0,w,HEIGHT,gradient(g,0,0,0,HEIGHT,[[0,s.ceiling],[.31,s.plaster],[.77,s.plaster],[1,s.ceiling]]));
  // Low-frequency variation underneath each hand-drawn treatment.
  pool(g,w/2,865,w*.5,499,'#000000',.08);
  artists[style](g,w,s,blank);
  lowerWall(g,w,s,style,blank);
  if(!blank){
    pool(g,w/2,740,w*.502,480,s.light,s.wash*.64);
    pool(g,w/2,638,w*(style==='modern' ? .49 : .375),355,s.light,s.wash*.51);
    pool(g,w/2,1073,w*.44,163,s.light,.068);
  }
  rect(g,0,0,w,HEIGHT,gradient(g,0,0,0,HEIGHT,[[0,'#05070350'],[.36,'#0a050215'],[.55,'#00000000'],[.77,'#00000000'],[1,'#1008001e']]));
  g.globalAlpha=style==='modern' ? .94 : .65;
  rect(g,0,0,w,HEIGHT,g.createPattern(grainTile(),'repeat'));
  return c;
}
