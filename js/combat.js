const ReactionArt = (() => {
  const turn = Math.PI * 2;
  const white = '#f8f5ff';
  const mobile=typeof DeviceProfile!=='undefined' && DeviceProfile.mobile;
  function motes(g,count){
    return typeof Combat==='undefined'?count:Combat.takeParticleBudget(g,count);
  }
  const toneCache = new Map();
  function tones(hex) {
    if(toneCache.has(hex)) return toneCache.get(hex);
    const rgb = parseInt(hex.slice(1),16);
    const channels = [rgb>>16,(rgb>>8)&255,rgb&255];
    const lighten = n => 'rgb('+channels.map(k=>Math.round(k+(255-k)*n)).join(',')+')';
    const result = {base:hex, mid:lighten(.31), light:lighten(.64)};
    if(toneCache.size>64) toneCache.clear();
    toneCache.set(hex,result);
    return result;
  }
  function ring(c,x,y,r,color,width,alpha) {
    c.globalAlpha=alpha; c.strokeStyle=color; c.lineWidth=width;
    c.beginPath(); c.arc(x,y,r,0,turn); c.stroke();
  }
  function ellipse(c,rx,ry,rot,from,to,color,width,alpha) {
    c.globalAlpha=alpha; c.strokeStyle=color; c.lineWidth=width;
    c.beginPath(); c.ellipse(0,0,rx,ry,rot,from,to); c.stroke();
  }
  function glow(c,x,y,r,tone,alpha) {
    if(mobile){
      c.fillStyle=tone;c.globalAlpha=alpha*.26;
      c.beginPath();c.arc(x,y,r*.78,0,turn);c.fill();
      ring(c,x,y,r*.88,tone,1.5,alpha*.52);
      return;
    }
    c.globalAlpha=alpha;
    const fill=c.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,tone); fill.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=fill; c.fillRect(x-r,y-r,r*2,r*2);
  }
  function shard(c,x,y,r,angle,col,alpha) {
    const dx=Math.cos(angle),dy=Math.sin(angle),n=r*.24;
    c.globalAlpha=alpha;c.fillStyle=col;c.beginPath();
    c.moveTo(x+dx*r,y+dy*r); c.lineTo(x-dy*n,y+dx*n);
    c.lineTo(x-dx*r*.70,y-dy*r*.70);c.lineTo(x+dy*n,y-dx*n);
    c.closePath();c.fill();
  }
  function viewport(g) {
    const w=g.vw,h=g.vh;
    return {x:g.cam.x-w/2,y:g.cam.y-h/2,w,h};
  }
  function field(c,g,e,p,a,b,fore) {
    const v=viewport(g), elapsed=g.time-e.start,travel=Math.min(1,elapsed/.74);
    if(fore){
      const envelope=Math.min(1,Math.max(0,(1-p)*6));
      c.beginPath();
      for(const entity of g.enemies){
        if(entity.hp<=0||!(entity.stunUntil>g.time)||entity.x<v.x-26||entity.x>v.x+v.w+26||
          entity.y<v.y-26||entity.y>v.y+v.h+50) continue;
        const k=(entity.seed||entity.x)*.7, y=entity.y-12+Math.sin(k+elapsed*12);
        const size=Math.min(21,Math.max(8,(entity.r||10)*.88));
        const dx=Math.sin(k+Math.floor(elapsed*12))*.12;
        c.moveTo(entity.x-size*.98,y+size*.42);
        c.lineTo(entity.x-size*.6,y-size*.15);c.lineTo(entity.x-size*.78,y-size*.33);
        c.lineTo(entity.x+size*dx,y-size*1.16);c.lineTo(entity.x-size*.18,y-size*.55);
        c.lineTo(entity.x+size*.22,y-size*.70);c.lineTo(entity.x+size*.64,y-size*.16);
        c.lineTo(entity.x+size*.52,y+size*.04);c.lineTo(entity.x+size*.93,y+size*.31);
      }
      if(!mobile){c.globalAlpha=.56*envelope;c.strokeStyle=b.mid;c.lineWidth=3;c.stroke();}
      c.globalAlpha=.94*envelope;c.strokeStyle=a.light;c.lineWidth=mobile?1.5:.92;c.stroke();
      return;
    }
    if(travel>=1) return;
    const r=12+(e.r-12)*(1-Math.pow(1-travel,1.35));
    const fade=Math.min(1,(1-travel)*6);
    if(mobile)ring(c,e.x,e.y,r,b.mid,5,.16*fade);
    else{
      const fill=c.createRadialGradient(e.x,e.y,0,e.x,e.y,r+5);
      fill.addColorStop(0,'rgba(0,0,0,0)');fill.addColorStop(.70,'rgba(0,0,0,0)');
      fill.addColorStop(.93,b.mid);fill.addColorStop(.99,a.light);fill.addColorStop(1,'rgba(0,0,0,0)');
      c.globalAlpha=.20*fade;c.fillStyle=fill;c.fillRect(e.x-r-5,e.y-r-5,2*r+10,2*r+10);
    }
    ring(c,e.x,e.y,r,a.light,1.8,.82*fade);
    ring(c,e.x,e.y,Math.max(2,r-6),b.mid,1,.62*fade);
    if(travel<.29){glow(c,e.x,e.y,r*.8,a.light,.38*(1-travel/.29))}
    const edgeCount=mobile?10:22;
    c.beginPath();
    for(let i=0;i<edgeCount;i++){
      let ang=i*turn/edgeCount+.13;
      const width=.019+(.5+.5*Math.sin(i*32))*.03,delta=5+Math.sin(i*2.47+travel*11)*4;
      c.moveTo(e.x+Math.cos(ang)*r,e.y+Math.sin(ang)*r);
      c.lineTo(e.x+Math.cos(ang+width*.46)*(r-delta),e.y+Math.sin(ang+width*.46)*(r-delta));
      c.lineTo(e.x+Math.cos(ang+width)*r,e.y+Math.sin(ang+width)*r);
    }
    c.strokeStyle=white;c.lineWidth=1.1;c.globalAlpha=.79*fade;c.stroke();
  }
  function singularity(c,g,e,p,a,b,fore,elapsed) {
    const r=e.r||142, power=Math.min(1,.16+elapsed*6,(1-p)*12);
    c.translate(e.x,e.y);c.rotate(-.22);
    if(!fore){
      glow(c,0,0,r*.91,a.mid,.25*power);
      ring(c,0,0,r*(.96+.015*Math.sin(elapsed*3)),b.mid,.8,.48*power);
      // Tangent marks and converging streams outline the pull radius.
      const offset=elapsed*.44,arms=mobile?5:9,steps=mobile?10:19;
      const flecks=motes(g,arms);
      for(let j=0;j<arms;j++){
        const phi=j*turn/arms+offset;
        c.beginPath();
        for(let k=0;k<=steps;k++){
          const q=k/steps, dist=r*(.15+.80*q), ang=phi+q*q*1.96;
          const x=Math.cos(ang)*dist,y=Math.sin(ang)*dist;
          if(k===0)c.moveTo(x,y);else c.lineTo(x,y);
        }
        c.strokeStyle=j%2?b.mid:a.mid;c.lineWidth=j%3?1:1.65;c.globalAlpha=(j%3?.35:.58)*power;c.stroke();
        const q=1-(elapsed*(.64+j%3*.07)+j*.27)%1, dist=r*(.15+.8*q),ang=phi+q*q*1.96;
        if(j<flecks)shard(c,Math.cos(ang)*dist,Math.sin(ang)*dist,1.8+q*2.5,ang+.7,j%2?a.light:b.light,.95*power);
      }
      return;
    }
    const radius=r*(.143+.008*Math.sin(elapsed*9))*(.6+.4*power);
    c.globalCompositeOperation='source-over'; c.globalAlpha=power;
    c.fillStyle='#0c0814';c.beginPath();c.arc(0,0,radius,0,turn);c.fill();
    c.globalCompositeOperation='lighter';ring(c,0,0,radius+1,b.mid,3,power*.93);
    ring(c,0,0,radius+2.8,a.light,.9,power);
    for(let j=0;j<4;j++){
      const phase=elapsed*(1.55+j*.16)+j*1.3,rx=r*(.23+j*.035),ry=rx*(.28+j*.014);
      ellipse(c,rx,ry,0,phase,phase+4.7,j%2?a.mid:b.mid,j===0?3.1:1.4,power*(.87-j*.09));
      ellipse(c,rx,ry,0,phase+1,phase+1.83,j%2?b.light:a.light,1.1,power);
    }
    ellipse(c,r*.29,r*.087,0,.12,2.9,white,.78,power*.92);
  }
  function overload(c,g,e,p,a,b,fore) {
    const r=e.r||103,fade=Math.pow(1-p,.77);
    c.translate(e.x,e.y);
    if(!fore){
      const radius=r*(.18+.82*(1-Math.pow(1-p,3)));
      glow(c,0,0,radius,b.mid,.49*fade);
      ring(c,0,0,radius,a.mid,6*(1-p)+1,.81*fade);
      ring(c,0,0,radius+3.3,white,.9,.73*fade);
      return;
    }
    const wave=1-Math.pow(1-p,2.8),rays=mobile?6:12,flecks=motes(g,rays);
    for(let j=0;j<rays;j++){
      const theta=j*turn/rays+.094*Math.sin(j*16.2),dx=Math.cos(theta),dy=Math.sin(theta);
      const end=r*(.26+.29*Math.sin(j*.95)*.5+.57*wave);
      if(j%2===0){
        const base=r*(.08+.31*p),thick=(1-p)*5+1.8;
        c.beginPath();c.moveTo(dx*base-dy*thick,dy*base+dx*thick);
        c.quadraticCurveTo(dx*end*.62-dy*thick*2.1,dy*end*.62+dx*thick*2.1,dx*end,dy*end);
        c.quadraticCurveTo(dx*end*.55+dy*thick,dy*end*.55-dx*thick,dx*base+dy*thick,dy*base-dx*thick);
        c.closePath();c.fillStyle=a.mid;c.globalAlpha=.88*fade;c.fill();
        shard(c,dx*end*.59,dy*end*.59,end*.22,theta,a.light,.92*fade);
      }else{
        const start=r*(.08+.23*p),n=(j%3-1.14)*4.7;
        c.beginPath();c.moveTo(dx*start,dy*start);
        c.lineTo(dx*end*.41-dy*n,dy*end*.41+dx*n);
        c.lineTo(dx*end*.55+dy*n*.63,dy*end*.55-dx*n*.63);
        c.lineTo(dx*end*.62-dy*n,dy*end*.62+dx*n);c.lineTo(dx*end,dy*end);
        c.globalAlpha=.87*fade;c.strokeStyle=b.mid;c.lineWidth=3.4;c.stroke();
        c.globalAlpha=fade;c.strokeStyle=white;c.lineWidth=.95;c.stroke();
      }
      if(j<flecks){const q=r*(.19+.72*wave);shard(c,dx*q,dy*q,1.7+3.8*fade,theta,j%2?b.light:a.mid,.98*fade);}
    }
    glow(c,0,0,33*(1-.58*p),a.light,.88*fade);
    shard(c,0,0,21*(1-p)+1,Math.PI*.50,white,fade);
    shard(c,0,0,13*(1-p)+1,0,white,fade);
  }
  function steam(c,g,e,p,a,b,fore,elapsed){
    c.translate(e.x,e.y);
    const fade=Math.min(1,p*12+.15,(1-p)*6);
    if(!fore){
      glow(c,0,0,e.r,a.mid,.20*fade);
      ring(c,0,0,e.r*(.96+.024*Math.sin(elapsed*5)),b.light,1.1,.35*fade);
      return;
    }
    c.lineWidth=2.1;
    const wisps=motes(g,mobile?4:8);
    for(let i=0;i<wisps;i++){
      const q=(elapsed*.64+i*.173)%1,angle=i*2.400;
      const reach=e.r*(.12+(i%4)*.18),x=Math.cos(angle)*reach,y=Math.sin(angle)*reach-q*21;
      c.globalAlpha=.50*fade*Math.sin(q*Math.PI);c.strokeStyle=i%2?b.light:a.light;
      c.beginPath();c.moveTo(x-4,y+5);c.bezierCurveTo(x+6,y,x-8,y-4-q*7,x+2,y-12-q*8);c.stroke();
    }
  }
  function spores(c,g,e,p,a,b,fore){
    const fade=1-p;
    c.translate(e.x,e.y);
    if(!fore){ring(c,0,0,e.r*(.25+.75*p),b.mid,1.1,.38*fade);return;}
    const count=motes(g,e.r>90?(mobile?5:9):(mobile?3:5));
    for(let i=0;i<count;i++){
      const angle=i*2.4+e.x*.014,reach=e.r*(.18+.76*p);
      const x=Math.cos(angle)*reach,y=Math.sin(angle)*reach-3*Math.sin(p*Math.PI);
      c.beginPath();c.arc(x,y,1.2+2.2*fade,0,turn);
      c.fillStyle=i%3?b.light:a.light;c.globalAlpha=.85*fade;c.fill();
      c.beginPath();c.moveTo(x,y);c.lineTo(x-Math.cos(angle)*6,y-Math.sin(angle)*6);
      c.lineWidth=.8;c.strokeStyle=b.mid;c.stroke();
    }
  }
  function collapse(c,e,p,a,b,fore){
    const flash=Math.max(0,1-Math.abs(p-.33)*3),fade=1-p;
    c.translate(e.x,e.y);
    if(!fore){
      const inward=e.r*(.05+.90*(1-Math.min(1,p/.36)));
      ring(c,0,0,inward,b.mid,1.4+3*fade,.8*fade);
      if(p>.33)ring(c,0,0,e.r*(p-.33)*1.48,a.light,2,fade*.85);
      glow(c,0,0,13+27*flash,b.light,.65*fade);
      return;
    }
    c.rotate(-.25);const size=(6+e.r*.66*flash)*fade;
    shard(c,0,0,size,0,b.light,.95*fade);shard(c,0,0,.36*size,Math.PI/2,a.light,.84*fade);
  }
  const inks=['#ff9b64','#a9edff','#d6b3ff','#c19aff','#a1e979','#ffecac'];
  function statuses(c,g){
    const v=viewport(g),left=v.x-30,top=v.y-30,right=left+v.w+60,bottom=top+v.h+60;
    // Batch all visible marks of one element in one path even in a crowded wave.
    c.globalAlpha=.90;c.lineWidth=1.25;
    for(let k=0;k<6;k++){
      const bit=1<<k;
      c.beginPath();
      for(const e of g.enemies){
        if(!(e.elementMask&bit)||e.hp<=0||e.x<left||e.x>right||e.y<top||e.y>bottom)continue;
        const phase=(g.time*1.7+(e.seed||0)*.16)%1,angle=k*turn/6+(e.seed||0)*.22;
        const radius=Math.min(28,(e.r||10)+2),x=e.x+Math.cos(angle)*radius,y=e.y+Math.sin(angle)*radius-4;
        if(k===0){c.moveTo(x-2,y+2);c.quadraticCurveTo(x-3,y-1,x+phase*3,y-5);c.lineTo(x+2,y+1);}
        else if(k===1){c.moveTo(x,y-4);c.lineTo(x+2,y);c.lineTo(x,y+3);c.lineTo(x-2,y);c.lineTo(x,y-4);}
        else if(k===2){c.moveTo(x+2,y-4);c.lineTo(x-2,y);c.lineTo(x+1,y);c.lineTo(x-2,y+4);}
        else if(k===3){c.moveTo(x+2.6,y);c.arc(x,y,2.6,0,turn*.8);}
        else if(k===4){c.moveTo(x+1.6,y);c.arc(x,y,1.6,0,turn);c.moveTo(x+3,y-3);c.lineTo(x+4,y-4);}
        else {c.moveTo(x-3,y);c.lineTo(x+3,y);c.moveTo(x,y-4);c.lineTo(x,y+4);}
      }
      c.strokeStyle=inks[k];c.stroke();
    }
  }
  function draw(c,g,fore) {
    const effects=g.reactionState?.effects || [];
    if(!fore&&!effects.length) return;
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
    if(fore)statuses(c,g);
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i],elapsed=g.time-e.start;
      if(elapsed<0||elapsed>=e.duration) continue;
      const p=elapsed/e.duration,[colorA,colorB]=e.colors,a=tones(colorA),b=tones(colorB);
      if(Math.abs(e.x-g.cam.x)>g.vw/2+e.r+30||Math.abs(e.y-g.cam.y)>g.vh/2+e.r+30)continue;
      c.save();
      if(e.kind==='singularity')singularity(c,g,e,p,a,b,fore,elapsed);
      else if(e.kind==='superconduct')field(c,g,e,p,a,b,fore);
      else if(e.kind==='melt')steam(c,g,e,p,a,b,fore,elapsed);
      else if(e.kind==='plagueArc')spores(c,g,e,p,a,b,fore);
      else if(e.kind==='detonate'){
        if(!fore)overload(c,g,e,p,a,b,false);else spores(c,g,e,p,a,b,true);
      }else if(e.kind==='collapse')collapse(c,e,p,a,b,fore);
      else if(e.kind==='overload')overload(c,g,e,p,a,b,fore);
      c.restore();
    }
    c.restore();
  }
  return {ground(c,g){draw(c,g,false)},air(c,g){draw(c,g,true)}};
})();

const Reactions = (() => {
  const elementInfo = {
    fire:{name:'烈焰',color:'#ff955b',glyph:'meteor',desc:'点燃目标 2.4 秒，每半秒造成灼烧伤害。'},
    ice:{name:'寒冰',color:'#91e9ff',glyph:'ice',desc:'使怪物移速降至 48%，持续 1.6 秒；领主更快摆脱寒冷。'},
    lightning:{name:'雷电',color:'#d7acff',glyph:'lightning',desc:'短暂麻痹怪物，打断移动与攻击；每个目标有独立的放电间隔。'},
    void:{name:'暗影',color:'#bf95ff',glyph:'laser',desc:'向施法者轻拉目标并留下 2 秒引力印记。被标记者受到更强的奇点吸引。'},
    poison:{name:'剧毒',color:'#a0e56e',glyph:'poison',desc:'施加持续 4 秒的中毒，每半秒按层数造成伤害，最多 8 层。'},
    radiant:{name:'圣光',color:'#ffe8a0',glyph:'radiant',desc:'为怪物施加圣光印记，使其在接下来 2.5 秒受到的攻击伤害增加 10%。'}
  };
  const elements=Object.fromEntries(Object.entries(elementInfo).map(([id,info])=>[id,info.name]));
  const recipes = [
    {id:'melt',name:'融化',pair:['fire','ice'],cooldown:2.8,color:'#ffca9a',desc:'引发高额爆发，留下持续 2.4 秒的高温蒸汽圈，持续灼伤圈内怪物。'},
    {id:'superconduct',name:'超导',pair:['ice','lightning'],cooldown:3.6,color:'#a4e9ff',desc:'冰雷脉冲造成大范围溅射并连锁放电。受击怪物破甲 4 秒，受到的伤害增加 32%，盾卫正面防御失效。'},
    {id:'overload',name:'过载爆炸',pair:['fire','lightning'],cooldown:3,color:'#ffae69',desc:'短暂蓄力后引爆环形冲击波，重创并击退周围怪物。领主承受较小位移。'},
    {id:'detonate',name:'爆燃',pair:['fire','poison'],cooldown:2.5,color:'#ffc566',desc:'引爆目标的全部中毒层数。每层额外增加轰炸伤害与半径；法术交汇会选取附近的中毒怪物。'},
    {id:'singularity',name:'湮灭奇点',pair:['void','radiant'],cooldown:4.8,color:'#e0b4ff',desc:'黑洞持续 2.5 秒，向中心牵引怪物并造成脉冲伤害，随后坍缩爆发。'},
    {id:'plagueArc',name:'瘟疫链',pair:['lightning','poison'],cooldown:3.2,color:'#c3f78e',desc:'电弧最多跳跃 7 次，每次命中向周围散播剧毒孢子，为附近怪物叠加中毒。'}
  ];
  const byId=Object.fromEntries(recipes.map(r=>[r.id,r]));
  const affinities={missile:'void',laser:'void',meteor:'fire',nova:'fire',ice:'ice',blade:'ice',
    lightning:'lightning',totem:'lightning',poison:'poison',radiant:'radiant'};
  const markWindow=3, cellSize=112;
  const reactionAudio={melt:'nova',superconduct:'superconduct',overload:'overload',detonate:'meteor',singularity:'blackhole',plagueArc:'lightning'};
  const byPair={};
  for(const r of recipes){
    const [a,b]=r.pair;
    (byPair[a] ||= {})[b]=r;
    (byPair[b] ||= {})[a]=r;
  }
  const elementSets=new Map();
  function spellElements(spec){
    const main=elementInfo[spec.element]?spec.element:affinities[spec.id];
    if(!main)return [];
    const key=main+(spec.burn?'f':'')+(spec.cold?'i':'');
    if(!elementSets.has(key)){
      const list=[main];
      if(spec.burn&&main!=='fire')list.push('fire');
      if(spec.cold&&main!=='ice')list.push('ice');
      elementSets.set(key,list);
    }
    return elementSets.get(key);
  }
  function init(g){
    g.reactionState={last:{},effects:[],latest:null};
    g.stats.reactions=0;
    g.stats.reactionCounts=Object.fromEntries(recipes.map(r=>[r.id,0]));
  }
  function resetEnemy(e){
    e.elementMarks=null;e.markColors=null;e.markOwners=null;e.elementMask=0;
    e.burnOwner=null;e.burnSource=null;e.poisonCredits=null;
    e.voidTugAt=e.voidTugLeft=0;
    e.burnUntil=e.iceUntil=e.chargeUntil=e.voidUntil=e.poisonUntil=e.radiantUntil=e.armorBreakUntil=0;
    e.stunUntil=e.slow=e.poisonStacks=e.nextBurn=e.nextPoison=0;
  }
  function colorFor(el,spec){
    if((spec?.element||affinities[spec?.id])===el && spec?.color)return spec.color;
    return spec?.owner?.palette?.[elementInfo[el].glyph] || elementInfo[el].color;
  }
  function shift(g,e,x,y,amount){
    if(e.kind==='obelisk'||e.kind==='corrupt')return;
    let dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy);
    if(d<.001){dx=Math.cos(e.seed||0);dy=Math.sin(e.seed||0);d=1;}
    const move=amount*(e.kind==='boss'?.24:1);
    const scale=(move<0?Math.max(-d,move):move)/d;
    const r=e.r||5;
    e.x=Math.max(r,Math.min(g.w-r,e.x+dx*scale));
    e.y=Math.max(r,Math.min(g.h-r,e.y+dy*scale));
  }
  function applyStatus(g,e,el,owner,source,contributors){
    const t=g.time;
    switch(el){
      case 'fire':
        if(!(e.burnUntil>t))e.nextBurn=t+.50;
        e.burnOwner=owner;e.burnSource=source;e.burnUntil=t+2.4;break;
      case 'ice': {
        const glacier=g.mapId==='frost';
        const seconds=(e.kind==='boss'?.8:1.6)*(glacier?1.5:1);
        if(glacier&&e.iceUntil>t&&t>=(e.nextFreeze||0)){
          e.stunUntil=Math.max(e.stunUntil||0,t+(e.kind==='boss'?.25:.8));
          e.nextFreeze=t+2.8;
        }
        e.slow=Math.max(e.slow||0,seconds);e.iceUntil=t+seconds;break;
      }
      case 'lightning':
        if(!(e.chargeUntil>t)){
          e.stunUntil=Math.max(e.stunUntil||0,t+(e.kind==='boss'?.06:.20));
          e.chargeUntil=t+1.05;
        }
        break;
      case 'void':
        // The mark pulls after the initial impact so a missile can visibly recoil first.
        if(owner && !(e.voidUntil>t+1.8)){e.voidTugAt=t+.075;e.voidTugLeft=8;}
        e.voidUntil=t+2;break;
      case 'poison': {
        if(!(e.poisonUntil>t)||!e.poisonCredits){e.poisonCredits=[];e.nextPoison=t+.50;}
        // Each living stack retains its applier and damage source, even if another
        // player's spell or reaction refreshes the poison on the next frame.
        if(e.poisonCredits.length===8)e.poisonCredits.shift();
        e.poisonCredits.push({owner:contributors||owner,source});
        e.poisonStacks=e.poisonCredits.length;e.poisonUntil=t+4;break;
      }
      case 'radiant':e.radiantUntil=t+2.5;break;
    }
  }
  function remember(g,e,el,owner,color,source,contributors){
    (e.elementMarks ||= {})[el]=g.time;
    (e.markColors ||= {})[el]=color;
    (e.markOwners ||= {})[el]=owner;
    applyStatus(g,e,el,owner,source,contributors);
  }
  function available(g,recipe){
    return recipe && g.time-(g.reactionState.last[recipe.id]??-Infinity)>=recipe.cooldown;
  }
  function inCircle(e,x,y,r){
    const dx=e.x-x,dy=e.y-y,rr=r+(e.r||0);return dx*dx+dy*dy<=rr*rr;
  }
  function enemiesIn(g,x,y,r,visit){
    for(const e of g.enemies)if(e.hp>0 && inCircle(e,x,y,r))visit(e);
  }
  function friendlyBurst(g,x,y,r,damage,credit){
    if(g.friendlyFire===false||!(g.ff>0))return;
    for(const a of g.team)if(a.hp>0 && inCircle(a,x,y,r))Combat.hurt(g,a,damage,x,y,true,credit);
  }
  function blast(g,field,damage,knock=0,show=true){
    const {x,y,r}=field;
    if(g.mapId==='lava' && (field.kind==='melt'||field.kind==='overload'||field.kind==='detonate'))damage*=1.2;
    enemiesIn(g,x,y,r,e=>{
      Combat.enemyHit(g,e,damage,x,y,false,field.colors[0],show,'squad',field.contributors,'reaction');
      if(knock && e.hp>0)shift(g,e,x,y,knock);
    });
    friendlyBurst(g,x,y,r,damage,field.credit);
  }
  function arcBolt(g,x,y,e,color){
    if(g.beamFx.length>=140)g.beamFx.shift();
    g.beamFx.push({kind:'bolt',x,y,ex:e.x,ey:e.y,width:3.6,life:.32,maxLife:.32,color,seed:Math.random()*96});
  }
  function applyStun(g,e){
    e.armorBreakUntil=g.time+4;
    if(e.kind!=='obelisk'&&e.kind!=='corrupt')e.stunUntil=Math.max(e.stunUntil||0,g.time+(e.kind==='boss'?.28:.72)*(g.mapId==='frost'?1.5:1));
  }
  function chain(g,field,plague,owner){
    let x=field.x,y=field.y;
    const seen=new Set(), hops=plague?7:6;
    for(let i=0;i<hops;i++){
      let target=null,limit=(i?132*field.scale:field.r)**2;
      for(const e of g.enemies){
        if(e.hp<=0||e.kind==='obelisk'||e.kind==='corrupt'||seen.has(e))continue;
        const d=(e.x-x)**2+(e.y-y)**2;
        if(d<limit){limit=d;target=e;}
      }
      if(!target)break;
      seen.add(target);arcBolt(g,x,y,target,field.colors[i%2]);
      if(!plague)applyStun(g,target);
      Combat.enemyHit(g,target,field.damage,x,y,false,field.colors[0],true,'squad',field.contributors,'reaction');
      x=target.x;y=target.y;
      if(plague){
        const r=55*field.scale;
        enemiesIn(g,x,y,r,e=>{if(e.kind!=='obelisk'&&e.kind!=='corrupt')remember(g,e,'poison',owner,field.colors[1],'reaction',field.contributors);});
        g.reactionState.effects.push({...field,kind:'plagueArc',x,y,r,duration:.60});
        friendlyBurst(g,x,y,r,field.damage*.55,field.credit);
      }
    }
  }
  function explode(g,z){
    const field={kind:'overload',x:z.x,y:z.y,r:z.r,start:g.time,duration:.53,credit:z.credit,
      contributors:z.contributors,colors:z.colors||['#ff965e','#b2a0ff']};
    g.reactionState.effects.push(field);
    blast(g,field,z.dmg,58);
    g.shake=Math.max(g.shake||0,6);
    Sound.play('meteor',.62);
  }
  function activate(g,recipe,x,y,colors,owners,foe=null){
    const state=g.reactionState;
    state.last[recipe.id]=g.time;
    const actors=[...new Set(owners.map(owner=>owner?.id).filter(Number.isInteger))];
    state.latest={id:recipe.id,time:g.time,actors};
    g.stats.reactions++;g.stats.reactionCounts[recipe.id]++;
    const contributors=[...new Set(owners.filter(Boolean))];
    const scale=contributors.some(a=>a.kind==='fire')?1.25:1;
    if(typeof Expedition!=='undefined')Expedition.recordReaction(g,owners[0],owners[1]);
    const level=Math.max(1,g.level||1);
    const names=[...new Set(owners.filter(Boolean).map(a=>Identity.name(a,'法师 '+(a.id+1))))];
    const field={kind:recipe.id,x,y,start:g.time,colors,r:116*scale,scale,contributors,duration:.58,damage:42+level*5,
      credit:names.length?{nickname:names.join(' × ')}:null};
    if(recipe.id==='overload'){
      g.zones.push({...field,r:124*scale,delay:.48,totalDelay:.48,dmg:63+5*level,color:colors[0],
        warningColor:colors[0],hostile:false,seed:Math.random()*6.28});
    }else{
      state.effects.push(field);
      if(recipe.id==='melt'){
        field.duration=2.4;field.nextPulse=g.time+.45;field.r=100*scale;
        blast(g,field,66+6*level);
      }else if(recipe.id==='superconduct'){
        field.r=210*scale;field.duration=.80;
        enemiesIn(g,x,y,field.r,e=>{applyStun(g,e);Combat.enemyHit(g,e,30+level*3,x,y,false,colors[0],true,'squad',contributors,'reaction');});
        field.damage=19+level*2;chain(g,field,false,null);friendlyBurst(g,x,y,field.r,30+level*3,field.credit);
      }else if(recipe.id==='detonate'){
        let target=foe;
        if(!target){
          let closest=(120*scale)**2;
          for(const e of g.enemies){
            if(e.hp<=0||!(e.poisonUntil>g.time)||!e.poisonStacks)continue;
            const d=(e.x-x)**2+(e.y-y)**2;
            if(d<closest){closest=d;target=e;}
          }
        }
        const stacks=target?.poisonUntil>g.time?target.poisonStacks||0:0;
        if(target){
          field.x=target.x;field.y=target.y;target.poisonStacks=0;target.poisonUntil=0;target.poisonCredits=null;
          if(target.elementMarks)delete target.elementMarks.poison;
        }
        field.r=(94+stacks*6)*scale;
        blast(g,field,44+level*4+stacks*(13+level));g.shake=Math.max(g.shake||0,3.5);
      }else if(recipe.id==='singularity'){
        field.r=167*scale;field.duration=2.5;field.damage=11+level*1.5;field.nextPulse=g.time+.35;
      }else{
        field.r=158*scale;field.duration=.6;field.damage=25+level*3;
        chain(g,field,true,owners[1]);
      }
    }
    Combat.reactionLabel(g,x,y,recipe.name,recipe.color);
    Sound.play(reactionAudio[recipe.id],.82);
  }
  function hit(g,e,applied,spec){
    if(!e||e.kind==='obelisk'||e.kind==='corrupt')return;
    if(!g.reactionState)init(g);
    for(const el of applied)if(elementInfo[el])remember(g,e,el,spec?.owner,colorFor(el,spec),spec?.damageSource||spec?.id);
    let chosen=null,previous=Infinity;
    for(const recipe of recipes){
      const last=g.reactionState.last[recipe.id]??-Infinity;
      if(last>=previous || !available(g,recipe) || !recipe.pair.some(el=>applied.includes(el)))continue;
      if(recipe.pair.every(el=>g.time-(e.elementMarks?.[el]??-Infinity)<=markWindow)){chosen=recipe;previous=last;}
    }
    if(!chosen)return;
    const colors=chosen.pair.map(el=>e.markColors[el]),owners=chosen.pair.map(el=>e.markOwners[el]);
    for(const el of chosen.pair)delete e.elementMarks[el];
    activate(g,chosen,e.x,e.y,colors,owners,e);
  }

  // A capsule represents the swept path of a live spell this simulation step.
  // Keep two frame grids so beams and projectiles work in either update order.
  function frameGrid(){return {cells:new Map(),buckets:[],used:0,records:[],count:0,time:-Infinity};}
  function traceFrame(g){
    const state=g.reactionState;
    if(!state.traces)state.traces={now:frameGrid(),previous:frameGrid(),query:0};
    const h=state.traces;
    if(h.now.time!==g.time){
      const reuse=h.previous;h.previous=h.now;h.now=reuse;
      for(let i=0;i<reuse.used;i++)reuse.buckets[i].length=0;
      reuse.used=0;reuse.count=0;reuse.cells.clear();reuse.time=g.time;
    }
    return h;
  }
  function closestEndpoint(px,py,x,y,ex,ey){
    const dx=ex-x,dy=ey-y,len=dx*dx+dy*dy;
    const t=len?Math.max(0,Math.min(1,((px-x)*dx+(py-y)*dy)/len)):0;
    return [x+t*dx,y+t*dy];
  }
  function crossing(a,b){
    const ax=a.ex-a.x,ay=a.ey-a.y,bx=b.ex-b.x,by=b.ey-b.y;
    const x=b.x-a.x,y=b.y-a.y,det=ax*by-ay*bx;
    if(Math.abs(det)>.0001){
      const t=(x*by-y*bx)/det,u=(x*ay-y*ax)/det;
      if(t>=0&&t<=1&&u>=0&&u<=1)return [a.x+t*ax,a.y+t*ay];
    }
    const max=a.r+b.r;
    let best=max*max+.0001,point=null;
    function test(px,py,s,otherRadius){
      const [qx,qy]=closestEndpoint(px,py,s.x,s.y,s.ex,s.ey);
      const dx=qx-px,dy=qy-py,d=dx*dx+dy*dy;
      if(d<best){
        best=d;const f=max?otherRadius/max:.5;point=[px+dx*f,py+dy*f];
      }
    }
    test(a.x,a.y,b,a.r);test(a.ex,a.ey,b,a.r);test(b.x,b.y,a,b.r);test(b.ex,b.ey,a,b.r);
    return point;
  }
  function contact(g,spec,x,y,ex=x,ey=y,r=1){
    if(!spec?.owner||g.team.length<2)return;
    const els=spellElements(spec);
    if(!els.length)return;
    if(!g.reactionState)init(g);
    const h=traceFrame(g),grid=h.now,stamp=++h.query;
    const item=grid.records[grid.count] || (grid.records[grid.count]={});
    grid.count++;item.x=x;item.y=y;item.ex=ex;item.ey=ey;item.r=r;
    item.spec=spec;item.owner=spec.owner;item.els=els;item.stamp=0;
    const x0=Math.floor((Math.min(x,ex)-r)/cellSize),y0=Math.floor((Math.min(y,ey)-r)/cellSize);
    const x1=Math.floor((Math.max(x,ex)+r)/cellSize),y1=Math.floor((Math.max(y,ey)+r)/cellSize);
    const previous=g.time-h.previous.time<=.055?h.previous:null;
    function inspect(list){
      if(!list)return;
      for(const other of list){
        if(!other.owner||other.owner===item.owner||other.stamp===stamp)continue;
        other.stamp=stamp;
        for(const el of els)for(const opposite of other.els){
          const recipe=byPair[el]?.[opposite];
          if(!available(g,recipe))continue;
          const p=crossing(item,other);
          if(!p)continue;
          const specs=recipe.pair[0]===el?[spec,other.spec]:[other.spec,spec];
          activate(g,recipe,p[0],p[1],recipe.pair.map((k,i)=>colorFor(k,specs[i])),specs.map(s=>s.owner));
          return;
        }
      }
    }
    for(let row=y0;row<=y1;row++)for(let col=x0;col<=x1;col++){
      const key=row*32768+col;
      let list=grid.cells.get(key);
      inspect(list);if(previous)inspect(previous.cells.get(key));
      if(!list){
        list=grid.buckets[grid.used] || (grid.buckets[grid.used]=[]);
        grid.used++;grid.cells.set(key,list);
      }
      list.push(item);
    }
  }
  function forgetActor(g,actor){
    const h=g.reactionState?.traces;
    if(h)for(const grid of [h.now,h.previous])for(const record of grid.records){
      if(record.owner===actor){record.owner=null;record.spec=null;}
    }
    for(const e of g.enemies)if(e.markOwners)for(const el of Object.keys(e.markOwners)){
      if(e.markOwners[el]===actor){delete e.markOwners[el];delete e.elementMarks[el];}
    }
  }
  function pull(g,field,dt){
    const pulse=g.time>=field.nextPulse;
    if(pulse)field.nextPulse=g.time+.36;
    enemiesIn(g,field.x,field.y,field.r,e=>{
      const strength=(130+70*Math.min(1,Math.hypot(e.x-field.x,e.y-field.y)/field.r))*(e.voidUntil>g.time?1.3:1);
      shift(g,e,field.x,field.y,-strength*dt);
      if(pulse)Combat.enemyHit(g,e,field.damage,field.x,field.y,false,field.colors[1],false,'squad',field.contributors,'reaction');
    });
    if(pulse)friendlyBurst(g,field.x,field.y,field.r,field.damage,field.credit);
  }
  function tick(g,dt){
    if(!g.reactionState)return;
    const fields=g.reactionState.effects,t=g.time;
    for(let i=fields.length-1;i>=0;i--){
      const f=fields[i];
      if(t-f.start>=f.duration){
        fields.splice(i,1);
        if(f.kind==='singularity'){
          const end={...f,kind:'collapse',start:t,duration:.48,r:f.r*.84};
          fields.push(end);blast(g,end,63+g.level*6);
          g.shake=Math.max(g.shake||0,5);Sound.play('nova',.72);
        }
      }else if(f.kind==='singularity')pull(g,f,dt);
      else if(f.kind==='melt'&&t>=f.nextPulse){
        f.nextPulse=t+.45;blast(g,f,8+g.level*1.2,0,false);
      }
    }
    for(const e of g.enemies){
      if(e.hp<=0)continue;
      let mask=0;
      if(e.burnUntil>t){
        mask|=1;
        if(t>=e.nextBurn){e.nextBurn=t+.5;Combat.enemyHit(g,e,3+.65*g.level,e.x,e.y,false,elementInfo.fire.color,false,'squad',e.burnOwner,e.burnSource);}
      }
      if(e.iceUntil>t)mask|=2;
      if(e.chargeUntil>t||e.armorBreakUntil>t)mask|=4;
      if(e.voidUntil>t){
        mask|=8;
        const source=e.markOwners?.void;
        if(e.voidTugLeft>0&&t>=e.voidTugAt&&source){
          const amount=Math.min(e.voidTugLeft,dt*60);
          shift(g,e,source.x,source.y,-amount);e.voidTugLeft-=amount;
        }
      }
      if(e.poisonUntil>t){
        mask|=16;
        if(t>=e.nextPoison){e.nextPoison=t+.5;Combat.enemyHit(g,e,(2+g.level*.34)*e.poisonStacks,e.x,e.y,false,elementInfo.poison.color,false,'squad',null,'poison',e.poisonCredits);}
      }else if(e.poisonStacks){e.poisonStacks=0;e.poisonCredits=null;}
      if(e.radiantUntil>t)mask|=32;
      e.elementMask=mask;
    }
  }
  return {init,resetEnemy,hit,tick,explode,contact,forgetActor,spellElements,recipes,elements,elementInfo,markWindow};
})();

const Abyss = (() => {
  const duration = 30;
  const affixes = {
    frenzy: {name:'狂暴过载', desc:'全队施法速度 +50%，友伤倍率 ×2。', color:'#ff8fab'},
    meteor: {name:'天降陨石', desc:'地面出现警戒圈后，陨石会轰击圈内的敌我双方。', color:'#ffb36b'},
    siphon: {name:'奥术虹吸', desc:'怪物移动速度 +30%，全队经验宝石吸取范围 ×2。', color:'#89e8da'}
  };
  const ids = Object.keys(affixes);
  const wave = t => Math.floor(Math.max(0,t)/duration)+1;
  const random = items => items[Math.floor(Math.random()*items.length)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi,v));

  function beginWave(g, number) {
    const state=g.abyss;
    if(state.affix==='meteor')g.zones=g.zones.filter(z=>z.kind!=='abyssMeteor');
    state.affix=random(ids.filter(id=>id!==state.affix));
    state.wave=number;
    state.startedAt=(number-1)*duration;
    state.nextMeteor=g.time+1.4;
  }
  function init(g) {
    g.abyss={wave:0,affix:null,startedAt:0,castBonusTime:0,nextMeteor:0};
    beginWave(g,wave(g.time));
  }
  function meteor(g) {
    const leader=g.team[0], center=g.cam||leader;
    const halfW=(g.vw||900)*.44, halfH=(g.vh||650)*.43;
    const visible=e=>e.hp>0 && Math.abs(e.x-center.x)<halfW && Math.abs(e.y-center.y)<halfH;
    const units=Math.random()<.55?g.enemies:g.team;
    const anchor=random(units.filter(visible))||leader;
    const angle=Math.random()*Math.PI*2, offset=Math.sqrt(Math.random())*100;
    const r=54+Math.random()*15;
    const x=clamp(anchor.x+Math.cos(angle)*offset,r,g.w-r);
    const y=clamp(anchor.y+Math.sin(angle)*offset,r,g.h-r);
    g.zones.push({kind:'abyssMeteor',hostile:true,x,y,r,delay:1.15,totalDelay:1.15,
      dmg:36+Math.min(70,g.abyss.wave*2),color:'#ffb05f',warningColor:'#ff6f61',seed:angle});
  }
  function tick(g,dt) {
    const state=g.abyss;
    const number=wave(g.time);
    if(number!==state.wave)beginWave(g,number);
    if(state.affix==='frenzy')state.castBonusTime+=dt*.5;
    if(state.affix==='meteor' && g.time>=state.nextMeteor){
      meteor(g);
      state.nextMeteor=g.time+2.35+Math.random()*.95;
    }
  }
  return {affixes,wave,init,tick};
})();

const Combat = (() => {
  const TAU = 2 * Math.PI;
  const mobile=typeof DeviceProfile!=='undefined' && DeviceProfile.mobile;
  const particleCap=typeof DeviceProfile==='undefined'?400:DeviceProfile.particleLimit;
  const textLimit=()=>mobile?22:56;
  const visualStates=new WeakMap();
  let drawingFor=null, remainingParticles=0;
  function beginParticleFrame(g){
    drawingFor=g;remainingParticles=particleCap;
  }
  function takeParticleBudget(g,count=1){
    if(drawingFor!==g)beginParticleFrame(g);
    const accepted=Math.min(count,remainingParticles);
    remainingParticles-=accepted;
    return accepted;
  }
  function visualState(g){
    let state=visualStates.get(g);
    if(!state){
      state={spares:[],labelsByCell:new Map(),nextId:0,windowEnd:-1,normalCount:0,criticalCount:0};
      visualStates.set(g,state);
    }
    return state;
  }
  const spells = {
    missile:{name:'奥术飞弹',element:'void',color:'#75ebff',cd:.76,damage:14,desc:'两枚追踪飞弹沿瞄准方向出膛，转向附近的敌人。'},
    nova:{name:'烈焰新星',element:'fire',color:'#ff9a6e',cd:2.65,damage:32,desc:'以自身为中心周期释放扩张的火环，扫过沿途敌人。'},
    ice:{name:'寒冰碎片',element:'ice',color:'#88f6ff',cd:1.55,damage:16,desc:'以扇形发射三枚可穿透敌群的冰锥，命中施加寒冷减速。'},
    lightning:{name:'连锁闪电',element:'lightning',color:'#ca95ff',cd:2.45,damage:30,desc:'为目标刻下雷印，落雷沿相邻敌人连续弹射。'},
    meteor:{name:'天降陨石',element:'fire',color:'#ff8453',cd:3.0,damage:64,desc:'标记目标落点，短暂延迟后轰击整个法阵。'},
    blade:{name:'旋转奥术刃',element:'ice',color:'#91bdff',cd:.5,damage:18,desc:'高速旋转的霜纹刀轮环绕自身，反复切割近身敌人。'},
    laser:{name:'虚空激光',element:'void',color:'#ca82ff',cd:2.15,damage:10,desc:'持续引导一束贯穿敌群的虚空射线，引导时可随瞄准方向扫射。'},
    poison:{name:'剧毒沼泽',element:'poison',color:'#97dd86',cd:3.7,damage:9,desc:'目标脚下生成持续约四秒的毒池，每次腐蚀叠加中毒层数。'},
    radiant:{name:'圣光惩戒',element:'radiant',color:'#ffe5a2',cd:3.1,damage:39,desc:'锁定附近的领主或重装敌人降下光柱，少量治疗光柱及施法者附近的存活友军。'},
    totem:{name:'雷霆图腾',element:'lightning',color:'#77bdff',cd:6.4,damage:15,desc:'在施法位置召唤驻留的图腾，自动瞄准附近的敌人发射追踪电球。'}
  };
  const enchants = {
    multi: { name:'多重施法', color:'#bba0ff', type:'形态附魔', desc:'增加两枚弹道、光束、落点或冰刃。', cap:2 },
    burn: { name:'烈焰灼烧', color:'#ffa06d', type:'元素附魔', desc:'在命中处留下持续灼烧敌人的火焰地面。', cap:2 },
    cold: { name:'极寒减速', color:'#8bf2ff', type:'元素附魔', desc:'命中后使敌人移动速度降低，持续时间随附魔加长。', cap:2 },
    giant: { name:'巨型化', color:'#ff8cc2', type:'形态附魔', desc:'法术半径增加 60%，范围法术的友伤圈也随之扩大。', cap:1 },
    split: { name:'分裂弹射', color:'#8effce', type:'形态附魔', desc:'首次命中后分裂为两枚弹射碎片，追击附近敌人。', cap:2 }
  };
  // Exhausted decks may still refine each equipped spell without adding an active slot.
  Object.defineProperty(enchants,'mastery',{value:{name:'超频校准',color:'#ffda80',type:'终极精修',
    desc:'此法术每层额外提高 5% 基础伤害。',cap:Number.MAX_SAFE_INTEGER}});
  const evolutions={
    missile:{name:'群星追猎',desc:'追踪飞弹命中后从目标身上分出三枚追猎星弹，自动寻找附近的其他敌人。'},
    nova:{name:'三重日冕',desc:'每次新星产生三道接力扩张的火环，后两环覆盖更远的敌群。'},
    ice:{name:'回旋冰棘',desc:'冰锥在飞行中段掉头返回发射点，回程可以再次穿透同一敌人。'},
    lightning:{name:'持续电网连线',desc:'连锁路径留下持续 2.4 秒的电网，周期伤害穿过网线的怪物。'},
    meteor:{name:'末日分裂流星雨',desc:'主陨石落地后分裂为三枚小陨石，依次轰击周围区域。'},
    blade:{name:'暴风绞肉机',desc:'刀轮持续近身切割，并周期性沿当前刀刃方向向外射出穿透飞刃。'},
    laser:{name:'棱镜三向折射光束',desc:'引导时同时发射中心射线和两束向外折射的贯穿激光。'},
    poison:{name:'蔓生瘟疫',desc:'毒池约两秒后向周围繁殖出两个次级腐蚀池，继续施加中毒。'},
    radiant:{name:'圣域双重裁决',desc:'惩戒同时锁定第二个目标，每道光柱在短暂延迟后再次命中并治疗友军。'},
    totem:{name:'雷暴星轨',desc:'图腾保留追踪电球，每两轮齐射还会向六个方向同时释放一圈电球。'}
  };
  const startSpell = { fire:'meteor', storm:'lightning', arcane:'missile', guard:'radiant' };
  function setColors(palette) {
    for(const id of Object.keys(spells)) if(/^#[\da-f]{6}$/i.test(palette?.[id])) spells[id].color=palette[id];
  }
  function colorFor(actor,id) {
    return actor?.palette?.[id] || spells[id]?.color || '#cdb6ff';
  }
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const clamp = (n, min, max) => Math.min(max, Math.max(min,n));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function newSpell() { return { level:1, evolved:false, wait:.12, en:{}, bladeWait:{}, emberWait:0 }; }
  function initActor(a) {
    a.spells = { [startSpell[a.kind] || 'missile']:newSpell() };
    a.spells[Object.keys(a.spells)[0]].wait = .12 + (a.id || 0) * .23;
    a.invuln = 0;
    a.hitFlash = 0;
    a.dashCooldown=0; a.ultCooldown=0;
  }
  function changeKind(a,kind) {
    if(!Object.hasOwn(startSpell,kind) || a.kind===kind)return;
    const oldId=startSpell[a.kind], id=startSpell[kind];
    if(!a.spells[id]) {
      a.spells[id]=a.spells[oldId] || newSpell();
      delete a.spells[oldId];
    }
    a.kind=kind;
  }
  function build(a) {
    return Object.entries(a.spells || {}).map(([id,s]) => ({
      id, ...spells[id], ...(s.evolved?evolutions[id]:{}), color:colorFor(a,id), level:s.level,evolved:!!s.evolved,
      enchantments:Object.entries(s.en).filter(([,n]) => n>0).map(([k,n]) => enchants[k].name + (n>1 ? ' ×' + n : ''))
    }));
  }
  function shuffle(items) {
    for(let i=items.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  function cardFor(spell,enchant,level,evolution=false,double=false,actor=null){
    const base=spells[spell], meta=enchant?enchants[enchant]:null;
    const card={id:enchant?enchant+'-'+spell:spell,spell,enchant:enchant||undefined,level,evolution,double};
    if(evolution)return {...card,name:evolutions[spell].name,type:'质变进化',color:'#ffda80',
      desc:base.name+' · '+evolutions[spell].desc};
    const desc=meta?'强化【'+base.name+'】。'+meta.desc:
      level<=(double?2:1)?base.desc:'强化'+base.name+'，提升伤害并缩短施法间隔。';
    return {...card,name:enchant==='mastery'?base.name+' · 校准':meta?.name||base.name,type:meta?.type||'核心法术',
      color:meta?.color||colorFor(actor,spell),desc:(double?'星界双倍强化：本次提升两级。':'')+desc};
  }
  function draftBudget(actor) {
    if(!actor.draft){
      const talent=Math.max(0,Math.min(3,Math.trunc(actor.talents?.gambit||0)));
      actor.draft={rerolls:2+talent,banishes:1,banned:[]};
    }
    return actor.draft;
  }
  function banKey(card){
    return card.enchant&&card.enchant!=='mastery'?'enchant:'+card.enchant:'spell:'+card.spell;
  }
  function overlap(a,b){
    if(banKey(a)===banKey(b))return true;
    return a.spell===b.spell&&(!a.enchant||!b.enchant||a.enchant==='mastery'||b.enchant==='mastery');
  }
  function choices(g,actor=g.team[0],count=3,held=[],previous=[]) {
    const known=actor.spells, core=[], mods=[], gold=[];
    const banned=draftBudget(actor).banned;
    const keep=new Set(held.map(c=>c.id)),old=new Set(previous.map(c=>c.id));
    const freeSlot=Object.keys(known).length<4;
    function pick(id,tag,current){
      return cardFor(id,tag,current+1,false,false,actor);
    }
    for(const id of Object.keys(spells)){
      const s=known[id];
      if(banned.includes('spell:'+id)||(!s&&!freeSlot))continue;
      if((s?.level||0)<5)core.push(pick(id,'',s?.level||0));
      else if(!s.evolved)gold.push(cardFor(id,'',5,true,false,actor));
      if(s)for(const [tag,m] of Object.entries(enchants)){
        if(!banned.includes('enchant:'+tag)&&(s.en[tag]||0)<m.cap)mods.push(pick(id,tag,s.en[tag]||0));
      }
    }
    const result=[];
    const allowed=cards=>cards.filter(c=>!keep.has(c.id));
    const pools=[allowed(gold),allowed(core),allowed(mods)];
    const fits=(c,replace=-1)=>!held.some(h=>overlap(c,h))&&
      !result.some((h,i)=>i!==replace&&overlap(c,h));
    function take(pool){
      if(result.length>=count)return;
      const card=pool.find(c=>fits(c));
      if(card)result.push(card);
    }
    function draw(repeats){
      const [golds,cores,mods]=pools.map(pool=>shuffle(pool.filter(c=>old.has(c.id)===repeats)));
      take([...golds,...cores]);
      take(mods);
      for(const c of shuffle([...golds,...cores,...mods])){
        if(result.length>=count)break;
        if(fits(c))result.push(c);
      }
    }
    draw(false);
    if(result.length<count&&old.size)draw(true);
    if(result.length<count){
      const backups=allowed(Object.keys(known).filter(id=>!banned.includes('spell:'+id))
        .map(id=>pick(id,'mastery',known[id].en.mastery||0)));
      const ranked=shuffle(backups).sort((a,b)=>Number(old.has(a.id))-Number(old.has(b.id)));
      for(const c of ranked){
        if(result.length>=count)break;
        if(fits(c))result.push(c);
      }
    }
    if(actor.kind==='storm'&&Math.random()<.25){
      const eligible=c=>!c.evolution&&c.level<(c.enchant?enchants[c.enchant].cap:5);
      const candidates=result.filter(eligible);
      if(!candidates.length){
        const alternatives=shuffle(pools.flat()).filter(c=>eligible(c)&&!old.has(c.id));
        for(let index=0;index<result.length;index++){
          if(result[index].evolution)continue;
          const alternative=alternatives.find(c=>fits(c,index));
          if(alternative){result[index]=alternative;candidates.push(alternative);break;}
        }
      }
      if(candidates.length){
        const c=candidates[Math.floor(Math.random()*candidates.length)];
        result[result.indexOf(c)]=cardFor(c.spell,c.enchant,c.level+1,false,true,actor);
      }
    }
    return shuffle(result);
  }
  function editDraft(g,actor,hand,action,index) {
    const budget=draftBudget(actor);
    if(action==='reroll'&&budget.rerolls>0){
      const next=choices(g,actor,3,[],hand);
      if(next.length!==3)return null;
      budget.rerolls--;
      return next;
    }
    if(action!=='banish'||budget.banishes<=0||!Number.isInteger(index)||!hand[index])return null;
    const key=banKey(hand[index]);
    if(budget.banned.includes(key))return null;
    budget.banned.push(key);
    const blocked=c=>budget.banned.includes('spell:'+c.spell)||budget.banned.includes(banKey(c));
    const held=hand.filter(c=>!blocked(c));
    const fresh=choices(g,actor,hand.length-held.length,held);
    if(fresh.length!==hand.length-held.length){budget.banned.pop();return null;}
    budget.banishes--;
    return hand.map(c=>blocked(c)?fresh.pop():c);
  }
  function apply(g,card,actor=g.team[0]) {
    if(!card || !spells[card.spell]) return;
    const book=actor.spells;
    if(book[card.spell])delete book[card.spell].bladeSpec;
    const step=card.double?2:1;
    if(card.evolution){
      if(book[card.spell]?.level>=5)book[card.spell].evolved=true;
    }else if(card.enchant && book[card.spell] && enchants[card.enchant]) {
      const en=book[card.spell].en;
      en[card.enchant]=Math.min(enchants[card.enchant].cap,(en[card.enchant] || 0)+step);
    } else if(!card.enchant) {
      if(book[card.spell]) book[card.spell].level=Math.min(5,book[card.spell].level+step);
      else if(Object.keys(book).length<4) {book[card.spell]=newSpell();book[card.spell].level=step;}
    }
  }
  function nearest(g,x,y,range,exclude) {
    let best=null, limit=range*range;
    for(const e of g.enemies) {
      if(e.hp<=0 || (exclude && exclude.has(e))) continue;
      const d=(e.x-x)**2+(e.y-y)**2;
      if(d<limit) {limit=d; best=e;}
    }
    return best;
  }
  function lowDetail(g) {
    return mobile || g.lowDetail===true || g.enemies.length>=180;
  }
  function inView(g,x,y,margin) {
    if(!g.cam || !g.vw || !g.vh)return true;
    return Math.abs(x-g.cam.x)<=g.vw*.5+margin && Math.abs(y-g.cam.y)<=g.vh*.5+margin;
  }
  function forgetLabel(state,row) {
    if(row.cell!==undefined && state.labelsByCell.get(row.cell)===row)
      state.labelsByCell.delete(row.cell);
  }
  function floats(g,x,y,label,color,big=false,priority=2,life=big?.95:.72) {
    const state=visualState(g),cap=textLimit();
    // Keep slots available for hero damage, healing and named elemental reactions.
    if(g.texts.length>=cap-(priority<2?3:0)){
      let slot=g.texts.findIndex(t=>(t.priority??2)<priority);
      if(slot<0){
        if(priority<2)return null;
        slot=0;
      }
      forgetLabel(state,g.texts[slot]);g.texts.splice(slot,1);
    }
    const row={x:x+rand(-6,6),y:y-10,text:label,color,big,life,maxLife:life,vx:rand(-8,8),priority};
    g.texts.push(row);
    return row;
  }
  function damageNumber(g,x,y,amount,color,critical) {
    const state=visualState(g),t=g.time||0;
    const size=mobile?64:48;
    const cell=(Math.floor(y/size)*512+Math.floor(x/size))*2+Number(critical);
    const prev=state.labelsByCell.get(cell);
    if(prev && t<prev.mergeUntil){
      prev.total+=amount;
      prev.text=(critical?'✦ Σ':'Σ')+Math.round(prev.total);
      return;
    }
    if(t>=state.windowEnd){
      state.normalCount=state.criticalCount=0;
      state.windowEnd=t+.16;
    }
    const count=critical?state.criticalCount:state.normalCount;
    const quota=critical?(mobile?2:4):(mobile?3:8);
    if(count>=quota)return;
    const row=floats(g,x,y,(critical?'✦ ':'')+Math.round(amount),color,critical,critical?1:0);
    if(!row)return;
    if(critical)state.criticalCount++;else state.normalCount++;
    row.total=amount;row.mergeUntil=t+.18;row.cell=cell;
    state.labelsByCell.set(cell,row);
  }
  function reactionLabel(g,x,y,label,color) {
    floats(g,x,y-21,label,color,true,2,1.05);
  }
  function spark(g,x,y,color,count,power=1) {
    const low=lowDetail(g);
    if(low)count=Math.ceil(count*(mobile && g.enemies.length<145?.58:.26));
    const crowded=g.lowDetail===true || g.enemies.length>=180;
    const slots=Math.min(count,(crowded?Math.min(100,particleCap):particleCap)-g.fx.length);
    if(slots<=0)return;
    const state=visualState(g);
    for(let i=0;i<slots;i++) {
      const a=rand(0,TAU), v=rand(23,153)*power, life=rand(.18,.52);
      const p=state.spares.pop()||{};
      p.id=++state.nextId;p.x=x;p.y=y;p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v;
      p.color=color;p.life=p.maxLife=life;p.r=rand(.9,2.6)*power;
      g.fx.push(p);
    }
  }
  function knock(g,a,x,y,length) {
    let dx=a.x-x,dy=a.y-y;
    if(dx*dx+dy*dy<.01) {dx=Math.cos(a.facing || 0);dy=Math.sin(a.facing || 0);}
    const d=Math.hypot(dx,dy);
    a.x=clamp(a.x+dx/d*length,a.r,g.w-a.r);
    a.y=clamp(a.y+dy/d*length,a.r,g.h-a.r);
  }
  function hurt(g,a,amount,x,y,friendly=false,source=null) {
    if(!a || a.hp<=0 || a.invuln>0 || amount<=0) return 0;
    if(friendly && (g.friendlyFire!==true || !(g.ff>0))) return 0;
    const ffRate=g.ff*(g.abyss?.affix==='frenzy'?2:1);
    const resistance = friendly ? clamp((a.talents?.resist || 0)*.1,0,1) : 0;
    const impact=Math.max(1,Math.round(friendly?amount*ffRate*(1-resistance):amount));
    const residual=typeof Expedition==='undefined'?impact:Expedition.absorbShield(g,a,impact);
    if(residual<=0){a.invuln=friendly?.40:.46;spark(g,a.x,a.y,'#ffe6ab',4,.55);return 0;}
    const damage=Math.min(a.hp,residual);
    a.hp -= damage;
    a.invuln = friendly ? .40 : .46;
    a.hitFlash = .23;
    a.hurtRevision=(a.hurtRevision||0)+1;
    if(a.hp<=0)World.down(a,g);
    else if(source!=='lava')knock(g,a,x,y,friendly?28:12);
    if(friendly) {
      g.stats.friendly+=damage;
      g.stats.friendlyHits=(g.stats.friendlyHits || 0)+1;
      if(typeof battleNotice==='function' && g.time>=(g.nextFriendlyNotice||0)){
        const label=actor=>Identity.name(actor,'法师 '+((actor?.id??0)+1));
        battleNotice(g,(source?label(source):'元素反应')+' 误伤了 '+label(a));
        g.nextFriendlyNotice=g.time+2.3;
      }
    }
    floats(g,a.x,a.y,(friendly?'友伤 ':'−')+Math.round(damage),friendly?'#ffadca':'#ff797b',true);
    if(a.id===0) {Sound.play('hit'); g.shake=Math.max(g.shake,friendly?3:5);}
    spark(g,a.x,a.y,'#ff9db9',7,.65);
    return damage;
  }
  // Partition the actual health removed (after armor, rounding and overkill).
  // Integer boundaries conserve the last hit point for shared reactions and DoTs.
  function portion(total,i,n){
    return Math.floor(total*(i+1)/n)-Math.floor(total*i/n);
  }
  function credit(g,owner,dealt,id){
    if(Array.isArray(owner)){
      for(let i=0;i<owner.length;i++)Expedition.recordDamage(g,owner[i],portion(dealt,i,owner.length),id);
    }else Expedition.recordDamage(g,owner,dealt,id);
  }
  function enemyHit(g,e,damage,sx,sy,critical=false,color='#e1e6ff',show=true,source='squad',owner=null,id='other',stacks=null) {
    if(!e || e.hp<=0) return 0;
    const armor=Number.isFinite(sx)&&Number.isFinite(sy)?(World.incomingDamageMultiplier?.(g,e,sx,sy)??1):1;
    const exposed=e.armorBreakUntil>g.time?1.32:1, marked=e.radiantUntil>g.time?1.10:1;
    const multiplier=source==='squad'&&typeof Expedition!=='undefined'?Expedition.damageMultiplier(g,Array.isArray(owner)?owner[0]:owner):1;
    const dealt=Math.min(e.hp,Math.max(1,Math.round(damage*multiplier*armor*exposed*marked)));
    e.hp-=dealt;
    e.hitFlash=.12;
    e.hpBarUntil=(g.time||0)+1.2;
    if(source==='squad'){
      g.stats.damage+=dealt;
      if(typeof Expedition!=='undefined'){
        if(stacks&&stacks.length){
          for(let i=0;i<stacks.length;i++)credit(g,stacks[i].owner,portion(dealt,i,stacks.length),stacks[i].source);
        }else if(owner)credit(g,owner,dealt,id);
      }
    }
    if(show)damageNumber(g,e.x,e.y,dealt,critical?'#ffed9a':color,critical);
    if(e.hp<=0) {spark(g,e.x,e.y,color,7); World.kill(g,e,source);}
    return dealt;
  }
  function specFor(g,a,id,s) {
    const en=s.en;
    g.lastCastId=(g.lastCastId||0)+1;
    const trained=a.talents?.spell===5 && id===startSpell[a.kind]?1:0;
    return {id,castId:g.lastCastId,element:spells[id].element,owner:a,level:s.level,color:colorFor(a,id),
      evolved:!!s.evolved,damage:spells[id].damage*(1+.27*(s.level-1+trained)+.05*(en.mastery||0)),size:en.giant?1.6:1,extra:(en.multi || 0)*2,
      split:en.split || 0,burn:en.burn || 0,cold:en.cold || 0};
  }
  function makeShot(g,x,y,angle,spec,opts={}) {
    if(g.shots.length>=500)return;
    const kind=opts.kind || (opts.shard?'shard':'missile');
    const piercing=kind==='ice'||kind==='blade';
    const speed=piercing?390:kind==='orb'?295:opts.shard?380:435;
    const r=(kind==='orb'?6.6:piercing?5.2:opts.shard?3.1:4.4)*spec.size;
    g.shots.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,life:opts.shard?.85:1.32,
      dmg:spec.damage,hostile:false,color:spec.color,kind,spec,speed,
      omitId:opts.omit?.id,homing:opts.homing,homingId:opts.homing?.id,
      launchX:x,launchY:y,returning:false,
      pierce:piercing?new Set():null,retarget:.11});
  }
  function flame(g,x,y,spec) {
    if(!spec.burn) return;
    const near=g.scorches.find(p=>p.kind==='fire' && p.spec.owner===spec.owner && p.spec.id===spec.id &&
      p.spec.damageSource===spec.damageSource && (p.x-x)**2+(p.y-y)**2<23*23);
    if(near) {near.life=Math.max(near.life,1.3+.45*spec.burn);return;}
    addScorch(g,{kind:'fire',x,y,spec,ownerId:spec.owner.id,color:colorFor(spec.owner,'meteor'),r:(24+3*spec.burn)*spec.size,life:1.5+.45*spec.burn,
      maxLife:1.5+.45*spec.burn,wait:.12,dmg:3+2*spec.burn+spec.level,seed:rand(0,TAU)});
  }
  function splitAt(g,e,spec) {
    if(!spec.split) return;
    const used=new Set([e]), n=2+(spec.split-1);
    for(let i=0;i<n;i++) {
      const target=nearest(g,e.x,e.y,200,used);
      if(!target) break;
      used.add(target);
      const splitSpec={...spec,split:0,burn:0,damage:spec.damage*.56};
      makeShot(g,e.x,e.y,Math.atan2(target.y-e.y,target.x-e.x),splitSpec,{shard:true,omit:e,homing:target});
    }
  }
  const lightImpact={missile:4.2,ice:4.0,blade:3.0,totem:2.5,laser:1.2};
  const pushableFoes=new Set(['shade','skitter','brute','wisp','shield']);
  function strike(g,e,spec,allowSplit=true,allowFire=true,origin=spec.owner) {
    if(e.hp<=0)return;
    const critical=Math.random()<(spec.owner?.kind==='fire'?.27:.12);
    if(spec.cold)e.slow=Math.max(e.slow||0,(1.45+.85*spec.cold)*(g.mapId==='frost'?1.5:1));
    enemyHit(g,e,spec.damage*(critical?1.65:1),origin.x,origin.y,critical,spec.color,true,'squad',spec.owner,spec.damageSource||spec.id);
    Reactions.hit(g,e,Reactions.spellElements(spec),spec);
    if(allowFire) flame(g,e.x,e.y,spec);
    if(allowSplit) splitAt(g,e,spec);
    spark(g,e.x,e.y,spec.color,critical?6:3,.7);
    const impulse=lightImpact[spec.id];
    if(impulse&&e.hp>0&&pushableFoes.has(e.kind)&&g.time>=(e.nextMicroPush||0)){
      e.nextMicroPush=g.time+.13;
      knock(g,e,origin.x,origin.y,impulse*(e.kind==='shield'?.5:1));
    }
  }
  function addZone(g,x,y,r,delay,kind,spec,parent) {
    const z={x:clamp(x,0,g.w),y:clamp(y,0,g.h),r,delay,totalDelay:delay,kind,spec,parent,
      dmg:spec.damage,color:spec.color,warningColor:kind==='radiant'?'#ffe3a1':kind==='lightning'?'#d395ff':'#ff886a',hostile:false,seed:rand(0,TAU)};
    g.zones.push(z);
    return z;
  }
  function nova(g,a,x=a.x,y=a.y,ultimate=false) {
    const spec=specFor(g,a,'nova',a.spells?.nova || newSpell());
    spec.damageSource=ultimate?'ultimate':'blink';
    spec.damage=ultimate?60:28;
    addZone(g,x,y,ultimate?99:66,ultimate?.75:.55,'nova',spec);
  }
  function staticZap(g,actor){
    const e=nearest(g,actor.x,actor.y,190);
    if(!e)return false;
    const spec={id:'lightning',element:'lightning',damageSource:'static',owner:actor,damage:22,level:1,color:colorFor(actor,'lightning')};
    pushBeam(g,actor.x,actor.y,e.x,e.y,spec.color,2.8,.23,'bolt');
    Reactions.contact(g,spec,actor.x,actor.y,e.x,e.y,3);
    strike(g,e,spec,false,false);
    return true;
  }

  function pushBeam(g,x,y,ex,ey,color,width,life,kind) {
    if(g.beamFx.length>=140)g.beamFx.shift();
    g.beamFx.push({x,y,ex,ey,color,width,life,maxLife:life,kind,seed:rand(0,96)});
  }
  function addScorch(g,item) {
    if(g.scorches.length>=115){
      let i=g.scorches.findIndex(p=>p.kind==='ash');
      if(i<0)i=g.scorches.findIndex(p=>p.kind==='fire');
      g.scorches.splice(i<0?0:i,1);
    }
    g.scorches.push(item);
  }
  function beam(g,a,angle,spec) {
    const dx=Math.cos(angle),dy=Math.sin(angle),range=440,half=6.2*spec.size;
    const ex=a.x+dx*range,ey=a.y+dy*range;
    pushBeam(g,a.x,a.y-3,ex,ey-3,spec.color,half*1.7,.14,'laser');
    let split=true,first=true;
    for(const e of g.enemies) {
      const rx=e.x-a.x,ry=e.y-a.y,along=rx*dx+ry*dy;
      if(e.hp<=0 || along<0 || along>range || Math.abs(rx*dy-ry*dx)>half+e.r) continue;
      strike(g,e,spec,split,first); split=false;first=false;
    }
    if(g.friendlyFire)for(const ally of g.team){
      if(ally!==a && ally.hp>0 && segmentContact(a.x,a.y,ex,ey,ally,half)!==Infinity)
        hurt(g,ally,spec.damage,a.x,a.y,true,a);
    }
  }
  function volley(g,a,angle,spec,kind,target) {
    const ice=kind==='ice', count=(ice?3:2)+spec.extra;
    for(let i=0;i<count;i++){
      const offset=(i-(count-1)/2)*(ice?.17:.12);
      const direction=angle+offset;
      makeShot(g,a.x+Math.cos(direction)*(a.r+5),a.y+Math.sin(direction)*(a.r+5),direction,spec,
        {kind,homing:ice?null:target});
    }
    Sound.play(ice?'ice':'missile');
  }
  function holyTargets(g,a,count) {
    const ranked=[];
    for(const enemy of g.enemies){
      if(enemy.hp<=0 || enemy.kind==='obelisk')continue;
      const d=(enemy.x-a.x)**2+(enemy.y-a.y)**2;
      if(d>470*470)continue;
      const rank=enemy.kind==='boss'?0:enemy.kind==='shield'||enemy.kind==='brute'?1:2;
      ranked.push({enemy,score:rank*300000+d});
    }
    return ranked.sort((p,q)=>p.score-q.score).slice(0,count).map(p=>p.enemy);
  }
  function cast(g,a,id,s,aim,angle) {
    const spec=specFor(g,a,id,s), n=1+spec.extra;
    if(id==='missile' || id==='ice'){
      const target=id==='missile'?nearest(g,aim.x,aim.y,130):null;
      volley(g,a,angle,spec,id,target);
    }else if(id==='laser'){
      s.channel={spec,remaining:.76,pulse:0};
      Sound.play('laser');
    }else if(id==='nova'){
      const r=(101+4*Math.min(6,s.level))*spec.size;
      for(let i=0;i<n;i++)for(let ring=0;ring<(s.evolved?3:1);ring++)
        addZone(g,a.x,a.y,r*(1+ring*.25),.14+i*.14+ring*.36,'nova',{...spec,wave:true});
    }else if(id==='poison'){
      const d=Math.min(390,distance(a,aim));
      for(let i=0;i<n;i++){
        const side=(i-(n-1)/2)*48;
        addZone(g,a.x+Math.cos(angle)*d-Math.sin(angle)*side,a.y+Math.sin(angle)*d+Math.cos(angle)*side,56*spec.size,.43,'poison',spec);
      }
    }else if(id==='radiant'){
      const targets=holyTargets(g,a,n+(s.evolved?1:0));
      for(const target of targets){
        const z=addZone(g,target.x,target.y,43*spec.size,.26,'radiant',spec);
        z.anchor=target;z.anchorId=target.id;
      }
    }else if(id==='totem'){
      addScorch(g,{kind:'totem',x:a.x,y:a.y,ownerId:a.id,spec,color:spec.color,r:17*spec.size,
        life:5.5,maxLife:5.5,wait:.20,seed:rand(0,TAU)});
    } else if(id==='meteor') {
      const d=Math.min(370,distance(a,aim));
      for(let i=0;i<n;i++) {
        const side=(i-(n-1)/2)*42;
        addZone(g,a.x+Math.cos(angle)*d-Math.sin(angle)*side,a.y+Math.sin(angle)*d+Math.cos(angle)*side,
          51*spec.size,.86+Math.abs(side)*.002,'meteor',spec);
      }
    } else if(id==='lightning') {
      const d=Math.min(395,distance(a,aim)),x=a.x+Math.cos(angle)*d,y=a.y+Math.sin(angle)*d;
      const focus=nearest(g,x,y,39),used=new Set(focus?[focus]:[]);
      const first=addZone(g,focus?focus.x:x,focus?focus.y:y,31*spec.size,.57,'lightning',spec,{x:a.x,y:a.y});
      for(let j=0;j<spec.extra;j++) {
        const side=(j%2?1:-1)*(1+Math.floor(j/2))*45;
        const tx=x-Math.sin(angle)*side,ty=y+Math.cos(angle)*side,target=nearest(g,tx,ty,62,used);
        if(target) used.add(target);
        addZone(g,target?target.x:tx,target?target.y:ty,25*spec.size,.57,'lightning',spec,{x:a.x,y:a.y});
      }
      let prev=first;
      const max=2+Math.min(2,Math.floor((s.level-1)/2));
      for(let i=0;i<max;i++) {
        const next=nearest(g,prev.x,prev.y,120*spec.size,used);
        if(!next) break;
        used.add(next);
        prev=addZone(g,next.x,next.y,25*spec.size,.57+.07*(i+1),'lightning',spec,{x:prev.x,y:prev.y});
      }
    }
  }
  function bladePositions(g,a,s) {
    const bladeCount=2+(s.en.multi||0)*2+Math.min(2,Math.floor((s.level-1)/3));
    const reach=42*(s.en.giant?1.6:1),out=[];
    for(let i=0;i<bladeCount;i++) {
      const angle=(g.time+(g.abyss?.castBonusTime||0)+(g.overdriveCastTime||0))*4.6+i*TAU/bladeCount+a.id;
      out.push({x:a.x+Math.cos(angle)*reach,y:a.y+Math.sin(angle)*reach,angle});
    }
    return out;
  }
  function blades(g,a,s,dt) {
    const spec=s.bladeSpec || (s.bladeSpec=specFor(g,a,'blade',s)), b=bladePositions(g,a,s);
    const castTime=g.time+(g.abyss?.castBonusTime||0)+(g.overdriveCastTime||0);
    if(s.evolved){
      s.outwardWait=(s.outwardWait||0)-dt;
      if(s.outwardWait<=0){
        s.outwardWait=1.15;
        const flying={...spec,damage:spec.damage*.72};
        for(const p of b)makeShot(g,p.x,p.y,p.angle,flying,{kind:'blade'});
      }
    }
    for(const p of b)Reactions.contact(g,spec,p.x,p.y,p.x,p.y,8*spec.size);
    if(g.friendlyFire)for(const ally of g.team){
      if(ally!==a && ally.hp>0 && b.some(p=>distance(p,ally)<ally.r+9*spec.size))
        hurt(g,ally,spec.damage,a.x,a.y,true,a);
    }
    s.emberWait=Math.max(0,s.emberWait-dt);
    for(const e of g.enemies) {
      if(e.hp<=0 || (s.bladeWait[e.id] || 0)>castTime) continue;
      if(!b.some(p=>distance(p,e)<e.r+9*spec.size)) continue;
      s.bladeWait[e.id]=castTime+Math.max(.24,.53/(1+.06*s.level));
      const play=s.emberWait<=0;
      strike(g,e,spec,true,play);
      if(play) {s.emberWait=.22;Sound.play('ice');}
    }
    if((s.cleanAt||0)<=castTime){
      s.cleanAt=castTime+3;
      for(const [id,until] of Object.entries(s.bladeWait))if(until<=castTime)delete s.bladeWait[id];
    }
  }

  function actors(g,dt) {
    const normalDt=dt*(g.abyss?.affix==='frenzy'?1.5:1);
    const castDt=normalDt*(typeof Expedition!=='undefined'&&Expedition.active(g)?1/.35:1);
    g.overdriveCastTime=(g.overdriveCastTime||0)+(castDt-normalDt);
    for(const a of g.team) {
      a.invuln=Math.max(0,(a.invuln || 0)-dt);
      a.hitFlash=Math.max(0,(a.hitFlash || 0)-dt);
      if(a.hp<=0 || !a.spells) continue;
      const tracking=g.online ? !a.human || a.auto!==false : a.id!==0 || g.auto;
      const aim=tracking ? nearest(g,a.x,a.y,435) : (g.online?a.aim:g.aim);
      const angle=aim ? Math.atan2(aim.y-a.y,aim.x-a.x) : (a.facing || 0);
      if(aim) a.facing=angle;
      for(const [id,s] of Object.entries(a.spells)) {
        if(id==='blade') { blades(g,a,s,castDt); continue; }
        s.wait=Math.max(0,s.wait-castDt);
        if(s.wait<=0 && (aim || id==='nova' || id==='totem')){
          cast(g,a,id,s,aim||a,angle);
          s.wait=spells[id].cd/(1+.095*Math.min(s.level-1,12));
        }
        if(id==='laser' && s.channel){
          const ch=s.channel;
          ch.pulse-=castDt;ch.remaining-=castDt;
          const count=(ch.spec.evolved?3:1)+ch.spec.extra;
          for(let i=0;i<count;i++){
            const direction=angle+(i-(count-1)/2)*(ch.spec.evolved?.30:.115);
            Reactions.contact(g,ch.spec,a.x,a.y,a.x+Math.cos(direction)*440,a.y+Math.sin(direction)*440,6.2*ch.spec.size);
            if(ch.pulse<=0)beam(g,a,direction,ch.spec);
          }
          if(ch.pulse<=0)ch.pulse+=.105;
          if(ch.remaining<=0)s.channel=null;
        }
      }
    }
  }
  function detonate(g,z) {
    if(z.cancelled || (z.golem && !World.dischargeGolem(z)))return;
    if(z.kind==='overload'){
      Reactions.explode(g,z);
      return;
    }
    const hostile=z.hostile || z.kind==='enemy';
    const color=z.color || '#ff548c';
    const environmental=z.kind==='abyssMeteor';
    const large=z.kind==='meteor' || z.kind==='nova' || environmental;
    const spec=z.spec;
    if(z.kind==='poison'){
      addScorch(g,{kind:'poison',x:z.x,y:z.y,r:z.r,spec,ownerId:spec.owner.id,color,life:4,maxLife:4,wait:0,seed:z.seed});
      spark(g,z.x,z.y,color,9,.7);return;
    }
    if(z.kind==='nova' && spec.wave){
      addScorch(g,{kind:'novaWave',x:z.x,y:z.y,r:z.r,spec,ownerId:spec.owner.id,color,life:.44,maxLife:.44,
        reached:0,hitEnemies:new Set(),hitAllies:new Set(),nextContact:0,seed:z.seed});
      Sound.play('nova');return;
    }
    if(!hostile&&spec)Reactions.contact(g,spec,z.x,z.y,z.x,z.y,z.r);
    if(environmental || z.golem){
      for(const e of g.enemies)
        if(e.hp>0 && distance(e,z)<=e.r+z.r)enemyHit(g,e,z.dmg,z.x,z.y,false,color,true,'environment');
    }
    if(!hostile && spec) {
      let first=true;
      for(const e of g.enemies) {
        if(e.hp<=0 || distance(e,z)>e.r+z.r) continue;
        strike(g,e,spec,first,false,z);first=false;
      }
      flame(g,z.x,z.y,spec);
    }
    if(z.kind==='radiant'){
      pushBeam(g,z.x,z.y-146,z.x,z.y,color,12,.33,'laser');
      if(spec.evolved){
        const echo=addZone(g,z.x,z.y,z.r*1.2,.62,'radiant',{...spec,evolved:false,damage:spec.damage*.70});
        echo.anchor=z.anchor;echo.anchorId=z.anchorId;
      }
      if(!(g.heat&Heat.noHeal)){
        const healer=spec.owner;
        for(const ally of g.team){
          if(ally.hp<=0||ally.hp>=ally.maxHp || (distance(ally,z)>106*spec.size && distance(ally,healer)>68))continue;
          const gain=Math.min(ally.maxHp-ally.hp,4+Math.min(8,spec.level));
          ally.hp+=gain;floats(g,ally.x,ally.y,'+'+gain,'#d5ffad');spark(g,ally.x,ally.y,'#ffdf9b',4,.55);
        }
      }
    }else if(hostile || g.friendlyFire){
      for(const a of g.team)
        if(a.hp>0 && distance(a,z)<z.r+a.r*.65)hurt(g,a,z.dmg || 12,z.x,z.y,!hostile,spec?.owner);
    }
    if(z.kind==='lightning') {
      Reactions.contact(g,spec,z.parent.x,z.parent.y,z.x,z.y,3.5*spec.size);
      pushBeam(g,z.parent.x,z.parent.y,z.x,z.y,color,3.5,.24,'bolt');
      pushBeam(g,z.x-8,z.y-72,z.x,z.y,color,2,.16,'bolt');
      if(spec.evolved){
        const grid=g.voltLinks ||= [];
        grid.push({x:z.parent.x,y:z.parent.y,ex:z.x,ey:z.y,life:2.4,wait:.16,
          spec:{...spec,burn:0,split:0,damage:spec.damage*.23}});
      }
      Sound.play('lightning');
    } else if(large) {
      if(z.kind==='meteor'&&spec.evolved){
        const fragments={...spec,evolved:false,damage:spec.damage*.58};
        for(let j=0;j<3;j++){
          const angle=z.seed+j*TAU/3;
          addZone(g,z.x+Math.cos(angle)*z.r*.98,z.y+Math.sin(angle)*z.r*.98,
            z.r*.70,.32+j*.11,'meteor',fragments);
        }
      }
      Sound.play(environmental?'meteor':z.kind);g.shake=Math.max(g.shake,z.kind==='nova'?5:8);
    } else {
      g.shake=Math.max(g.shake,4);
    }
    addScorch(g,{kind:'ash',x:z.x,y:z.y,r:z.r*.84,life:4.2,maxLife:4.2,seed:rand(0,TAU),color});
    g.beamFx.push({kind:'ring',x:z.x,y:z.y,r:z.r,color,life:.37,maxLife:.37,seed:rand(0,TAU)});
    spark(g,z.x,z.y,color,large?25:12,large?1.48:.98);
  }
  function segmentContact(x,y,ex,ey,obj,r) {
    const dx=ex-x,dy=ey-y;
    const t=clamp(((obj.x-x)*dx+(obj.y-y)*dy)/(dx*dx+dy*dy || 1),0,1);
    return (x+t*dx-obj.x)**2+(y+t*dy-obj.y)**2<=(r+obj.r)**2 ? t : Infinity;
  }
  function collisionGrid(g) {
    if(g.enemies.length<45 || g.shots.length<10)return null;
    const cells=new Map();
    let maxR=0;
    for(const e of g.enemies){
      if(e.hp<=0)continue;
      maxR=Math.max(maxR,e.r);
      const key=Math.floor(e.x/72)+Math.floor(e.y/72)*2048;
      let bucket=cells.get(key);
      if(!bucket){bucket=[];cells.set(key,bucket);}
      bucket.push(e);
    }
    return {cells,maxR};
  }
  function projectiles(g,dt) {
    const grid=collisionGrid(g);
    for(let i=g.shots.length-1;i>=0;i--) {
      const p=g.shots[i], ox=p.x,oy=p.y;
      if(p.kind==='ice'&&p.spec?.id==='ice'&&p.spec.evolved&&!p.returning&&p.life<=.69){
        p.returning=true;p.pierce.clear();
        const theta=Math.atan2(p.launchY-p.y,p.launchX-p.x);
        p.vx=Math.cos(theta)*p.speed;p.vy=Math.sin(theta)*p.speed;
      }
      if((p.kind==='missile'||p.kind==='orb') && (!p.homing || p.homing.id!==p.homingId || p.homing.hp<=0)){
        p.retarget-=dt;
        if(p.retarget<=0){
          p.retarget=.18;
          p.homing=nearest(g,ox+p.vx*.10,oy+p.vy*.10,150);p.homingId=p.homing?.id;
        }
      }
      if(p.homing && p.homing.id===p.homingId && p.homing.hp>0) {
        const tx=p.homing.x-ox,ty=p.homing.y-oy,d=Math.hypot(tx,ty) || 1;
        const turn=Math.min(1,dt*(p.kind==='shard'?11:5.5));
        p.vx+=(tx/d*p.speed-p.vx)*turn;p.vy+=(ty/d*p.speed-p.vy)*turn;
      }
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
      let target=null,tmin=Infinity;
      const inspect=t=>{
        if(t.hp<=0 || (p.omitId!=null && t.id===p.omitId) || p.pierce?.has(t.id))return;
        const step=segmentContact(ox,oy,p.x,p.y,t,p.r);
        if(step===Infinity)return;
        if(p.pierce){
          p.pierce.add(t.id);strike(g,t,p.spec,p.pierce.size===1,true,{x:ox,y:oy});
        }else if(step<tmin){tmin=step;target=t;}
      };
      if(p.hostile){for(const a of g.team)inspect(a);}
      else if(grid){
        const pad=grid.maxR+p.r;
        const x0=Math.floor((Math.min(ox,p.x)-pad)/72),x1=Math.floor((Math.max(ox,p.x)+pad)/72);
        const y0=Math.floor((Math.min(oy,p.y)-pad)/72),y1=Math.floor((Math.max(oy,p.y)+pad)/72);
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          const bucket=grid.cells.get(x+y*2048);
          if(bucket)for(const e of bucket)inspect(e);
        }
      }else for(const e of g.enemies)inspect(e);
      let allyHit=null;
      if(!p.hostile&&g.friendlyFire && p.spec){
        for(const ally of g.team){
          if(ally===p.spec.owner || ally.hp<=0)continue;
          const step=segmentContact(ox,oy,p.x,p.y,ally,p.r);
          if(step<tmin){
            if(p.pierce)hurt(g,ally,p.dmg,ox,oy,true,p.spec.owner);
            else {tmin=step;target=ally;allyHit=ally;}
          }
        }
      }
      if(!p.hostile && p.spec){
        const f=tmin===Infinity?1:tmin;
        Reactions.contact(g,p.spec,ox,oy,ox+(p.x-ox)*f,oy+(p.y-oy)*f,p.r);
      }
      if(target) {
        if(p.hostile || allyHit)hurt(g,target,p.dmg,ox,oy,!!allyHit,p.spec?.owner);
        else{
          strike(g,target,p.spec,true,true,{x:ox,y:oy});
          if(p.kind==='missile'&&p.spec.evolved)
            splitAt(g,target,{...p.spec,evolved:false,split:2});
        }
        spark(g,ox+(p.x-ox)*tmin,oy+(p.y-oy)*tmin,p.color,4,.6);
      }
      if(target || p.life<=0 || p.x<0 || p.y<0 || p.x>g.w || p.y>g.h) g.shots.splice(i,1);
    }
  }
  function fireWave(g,p,dt) {
    const radius=p.r*clamp(1-p.life/.44,0,1);
    const previous=p.reached;
    const touches=a=>distance(p,a)+a.r>=previous-4 && distance(p,a)-a.r<=radius+4;
    for(const e of g.enemies){
      if(e.hp<=0||p.hitEnemies.has(e.id)||!touches(e))continue;
      p.hitEnemies.add(e.id);strike(g,e,p.spec,p.hitEnemies.size===1,true,p);
    }
    if(g.friendlyFire)for(const actor of g.team){
      if(actor.hp<=0||p.hitAllies.has(actor.id)||!touches(actor))continue;
      p.hitAllies.add(actor.id);hurt(g,actor,p.spec.damage,p.x,p.y,true,p.spec.owner);
    }
    if(g.team.length>1){
      let x=p.x+radius,y=p.y;
      for(let i=1;i<=10;i++){
        const angle=i*TAU/10,ex=p.x+Math.cos(angle)*radius,ey=p.y+Math.sin(angle)*radius;
        Reactions.contact(g,p.spec,x,y,ex,ey,Math.max(5,p.r*.07));x=ex;y=ey;
      }
    }
    p.reached=radius;
  }
  function fireTotem(g,p) {
    const spec=p.spec, used=new Set(), count=1+spec.extra;
    for(let i=0;i<count;i++){
      const target=nearest(g,p.x,p.y,345,used) || (i?nearest(g,p.x,p.y,345):null);
      if(!target)break;
      used.add(target);
      const theta=Math.atan2(target.y-p.y,target.x-p.x)+(i-(count-1)/2)*.055;
      makeShot(g,p.x+Math.cos(theta)*14,p.y+Math.sin(theta)*14,theta,spec,{kind:'orb',homing:target});
    }
    if(used.size){spark(g,p.x,p.y-8,spec.color,3,.45);Sound.play('missile',.45);}
    if(spec.evolved&&used.size){
      p.salvos=(p.salvos||0)+1;
      if(p.salvos%2===0){
        for(let i=0;i<6;i++)makeShot(g,p.x,p.y,p.seed+i*TAU/6,{...spec,damage:spec.damage*.72},{kind:'orb'});
      }
    }
  }

  function updateGround(g,dt) {
    const speed=typeof Expedition!=='undefined'&&Expedition.active(g)?1/.35:1;
    const links=g.voltLinks;
    if(links)for(let i=links.length-1;i>=0;i--){
      const line=links[i],spec=line.spec;
      line.life-=dt;line.wait-=dt;
      if(line.life<=0||!g.team.includes(spec.owner)){links.splice(i,1);continue;}
      if(line.wait>0)continue;
      line.wait=.36;
      pushBeam(g,line.x,line.y,line.ex,line.ey,spec.color,2.2,.39,'bolt');
      Reactions.contact(g,spec,line.x,line.y,line.ex,line.ey,4*spec.size);
      for(const e of g.enemies)if(e.hp>0&&segmentContact(line.x,line.y,line.ex,line.ey,e,5*spec.size)!==Infinity)
        strike(g,e,spec,false,false,line);
      if(g.friendlyFire)for(const a of g.team)
        if(a!==spec.owner&&a.hp>0&&segmentContact(line.x,line.y,line.ex,line.ey,a,5*spec.size)!==Infinity)
          hurt(g,a,spec.damage,line.x,line.y,true,spec.owner);
    }
    for(let i=g.zones.length-1;i>=0;i--) {
      const z=g.zones[i];z.delay-=dt;
      if(z.anchor?.hp>0&&z.anchor.id===z.anchorId){z.x=z.anchor.x;z.y=z.anchor.y;}
      if(z.delay<=0) {g.zones.splice(i,1);detonate(g,z);}
    }
    for(let i=g.scorches.length-1;i>=0;i--) {
      const p=g.scorches[i];p.life-=dt;
      if(p.kind==='novaWave')fireWave(g,p,dt);
      if(p.life<=0) {g.scorches.splice(i,1);continue;}
      if(p.kind==='totem'){
        p.wait-=dt*speed;
        if(p.wait<=0){p.wait=.78;fireTotem(g,p);}
        continue;
      }
      if(p.kind!=='fire'&&p.kind!=='poison')continue;
      const venom=p.kind==='poison';
      if(venom&&p.spec.evolved&&p.life<=2&&!p.spread){
        p.spread=true;
        const child={...p.spec,evolved:false,damage:p.spec.damage*.62};
        for(let j=0;j<2;j++){
          const a=p.seed+j*Math.PI;
          addZone(g,p.x+Math.cos(a)*p.r,p.y+Math.sin(a)*p.r,p.r*.70,.25,'poison',child);
        }
      }
      // A burn patch carries fire even when its parent spell carries a different element.
      const spec=venom?p.spec:(p.patchSpec || (p.patchSpec={id:'meteor',element:'fire',owner:p.spec.owner,
        damageSource:p.spec.damageSource||p.spec.id,castId:p.spec.castId,color:p.color,damage:p.dmg,level:p.spec.level}));
      Reactions.contact(g,spec,p.x,p.y,p.x,p.y,p.r);
      p.wait-=dt;
      if(p.wait>0)continue;
      p.wait=venom?.47:.42;
      for(const e of g.enemies){
        if(e.hp<=0 || distance(e,p)>=p.r+e.r)continue;
        if(venom){strike(g,e,spec,p.firstSplit!==true,p.firstBurn!==true,p);p.firstSplit=true;p.firstBurn=true;}
        else{
          enemyHit(g,e,p.dmg,p.x,p.y,false,p.color,Math.random()<.36,'squad',spec.owner,spec.damageSource||spec.id);
          Reactions.hit(g,e,['fire'],spec);
        }
      }
      if(g.friendlyFire)for(const a of g.team)
        if(a.hp>0 && distance(a,p)<p.r+a.r*.7)hurt(g,a,spec.damage,p.x,p.y,true,spec.owner);
      spark(g,p.x+rand(-p.r*.5,p.r*.5),p.y+rand(-p.r*.5,p.r*.5),p.color,1,.45);
    }
  }

  function tick(g,dt) {
    for(const e of g.enemies) if(e.hitFlash>0) e.hitFlash=Math.max(0,e.hitFlash-dt);
    actors(g,dt);
    projectiles(g,dt);
    updateGround(g,dt);
    Reactions.tick(g,dt);
    const state=visualState(g),drag=Math.max(0,1-2.8*dt);
    let alive=0;
    for(let i=0;i<g.fx.length;i++) {
      const p=g.fx[i]; p.life-=dt;
      if(p.life<=0) {state.spares.push(p);continue;}
      p.x+=(p.vx || 0)*dt; p.y+=(p.vy || 0)*dt;
      p.vx=(p.vx || 0)*drag;p.vy=(p.vy || 0)*drag;
      g.fx[alive++]=p;
    }
    g.fx.length=alive;
    for(let i=g.beamFx.length-1;i>=0;i--) {
      g.beamFx[i].life-=dt;
      if(g.beamFx[i].life<=0) g.beamFx.splice(i,1);
    }
    let shown=0;
    for(let i=0;i<g.texts.length;i++) {
      const p=g.texts[i];p.x+=(p.vx || 0)*dt;p.y-=(p.big?36:26)*dt;p.life-=dt;
      if(p.life<=0)forgetLabel(state,p);else g.texts[shown++]=p;
    }
    g.texts.length=shown;
  }
  function arc(c,x,y,r,from=0,to=TAU) {
    c.beginPath();c.arc(x,y,r,from,to);c.stroke();
  }
  function polygon(c,x,y,r,sides,angle=0) {
    c.beginPath();
    for(let i=0;i<sides;i++) {
      const a=angle+i*TAU/sides,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
      if(!i)c.moveTo(px,py);else c.lineTo(px,py);
    }
    c.closePath();
  }
  function radial(c,x,y,r,color,center,outer=0) {
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    const hex=(a)=>Math.round(255*clamp(a,0,1)).toString(16).padStart(2,'0');
    grad.addColorStop(0,color+hex(center));grad.addColorStop(1,color+hex(outer));
    c.fillStyle=grad;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  function drawZone(c,z,t,friendlyFire) {
    const r=z.r,x=z.x,y=z.y;
    const p=clamp(1-z.delay/(z.totalDelay || 1),0,1);
    const col=z.warningColor || z.color || '#ff6084';
    c.save(); c.translate(x,y);
    if(!z.hostile && z.kind!=='enemy' && z.kind!=='abyssMeteor' && (!friendlyFire||z.kind==='radiant')){
      const ally=z.kind==='radiant'?z.color:'#86b9c7';
      c.globalAlpha=.065;c.fillStyle=ally;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
      c.globalAlpha=.27;c.lineWidth=1;c.strokeStyle=ally;arc(c,0,0,r);
      c.globalAlpha=.30;arc(c,0,0,r*.83,-Math.PI/2,-Math.PI/2+p*TAU);
      c.restore();return;
    }
    c.globalAlpha=.14+.11*p; c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
    c.globalAlpha=.55+.3*p; c.strokeStyle=col;c.lineWidth=1.15;
    c.setLineDash([5,4]);c.lineDashOffset=-t*13;arc(c,0,0,r);c.setLineDash([]);
    c.globalAlpha=.42;c.lineWidth=.8;
    polygon(c,0,0,r*.81,z.kind==='meteor'?3:6,t*.24+(z.seed || 0));c.stroke();
    polygon(c,0,0,r*.81,z.kind==='meteor'?3:6,t*.24+Math.PI+(z.seed || 0));c.stroke();
    c.lineWidth=2.4;c.globalAlpha=.95;arc(c,0,0,r-2,-Math.PI/2,-Math.PI/2+TAU*Math.max(.006,p));
    c.lineWidth=1.1;c.globalAlpha=.48;arc(c,0,0,r*(.24+.66*(1-p)));
    for(let j=0;j<4;j++) {
      const a=j*Math.PI/2,r1=r-4,r2=r+3;
      c.beginPath();c.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);c.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);c.stroke();
    }
    c.globalAlpha=.9;c.fillStyle=col;
    if(z.kind==='abyssMeteor'){
      c.strokeStyle='#ffd2a6';c.lineWidth=2;
      for(let j=0;j<3;j++){
        c.save();c.rotate(j*TAU/3);
        c.beginPath();c.moveTo(-5,-r+11);c.lineTo(0,-r+17);c.lineTo(5,-r+11);c.stroke();c.restore();
      }
      c.font='bold 12px system-ui,sans-serif';c.textAlign='center';c.fillText('陨',0,4);
    }else if(z.hostile) {
      c.font='bold 15px sans-serif';c.textAlign='center';c.fillText('!',0,5);
    } else {
      polygon(c,0,0,3.7,4,0);c.fill();
    }
    c.restore();
  }
  function ground(c,g) {
    beginParticleFrame(g);
    ReactionArt.ground(c,g);
    const low=lowDetail(g);
    c.save();
    for(const p of g.scorches) {
      if(p.kind!=='ash' || !inView(g,p.x,p.y,p.r+10) || (low && p.life<2)) continue;
      c.globalAlpha=.3*Math.min(1,p.life);c.fillStyle='#0a0812';
      c.save();c.translate(p.x,p.y);c.rotate(p.seed);
      c.beginPath();
      const sides=low?6:14;
      for(let j=0;j<sides;j++) {
        const a=j*TAU/sides,rr=p.r*(.72+.20*Math.sin(j*7.3+p.seed));
        if(!j) c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);else c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);
      }
      c.closePath();c.fill();c.restore();
    }
    c.globalCompositeOperation='lighter';c.globalAlpha=1;
    for(const p of g.scorches) {
      if(p.kind==='ash'||!inView(g,p.x,p.y,p.r+30))continue;
      if(p.kind==='novaWave'){
        const radius=Math.max(1,p.r*clamp(1-p.life/.44,0,1));
        c.strokeStyle=p.color;c.lineWidth=2.7;c.globalAlpha=.78*Math.min(1,p.life*12);
        arc(c,p.x,p.y,radius);c.globalAlpha*=.5;c.lineWidth=1;
        for(let j=0;j<8;j++){const a=p.seed+j*TAU/8+g.time;arc(c,p.x,p.y,Math.max(1,radius-4),a,a+.41);}
        continue;
      }
      if(p.kind==='poison'){
        c.globalAlpha=Math.min(g.friendlyFire?.73:.43,p.life);
        if(low){
          c.fillStyle=p.color+'24';c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill();
        }else radial(c,p.x,p.y,p.r,p.color,.37,.03);
        c.strokeStyle=p.color;c.lineWidth=.9;arc(c,p.x,p.y,p.r*.95);
        const bubbles=takeParticleBudget(g,low?3:7);
        for(let j=0;j<bubbles;j++){
          const a=p.seed+j*2.4,rr=p.r*(.25+(j%4)*.15),f=(g.time*.72+j*.37)%1;
          arc(c,p.x+Math.cos(a)*rr,p.y+Math.sin(a)*rr-6*f,1.4+2.6*f);
        }
        continue;
      }
      if(p.kind==='totem'){
        c.save();c.translate(p.x,p.y);
        c.strokeStyle=p.color;c.fillStyle=p.color;c.lineWidth=1.1;c.globalAlpha=.48;
        polygon(c,0,0,p.r,6,g.time*.52);c.stroke();arc(c,0,0,p.r*.62);
        c.globalAlpha=.85;c.lineWidth=2;c.beginPath();c.moveTo(0,1);c.lineTo(0,-18);c.stroke();
        const bob=-21+2*Math.sin(g.time*5+p.seed);
        polygon(c,0,bob,6,4,g.time*.5);c.stroke();c.globalAlpha=.5;polygon(c,0,bob,3,4);c.fill();
        c.restore();continue;
      }
      if(p.kind!=='fire') continue;
      c.globalAlpha=Math.min(.78,p.life);
      if(low){
        c.fillStyle=(p.color||'#ff582a')+'28';c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill();
      }else radial(c,p.x,p.y,p.r,p.color || '#ff582a',.3);
      c.strokeStyle=p.color || '#ff8b3c';c.lineWidth=1.6;
      const embers=takeParticleBudget(g,low?2:5);
      for(let j=0;j<embers;j++) {
        const a=p.seed+j*2.45,r=p.r*(.2+(j%3)*.18);
        const px=p.x+Math.cos(a)*r,py=p.y+Math.sin(a)*r;
        c.beginPath();c.moveTo(px-2,py);c.quadraticCurveTo(px+3,py-3,px+Math.sin(g.time*6+j)*2,py-5-j%3);c.stroke();
      }
    }
    c.globalAlpha=1;
    for(const z of g.zones)if(inView(g,z.x,z.y,z.r+20))drawZone(c,z,g.time,g.friendlyFire===true);
    c.restore();
  }
  function renderBeams(c,g) {
    c.lineCap='round';c.lineJoin='round';
    const low=lowDetail(g);
    for(const f of g.beamFx) {
      const alpha=clamp(f.life/(f.maxLife || .35),0,1);
      if(f.kind==='ring') {
        if(!inView(g,f.x,f.y,f.r*1.4))continue;
        c.globalAlpha=alpha*.84;c.strokeStyle=f.color;c.lineWidth=2+alpha*3;
        arc(c,f.x,f.y,f.r*(1.35-.81*alpha));
        c.globalAlpha=alpha*.52;c.lineWidth=.9;polygon(c,f.x,f.y,f.r*(1.2-.64*alpha),8,f.seed+.25*alpha);c.stroke();
        continue;
      }
      const dx=f.ex-f.x,dy=f.ey-f.y,len=Math.hypot(dx,dy)||1;
      if(!inView(g,(f.ex+f.x)/2,(f.ey+f.y)/2,len*.5+18))continue;
      const steps=f.kind==='bolt'?Math.max(4,Math.ceil(len/(low?24:14))):1;
      c.beginPath();c.moveTo(f.x,f.y);
      for(let j=1;j<steps;j++) {
        const d=j/steps, offset=Math.sin(j*13.7+f.seed)*6.4*Math.sin(Math.PI*d);
        c.lineTo(f.x+dx*d-dy/len*offset,f.y+dy*d+dx/len*offset);
      }
      c.lineTo(f.ex,f.ey);
      const width=f.width||3;
      c.strokeStyle=f.color;
      if(!low){c.globalAlpha=alpha*.16;c.lineWidth=width*2.5;c.stroke();}
      c.globalAlpha=alpha*.68;c.lineWidth=width*.94;c.stroke();
      c.globalAlpha=alpha*.98;c.strokeStyle='#fff4ff';c.lineWidth=width*.26;c.stroke();
    }
  }
  function drawOrbit(c,g) {
    for(const a of g.team) {
      const s=a.spells?.blade;
      if(a.hp<=0 || !s || !inView(g,a.x,a.y,98)) continue;
      const size=s.en.giant?1.6:1;
      // A guest can recolor their orbit while the host's previous palette is still in transit.
      const iceColor=g.online&&g.selfId>0&&a.id===g.selfId&&typeof Palette!=='undefined'?
        Palette.get('blade'):colorFor(a,'blade');
      c.strokeStyle=iceColor;c.lineWidth=.75;c.globalAlpha=.22;arc(c,a.x,a.y,42*size);
      for(const b of bladePositions(g,a,s)) {
        c.save();c.translate(b.x,b.y);c.rotate(b.angle+Math.PI/2);
        c.globalAlpha=.22;c.fillStyle=iceColor;polygon(c,0,0,12*size,4);c.fill();
        c.globalAlpha=.92;c.fillStyle=iceColor;c.beginPath();c.moveTo(12*size,0);
        c.lineTo(-4*size,-4*size);c.lineTo(-8*size,2*size);c.lineTo(-1*size,2.5*size);
        c.closePath();c.fill();c.strokeStyle='white';c.lineWidth=1;c.beginPath();c.moveTo(-4*size,0);c.lineTo(10*size,0);c.stroke();c.restore();
      }
    }
  }
  function air(c,g) {
    const low=lowDetail(g);
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    for(const z of g.zones) {
      const environmental=z.kind==='abyssMeteor';
      if((z.kind!=='meteor' && !environmental) || !inView(g,z.x,z.y,185))continue;
      const progress=clamp(1-z.delay/z.totalDelay,0,1);
      if(progress<.40) continue;
      const k=(progress-.40)/.60, x=z.x+(1-k)*(environmental?-80:37),y=z.y-(1-k)*(environmental?160:112);
      if(environmental){
        c.globalAlpha=.3+.45*k;c.strokeStyle='#ff664b';c.lineWidth=3.5;
        for(let j=-1;j<=1;j++){
          c.beginPath();c.moveTo(x-27+j*6,y-54);c.lineTo(x+j*2,y);c.stroke();
        }
      }
      c.globalAlpha=.25+.7*k;c.strokeStyle=z.color;c.lineWidth=4+2*k;
      c.beginPath();c.moveTo(x+9,y-23);c.lineTo(x,y);c.stroke();
      c.fillStyle=z.color;polygon(c,x,y,3+3*k,5,g.time*8);c.fill();
      c.fillStyle='#fff7eb';polygon(c,x,y,1.4+1.8*k,5,g.time*8);c.fill();
    }
    drawOrbit(c,g);renderBeams(c,g);
    for(const p of g.shots) {
      if(!inView(g,p.x,p.y,35))continue;
      const d=Math.hypot(p.vx,p.vy) || 1,dx=p.vx/d,dy=p.vy/d,r=p.r || 4;
      c.strokeStyle=p.color || '#ff668d';
      if(!low){
        c.globalAlpha=.24;c.lineWidth=r*2.4;
        c.beginPath();c.moveTo(p.x-dx*r*3.5,p.y-dy*r*3.5);c.lineTo(p.x,p.y);c.stroke();
      }
      c.globalAlpha=.92;c.lineWidth=r*.9;c.beginPath();c.moveTo(p.x-dx*r*3,p.y-dy*r*3);c.lineTo(p.x,p.y);c.stroke();
      c.fillStyle=p.hostile?'#ffabb5':'#efffff';
      if(p.kind==='ice'){
        c.beginPath();c.moveTo(p.x+dx*r*2,p.y+dy*r*2);
        c.lineTo(p.x-dx*r-dy*r*.56,p.y-dy*r+dx*r*.56);
        c.lineTo(p.x-dx*r*2.7,p.y-dy*r*2.7);
        c.lineTo(p.x-dx*r+dy*r*.56,p.y-dy*r-dx*r*.56);c.closePath();c.fill();
      }else if(p.kind==='blade'){
        const angle=g.time*18+p.x*.007+p.y*.005;
        c.strokeStyle=p.color;c.lineWidth=1.3;
        for(let j=0;j<3;j++){
          const a=angle+j*TAU/3;
          c.beginPath();c.moveTo(p.x,p.y);
          c.lineTo(p.x+Math.cos(a)*r*1.9,p.y+Math.sin(a)*r*1.9);
          c.lineTo(p.x+Math.cos(a+.62)*r,p.y+Math.sin(a+.62)*r);c.closePath();c.fill();
        }
        arc(c,p.x,p.y,r*.49);
      }else if(p.kind==='orb'){
        c.strokeStyle=p.color;c.lineWidth=1.2;arc(c,p.x,p.y,r*1.25);
        polygon(c,p.x,p.y,r*.65,4,g.time*9);c.fill();
      }else{polygon(c,p.x,p.y,r,p.hostile?4:5,g.time*4);c.fill();}
    }
    ReactionArt.air(c,g);
    for(const p of g.fx) {
      if(!inView(g,p.x,p.y,23))continue;
      if(!takeParticleBudget(g))break;
      const alpha=clamp(p.life/(p.maxLife || .5),0,1),r=(p.r || 2)*(.55+.45*alpha);
      c.globalAlpha=alpha*.8;
      if(!low){
        c.strokeStyle=p.color || '#b59eff';c.lineWidth=r;
        c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-(p.vx || 0)*.035,p.y-(p.vy || 0)*.035);c.stroke();
      }
      c.fillStyle=p.color || '#b59eff';c.fillRect(p.x-r/2,p.y-r/2,r,r);
    }
    drawingFor=null;
    c.globalCompositeOperation='source-over';c.textAlign='center';c.textBaseline='middle';
    for(const p of g.texts) {
      if(!inView(g,p.x,p.y,64))continue;
      c.globalAlpha=Math.min(1,p.life*4);c.fillStyle=p.color || '#fff';c.strokeStyle='#17122c';c.lineWidth=3;
      c.font=(p.big?'bold 14px':'600 11px')+' system-ui, sans-serif';
      c.strokeText(p.text,p.x,p.y);c.fillText(p.text,p.x,p.y);
    }
    c.restore();
  }
  return {initActor,changeKind,colorFor,tick,hurt,enemyHit,build,choices,draftBudget,editDraft,apply,cardFor,ground,air,nova,spells,enchants,evolutions,spark,setColors,startSpell,staticZap,
    textLimit,reactionLabel,takeParticleBudget};
})();
