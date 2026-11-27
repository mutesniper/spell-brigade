const Art = (() => {
  const TAU = Math.PI * 2;
  const mobile=typeof DeviceProfile!=='undefined' && DeviceProfile.mobile;
  const palettes = {
    fire: {lite:'#fff2a2', hi:'#ffbd55', cloth:'#b42f32', mid:'#e55938', dark:'#461d38', metal:'#f4b569', glow:'#ff733e'},
    storm:{lite:'#e0fdff', hi:'#68dcff', cloth:'#244c83', mid:'#427fb3', dark:'#252447', metal:'#cad9de', glow:'#56cfff'},
    arcane:{lite:'#fff0ff', hi:'#d4a7ff', cloth:'#703b98', mid:'#a563d0', dark:'#362247', metal:'#e8bb78', glow:'#bb76ff'},
    guard:{lite:'#fff5bc', hi:'#a7efd0', cloth:'#376b68', mid:'#78af98', dark:'#283d4a', metal:'#d9b875', glow:'#99dfb6'}
  };
  function archetype(type) {
    const s=String(type||'').toLowerCase();
    if (/fire|flame|ember|pyro|烈|火|炎/.test(s)) return 'fire';
    if (/storm|thunder|lightning|bolt|volt|星界|雷/.test(s)) return 'storm';
    if (/guard|templar|圣殿/.test(s)) return 'guard';
    return 'arcane';
  }
  function hsh(x,y=0,k=0) {
    let a = Math.imul(x|0,374761393) + Math.imul(y|0,668265263) + Math.imul(k|0,69069);
    a = Math.imul(a^(a>>>13),1274126177);
    return ((a^(a>>>16))>>>0)/4294967296;
  }
  function poly(c,p,fill,edge,width=1) {
    c.beginPath(); c.moveTo(p[0],p[1]); for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath(); if(fill){c.fillStyle=fill;c.fill()} if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function line(c,p,color,width=1) {
    c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function ellipse(c,x,y,rx,ry,fill,edge,width=1) {
    c.beginPath();c.ellipse(x,y,Math.max(.05,rx),Math.max(.05,ry),0,0,TAU);
    if(fill){c.fillStyle=fill;c.fill()} if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function halo(c,x,y,r,color,alpha=1) {
    if(r<1||alpha<=0)return;
    c.save();c.globalAlpha*=alpha;
    if(mobile){
      const opacity=c.globalAlpha;
      c.fillStyle=color;
      c.globalAlpha=opacity*.11;
      c.beginPath();c.arc(x,y,r*.75,0,TAU);c.fill();
      c.globalAlpha=opacity*.23;
      c.beginPath();c.arc(x,y,r*.43,0,TAU);c.fill();
      c.restore();return;
    }
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function star(c,x,y,s,col) {
    poly(c,[x,y-s,x+s*.2,y-s*.21,x+s*.69,y,x+s*.19,y+s*.17,x,y+s,x-s*.18,y+s*.18,x-s*.72,y,x-s*.16,y-s*.18],col);
  }
  function glyph(c,x,y,s,i,color) {
    const a=[[-3,4,-3,-3,2,1,2,-5],[-4,2,0,-4,4,2,0,4,0,-4],[-2,-4,2,-1,-2,2,2,4],[0,5,0,-5,4,-1,0,1,-3,-2],[-3,-4,3,-4,0,1,3,4,-3,4],[-4,4,-1,-4,2,0,4,-3]];
    c.save();c.translate(x,y);c.scale(s,s);line(c,a[i%a.length],color,.9);c.restore();
  }
  function sigil(c,x,y,rx,ry,col,t=0,rich=false) {
    c.save();c.translate(x,y);c.scale(1,ry/rx);c.rotate(t);
    ellipse(c,0,0,rx,rx,null,col,rich?1.5:1);ellipse(c,0,0,rx*.945,rx*.945,null,col,.7);
    const sides=rich?12:8, step=TAU/sides;
    for(let j=0;j<sides;j++){
      c.save();c.rotate(step*j);
      line(c,[0,-rx*.93,0,-rx*.855],col,1.5);
      if(rich){glyph(c,0,-rx*.815,rx/102,j,col);line(c,[rx*.056,-rx*.965,rx*.056,-rx*.935],col,1)}
      c.restore();
    }
    let pts=[];for(let i=0;i<6;i++){let a=i*TAU/6;pts.push(Math.sin(a)*rx*.72,-Math.cos(a)*rx*.72)}
    poly(c,pts,null,col,.75);line(c,[pts[0],pts[1],pts[4],pts[5],pts[8],pts[9],pts[0],pts[1]],col,.8);
    line(c,[pts[2],pts[3],pts[6],pts[7],pts[10],pts[11],pts[2],pts[3]],col,.8);c.restore();
  }
  const groundTiles=new Map();
  function tile(i,j) {
    const key=(i&3)+((j&3)<<2);if(groundTiles.has(key))return groundTiles.get(key);
    const w=256,t=document.createElement('canvas');t.width=w;t.height=w;const c=t.getContext('2d');
    c.fillStyle='#16131f';c.fillRect(0,0,w,w);
    const sizes=[64,64,64,64];
    let yy=0;for(let row=0;row<4;row++){
      const height=sizes[row],offset=(row%2)*32;for(let k=-1;k<5;k++){
        const left=k*64-offset, n=hsh(k+i*7,row+j*11,3), shade=19+Math.round(n*9);
        const top=yy+1.7,right=left+62,bottom=yy+height-1.6;
        const p=[left+2,top+3,left+6,top,right-4,top,right,top+4,right,bottom-3,right-3,bottom,left+3,bottom,left+2,bottom-5];
        const g=c.createLinearGradient(left,top,right,bottom);g.addColorStop(0,'rgb('+(shade+7)+','+(shade+2)+','+(shade+15)+')');g.addColorStop(1,'rgb('+(shade+2)+','+(shade-1)+','+(shade+9)+')');
        poly(c,p,g);line(c,[left+3,top+4,left+6,top+1,right-5,top+1],'rgba(170,145,178,.12)',1);
        line(c,[right-1,top+5,right-1,bottom-4,right-4,bottom-1,left+4,bottom-1],'rgba(4,4,10,.36)',1);
        if(n>.48){
          const bx=left+10+n*34,by=yy+3;
          const pts=[bx,by,bx-2,by+9,bx+5,by+15,bx+1,by+23,bx+n*12,by+26];
          line(c,pts,'rgba(5,4,11,.65)',1.1);line(c,[bx+4,by+15,bx+12,by+12,bx+16,by+17],'rgba(8,6,14,.55)',.7);
        }
        if(n>.80){line(c,[left+15,top+43,left+18,top+41,left+21,top+40],'rgba(170,138,168,.18)',1)}
      } yy+=height;
    }
    const grains=mobile?280:980;
    for(let k=0;k<grains;k++){const x=hsh(k,key,2)*w,y=hsh(k,key,4)*w,r=hsh(k,key,1);c.fillStyle=r>.58?'rgba(181,161,185,.065)':'rgba(1,2,8,.1)';c.fillRect(x,y,r*2.6+.4,.5+r);}
    groundTiles.set(key,t);return t;
  }
  function crystal(c,x,y,s,col,angle=0) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
    const p=col||palettes.arcane;
    poly(c,[0,-18,5,-11,6,1,1,8,-5,3,-4,-10],p.cloth,p.dark,1);
    poly(c,[0,-18,1,-9,2,5,6,1,5,-11],p.hi);
    poly(c,[0,-18,-4,-10,-5,3,-2,2,1,-9],p.mid);
    line(c,[0,-17,4,-11,5,-6],p.lite,.8);c.restore();
  }
  function ruin(c,x,y,size,seed,t,which,staticLayer=false) {
    c.save();c.translate(x,y);c.scale(size,size);
    if(which===0||which===3){
      ellipse(c,4,7,31,11,'rgba(7,5,13,.48)');
      poly(c,[-23,-4,-9,-12,12,-11,24,-4,25,3,11,10,-13,9,-23,4],'#35303e','#13121a',1.5);
      poly(c,[-23,-4,-9,-12,12,-11,24,-4,10,3,-13,3],'#514254','#211d2c');
      const H=which===0?37:15;
      poly(c,[-14,-8,-7,-13,10,-13,16,-8,14,-H,3,-H-4,-11,-H], '#3e3447','#211b2a',1.3);
      poly(c,[-13,-7,-7,-3,-7,-H+2,-11,-H], '#5c4860');
      poly(c,[-7,-3,6,-3,6,-H+1,-7,-H+2],'#48374e');poly(c,[6,-3,15,-8,14,-H,6,-H+1],'#302737');
      poly(c,[-13,-H,-6,-H-6,0,-H-3,6,-H-8,14,-H-3,15,-H,6,-H+2,-7,-H+3],'#716078','#33283b');
      if(which===0){glyph(c,-1,-18,.82,Math.floor(seed*6),'#a17ea8');line(c,[-8,-5,-9,-14,-6,-21,-8,-26],'#302635',1)}
      for(let z=0;z<4;z++){let u=hsh(z,seed*500,8)*56-28,v=hsh(z,seed*500,9)*16;poly(c,[u-3,v-2,u+2,v-4,u+5,v,u+1,v+2,u-4,v],'#514353','#261e2d',.7)}
    } else if(which===1){
      ellipse(c,0,4,22,7,'rgba(3,3,9,.4)');halo(c,0,-3,51,'rgba(146,69,202,.28)');
      for(let z=0;z<5;z++){const xx=(z-2)*6;crystal(c,xx,2-Math.abs(xx)*.18,.45+(.8-Math.abs(z-2)*.28),palettes.arcane,(z-2)*.27)}
      if(!staticLayer)star(c,-3,-17+Math.sin(t*1.7)*2,2.4,'#cca8eb');
    } else {
      ellipse(c,0,0,28,8,'rgba(5,4,11,.35)');
      for(let z=0;z<6;z++){let u=hsh(z,seed*500,8)*48-24,v=hsh(z,seed*500,9)*15-6,n=hsh(z,seed*500,3)*6+2;poly(c,[u-n,v-2,u-3,v-n,u+n,v-n*.38,u+n+1,v+1,u+2,v+3],'#504353','#251f2b',.7);line(c,[u-n+1,v-2,u-2,v-n+1,u+n-1,v-n*.36],'#68566a',.8)}
    }
    c.restore();
  }
  const terrainDetails=new Map();
  function floor(c,view,t) {
    const {x,y,w,h}=view;
    let xi=Math.floor(x/256),yi=Math.floor(y/256);
    for(let j=yi;j<=Math.floor((y+h)/256);j++)for(let i=xi;i<=Math.floor((x+w)/256);i++)c.drawImage(tile(i,j),i*256,j*256);
    const gap=284;
    for(let j=Math.floor((y-80)/gap);j<=Math.floor((y+h+80)/gap);j++)for(let i=Math.floor((x-80)/gap);i<=Math.floor((x+w+80)/gap);i++){
      let p=hsh(i,j,9),xx=(i+.16+.68*hsh(i,j,3))*gap,yy=(j+.13+.74*hsh(i,j,4))*gap;
      if(p>=.90||xx*xx+yy*yy<80*80||xx<x-75||xx>x+w+75||yy<y-75||yy>y+h+75)continue;
      const key=i+32768*j,scale=.76+hsh(i,j,7)*.37,which=Math.floor(hsh(i,j,8)*4);
      let detail=terrainDetails.get(key);
      if(!detail){
        detail=document.createElement('canvas');detail.width=detail.height=152;
        const ctx=detail.getContext('2d');ctx.lineJoin='round';ctx.lineCap='round';
        if(p<.19)sigil(ctx,76,76,38+p*80,32+p*60,'rgba(142,111,151,.13)',p*12);
        else ruin(ctx,76,76,scale,p,0,which,true);
        if(terrainDetails.size>=128)terrainDetails.delete(terrainDetails.keys().next().value);
        terrainDetails.set(key,detail);
      }
      c.drawImage(detail,xx-76,yy-76);
      if(p>=.19&&which===1)star(c,xx-3*scale,yy+(-17+Math.sin(t*1.7)*2)*scale,2.4*scale,'#cca8eb');
    }
  }
  let floorBuffer=null;
  function battlefieldFloor(c,view,t,g){
    const {x,y,w,h}=view;
    if(!floorBuffer||floorBuffer.mapId!==g.mapId||floorBuffer.seed!==g.mapSeed||floorBuffer.w!==w||floorBuffer.h!==h||x<floorBuffer.x||y<floorBuffer.y||
       x+w>floorBuffer.x+floorBuffer.canvas.width||y+h>floorBuffer.y+floorBuffer.canvas.height){
      const canvas=floorBuffer?.canvas||document.createElement('canvas');
      const width=Math.ceil(w)+256,height=Math.ceil(h)+256;
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      const ox=Math.floor(x)-128,oy=Math.floor(y)-128;
      const ctx=canvas.getContext('2d',{alpha:false});
      ctx.setTransform(1,0,0,1,-ox,-oy);ctx.lineJoin='round';ctx.lineCap='round';
      const bufferedView={x:ox,y:oy,w:width,h:height};
      floor(ctx,bufferedView,t);
      if(g.mapId)MapThemes.decorate(ctx,bufferedView,g);
      floorBuffer={x:ox,y:oy,w,h,canvas,mapId:g.mapId,seed:g.mapSeed};
    }
    c.drawImage(floorBuffer.canvas,floorBuffer.x,floorBuffer.y);
  }
  function mage(c,x,y,type,color,scale=1,motion=0,angle=0,isPlayer=false,t=0,motes=3) {
    type=archetype(type);const p=palettes[type],edge='#211627',reflect=Math.cos(angle)<-.15?-1:1;
    c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
    ellipse(c,1,2,18,5.4,'rgba(10,5,16,.58)');
    c.scale(reflect,1);c.translate(0,Math.sin(motion)*1.2);
    const wind=Math.sin(t*2.5+motion)*1.6;
    // The split cape, folded sleeves and hat brim read clearly at combat scale.
    poly(c,[-6,-25,-13,-21,-16,-10,-21+wind,-4,-19+wind,-1,-12+wind,-3,-11,0,-3,-5,3,-17],p.dark,edge,1.5);
    poly(c,[-12,-21,-14,-11,-20+wind,-4,-13,-7,-7,-19],p.cloth);
    poly(c,[-6,-23,-9,-15,-15+wind,-4,-9,-7,-6,-4,1,-15],p.mid);
    poly(c,[-8,-4,-2,-4,-1,1,-3,4,-10,4,-11,2],edge);
    poly(c,[4,-4,10,-3,11,1,14,3,13,4,5,4,3,1],edge);
    line(c,[-9,2,-6,1,-3,1],p.metal,1);
    line(c,[6,2,10,2,12,3],p.metal,1);
    poly(c,[-7,-21,3,-25,10,-20,8,-11,12,-3,8,0,3,-1,-3,1,-10,-2,-8,-11],p.cloth,edge,1.5);
    poly(c,[-6,-17,-6,-8,-9,-3,-3,-2,0,-11,-1,-17],p.mid);
    poly(c,[1,-22,6,-20,5,-13,9,-3,4,-3,0,-11,-2,-16],p.dark);
    poly(c,[-3,-21,1,-22,4,-15,1,-7,2,-1,-2,0,-3,-7,0,-14],p.metal);
    line(c,[-2,-19,1,-15,-1,-9],p.lite,.7);
    line(c,[-9,-3,-4,-1,-2,-1],p.metal,1);line(c,[4,-2,8,-1,10,-3],p.metal,1);
    poly(c,[-7,-14,7,-14,7,-11,-7,-10],edge);
    poly(c,[-1,-14,2,-14,3,-12,1,-10,-1,-11],p.metal,edge,.4);
    poly(c,[-9,-15,-6,-14,-6,-9,-10,-8,-11,-13],'#996447',edge,.7);
    line(c,[-10,-13,-7,-12],p.metal,.8);
    poly(c,[-8,-23,-12,-22,-15,-15,-11,-13,-7,-16,-3,-21],p.mid,edge,1.3);
    poly(c,[-15,-16,-11,-15,-11,-12,-13,-10,-16,-12],p.dark,edge,.9);
    poly(c,[-14,-13,-12,-12,-13,-10,-15,-10,-16,-12],'#df9e79',edge,.65);
    poly(c,[4,-24,9,-24,13,-18,18,-19,20,-16,15,-13,9,-14,5,-17],p.mid,edge,1.3);
    poly(c,[5,-23,10,-22,13,-20,10,-18,7,-18],p.metal,edge,.65);
    poly(c,[14,-18,18,-20,20,-17,16,-15],p.dark,edge,.7);
    const tilt=Math.sin(t*1.6)*.55;
    c.save();c.translate(19,-17);c.rotate(tilt*.05);
    line(c,[-3,21,3,-23],edge,3.2);line(c,[-3,20,3,-23],p.metal,1.5);line(c,[1,-11,2,-18],p.lite,.72);
    if(type==='fire'){
      poly(c,[2,-19,-2,-23,-3,-29,1,-26,4,-36,5,-29,9,-32,8,-24,4,-20],p.mid,edge,.8);
      poly(c,[3,-21,0,-25,2,-25,4,-31,5,-27,7,-28,6,-24],p.hi);
      poly(c,[2,-23,4,-28,5,-24,4,-22],p.lite);
    } else if(type==='storm'){
      poly(c,[3,-20,-2,-24,-2,-28,2,-25,6,-25,9,-30,9,-25,6,-21],p.metal,edge,.8);
      ellipse(c,3,-29,4.8,4.8,null,p.hi,1.1);
      c.save();c.translate(3,-29);c.rotate(-.45);ellipse(c,0,0,7.5,2.2,null,p.metal,1.1);c.restore();star(c,3,-29,3,p.lite);
    } else if(type==='guard'){
      poly(c,[2,-19,-2,-24,-5,-31,0,-28,3,-36,6,-28,11,-31,8,-23,5,-20],p.metal,edge,1);
      poly(c,[3,-32,5,-26,8,-27,4,-22,1,-26],p.lite);
    } else {
      line(c,[2,-19,-2,-23,-3,-28,0,-30],p.metal,1.5);line(c,[4,-20,8,-24,8,-29,6,-31],p.metal,1.3);
      crystal(c,3,-27,.36,p,.12);star(c,3,-31,2,p.lite);
    }
    c.restore();
    poly(c,[17,-19,20,-20,22,-18,21,-15,18,-15,17,-17],'#e6ab85',edge,.8);
    poly(c,[-8,-26,-6,-32,3,-34,10,-30,10,-26,6,-23,-3,-22],p.dark,edge,1.1);
    poly(c,[-4,-28,7,-30,9,-28,8,-25,6,-24,2,-24,0,-26,-3,-25],'#bd846f',edge,.7);
    poly(c,[1,-27,7,-28,8,-27,6,-26,1,-26],edge);line(c,[4,-26.7,6.5,-27.1],p.lite,1);
    poly(c,[-7,-26,-3,-27,-1,-24,5,-24,4,-21,0,-19,-3,-20,-6,-22],p.dark,edge,.8);
    line(c,[-6,-24,-2,-22,2,-22],p.hi,.85);
    if(type==='storm'){
      poly(c,[-10,-28,-8,-36,-3,-40,3,-39,8,-35,9,-31,12,-28,8,-27,6,-31,-5,-29,-8,-25],p.cloth,edge,1.3);
      poly(c,[-8,-35,-4,-39,2,-39,0,-36,-4,-32,-8,-31],p.mid);
      poly(c,[-12,-37,-7,-34,-6,-32,-3,-34,-5,-29,-12,-30,-9,-31],p.metal,edge,.65);
      poly(c,[2,-38,5,-36,9,-39,7,-34,11,-35,6,-30,2,-29,4,-34,1,-33],p.hi,edge,.65);
      line(c,[-8,-28,-3,-30,3,-31],p.lite,.7);
    }else if(type==='guard'){
      poly(c,[-10,-27,-10,-33,-6,-40,1,-44,8,-38,10,-31,8,-26,2,-25,-5,-25],p.mid,edge,1.4);
      poly(c,[-9,-31,-7,-35,0,-39,1,-43,4,-39,2,-34],p.metal,edge,.7);
      poly(c,[-7,-32,0,-34,8,-34,10,-31,6,-28,2,-27,-2,-29,-6,-28],p.dark,p.metal,.85);
      line(c,[1,-30,7,-32],p.hi,1.1);
      poly(c,[-16,-22,-10,-26,-2,-22,-3,-12,-7,-7,-11,-4,-16,-10,-18,-17],p.metal,edge,1.1);
      poly(c,[-15,-21,-10,-23,-5,-21,-6,-13,-11,-8,-15,-12],p.cloth,p.lite,.65);
      line(c,[-10,-21,-10,-12],p.hi,1.4);line(c,[-13,-18,-7,-18],p.hi,1.25);
    }else{
      const tip=type==='fire'?-11:-13;
      poly(c,[-10,-31,-7,-37,-5,-43,-8,-47,tip,-48,-6,-51,0,-49,3,-42,7,-38,9,-33,14,-32,16,-30,10,-28,-2,-27,-12,-27,-16,-29],p.dark,edge,1.4);
      poly(c,[-10,-32,-6,-37,-4,-43,-7,-47,tip,-48,-6,-49,-1,-47,0,-41,5,-36,5,-34],p.mid);
      poly(c,[-7,-34,-2,-37,1,-40,5,-38,8,-34,4,-33],p.cloth);
      poly(c,[-10,-32,6,-35,9,-33,5,-31,-12,-29],p.metal,edge,.55);
      poly(c,[-14,-29,-10,-31,7,-32,13,-32,15,-30,9,-29,-3,-28],p.cloth);
      line(c,[-13,-29,-4,-29,5,-30,12,-31],p.hi,.8);
      poly(c,[2,-35,5,-36,7,-34,5,-32,2,-32],p.metal,edge,.7);
      poly(c,[3,-34,5,-35,6,-34,4,-33],p.glow);
      if(type==='fire'){ellipse(c,-6,-38,4,4,p.metal,edge,.8);ellipse(c,-6,-38,2.1,2.1,p.lite);line(c,[-11,-40,-14,-42],p.hi,1.2);line(c,[-10,-36,-13,-36],p.hi,1.2)}
      else{star(c,-3,-41,1.5,p.lite);star(c,1,-38,1.1,p.hi)}
    }
    for(let i=0;i<motes;i++){const k=t*1.6+i*2.08;ellipse(c,21+Math.sin(k)*5,-44-Math.cos(k)*3,1,1,p.hi);}
    c.save();c.globalCompositeOperation='lighter';halo(c,22,-44,12,p.glow,.4);c.restore();
    c.restore();
  }
  function enemy(c,e,t,size=1) {
    const k=e.kind||'shade',seed=e.seed||((Number(e.id)||1)%619)*.13;
    if(k==='obelisk'||k==='corrupt'){obelisk(c,e.x,e.y,t,size,k==='corrupt');return}
    if(k==='treasure'){goldRunner(c,e,t,size);return}
    const boss=k==='boss',brute=k==='brute',guard=k==='shield',fast=k==='skitter',ghost=k==='wisp';
    const scale=size*(boss?2.25:brute||guard?1.34:fast?.98:ghost?.92:1),f=Math.cos(e.facing||0)<0?-1:1;
    c.save();c.translate(e.x,e.y);c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
    ellipse(c,1,2,boss?21:fast?14:13,4.8,'rgba(4,4,11,.56)');c.scale(f,1);
    const bob=Math.sin(t*(fast?7:3)+seed)*1.2;
    c.translate(0,bob-(ghost?5+Math.sin(t*2+seed)*2:0));
    const hit=(e.hitFlash||0)>.024;
    const edge=hit?'#614658':'#191323',base=hit?'#c087a5':brute?'#563348':boss?'#633046':ghost?'#3b2c56':'#37263f',mid=hit?'#f1bdd3':brute?'#825269':boss?'#925068':ghost?'#64527b':'#58405e',hi=hit?'#ffdfdf':brute?'#ad7790':boss?'#c88592':'#846183';
    const eyes=ghost?'#f4acff':boss?'#ffbc8d':'#ff718e';
    if(fast){
      poly(c,[-11,-13,-18,-13,-24,-20,-21,-9,-13,-5,-6,-7],mid,edge,1.3);
      poly(c,[-13,-10,-8,-16,1,-16,6,-19,10,-17,12,-11,8,-5,1,-4,-8,-5],base,edge,1.4);
      poly(c,[-7,-14,-1,-17,4,-16,1,-12,-5,-10],mid);
      line(c,[-8,-7,-12,-1,-17,2,-20,1],edge,3.4);line(c,[-5,-6,-7,-1,-3,2,0,2],mid,2.2);
      line(c,[6,-9,9,-2,15,0,17,-1],edge,3.4);line(c,[3,-8,5,-1,10,2],mid,2.3);
      poly(c,[4,-16,3,-25,9,-21,13,-25,13,-19,16,-15,23,-13,20,-9,13,-7,7,-9],mid,edge,1.1);
      poly(c,[14,-11,21,-12,18,-7,16,-8],base,edge,.7);
      line(c,[10,-16,14,-15],eyes,1.8);poly(c,[17,-10,18,-7,19,-10],'#f7e0d3');
    } else if(ghost){
      poly(c,[-11,-23,-7,-30,0,-34,9,-28,12,-20,10,-13,5,-7,8,-3,3,-4,2,1,-2,-3,-9,1,-7,-5,-11,-7,-9,-13,-13,-17],base,edge,1.2);
      poly(c,[-11,-23,-6,-29,0,-32,-2,-27,-7,-23,-7,-18,-11,-15],mid);
      poly(c,[-7,-23,-2,-28,4,-27,8,-22,6,-17,0,-14,-6,-18],edge);
      line(c,[-5,-21,-2,-20],eyes,1.5);line(c,[2,-20,6,-22],eyes,1.7);
      poly(c,[-7,-15,-1,-12,5,-15,2,-10,-1,-7],mid);star(c,-1,-12,1.65,eyes);
      c.save();c.globalCompositeOperation='lighter';halo(c,0,-18,16,'#a34cc7',.30);c.restore();
    } else {
      const thick=brute||boss||guard;
      poly(c,[-6,-5,-3,-5,-4,1,-9,3,-9,1,-7,-1],edge);poly(c,[5,-5,8,-4,9,1,12,2,10,4,5,3],edge);
      poly(c,thick?[-12,-22,-7,-27,5,-28,13,-22,13,-14,17,-3,12,-6,11,-2,6,-4,1,-1,-3,-4,-10,-1,-9,-6,-15,-3,-11,-13]:[-9,-22,-3,-25,4,-25,10,-21,8,-13,12,-4,6,-5,5,-2,0,-4,-4,-1,-5,-5,-12,-2,-8,-13],base,edge,1.4);
      poly(c,[-8,-20,-4,-22,-3,-16,-8,-6,-6,-13],mid);poly(c,[1,-18,4,-21,7,-18,4,-13,6,-8,2,-11],mid);
      poly(c,[-6,-16,-2,-14,2,-15,5,-18,4,-12,0,-8,-3,-10],edge);
      line(c,[-4,-14,-1,-12,2,-13],hi,.75);
      if(thick){
        poly(c,[-17,-19,-18,-24,-14,-24,-16,-29,-10,-27,-9,-31,-5,-25,-5,-21,-10,-17],mid,edge,1);
        poly(c,[5,-24,8,-29,11,-28,13,-32,14,-26,18,-28,18,-23,13,-18,8,-20],mid,edge,1);
        line(c,[-17,-24,-12,-23,-9,-26],hi,1);line(c,[8,-24,12,-26,15,-26],hi,1);
      }
      poly(c,[-9,-22,-12,-20,-14,-11,-11,-8,-9,-11,-6,-17],base,edge,1);
      poly(c,[9,-22,13,-21,16,-14,14,-9,10,-12,9,-16],mid,edge,1);
      line(c,[-13,-12,-15,-8,-14,-6],hi,.7);line(c,[14,-12,16,-9,15,-7],hi,.8);
      poly(c,[-8,-26,-9,-32,-13,-36,-12,-29,-9,-24,-6,-22],mid,edge,1);
      poly(c,[4,-28,8,-33,9,-38,12,-31,10,-26,7,-23],hi,edge,1);
      poly(c,[-10,-26,-8,-30,-2,-32,5,-31,10,-27,9,-22,6,-18,2,-17,-4,-19,-8,-21],base,edge,1.2);
      poly(c,[-9,-27,-6,-29,-1,-31,2,-30,-1,-28,-7,-25],mid);
      poly(c,[-8,-24,-5,-25,0,-22,4,-23,9,-26,8,-21,3,-18,-2,-19,-6,-21],edge);
      line(c,[-6,-23,-2,-22],eyes,1.7);line(c,[3,-22,7,-24],eyes,1.8);
      poly(c,[-1,-19,1,-18,2,-20],hi);
      if(brute){
        poly(c,[-7,-20,0,-23,7,-19,5,-11,0,-7,-5,-13],'#3e202c','#d57057',1.2);
        line(c,[-2,-21,1,-18,-2,-15,2,-12],hit?'#fff1c7':'#ffad69',1.7);
      }
      if(guard){
        poly(c,[-10,-28,-6,-34,2,-35,9,-31,10,-26,4,-24,-5,-25],'#6c7080','#c0a47e',1.15);
        poly(c,[3,-22,10,-26,18,-22,18,-12,14,-5,10,-2,3,-9,1,-16],'#50566a','#c3a576',1.65);
        poly(c,[5,-20,10,-23,15,-20,15,-14,11,-6,5,-12],'#373e52','#8c8091',.85);
        line(c,[10,-21,10,-8],'#dfbf83',1.3);
      }
      if(boss){
        poly(c,[-10,-29,-14,-44,-7,-37,-5,-47,0,-39,8,-52,7,-39,15,-44,11,-29,6,-31,1,-29,-5,-31],mid,edge,1.3);
        line(c,[-11,-39,-8,-33,-5,-36,0,-31,6,-37,6,-33,11,-37],hi,.9);
        star(c,1,-35,3.1,eyes);
        const phase=e.phase||1;if(phase>=2){c.save();c.globalCompositeOperation='lighter';sigil(c,0,-24,25,25,'rgba(255,112,151,.45)',t*.2,true);c.restore()}
      }
      c.save();c.globalCompositeOperation='lighter';halo(c,2,-23,7,eyes,.25);c.restore();
    }
    if(e.slow>0){line(c,[-8,0,-3,2,2,0,7,1,10,-1],'#7cdff9',1)}
    c.restore();
  }
  const monsterSprites=new Map();
  function charger(c,e,t){
    const steel=e.hitFlash>.025?'#ead3bc':'#78828a',edge='#302a31',light='#ffbb6d';
    const step=Math.sin(t*5+(e.seed||0))*2;
    c.scale(Math.cos(e.facing)<0?-1:1,1);
    for(const x of [-18,13]){
      const y=x<0?step:-step;
      poly(c,[x-8,-20,x+8,-22,x+7,-6+y,x+11,-2+y,x+10,1+y,x-7,1+y,x-8,-4+y,x-4,-8+y],'#4c4650',edge,2);
      line(c,[x-6,-9+y,x+5,-10+y],steel,2);
    }
    poly(c,[-29,-36,-20,-52,-8,-61,11,-58,24,-47,31,-25,19,-16,-11,-16,-26,-23],steel,edge,2.5);
    poly(c,[-25,-38,-17,-51,-9,-51,-6,-27,-19,-22],'#535866',edge,1.7);
    poly(c,[-11,-57,-1,-66,10,-61,14,-46,3,-29,-5,-34],'#8b8a86',edge,2);
    poly(c,[2,-49,12,-57,25,-51,30,-37,24,-25,9,-25,11,-36],'#b7b1a5',edge,2);
    for(let n=0;n<3;n++)line(c,[-17+n*6,-41,-14+n*6,-32],light,2.4);
    poly(c,[14,-36,19,-52,28,-47,33,-39,32,-26,22,-21,13,-26],'#55434b',edge,2);
    poly(c,[21,-43,30,-43,39,-57,38,-42,32,-34,23,-35],'#e6b48d',edge,1.6);
    poly(c,[28,-32,35,-33,42,-39,41,-31,35,-24,26,-23],'#cac5b5',edge,1.5);
    line(c,[19,-36,26,-38],light,3);
  }
  function broodmother(c,e,t,mirror=false){
    const edge='#302237',shell=e.hitFlash>.025?'#f2b9df':mirror?'#876093':'#614368';
    const shine=mirror?'#c4a2dc':'#ed8db1',pale='#f0bfba';
    if(mirror)c.scale(.60,.60);
    const step=Math.sin(t*5+(e.seed||0))*2.6;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let i=0;i<3;i++){
        const hip=-30+i*4,knee=-38+i*10,tip=1+i,reach=27+i*7;
        const leg=[13,hip,reach-3,knee,reach+9,knee+9,reach+7,tip+step*(i%2?1:-1)];
        line(c,leg,edge,5.5);line(c,leg,shell,2.8);
        ellipse(c,reach-3,knee,2.3,2.3,shine);
      }
      c.restore();
    }
    ellipse(c,0,-42,19,24,shell,edge,2.5);
    poly(c,[-15,-47,-10,-60,0,-67,-3,-51,-9,-38],'#8d617a',edge,1.2);
    for(const [x,y] of [[3,-56],[10,-50],[0,-45],[-6,-35],[9,-38]]){
      ellipse(c,x,y,3.9,4.9,'#352539',shine,1.2);ellipse(c,x,y-1,1.5,2.4,pale);
    }
    poly(c,[-14,-29,-8,-38,8,-37,15,-28,11,-19,5,-16,-5,-16,-12,-21],shell,edge,2);
    for(const side of [-1,1]){
      poly(c,[side*7,-21,side*15,-22,side*13,-12,side*7,-8,side*9,-17],pale,edge,1.4);
      line(c,[side*3,-24,side*9,-26],shine,2.6);
    }
  }
  function arbiter(c,e,t){
    const rim='#352b50',metal=e.hitFlash>.025?'#ffe1ff':'#b1a0c9',light='#e2b9ff';
    c.translate(0,Math.sin(t*2)*2);
    ellipse(c,0,-38,30,18,null,'#b9a4de88',1.4);
    for(let i=0;i<4;i++){
      const a=t*.55+i*Math.PI/2;
      const x=Math.cos(a)*32,y=-38+Math.sin(a)*13;
      poly(c,[x,y-11,x+4,y-1,x,y+9,x-4,y],metal,rim,1.3);
    }
    poly(c,[0,-16,-10,-28,-21,-38,-19,-49,-8,-40,0,-35,9,-42,19,-50,21,-37,10,-25,0,-6],'#77658c',rim,2);
    poly(c,[-12,-45,-9,-61,0,-74,9,-61,12,-45,0,-30],metal,rim,2);
    poly(c,[-7,-49,0,-61,7,-50,0,-39],'#4b335f',rim,1.1);
    star(c,0,-50,5.6,light);
    line(c,[-13,-60,-17,-72,-7,-67,0,-79,7,-67,17,-72,13,-60],'#d3bfd6',1.8);
    poly(c,[-7,-18,0,-22,7,-18,0,-1],'#cc9def',rim,1.4);
  }
  function egg(c,e,t){
    const progress=1-Math.max(0,Math.min(1,(e.hatchAt-t)/3));
    const lift=(1-progress)*8;
    c.translate(0,-lift);
    const pulse=Math.sin(t*(5+7*progress))*.6;
    ellipse(c,0,-9,9+pulse,13-pulse,e.hitFlash>.025?'#dbbad3':'#5f415f','#c181aa',1.3);
    line(c,[-2,-20,-4,-13,0,-9,-2,-4],'#db9aa9',1.4);
    if(progress>.48)line(c,[-1,-10,4,-12,8,-9],'#f3bcc4',1.1);
    arc(c,0,1,12,-Math.PI/2,-Math.PI/2+progress*TAU,'#ecc38e',1.4);
  }
  const auraStyles={
    haste:{ink:'#83e5dc',name:'迅捷'},ward:{ink:'#a5baff',name:'庇护'},fury:{ink:'#ff986b',name:'狂怒'}
  };
  const spriteBounds={shade:[46,49],skitter:[54,38],brute:[58,65],wisp:[42,56],shield:[58,65],treasure:[64,49]};
  function drawMonster(c,e,t,pixelScale,ox,oy,worldTime) {
    if(e.kind==='shadowEgg'||e.kind==='broodMirror'){
      c.save();c.translate(e.x,e.y);
      ellipse(c,0,2,e.kind==='shadowEgg'?10:20,4,'#100e196e');
      if(e.kind==='shadowEgg')egg(c,e,worldTime);else broodmother(c,e,t,true);
      c.restore();return;
    }
    if(e.kind==='boss'||e.kind==='obelisk'||e.kind==='corrupt'){
      const aura=e.kind==='boss'&&auraStyles[e.aura];
      if(aura){
        c.save();c.translate(e.x,e.y);
        const r=145;
        c.globalAlpha=.045;c.fillStyle=aura.ink;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
        c.globalAlpha=.35;c.setLineDash([5,15]);c.lineDashOffset=-t*12;
        arc(c,0,0,r,0,TAU,aura.ink,1.15);c.restore();
      }
      if(e.kind==='boss'&&e.bossType){
        c.save();c.translate(e.x,e.y);ellipse(c,0,2,28,7,'#100e198a');
        if(e.bossType==='charger')charger(c,e,t);
        else if(e.bossType==='broodmother')broodmother(c,e,t);
        else arbiter(c,e,t);
        c.restore();
      }else enemy(c,e,t);
      if(aura)cartouche(c,e.x,e.y-(e.bossType?91:127),aura.name+'光环',aura.ink);
      return;
    }
    const left=Math.cos(e.facing||0)<0,hit=(e.hitFlash||0)>.025;
    const key=e.kind+(left?'-l':'-r')+(hit?'-hit':'')+pixelScale;
    const [width,height]=spriteBounds[e.kind]||spriteBounds.shade;
    let sprite=monsterSprites.get(key);
    if(!sprite){
      // All regular enemies sharing a pose use one rasterized Canvas drawing.
      // Match the display density and crop away transparent padding to reduce
      // filtering and overdraw when hundreds of enemies share the screen.
      sprite=document.createElement('canvas');sprite.width=width*pixelScale;sprite.height=height*pixelScale;
      const ctx=sprite.getContext('2d');
      ctx.scale(pixelScale,pixelScale);
      enemy(ctx,{kind:e.kind,x:width/2,y:height-8,facing:left?Math.PI:0,seed:1,hitFlash:hit?.1:0},0);
      monsterSprites.set(key,sprite);
    }
    const seed=e.seed||e.id||0,fast=e.kind==='skitter'||e.kind==='treasure';
    const bob=Math.sin(t*(fast?10:4)+seed)*(fast?1.6:1);
    const x=Math.round((e.x-ox-width/2)*pixelScale)/pixelScale+ox;
    const y=Math.round((e.y-oy-height+8+bob)*pixelScale)/pixelScale+oy;
    if(e.hitFlash>0){
      const life=Math.min(1,e.hitFlash/.12);
      const stretch=1-.18*life*Math.cos((1-life)*TAU*.85);
      const sw=width*stretch,sh=height/stretch;
      c.drawImage(sprite,x+(width-sw)*.5,y+(height-sh)*(height-8)/height,sw,sh);
    }else c.drawImage(sprite,x,y,width,height);
    if(e.kind==='shield'){
      const angle=e.facing||0,rad=(e.r||18)+3;
      arc(c,e.x,e.y-3,rad,angle-.96,angle+.96,'#f2cf8599',2.4);
    }else if(e.kind==='brute'&&Number.isFinite(e.fuse)&&e.fuse>=0){
      const flash=(1+Math.sin(t*25))*.5;
      c.save();c.globalAlpha=.32+flash*.63;
      arc(c,e.x,e.y,Math.max(20,e.r+4),0,TAU,'#ff5c5a',1.5+flash*1.8);
      star(c,e.x,e.y-22,5+flash*5,'#fff2bd');c.restore();
    }
  }
  function goldRunner(c,e,t,size) {
    const rim='#392d28',gold=e.hitFlash>0?'#fff1ba':'#dfb660';
    c.save();c.translate(e.x,e.y);c.scale(size,size);
    ellipse(c,0,2,19,4,'#17142091');
    c.scale(Math.cos(e.facing||0)<0?-1:1,1);
    // The fleeing creature carries the chest on its back, with two trailing legs.
    line(c,[-5,-6,-10,0,-18,1],rim,4.8);line(c,[-5,-6,-10,-1,-16,0],gold,2);
    line(c,[7,-8,12,-5,18,-7],rim,4.4);line(c,[7,-8,12,-5,17,-7],gold,1.7);
    poly(c,[-13,-14,-8,-20,2,-22,10,-16,14,-18,19,-15,20,-10,12,-7,7,-6,-2,-4,-12,-8],gold,rim,1.8);
    poly(c,[-17,-15,-17,-26,-13,-31,2,-32,5,-28,6,-17,1,-13], '#956333',rim,1.5);
    poly(c,[-17,-25,-12,-30,2,-31,4,-26,-13,-23],gold);
    line(c,[-16,-21,4,-23],gold,1.4);line(c,[-12,-28,-10,-16],'#ffe393',2.1);
    poly(c,[-4,-24,-1,-25,1,-22,-1,-19,-4,-20],'#fff0a0',rim,.8);
    poly(c,[7,-19,8,-29,13,-21,17,-25,17,-16],gold,rim,1.1);
    line(c,[12,-15,16,-16],rim,1.8);star(c,-14,-31,3.5,'#fff2a4');
    c.restore();
  }
  function obelisk(c,x,y,t,size=1,corrupted=false) {
    c.save();c.translate(x,y);c.scale(size,size);c.lineJoin='round';
    ellipse(c,3,4,27,8,'rgba(6,3,12,.54)');
    sigil(c,0,1,32,16,'rgba(235,78,142,.55)',t*.11);
    poly(c,[-19,-3,-6,-11,10,-9,20,-3,20,2,6,8,-11,5,-19,1],'#593544','#281926',1.3);
    const float=Math.sin(t*2.2)*1.6;c.translate(0,float);
    poly(c,[-11,-9,-9,-42,-2,-61,6,-44,10,-12,1,-4],'#402739','#221520',1.3);
    poly(c,[-2,-61,6,-44,10,-12,2,-5,1,-43],'#8d4865');
    poly(c,[-2,-61,1,-43,-9,-41],'#aa6987');line(c,[-2,-58,1,-44,2,-11],'#cb7d9d',1.05);
    if(corrupted){
      poly(c,[-12,-11,-21,-19,-22,-39,-15,-31,-14,-21,-6,-18],'#603b59','#ea79ac',1);
      poly(c,[7,-26,15,-31,20,-47,22,-30,16,-20,9,-16],'#51374d','#ea79ac',1);
      line(c,[-2,-54,2,-44,-4,-36,2,-32,-1,-26],'#ffc2d4',1.8);
      poly(c,[-9,-27,-2,-31,7,-28,0,-23],'#2c192b','#ec90b6',1.05);
      ellipse(c,-1,-27,1.7,3,'#fff1bc');
    }else glyph(c,-4,-28,1.25,0,'#ff6fa3');
    glyph(c,-3,-17,.7,2,'#ffafd6');
    c.save();c.globalCompositeOperation='lighter';halo(c,-3,-28,21,'#d34689',.52);c.restore();c.restore();
  }
  function gem(c,x,y,seed,t,big) {
    const s=big?1.65:1;
    c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';
    const lift=Math.sin(t*3.2+(seed||x)*.37)*1.4;
    ellipse(c,0,2,4,1.4,'rgba(8,6,19,.46)');c.translate(0,lift-2);
    poly(c,[0,-6,3.4,-1.5,2,3,0,5,-3,1,-2.8,-2],big?'#bb8cea':'#64aeab',big?'#e8b9ff':'#80f8d8',.75);
    poly(c,[0,-5,0,2,-2.3,-1.7],big?'#f2d3ff':'#d1ffec');
    if(big){
      line(c,[-4,-4,-6,-6,-6,-2,-4,0],'#aab7ff',.8);
      line(c,[4,-2,6,-5,6,-1,4,2],'#eac0ff',.8);
    }
    c.restore();
  }
  const gemStamps=[];
  function drawGem(c,o,t){
    if(!mobile){gem(c,o.x,o.y,o.seed,t,o.crystal);return;}
    const kind=o.crystal?1:0;
    let stamp=gemStamps[kind];
    if(!stamp){
      stamp=document.createElement('canvas');
      stamp.width=28;stamp.height=34;
      gem(stamp.getContext('2d'),14,18,0,0,!!kind);
      gemStamps[kind]=stamp;
    }
    const bob=Math.sin(t*3.2+(o.seed||o.x)*.37)*(kind?2.3:1.4);
    c.drawImage(stamp,Math.round(o.x)-14,Math.round(o.y+bob)-18);
  }
  function chest(c,e,t) {
    c.save();c.translate(e.x,e.y);c.lineJoin='round';
    sigil(c,0,0,25,12,'rgba(246,190,98,.64)',t*.15);
    halo(c,0,-6,32,'rgba(250,184,77,.36)');
    poly(c,[-13,-15,-8,-19,9,-19,14,-14,14,0,9,4,-12,2], '#9d5935','#322130',1.5);
    poly(c,[-13,-14,-8,-18,8,-18,12,-14,8,-10,-13,-11],'#d19958');
    poly(c,[8,-10,14,-14,14,0,9,3],'#664031'); 
    line(c,[-12,-9,9,-8,14,-12],'#edc374',1.5);
    line(c,[-8,-14,-8,0], '#f2ba61',2);line(c,[5,-14,5,1], '#f2ba61',2);
    poly(c,[-4,-10,0,-11,3,-9,2,-5,-2,-4,-4,-6],'#fae5a1','#705134',.8);
    star(c,4,-22,2+Math.sin(t*3)*.6,'#ffe79a');c.restore();
  }
  function objective(c,e,t) {
    const r=e.r||75;let p=e.progress||0;
    c.save();c.translate(e.x,e.y);c.globalCompositeOperation='lighter';
    halo(c,0,0,r*1.12,'rgba(89,214,193,.20)');
    sigil(c,0,0,r,r,'rgba(105,211,197,.50)',t*.09,true);
    c.strokeStyle='#a4ffd7';c.lineWidth=3;c.beginPath();c.arc(0,0,r*.99,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,p));c.stroke();
    for(let i=0;i<8;i++){const a=t*.16+i*TAU/8;star(c,Math.cos(a)*r,Math.sin(a)*r,3,'#b5ffe7')}
    c.restore();
  }
  const inkGreen='#88f6d5', inkGold='#ffd493', inkSoul='#c8abff';
  const missionStyles={
    corrupt:{ink:'#f58aad',label:'腐化方尖碑'},treasure:{ink:'#ffda79',label:'黄金宝藏怪'},
    ritual:{ink:inkGreen,label:'净化仪式'},obelisk:{ink:'#d49ab8',label:'黑暗方尖碑'}
  };
  function timedObjective(c,e,t,now) {
    const style=missionStyles[e.kind],r=e.r||46;
    c.save();c.translate(e.x,e.y);
    c.save();c.scale(1,.51);c.setLineDash([5,6]);c.lineDashOffset=-t*8;
    ellipse(c,0,0,r,r,null,style.ink+'a5',1.7);c.restore();
    const remaining=Math.max(0,Math.ceil(e.deadline-now));
    cartouche(c,0,r*.52+12,style.label+' · '+remaining+'秒',style.ink);
    if(e.progress>0){line(c,[-26,r*.52+23,26,r*.52+23],'#201925',3);line(c,[-26,r*.52+23,-26+52*Math.min(1,e.progress),r*.52+23],style.ink,2)}
    c.restore();
  }
  function arc(c,x,y,r,start,end,color,width) {
    c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function cartouche(c,x,y,text,color) {
    c.save();c.font='600 11px "Microsoft YaHei UI",system-ui,sans-serif';
    const w=c.measureText(text).width/2+10;
    poly(c,[x-w+4,y-9,x+w-4,y-9,x+w,y-5,x+w,y+5,x+w-4,y+9,x-w+4,y+9,x-w,y+5,x-w,y-5],
      '#171421ef',color+'ab',.9);
    c.fillStyle='#fbf5ec';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+.5);c.restore();
  }
  function progressArc(c,r,progress,ink) {
    arc(c,0,0,r,-Math.PI/2,Math.PI*1.5,'#171521bb',4.2);
    if(progress>0)arc(c,0,0,r,-Math.PI/2,-Math.PI/2+Math.min(progress,1)*TAU,ink,3.5);
  }
  function rescueSeal(c,a,t) {
    const r=(typeof World!=='undefined'&&World.rescueRadius)||64;
    const p=palettes[archetype(a.kind)],progress=a.rescueProgress||0;
    c.save();c.translate(a.x,a.y);
    ellipse(c,0,0,r,r,'rgba(47,31,76,.34)');
    sigil(c,0,0,r,r,inkSoul+'88',-.12*t);
    progressArc(c,r-3,progress,inkGreen);
    for(let i=0;i<4;i++){
      const ang=i*Math.PI/2+Math.PI/4,x=Math.cos(ang)*(r-4),y=Math.sin(ang)*(r-4);
      c.save();c.translate(x,y);c.rotate(ang);poly(c,[-2,0,2,-3,6,0,2,3],p.lite);c.restore();
    }
    c.restore();
  }
  function heroInk(a) {
    return typeof Identity!=='undefined'?Identity.color(a):palettes[archetype(a.kind)].hi;
  }
  function heroName(a) {
    return a.nickname||(typeof Expedition!=='undefined'?Expedition.classes[archetype(a.kind)].name:'旅团法师');
  }
  function soul(c,a,t) {
    const p=palettes[archetype(a.kind)];
    c.save();c.translate(a.x,a.y);
    ellipse(c,0,2,15,5,'#1d1726',p.hi+'aa',1);
    c.save();c.translate(0,-14+Math.sin(t*3+a.id)*2);
    halo(c,0,0,19,p.glow,.46);poly(c,[0,-12,9,0,0,13,-9,0],'#2d223e',p.hi,1.35);
    line(c,[-3.6,0,3.6,0],p.lite,2.2);line(c,[0,-3.6,0,3.6],p.lite,2.2);
    c.restore();
    const people=a.rescuers||0;
    cartouche(c,0,24,people?'救援 '+Math.round((a.rescueProgress||0)*100)+'% · '+people+'人':'待救援',people?inkGreen:inkSoul);
    c.restore();
  }
  function extractionPortal(c,e,t,teamSize) {
    const p=e.progress||0,r=e.r,ink=p>0?inkGreen:inkGold;
    c.save();c.translate(e.x,e.y);
    ellipse(c,0,0,r,r,'rgba(72,60,45,.18)');
    sigil(c,0,0,r,r,ink+'9b',t*.055,true);
    progressArc(c,r-3,p,inkGreen);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,rim=r-10;
      c.save();c.translate(Math.cos(a)*rim,Math.sin(a)*rim);c.rotate(a);
      poly(c,[-2,0,2,-4,9,0,2,4],ink+'bd');c.restore();
    }
    ellipse(c,0,-3,28,9,'#1a1c25',ink+'80',1.2);
    c.save();c.translate(0,-28);
    const gradient=c.createRadialGradient(0,0,0,0,0,26);
    gradient.addColorStop(0,'#141727');gradient.addColorStop(.64,'#30464d');gradient.addColorStop(1,'#62c8b9');
    ellipse(c,0,0,15,26,gradient,ink,2);
    ellipse(c,0,0,18.5,29,null,ink+'85',.9);
    for(let j=0;j<3;j++){
      const a=t*1.3+j*TAU/3;
      c.beginPath();c.ellipse(0,0,9+j,16+j*1.2,0,a,a+2.2);c.strokeStyle=inkGreen+'a8';c.lineWidth=1;c.stroke();
    }
    star(c,0,-28,4.5,ink);
    c.restore();
    const hold=p>0?' · '+Math.min(20,p*20).toFixed(1)+'s':'';
    cartouche(c,0,31,'撤离阵 '+(e.members||0)+'/'+teamSize+hold,ink);
    c.restore();
  }
  function escortRoute(c,e,t,visible) {
    if(!Number.isFinite(e.goalX)||!Number.isFinite(e.goalY))return;
    const goal={x:e.goalX,y:e.goalY},dx=goal.x-e.x,dy=goal.y-e.y,d=Math.hypot(dx,dy);
    c.save();
    if(d>1 && (visible(e,100)||visible(goal,100))){
      c.setLineDash([3,10]);c.lineDashOffset=-t*18;
      line(c,[e.x,e.y,goal.x,goal.y],inkGreen+'70',1.6);c.setLineDash([]);
      c.save();c.translate(e.x,e.y);c.rotate(Math.atan2(dy,dx));
      const first=Math.min(e.r+10,d*.55);
      for(let i=0;i<2 && first+i*13<d-20;i++)line(c,[first+i*13-4,-3,first+i*13,0,first+i*13-4,3],inkGreen,1.6);
      c.restore();
    }
    if(visible(goal,66)){
      sigil(c,goal.x,goal.y,25,13,inkGreen+'bd',t*.22);
      c.save();c.translate(goal.x,goal.y);
      poly(c,[0,-19,6,-11,0,-3,-6,-11],'#213d43',inkGreen,1.35);star(c,0,-11,2.7,inkGreen);
      cartouche(c,0,24,'护送终点',inkGreen);c.restore();
    }
    c.restore();
  }
  function escortOrb(c,e,t) {
    const r=e.r,p=e.progress||0,members=e.members||0;
    c.save();c.translate(e.x,e.y);
    ellipse(c,0,0,r,r,'rgba(67,135,125,.10)',inkGreen+'66',1);
    c.save();c.setLineDash([5,8]);arc(c,0,0,r-5,t*.12,t*.12+TAU,inkGreen+'a0',1.3);c.restore();
    ellipse(c,0,1,20,6,'#1b2629',inkGreen+'90',1);
    const lift=-19+Math.sin(t*2.6)*2;
    halo(c,0,lift,30,inkGreen,.46);
    const gleam=c.createRadialGradient(-4,lift-6,1,1,lift,13);
    gleam.addColorStop(0,'#fffbd7');gleam.addColorStop(.35,'#c7ffdf');gleam.addColorStop(.7,'#6dddc5');gleam.addColorStop(1,'#315764');
    ellipse(c,0,lift,10.5,10.5,gleam,inkGreen,1.5);
    c.save();c.translate(0,lift);c.rotate(t*.8);
    ellipse(c,0,0,15,5,null,inkGold,1.2);star(c,14,0,2.6,inkGold);c.restore();
    cartouche(c,0,23,'护送 '+Math.round(p*100)+'% · '+members+'人',inkGreen);
    c.restore();
  }
  function hero(c,a,t,localId,g) {
    const p=palettes[archetype(a.kind)],player=a.id===localId;
    if(a.hp<=0||a.downed){soul(c,a,t);return}
    const moving=!!a.moving;
    c.save();c.translate(a.x,a.y);
    if(player){
      ellipse(c,0,2,18,8,null,'rgba(255,235,195,.82)',1.2);
      const angle=a.facing||0;
      c.save();c.rotate(angle);poly(c,[21,0,16,-2,16,2],p.lite);c.restore();
    }else ellipse(c,0,2,14,5,null,heroInk(a)+'ad',1.25);
    const dropping=a.dropUntil>g.time;
    if(!dropping&&(a.invuln||a.iframes||0)>0)c.globalAlpha=.7+.3*Math.sin(t*40);
    const motes=typeof Combat!=='undefined' && Combat.takeParticleBudget ? Combat.takeParticleBudget(g,mobile?1:3) : 3;
    mage(c,0,0,a.kind,null,player?1.07:.96,moving?t*13+a.id:0,a.facing||0,player,t,motes);
    if(dropping){
      c.save();c.globalAlpha=Math.min(1,(a.dropUntil-g.time)/.35);
      ellipse(c,0,-21,22,28,'#9cd8fa12','#b8ebffc9',1.2);
      arc(c,0,-21,24,t*2,t*2+1.4,'#dcfaff',1.5);
      c.restore();
    }
    if(a.shield>0&&a.shieldUntil>g.time){
      // A broken halo leaves the silhouette and incoming projectiles readable.
      c.strokeStyle='#beefcc';c.lineWidth=1.5;c.beginPath();
      c.ellipse(0,-19,21,27,0,-1.07,.81);c.stroke();
      c.beginPath();c.ellipse(0,-19,21,27,0,2.04,3.94);c.stroke();
      star(c,18,-32,2.8,palettes.guard.lite);
    }
    c.restore();
  }
  function decoy(c,d,now,t){
    const p=palettes.arcane;
    c.save();c.translate(d.x,d.y);
    c.globalAlpha=Math.max(0,Math.min(1,(d.until-now)/.36))*.74;
    ellipse(c,0,2,19,7,null,p.hi+'a1',1);
    const lift=Math.sin(t*2.4)*1.5;
    c.translate(0,lift);
    poly(c,[-15,-4,-10,-22,-7,-32,0,-45,7,-34,10,-26,8,-19,15,-4,5,-7,0,-2,-5,-7],'#473756aa',p.hi,1.25);
    poly(c,[-7,-27,-1,-32,5,-30,8,-27,4,-23,-2,-22],'#292136',p.hi,.8);
    line(c,[0,-26,4,-27],p.lite,1.15);
    for(let i=0;i<2;i++)line(c,[-11+i*4,-14+i*3,-2+i*1.5,-17+i*4,6+i*3,-15+i*4],p.hi+'8f',.9);
    c.restore();
  }
  function nameplate(c,a,placed) {
    const text=heroName(a),prefix=Identity.prefix(a),ink=heroInk(a),down=a.downed||a.hp<=0;
    c.save();c.font='bold 12px "Microsoft YaHei UI",system-ui,sans-serif';
    const tagW=prefix?c.measureText(prefix).width:0,nameW=c.measureText(text).width;
    const maxText=mobile?142:184,stack=Boolean(prefix&&tagW+nameW>maxText);
    const labelWidth=Math.min(maxText,stack?Math.max(tagW,nameW):tagW+nameW);
    const width=Math.max(46,Math.ceil(labelWidth)+14),extra=stack?13:0;
    let y=a.y-(down?33:63);
    const x=a.x-width/2;
    for(let i=0;i<placed.length;i++){
      if(placed.some(b=>x<b.x+b.w+2&&x+width>b.x-2&&y+4>b.top-2&&y-16-extra<b.y+4))y-=22+extra;
    }
    placed.push({x,y,w:width,top:y-15-extra});
    c.fillStyle='#161522e8';c.fillRect(x,y-15-extra,width,20+extra);
    c.strokeStyle=ink;c.globalAlpha=.8;c.lineWidth=.9;c.strokeRect(x+.5,y-14.5-extra,width-1,19+extra);c.globalAlpha=1;
    c.textAlign=stack||!prefix?'center':'left';c.textBaseline='middle';c.lineWidth=2.5;c.strokeStyle='#151322';
    const start=a.x-labelWidth/2;
    if(prefix){
      const tagX=stack?a.x:start,tagY=y-7-extra;
      c.strokeText(prefix,tagX,tagY,maxText);c.fillStyle='#f4cf79';c.fillText(prefix,tagX,tagY,maxText);
    }
    const nameX=stack||!prefix?a.x:start+tagW;
    c.strokeText(text,nameX,y-7,maxText);c.fillStyle='#fff9ed';c.fillText(text,nameX,y-7,maxText);
    const fraction=bound(a.hp/Math.max(1,a.maxHp),0,1);
    c.fillStyle='#514955';c.fillRect(x+3,y+1,width-6,2);
    c.fillStyle=fraction<.3?'#ff8396':'#9be2bc';c.fillRect(x+3,y+1,(width-6)*fraction,2);
    c.restore();
  }
  function mageVfx(c,t) {
    c.save();c.globalCompositeOperation='lighter';
    const lightning=typeof Palette!=='undefined' && Palette.custom('lightning');
    const missile=typeof Palette!=='undefined' && Palette.custom('missile');
    // Forked ice lightning across the western flank.
    const flash=.52+.18*Math.sin(t*2.3);c.globalAlpha=flash;
    const pts=[-93,-51,-111,-61,-135,-61,-145,-70,-151,-66,-170,-77,-175,-71,-199,-78,-215,-71,-234,-77];
    line(c,pts,lightning?lightning+'42':'rgba(66,150,255,.26)',9);line(c,pts,lightning||'#739fff',3);line(c,pts,'#eafcff',1.3);
    line(c,[-151,-66,-148,-81,-163,-90,-162,-99,-173,-104],lightning||'#91c9ff',1);
    line(c,[-199,-78,-208,-87,-217,-86,-222,-95],lightning||'#98d6ff',1);
    c.globalAlpha=1;
    for(let i=0;i<2;i++){
      let sx=58+i*20,sy=1+i*9,tx=154+i*20,ty=59-i*4;
      let q=(t*.23+i*.49)%1;
      c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(118,4+i*10,tx,ty);c.strokeStyle=missile?missile+'75':'rgba(174,108,255,.45)';c.lineWidth=1.4;c.stroke();
      let x=(1-q)*(1-q)*sx+2*(1-q)*q*118+q*q*tx,y=(1-q)*(1-q)*sy+2*(1-q)*q*(4+i*10)+q*q*ty;
      halo(c,x,y,15,missile||'#b978ff',.65);star(c,x,y,5,missile||'#f2cfff');
    }
    c.restore();
  }
  function comet(c,x,y,size,t) {
    const ink=typeof Palette!=='undefined' && Palette.custom('meteor');
    c.save();c.translate(x,y);c.scale(size,size);c.rotate(.15);c.globalCompositeOperation='lighter';
    c.save();c.rotate(-.91);
    const glow=c.createLinearGradient(-6,0,142,0);glow.addColorStop(0,ink?ink+'d6':'rgba(255,130,51,.84)');glow.addColorStop(.42,ink?ink+'6e':'rgba(248,79,45,.43)');glow.addColorStop(1,'rgba(129,17,51,0)');
    poly(c,[-13,-1,-3,-8,21,-11,60,-7,144,-4,79,1,122,3,50,12,14,11,-3,9],glow);
    for(let i=0;i<13;i++){
      let d=hsh(i,32)*100+24,dy=hsh(i,87)*28-14;
      let co=c.createLinearGradient(0,0,d,0);co.addColorStop(0,i%3?(ink||'#ffb34c'):'#fff6eb');co.addColorStop(.5,ink?ink+'a2':i%3?'rgba(244,91,39,.6)':'rgba(255,161,76,.72)');co.addColorStop(1,'rgba(151,48,51,0)');
      let w=1+hsh(i,60)*3;poly(c,[-2,dy*.36,25,dy-w,Math.max(27,d-15),dy*.85-w*.5,d+Math.sin(t*2+i)*5,dy*.8,32,dy+w],co);
    }
    halo(c,0,0,31,ink||'#ff7029',.82);poly(c,[-12,-1,-10,-7,-1,-10,9,-7,14,-5,15,1,6,6,0,8,-8,6],ink||'#fb9750');
    poly(c,[-10,-2,-6,-7,1,-7,5,-3,1,3,-6,4],'#fff2dc');poly(c,[-12,0,-8,4,-2,5,1,8,-8,6],ink||'#ffad67');
    c.restore();
    for(let i=0;i<24;i++){let q=(t*.22+hsh(i,321))%1,dx=q*97+hsh(i,71)*8,dy=-q*122+(hsh(i,42)-.5)*35;let f=1-q;c.globalAlpha=f*.9;line(c,[dx,dy,dx+3+q*4,dy-5-q*5],i%4?(ink||'#ff9867'):'#ffe9d8',1.3+f*.8)}
    c.restore();
  }
  function dais(c,t) {
    // Individual beveled voussoirs give the ritual platform a broken stone edge.
    const count=24,rx=204,ry=102;
    c.save();ellipse(c,0,12,rx+9,ry+5,'rgba(6,4,12,.62)');
    for(let j=0;j<count;j++){
      let a=j*TAU/count+.012,b=(j+1)*TAU/count-.014,dis=hsh(j,951)>.86?6:0;
      let ax=Math.cos(a)*(rx+dis),ay=Math.sin(a)*(ry+dis*.5),bx=Math.cos(b)*(rx+dis),by=Math.sin(b)*(ry+dis*.5);
      if(Math.sin((a+b)/2)>-.1){
        poly(c,[ax,ay,bx,by,bx,by+9,ax,ay+9],j%3?'#332735':'#443040','#211c28',1);
        line(c,[ax+1,ay+7,bx-1,by+7], '#5b3c49',.8);
      }
    }
    ellipse(c,0,-1,rx-2,ry-2,'#302430');
    for(let j=0;j<count;j++){
      let a=j*TAU/count+.013,b=(j+1)*TAU/count-.016,dis=hsh(j,951)>.86?6:0;
      let ax=Math.cos(a)*(rx+dis),ay=Math.sin(a)*(ry+dis*.5),bx=Math.cos(b)*(rx+dis),by=Math.sin(b)*(ry+dis*.5);
      let iax=Math.cos(a)*169,iay=Math.sin(a)*82,ibx=Math.cos(b)*169,iby=Math.sin(b)*82;
      let col=['#53404b','#5b4550','#4d3b49','#513c46'][j%4];
      poly(c,[ax,ay,bx,by,ibx,iby,iax,iay],col,'#2e2633',1.2);
      line(c,[ax,ay,bx,by],'#967182',.9);line(c,[iax,iay,ibx,iby],'#956978',1);
      const m=(a+b)/2; c.save();c.translate(Math.cos(m)*186,Math.sin(m)*91);c.scale(1,.67);c.rotate(m+Math.PI/2);glyph(c,0,0,1.05,j,j%4?'#c48978':'#e9ae80');c.restore();
    }
    const grad=c.createRadialGradient(-30,-20,4,0,0,170);grad.addColorStop(0,'#6a4146');grad.addColorStop(.51,'#4d333c');grad.addColorStop(1,'#2c2434');
    ellipse(c,0,0,169,82,grad,'#967181',1.3);
    c.save();c.beginPath();c.ellipse(0,0,168,81,0,0,TAU);c.clip();c.globalAlpha=.29;
    for(let i=-4;i<=4;i++){line(c,[-200,i*22,200,i*22],'#1d1724',1.7);for(let j=-4;j<=4;j++){let x=j*51+(i&1)*25;line(c,[x,i*22,x,(i+1)*22],'#211925',1.3)}}
    c.restore();
    sigil(c,0,0,155,76,'rgba(242,164,130,.48)',.25,true);
    sigil(c,0,0,119,57,'rgba(244,153,124,.46)',-.17);
    ellipse(c,0,0,87,42,null,'rgba(238,171,157,.42)',1);
    c.restore();
  }
  function menuGround(c,left,top,ww,hh,t) {
    c.fillStyle='#17141e';c.fillRect(left,top,ww,hh);
    c.save();c.transform(.97,.22,-.68,.64,0,0);
    // Invert the oblique floor transform to cover any aspect ratio.
    const corners=[[left,top],[left+ww,top],[left,top+hh],[left+ww,top+hh]].map(([x,y])=>[(.64*x+.68*y)/.7704,(-.22*x+.97*y)/.7704]);
    const xmin=Math.min(...corners.map(p=>p[0])),xmax=Math.max(...corners.map(p=>p[0])),ymin=Math.min(...corners.map(p=>p[1])),ymax=Math.max(...corners.map(p=>p[1]));
    for(let j=Math.floor(ymin/256)-1;j<=Math.ceil(ymax/256);j++)for(let i=Math.floor(xmin/256)-1;i<=Math.ceil(xmax/256);i++)c.drawImage(tile(i,j),i*256,j*256);
    c.restore();
    halo(c,-134,-13,265,'rgba(117,66,146,.25)');halo(c,128,-78,220,'rgba(193,91,70,.28)');halo(c,-179,-55,122,'rgba(69,82,144,.26)');
    const fixtures=[[-320,-116,1.4,0],[-257,-86,.78,2],[-187,-115,.9,1],[26,-176,.78,3],[249,-148,1.34,0],[310,-94,1.1,1],[303,59,.95,3],[-262,28,.8,2],[-294,124,1.5,1],[215,128,1.1,0],[102,152,1.3,2],[-398,65,1.35,0],[388,-31,1.4,2],[347,133,.97,1]];
    for(let i=0;i<fixtures.length;i++){let [x,y,s,k]=fixtures[i];ruin(c,x,y,s,.031*i,t,k)}
    dais(c,t);
  }
  let menuFloor=null;
  function menuScene(c,w,h,g,t) {
    const compact=w<720;
    const scale=compact?Math.max(.55,Math.min(.83,w/580,h/780)):Math.min(1.52,w/1190,h/680);
    const ax=compact?w*.49:w*.405,ay=compact?h*.385:h*.665;
    const left=-ax/scale,top=-ay/scale,ww=w/scale,hh=h/scale;
    c.save();c.translate(ax,ay);c.scale(scale,scale);
    if(mobile){
      if(!menuFloor||menuFloor.width!==Math.ceil(w)||menuFloor.height!==Math.ceil(h)){
        menuFloor=document.createElement('canvas');
        menuFloor.width=Math.ceil(w);menuFloor.height=Math.ceil(h);
        const ctx=menuFloor.getContext('2d',{alpha:false});
        ctx.setTransform(scale,0,0,scale,ax,ay);
        menuGround(ctx,left,top,ww,hh,0);
      }
      c.drawImage(menuFloor,left,top,ww,hh);
    }else menuGround(c,left,top,ww,hh,t);
    c.save();c.globalCompositeOperation='lighter';halo(c,13,-12,125,'#ca6a49',.23);
    sigil(c,126,-64,61,28,'rgba(255,109,93,.72)',t*.075,true);
    sigil(c,-170,-72,34,14,'rgba(122,187,248,.50)',-t*.14);
    for(let j=0;j<5;j++){let a=-.55+j*.96;c.save();c.translate(Math.cos(a)*128,Math.sin(a)*63);c.scale(1,.6);star(c,0,0,2.2,'#efad83');c.restore()}
    c.restore();
    const mobs=[[-229,-70,'shade',1.15],[-184,-91,'skitter',.96],[-83,-119,'shade',.91],[-32,-107,'skitter',.88],[78,-119,'wisp',.98],[155,-86,'brute',1.12],[211,-49,'shade',1.02],[235,-14,'skitter',1.15],[210,52,'wisp',1.02],[164,76,'shade',1.25],[119,108,'skitter',1.08],[-163,74,'brute',1.05],[-200,39,'skitter',.93],[-243,5,'shade',1.0],[12,114,'skitter',1.05]];
    const selected=archetype(g.selected||'fire'),others=Object.keys(palettes).filter(k=>k!==selected);
    const figures=mobs.map(([x,y,k,s],i)=>({y,draw:()=>{
      const facing=x>0?Math.PI:0;
      if(mobile){
        c.save();c.translate(x,y);c.scale(s,s);
        drawMonster(c,{x:0,y:0,kind:k,seed:i*3,facing},t,1,0,0);c.restore();
      }else enemy(c,{x,y,kind:k,seed:i*3,facing},t,s);
    }}));
    const seats=[[-16,1,1.96,.1],[-85,-19,1.24,Math.PI],[48,23,1.36,.2],[63,-26,1.22,0]];
    const roster=Array.isArray(g.lobbyRoster)&&g.lobbyRoster.length?g.lobbyRoster:null;
    const squad=roster?roster.map((p,i)=>({seat:seats[i],kind:archetype(p.kind),member:p})):
      [selected,...others].map((kind,i)=>({seat:seats[i],kind}));
    for(const {seat:[x,y,s,angle],kind:k,member} of squad){
      figures.push({y,draw:()=>{
        const p=palettes[k],ink=member?heroInk(member):p.glow;
        c.save();c.globalCompositeOperation='lighter';halo(c,x,y-8,s>1.5?57:32,ink,.25);sigil(c,x,y+1,s*15,s*6.3,ink+'88',t*.19);c.restore();
        mage(c,x,y,k,null,s,0,angle,s>1.5,t);
        if(member?.nickname)cartouche(c,x,y+11,member.nickname,ink);
      }});
    }
    for(const f of figures.sort((a,b)=>a.y-b.y))f.draw();
    mageVfx(c,t);comet(c,123+Math.sin(t*1.2)*1.7,-76+Math.cos(t*1.2)*2,.98,t);
    c.save();c.globalCompositeOperation='lighter';
    const sparks=mobile?20:55;
    for(let i=0;i<sparks;i++){
      const q=(t*.085+hsh(i,42))%1;
      const x=-230+hsh(i,86)*470+Math.sin(q*3+i)*7,y=-124+hsh(i,27)*221-q*27;
      const col=i%6===0?'#dcc0ff':i%4===0?'#80c9e7':'#edac7e';c.globalAlpha=.2+Math.sin(Math.PI*q)*.65;
      if(i%5===0)star(c,x,y,2.2+hsh(i,22)*1.4,col);else ellipse(c,x,y,hsh(i,74)+.35,.6+hsh(i,15),col);
    }c.restore();
    c.restore();
    const shade=c.createRadialGradient(ax,ay,Math.min(w,h)*.14,ax,ay,Math.max(w*.67,h*.85));
    shade.addColorStop(0,'rgba(8,6,15,0)');shade.addColorStop(.52,'rgba(12,8,18,.21)');shade.addColorStop(1,'rgba(10,8,16,.85)');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    const topShade=c.createLinearGradient(0,0,0,ay*.85);topShade.addColorStop(0,'rgba(14,10,20,.73)');topShade.addColorStop(.55,'rgba(19,13,27,.43)');topShade.addColorStop(1,'rgba(12,9,18,0)');c.fillStyle=topShade;c.fillRect(0,0,w,ay*.85);
  }
  const callouts=['','集合!','小心友伤!','救命!','漂亮!'];
  const uiFont='600 12px "Microsoft YaHei UI",system-ui,sans-serif';
  let hudCache=null;
  // Prefer the lower right. A panel edge is also a candidate on small phones.
  // Computing this with the existing HUD cache avoids layout reads every frame.
  function radarSlot(w,top,bottom,blocks,rightEdge,touch){
    const gap=6,left=touch?Math.ceil(w/2)+2:gap;
    const sizes=touch?[92,88,76,64]:[104,92,76];
    for(const size of sizes){
      const right=rightEdge-size,base=bottom-size-gap,first=top+gap;
      if(right<left||base<first)continue;
      const xs=new Set([right,left]),ys=new Set([base,first]);
      for(const b of blocks){
        xs.add(Math.floor(b.x-size-gap));xs.add(Math.ceil(b.x+b.w+gap));
        ys.add(Math.floor(b.y-size-gap));ys.add(Math.ceil(b.y+b.h+gap));
      }
      let best=null,score=Infinity;
      for(const x of xs){
        if(x<left||x>right)continue;
        for(const y of ys){
          if(y<first||y>base)continue;
          const cost=(right-x)**2*1.5+(base-y)**2;
          if(cost>=score)continue;
          if(blocks.some(b=>x+size+gap>b.x&&x<b.x+b.w+gap&&y+size+gap>b.y&&y<b.y+b.h+gap))continue;
          best={x,y,w:size,h:size};score=cost;
          if(!cost)return best;
        }
      }
      if(best)return best;
    }
    return null;
  }
  function hudSpace(w,h) {
    const now=performance.now();
    if(hudCache && hudCache.w===w && hudCache.h===h && now-hudCache.at<150)return hudCache;
    let top=0,bottom=h,rightEdge=w-10,radar=null;
    const blocks=[];
    if(typeof document!=='undefined' && document.querySelectorAll){
      for(const el of document.querySelectorAll('.topbar,.controls-bar,.hud-left-stack > *,.hud-center-stack > *,.hud-right-stack > *,.hud-build,.abilities,.xp-wrap,#touchPad,#touchAim,.touch-actions,#spectateBar,#toast,#achievementBanner,#relicTip,#tacticMenu[open] .signal-options,#ffPanel,#bgmLevelPanel')){
        const r=el.getBoundingClientRect();
        if(!r.width||!r.height)continue;
        if(el.matches('.topbar'))top=Math.max(top,r.bottom);
        else if(el.matches('.controls-bar'))bottom=Math.min(bottom,r.top);
        else {
          blocks.push({x:r.left,y:r.top,w:r.width,h:r.height});
          if(el.id==='touchAim')rightEdge=Math.min(rightEdge,Math.floor(r.right));
        }
      }
      if(document.body?.dataset.mode==='game'){
        radar=radarSlot(w,top,bottom,blocks,rightEdge,DeviceProfile.touch);
        if(radar)blocks.push(radar);
      }
    }
    const pad=21;
    return hudCache={at:now,w,h,top,bottom,blocks,radar,left:pad,right:w-pad,upper:top+pad,lower:bottom-pad};
  }
  let radarCanvas,radarContext,radarLastPaint=-Infinity,radarRun,radarBox='';
  function updateRadar(g,w,h){
    const now=performance.now();
    if(now-radarLastPaint<125&&radarRun===g.rewardKey&&hudCache?.w===w&&hudCache?.h===h)return;
    radarLastPaint=now;radarRun=g.rewardKey;
    radarCanvas??=document.getElementById('tacticalRadar');
    if(!radarCanvas)return;
    const box=hudSpace(w,h).radar;
    if(!box){radarCanvas.removeAttribute('data-placed');radarBox='';return;}
    const stamp=box.x+'/'+box.y+'/'+box.w;
    if(stamp!==radarBox){
      radarBox=stamp;
      radarCanvas.style.transform='translate('+box.x+'px,'+box.y+'px)';
      radarCanvas.style.width=radarCanvas.style.height=box.w+'px';
      radarCanvas.dataset.placed='';
    }
    radarContext??=radarCanvas.getContext('2d');
    const c=radarContext;
    if(!c||!(g.w>0&&g.h>0))return;
    c.clearRect(0,0,104,104);
    ellipse(c,52,52,50,50,'#151421b8','#a3a6aaad',1);
    ellipse(c,52,52,45.5,45.5,null,'#aca8c12d',1);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,dx=Math.cos(a),dy=Math.sin(a);
      line(c,[52+dx*46.5,52+dy*46.5,52+dx*50,52+dy*50],'#d3ceb7b3',1.4);
    }
    // Fit the entire rectangular battlefield into the circle without changing
    // its aspect ratio. Every team sees the same north-up world coordinates.
    const scale=84/Math.hypot(g.w,g.h);
    const left=52-g.w*scale/2,top=52-g.h*scale/2;
    c.strokeStyle='#b5acb644';c.lineWidth=.75;c.strokeRect(left,top,g.w*scale,g.h*scale);
    const x=o=>left+o.x*scale,y=o=>top+o.y*scale;
    for(const e of g.events){
      ellipse(c,x(e),y(e),4.3,4.3,null,e.kind==='extraction'?'#78f2ae':'#eac27a',1.6);
    }
    for(const chest of g.chests)if(!chest.claimed)ellipse(c,x(chest),y(chest),2.3,2.3,'#ffe35d','#29231c',.7);
    // Only this low-rate marker pass examines the enemy list. Common enemies
    // do not generate marker objects, draw calls, trails, or particles.
    for(const e of g.enemies){
      if(e.kind==='boss'&&e.hp>0)ellipse(c,x(e),y(e),3.8,3.8,'#ff6475','#341929',1);
    }
    const selfId=g.selfId??0;
    for(const a of g.team){
      if(a.id===selfId)continue;
      if(a.hp<=0){
        const px=x(a),py=y(a);
        c.globalAlpha=.64+.36*(1+Math.sin(g.time*6))/2;
        line(c,[px-3.5,py,px+3.5,py],'#85fff3',2);
        line(c,[px,py-3.5,px,py+3.5],'#85fff3',2);
        c.globalAlpha=1;
      }else ellipse(c,x(a),y(a),2.8,2.8,palettes[a.kind]?.hi||'#d4a7ff','#231d2a',.8);
    }
    const self=g.team.find(a=>a.id===selfId);
    if(self){
      c.save();c.translate(x(self),y(self));c.rotate(self.facing||0);
      poly(c,[5.2,0,-3.5,-3.5,-2,0,-3.5,3.5],'#fffdf0',self.hp<=0?'#6ef4ed':'#201c2a',1);
      c.restore();
    }
  }
  const bound=(n,min,max)=>Math.max(min,Math.min(max,n));
  function overlapArea(a,b) {
    return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
      Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  }
  function chooseEdge(u,v,tx,ty,space,placed,labelWidth=0) {
    const {left,right,upper,lower}=space;
    const ox=bound(u,left+1,right-1),oy=bound(v,upper+1,lower-1);
    const dx=tx-ox,dy=ty-oy;
    const kx=dx>0?(right-ox)/dx:dx<0?(left-ox)/dx:Infinity;
    const ky=dy>0?(lower-oy)/dy:dy<0?(upper-oy)/dy:Infinity;
    const k=Math.min(kx,ky),x=ox+k*dx,y=oy+k*dy;
    const vertical=kx<ky,inside=vertical?(dx>0?-1:1):(dy>0?-1:1);
    let result=null,score=Infinity;
    // Keep the true ray intersection whenever it is free. Shift along the rim or
    // just inside a HUD panel when several directions fall on the same bearing.
    for(let depth=0;depth<=162;depth+=18){
      for(let distance=0;distance<=180;distance+=18){
        const travel=depth*depth*1.15+distance*distance;
        if(travel>=score)continue;
        for(const shift of distance?[distance,-distance]:[0]){
          const px=bound(x+(vertical?inside*depth:shift),left,right);
          const py=bound(y+(vertical?shift:inside*depth),upper,lower);
          let label=null,box={x:px-19,y:py-19,w:38,h:38};
          if(labelWidth){
            const lx=bound(px-labelWidth/2,left-17,right+17-labelWidth);
            const ly=py+33>lower+16?py-33:py+15;
            label={x:lx,y:ly,w:labelWidth,h:17};
            const bx=Math.min(lx,box.x),by=Math.min(ly,box.y);
            box={x:bx,y:by,w:Math.max(lx+labelWidth,px+19)-bx,h:Math.max(ly+17,py+19)-by};
          }
          let cost=travel;
          for(const b of space.blocks)cost+=overlapArea(box,b)*1000;
          for(const b of placed)cost+=overlapArea(box,b)*3000;
          if(cost<score){result={x:px,y:py,angle:Math.atan2(ty-py,tx-px),box,label};score=cost;}
          if(!cost)return result;
        }
      }
    }
    return result;
  }
  function edgeSeal(c,pos,style,t) {
    const {ink,kind,id,down}=style;
    c.save();c.translate(pos.x,pos.y);
    c.save();c.rotate(pos.angle);
    poly(c,[19,0,10,-5,10,5],'#1c1826',ink,1.1);
    poly(c,[16,0,12,-2.4,12,2.4],ink);c.restore();
    ellipse(c,0,0,12,12,'#1b1725f5',ink,1.45);
    if(down){
      arc(c,0,0,14,0,TAU,'rgba(255,190,194,'+(.33+Math.sin(t*5)*.18)+')',1.6);
      line(c,[-4,0,4,0],'#ffe3e3',2.6);line(c,[0,-4,0,4],'#ffe3e3',2.6);
    }else if(kind==='boss'){
      poly(c,[-6,-4,-3,-1,0,-6,3,-1,6,-4,5,3,-5,3],ink);
      line(c,[-4,5,4,5],ink,1.3);
    }else if(kind==='exit'){
      ellipse(c,-1,0,4.2,7,null,ink,1.2);line(c,[-1,0,6,0,3,-3],ink,1.6);
    }else if(kind==='orb'){
      ellipse(c,0,0,4.2,4.2,ink);c.rotate(-.4);ellipse(c,0,0,7.5,2.5,null,ink,1);
    }else if(kind==='corrupt'||kind==='obelisk'){
      poly(c,[0,-7,4,-2,4,5,0,7,-4,5,-4,-2],null,ink,1.25);line(c,[0,-4,-1,0,2,2,0,4],ink,1);
    }else if(kind==='treasure'){
      poly(c,[-6,-3,-3,-6,4,-6,6,-3,6,4,4,5,-6,5],null,ink,1.2);
      line(c,[-6,-1,6,-1],ink,1);line(c,[0,-2,0,2],ink,2);
    }else if(kind==='ritual'){
      poly(c,[0,-7,6,0,0,7,-6,0],null,ink,1.3);ellipse(c,0,0,2,2,ink);
    }else{
      // A small wizard hood remains readable inside the class-colored seal.
      poly(c,[-6,1,-4,-3,-1,-7,1,-3,4,-2,6,1],ink);
      line(c,[-3,3,0,5,3,3],ink,1.35);
    }
    if(id!==undefined){
      ellipse(c,-8,8,5,5,'#171420',ink,1);
      c.fillStyle='#fff6e5';c.textAlign='center';c.textBaseline='middle';
      c.font='700 8px ui-monospace,monospace';c.fillText(String(id+1),-8,8.5);
    }
    c.restore();
    if(pos.label){
      const b=pos.label;
      c.save();c.fillStyle='#191522f2';c.fillRect(b.x,b.y,b.w,b.h);
      c.strokeStyle=ink;c.lineWidth=.9;c.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);
      c.textAlign='center';c.textBaseline='middle';c.font=uiFont;
      c.fillStyle='#fff7eb';c.fillText(style.label,b.x+b.w/2,b.y+b.h/2);c.restore();
    }
  }
  function bubble(c,a,anchor,space,placed,until) {
    const text=heroName(a)+' · '+callouts[a.callout],ink=heroInk(a);
    c.save();c.font=uiFont;
    const width=Math.ceil(c.measureText(text).width+22),height=23;
    const sx=anchor.x,sy=anchor.y,edge=anchor.edge;
    const above=edge?23:6,points=[[0,-above-height],[-width*.68,-above-height],[width*.68,-above-height],
      [-width*.76,7],[width*.76,7],[0,-above-height-27],[0,edge?23:20]];
    let best=null,score=Infinity;
    for(let i=0;i<points.length;i++){
      const [ox,oy]=points[i];
      const x=bound(sx+ox-width/2,3,space.w-width-3),y=bound(sy+oy,space.top+3,space.bottom-height-3);
      const b={x:x-2,y:y-2,w:width+4,h:height+4};
      let cost=i*3;
      for(const block of space.blocks)cost+=overlapArea(block,b)*10;
      for(const block of placed)cost+=overlapArea(block,b)*20;
      if(cost<score){score=cost;best={x,y,b};}
      if(!cost)break;
    }
    const {x,y,b}=best;placed.push(b);
    c.globalAlpha*=Math.min(1,until/.2);
    const tailX=bound(sx,x+7,x+width-7),tailY=sy>y+height/2?y+height:y;
    line(c,[tailX,tailY,sx,sy],ink+'bc',1.3);
    poly(c,[x+4,y,x+width-4,y,x+width,y+4,x+width,y+height-4,x+width-4,y+height,x+4,y+height,x,y+height-4,x,y+4],
      '#191623f5',ink,1.1);
    poly(c,[x+5,y+height/2,x+8,y+height/2-3,x+11,y+height/2,x+8,y+height/2+3],ink);
    c.textAlign='left';c.textBaseline='middle';c.fillStyle='#fff7e9';c.fillText(text,x+15,y+height/2+.5);c.restore();
  }
  function battleSignals(c,w,h,g,t,left,top,dx,dy) {
    const self=g.team.find(a=>a.id===(g.selfId??0))||g.team[0];
    const origin=self.hp<=0?g.cam:self;
    const targets=[];
    for(const a of g.team){
      const down=a.downed||a.hp<=0;
      targets.push({actor:a,entity:a,kind:'mage',id:a.id,ink:heroInk(a),down,
        label:heroName(a)+(down?' · 待救援':''),rank:down?0:2});
    }
    for(const e of g.enemies||[])if(e.kind==='boss'&&e.hp>0)
      targets.push({entity:e,kind:'boss',ink:'#ff9b8e',label:World.bossNames?.[e.bossType],rank:1});
    for(const e of g.events||[]){
      if(e.kind==='extraction')targets.push({entity:e,kind:'exit',ink:inkGold,rank:3});
      if(e.kind==='escort')targets.push({entity:e,kind:'orb',ink:inkGreen,rank:4});
      const mission=missionStyles[e.kind];
      if(mission)targets.push({entity:e,kind:e.kind,ink:mission.ink,label:mission.label,rank:e.deadline?4:5});
    }
    const space=hudSpace(w,h);
    if(space.lower<=space.upper+2||space.right<=space.left+2)return;
    const placed=[],speech=[];
    for(const entry of targets.sort((a,b)=>a.rank-b.rank)){
      const {entity,actor,down}=entry;
      const x=entity.x-left,y=entity.y-top;
      const off=x<0||x>w||y<space.top||y>space.bottom;
      let anchor=null;
      if(off && (entity!==self||down)){
        let labelWidth=0;
        if(entry.label){c.save();c.font=uiFont;labelWidth=Math.ceil(c.measureText(entry.label).width+10);c.restore();}
        const pos=chooseEdge(origin.x-left,origin.y-top,x,y,space,placed,labelWidth);
        if(!pos)continue;
        placed.push(pos.box);edgeSeal(c,pos,entry,t);
        anchor={x:pos.x,y:pos.y,edge:true};
      }else if(!off)anchor={x:x+dx,y:y+dy-(down?50:82)};
      if(anchor&&actor&&callouts[actor.callout]&&actor.calloutUntil>g.time)
        speech.push({actor,anchor,until:actor.calloutUntil-g.time});
    }
    for(const s of speech)bubble(c,s.actor,s.anchor,space,placed,s.until);
  }
  const drawList=[];
  function arrivalBeam(c,a,now,visible){
    const age=3-(a.dropUntil-now);
    if(!(age>=0&&age<.9))return;
    const x=a.dropX??a.x,y=a.dropY??a.y;
    if(!visible({x,y},155))return;
    const p=age/.9,w=13*(1-p)+2;
    c.save();c.translate(x,y);c.globalAlpha=(1-p)*.85;
    c.globalCompositeOperation='lighter';
    poly(c,[-w*1.6,-150,w*1.6,-150,w,0,-w,0],'#78cfff29');
    line(c,[-w,-150,-w*.55,-4],'#bdeaffab',1.8);
    line(c,[w,-150,w*.55,-4],'#bdeaffab',1.8);
    line(c,[0,-142,0,-2],'#dcfaffd9',2.4);
    ellipse(c,0,0,14+p*19,5+p*7,null,'#dbf4ff',1.7);
    c.restore();
  }
  function lordHazards(c,g,visible){
    for(const h of g.bossHazards||[]){
      const age=g.time-h.start,active=age>=h.delay;
      if(age<0||age>h.delay+h.duration||!visible(h,(h.length||h.r)+h.r+8))continue;
      c.save();c.translate(h.x,h.y);
      if(h.kind==='charge'){
        c.rotate(h.angle);
        const ink=active?'#ffc9a5':'#ff8587';
        c.fillStyle=active?'#ff7a642c':'#ed53523c';c.fillRect(0,-h.r,h.length,h.r*2);
        c.strokeStyle=ink;c.lineWidth=1.9;c.strokeRect(0,-h.r,h.length,h.r*2);
        const progress=Math.min(1,age/h.delay);
        c.fillStyle='#ff9b7a7d';c.fillRect(0,-h.r,h.length*progress,2.8);
        if(active){
          const front=h.length*Math.min(1,(age-h.delay)/h.duration);
          c.fillStyle='#39242766';c.fillRect(0,-h.r,front,h.r*2);
          line(c,[front,-h.r,front,h.r],'#ffe6bf',3);
        }
        for(let x=34;x<h.length-8;x+=58)
          line(c,[x-6,-6,x,0,x-6,6],ink,1.55);
      }else if(h.kind==='shock'){
        const radius=h.r*Math.max(0,Math.min(1,(age-h.delay)/h.duration));
        if(radius>.1){
          arc(c,0,0,radius,0,TAU,'#f9835658',14);
          arc(c,0,0,radius,0,TAU,'#ffcc8d',2.4);
        }
      }else if(h.kind==='rays'){
        c.rotate(World.rayAngle(h,g.time));
        for(let i=0;i<4;i++){
          if(active){
            line(c,[0,0,h.length,0],'#d56ad1b0',h.r*2);
            line(c,[0,0,h.length,0],'#ffdeff',2.3);
          }else{
            c.setLineDash([9,5]);line(c,[0,0,h.length,0],'#ff9cb4',1.8);c.setLineDash([]);
          }
          c.rotate(Math.PI/2);
        }
      }
      c.restore();
    }
  }
  let shadeBuffer=null;
  function overdriveLight(c,w,h,state,now){
    if(!(state?.until>now))return;
    const remaining=state.until-now;
    const strength=Math.min(1,remaining/.65,Math.max(0,(10-remaining)/.3));
    c.save();c.globalAlpha=strength;
    c.fillStyle='rgba(255,207,98,.065)';c.fillRect(0,0,w,h);
    c.strokeStyle='rgba(255,216,126,.65)';c.lineWidth=2;
    const m=7,extent=Math.min(38,w*.09,h*.09);
    c.beginPath();
    for(const [x,y,sx,sy] of [[m,m,1,1],[w-m,m,-1,1],[m,h-m,1,-1],[w-m,h-m,-1,-1]]){
      c.moveTo(x,y+sy*extent);c.lineTo(x,y+sy*6);c.lineTo(x+sx*6,y);c.lineTo(x+sx*extent,y);
    }
    c.stroke();c.restore();
  }
  function vignette(c,w,h){
    if(!shadeBuffer||shadeBuffer.width!==Math.ceil(w)||shadeBuffer.height!==Math.ceil(h)){
      shadeBuffer=document.createElement('canvas');
      shadeBuffer.width=Math.ceil(w);shadeBuffer.height=Math.ceil(h);
      const s=shadeBuffer.getContext('2d'),v=s.createRadialGradient(
        w*.5,h*.49,Math.min(w,h)*.3,w*.5,h*.49,Math.hypot(w,h)*.57);
      v.addColorStop(0,'rgba(8,6,16,0)');v.addColorStop(1,'rgba(8,6,16,.42)');
      s.fillStyle=v;s.fillRect(0,0,w,h);
    }
    c.drawImage(shadeBuffer,0,0,w,h);
  }
  function render(c,w,h,g,clock) {
    if(!w||!h||!g)return;const t=Number.isFinite(clock)?clock:0;
    c.save();
    if(g.mode==='menu'||!g.cam||!g.team?.length){menuScene(c,w,h,g,t);c.restore();return}
    const cam=g.cam,shake=Math.max(0,Math.min(12,g.shake||0)),dx=shake*Math.sin(t*95),dy=shake*Math.sin(t*128)*.69;
    const l=cam.x-w/2,top=cam.y-h/2;const view={x:l-16,y:top-16,w:w+32,h:h+32};
    c.translate(-l+dx,-top+dy);c.lineJoin='round';c.lineCap='round';
    battlefieldFloor(c,view,t,g);
    if(g.w&&g.h&&(view.x<12||view.y<12||view.x+view.w>g.w-12||view.y+view.h>g.h-12)){
      c.fillStyle='#100d17';
      if(view.x<0)c.fillRect(view.x,view.y,-view.x,view.h);
      if(view.y<0)c.fillRect(view.x,view.y,view.w,-view.y);
      if(view.x+view.w>g.w)c.fillRect(g.w,view.y,view.x+view.w-g.w,view.h);
      if(view.y+view.h>g.h)c.fillRect(view.x,g.h,view.w,view.y+view.h-g.h);
      c.strokeStyle='#3b2e42';c.lineWidth=14;c.strokeRect(0,0,g.w,g.h);
      c.strokeStyle='#7c5d80';c.lineWidth=1.6;c.strokeRect(6,6,g.w-12,g.h-12);
      c.strokeStyle='#58435e';c.lineWidth=1;c.strokeRect(-6,-6,g.w+12,g.h+12);
      for(let i=Math.max(0,Math.floor(view.x/46));i<=Math.min(Math.ceil(g.w/46),Math.ceil((view.x+view.w)/46));i++){
        if(view.y<12)line(c,[i*46,-5,i*46+2,5],'#201b29',2);
        if(view.y+view.h>g.h-12)line(c,[i*46,g.h-5,i*46+2,g.h+5],'#201b29',2);
      }
      for(let j=Math.max(0,Math.floor(view.y/46));j<=Math.min(Math.ceil(g.h/46),Math.ceil((view.y+view.h)/46));j++){
        if(view.x<12)line(c,[-5,j*46,5,j*46+2],'#201b29',2);
        if(view.x+view.w>g.w-12)line(c,[g.w-5,j*46,g.w+5,j*46+2],'#201b29',2);
      }
    }
    const visible=(o,m=90)=>o.x>l-m&&o.x<l+w+m&&o.y>top-m&&o.y<top+h+m;
    if(g.mapId==='lava')MapThemes.drawLava(c,g,visible);
    const pixelScale=c.canvas.width/w>=1.5?2:1;
    for(const e of g.events||[]){
      if(e.kind==='ritual'&&visible(e,120))objective(c,e,t);
      if((e.kind==='corrupt'||e.kind==='treasure')&&visible(e,85))timedObjective(c,e,t,g.time);
      if(e.kind==='extraction'&&visible(e,e.r+60))extractionPortal(c,e,t,g.team.length);
      if(e.kind==='escort'){
        escortRoute(c,e,t,visible);
        if(visible(e,e.r+60))escortOrb(c,e,t);
      }
    }
    for(const a of g.team)if((a.downed||a.hp<=0)&&visible(a,85))rescueSeal(c,a,t);
    if(typeof Combat!=='undefined'&&Combat.ground)Combat.ground(c,g,t);
    lordHazards(c,g,visible);
    for(const a of g.team)if(a.dropUntil>g.time)arrivalBeam(c,a,g.time,visible);
    for(const d of g.decoys||[])if(d.until>g.time&&visible(d,55))decoy(c,d,g.time,t);
    for(const gemObj of g.gems||[])if(visible(gemObj,12))drawGem(c,gemObj,t);
    drawList.length=0;
    for(const e of g.enemies||[])if(e.hp>0&&visible(e,e.kind==='boss'?150:70))drawList.push(e);
    for(const a of g.team)if(visible(a,70))drawList.push(a);
    for(const s of g.chests||[])if(visible(s))drawList.push(s);
    drawList.sort((a,b)=>a.y-b.y);
    for(const o of drawList){
      if(!g.team.includes(o)&&!g.chests?.includes(o)){
        drawMonster(c,o,t,pixelScale,l-dx,top-dy,g.time);
        if(o.kind!=='boss' && o.hp<o.maxHp && (o.hpBarUntil>g.time||o.hitFlash>0)){
          const topOffset=o.kind==='shadowEgg'?30:o.kind==='obelisk'||o.kind==='corrupt'?66:(spriteBounds[o.kind]||spriteBounds.shade)[1]-6;
          const bx=Math.round(o.x)-12,by=Math.round(o.y-topOffset);
          c.fillStyle='#2b202e';c.fillRect(bx,by,24,2);
          c.fillStyle='#e884a4';c.fillRect(bx,by,Math.ceil(24*o.hp/o.maxHp),2);
        }
      }else if(g.team.includes(o))hero(c,o,t,g.selfId??0,g);else chest(c,o,t);
    }
    if(typeof Combat!=='undefined'&&Combat.air)Combat.air(c,g,t);
    const labels=[];
    for(const a of g.team)if(visible(a,70))nameplate(c,a,labels);
    c.restore();
    if(!mobile)vignette(c,w,h);
    overdriveLight(c,w,h,g.overdrive,g.time);
    battleSignals(c,w,h,g,t,l,top,dx,dy);
  }
  function emblem(c,x,y,type,size,t=0) {
    const k=archetype(type),p=palettes[k];c.save();c.translate(x,y);c.scale(size/40,size/40);
    halo(c,0,0,20,p.glow,.18);sigil(c,0,0,17,17,p.glow+'66',t*.1);
    if(k==='fire'){poly(c,[-7,5,-8,-1,-3,-6,-3,-2,2,-13,4,-5,7,-7,9,0,5,7,0,10],p.mid,p.hi,.8);poly(c,[-3,4,2,-3,2,1,5,0,4,5,1,7],p.lite)}
    else if(k==='storm')poly(c,[3,-13,-7,1,-1,1,-3,12,9,-5,3,-4,6,-12],p.lite,p.hi,.9);
    else if(k==='guard'){poly(c,[-9,-7,0,-12,9,-7,8,2,4,8,0,11,-7,4],p.cloth,p.metal,1.3);line(c,[0,-8,0,6],p.lite,1.5);line(c,[-5,-3,5,-3],p.lite,1.3)}
    else{crystal(c,0,4,.65,p);star(c,7,-7,2,p.lite)}
    c.restore();
  }
  return {render,mage,emblem,updateRadar};
})();

const Palette = (() => {
  const mobile=typeof DeviceProfile!=='undefined' && DeviceProfile.mobile;
  const maxDpr=typeof DeviceProfile!=='undefined'?DeviceProfile.maxDpr:2;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey='arcane-brigade.palette.v1';
  const names=Object.fromEntries(Object.entries(Combat.spells).map(([id,s])=>[id,s.name]));
  const defaults=Object.fromEntries(Object.entries(Combat.spells).map(([id,s])=>[id,s.color]));
  const ids=Object.keys(defaults);
  const values={...defaults};
  const hex=/^#[0-9a-f]{6}$/i;
  const dialog=document.getElementById('paletteDialog');
  const canvas=document.getElementById('palettePreview');
  let selected='missile', animation=0, callbacks={}, available=true, lastPreview=-Infinity;
  function read() {
    let raw;
    try {raw=localStorage.getItem(storageKey);}catch{available=false;return;}
    let record;
    try {record=JSON.parse(raw);}catch{record=null;}
    for(const id of ids) {
      // The old orbiting blades used the ice slot. Retain their tint in both successor slots.
      const value=id==='blade' && record?.blade===undefined ? record?.ice : record?.[id];
      values[id]=typeof value==='string' && hex.test(value)?value.toLowerCase():defaults[id];
    }
  }
  read();
  Combat.setColors(values);
  function get(id){return Object.hasOwn(defaults,id)?values[id]:undefined;}
  function defaultColor(id){return Object.hasOwn(defaults,id)?defaults[id]:undefined;}
  function custom(id){return get(id)!==defaults[id]?get(id):undefined;}
  function updateView(){
    for(const row of dialog.querySelectorAll('.palette-row')){
      const id=row.dataset.spell;
      row.style.setProperty('--tone',values[id]);
      row.classList.toggle('active',id===selected);
      row.querySelector('button').setAttribute('aria-pressed',String(id===selected));
      row.querySelector('input').value=values[id];
      row.querySelector('small').textContent=values[id].toUpperCase();
    }
    document.getElementById('paletteActiveName').textContent=names[selected];
    document.getElementById('paletteSaveState').textContent=available?'配色随调整自动保存至本机':'浏览器未允许存档，配色仅在本次打开期间生效';
    window.paintUiGlyphs?.(dialog);
  }
  function persist(id){
    try {
      // Read the latest map so changing one spell in another tab is preserved.
      const saved=localStorage.getItem(storageKey);
      if(id && saved){
        let map;
        try {map=JSON.parse(saved);}catch{map=null;}
        if(map)for(const other of ids){
          if(other!==id && typeof map[other]==='string' && hex.test(map[other]))values[other]=map[other].toLowerCase();
        }
      }
      localStorage.setItem(storageKey,JSON.stringify(values));
      available=true;
    }catch{available=false;}
    Combat.setColors(values);
    updateView();
    callbacks.onChange?.();
  }
  const tau=Math.PI*2;
  function preview(now) {
    if(!dialog.open)return;
    animation=requestAnimationFrame(preview);
    if(document.hidden||mobile&&now-lastPreview<32)return;
    lastPreview=now;
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if(!width||!height)return;
    const dpr=Math.min(window.devicePixelRatio||1,maxDpr);
    const pixelWidth=Math.max(1,Math.floor(width*dpr)),pixelHeight=Math.max(1,Math.floor(height*dpr));
    if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){
      canvas.width=pixelWidth;canvas.height=pixelHeight;
    }
    const c=canvas.getContext('2d');
    if(!c)return;
    c.setTransform(pixelWidth/width,0,0,pixelHeight/height,0,0);
    c.clearRect(0,0,width,height);
    c.save();c.translate(width/2,height*.47);
    const scale=Math.min(width/240,height/148);
    c.scale(scale,scale);
    const seconds=motion.matches?1.25:now/1000;
    const t=(seconds*.63)%1, col=values[selected];
    function line(points,color,thickness=1){
      c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.strokeStyle=color;c.lineWidth=thickness;c.stroke();
    }
    function arc(x,y,r,color,thickness=1,start=0,end=tau){
      c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=thickness;c.stroke();
    }
    function lozenge(x,y,rx,ry,color){
      c.beginPath();c.moveTo(x-rx,y);c.lineTo(x,y-ry);c.lineTo(x+rx,y);c.lineTo(x,y+ry);c.closePath();c.fillStyle=color;c.fill();
    }
    c.strokeStyle='#ada2cf16';c.lineWidth=.65;
    for(let i=-5;i<=5;i++){line([i*26,-64,i*26,64],'#c3ade116',.65);line([-124,i*26,124,i*26],'#c3ade116',.65);}
    c.lineCap='round';c.lineJoin='round';c.globalCompositeOperation='lighter';
    if(mobile){
      arc(0,0,40,col+'0d',10);arc(0,0,24,col+'16',6);
    }else{
      const halo=c.createRadialGradient(0,0,0,0,0,70);
      halo.addColorStop(0,col+'32');halo.addColorStop(1,col+'00');c.fillStyle=halo;c.fillRect(-70,-70,140,140);
    }
    if(selected==='lightning'){
      const zig=[-81,22,-57,6,-43,13,-31,-7,-16,-4,-2,-17,12,-6,28,-16,44,-11,76,-29];
      line(zig,col+'39',11);line(zig,col,4.1);line(zig,'#fff5ff',1.05);
      line([-31,-7,-23,-22,-26,-30,-13,-42],col,1.4);
      for(const i of [0,8,18])arc(zig[i],zig[i+1],5+4*t,col+'88',1);
    }else if(selected==='blade'){
      arc(0,0,39,col+'6a');arc(0,0,33,col+'2b');
      for(let j=0;j<3;j++){
        const a=t*tau+j*tau/3;c.save();c.translate(39*Math.cos(a),39*Math.sin(a));c.rotate(a+Math.PI/2);
        lozenge(0,0,15,4.4,col);line([-9,0,13,0],'#f0fdff',.95);c.restore();
      }
      lozenge(0,0,3,5,'#fff1e2');
    }else if(selected==='ice'){
      for(let j=-2;j<=2;j++){
        c.save();c.translate(-54,12);c.rotate(j*.24-.13);
        const reach=20+86*t;
        line([reach-25,0,reach+7,0],col+'48',5);
        lozenge(reach,0,13,3.4,col);line([reach-8,0,reach+8,0],'#f0fbff',1);c.restore();
      }
    }else if(selected==='nova'){
      for(let j=0;j<3;j++){
        const q=(t+j/3)%1;c.globalAlpha=1-q;arc(0,0,9+q*45,col,1.2+2*(1-q));
      }
      c.globalAlpha=1;for(let i=0;i<8;i++){const a=i*tau/8+t*.18;line([Math.cos(a)*31,Math.sin(a)*31,Math.cos(a)*36,Math.sin(a)*36],col,1.5)}
      lozenge(0,0,5,7,'#fff1f8');
    }else if(selected==='laser'){
      const ray=[-82,26,76,-27];line(ray,col+'34',15);line(ray,col,6);line(ray,'#fff6f0',1.6);
      for(let i=0;i<8;i++){const a=i*tau/8+t*.22;line([76+Math.cos(a)*5,-27+Math.sin(a)*5,76+Math.cos(a)*14,-27+Math.sin(a)*14],col,1);}
    }else if(selected==='meteor'){
      c.save();c.translate(5,0);c.rotate(-.88);
      const plume=c.createLinearGradient(-9,0,63,0);plume.addColorStop(0,col);plume.addColorStop(1,col+'00');
      c.fillStyle=plume;c.beginPath();c.moveTo(-9,-6);c.lineTo(74,-5);c.lineTo(52,1);c.lineTo(78,6);c.lineTo(0,8);c.closePath();c.fill();
      for(let i=0;i<8;i++){const u=(t+i*.132)%1;line([u*69,(i%3-1)*7,u*69+8,(i%3-1)*7-1],col+'b0',1.4);}
      lozenge(-3,0,9,7,col);lozenge(-4,0,5,3.3,'#fff3d7');c.restore();
      c.beginPath();c.ellipse(-17,23,26,10,0,0,tau);c.strokeStyle=col+'88';c.lineWidth=1.2;c.stroke();
    }else if(selected==='poison'){
      for(let j=0;j<3;j++){
        const x=j*30-30,y=j===1?15:7,rx=j===1?38:28;
        c.fillStyle=col+'22';c.strokeStyle=col+'98';c.lineWidth=1.4;
        c.beginPath();c.ellipse(x,y,rx,rx*.33,0,0,tau);c.fill();c.stroke();
      }
      for(let i=0;i<11;i++){
        const q=(t+i*.19)%1,x=-48+i*9+Math.sin(q*5+i)*3;
        c.globalAlpha=1-q;arc(x,7-q*(18+(i%4)*5),1.7+(1-q)*2,col,1.1);
      }
      c.globalAlpha=1;
    }else if(selected==='radiant'){
      c.save();c.scale(1,.34);arc(0,61,24+6*t,col,1.5);arc(0,61,36,col+'80',1);c.restore();
      const ray=c.createLinearGradient(0,-49,0,24);
      ray.addColorStop(0,col+'05');ray.addColorStop(.6,col+'8a');ray.addColorStop(1,col+'dd');
      c.fillStyle=ray;c.fillRect(-5,-49,10,72);line([0,-40,0,21],'#fff9e8',1.5);
      for(let i=0;i<7;i++){
        const q=(t+i/7)%1;lozenge((i%2?1:-1)*(9+i*3),22-48*q,1.5,4*(1-q)+1,col);
      }
      lozenge(0,21,8,3,'#fff8de');
    }else if(selected==='totem'){
      c.save();c.scale(1,.36);arc(-20,58,20,col+'90',2);c.restore();
      lozenge(-20,-7,11,22,col+'68');lozenge(-20,-8,4,12,col);
      line([-33,16,-26,12,-20,14,-13,11,-7,16],col,1.5);
      for(let j=0;j<2;j++){
        const q=(t+j/2)%1,x=-10+q*82,y=-8-q*(j?21:-10);
        line([x-10,y+1,x-5,y-1,x,y],col+'a0',1.8);
        arc(x,y,4.5,col+'b8',2.1);lozenge(x,y,2.4,2.6,'#f3fdff');
      }
    }else{
      for(let i=0;i<3;i++){
        const u=(t+i/3)%1,x=-69+u*140,y=15-Math.sin(u*Math.PI)*10-i*10;
        line([x-26,y+3,x,y],col+'34',9);line([x-20,y+2,x,y],col,2.8);
        lozenge(x,y,5.6,3.9,col);lozenge(x+.4,y,2.7,1.5,'#f5fdff');
      }
    }
    c.restore();
  }
  function open(){
    if(dialog.open||callbacks.beforeOpen?.()===false)return;
    updateView();dialog.showModal();lastPreview=-Infinity;
    animation=requestAnimationFrame(preview);
  }
  function close(){if(dialog.open)dialog.close();}
  function bind(options){
    callbacks=options;
    const pauseTitle=document.querySelector('#pauseScreen h2');
    const heading=document.createElement('div');heading.className='pause-title-row';
    const pauseButton=document.createElement('button');
    pauseButton.type='button';pauseButton.id='pausePaletteBtn';pauseButton.className='tool-btn';
    pauseButton.setAttribute('aria-controls',dialog.id);pauseButton.setAttribute('aria-haspopup','dialog');
    pauseButton.textContent='法术配色';
    pauseTitle.before(heading);heading.append(pauseTitle,pauseButton);
    pauseButton.addEventListener('click',open);
    document.getElementById('paletteBtn').addEventListener('click',open);
    document.getElementById('paletteClose').addEventListener('click',close);
    const list=document.getElementById('paletteSwatches');
    list.innerHTML=ids.map(id=>'<div class="palette-row" data-spell="'+id+'"><button type="button" class="palette-preview-btn" data-preview="'+id+'" aria-label="预览'+names[id]+'"><canvas data-glyph="'+id+'" width="44" height="44" aria-hidden="true"></canvas><span><strong>'+names[id]+'</strong><small></small></span></button><label class="palette-swatch" title="调整'+names[id]+'颜色"><input type="color" data-palette-id="'+id+'" aria-label="'+names[id]+'配色"></label></div>').join('');
    list.addEventListener('click',e=>{
      const target=e.target.closest('[data-preview],[data-palette-id]');
      if(!target)return;
      selected=target.dataset.preview||target.dataset.paletteId;updateView();
    });
    const change=e=>{
      const id=e.target.dataset.paletteId, value=e.target.value.toLowerCase();
      if(!Object.hasOwn(defaults,id)||!hex.test(value))return;
      selected=id;
      if(values[id]!==value){values[id]=value;persist(id);}else updateView();
    };
    list.addEventListener('input',change);list.addEventListener('change',change);
    document.getElementById('paletteReset').addEventListener('click',()=>{
      Object.assign(values,defaults);persist();
    });
    dialog.addEventListener('close',()=>{cancelAnimationFrame(animation);callbacks.afterClose?.();});
    window.addEventListener('storage',e=>{
      if(e.key!==storageKey && e.key!==null)return;
      read();Combat.setColors(values);updateView();callbacks.onChange?.();
    });
    updateView();
  }
  return {storageKey,bind,open,close,get,defaultColor,custom,isOpen:()=>dialog.open};
})();

const CodexBook = (() => {
  const dialog = document.getElementById('reactionGuide');
  const tabs = Array.from(dialog.querySelectorAll('[role="tab"]'));
  const listFor = {spells:'codexSpellRows', enchants:'codexEnchantRows', elements:'codexElementRows', reactions:'guideRows'};
  const exampleFor = {
    melt:'用寒冰碎片穿过队友的烈焰新星。',
    superconduct:'先用寒冰碎片减速，再让连锁闪电命中同一群怪物。',
    overload:'让队友的陨石落在雷霆图腾正在攻击的位置。',
    detonate:'先用剧毒沼泽叠加中毒层数，再用天降陨石点燃。',
    singularity:'用虚空激光扫过队友圣光惩戒的落点。',
    plagueArc:'将雷霆图腾放在剧毒沼泽旁，让电球穿过沼泽。'
  };
  let selected = 'spells';
  let callbacks;

  function textElement(tag, value, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = value;
    return el;
  }

  function appendEntry(parent, id, name, color, glyphs, kind, stats, description, example) {
    const row = document.createElement('article');
    row.className = 'codex-entry';
    row.dataset.entry = id;
    row.style.setProperty('--tone', color);
    const art = document.createElement('div');
    art.className = glyphs.length === 2 ? 'codex-sigil pair' : 'codex-sigil';
    for (const key of glyphs) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 80;
      canvas.dataset.glyph = key;
      canvas.setAttribute('aria-hidden', 'true');
      art.append(canvas);
    }
    const body = document.createElement('div');
    body.className = 'codex-description';
    const head = document.createElement('div');
    head.className = 'codex-entry-head';
    head.append(textElement('h3', name));
    if(kind)head.append(textElement('span', kind, 'codex-kind'));
    if(stats)head.append(textElement('small', stats, 'codex-stat'));
    body.append(head, textElement('p', description));
    if (example) body.append(textElement('p', example, 'codex-example'));
    row.append(art, body);
    parent.append(row);
    return body;
  }

  function expeditionNotes() {
    const spellsPanel = document.getElementById('codexPanel-spells');
    let details = spellsPanel.querySelector('#codexExpedition');
    if (details) return;
    details = document.createElement('details');
    details.id = 'codexExpedition';
    details.className = 'codex-note';
    details.append(textElement('summary', '职业被动、选卡、领主与远征遗物'));
    const notes = document.createElement('div');
    notes.id = 'codexExpeditionRows';
    const add = (heading, value) => {
      const item = document.createElement('p');
      item.append(textElement('strong', heading + '　'), document.createTextNode(value));
      notes.append(item);
    };
    for (const data of Object.values(Expedition.classes)) add(data.name, data.passive);
    add('旅团狂热', '靠近存活队友或与队友触发元素反应可积攒全队共鸣。只有一名真人时，维持 10 连击每秒获得 2 点共鸣，独立触发元素反应每次获得 4 点。共鸣满时，全队法术冷却缩短 65%，移动速度提高 30%，持续 10 秒。');
    add('限时远征', '每 90 秒出现一场远征。跟随带名称的方向指引，在倒计时内击碎腐化方尖碑或追上并击败黄金宝藏怪，全队获得稀有遗物。');
    add('刷新与禁用', '每人每局有 2 次刷新和 1 次禁用。禁用法术会连同它的进化及专属强化移出牌池；禁用附魔会将该类附魔从所有法术的牌池移除。两人以上共同选卡限时 15 秒，未选择的队员获得手中第一张卡。');
    add('铁甲冲锋王 · 2:00', '红色长方形标出冲锋路径。蓄力 0.9 秒后冲锋，终点会扩散震荡波。');
    add('裂变母体 · 4:00', '摧毁抛出的暗影卵。每枚卵在 3 秒后孵化为猎犬，母体半血时会分裂出两个镜像。');
    add('虚空裁决者 · 6:00 起', '四道细线预告 1 秒后转为旋转激光。跟随射线间的空隙移动，并留意点名陨石的落点。');
    for (const relic of ['玻璃大炮', '静电跑鞋']) add(relic, World.relicInfo(relic));
    details.append(notes);
    spellsPanel.insertBefore(details, document.getElementById('codexSpellRows'));
  }

  function populate(g) {
    const lists = {};
    for (const [key, id] of Object.entries(listFor)) {
      lists[key] = document.getElementById(id);
      lists[key].replaceChildren();
    }
    const byElement = {};
    for (const [id, spell] of Object.entries(Combat.spells)) {
      const element = Reactions.spellElements({id})[0];
      (byElement[element] ||= []).push(spell.name);
      const cadence = id === 'blade' ? '持续环绕' : '施法间隔 ' + spell.cd + ' 秒';
      const body = appendEntry(lists.spells, id, spell.name, spell.color, [id], Reactions.elements[element],
        '基础伤害 ' + spell.damage + ' · ' + cadence, spell.codexDesc || spell.desc);
      const evolution = Combat.evolutions[id];
      const detail = textElement('p', '', 'codex-evolution');
      const name = textElement('strong', 'Lv.5 质变 · ' + evolution.name + '　');
      detail.append(name, document.createTextNode(evolution.desc));
      body.append(detail);
    }
    expeditionNotes();
    for (const [id, enchant] of Object.entries(Combat.enchants)) {
      appendEntry(lists.enchants, id, enchant.name, enchant.color, [id], enchant.type,
        '上限 ' + enchant.cap + ' 级', enchant.desc);
    }
    for (const [id, element] of Object.entries(Reactions.elementInfo)) {
      appendEntry(lists.elements, id, element.name, element.color, ['element-'+id],
        '', '', element.desc, '来源法术 · ' + byElement[id].join('、'));
    }
    document.getElementById('codexMarks').textContent = '在 ' + Reactions.markWindow +
      ' 秒内用两种对应元素命中同一只怪物，或让两位队员的异属性法术交汇，即可触发反应。每种反应有独立的全队冷却。关闭友伤时，反应仅影响怪物。';
    const inBattle = Boolean(g?.team?.length);
    for (const recipe of Reactions.recipes) {
      const pair = recipe.pair.map(el => Reactions.elements[el]).join(' ＋ ');
      const count = g?.stats?.reactionCounts?.[recipe.id] || 0;
      const stats = '冷却 ' + recipe.cooldown + ' 秒' + (inBattle ? ' · 本局 ' + count + ' 次' : '');
      appendEntry(lists.reactions, recipe.id, recipe.name, recipe.color,
        recipe.pair.map(el => 'element-'+el), pair, stats, recipe.desc, exampleFor[recipe.id]);
    }
    window.paintUiGlyphs(dialog);
  }

  function select(key, focusTab) {
    selected = key;
    for (const tab of tabs) {
      const active = tab.dataset.section === key;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      if (active && focusTab) tab.focus({preventScroll:true});
    }
    dialog.querySelector('.codex-pages').scrollTop = 0;
  }

  function open() {
    if (dialog.open || !callbacks || callbacks.beforeOpen?.() === false) return;
    populate(callbacks.getGame?.());
    dialog.showModal();
    select(selected, true);
  }

  function bind(handlers) {
    callbacks = handlers;
    for (const id of ['lobbyGuideBtn','pauseGuideBtn']) {
      document.getElementById(id).addEventListener('click', open);
    }
    document.getElementById('closeGuide').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => callbacks.afterClose?.());
    const tablist = document.getElementById('codexTabs');
    tablist.addEventListener('click', event => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) select(tab.dataset.section, true);
    });
    tablist.addEventListener('keydown', event => {
      const i = tabs.indexOf(event.target);
      if (i < 0) return;
      let next;
      switch (event.key) {
        case 'ArrowLeft': next = (i + tabs.length - 1) % tabs.length; break;
        case 'ArrowRight': next = (i + 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      select(tabs[next].dataset.section, true);
    });
  }
  return {bind, open, isOpen:() => dialog.open};
})();
