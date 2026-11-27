// Only presentation data crosses the wire. Collision bodies, AI targets, spell owners
// and damage callbacks stay on the host; several of them form circular references.
const Snapshots = (() => {
  const kinds = ['shade','skitter','brute','wisp','boss','obelisk','fire','storm','arcane',
    'meteor','lightning','nova','enemy','abyssMeteor','overload','missile','shard',
    'hostile','ash','ring','bolt','laser','ritual','extraction','escort','shield','ice','blade','poison',
    'radiant','totem','orb','novaWave','melt','superconduct','detonate','singularity','plagueArc','collapse',
    'guard','corrupt','treasure','shadowEgg','broodMirror','charge','shock','rays'];
  const kindCode = new Map(kinds.map((k,i)=>[k,i+1]));
  const spellIds = ['missile','nova','ice','lightning','meteor','blade','laser','poison','radiant','totem'];
  const paletteIds = spellIds;
  const enchantIds = ['multi','burn','cold','giant','split','mastery'];
  const talentIds = ['move','rescue','spell','resist','gambit'];
  const bossTypes = ['charger','broodmother','arbiter'];
  const reactionIds = ['melt','superconduct','overload','detonate','singularity','plagueArc'];
  const auras = ['haste','ward','fury'];
  const relicNames = ['余烬之心','霜月棱镜','风暴羽印','玻璃大炮','静电跑鞋'];
  const modes = ['game','level','pause','over','menu'];
  const mapIds = ['forest','lava','frost'];
  const affixes = ['frenzy','meteor','siphon'];
  const stats = ['damage','friendly','kills','bosses','friendlyHits','reactions','rescues','escorts','challenges'];
  const metrics = ['damage','reactions','rescues','distance'];
  const casterKinds = new Set(['fire','storm','arcane','guard']);
  const soundNames = ['missile','lightning','meteor','ice','laser','level','hit','gem',
    'blink','select','boss','chest','defeat','nova','start','superconduct','blackhole','overload'];

  const schemas = {
    team: 'x y kind hp maxHp facing moving human invuln reviveLeft dashCooldown ultCooldown auto palette spells lastMove aim downed talents rescueProgress rescuers callout calloutUntil nickname participantId shield shieldUntil metrics',
    enemies: 'x y kind hp maxHp r facing seed phase hitFlash slow stunUntil elementMask fuse aura',
    shots: 'x y vx vy r color kind hostile',
    gems: 'x y value seed crystal',
    zones: 'x y r kind delay totalDelay color warningColor hostile seed',
    events: 'x y r kind progress members goalX goalY deadline targetId',
    decoys: 'x y ownerId until',
    mapHazards: 'x y r start',
    bossHazards: 'x y r kind ownerId angle length start delay duration',
    chests: 'x y r boss',
    scorches: 'x y r kind life seed color maxLife',
    beamFx: 'x y kind color life maxLife ex ey width r seed',
    fx: 'x y vx vy r color life maxLife',
    texts: 'x y text color life big',
    blinks: 'x y toX toY life color',
    fields: 'x y kind start duration r colors'
  };
  schemas.team+=' moveStamp blinkRevision speed glideX glideY';
  schemas.team += ' dropUntil dropX dropY';
  schemas.team += ' feats';
  schemas.team += ' hurtRevision';
  schemas.team += ' titleId';
  for (const key of Object.keys(schemas)) schemas[key] = schemas[key].split(' ');
  const groups = Object.keys(schemas);
  const decorativeCaps = {fx:40, texts:32, beamFx:70};
  const hardLimits = {team:4,enemies:540,shots:2400,gems:280,zones:1800,events:1200,
    chests:1200,decoys:32,mapHazards:8,bossHazards:256,scorches:120,beamFx:160,fx:400,texts:90,blinks:90,fields:200};
  const bools = new Set(['moving','human','auto','downed','big','boss','hostile','crystal']);
  const ms = new Set(['start','duration','life','maxLife','totalDelay','delay','dashCooldown',
    'ultCooldown','reviveLeft','invuln','stunUntil','slow','hitFlash','calloutUntil','until','deadline','shieldUntil','dropUntil']);
  const geometries = new Set(['r','width','x','y','ex','ey','toX','toY','goalX','goalY','dropX','dropY','length']);
  const stringColors = new Set(['color','warningColor']);
  const movingGroups = new Set(['team','enemies','shots','gems','fx','texts','events']);
  const blendFields = {team:['facing','dashCooldown','ultCooldown','reviveLeft','invuln','rescueProgress'],
    enemies:['facing','hitFlash'],zones:['delay'],fx:['life'],texts:['life'],
    scorches:['life'],beamFx:['life'],events:['progress'],blinks:['life']};
  const tweenGroups=groups.filter(group=>movingGroups.has(group)||blendFields[group]);
  const noFields=[];
  const worlds = new WeakMap();
  let nextRun = 0, hostRun = null, frames = [], lastPlayback = -Infinity;
  let liveBuffers=[{},{}], nextBuffer=0;
  let movement=null;

  function int(v, scale=1) { return Number.isFinite(v) ? Math.round(v*scale) : 0; }
  function positiveInt(v) { return Math.max(0, int(v)); }
  function strip(v,n) { return typeof v==='string'?v.replace(/[<>]/g,'').slice(0,n):''; }
  function rematchState(data){
    if(!data||!Number.isSafeInteger(data.revision)||data.revision<0||
        !Array.isArray(data.players)||data.players.length>4||!Array.isArray(data.ready))return null;
    const players=[],slots=new Set();
    for(const p of data.players){
      if(!p||!Number.isInteger(p.slot)||p.slot<0||p.slot>3||slots.has(p.slot)||!casterKinds.has(p.kind))return null;
      players.push({slot:p.slot,nickname:strip(p.nickname,32),kind:p.kind,titleId:Identity.titleId(p.titleId)});slots.add(p.slot);
    }
    return {revision:data.revision,players,ready:[...new Set(data.ready.filter(s=>slots.has(s)))]};
  }
  function codifyColor(v) {
    if(typeof v!=='string')return 0;
    const hex=v.toLowerCase();
    if(/^#[0-9a-f]{6}$/.test(hex))return parseInt(hex.slice(1),16)+1;
    if(/^#[0-9a-f]{3}$/.test(hex))return parseInt(hex.slice(1).split('').map(c=>c+c).join(''),16)+1;
    return 0;
  }
  function colorString(n) {
    return Number.isInteger(n)&&n>0&&n<=16777216?'#'+(n-1).toString(16).padStart(6,'0'):undefined;
  }
  function labelRank(text,big){
    if(typeof text!=='string')return 0;
    if(text.startsWith('友伤')||text[0]==='−'||text[0]==='+'||text[0]==='＋')return 2;
    if(big)return text[0]==='✦'?1:2;
    return 0;
  }
  function limitLabels(items,limit,wire){
    if(items.length<=limit)return items;
    // Preserve notices and healing ahead of ordinary damage bursts. Within
    // each priority select the latest labels, then restore original draw order.
    const picked=[];
    for(let priority=2;priority>=0&&picked.length<limit;priority--){
      for(let i=items.length-1;i>=0&&picked.length<limit;i--){
        const v=items[i];
        if((wire?labelRank(v?.[3],v?.[6]):labelRank(v?.text,v?.big))===priority)picked.push(i);
      }
    }
    return picked.sort((a,b)=>a-b).map(i=>items[i]);
  }
  function compact(row) {
    while(row.length && row[row.length-1]===0)row.pop();
    return row;
  }
  function buildRows(book) {
    return spellIds.flatMap((id,index)=>{
      const s=book?.[id];
      return s?[compact([index,positiveInt(s.level),...enchantIds.map(k=>positiveInt(s.en?.[k])),s.evolved?1:0])]:[];
    });
  }
  function readBuild(rows) {
    const book={};
    if(!Array.isArray(rows))return book;
    for(const r of rows.slice(0,4)){
      if(!Array.isArray(r)||!Number.isInteger(r[0])||!spellIds[r[0]])continue;
      const en={};
      enchantIds.forEach((key,i)=>{if(r[i+2]>0)en[key]=positiveInt(r[i+2]);});
      book[spellIds[r[0]]]={level:Math.max(1,positiveInt(r[1])),en,evolved:r[2+enchantIds.length]===1};
    }
    return book;
  }
  function encode(field,v,colors,final=false){
    if(field==='feats')return v?compact([v.kills,v.downs,v.bossMask,v.drives,v.challenges,v.lowExit?2:v.escaped,v.cleanCharger].map(positiveInt)):0;
    if(field==='titleId')return Identity.titleId(v)||0;
    if(bools.has(field))return v?1:0;
    if(ms.has(field))return int(v,1000);
    if(geometries.has(field))return int(v,4);
    if(stringColors.has(field))return colors.add(v);
    if(field==='kind')return kindCode.get(v)||0;
    if(field==='metrics'){
      if(!v)return 0;
      const values=metrics.map(k=>int(v[k],100));
      if(final&&v.damageBySource)for(const id of Expedition.damageIds)values.push(positiveInt(v.damageBySource[id]));
      return compact(values);
    }
    if(field==='shield')return int(v,100);
    if(field==='speed'||field==='glideX'||field==='glideY')return int(v,100);
    if(field==='nickname')return Array.from(strip(v,32)).slice(0,12).join('');
    if(field==='facing'||field==='seed')return int(v,100);
    if(field==='angle')return int(v,1000);
    if(field==='progress'||field==='rescueProgress')return int(v,1000);
    if(field==='talents')return v?compact(talentIds.map(k=>Math.min(k==='gambit'?3:5,positiveInt(v[k])))) : 0;
    if(field==='spells')return buildRows(v);
    if(field==='text')return strip(String(v??''),40);
    if(field==='palette')return v?compact(paletteIds.map(k=>colors.add(v[k]))):0;
    if(field==='colors')return Array.isArray(v)?v.slice(0,2).map(colors.add):0;
    if(field==='lastMove')return v?[int(v.x,127),int(v.y,127)]:0;
    if(field==='aim')return v?[int(v.x),int(v.y)]:0;
    return int(v);
  }
  function decode(field,v,colors){
    if(field==='feats')return {kills:positiveInt(v?.[0]),downs:positiveInt(v?.[1]),bossMask:positiveInt(v?.[2])&7,
      drives:positiveInt(v?.[3]),challenges:positiveInt(v?.[4]),escaped:v?.[5]===1||v?.[5]===2?1:0,lowExit:v?.[5]===2?1:0,cleanCharger:v?.[6]===1?1:0};
    if(field==='titleId')return Identity.titleId(v);
    if(bools.has(field))return !!v;
    if(ms.has(field))return int(v)/1000;
    if(geometries.has(field))return int(v)/4;
    if(stringColors.has(field))return colors[positiveInt(v)];
    if(field==='kind')return kinds[int(v)-1]||'shade';
    if(field==='metrics'){
      const result=Object.fromEntries(metrics.map((k,i)=>[k,positiveInt(v?.[i])/100]));
      if(Array.isArray(v)&&v.length>metrics.length){
        result.damageBySource={};
        Expedition.damageIds.forEach((id,i)=>{
          const value=v[metrics.length+i];
          if(Number.isSafeInteger(value)&&value>0)result.damageBySource[id]=value;
        });
      }
      return result;
    }
    if(field==='shield')return positiveInt(v)/100;
    if(field==='speed'||field==='glideX'||field==='glideY')return int(v)/100;
    if(field==='nickname')return Array.from(strip(v,32)).slice(0,12).join('');
    if(field==='facing'||field==='seed')return int(v)/100;
    if(field==='angle')return int(v)/1000;
    if(field==='progress'||field==='rescueProgress')return Math.max(0,Math.min(1,int(v)/1000));
    if(field==='talents')return Object.fromEntries(talentIds.map((k,i)=>[k,Math.min(k==='gambit'?3:5,positiveInt(v?.[i]))]));
    if(field==='spells')return readBuild(v);
    if(field==='text')return strip(v,40);
    if(field==='palette'){
      if(!Array.isArray(v))return undefined;
      return Object.fromEntries(paletteIds.map((k,i)=>[k,colors[v[i]]]).filter(entry=>entry[1]));
    }
    if(field==='colors')return [colors[v?.[0]]||'#eac5ff',colors[v?.[1]]||'#cd9eff'];
    if(field==='lastMove')return {x:int(v?.[0])/127,y:int(v?.[1])/127};
    if(field==='aim')return {x:int(v?.[0]),y:int(v?.[1])};
    return int(v);
  }
  function pack(g,returningActor=null,returningSlot=-1) {
    let writer=worlds.get(g);
    if(!writer){
      writer={seq:0,ids:new WeakMap(),nextId:0,run:g.runId??++nextRun};
      worlds.set(g,writer);
    }
    const map=new Map(), colorTable=[];
    const colors={add(value){
      if(!value)return 0;
      if(map.has(value))return map.get(value);
      const rgb=codifyColor(value);
      if(!rgb)return 0;
      colorTable.push(rgb);
      map.set(value,colorTable.length);
      return colorTable.length;
    }};
    const rows={},final=g.mode==='over';
    for(const group of groups){
      let source=(group==='fields'?g.reactionState?.effects:g[group])||[];
      // A reconnect after the podium opened may be assigned a different seat.
      // Only its private final frame needs the archived participant and loadout.
      if(final&&group==='team'&&returningActor&&returningSlot>0){
        source=source.filter(a=>a.id!==returningSlot&&a!==returningActor);
        source=[...source,{...returningActor,id:returningSlot}];
      }
      const cap=decorativeCaps[group]||hardLimits[group];
      if(group==='texts')source=limitLabels(source,cap,false);
      rows[group]=[];
      for(let i=Math.max(0,source.length-cap);i<source.length;i++){
        const obj=source[i];
        let id=obj.id;
        if(!Number.isSafeInteger(id)){
          id=writer.ids.get(obj);
          if(id===undefined){id=-(++writer.nextId);writer.ids.set(obj,id);}
        }
        // Monsters are the largest group. Pack the hot row directly, omitting
        // equal HP and inactive effects so dense waves fit in a single update.
        if(group==='enemies'){
          const hp=obj.hp>0?Math.max(1,int(obj.hp)):0, maxHp=int(obj.maxHp);
          rows.enemies.push(compact([id,int(obj.x,4),int(obj.y,4),kindCode.get(obj.kind),hp,maxHp===hp?0:maxHp,
            int(obj.r),int(obj.facing,100),int(obj.seed,20),Math.max(0,int(obj.phase)-1),int(obj.hitFlash,100),
            int(obj.slow,100),int(obj.stunUntil,100),int(obj.elementMask)&63,
            Number.isFinite(obj.fuse)&&obj.fuse>=0?1+int(obj.fuse,100):0,auras.indexOf(obj.aura)+1,
            Math.max(0,int(obj.hpBarUntil-g.time,1000)),obj.bossType?bossTypes.indexOf(obj.bossType)+1:0,
            obj.hatchAt?int(obj.hatchAt,1000):0]));
          continue;
        }
        const row=[id];
        for(const key of schemas[group])row.push(encode(key,obj[key],colors,final));
        rows[group].push(compact(row));
      }
    }
    const state=g.reactionState,a=g.abyss;
    const relics=relicNames.map(()=>0);
    for(const name of g.relics||[]){const i=relicNames.indexOf(name);if(i>=0)relics[i]++;}
    const audio=(g.netAudio||[]).slice(-20).filter(e=>g.time-e.time<.8);
    const notices=(g.notices||[]).filter(e=>e.time>=g.time-6).slice(-4);
    // Rounding up can put only the guest past a whole-second score or 30-second shard threshold.
    return {v:6,run:g.runId??writer.run,seq:++writer.seq,t:Math.floor(g.time*1000),mode:g.mode,
      map:[Math.max(0,mapIds.indexOf(g.mapId)),g.mapSeed>>>0],heat:Heat.normalize(g.heat),
      rematch:g.mode==='over'?g.rematch:null,
      key:g.rewardKey||'',end:g.outcome||'',extracted:g.extracted?1:0,
      fire:g.friendlyFire===true?1:0,threat:Math.max(1,int(g.threatLevel)),reward:g.upgradeSource==='boss'?1:0,
      notices:notices.map(e=>[positiveInt(e.id),int(e.time,1000),strip(e.text,84)]),
      dim:[int(g.w),int(g.h)],xp:[g.level,int(g.xp),g.need],variant:g.variant==='abyss'?1:0,
      ff:int(g.ff,1000),shake:int(g.shake,10),dash:int(g.dashCooldown,1000),base:positiveInt(g.startBest),
      combo:[positiveInt(g.combo?.count),int(g.combo?.until,1000)],
      abyss:a?[a.wave,affixes.indexOf(a.affix),int(a.startedAt,1000),int(a.castBonusTime,1000)]:null,
      stats:stats.map(k=>int(g.stats?.[k])),relics,
      drive:[int(g.overdrive?.charge,1000),int(g.overdrive?.until,1000),positiveInt(g.overdrive?.activations),
        int(g.overdriveCastTime,1000)],
      awards:g.mode==='over'?(g.awards||[]).map(a=>[metrics.indexOf(a.key),a.value,
        a.winners.map(w=>[w.participantId,strip(w.nickname,32),kindCode.get(w.kind),Identity.titleId(w.titleId)])]):[],
      counts:reactionIds.map(k=>positiveInt(g.stats?.reactionCounts?.[k])),
      last:state?.latest?[reactionIds.indexOf(state.latest.id),int(state.latest.time,1000),...(state.latest.actors||[]).slice(0,2)]:null,
      audio:audio.map(e=>[positiveInt(e.id),soundNames.indexOf(e.kind),int(e.intensity??1,100),int(e.time,1000)]),
      rows,colors:colorTable};
  }
  function read(p,arrival) {
    if(p?.v!==6||!Number.isSafeInteger(p.seq)||!Number.isSafeInteger(p.run)||!Number.isFinite(p.t)||
       !modes.includes(p.mode)||!Array.isArray(p.colors)||p.colors.length>256||!p.rows||
       !Array.isArray(p.xp)||!Array.isArray(p.stats)||!Array.isArray(p.dim))return null;
    const colors=[undefined,...p.colors.map(colorString)];
    const g={online:true,mode:p.mode,runId:p.run,time:p.t/1000,variant:p.variant?'abyss':'classic',
      mapId:mapIds[p.map?.[0]]||'forest',mapSeed:p.map?.[1]>>>0,heat:Heat.normalize(p.heat),rematch:rematchState(p.rematch),
      rewardKey:typeof p.key==='string'&&/^[a-z0-9_-]{1,100}$/i.test(p.key)?p.key:'',
      outcome:['extracted','wipe','retired'].includes(p.end)?p.end:'',extracted:p.extracted===1,
      friendlyFire:p.fire===1,threatLevel:Math.max(1,positiveInt(p.threat)),upgradeSource:p.reward===1?'boss':'xp',
      notices:Array.isArray(p.notices)?p.notices.slice(-4).filter(Array.isArray).map(r=>({id:positiveInt(r[0]),time:int(r[1])/1000,text:strip(r[2],84)})):[],
      w:Math.max(1,int(p.dim[0])),h:Math.max(1,int(p.dim[1])),level:Math.max(1,int(p.xp[0])),
      xp:int(p.xp[1]),need:Math.max(1,int(p.xp[2])),ff:int(p.ff)/1000,shake:int(p.shake)/10,
      stats:Object.fromEntries(stats.map((k,i)=>[k,positiveInt(p.stats[i])])),
      overdrive:{charge:Math.min(100,positiveInt(p.drive?.[0])/1000),until:positiveInt(p.drive?.[1])/1000,
        activations:positiveInt(p.drive?.[2])},overdriveCastTime:positiveInt(p.drive?.[3])/1000,awards:[],
      combo:{count:positiveInt(p.combo?.[0]),until:int(p.combo?.[1])/1000},relics:[],
      startBest:positiveInt(p.base),nextScoreSave:Infinity,dashCooldown:int(p.dash)/1000,abyss:null,
      reactionState:{last:{},latest:null,effects:[]},selfId:0,auto:true,lastMove:{x:1,y:0},aim:{x:0,y:0}};
    if(p.abyss && affixes[p.abyss[1]])g.abyss={wave:positiveInt(p.abyss[0]),affix:affixes[p.abyss[1]],
      startedAt:int(p.abyss[2])/1000,castBonusTime:int(p.abyss[3])/1000};
    if(g.mode==='over'&&Array.isArray(p.awards)){
      for(const a of p.awards.slice(0,metrics.length)){
        if(!Array.isArray(a)||!metrics[a[0]]||!Number.isFinite(a[1])||!Array.isArray(a[2]))continue;
        const winners=[];
        for(const w of a[2]){
          if(!Array.isArray(w)||!Number.isSafeInteger(w[0])||!casterKinds.has(kinds[w[2]-1]))continue;
          winners.push({participantId:w[0],nickname:strip(w[1],32),kind:kinds[w[2]-1],titleId:Identity.titleId(w[3])});
        }
        g.awards.push({key:metrics[a[0]],value:Math.max(0,a[1]),winners});
      }
    }
    g.stats.reactionCounts=Object.fromEntries(reactionIds.map((k,i)=>[k,positiveInt(p.counts?.[i])]));
    if(Array.isArray(p.last)&&reactionIds[p.last[0]])g.reactionState.latest={id:reactionIds[p.last[0]],time:int(p.last[1])/1000,
      actors:p.last.slice(2,4).filter(id=>Number.isInteger(id)&&id>=0&&id<4)};
    relicNames.forEach((name,i)=>{
      const count=Math.min(4096,positiveInt(p.relics?.[i]));
      for(let n=0;n<count;n++)g.relics.push(name);
    });
    g.netAudio=Array.isArray(p.audio)?p.audio.slice(-20).filter(r=>Array.isArray(r)&&soundNames[r[1]])
      .map(r=>({id:positiveInt(r[0]),kind:soundNames[r[1]],intensity:int(r[2])/100,time:int(r[3])/1000})):[];
    const index={};
    const mobile=typeof DeviceProfile!=='undefined'&&DeviceProfile.mobile;
    const fxLimit=typeof DeviceProfile!=='undefined'&&Number.isFinite(DeviceProfile.particleLimit)
      ?DeviceProfile.particleLimit:mobile?120:400;
    const textLimit=typeof Combat!=='undefined'&&Combat.textLimit?Combat.textLimit():(mobile?22:56);
    for(const group of groups){
      let rows=p.rows[group];
      if(!Array.isArray(rows)||rows.length>hardLimits[group])return null;
      const begin=group==='fx'?Math.max(0,rows.length-fxLimit):0;
      if(group==='texts')rows=limitLabels(rows,textLimit,true);
      const list=[],byId=new Map(),schema=schemas[group];
      for(let n=begin;n<rows.length;n++){
        const row=rows[n];
        if(!Array.isArray(row)||!Number.isSafeInteger(row[0])||byId.has(row[0]))return null;
        let obj;
        if(group==='enemies'){
          obj={id:row[0],x:int(row[1])/4,y:int(row[2])/4,kind:kinds[int(row[3])-1]||'shade',hp:int(row[4]),
            maxHp:positiveInt(row[5])||positiveInt(row[4]),r:int(row[6]),facing:int(row[7])/100,seed:int(row[8])/20,
            phase:int(row[9])+1,hitFlash:int(row[10])/100,slow:int(row[11])/100,stunUntil:int(row[12])/100,
            elementMask:int(row[13])&63,fuse:row[14]>0?(int(row[14])-1)/100:-1,aura:auras[int(row[15])-1],
            hpBarUntil:row[16]>0?g.time+Math.min(2,int(row[16])/1000):0,
            bossType:bossTypes[int(row[17])-1]||null,hatchAt:positiveInt(row[18])/1000};
        }else{
          obj={id:row[0]};
          for(let i=0;i<schema.length;i++)obj[schema[i]]=decode(schema[i],row[i+1],colors);
        }
        if(group==='team')obj.r=13;
        list.push(obj);
        byId.set(obj.id,obj);
      }
      if(group==='fields')g.reactionState.effects=list;
      else g[group]=list;
      index[group]=byId;
    }
    if(!index.team.has(0)||g.team.some(a=>a.id<0||a.id>3||!casterKinds.has(a.kind)))return null;
    g.cam={x:g.team[0].x,y:g.team[0].y};
    g.vw=typeof innerWidth==='number'?innerWidth:1280;
    g.vh=typeof innerHeight==='number'?innerHeight:720;
    return {g,index,seq:p.seq,arrival};
  }
  function reset(){hostRun=null;frames=[];lastPlayback=-Infinity;liveBuffers=[{},{}];nextBuffer=0;movement=null;}
  function push(p,arrival=performance.now()) {
    const newest=frames[frames.length-1];
    if(newest&&(p?.run!==hostRun || p.seq<=newest.seq || p.t<newest.g.time*1000-.01))return false;
    const frame=read(p,arrival);
    if(!frame)return false;
    hostRun=p.run;
    const seatChange=newest && (newest.g.team.length!==frame.g.team.length ||
      frame.g.team.some(a=>{const prev=newest.index.team.get(a.id);
        return !prev||prev.participantId!==a.participantId||prev.nickname!==a.nickname;}));
    if(newest && (newest.g.mode!==frame.g.mode || frame.g.mode!=='game' || seatChange)){
      frames=[];lastPlayback=-Infinity;
    }
    if(frames.length && frames[frames.length-1].g.time===frame.g.time)frames.pop();
    frames.push(frame);
    if(frames.length>9)frames.shift();
    return true;
  }
  function tween(out,a,b,f,limitSquared,moving,fields) {
    if(moving){
      const dx=b.x-a.x,dy=b.y-a.y;
      // A short teleport or revive changes location only at the authoritative frame.
      if(dx*dx+dy*dy<=limitSquared){out.x=a.x+dx*f;out.y=a.y+dy*f;}
      else{out.x=a.x;out.y=a.y;}
    }
    for(const k of fields){
      let delta=b[k]-a[k];
      if(k==='facing'&&Math.abs(delta)>Math.PI)delta=Math.atan2(Math.sin(delta),Math.cos(delta));
      out[k]=a[k]+delta*f;
    }
    return out;
  }
  function sample(now=performance.now(),live=false) {
    if(!frames.length)return null;
    const newest=frames[frames.length-1];
    // Render about two snapshots behind the host. Jitter and a dropped packet can
    // be interpolated without moving monsters or resolving collisions on the client.
    const target=newest.g.mode==='game'
      ?Math.max(frames[0].g.time,lastPlayback,Math.min(newest.g.time,newest.g.time+(now-newest.arrival)/1000-.1))
      :newest.g.time;
    lastPlayback=target;
    let i=0;
    while(i+1<frames.length && frames[i+1].g.time<=target)i++;
    const low=frames[i],high=frames[i+1];
    const g={...low.g,cam:{...low.g.cam},aim:{...low.g.aim}};
    if(!high||target<=low.g.time)return g;
    const span=high.g.time-low.g.time, f=Math.min(1,(target-low.g.time)/span);
    g.time=target;
    g.overdriveCastTime+=f*(high.g.overdriveCastTime-g.overdriveCastTime);
    const limitSquared=Math.max(46,span*670)**2;
    // The guest renderer only needs the current and previous presentation.
    // Keep allocating independent rows for reliable/one-off sample() callers.
    const buffer=live?liveBuffers[nextBuffer]:null;
    if(live)nextBuffer=1-nextBuffer;
    for(const group of tweenGroups){
      const base=low.g[group];
      if(!base.length)continue;
      const index=high.index[group],moving=movingGroups.has(group),fields=blendFields[group]||noFields;
      const pool=buffer&&(buffer[group]??={result:[],rows:[],sources:[]});
      const result=pool?pool.result:new Array(base.length);
      result.length=base.length;
      for(let n=0;n<base.length;n++){
        const a=base[n],b=index.get(a.id);
        if(!b){result[n]=a;continue;}
        let out;
        if(pool){
          out=pool.rows[n]??={};
          if(pool.sources[n]!==a){Object.assign(out,a);pool.sources[n]=a;}
        }else out={...a};
        result[n]=tween(out,a,b,f,limitSquared,moving,fields);
      }
      if(pool)pool.sources.length=base.length;
      g[group]=result;
    }
    return g;
  }
  function positionOf(a){
    return {x:a.x,y:a.y,glideX:a.glideX||0,glideY:a.glideY||0};
  }
  function integrateMovement(g,pose,step,ms){
    if(!step.x&&!step.y&&!pose.glideX&&!pose.glideY)return;
    const count=Math.max(1,Math.ceil(ms/(1000/60)-1e-8));
    for(let i=0;i<count;i++)World.advanceHero(g,pose,step.x,step.y,step.speed,ms/(count*1000),22);
  }
  function sampleLive(now=performance.now(),slot,input,playing=true){
    const view=sample(now,true),frame=frames[frames.length-1];
    if(!frame||!Number.isInteger(slot))return view;
    const auth=frame.index.team.get(slot);
    if(!auth){movement=null;return view;}
    const world=frame.g, alive=auth.hp>0;
    const canMove=playing&&alive&&world.mode==='game';
    let m=movement;
    // Rejoin, revive, pause and authoritative dashes start a new input history.
    if(!canMove||!m||m.run!==world.runId||m.slot!==slot||m.player!==auth.participantId||
       m.blink!==auth.blinkRevision||now<m.time||now-m.time>200){
      m={run:world.runId,slot,player:auth.participantId,blink:auth.blinkRevision,
        pose:positionOf(auth),time:now,seq:frame.seq,history:[],offsets:[]};
      movement=canMove?m:null;
    }else if(now-frame.arrival>350){
      // Stop advancing after missing seven snapshots. Keep the visible position
      // instead of rewinding to an old packet while the link is stalled.
      m.time=now;
    }else{
      const dt=now-m.time;
      if(dt>0){
        const x=input?.x||0,y=input?.y||0,norm=Math.max(1,Math.hypot(x,y));
        const step={from:m.time,to:now,x:x/norm,y:y/norm,speed:World.walkSpeed(auth,world)};
        m.history.push(step);
        integrateMovement(world,m.pose,step,dt);
        while(m.history.length&&m.history[0].to<now-500)m.history.shift();
      }
      m.time=now;
      if(frame.seq!==m.seq){
        const target=positionOf(auth);
        const acknowledged=auth.moveStamp>0?auth.moveStamp:frame.arrival;
        // Input timestamps are in this guest's monotonic clock domain. Replay
        // only input after the position the host has actually simulated.
        for(const step of m.history){
          const ms=step.to-Math.max(step.from,acknowledged);
          if(ms>0)integrateMovement(world,target,step,ms);
        }
        const dx=m.pose.x-target.x,dy=m.pose.y-target.y;
        let visibleDx=dx,visibleDy=dy;
        for(const offset of m.offsets){
          const fraction=Math.max(0,(offset.end-now)/100);
          visibleDx+=offset.dx*fraction;visibleDy+=offset.dy*fraction;
        }
        if(Math.max(dx*dx+dy*dy,visibleDx*visibleDx+visibleDy*visibleDy)>=90*90){
          m.pose=positionOf(auth);m.history.length=0;m.offsets.length=0;
        }else{
          if(dx||dy)m.offsets.push({dx,dy,end:now+100});
          m.pose=target;
        }
        m.seq=frame.seq;
      }
    }
    while(m.offsets.length&&m.offsets[0].end<=now)m.offsets.shift();
    let x=m.pose.x,y=m.pose.y;
    // Each correction expires independently, even if another snapshot arrives
    // inside those 100 ms. Interpolated remote actors and history stay untouched.
    for(const offset of m.offsets){
      const fraction=(offset.end-now)/100;
      x+=offset.dx*fraction;y+=offset.dy*fraction;
    }
    x=Math.max(22,Math.min(world.w-22,x));y=Math.max(22,Math.min(world.h-22,y));
    view.team=view.team.map(a=>a.id===slot?{...a,x,y}:a);
    return view;
  }
  return {pack,push,sample,sampleLive,reset,rematchState,get latest(){return frames[frames.length-1]?.g||null;}};
})();

const Net = (() => {
  const cdns=[
    'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
    'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'
  ];
  const stageTimeout=15000, maxAttempts=3;
  const stunUrls=['stun:stun.qq.com:3478',
    'stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302'];
  let customRelay=null;
  function configureRelay(value){
    if(room)throw new Error('请在创建或加入房间之前设置 TURN。');
    const cfg=RelayInvite.normalize(value);
    customRelay=cfg?{urls:cfg.url,username:cfg.user,credential:cfg.cred}:null;
  }
  function peerOptions(){
    const iceServers=customRelay?[{...customRelay}]:[];
    iceServers.push(...stunUrls.map(urls=>({urls})));
    return {secure:true,debug:2,config:{iceServers,iceTransportPolicy:'all',sdpSemantics:'unified-plan'}};
  }
  function probeDataChannel(config){
    let pc,channel,stage='rtc-constructor';
    try{
      const RTC=window.RTCPeerConnection;
      if(typeof RTC!=='function')return {ok:false,stage:'rtc-api-missing'};
      pc=new RTC(config);
      stage='rtc-datachannel';
      channel=pc.createDataChannel('arcane-capability-check',{ordered:true});
      if(!channel||channel.ordered!==true||typeof channel.send!=='function')
        return {ok:false,stage,name:'NotSupportedError'};
      return {ok:true};
    }catch(e){
      const name=typeof e?.name==='string'&&/^[A-Za-z][A-Za-z0-9]{0,45}$/.test(e.name)?e.name:'Error';
      return {ok:false,stage,name};
    }finally{
      try{channel?.close();}catch{}
      try{pc?.close();}catch{}
    }
  }
  function checkWebRTC(config=peerOptions().config){
    // No offer, media capture or signaling: this checks only the local browser and RTC configuration.
    const result=probeDataChannel(config);
    if(result.ok)return {ok:true,message:'本地 WebRTC 数据通道正常。可创建或加入房间。'};
    const {stage,name}=result;
    if(stage==='rtc-api-missing')return {ok:false,message:'[rtc-api-missing] 当前页面没有 RTCPeerConnection 接口。请在 Chrome 地址栏直接打开游戏网址，再用访客窗口复测。'};
    const denied=name==='SecurityError'||name==='NotAllowedError';
    if(stage==='rtc-constructor'&&!denied&&probeDataChannel({iceServers:[]}).ok){
      const hint=customRelay?'请核对或清空自定义 TURN 后重试。':'请在 Chrome 访客窗口用相同网址复测。';
      return {ok:false,message:'[rtc-ice-config] 本地数据通道可用，但游戏的 ICE 配置被拒绝（'+name+'）。'+hint};
    }
    const at=stage==='rtc-constructor'?'创建 RTCPeerConnection':'创建有序数据通道';
    const hint=denied?'此操作受到限制。请在 Chrome 访客窗口复测；受管理设备可联系管理员。':'请关闭其他实时通话页面，重新打开游戏后再测。';
    return {ok:false,message:'['+stage+'] '+at+'失败（'+name+'）。'+hint};
  }
  const label='arcane-coop-v1', version=7;
  const mapIds=new Set(['forest','lava','frost']);
  const hostMessages=new Set(['run','start','level','pause','resume','end','lobby','sync','waiting','pickAck','pickState','callout','rematch']);
  const validKey=value=>typeof value==='string'&&/^[a-f0-9]{32}$/.test(value);
  const recentKeys=new Map();
  function savedKey(code){
    try{return sessionStorage.getItem('arcane_resume_'+code)||recentKeys.get(code);}
    catch{return recentKeys.get(code);}
  }
  function rememberKey(code,key){
    if(key)recentKeys.set(code,key);else recentKeys.delete(code);
    try{
      if(key)sessionStorage.setItem('arcane_resume_'+code,key);
      else sessionStorage.removeItem('arcane_resume_'+code);
    }catch{}
  }
  const classes=new Set(['fire','storm','arcane','guard']);
  const spells=['missile','lightning','meteor','ice','laser','nova','blade','poison','radiant','totem'];
  const now=()=>performance.now();
  const integer=n=>Number.isInteger(n)&&n>=0&&n<=0x7fffffff;
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  let room=null,loadPromise=null,loadingSource='',lastError='',hooks={};

  function profileOf(raw) {
    if(!object(raw)||!classes.has(raw.kind))return null;
    const palette={};
    for(const id of spells){
      const c=raw.palette?.[id];
      if(typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))palette[id]=c.toLowerCase();
    }
    const talents={};
    for(const key of ['move','rescue','spell','resist','gambit']){
      const value=raw.talents?.[key];
      talents[key]=Number.isInteger(value)?Math.max(0,Math.min(key==='gambit'?3:5,value)):0;
    }
    return {kind:raw.kind,nickname:Identity.clean(raw.nickname)||'奥术师',titleId:Identity.titleId(raw.titleId),palette,talents};
  }
  function assignProfile(s,slot,profile) {
    const previous=s.players.get(slot);
    const base=profile.nickname;
    const used=[...s.players].filter(([seat])=>seat!==slot).map(([,p])=>p.nickname);
    const nickname=previous?.base===base?previous.nickname:Identity.available(base,used);
    const assigned={...profile,base,nickname,ping:previous?.ping??null};
    s.players.set(slot,assigned);
    return assigned;
  }
  function hudInfo() {
    if(!room)return {role:'solo',status:'idle',code:'',self:0,players:[],mapId:'forest',heat:0,friendlyFire:false,ping:null,error:lastError,diagnostic:lastError};
    const s=room;
    const players=[...s.players.entries()].sort((a,b)=>a[0]-b[0]).map(([slot,p])=>
      ({slot,kind:p.kind,nickname:p.nickname,titleId:p.titleId,palette:{...p.palette},talents:{...p.talents},ping:p.ping??null}));
    const samples=[...s.links.values()].filter(l=>l.ready&&l.rtt!==null).map(l=>l.rtt);
    const ping=samples.length?Math.round(samples.reduce((sum,n)=>sum+n,0)/samples.length):null;
    return {role:s.role,status:s.status,code:s.code,self:s.self,players,mapId:s.mapId,heat:s.heat,friendlyFire:s.friendlyFire,ping,error:s.warning,diagnostic:s.diagnostic};
  }
  function notifyRoom(){hooks.onRoom?.(hudInfo());}
  function diagnose(s,text){
    if(s!==room||s.diagnostic===text)return;
    s.diagnostic=text;notifyRoom();
  }

  function loadPeer() {
    if(typeof window.Peer==='function')return Promise.resolve(window.Peer);
    if(loadPromise)return loadPromise;
    loadPromise=new Promise((resolve,reject)=>{
      function request(index){
        const script=document.createElement('script');
        loadingSource=index?'jsDelivr 未就绪，已切换至 unpkg':'正在从 jsDelivr 加载联机组件';
        if(room?.status==='connecting')diagnose(room,loadingSource);
        let finished=false;
        const finish=ok=>{
          if(finished)return;
          finished=true;clearTimeout(timer);script.onload=script.onerror=null;
          if(ok&&typeof window.Peer==='function'){loadingSource='';resolve(window.Peer);return;}
          script.remove();
          if(index+1<cdns.length){request(index+1);return;}
          loadingSource='';reject(new Error('[cdn-load] 两个 CDN 均未能加载 PeerJS，请检查网络后重试。'));
        };
        const timer=setTimeout(()=>finish(false),index===0?4000:10000);
        script.async=true;script.src=cdns[index];
        script.onload=()=>finish(true);script.onerror=()=>finish(false);
        document.head.append(script);
      }
      request(0);
    }).catch(err=>{loadPromise=null;throw err;});
    return loadPromise;
  }
  function newCode() {
    const alphabet='abcdefghjkmnpqrstuvwxyz23456789';
    const bytes=crypto.getRandomValues(new Uint8Array(5));
    return 'arcane-'+Array.from(bytes,n=>alphabet[n%alphabet.length]).join('');
  }
  function randomHex(length){
    return Array.from(crypto.getRandomValues(new Uint8Array(length)),v=>v.toString(16).padStart(2,'0')).join('');
  }
  function settle(s,ok) {if(s.resolve){s.resolve(ok);s.resolve=null;}}
  function detach(s,reason='') {
    if(s!==room || !s)return;
    room=null;lastError=reason;
    clearTimeout(s.openTimeout);clearTimeout(s.reconnect);clearTimeout(s.retryTimer);
    for(const timer of s.timers)clearInterval(timer);
    for(const link of s.links.values()){
      clearTimeout(link.deadline);
      try{link.conn.close();}catch{}
    }
    s.links.clear();
    try{s.peer?.destroy();}catch{}
    settle(s,false);notifyRoom();
    hooks.onClose?.(reason,s.role);
  }
  function write(link,packet,replaceable=false) {
    const c=link.conn;
    if(!c.open)return false;
    // New position samples supersede queued ones. Control messages bypass this limit.
    if(replaceable&&(c.bufferSize>0 || c.dataChannel?.bufferedAmount>49152))return false;
    try{c.send(packet);return true;}catch{return false;}
  }
  function active(s,link){return room===s&&s.links.get(link.conn)===link;}
  function roster(s){return [...s.players].map(([slot,p])=>({slot,kind:p.kind,nickname:p.nickname,titleId:p.titleId,palette:p.palette,talents:p.talents,ping:p.ping??null}));}
  function sendRoster(s) {
    const packet={t:'roster',players:roster(s),friendlyFire:s.friendlyFire,mapId:s.mapId,heat:s.heat};
    for(const link of s.links.values())if(link.ready)write(link,packet);
    notifyRoom();
  }
  function acceptRoster(s,raw,friendlyFire,mapId,heat=0) {
    if(!Array.isArray(raw)||raw.length<1||raw.length>4||typeof friendlyFire!=='boolean'||!mapIds.has(mapId)||!Heat.valid(heat))return false;
    const seats=new Map();
    for(const p of raw) {
      const clean=profileOf(p);
      if(!clean||!integer(p.slot)||p.slot>3||seats.has(p.slot))return false;
      seats.set(p.slot,{...clean,nickname:Identity.display(p.nickname)||'奥术师',ping:integer(p.ping)?Math.min(p.ping,60000):null});
    }
    if(!seats.has(0)||!seats.has(s.self))return false;
    s.players=seats;s.friendlyFire=friendlyFire;s.mapId=mapId;s.heat=heat;return true;
  }
  function releaseLink(s,link) {
    clearTimeout(link.deadline);s.links.delete(link.conn);
    try{link.conn.close();}catch{}
  }
  function drop(s,link,reason,retry=false,recoverable=true) {
    if(!active(s,link))return;
    if(retry&&s.role==='client'&&s.status==='connecting'){
      retryAttempt(s,reason);return;
    }
    releaseLink(s,link);
    if(s.role==='client'){detach(s,reason||'与房主的连接已断开。');return;}
    if(link.slot!==null && link.ready){
      const nickname=s.players.get(link.slot)?.nickname;
      s.players.delete(link.slot);
      if(recoverable)s.returning.set(link.resumeKey,{slot:link.slot,until:now()+120000});
      // Release the old seat before notifying the simulation so late messages are ignored.
      hooks.onLeave?.(link.slot,nickname,recoverable?link.resumeKey:null);if(room===s)sendRoster(s);
    }
    if(!link.denied)diagnose(s,reason||'2. 信令已就绪（ID: '+s.code+'），等待好友加入。');
  }
  function reject(s,link,message) {
    if(link.denied)return;
    link.denied=true;write(link,{t:'reject',reason:message});
    clearTimeout(link.deadline);
    link.deadline=setTimeout(()=>drop(s,link,message),230);
  }
  function sanitizeInput(p) {
    if(!object(p)||!integer(p.run)||!integer(p.blink)||!integer(p.ult)||
       typeof p.auto!=='boolean'||![p.x,p.y,p.aimX,p.aimY].every(Number.isFinite))return null;
    const x=Math.max(-1,Math.min(1,p.x)),y=Math.max(-1,Math.min(1,p.y)),d=Math.max(1,Math.hypot(x,y));
    return {run:p.run,x:x/d,y:y/d,aimX:Math.max(0,Math.min(3200,p.aimX)),
      aimY:Math.max(0,Math.min(2400,p.aimY)),auto:p.auto,blink:p.blink,ult:p.ult,
      moveStamp:Number.isSafeInteger(p.moveStamp)&&p.moveStamp>0?p.moveStamp:0};
  }
  function receive(s,link,msg) {
    if(!active(s,link)||link.denied||!object(msg)||typeof msg.t!=='string')return;
    const clock=now();
    if(clock-link.windowStart>=1000){link.windowStart=clock;link.packets=0;}
    if(++link.packets>160){drop(s,link,'连接数据过于频繁。');return;}
    if(!link.ready) {
      if(s.role==='host'&&msg.t==='hello'){
        const profile=profileOf(msg.profile);
        if(msg.v!==version||!profile){reject(s,link,'联机版本不一致，请使用同一版游戏。');return;}
        // A welcome can get lost after the host has assigned a seat. Tie all attempts made
        // by one Join click to an unadvertised nonce so they can only claim one seat.
        const ticket=typeof msg.ticket==='string'&&/^[a-f0-9]{32}$/.test(msg.ticket)&&
          Number.isInteger(msg.attempt)&&msg.attempt>=1&&msg.attempt<=maxAttempts?msg.ticket:null;
        let prior,admission;
        if(ticket){
          for(const [key,entry] of s.admissions)if(entry.until<=clock)s.admissions.delete(key);
          admission=s.admissions.get(ticket);
          if((admission?.attempt||0)>=msg.attempt){
            reject(s,link,'本次连接已失效。');return;
          }
          prior=[...s.links.values()].find(l=>l.ready&&l.ticket===ticket);
        }
        const supplied=admission?.resumeKey||(validKey(msg.resume)?msg.resume:null);
        for(const [key,entry] of s.returning)if(entry.until<=clock)s.returning.delete(key);
        if(!prior&&supplied&&msg.replace===true)
          prior=[...s.links.values()].find(l=>l.ready&&l.resumeKey===supplied);
        const returning=s.returning.get(supplied);
        const preferred=returning?.slot;
        const slot=prior?.slot??(preferred&&!s.players.has(preferred)?preferred:[1,2,3].find(i=>!s.players.has(i)));
        if(slot===undefined){reject(s,link,'房间已满，四个席位均已有人。');return;}
        if(prior)releaseLink(s,prior);
        link.ticket=ticket;link.slot=slot;link.ready=true;
        link.resumeKey=prior?.resumeKey||(returning?supplied:randomHex(16));
        if(ticket)s.admissions.set(ticket,{attempt:msg.attempt,until:clock+90000,resumeKey:link.resumeKey});
        s.returning.delete(link.resumeKey);
        const assigned=assignProfile(s,slot,hooks.resumeProfile?.(link.resumeKey,profile)||profile);
        clearTimeout(link.deadline);link.lastRx=clock;
        link.remoteHidden=msg.away===true;
        write(link,{t:'welcome',v:version,slot,resume:link.resumeKey,away:document.hidden,players:roster(s),friendlyFire:s.friendlyFire,mapId:s.mapId,heat:s.heat});
        sendRoster(s);
        diagnose(s,'4. '+assigned.nickname+' 已连接 · '+s.players.size+'/4 人。');
        if(active(s,link))hooks.onJoin?.(slot,assigned,Boolean(prior),link.resumeKey,Boolean(admission));
      } else if(s.role==='client'&&msg.t==='welcome'){
        if(msg.v!==version||!integer(msg.slot)||msg.slot<1||msg.slot>3){drop(s,link,'联机版本不兼容。');return;}
        s.self=msg.slot;
        if(!validKey(msg.resume)||!acceptRoster(s,msg.players,msg.friendlyFire,msg.mapId,msg.heat)){drop(s,link,'房间信息不完整，请重新加入。');return;}
        rememberKey(s.code,msg.resume);
        clearTimeout(link.deadline);clearTimeout(s.openTimeout);
        link.slot=0;link.ready=true;link.lastRx=clock;link.remoteHidden=msg.away===true;s.status='ready';
        s.readyDiagnostic='4. 已连接房主 '+s.players.get(0).nickname+'（'+s.code+'）';s.diagnostic=s.readyDiagnostic;
        if(link.sentProfile!==s.own)write(link,{t:'profile',data:s.own});
        else s.own={...s.own,kind:s.players.get(s.self).kind};
        settle(s,true);notifyRoom();
        showRoute(s,link);
      } else if(s.role==='client'&&msg.t==='reject'){
        const allowed=['房间已满，四个席位均已有人。','联机版本不一致，请使用同一版游戏。'];
        drop(s,link,allowed.includes(msg.reason)?msg.reason:'房主未接受此次连接。');
      }
      return;
    }
    link.lastRx=clock;
    if(msg.t==='visibility'&&typeof msg.away==='boolean'){link.remoteHidden=msg.away;return;}
    if(msg.t==='ping'&&integer(msg.n)){write(link,{t:'pong',n:msg.n});return;}
    if(msg.t==='pong'&&integer(msg.n)&&link.pings.has(msg.n)){
      const sample=Math.max(0,clock-link.pings.get(msg.n));
      link.pings.delete(msg.n);
      link.rtt=Math.round(link.rtt===null?sample:link.rtt*.65+sample*.35);
      const profile=s.players.get(link.slot);
      if(profile)profile.ping=link.rtt;
      notifyRoom();return;
    }
    if(s.role==='host'){
      if(msg.t==='input'&&integer(msg.seq)&&msg.seq>link.lastInput){
        const p=sanitizeInput(msg.data);if(!p)return;
        link.lastInput=msg.seq;hooks.onInput?.(link.slot,{...p,seq:msg.seq});
      } else if(msg.t==='profile'){
        const p=profileOf(msg.data);if(!p)return;
        const assigned=assignProfile(s,link.slot,hooks.resumeProfile?.(link.resumeKey,p)||p);
        hooks.onProfile?.(link.slot,assigned);sendRoster(s);
      } else if(msg.t==='command'&&msg.kind==='pick'&&object(msg.data)){
        const {run,round,choice,rev=0}=msg.data;
        if(integer(run)&&integer(round)&&integer(rev)&&integer(choice)&&choice<3)
          hooks.onMessage?.('pick',{run,round,choice,rev},link.slot);
      } else if(msg.t==='command'&&msg.kind==='draft'&&object(msg.data)){
        const {run,round,rev,action,choice}=msg.data;
        if(integer(run)&&integer(round)&&integer(rev)&&
            (action==='reroll'||(action==='banish'&&integer(choice)&&choice<3)))
          hooks.onMessage?.('draft',{run,round,rev,action,choice:action==='banish'?choice:undefined},link.slot);
      } else if(msg.t==='command'&&msg.kind==='callout'&&object(msg.data)){
        const {run,id,seq}=msg.data;
        if(integer(run)&&integer(id)&&id>=1&&id<=4&&integer(seq)&&seq>link.lastCallout){
          link.lastCallout=seq;
          hooks.onMessage?.('callout',{run,id},link.slot);
        }
      } else if(msg.t==='command'&&msg.kind==='readyNext'&&integer(msg.data?.run)){
        hooks.onMessage?.('readyNext',{run:msg.data.run},link.slot);
      } else if(msg.t==='bye'){drop(s,link,'',false,msg.resume===true);}
      return;
    }
    if(msg.t==='roster'){
      if(acceptRoster(s,msg.players,msg.friendlyFire,msg.mapId,msg.heat))notifyRoom();
    } else if(msg.t==='snapshot'&&integer(msg.seq)&&msg.seq>s.lastFrame&&object(msg.data)){
      s.lastFrame=msg.seq;hooks.onSnapshot?.(msg.data);
    } else if(msg.t==='command'&&hostMessages.has(msg.kind)&&integer(msg.seq)&&msg.seq>s.lastControl){
      s.lastControl=msg.seq;
      s.lastFrame=Math.max(s.lastFrame,msg.seq);
      hooks.onMessage?.(msg.kind,msg.data??{},0);
    } else if(msg.t==='bye'){drop(s,link,'房主已关闭房间。');}
  }
  async function showRoute(s,link){
    const pc=link.conn.peerConnection;
    if(!pc?.getStats)return;
    try{
      const stats=await pc.getStats();
      if(!active(s,link)||!link.ready||s.warning)return;
      let selected;
      for(const report of stats.values()){
        if(report.type==='transport'&&report.selectedCandidatePairId){selected=stats.get(report.selectedCandidatePairId);break;}
        if(report.type==='candidate-pair'&&report.nominated&&report.state==='succeeded')selected=report;
      }
      if(!selected)return;
      const local=stats.get(selected.localCandidateId),remote=stats.get(selected.remoteCandidateId);
      if(!local?.candidateType||!remote?.candidateType)return;
      const relay=local.candidateType==='relay'||remote.candidateType==='relay';
      s.readyDiagnostic='4. 已连接房主 '+s.players.get(0).nickname+'（'+s.code+'） · '+(relay?'TURN 中继':'直接连接');
      diagnose(s,s.readyDiagnostic);
    }catch{}
  }
  function attach(s,c) {
    if(!c||room!==s)return;
    if((s.role==='host'&&(s.links.size>=8||[...s.links.values()].some(l=>l.conn.peer===c.peer)))||
      (c.label&&c.label!==label)){try{c.close();}catch{}return;}
    const link={conn:c,ready:false,denied:false,slot:null,lastRx:now(),lastInput:-1,lastCallout:-1,remoteHidden:false,
      windowStart:now(),packets:0,rtt:null,pings:new Map(),pingSeq:0,deadline:null};
    s.links.set(c,link);
    const connectionStep='3. 正在进行 ICE 网络穿透（本机 ID: '+s.peerId+'）';
    if(s.role==='host')diagnose(s,'3. 收到入房请求，正在进行 ICE 网络穿透。');
    link.deadline=setTimeout(()=>{
      const reason=c.open?'[handshake-timeout] 数据通道已打开，15 秒内未收到入房确认。':
        '[ice-timeout] ICE 网络穿透 15 秒超时。'+(link.iceError?' 最近候选错误 '+link.iceError+'。':'');
      drop(s,link,reason,true);
    },stageTimeout);
    c.peerConnection?.addEventListener?.('icecandidateerror',e=>{
      if(!active(s,link)||link.ready||!Number.isInteger(e.errorCode))return;
      link.iceError=String(e.errorCode);
      if(s.role==='client')diagnose(s,connectionStep+' · 候选错误 '+e.errorCode+'，继续尝试其他线路。');
    });
    const open=()=>{
      if(!active(s,link)||link.openHandled)return;
      link.openHandled=true;
      if(s.role==='client'){
        diagnose(s,'3. 数据通道已打开，正在等待房主确认席位。');
        link.sentProfile=s.own;
        if(!write(link,{t:'hello',v:version,away:document.hidden,profile:s.own,ticket:s.ticket,attempt:s.attempt,resume:s.previousKey,replace:s.replace}))
          drop(s,link,'[data-channel] 发送入房请求失败。',true);
      }
    };
    c.on('data',msg=>receive(s,link,msg));
    c.on('close',()=>drop(s,link,'[connection-closed] 与对方的数据通道已断开。',true));
    c.on('error',e=>drop(s,link,errorDetail(e,'webrtc'),true));
    c.on('iceStateChanged',state=>{
      if(!active(s,link)||link.ready||s.role!=='client')return;
      if(state==='failed'){drop(s,link,'[webrtc] ICE 网络穿透失败。',true);return;}
      if(!link.openHandled&&state==='checking')diagnose(s,connectionStep+' · 正在检查直连与中继候选。');
    });
    if(c.open)open();else c.on('open',open);
  }
  function clocks(s) {
    function repeat(fn,ms){s.timers.push(setInterval(()=>{if(s===room)fn();},ms));}
    repeat(()=>{
      for(const l of s.links.values()){
        if(!l.ready)continue;
        const t=now();
        // Background tabs may coalesce heartbeats. RTC close still releases a seat immediately.
        const timeout=(l.remoteHidden||document.hidden)?75000:12000;
        if(t-l.lastRx>timeout){drop(s,l,'连接超时，已结束与对方的连接。');continue;}
        for(const [n,sent] of l.pings)if(t-sent>5000)l.pings.delete(n);
        const n=++l.pingSeq;
        l.pings.set(n,t);write(l,{t:'ping',n});
      }
    },1000);
    if(s.role==='client'){
      repeat(()=>{
        const l=[...s.links.values()][0];if(!l?.ready)return;
        const data=hooks.getInput?.();
        if(data)write(l,{t:'input',seq:++s.inputSeq,data:{...data,moveStamp:Math.round(performance.now())}},true);
      },1000/30);
    } else {
      repeat(()=>{
        const links=[...s.links.values()].filter(l=>l.ready&&!(l.conn.bufferSize>0)&&
          !(l.conn.dataChannel?.bufferedAmount>49152));
        if(!links.length)return;
        const data=hooks.getSnapshot?.();if(!data)return;
        const packet={t:'snapshot',seq:++s.wireSeq,data};
        for(const l of links)write(l,packet,true);
      },1000/20);
    }
  }
  function errorDetail(error,fallback='network'){
    const type=typeof error?.type==='string'&&/^[\w-]{1,48}$/.test(error.type)?error.type:fallback;
    const messages={
      'peer-unavailable':'未找到该房间，请核对房间号并确认房主在线。',
      network:'信令网络中断。',disconnected:'已与信令服务器断开。',
      'socket-error':'信令 WebSocket 出错。','socket-closed':'信令 WebSocket 已关闭。',
      'server-error':'信令服务器返回错误。',webrtc:'WebRTC 网络穿透或协商失败。',
      'negotiation-failed':'ICE 协商失败。','connection-closed':'数据通道已关闭。',
      'browser-incompatible':'本地数据通道检测通过，但 PeerJS 初始化仍报告不兼容。请刷新游戏并复测。','invalid-id':'信令 ID 无效。',
      'unavailable-id':'信令 ID 已占用。','invalid-key':'信令服务密钥无效。',
      'ssl-unavailable':'无法建立安全信令连接。'
    };
    return '['+type+'] '+(messages[type]||'联机组件报告连接错误。');
  }
  function tryReconnect(s,p,reason){
    if(room!==s||p!==s.peer||s.status!=='ready')return;
    if(reason||!s.warning)s.warning=reason||'[disconnected] 信令连接中断。';
    diagnose(s,s.warning+' 正在恢复信令，现有数据通道继续运行。');
    if(s.reconnect)return;
    s.reconnect=setTimeout(()=>{
      s.reconnect=null;
      if(room!==s||p!==s.peer||p.destroyed)return;
      if(p.open&&!p.disconnected){s.warning='';diagnose(s,s.readyDiagnostic);return;}
      try{if(p.disconnected)p.reconnect();}catch{}
      if(room!==s||p!==s.peer||p.open)return;
      s.reconnect=setTimeout(()=>{
        s.reconnect=null;
        if(room!==s||p!==s.peer||p.open||p.destroyed)return;
        try{if(!p.disconnected)p.disconnect();}catch{}
        tryReconnect(s,p);
      },stageTimeout);
    },1800);
  }
  function retireAttempt(s){
    const p=s.peer;
    s.peer=null;
    clearTimeout(s.openTimeout);clearTimeout(s.reconnect);
    s.openTimeout=null;s.reconnect=null;
    for(const link of s.links.values())releaseLink(s,link);
    try{p?.destroy();}catch{}
  }
  function retryAttempt(s,reason){
    if(room!==s||s.status!=='connecting'||s.retryTimer)return;
    if(s.attempt>=maxAttempts){
      const hint=/ice-timeout|webrtc|negotiation-failed/.test(reason)?' 可在大厅设置有效的 TURN 中继后再试。':' 请检查网络后重新连接。';
      detach(s,reason+' 已尝试 '+maxAttempts+' 次。'+hint);return;
    }
    retireAttempt(s);
    s.attempt++;s.lastFailure=reason;
    diagnose(s,reason+' 自动重试 '+(s.attempt-1)+'/'+(maxAttempts-1)+'。');
    s.retryTimer=setTimeout(()=>{
      s.retryTimer=null;
      if(room===s)startPeer(s,s.Peer);
    },350);
  }
  function startPeer(s,Peer) {
    if(room!==s)return;
    s.Peer=Peer;
    // PeerJS 1.5.4 probes its own default ICE servers once, before it sees our settings.
    // Confirm the actual data path locally before correcting a stale negative in that same SDK instance.
    const sdk=window.peerjs;
    const caps=sdk?.Peer===Peer?sdk.util?.supports:null;
    if(caps&&caps.data===false){
      const checked=checkWebRTC(s.options.config);
      if(!checked.ok){detach(s,checked.message);return;}
      try{caps.data=true;}catch{}
      if(caps.data!==true){detach(s,'[peerjs-probe] 本地数据通道检测通过，但 PeerJS 的能力缓存无法更新。请刷新页面后重试。');return;}
    }
    if(s.role==='host'&&!s.code)s.code=newCode();
    const prefix=s.attempt>1?' · 自动重试 '+(s.attempt-1)+'/'+(maxAttempts-1)+' '+s.lastFailure:'';
    diagnose(s,'1. 正在连接信令服务器…'+prefix);
    let p;
    // A locally generated guest ID avoids an extra /id HTTP round trip before the WebSocket.
    // The admission ticket is separate from this public signaling ID and survives retries.
    try{p=new Peer(s.role==='host'?s.code:'mage-'+randomHex(12),s.options);}
    catch(e){detach(s,errorDetail(e,'peer-init'));return;}
    s.peer=p;
    const current=()=>s===room&&s.peer===p;
    s.openTimeout=setTimeout(()=>{
      if(current())retryAttempt(s,'[signal-timeout] 信令服务器 15 秒内未就绪。');
    },stageTimeout);
    p.on('open',id=>{
      if(!current())return;
      clearTimeout(s.openTimeout);s.openTimeout=null;
      clearTimeout(s.reconnect);s.reconnect=null;s.warning='';
      s.peerId=String(id||p.id||'');
      if(s.status==='ready'){
        diagnose(s,s.role==='host'?'2. 信令已就绪（ID: '+s.code+'），可接受新队友。':s.readyDiagnostic);
        return;
      }
      diagnose(s,'2. 信令已就绪（ID: '+s.peerId+'）');
      if(s.role==='host'){
        s.status='ready';assignProfile(s,0,s.own);
        s.readyDiagnostic='2. 信令已就绪（ID: '+s.code+'），等待好友加入。';
        settle(s,true);diagnose(s,s.readyDiagnostic);
      } else if(!s.links.size){
        diagnose(s,'3. 正在进行 ICE 网络穿透（本机 ID: '+s.peerId+'） · 尝试 '+s.attempt+'/'+maxAttempts);
        let c;
        try{c=p.connect(s.code,{label,reliable:true,serialization:'binary',metadata:{v:version}});}
        catch(e){if(current())retryAttempt(s,errorDetail(e,'webrtc'));return;}
        if(!c){if(current())retryAttempt(s,'[webrtc] 无法建立数据通道。');return;}
        if(!current()){try{c.close();}catch{}return;}
        attach(s,c);
      }
    });
    p.on('connection',c=>{
      if(current()&&s.role==='host')attach(s,c);
      else try{c.close();}catch{}
    });
    p.on('disconnected',()=>{
      if(!current())return;
      if(s.status==='ready')tryReconnect(s,p);
      else retryAttempt(s,'[disconnected] 已与信令服务器断开。');
    });
    p.on('close',()=>{
      if(!current())return;
      if(s.status==='connecting')retryAttempt(s,'[socket-closed] 联机服务已断开。');
      else detach(s,'[socket-closed] 联机服务已断开。');
    });
    p.on('error',e=>{
      if(!current())return;
      const type=e?.type;
      if(type==='unavailable-id'&&s.role==='host'&&s.status==='connecting'&&s.collisions++<5){
        retireAttempt(s);s.code=newCode();
        startPeer(s,Peer);return;
      }
      const reason=errorDetail(e);
      const signalFailure=['network','disconnected','socket-error','socket-closed','server-error'].includes(type);
      if(s.status==='ready'&&signalFailure){tryReconnect(s,p,reason);return;}
      if(s.status==='ready'&&s.role==='host'&&['peer-unavailable','webrtc','negotiation-failed'].includes(type)){
        diagnose(s,reason+' 房间仍在监听其他连接。');return;
      }
      if(s.status==='connecting'&&(signalFailure||type==='webrtc'||type==='negotiation-failed'||(type==='unavailable-id'&&s.role==='client'))){
        retryAttempt(s,reason);return;
      }
      detach(s,reason);
    });
  }
  function begin(role,code,raw,mapId='forest',heat=0) {
    if(room)return Promise.resolve(false);
    const own=profileOf(raw)||profileOf({kind:'fire',nickname:Identity.get()});
    if(!Identity.clean(raw?.nickname))own.nickname=Identity.get();
    lastError='';
    if(role==='client'&&!/^arcane-[a-z0-9]{4,8}$/.test(code)){
      lastError='请输入完整房间号，例如 arcane-8492。';notifyRoom();return Promise.resolve(false);
    }
    const ticket=randomHex(16);
    const s={role,code,own,status:'connecting',self:role==='host'?0:null,warning:'',peer:null,ticket,options:peerOptions(),friendlyFire:false,
      players:new Map(),links:new Map(),timers:[],wireSeq:0,inputSeq:0,lastFrame:-1,lastControl:-1,
      attempt:1,collisions:0,reconnect:null,openTimeout:null,retryTimer:null,resolve:null,
      mapId:mapIds.has(mapId)?mapId:'forest',heat:Heat.normalize(heat),returning:new Map(),admissions:new Map(),
      previousKey:role==='client'?savedKey(code):null,
      replace:recentKeys.has(code)||performance.getEntriesByType?.('navigation')[0]?.type==='reload',
      diagnostic:loadingSource||'准备加载联机组件…',readyDiagnostic:'',lastFailure:'',peerId:''};
    room=s;
    const done=new Promise(resolve=>{s.resolve=resolve;});
    notifyRoom();
    const capability=checkWebRTC(s.options.config);
    if(!capability.ok){detach(s,capability.message);return done;}
    clocks(s);
    loadPeer().then(Peer=>startPeer(s,Peer)).catch(e=>{if(room===s)detach(s,e.message||'联机组件启动失败。');});
    return done;
  }
  function send(kind,data,slot) {
    const s=room;if(!s||s.status!=='ready')return false;
    if(s.role==='client'){
      if(kind!=='pick'&&kind!=='draft'&&kind!=='callout'&&kind!=='readyNext')return false;
      const l=[...s.links.values()][0];
      return !!l?.ready&&write(l,{t:'command',kind,data});
    }
    if(!hostMessages.has(kind))return false;
    const packet={t:'command',seq:++s.wireSeq,kind,data};
    let sent=false;
    for(const l of s.links.values())if(l.ready&&(slot==null||l.slot===slot))sent=write(l,packet)||sent;
    return sent;
  }
  function setProfile(raw) {
    const s=room,p=profileOf(raw);if(!s||!p)return;
    if(JSON.stringify(p)===JSON.stringify(s.own))return;
    s.own=p;
    if(s.role==='host'&&s.status==='ready'){
      const assigned=assignProfile(s,0,p);
      hooks.onProfile?.(0,assigned);sendRoster(s);
    }else if(s.role==='client'&&s.status==='ready'){
      const l=[...s.links.values()][0];if(l)write(l,{t:'profile',data:p});
    }
  }
  function setFriendlyFire(enabled) {
    const s=room;
    if(!s||s.role!=='host'||s.status!=='ready'||typeof enabled!=='boolean')return false;
    if(s.friendlyFire!==enabled){s.friendlyFire=enabled;sendRoster(s);}
    return true;
  }
  function rename(nickname) {
    if(room)setProfile({...room.own,nickname});
  }
  function setMap(mapId){
    const s=room;
    if(s?.role!=='host'||s.status!=='ready'||!mapIds.has(mapId)||hooks.canSetMap?.()===false)return false;
    if(s.mapId!==mapId){s.mapId=mapId;sendRoster(s);}
    return true;
  }
  function setHeat(mask){
    const s=room;
    if(s?.role!=='host'||s.status!=='ready'||!Heat.valid(mask)||hooks.canSetMap?.()===false)return false;
    if(s.heat!==mask){s.heat=mask;sendRoster(s);}
    return true;
  }
  function closeRoom(resume=false){
    if(!room){lastError='';notifyRoom();return;}
    if(room.role==='client'&&!resume)rememberKey(room.code,null);
    for(const l of room.links.values())if(l.ready)write(l,{t:'bye',resume});
    detach(room);
  }
  function leave(){closeRoom(false);}
  window.addEventListener('pagehide',()=>closeRoom(true));
  document.addEventListener('visibilitychange',()=>{
    if(!room)return;
    for(const l of room.links.values())if(l.ready){
      // Give the remote heartbeat a chance to arrive after our own suspended timer resumes.
      if(!document.hidden)l.lastRx=now();
      write(l,{t:'visibility',away:document.hidden});
    }
  });
  return {bind:handlers=>{hooks=handlers||{};},info:hudInfo,send,profile:setProfile,rename,setFriendlyFire,setMap,setHeat,configureRelay,checkWebRTC,leave,
    create:(profile,mapId,heat)=>begin('host','',profile,mapId,heat),
    join:(code,profile)=>begin('client',String(code||'').trim().toLowerCase(),profile)};
})();
