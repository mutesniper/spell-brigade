const World = (() => {
  const tau = Math.PI * 2;
  const limit = (n, low, high) => Math.max(low, Math.min(high, n));
  const rand = (low, high) => low + Math.random() * (high - low);
  const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const rescueRadius = 64;
  const eventKinds = ['ritual', 'obelisk', 'escort'];
  const walkSpeed = (a,g) => a.speed * (1 + .05 * (a.talents?.move || 0)) *
    (g && Expedition.active(g) ? 1.3 : 1);
  const species = {
    shade:   { hp: 29, r: 12, speed: 62, damage: 8, xp: 24 },
    skitter: { hp: 24, r: 9,  speed: 113, damage: 6, xp: 25 },
    brute:   { hp: 71, r: 20, speed: 53, damage: 27, xp: 42 },
    wisp:    { hp: 46, r: 12, speed: 61, damage: 9, xp: 35 },
    shield:  { hp: 92, r: 19, speed: 44, damage: 14, xp: 52 },
    boss:    { hp: 830, r: 36, speed: 38, damage: 19, xp: 530 },
    shadowEgg:{hp: 34, r: 12, speed: 0, damage: 0, xp: 8},
    broodMirror:{hp: 110, r: 21, speed: 70, damage: 8, xp: 28},
    obelisk: { hp: 300, r: 25, speed: 0, damage: 0, xp: 0 },
    corrupt: { hp: 420, r: 27, speed: 0, damage: 0, xp: 0 },
    treasure:{ hp: 165, r: 14, speed: 119, damage: 0, xp: 0 }
  };
  const relics = {
    '余烬之心': '全队生命上限 +14，并立即恢复 22 点生命',
    '霜月棱镜': '全队经验宝石吸取半径 +38',
    '风暴羽印': '全队移动速度 +7%'
  };
  const rareRelics = {
    '玻璃大炮':'每层使全队伤害再增加 50%，最大生命乘以 70%',
    '静电跑鞋':'每移动 95 距离自动电击附近敌人，每层额外跑鞋缩短充能距离'
  };
  const timedNames = {corrupt:'腐化方尖碑',treasure:'黄金宝藏怪'};
  const auraNames = {haste:'迅捷',ward:'庇护',fury:'狂怒'};
  const bossNames={charger:'铁甲冲锋王',broodmother:'裂变母体',arbiter:'虚空裁决者'};
  const auraRadius = 145;
  const nextLevelXp = level => Math.floor(100*Math.pow(level,1.45)+level*40);
  function notice(g,text) {
    if (typeof battleNotice === 'function') battleNotice(g,text);
    else toast(text);
  }

  function applyEnemyStats(g,e,health) {
    const d=g.worldState, base=species[e.kind];
    const lordBonus=e.kind==='boss'&&(g.heat&Heat.lord)?1.4:1;
    e.maxHp=Math.round(base.hp*d.hpCurve*d.partyHp*lordBonus);
    e.hp=health>0?Math.max(1,Math.round(health*e.maxHp)):0;
    e.speed=base.speed*d.speedCurve*((g.heat&Heat.swift)?1.2:1);
    e.dmg=Math.round(base.damage*d.damageCurve);
  }

  function rebalance(g) {
    const s=g?.worldState;
    if (!s) return;
    const n=g.online?limit(g.team.length,1,4):1;
    const step=Math.floor(g.time/30), minute=Math.floor(g.time/60);
    if(s.directorStep===step && s.partySize===n)return;
    const rescale=s.minute!==minute || s.partySize!==n;
    s.directorStep=step; s.minute=minute; s.partySize=n;
    g.threatLevel=step+1;
    s.cap=Math.min(296,35+Math.round(step*(9+1.35*(n-1))));
    s.interval=.15+.81/(1+.21*step+.18*(n-1));
    s.burst=Math.min(10,1+Math.floor(step/3)+Math.floor((n-1)*.7));
    s.partyHp=1+(n-1)*.45;
    s.hpCurve=1+.14*minute+.012*minute*minute;
    s.speedCurve=1+.42*(1-Math.exp(-minute/9))+.034*Math.log1p(minute);
    s.damageCurve=1+.095*minute+.004*minute*minute;
    if(rescale)for(const e of g.enemies) {
      if(e.directed && e.hp>0)applyEnemyStats(g,e,e.hp/e.maxHp);
    }
  }

  function withinAura(g,e,kind) {
    for(const boss of g.worldState?.bosses || []) {
      if(boss.hp<=0 || boss.aura!==kind)continue;
      const dx=e.x-boss.x,dy=e.y-boss.y;
      if(dx*dx+dy*dy<=auraRadius*auraRadius)return true;
    }
    return false;
  }
  function incomingDamageMultiplier(g,e,sx,sy) {
    let scale=1;
    if(e.kind==='shield' && !(e.armorBreakUntil>g.time)) {
      const dx=sx-e.x,dy=sy-e.y,dist=Math.hypot(dx,dy);
      if(dist>.01 && (dx*Math.cos(e.facing)+dy*Math.sin(e.facing))>.38*dist)scale=.35;
    }
    if(withinAura(g,e,'ward'))scale*=.75;
    return scale;
  }

  function pointAround(g, origin, minDistance, maxDistance, margin = 35) {
    let best = null;
    let bestDistance = -1;
    for (let i = 0; i < 9; i++) {
      const a = rand(0, tau);
      const d = rand(minDistance, maxDistance);
      const x = limit(origin.x + Math.cos(a) * d, margin, g.w - margin);
      const y = limit(origin.y + Math.sin(a) * d, margin, g.h - margin);
      const distance = Math.hypot(x - origin.x, y - origin.y);
      if (distance > bestDistance) {
        best = { x, y };
        bestDistance = distance;
      }
      if (distance >= minDistance) break;
    }
    return best;
  }

  function createEnemy(g, kind, pos) {
    const cfg = species[kind];
    const state=g.worldState,enemy=state.enemyPool.pop() || {};
    Reactions.resetEnemy?.(enemy);
    Object.assign(enemy,{
      id:++state.lastId,kind,x:pos.x,y:pos.y,r:cfg.r,value:cfg.xp,directed:true,
      facing:rand(0,tau),seed:rand(0,tau),slow:0,stunUntil:0,groundBurnUntil:0,nextFreeze:0,hitFlash:0,hpBarUntil:0,phase:1,
      attackCd:rand(1.5,2.9),hitCd:0,cycle:0,turnAt:0,lootPaid:false,
      aura:kind==='boss'?['haste','ward','fury'][Math.floor(Math.random()*3)]:'',fuse:-1,fuseZone:null,
      bossType:null,cast:null,split:false,hatchAt:0,nextMicroPush:0
    });
    applyEnemyStats(g,enemy,1);
    g.enemies.push(enemy);
    if(kind==='boss')state.bosses.push(enemy);
    return enemy;
  }

  function nextEventBag(previous) {
    const bag = eventKinds.slice();
    for (let i = bag.length-1; i > 0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [bag[i],bag[j]] = [bag[j],bag[i]];
    }
    if (bag[2] === previous) [bag[0],bag[2]] = [bag[2],bag[0]];
    return bag;
  }

  function init(g) {
    Reactions.init(g);
    g.combo = {count:0,until:0};
    if(g.variant==='abyss')Abyss.init(g); else g.abyss=null;
    const eventBag = nextEventBag(null);
    g.worldState = {
      lastId: 0, spawnCd: 0.8, nextEvent: 45, nextChallenge:90, nextBoss: 120,
      nextEventKind:eventBag.pop(),eventBag,enemyPool:[],gemPool:[],bosses:[],cells:[],usedCells:[]
    };
    if(typeof MapThemes!=='undefined')MapThemes.init(g);
    g.decoys=[];
    g.bossHazards=[];
    g.worldState.relicRanks=Object.create(null);
    for(const name of g.relics)g.worldState.relicRanks[name]=(g.worldState.relicRanks[name]||0)+1;
    g.freePicks=0;
    g.need=nextLevelXp(g.level || 1);
    rebalance(g);
    g.magnetRadius = 104;
    g.extracted = false;
    for (const hero of g.team) {
      prepareHero(g,hero);
      hero.reviveLeft = 0;
      hero.downed = false;
      hero.rescueProgress = 0;
      hero.rescuers = 0;
    }
    for (let i = 0; i < 6; i++) {
      createEnemy(g,'shade',pointAround(g,spawnAnchor(g),190,350));
    }
  }

  function pickKind(t) {
    const p = Math.random();
    if(t>=360 && p<.14)return 'shield';
    if(t>=270 && p>=.14 && p<.32)return 'wisp';
    if(t>=180 && p>=.32 && p<.46)return 'brute';
    if(t>=90 && p>=.46 && p<.71)return 'skitter';
    return 'shade';
  }

  function spawnAnchor(g) {
    if(!g.online)return g.team[0];
    const living=g.team.filter(h=>h.human && h.hp>0);
    return living.length ? living[Math.floor(Math.random()*living.length)] :
      (g.team.find(h=>h.hp>0) || g.team[0]);
  }

  function eventStart(g) {
    const state = g.worldState, kind = state.nextEventKind;
    if (!state.eventBag.length) state.eventBag = nextEventBag(kind);
    state.nextEventKind = state.eventBag.pop();
    const r = kind === 'ritual' ? 78 : kind === 'escort' ? 80 : 52;
    const anchor=spawnAnchor(g);
    let pos = pointAround(g, anchor, 145, 310, 95);
    for (let i = 0; i < 5 && g.events.some(v => gap(v, pos) < v.r + r + 24); i++) {
      pos = pointAround(g, anchor, 150, 330, 95);
    }
    const ev = { ...pos, id: ++state.lastId, kind, r, progress: 0, elapsed: 0 };
    if (kind === 'obelisk') ev.enemy = createEnemy(g, 'obelisk', pos);
    if (kind === 'escort') {
      const end = pointAround(g, pos, 250, 360, 90);
      ev.goalX = end.x; ev.goalY = end.y;
      ev.routeLength = gap(end, pos);
    }
    g.events.push(ev);
    toast({ritual:'净化仪式圈已显现 · 进入光环为仪式充能', obelisk:'黑暗方尖碑已显现 · 击碎它以取得遗物',
      escort:'移动护送 · 靠近能量球，将它送至终点法阵'}[kind]);
  }

  function startChallenge(g) {
    const kind=Math.random()<.5?'corrupt':'treasure', anchor=spawnAnchor(g);
    const radius=kind==='corrupt'?52:46;
    let pos;
    for(let i=0;i<8;i++){
      pos=pointAround(g,anchor,170,335,85);
      if(g.events.every(ev=>gap(ev,pos)>ev.r+radius+28))break;
    }
    const enemy=createEnemy(g,kind,pos);
    g.events.push({id:++g.worldState.lastId,kind,x:pos.x,y:pos.y,r:radius,progress:0,
      elapsed:0,deadline:g.time+35,targetId:enemy.id,enemy});
    notice(g,'限时 35 秒 · '+(kind==='corrupt'?'摧毁腐化方尖碑':'猎杀逃跑的黄金宝藏怪')+'，赢取全队稀有遗物');
  }

  function openExtraction(g) {
    if (g.variant === 'abyss' || g.time < 600 || g.worldState.portalOpened) return;
    g.worldState.portalOpened = true;
    g.events.push({id:++g.worldState.lastId, kind:'extraction', x:g.w/2, y:g.h/2, r:126,
      progress:0, elapsed:0, members:0, held:0});
    toast('撤离传送门已开启 · 全队在地图中心坚守 20 秒');
    Sound.play('level');
  }

  function spawnWaves(g, dt) {
    const s = g.worldState;
    rebalance(g);
    s.spawnCd -= dt;
    if (s.spawnCd <= 0) {
      s.spawnCd=s.interval;
      for(let i=0; i<s.burst && g.enemies.length<s.cap; i++) {
        createEnemy(g,pickKind(g.time),pointAround(g,spawnAnchor(g),355,565));
      }
    }
    while (g.time >= s.nextEvent) {
      s.nextEvent += 45;
      eventStart(g);
    }
    if(g.time>=s.nextChallenge){
      s.nextChallenge=(Math.floor(g.time/90)+1)*90;
      startChallenge(g);
    }
    while (g.time >= s.nextBoss) {
      const bossType=s.nextBoss===120?'charger':s.nextBoss===240?'broodmother':'arbiter';
      s.nextBoss += 120;
      const boss=createEnemy(g,'boss',pointAround(g,spawnAnchor(g),320,430,65));
      boss.bossType=bossType;
      boss.attackCd=1;
      boss.meteorCd=2.1;
      notice(g,bossNames[bossType]+'降临 · '+auraNames[boss.aura]+'光环');
      Sound.play('boss');
      g.shake = Math.max(g.shake, 4);
    }
  }

  function addXP(g, amount) {
    let grant=amount;
    if(g.heat&Heat.scarce){
      // Carry fractional XP across pickups and levels, including merged gems.
      const hundredths=Math.round(amount*85)+(g.worldState.xpCarry||0);
      grant=Math.floor(hundredths/100);
      g.worldState.xpCarry=hundredths-grant*100;
    }
    g.xp+=grant;
    return grant;
  }

  function prepareHero(g,h,heal=0) {
    const ranks=g.worldState?.relicRanks;
    if(!ranks)return;
    h.baseMaxHp??=Math.round(h.maxHp*(h.kind==='guard'?1.4:1));
    h.baseSpeed??=h.speed;
    const ratio=h.hp/Math.max(1,h.maxHp);
    h.maxHp=Math.max(1,Math.round((h.baseMaxHp+14*(ranks['余烬之心']||0))*Math.pow(.7,ranks['玻璃大炮']||0)));
    h.speed=h.baseSpeed*Math.pow(1.07,ranks['风暴羽印']||0);
    if(h.hp>0)h.hp=limit(heal?h.hp+heal:ratio*h.maxHp,1,h.maxHp);
  }

  function awardRelic(g,rare=false) {
    const ranks=g.worldState.relicRanks;
    const names=Object.keys(rare?rareRelics:relics);
    const name=names[Math.floor(Math.random()*names.length)];
    g.relics.push(name);
    ranks[name]=(ranks[name]||0)+1;
    if (name==='霜月棱镜') g.magnetRadius+=38;
    for(const h of g.team)prepareHero(g,h,name==='余烬之心'?22:0);
    notice(g,(rare?'稀有遗物':'元素遗物')+' · '+name+'　'+(rareRelics[name]||relics[name]));
    Sound.play('level');
  }

  function recordWalk(g,actor,distance) {
    if(!(distance>0))return;
    Expedition.recordWalk(g,actor,distance);
    const rank=g.worldState?.relicRanks['静电跑鞋']||0;
    if(!rank)return;
    const stride=95/(1+.18*(rank-1));
    actor.staticCharge=Math.min(stride,(actor.staticCharge||0)+distance);
    if(actor.staticCharge<stride || g.time<(actor.nextStaticCheck||0))return;
    actor.nextStaticCheck=g.time+.2;
    if(Combat.staticZap(g,actor))actor.staticCharge=0;
  }

  function mergeGems(g) {
    // The outer half of the field is merged first so pickups already flying to a mage stay put.
    const heroes=g.team.filter(a=>a.hp>0);
    const candidates=g.gems.map(gem=>{
      let distance=Infinity;
      for(const a of heroes) {
        const dx=gem.x-a.x,dy=gem.y-a.y;
        distance=Math.min(distance,dx*dx+dy*dy);
      }
      return {gem,distance:heroes.length?distance:0};
    }).sort((a,b)=>Number(a.gem.chasing)-Number(b.gem.chasing)||b.distance-a.distance);
    const outer=candidates.slice(0,Math.ceil(candidates.length/2));
    const anchor=(outer.find(p=>!p.gem.crystal)||outer[0]).gem;
    const neighbors=outer.map(p=>{
      const dx=anchor.x-p.gem.x,dy=anchor.y-p.gem.y;
      return {gem:p.gem,distance:dx*dx+dy*dy};
    }).filter(p=>p.gem!==anchor).sort((a,b)=>Number(a.gem.crystal)-Number(b.gem.crystal)||a.distance-b.distance);
    let wx=anchor.x*anchor.value,wy=anchor.y*anchor.value;
    const merged=new Set();
    for(let i=0;i<Math.min(8,neighbors.length);i++) {
      const gem=neighbors[i].gem;
      wx+=gem.x*gem.value;wy+=gem.y*gem.value;
      anchor.value+=gem.value;
      merged.add(gem);
    }
    anchor.x=wx/anchor.value;anchor.y=wy/anchor.value;anchor.crystal=true;
    let kept=0;
    for(const gem of g.gems){
      if(merged.has(gem))g.worldState.gemPool.push(gem);
      else g.gems[kept++]=gem;
    }
    g.gems.length=kept;
  }

  function dropGem(g, pos, value, scatter = 10, crystal=false) {
    if (value <= 0) return;
    const angle = rand(0, tau), dist = rand(0, scatter);
    const s=g.worldState,gem=s.gemPool.pop()||{};
    Object.assign(gem,{
      id:++s.lastId,
      x: limit(pos.x + Math.cos(angle) * dist, 8, g.w - 8),
      y: limit(pos.y + Math.sin(angle) * dist, 8, g.h - 8),
      value,seed:rand(0,tau),age:0,claimed:false,chasing:false,crystal
    });
    g.gems.push(gem);
    if(g.gems.length>80)mergeGems(g);
  }

  function kill(g, enemy, source='squad') {
    if (enemy.lootPaid) return;
    enemy.lootPaid = true;
    enemy.hp = 0;
    if(enemy.fuseZone) {
      enemy.fuseZone.cancelled=true;
      enemy.fuseZone.delay=0;
      enemy.fuseZone=null;
    }
    if (enemy.kind === 'obelisk') {
      g.events = g.events.filter(ev => ev.enemy !== enemy);
      awardRelic(g);
      return;
    }
    if (Object.hasOwn(timedNames,enemy.kind)) {
      const objective=g.events.find(ev=>ev.targetId===enemy.id);
      if(!objective)return;
      g.events=g.events.filter(ev=>ev!==objective);
      if(g.time<objective.deadline && source==='squad'){
        g.stats.challenges=(g.stats.challenges||0)+1;
        Achievements.teamEvent(g,'challenges');
        if(enemy.kind==='treasure'){g.stats.kills++;Achievements.teamEvent(g,'kills');}
        awardRelic(g,true);
      }else notice(g,'挑战结束 · '+timedNames[enemy.kind]+'消散了');
      return;
    }
    if(source==='squad'){
      g.stats.kills++;
      Achievements.teamEvent(g,'kills');
      g.combo.count=(g.time<g.combo.until?g.combo.count:0)+1;
      g.combo.until=g.time+2.5;
    }
    if (enemy.kind === 'boss') {
      g.bossHazards=g.bossHazards.filter(h=>h.ownerId!==enemy.id);
      for(const z of g.zones)if(z.bossId===enemy.id){z.cancelled=true;z.delay=0;}
      enemy.cast=null;
      if(source==='squad'){g.stats.bosses++;Achievements.teamEvent(g,'boss',enemy.bossType);}
      const amount=(species.boss.xp+Math.floor(g.time/60)*40)/5;
      for(let i=0;i<5;i++)dropGem(g,enemy,amount,60,true);
      g.chests.push({x:enemy.x,y:enemy.y,r:18,seed:rand(0,tau),boss:true});
      notice(g,(bossNames[enemy.bossType]||'领主')+'已击败 · 领取金色宝箱，全队免费强化一次');
    } else dropGem(g, enemy, enemy.value);
  }

  function nearestHero(g, pos) {
    let best = null, distance = Infinity;
    for (const h of g.team) {
      if (h.hp <= 0) continue;
      const dx=h.x-pos.x,dy=h.y-pos.y,d=dx*dx+dy*dy;
      if (d < distance) { best = h; distance = d; }
    }
    return {hero:best,distance:Math.sqrt(distance)};
  }

  function addDecoy(g,owner,origin) {
    g.decoys=g.decoys.filter(d=>d.ownerId!==owner.id);
    g.decoys.push({id:++g.worldState.lastId,x:origin.x,y:origin.y,r:owner.r,
      ownerId:owner.id,until:g.time+3,isDecoy:true});
  }

  function enemyTarget(g,e) {
    let decoy=null,nearest=185*185;
    for(const d of g.decoys){
      const dx=d.x-e.x,dy=d.y-e.y,distance=dx*dx+dy*dy;
      if(distance<nearest){decoy=d;nearest=distance;}
    }
    return decoy?{hero:decoy,distance:Math.sqrt(nearest)}:nearestHero(g,e);
  }

  function moveEntity(g, e, ux, uy, speed, dt) {
    e.x = limit(e.x + ux * speed * dt, e.r, g.w - e.r);
    e.y = limit(e.y + uy * speed * dt, e.r, g.h - e.r);
  }

  // The guest can integrate this same movement rule on a disposable position.
  // Only moveHero, called by the host, awards distance or triggers relic effects.
  function advanceHero(g,a,mx,my,speed,dt,margin) {
    let vx=mx*speed,vy=my*speed;
    if(g.mapId==='frost'){
      MapThemes.glide(g,a,mx,my,speed,dt);
      vx=a.glideX;vy=a.glideY;
    }
    const oldX=a.x,oldY=a.y;
    a.x=limit(oldX+vx*dt,margin,g.w-margin);
    a.y=limit(oldY+vy*dt,margin,g.h-margin);
    if(g.mapId==='frost'){
      if(a.x===oldX)a.glideX=0;
      if(a.y===oldY)a.glideY=0;
      a.moving=Math.abs(a.x-oldX)+Math.abs(a.y-oldY)>.005;
    }
  }
  function moveHero(g,a,mx,my,speed,dt,margin) {
    const oldX=a.x,oldY=a.y;
    advanceHero(g,a,mx,my,speed,dt,margin);
    recordWalk(g,a,Math.hypot(a.x-oldX,a.y-oldY));
  }

  function down(a,g) {
    if(!a.downed) {
      Achievements.feats(a).downs++;
      a.downed=true;a.moving=false;a.glideX=a.glideY=0;
      a.rescuers=0;a.rescueProgress=0;a.reviveLeft=3;
    }
    if(g && !a.downAnnounced) {
      a.downAnnounced=true;
      notice(g,Identity.name(a,'法师')+'倒地 · 进入灵魂法阵救援');
    }
  }

  function updateRescue(g, dt) {
    // Revived actors start supporting other circles on the following simulation step.
    const standing = g.team.filter(h => h.hp > 0);
    for (const a of g.team) {
      if (a.hp > 0) continue;
      down(a,g);
      const helpers = standing.filter(h => gap(h, a) <= rescueRadius);
      a.rescuers = helpers.length;
      const contributors=a.rescueContributors||(a.rescueContributors=new Set());
      let effort=0;
      for(const h of helpers){
        effort+=(1+.15*(h.talents?.rescue||0))*(h.kind==='guard'?2:1);
        contributors.add(h);
      }
      a.rescueProgress = Math.min(1, a.rescueProgress + dt*effort/3);
      a.reviveLeft = Math.max(0, (1 - a.rescueProgress)*3);
      if (a.rescueProgress < 1-1e-9) continue;
      a.downed=false;a.downAnnounced=false;a.reviveLeft=0;a.rescueProgress=0;a.rescuers=0;
      a.hp = Math.ceil(a.maxHp*.5); a.invuln = 1.8;
      g.stats.rescues = (g.stats.rescues || 0) + 1;
      for(const h of contributors)if(g.team.includes(h))Expedition.recordRescue(g,h);
      contributors.clear();
      notice(g,helpers.map(h=>Identity.name(h,'队友')).join('、')+' 救起了 '+Identity.name(a,'法师'));
      Sound.play('chest');
    }
  }

  function steerTeam(g, dt) {
    if(g.online)return;
    const leader=g.team.find(a=>a.hp>0 && (a.human || !g.online && a.id===0)) || g.team.find(a=>a.hp>0);
    const souls = g.team.filter(a => a.hp <= 0);
    const portal = g.events.find(ev => ev.kind === 'extraction');
    for (let i=1;i<g.team.length;i++) {
      const h = g.team[i];
      if(h.hp<=0){down(h,g);continue;}
      const p=leader;
      if(!p){h.moving=false;continue;}
      const side = (i % 2 ? 1 : -1);
      let targetX=p.x+side*57,targetY=p.y+39;
      if(h===p){targetX=h.x;targetY=h.y;}
      const soul = souls.reduce((near, s) => (!near || gap(s,h) < gap(near,h)) ? s : near, null);
      const objective = soul || portal || g.events.find(ev =>
        (ev.kind === 'ritual' || ev.kind === 'escort') && gap(p,ev) < ev.r + 28);
      if (objective) {
        const angle = i * 2.4;
        targetX = objective.x + Math.cos(angle)*19;
        targetY = objective.y + Math.sin(angle)*19;
      }
      let ux = (targetX - h.x) / 57, uy = (targetY - h.y) / 57;
      const seek = Math.max(1, Math.hypot(ux, uy));
      ux /= seek; uy /= seek;
      for (const e of g.enemies) {
        if (e.hp <= 0 || e.kind === 'obelisk' || e.kind==='corrupt' || e.kind==='treasure') continue;
        const radius = 54 + e.r;
        const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy);
        if (d >= radius) continue;
        const a = d < 0.01 ? side : dx / d, b = d < 0.01 ? 0 : dy / d;
        const weight = (soul ? .75 : 2.6) * (1 - d / radius);
        ux += a * weight; uy += b * weight;
      }
      for (const z of g.zones) {
        if (!(z.delay > 0)) continue;
        if(!z.hostile && !g.friendlyFire)continue;
        const margin = z.r + h.r + 23;
        const dx = h.x - z.x, dy = h.y - z.y, d = Math.hypot(dx, dy);
        if (d >= margin) continue;
        const weight = 2.8 + 2 * (1 - d / margin);
        ux += (d < 0.01 ? side : dx / d) * weight;
        uy += (d < 0.01 ? 0 : dy / d) * weight;
      }
      if(g.mapId==='lava')for(const vent of g.mapHazards){
        const dx=h.x-vent.x,dy=h.y-vent.y,d=Math.hypot(dx,dy);
        if(d>=vent.r+22)continue;
        ux+=d>.01?dx/d*3:side*3;uy+=d>.01?dy/d*3:0;
      }
      const norm = Math.max(1, Math.hypot(ux, uy));
      const speed = walkSpeed(h,g) * (gap(h, objective || p) > 220 ? 1.2 : 0.96);
      h.moving = Math.hypot(ux, uy) > 0.12;
      moveHero(g,h,ux/norm,uy/norm,speed,dt,h.r);
    }
  }

  function fire(g, e, angle, speed, damage, size = 5) {
    g.shots.push({
      kind: 'hostile', hostile: true, color: e.kind === 'boss' ? '#ff6089' : '#ff837e',
      x: e.x + Math.cos(angle) * (e.r + 2), y: e.y + Math.sin(angle) * (e.r + 2),
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      r:size,life:5.2,dmg:damage*(withinAura(g,e,'fury')?1.25:1)
    });
  }

  function danger(g, pos, radius, delay, dmg) {
    const zone={
      kind: 'enemy', hostile: true, color: '#ff405f', x: pos.x, y: pos.y,
      r: radius, totalDelay: delay, delay, dmg
    };
    g.zones.push(zone);
    return zone;
  }
  function dischargeGolem(zone) {
    const e=zone.golem;
    if(!e || e.hp<=0 || e.fuseZone!==zone)return false;
    e.lootPaid=true;e.hp=0;e.fuseZone=null;
    return true;
  }

  function startPattern(g,boss,kind,angle,length,r,delay,duration){
    const h={id:++g.worldState.lastId,kind,ownerId:boss.id,x:boss.x,y:boss.y,angle,length,r,
      start:g.time,delay,duration,owner:boss,progress:0,victims:new Set()};
    g.bossHazards.push(h);
    return h;
  }

  function randomHero(g){
    const living=g.team.filter(a=>a.hp>0);
    return living[Math.floor(Math.random()*living.length)];
  }

  function charge(g,e){
    const hero=randomHero(g);
    if(!hero)return;
    const angle=Math.atan2(hero.y-e.y,hero.x-e.x),dx=Math.cos(angle),dy=Math.sin(angle);
    const wallX=dx>0?g.w-e.r-e.x:e.r-e.x,wallY=dy>0?g.h-e.r-e.y:e.r-e.y;
    const length=Math.max(0,Math.min(limit(gap(e,hero)+72,135,480),
      Math.abs(dx)>.0001?wallX/dx:Infinity,Math.abs(dy)>.0001?wallY/dy:Infinity));
    e.facing=angle;
    e.cast=startPattern(g,e,'charge',angle,length,28,.9,.48);
  }

  function throwClutch(g,e){
    const axis=rand(0,tau);
    for(let i=0;i<3;i++){
      const a=axis+tau*i/3,dist=rand(90,147);
      const egg=createEnemy(g,'shadowEgg',e);
      egg.hatchAt=g.time+3;
      egg.throwX=e.x;egg.throwY=e.y;
      egg.landX=limit(e.x+Math.cos(a)*dist,egg.r,g.w-egg.r);
      egg.landY=limit(e.y+Math.sin(a)*dist,egg.r,g.h-egg.r);
    }
  }

  function updateEgg(g,e){
    if(g.time>=e.hatchAt){
      const hound=createEnemy(g,'skitter',e);
      hound.attackCd=.4;
      e.lootPaid=true;e.hp=0;
      return;
    }
    const flight=limit((g.time-(e.hatchAt-3))/.42,0,1);
    if(flight<1||e.throwX!==null){
      const p=1-(1-flight)**2;
      e.x=e.throwX+(e.landX-e.throwX)*p;
      e.y=e.throwY+(e.landY-e.throwY)*p;
      if(flight===1)e.throwX=null;
    }
  }

  function bossAttack(g,e,dt){
    const hp=e.hp/e.maxHp;
    e.phase=hp<=.33?3:hp<=.5?2:1;
    if(e.bossType==='broodmother'&&!e.split&&hp<=.5){
      e.split=true;
      for(let i=0;i<2;i++){
        const angle=e.facing+(i===0?-1:1)*Math.PI/2;
        createEnemy(g,'broodMirror',{x:limit(e.x+Math.cos(angle)*40,24,g.w-24),
          y:limit(e.y+Math.sin(angle)*40,24,g.h-24)});
      }
      notice(g,'裂变母体分裂 · 两道镜像加入战斗');
    }
    if(e.stunUntil>g.time)return !!e.cast;
    if(e.bossType==='arbiter'){
      e.meteorCd-=dt;
      if(e.meteorCd<=0){
        const hero=randomHero(g);
        if(hero){
          const seal=danger(g,hero,60,1.15,e.dmg*1.12);
          seal.bossId=e.id;
          notice(g,Identity.name(hero,'法师')+' 被裁决者点名 · 避开陨石');
        }
        e.meteorCd=5.4-e.phase*.35;
      }
    }
    if(e.cast)return true;
    e.attackCd-=dt;
    if(e.attackCd>0)return false;
    if(e.bossType==='broodmother'){
      throwClutch(g,e);
      e.attackCd=8.7-e.phase*.75;
    }else if(e.bossType==='charger'){
      charge(g,e);
      e.attackCd=4.2-e.phase*.45;
    }else{
      const hero=randomHero(g);
      if(hero)e.cast=startPattern(g,e,'rays',Math.atan2(hero.y-e.y,hero.x-e.x),730,6,1,4);
      e.attackCd=3.9-e.phase*.38;
    }
    return !!e.cast;
  }

  function rayAngle(h,t){
    return h.angle+.42*limit(t-h.start-h.delay,0,h.duration);
  }

  function updatePatterns(g){
    for(let i=g.bossHazards.length-1;i>=0;i--){
      const h=g.bossHazards[i],e=h.owner;
      if(e.id!==h.ownerId||e.hp<=0){g.bossHazards.splice(i,1);continue;}
      const elapsed=g.time-h.start-h.delay;
      if(elapsed<0)continue;
      const p=limit(elapsed/h.duration,0,1);
      const angle=h.kind==='rays'?rayAngle(h,g.time):h.angle;
      const cx=Math.cos(angle),cy=Math.sin(angle);
      if(h.kind==='charge'){
        e.x=h.x+cx*h.length*p;e.y=h.y+cy*h.length*p;e.facing=h.angle;
      }
      for(const actor of g.team){
        if(actor.hp<=0||h.victims.has(actor))continue;
        const dx=actor.x-h.x,dy=actor.y-h.y;
        let amount=0;
        if(h.kind==='charge'){
          const along=dx*cx+dy*cy;
          if(Math.abs(dx*cy-dy*cx)<=h.r+actor.r&&along>=h.length*h.progress-actor.r&&along<=h.length*p+actor.r)
            amount=e.dmg*1.45;
        }else if(h.kind==='shock'){
          const dist=Math.hypot(dx,dy);
          if(dist>=h.r*h.progress-7-actor.r&&dist<=h.r*p+7+actor.r)amount=e.dmg*.83;
        }else{
          const along=Math.abs(dx*cx+dy*cy),across=Math.abs(dx*cy-dy*cx);
          if(Math.min(along,across)<=h.r+actor.r&&Math.max(along,across)<=h.length+actor.r)amount=e.dmg*.64;
        }
        if(amount>0){
          if(h.kind!=='rays')h.victims.add(actor);
          Combat.hurt(g,actor,amount*(e.aura==='fury'?1.25:1),e.x,e.y,false);
        }
      }
      h.progress=p;
      if(p>=1){
        if(e.cast===h)e.cast=null;
        g.bossHazards.splice(i,1);
        if(h.kind==='charge'){
          startPattern(g,e,'shock',0,0,107,0,.55);
          g.shake=Math.max(g.shake,4);
          Sound.play('meteor',.65);
        }
      }
    }
  }

  function flee(g,e,dt) {
    const {hero}=nearestHero(g,e);
    if(!hero)return;
    if(g.time>=(e.turnAt||0)){
      let best=-Infinity,heading=e.facing;
      const away=Math.atan2(e.y-hero.y,e.x-hero.x);
      for(let i=0;i<12;i++){
        const angle=away+i*tau/12;
        const x=limit(e.x+Math.cos(angle)*155,e.r,g.w-e.r);
        const y=limit(e.y+Math.sin(angle)*155,e.r,g.h-e.r);
        const clearance=Math.min(x,g.w-x,y,g.h-y,85);
        const score=Math.hypot(x-hero.x,y-hero.y)+.48*clearance+
          .85*Math.hypot(x-e.x,y-e.y)+15*Math.cos(angle-e.facing);
        if(score>best){best=score;heading=angle;}
      }
      e.facing=heading;e.turnAt=g.time+.46;
    }
    moveEntity(g,e,Math.cos(e.facing),Math.sin(e.facing),e.speed*chilledSpeed(g,e),dt);
  }

  function chilledSpeed(g,e){
    return e.slow>0?(g.mapId==='frost'?.34:.48):1;
  }

  function moveEnemies(g, dt) {
    const speedMultiplier=g.abyss?.affix==='siphon'?1.3:1;
    // Reuse buckets. Only cells occupied in the previous frame need clearing.
    const s=g.worldState, cells=s.cells, used=s.usedCells,cellSize=46,cols=Math.ceil(g.w/cellSize)+2;
    for(const id of used)cells[id].length=0;
    used.length=0;
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      const id=Math.floor(e.x/cellSize)+1+(Math.floor(e.y/cellSize)+1)*cols;
      const bucket=cells[id]||(cells[id]=[]);
      if(!bucket.length)used.push(id);
      bucket.push(e);
    }
    for (const e of g.enemies) {
      e.slow = Math.max(0, e.slow - dt);
      if (e.hp <= 0 || e.kind === 'obelisk' || e.kind==='corrupt') continue;
      if(e.kind==='shadowEgg'){updateEgg(g,e);continue;}
      if(e.kind==='boss'&&bossAttack(g,e,dt))continue;
      if(e.fuseZone){
        e.fuse=e.fuseZone.delay;
        e.fuseZone.x=e.x;e.fuseZone.y=e.y;
        continue;
      }
      if (e.stunUntil > g.time) continue;
      if(e.kind==='treasure'){flee(g,e,dt);continue;}
      const { hero: h, distance } = enemyTarget(g, e);
      if (!h) continue;
      const angle = Math.atan2(h.y - e.y, h.x - e.x);
      if(e.kind==='shield'){
        const delta=Math.atan2(Math.sin(angle-e.facing),Math.cos(angle-e.facing));
        e.facing+=limit(delta,-dt*1.3,dt*1.3);
      }else e.facing=angle;
      let ux=Math.cos(e.facing),uy=Math.sin(e.facing);
      e.hitCd = Math.max(0, e.hitCd - dt);
      if(e.kind==='brute' && distance<=77){
        e.fuse=.9;
        e.fuseZone=danger(g,e,94,e.fuse,e.dmg*(withinAura(g,e,'fury')?1.25:1));
        e.fuseZone.golem=e;
        continue;
      }
      if (e.kind!=='brute' && distance<=e.r+h.r+3 && !e.hitCd) {
        if(!h.isDecoy)Combat.hurt(g,h,e.dmg*(withinAura(g,e,'fury')?1.25:1),e.x,e.y,false);
        e.hitCd = 0.95;
      }
      if (e.kind === 'boss') {
        if (distance < 135) { ux *= 0.25; uy *= 0.25; }
      } else if(e.kind==='broodMirror'){
        e.attackCd-=dt;
        if(e.attackCd<=0&&distance<360){
          fire(g,e,angle,165,e.dmg*.78);
          e.attackCd=2.5;
        }
      } else if (e.kind === 'wisp') {
        const approach = limit((distance - 148) / 44, -0.85, 1);
        const strafe = Math.sin(g.time * 1.4 + e.seed) * 0.42;
        ux = Math.cos(angle) * approach - Math.sin(angle) * strafe;
        uy = Math.sin(angle) * approach + Math.cos(angle) * strafe;
        e.attackCd -= dt;
        if (e.attackCd <= 0 && distance < 395) {
          fire(g, e, angle, 139, e.dmg);
          e.attackCd = rand(2.3, 3.3);
        }
      } else if (e.kind === 'skitter') {
        const strafe = Math.sin(e.seed + g.time * 3.2) * 0.3;
        ux -= Math.sin(angle) * strafe; uy += Math.cos(angle) * strafe;
      }
      if(h.isDecoy && distance<=e.r+h.r){ux=0;uy=0;}
      const cx = Math.floor(e.x / cellSize), cy = Math.floor(e.y / cellSize);
      for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
        const near=cells[x+1+(y+1)*cols];
        if (!near) continue;
        for (const other of near) {
          if (e.id === other.id || other.hp <= 0) continue;
          const dx=e.x-other.x,dy=e.y-other.y,d2=dx*dx+dy*dy;
          const min = (e.r + other.r) * 0.93;
          if(d2>=min*min || d2<.000001)continue;
          const d=Math.sqrt(d2);
          const force = (1 - d / min) * (e.kind === 'boss' ? 0.32 : 1.4);
          ux += dx / d * force; uy += dy / d * force;
        }
      }
      const norm = Math.max(1, Math.hypot(ux, uy));
      const haste=withinAura(g,e,'haste')?1.22:1;
      moveEntity(g,e,ux/norm,uy/norm,e.speed*speedMultiplier*haste*chilledSpeed(g,e),dt);
    }
    for(let i=s.bosses.length-1;i>=0;i--)if(s.bosses[i].hp<=0)s.bosses.splice(i,1);
    let kept=0;
    for(const e of g.enemies) {
      if(e.hp>0)g.enemies[kept++]=e;
      else if(e.directed && s.enemyPool.length<320)s.enemyPool.push(e);
    }
    g.enemies.length=kept;
  }

  function updateEvents(g, dt) {
    for (const ev of g.events) {
      ev.elapsed += dt;
      if (ev.kind === 'extraction') continue;
      if(Object.hasOwn(timedNames,ev.kind)){
        const target=ev.enemy;
        ev.x=target.x;ev.y=target.y;
        ev.progress=limit(1-target.hp/target.maxHp,0,1);
        if(g.time>=ev.deadline){
          ev.done=true;target.lootPaid=true;target.hp=0;
          notice(g,ev.kind==='treasure'?'挑战超时 · 黄金宝藏怪逃走了':'挑战超时 · 腐化方尖碑消散了');
        }
        continue;
      }
      if (ev.kind === 'obelisk') {
        ev.progress = limit(1 - ev.enemy.hp / ev.enemy.maxHp, 0, 1);
        continue;
      }
      let members = 0;
      for (const h of g.team) if (h.hp > 0 && gap(h, ev) <= ev.r) members++;
      ev.members = members;
      if (ev.kind === 'escort') {
        if (!members) continue;
        const dx = ev.goalX - ev.x, dy = ev.goalY - ev.y;
        const distance = Math.hypot(dx,dy);
        const stride = Math.min(distance, 42*(1+.25*(members-1))*dt);
        if (distance > 0) { ev.x += dx/distance*stride; ev.y += dy/distance*stride; }
        ev.progress = 1 - (distance-stride)/Math.max(1,ev.routeLength);
      } else ev.progress = Math.min(1, ev.progress + members * dt / 12);
      if (ev.progress >= 1) {
        ev.done = true;
        if (ev.kind === 'escort') g.stats.escorts = (g.stats.escorts || 0) + 1;
        g.chests.push({ x: ev.x, y: ev.y, r: 18, seed: rand(0, tau), shownAt: g.time });
        toast(ev.kind === 'escort' ? '护送完成 · 能量球已送达，宝箱可领取' : '净化完成 · 靠近宝箱领取奖励');
        Sound.play('level');
      }
    }
    g.events = g.events.filter(ev => !ev.done);
    for (const chest of g.chests) {
      if (chest.shownAt !== undefined && g.time - chest.shownAt < 0.9) continue;
      if (nearestHero(g, chest).distance > 39) continue;
      chest.claimed = true;
      if(chest.boss){
        g.freePicks++;
        notice(g,'领主宝箱开启 · 全队各获一次免费三选一');
      }else{
        const amount=110+12*Math.min(g.threatLevel,24);
        const gained=addXP(g,amount);
        toast('宝箱开启 · '+((g.heat&Heat.noHeal)?'':'全队恢复　')+'经验 +'+gained);
      }
      if(!(g.heat&Heat.noHeal)){
        for (const h of g.team) if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + (chest.boss ? 32 : 20));
      }
      Sound.play('chest');
    }
    g.chests = g.chests.filter(chest => !chest.claimed);
  }

  function collectGems(g, dt) {
    while(g.gems.length>80)mergeGems(g);
    const scholar=g.team.some(h=>h.kind==='storm');
    const radius=g.magnetRadius*(scholar?1.5:1)*(g.abyss?.affix==='siphon'?2:1);
    let collected = false;
    for (const gem of g.gems) {
      gem.age += dt;
      const { hero, distance } = nearestHero(g, gem);
      if (!hero) continue;
      if (distance <= hero.r + 9) {
        addXP(g, gem.value);
        gem.claimed = true;
        collected = true;
        continue;
      }
      if (distance < radius || gem.chasing) {
        gem.chasing = true;
        const travel = Math.min(distance, (245 + 120 * (1 - Math.min(1, distance / radius))) * dt);
        gem.x += (hero.x - gem.x) / distance * travel;
        gem.y += (hero.y - gem.y) / distance * travel;
      }
    }
    if(collected){
      let kept=0;
      for(const gem of g.gems){
        if(gem.claimed)g.worldState.gemPool.push(gem);
        else g.gems[kept++]=gem;
      }
      g.gems.length=kept;
      Sound.play('gem');
    }
  }

  function postCombat(g, dt) {
    updateRescue(g, dt);
    const portal = g.events.find(ev => ev.kind === 'extraction');
    if (!portal || g.extracted) return;
    portal.members = g.team.filter(h => h.hp > 0 && gap(h,portal) <= portal.r).length;
    portal.held = portal.members === g.team.length ? Math.min(20,portal.held+dt) : 0;
    portal.progress = portal.held/20;
    if (portal.held >= 20-1e-9) {
      portal.progress = 1;
      g.extracted = true;
      Achievements.teamEvent(g,'escaped');
      Sound.play('level');
    }
  }

  function tick(g, dt, deferCoop=false) {
    Expedition.tick(g,dt);
    if(g.decoys.length)g.decoys=g.decoys.filter(d=>d.until>g.time&&g.team.some(a=>a.id===d.ownerId));
    if(g.abyss)Abyss.tick(g,dt);
    if(g.combo.count && g.time>=g.combo.until)g.combo.count=0;
    spawnWaves(g, dt);
    openExtraction(g);
    steerTeam(g, dt);
    moveEnemies(g, dt);
    if(g.bossHazards.length)updatePatterns(g);
    if(g.mapId==='lava')MapThemes.tickLava(g);
    updateEvents(g, dt);
    collectGems(g, dt);
    if (!deferCoop) postCombat(g,dt);
  }
  return {init,tick,postCombat,down,walkSpeed,moveHero,advanceHero,recordWalk,prepareHero,addDecoy,rescueRadius,kill,addXP,rebalance,syncDirector:rebalance,
    incomingDamageMultiplier,dischargeGolem,nextLevelXp,auraNames,bossNames,rayAngle,relicInfo:name=>relics[name]||rareRelics[name]||''};
})();

const Sim = (() => {
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const paletteIds = ['missile','lightning','meteor','ice','laser','nova','blade','poison','radiant','totem'];
  const vector = (x, y) => {
    x = Number.isFinite(x) ? x : 0;
    y = Number.isFinite(y) ? y : 0;
    const magnitude = Math.max(1, Math.hypot(x, y));
    return {x:x / magnitude, y:y / magnitude};
  };

  function setHuman(g, actor, profile, changeClass=false) {
    if(!actor)return;
    const wasHuman=actor.human;
    actor.human=Boolean(profile);
    if(wasHuman!==actor.human) {
      actor.auto=true;
      actor.aim={x:actor.x+Math.cos(actor.facing || 0)*160,y:actor.y+Math.sin(actor.facing || 0)*160};
      actor.moving=false;
    }
    if(!profile)return;
    actor.nickname=profile.nickname||'奥术师';
    actor.titleId=Identity.titleId(profile.titleId);
    if(changeClass)Combat.changeKind(actor,profile.kind);
    if(changeClass && g.worldState)World.prepareHero(g,actor);
    if(profile.palette) {
      const colors={};
      for(const id of paletteIds) {
        const value=profile.palette[id];
        if(typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value)) colors[id]=value.toLowerCase();
      }
      if(actor.spells?.blade && actor.palette?.blade!==colors.blade)delete actor.spells.blade.bladeSpec;
      actor.palette=colors;
    }
  }

  function control(g, a, input, dt) {
    if(!a || !Number.isFinite(dt) || dt<0)return;
    const soloLeader=!g.online && a.id===0;
    const move=vector(input?.x, input?.y);
    a.dashCooldown=Math.max(0,(a.dashCooldown ?? (soloLeader?g.dashCooldown:0) ?? 0)-dt);
    a.ultCooldown=Math.max(0,(a.ultCooldown || 0)-dt);
    a.moving=a.hp>0 && (move.x!==0 || move.y!==0);
    if(a.moving)a.lastMove=move;
    if(a.moving||(a.hp>0&&g.mapId==='frost'&&(a.glideX||a.glideY)))
      World.moveHero(g,a,move.x,move.y,World.walkSpeed(a,g),dt,22);
    a.auto=input?.auto!==false;
    if(Number.isFinite(input?.aimX) && Number.isFinite(input?.aimY))
      a.aim={x:clamp(input.aimX,0,g.w), y:clamp(input.aimY,0,g.h)};
    else if(!a.aim)
      a.aim={x:a.x+Math.cos(a.facing || 0)*160,y:a.y+Math.sin(a.facing || 0)*160};
    if(soloLeader) {
      g.dashCooldown=a.dashCooldown;
      g.lastMove=a.lastMove || g.lastMove;
      g.aim=a.aim;
      g.auto=a.auto;
    }
  }

  function blink(g,a,move) {
    if(g.mode!=='game' || !a || a.hp<=0 || (a.dashCooldown||0)>0 ||
      (!g.online && a.id===0 && g.dashCooldown>0))return false;
    const at={x:a.x,y:a.y};
    let dx=move?.x || 0,dy=move?.y || 0;
    if(!dx && !dy) {
      const manual=g.online?!a.auto:!g.auto;
      const aim=g.online?a.aim:g.aim;
      if(manual && aim){dx=aim.x-a.x;dy=aim.y-a.y;}
      if(!dx && !dy){
        const dir=a.lastMove || (a.id===0?g.lastMove:null);
        dx=dir?.x ?? Math.cos(a.facing || 0);
        dy=dir?.y ?? Math.sin(a.facing || 0);
      }
    }
    const len=Math.hypot(dx,dy);
    if(!Number.isFinite(len)||!len)return false;
    a.x=clamp(a.x+138*dx/len,22,g.w-22);
    a.y=clamp(a.y+138*dy/len,22,g.h-22);
    a.blinkRevision=(a.blinkRevision||0)+1;
    a.glideX=a.glideY=0;
    a.invuln=Math.max(a.invuln || 0,.48);
    a.facing=Math.atan2(dy,dx);
    a.dashCooldown=a.kind==='arcane'?2.4:4;
    if(a.kind==='arcane')World.addDecoy(g,a,at);
    if(a.id===0)g.dashCooldown=a.dashCooldown;
    g.shake=Math.max(g.shake,3);
    g.blinks.push({x:at.x,y:at.y,toX:a.x,toY:a.y,life:.34,color:Combat.colorFor(a,'nova')});
    Combat.nova(g,a,at.x,at.y);
    Sound.play('blink');
    return true;
  }

  function ultimate(g,a) {
    if(g.mode!=='game' || !a || a.hp<=0 || a.ultCooldown>0)return false;
    // The warning stays at the caster's original position, leaving a window to step clear.
    Combat.nova(g,a,a.x,a.y,true);
    a.ultCooldown=12;
    Sound.play('select');
    return true;
  }
  function wiped(g) {
    return !g.team.some(a=>a.hp>0);
  }
  return {setHuman,control,blink,ultimate,wiped};
})();
