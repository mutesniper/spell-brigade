const RelayInvite = (() => {
  const key = 'arcane_turn_config';
  const validRoom = /^arcane-[a-z0-9]{4,8}$/;
  const turnUrl = /^(turns?):([a-z\d.-]+|\[[\da-f:]+\])(?::(\d{1,5}))?(?:\?transport=(udp|tcp))?$/i;
  let current = null, memoryOnly = false;

  function normalize(value) {
    if (value === null || value === undefined) return null;
    if (typeof value !== 'object' || Array.isArray(value)) throw new Error('TURN 配置格式无效。');
    const url = value.url, user = value.user ?? value.username, cred = value.cred ?? value.credential;
    if ([url,user,cred].some(field => typeof field !== 'string')) throw new Error('TURN 配置需要地址、用户名和凭据。');
    const address = url.trim();
    if (!address && !user.trim() && !cred) return null;
    const parts = turnUrl.exec(address);
    if (!parts || (parts[3] && (+parts[3] < 1 || +parts[3] > 65535))) throw new Error('请填写有效的 turn: 或 turns: 服务器地址。');
    if (!user.trim() || !cred) throw new Error('请填写 TURN 用户名和凭据。');
    return {url:address, user, cred};
  }

  function read() {
    if (!memoryOnly) {
      let raw;
      try {
        raw = window.localStorage.getItem(key);
      } catch {
        memoryOnly = true;
      }
      if (!memoryOnly) {
        try { current = raw === null ? null : normalize(JSON.parse(raw)); }
        catch { current = null; }
      }
    }
    return current && {...current};
  }

  function save(value) {
    const config = normalize(value);
    current = config;
    try {
      if (config) window.localStorage.setItem(key, JSON.stringify(config));
      else window.localStorage.removeItem(key);
      memoryOnly = false;
    } catch { memoryOnly = true; }
    return {config:config && {...config}, persistent:!memoryOnly};
  }

  function encode(config) {
    const escaped = encodeURIComponent(JSON.stringify(config));
    const bytes = escaped.replace(/%([\da-f]{2})/gi, (_,hex) => String.fromCharCode(parseInt(hex,16)));
    return btoa(bytes);
  }

  function decode(value) {
    // URLSearchParams turns an unescaped '+' into a space in manually assembled links.
    const binary = atob(value.replace(/ /g,'+'));
    const escaped = Array.from(binary,c => '%'+c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
    const json = decodeURIComponent(escaped);
    // Also accept links encoded as btoa(encodeURIComponent(JSON.stringify(config))).
    const config = normalize(JSON.parse(/^%7b/i.test(json) ? decodeURIComponent(json) : json));
    if (!config) throw new Error('邀请中的 TURN 配置为空。');
    return config;
  }

  function makeLink(code,value) {
    const room = typeof code === 'string' ? code.trim().toLowerCase() : '';
    if (!validRoom.test(room)) throw new Error('请先创建房间，再复制邀请链接。');
    const page = new URL(window.location.href);
    if (page.protocol !== 'https:' && page.protocol !== 'http:') throw new Error('本地文件不能生成可分享的网址。请从已发布的游戏网页复制邀请，或仅复制房间号。');
    const config = normalize(value);
    const params = new URLSearchParams();
    params.set('room',room);
    if (config) params.set('turn',encode(config));
    page.username = ''; page.password = ''; page.search = '';
    page.hash = params.toString();
    return page.href;
  }

  function consume() {
    const location = window.location;
    const params = new URLSearchParams(location.hash.slice(1));
    const matched = params.has('room') || params.has('turn');
    const result = {matched, room:'', config:null, imported:false, persistent:true, cleaned:true, error:''};
    const problems = [];
    if (matched) {
      try { window.history.replaceState(null,'',location.pathname + location.search); }
      catch {
        // Some file viewers restrict History API writes. Replacing just the fragment stays on this document.
        try { location.replace('#'); } catch {}
        result.cleaned = !location.hash || location.hash === '#';
        if (!result.cleaned) problems.push('浏览器未能清除邀请参数，请避免分享当前地址栏。');
      }
      if (params.has('room')) {
        const codes = params.getAll('room'), code = codes[0].trim().toLowerCase();
        if (codes.length === 1 && validRoom.test(code)) result.room = code;
        else problems.push('邀请中的房间号无效。');
      }
      if (params.has('turn')) {
        try {
          const values = params.getAll('turn');
          if (values.length !== 1) throw new Error();
          const saved = save(decode(values[0]));
          result.imported = true;
          result.persistent = saved.persistent;
        } catch { problems.push('邀请中的 TURN 配置无效，未导入。'); }
      }
    }
    result.config = read();
    result.persistent = !memoryOnly;
    result.error = problems.join(' ');
    return result;
  }

  return {normalize,read,save,makeLink,consume};
})();

const initialInvite=RelayInvite.consume();

const DeviceProfile = (() => {
  const ua=navigator.userAgent||'';
  const points=navigator.maxTouchPoints||0;
  const mobile=/Mobi|Android|iPhone|iPad/i.test(ua) || navigator.userAgentData?.mobile===true ||
    (points>1 && /MacIntel|Macintosh/i.test(navigator.platform||ua));
  const touch=mobile || points>0 || window.matchMedia?.('(any-pointer: coarse)').matches===true;
  document.documentElement.dataset.mobileGraphics=String(mobile);
  return Object.freeze({mobile,touch,maxDpr:mobile?1.25:2,particleLimit:mobile?120:400});
})();

const Identity = (() => {
  const storageKey='arcane_player_name';
  let current='';

  function cut(value,max=12) {
    return Array.from(value).slice(0,max).join('');
  }
  function clean(value) {
    if(typeof value!=='string')return '';
    return cut(value.slice(0,96).normalize('NFKC').replace(/[^\p{L}\p{N} #_-]/gu,'').trim());
  }
  function display(value) {
    if(typeof value!=='string')return '';
    const suffix=/\(([2-9])\)$/.exec(value);
    if(!suffix)return clean(value);
    const base=clean(value.slice(0,-3));
    return base?cut(base,9)+suffix[0]:'';
  }
  function save(name) {
    current=name;
    try{localStorage.setItem(storageKey,name);}catch{}
  }
  function get() {
    if(current)return current;
    try{current=clean(localStorage.getItem(storageKey));}catch{}
    if(!current)save('奥术师#'+String(10+Math.floor(Math.random()*90)));
    return current;
  }
  function available(base,used) {
    const taken=new Set(used.map(name=>name.toLowerCase()));
    if(!taken.has(base.toLowerCase()))return base;
    let i=2,candidate;
    do{
      const suffix='('+i+')';
      i++;
      candidate=cut(base,12-suffix.length)+suffix;
    }while(taken.has(candidate.toLowerCase()));
    return candidate;
  }
  const seatColors=['#ffb56f','#8cdfff','#cab2ff','#8ae0b7'];
  function color(actor) {
    const slot=actor?.slot??actor?.id??0;
    const spell=typeof Combat!=='undefined'?Combat.startSpell[actor?.kind]:null;
    const custom=actor?.palette?.[spell];
    const standard=typeof Palette!=='undefined'?Palette.defaultColor?.(spell):null;
    return /^#[0-9a-f]{6}$/i.test(custom)&&custom.toLowerCase()!==standard?.toLowerCase()
      ?custom:seatColors[slot]||seatColors[0];
  }
  function bind(fields,changed) {
    const inputs=fields.filter(Boolean);
    for(const input of inputs){
      input.value=get();
      function update(final=false) {
        const name=clean(input.value);
        if(!name){
          if(final)input.value=get();
          return;
        }
        // Keep a trailing word separator while the user is still entering a name.
        if(final||Array.from(input.value).length>=12||/[^ ]$/.test(input.value))input.value=name;
        if(name===get())return;
        save(name);
        for(const other of inputs)if(other!==input)other.value=name;
        changed(name);
      }
      input.addEventListener('input',event=>{if(!event.isComposing)update();});
      input.addEventListener('compositionend',()=>update());
      input.addEventListener('blur',()=>update(true));
    }
  }
  return {get,clean,display,available,color,bind};
})();

const Scores = (() => {
  const key = 'arcane-brigade.best.v1';
  let best = 0;
  let saved = 0;
  let available = true;

  function parse(value) {
    if (typeof value !== 'string' || !/^\d+$/.test(value)) return 0;
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : 0;
  }
  function load() {
    try {
      saved = parse(window.localStorage.getItem(key));
      best = Math.max(saved, best);
    } catch { available = false; }
    return best;
  }
  function total(g) {
    const s = g.stats;
    return Math.floor(g.time) + 10 * s.kills + 300 * s.bosses + 25 * (s.reactions || 0);
  }
  function record(score) {
    if (!Number.isSafeInteger(score) || score < 0) return best;
    best = Math.max(best, score);
    if (best <= saved) return best;
    load();
    if (best > saved) {
      try {
        window.localStorage.setItem(key, String(best));
        saved = best;
        available = true;
      } catch { available = false; }
    }
    return best;
  }
  function sync(event) {
    if (event.key !== key && event.key !== null) return false;
    if (event.newValue === null) {
      best = 0; saved = 0; load();
    } else {
      const highest = Math.max(best, parse(event.newValue));
      load();
      record(highest);
    }
    return true;
  }
  load();
  return { total, record, load, sync, get best(){return best;}, get available(){return available;} };
})();

const Talents = (() => {
  const key='arcane-brigade.talents.v1';
  const caps={move:5,rescue:5,spell:5,resist:5,gambit:3};
  const ids=Object.keys(caps);
  const names={move:'移动速度',rescue:'救援速度',spell:'初始法术等级',resist:'友伤抗性',gambit:'奥术博弈'};
  const levels=()=>({move:0,rescue:0,spell:0,resist:0,gambit:0});
  const blank=()=>({v:1,shards:0,levels:levels(),receipts:Object.create(null)});
  const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const cost=rank=>(rank+1)*4;
  const validRun=k=>typeof k==='string'&&k.length>0&&k.length<=160&&/^[a-zA-Z0-9_.:-]+$/.test(k);
  let memory=blank(),writable=true,sessionOnly=false,queue=Promise.resolve(),lockDb;
  let dialog=null,callbacks={},profileStamp='',rows=[];

  function read() {
    if(sessionOnly)return memory;
    try {
      const raw=localStorage.getItem(key);
      if(raw===null){memory=blank();return memory;}
      const data=JSON.parse(raw);
      if(!data||data.v!==1||!data.levels||!data.receipts)throw new Error('Unknown talent save');
      const state=blank();
      state.shards=integer(data.shards);
      for(const id of ids)state.levels[id]=Math.min(caps[id],integer(data.levels[id]));
      for(const [id,amount] of Object.entries(data.receipts)){
        if(validRun(id))state.receipts[id]=integer(amount);
      }
      memory=state;
    }catch{
      writable=false;sessionOnly=true;
    }
    return memory;
  }
  function write(state) {
    if(!sessionOnly){
      try{localStorage.setItem(key,JSON.stringify(state));}
      catch{writable=false;sessionOnly=true;}
    }
    memory=state;
  }

  // All writers acquire the same origin-scoped lock before reading and writing the save.
  function openLockDb() {
    if(!lockDb)lockDb=new Promise((resolve,reject)=>{
      const request=indexedDB.open('arcane-brigade.talent-lock',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('writes');
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error('Storage lock unavailable'));
      request.onsuccess=()=>resolve(request.result);
    });
    return lockDb;
  }
  async function serialized(action) {
    if(sessionOnly)return action();
    let entered=false;
    if(typeof navigator!=='undefined'&&navigator.locks){
      try{
        return await navigator.locks.request(key,()=>{entered=true;return action();});
      }catch(error){if(entered)throw error;}
    }
    if(typeof indexedDB!=='undefined'){
      try{
        const db=await openLockDb();
        return await new Promise((resolve,reject)=>{
          const tx=db.transaction('writes','readwrite');
          let outcome;
          tx.onabort=()=>reject(tx.error||new Error('Transaction aborted'));
          tx.onerror=()=>reject(tx.error);
          tx.oncomplete=()=>resolve(outcome);
          tx.objectStore('writes').get('wallet').onsuccess=()=>{
            entered=true;
            try{outcome=action();}catch(error){tx.abort();reject(error);}
          };
        });
      }catch(error){if(entered)throw error;}
    }
    // Older browsers still serialize writes from this page and preserve the local save.
    return action();
  }
  function mutate(action) {
    const result=queue.then(()=>serialized(action));
    queue=result.catch(()=>{});
    return result;
  }
  function reward(g) {
    const ticks=Math.floor(Math.max(0,Number(g.time)||0)/30);
    const kills=Math.floor(integer(g.stats?.kills)/20);
    const extracted=g.outcome==='extracted';
    const completed=extracted||g.outcome==='wipe';
    return ticks+kills+(completed?1:0)+(extracted?12:0);
  }
  function settle(g,id) {
    if(!validRun(id))return Promise.reject(new Error('结算缺少有效的对局编号。'));
    const earned=reward(g);
    return mutate(()=>{
      const state=read();
      const duplicate=Object.hasOwn(state.receipts,id);
      if(!duplicate){
        state.receipts[id]=earned;
        state.shards+=earned;
        write(state);
      }
      refresh(state);
      return {amount:state.receipts[id],balance:state.shards,duplicate,persistent:writable};
    });
  }
  function purchase(id,expectedRank) {
    return mutate(()=>{
      const state=read(),rank=state.levels[id];
      let reason='';
      if(!ids.includes(id))reason='未知天赋。';
      else if(expectedRank!==undefined&&rank!==expectedRank)reason='天赋等级已更新，请重新确认。';
      else if(rank>=caps[id])reason='该天赋已满级。';
      else if(state.shards<cost(rank))reason='奥术碎片不足。';
      if(!reason){
        state.shards-=cost(rank);
        state.levels[id]=rank+1;
        write(state);
      }
      refresh(state);
      return {ok:!reason,reason,level:state.levels[id],balance:state.shards,persistent:writable};
    });
  }
  const profile=()=>({...read().levels});
  const balance=()=>read().shards;

  function refresh(state=read()) {
    if(!dialog)return;
    const stamp=ids.map(id=>state.levels[id]).join(',');
    if(stamp!==profileStamp){
      const changed=profileStamp!=='';
      profileStamp=stamp;
      if(changed)callbacks.onChange?.({...state.levels});
    }
    if(!dialog.open)return;
    document.getElementById('talentShards').textContent=state.shards.toLocaleString();
    for(const row of rows){
      const id=row.dataset.track,rank=state.levels[id];
      const full=rank>=caps[id];
      row.querySelector('.talent-level').textContent=rank+' / '+caps[id];
      row.querySelectorAll('.talent-meter i').forEach((pip,index)=>pip.classList.toggle('on',index<rank));
      const button=row.querySelector('button');
      const price=cost(rank);
      button.dataset.rank=rank;
      button.textContent=full?'已满级':state.shards<price?'还需 '+(price-state.shards)+' 碎片':'升级 · '+price+' 碎片';
      button.disabled=full||state.shards<price;
      button.setAttribute('aria-label',names[id]+'，当前 '+rank+' 级，'+(full?'已满级':'升至 '+(rank+1)+' 级需 '+price+' 枚碎片'));
    }
    if(!writable)document.getElementById('talentFeedback').textContent='此浏览器无法保存天赋，当前更改仅在此页面生效。';
  }
  function close(){if(dialog?.open)dialog.close();}
  function open(){
    if(!dialog||dialog.open)return;
    document.getElementById('talentFeedback').textContent='';
    dialog.showModal();
    refresh();
  }
  function init(options={}) {
    if(dialog)return;
    callbacks=options;
    dialog=document.getElementById('talentsDialog');
    rows=Array.from(dialog.querySelectorAll('[data-track]'));
    for(const row of rows){
      const meter=row.querySelector('.talent-meter');
      for(let i=0;i<caps[row.dataset.track];i++)meter.append(document.createElement('i'));
      const button=row.querySelector('button');
      button.addEventListener('click',async()=>{
        const expected=Number(button.dataset.rank);
        button.disabled=true;
        try{
          const result=await purchase(row.dataset.track,expected);
          if(writable)document.getElementById('talentFeedback').textContent=result.ok
            ?names[row.dataset.track]+'已升至 '+result.level+' 级。':result.reason;
        }catch{
          refresh();document.getElementById('talentFeedback').textContent='本次升级未获确认，请核对碎片余额和等级。';
        }
      });
    }
    document.getElementById('talentsBtn').addEventListener('click',open);
    document.getElementById('talentsClose').addEventListener('click',close);
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    });
    window.addEventListener('storage',e=>{if(e.key===key||e.key===null)refresh();});
    refresh();
  }
  return {init,profile,balance,settle,purchase,close,open,isOpen:()=>Boolean(dialog?.open)};
})();

const Expedition = (() => {
  const classes = {
    fire:{name:'烈日法师',color:'#ff996c',passive:'暴击率 +15 个百分点，元素反应范围 +25%。'},
    storm:{name:'星界学者',color:'#8ddafa',passive:'全队经验吸取范围 +50%。每次选卡有 25% 概率出现双倍强化。'},
    arcane:{name:'虚空行者',color:'#c8a6ff',passive:'闪烁冷却缩短 40%，原地留下吸引怪物的幻影。'},
    guard:{name:'圣殿守卫',color:'#ffe2a3',passive:'基础生命 +40%，救援速度翻倍。每 8 秒为附近队友施加 8 点护盾。'}
  };
  const titles = {
    damage:{name:'输出MVP',unit:'点伤害'},
    reactions:{name:'元素炼金师',unit:'次反应'},
    rescues:{name:'战地救护兵',unit:'次救援'},
    distance:{name:'走位之王',unit:'米'}
  };
  function fresh(){
    return {overdrive:{charge:0,until:0,activations:0},participants:[],nextParticipant:0,awards:[],decoys:[]};
  }
  function register(g,a){
    if(!a||!g.participants)return;
    let row=a.participantId&&g.participants.find(p=>p.participantId===a.participantId&&p.metrics===a.metrics);
    if(!row){
      a.participantId=++g.nextParticipant;
      a.metrics={damage:0,reactions:0,rescues:0,distance:0};
      row={participantId:a.participantId,metrics:a.metrics};
      g.participants.push(row);
    }
    row.nickname=a.nickname||classes[a.kind]?.name||'旅团法师';
    row.kind=a.kind;
  }
  function record(g,a,key,amount){
    if(!a||!(amount>0)||!Number.isFinite(amount))return;
    if(!a.metrics)register(g,a);
    if(a.metrics)a.metrics[key]+=amount;
  }
  function active(g){return (g.overdrive?.until||0)>g.time;}
  function singlePlayer(g){return !g.online||g.team.length===1;}
  function addCharge(g,amount){
    const bar=g.overdrive;
    if(!bar||active(g)||amount<=0)return;
    bar.charge=Math.min(100,bar.charge+amount);
    if(bar.charge<100)return;
    bar.charge=0;
    bar.until=g.time+10;
    bar.activations++;
    battleNotice(g,'奥术狂热！全队获得 10 秒加速施法');
  }
  function recordReaction(g,first,second){
    record(g,first,'reactions',1);
    if(second&&second!==first)record(g,second,'reactions',1);
    if(first&&second&&first!==second)addCharge(g,18);
    else if(singlePlayer(g)&&g.team[0]&&(first===g.team[0]||second===g.team[0]))addCharge(g,4);
  }
  function tick(g,dt){
    let pairs=0;
    for(let i=0;i<g.team.length;i++){
      const a=g.team[i];
      if(a.hp<=0||a.shieldUntil<=g.time)a.shield=0;
      if(a.hp<=0)continue;
      for(let j=0;j<i;j++){
        const b=g.team[j];
        if(b.hp>0&&(a.x-b.x)**2+(a.y-b.y)**2<=170**2)pairs++;
      }
      if(a.kind==='guard'&&g.time>=(a.nextWard||0)){
        a.nextWard=g.time+8;
        for(const b of g.team){
          if(b.hp<=0||(a.x-b.x)**2+(a.y-b.y)**2>145**2)continue;
          b.shield=Math.max(b.shield||0,8);
          b.shieldUntil=g.time+6;
        }
      }
    }
    if(pairs)addCharge(g,Math.min(6,3+pairs)*dt);
    if(singlePlayer(g)&&g.team[0]?.hp>0&&g.combo?.count>=10&&g.time<g.combo.until)addCharge(g,2*dt);
  }
  function absorbShield(g,a,amount){
    if(!(a.shield>0)||!(a.shieldUntil>g.time))return amount;
    const absorbed=Math.min(a.shield,Math.max(0,amount));
    a.shield-=absorbed;
    return amount-absorbed;
  }
  function damageMultiplier(g){
    return 1+.5*(g.worldState?.relicRanks?.['玻璃大炮']||0);
  }
  function awards(g){
    for(const a of g.team)register(g,a);
    return Object.keys(titles).map(key=>{
      let best=0,winners=[];
      for(const p of g.participants){
        const score=p.metrics[key];
        if(score<=0||score<best)continue;
        if(score>best){best=score;winners=[];}
        winners.push({participantId:p.participantId,nickname:p.nickname,kind:p.kind});
      }
      const value=key==='distance'?Math.round(best)/10:Math.round(best);
      return {key,value,winners};
    });
  }
  return {classes,titles,fresh,register,active,addCharge,tick,recordReaction,absorbShield,damageMultiplier,awards,
    recordDamage:(g,a,n)=>record(g,a,'damage',n),recordWalk:(g,a,n)=>record(g,a,'distance',n),
    recordRescue:(g,a)=>record(g,a,'rescues',1)};
})();

const MapThemes = (() => {
  const defs={
    forest:{name:'遗忘林地',color:'#a4ca96',desc:'林间遗迹视野开阔，没有额外环境效果。'},
    lava:{name:'熔岩炼狱',color:'#ffad72',desc:'避开周期喷发的岩浆圈。岩浆灼烧敌我，含烈焰的元素反应伤害 +20%。'},
    frost:{name:'永冻冰原',color:'#a4def4',desc:'冰面移速 +30%，松手后会惯性滑行。寒冰减速增强且更持久，连续寒冰命中可冻结目标。'}
  };
  const normalize=id=>Object.hasOwn(defs,id)?id:'forest';
  const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
  const tau=Math.PI*2, warning=1.35, duration=4.8;
  let patchCache=null;
  function generator(seed){
    let state=seed|0;
    return ()=>{
      state=(state+0x6d2b79f5)|0;
      let n=Math.imul(state^(state>>>15),1|state);
      n=(n+Math.imul(n^(n>>>7),61|n))^n;
      return ((n^(n>>>14))>>>0)/4294967296;
    };
  }
  function init(g){
    g.mapId=normalize(g.mapId);
    g.mapSeed=Math.floor(Math.random()*4294967296)>>>0;
    g.mapHazards=[];
    g.worldState.nextEruption=7;
    g.worldState.lavaTick=0;
    g.worldState.burnEnds=0;
  }
  function icePatches(g){
    if(g.mapId!=='frost')return [];
    if(patchCache&&patchCache.seed===g.mapSeed&&patchCache.w===g.w&&patchCache.h===g.h)return patchCache.patches;
    const rng=generator(g.mapSeed),patches=[];
    const landing={x:g.w/2+45+rng()*38,y:g.h/2+30*rng(),rx:118+20*rng(),ry:82+10*rng()};
    patches.push(landing);
    const cols=Math.max(1,Math.ceil(g.w/370)),rows=Math.max(1,Math.ceil(g.h/330));
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const x=(i+.28+.44*rng())*g.w/cols,y=(j+.25+.5*rng())*g.h/rows;
      const rx=85+72*rng(),ry=59+44*rng();
      if(((x-landing.x)/235)**2+((y-landing.y)/160)**2<1)continue;
      patches.push({x,y,rx,ry});
    }
    patchCache={seed:g.mapSeed,w:g.w,h:g.h,patches};
    return patches;
  }
  function onIce(g,x,y){
    if(g.mapId!=='frost')return false;
    for(const p of icePatches(g)){
      const dx=x-p.x,dy=y-p.y;
      if(Math.abs(dx)<=p.rx&&Math.abs(dy)<=p.ry&&(dx/p.rx)**2+(dy/p.ry)**2<=1)return true;
    }
    return false;
  }
  function glide(g,a,mx,my,speed,dt){
    if(!onIce(g,a.x,a.y)){a.glideX=mx*speed;a.glideY=my*speed;return;}
    const pushing=mx!==0||my!==0;
    const blend=1-Math.exp(-(pushing?4.2:1.45)*dt);
    a.glideX=(a.glideX||0)*(1-blend)+mx*speed*1.3*blend;
    a.glideY=(a.glideY||0)*(1-blend)+my*speed*1.3*blend;
    if(!pushing&&a.glideX*a.glideX+a.glideY*a.glideY<2.25)a.glideX=a.glideY=0;
  }
  function erupt(g,s){
    const alive=g.team.filter(a=>a.hp>0);
    if(!alive.length)return;
    const anchor=alive[Math.floor(Math.random()*alive.length)];
    const count=alive.length>2?3:2,axis=Math.random()*tau;
    for(let i=0;i<count;i++){
      const a=i*tau/count+axis+(Math.random()-.5)*.45,r=46+Math.random()*13;
      const offset=i?95+Math.random()*60:Math.random()*30;
      const x=limit(anchor.x+Math.cos(a)*offset,r+8,g.w-r-8),y=limit(anchor.y+Math.sin(a)*offset,r+8,g.h-r-8);
      // The damage circle and its network representation share quarter-pixel coordinates.
      g.mapHazards.push({id:++s.lastId,x:Math.round(x*4)/4,y:Math.round(y*4)/4,
        r:Math.round(r*4)/4,start:Math.round(g.time*1000)/1000});
    }
    s.burnEnds=g.time+duration+1.3;
  }
  function burn(g,actor,hostile){
    if(actor.hp<=0||actor.kind==='obelisk'||actor.kind==='corrupt')return;
    for(const h of g.mapHazards){
      if(g.time-h.start<warning)continue;
      if((actor.x-h.x)**2+(actor.y-h.y)**2<=h.r*h.r){actor.groundBurnUntil=g.time+1.05;break;}
    }
    if(!(actor.groundBurnUntil>g.time))return;
    const power=1+Math.floor(g.time/120)*.12;
    if(hostile)Combat.enemyHit(g,actor,12*power,actor.x,actor.y,false,'#ff9955',true,'terrain');
    else Combat.hurt(g,actor,6*power,actor.x,actor.y,false,'lava');
  }
  function tickLava(g){
    const s=g.worldState;
    if(g.mapHazards.length&&g.time-g.mapHazards[0].start>=duration)g.mapHazards.length=0;
    if(g.time>=s.nextEruption){s.nextEruption=g.time+10;erupt(g,s);}
    if(g.time>s.burnEnds||g.time<s.lavaTick)return;
    s.lavaTick=g.time+.55;
    for(const a of g.team)burn(g,a,false);
    for(const e of g.enemies)burn(g,e,true);
  }
  function stroke(c,points,color,width=1){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function decorate(c,view,g){
    // Only painted into the scrolling floor cache; detail never consumes combat particles.
    const id=g.mapId,ink=id==='frost'?'rgba(64,119,143,.30)':id==='lava'?'rgba(115,50,34,.29)':'rgba(38,87,51,.25)';
    const {x,y,w,h}=view;
    c.fillStyle=ink;c.fillRect(x,y,w,h);
    const spacing=140;
    for(let j=Math.floor((y-54)/spacing);j<=Math.ceil((y+h+54)/spacing);j++)
      for(let i=Math.floor((x-54)/spacing);i<=Math.ceil((x+w+54)/spacing);i++){
        const rng=generator((g.mapSeed||0)^Math.imul(i,73856093)^Math.imul(j,19349663));
        const px=(i+.17+rng()*.66)*spacing,py=(j+.17+rng()*.66)*spacing;
        c.save();c.translate(px,py);c.rotate(rng()*tau);
        if(id==='lava'){
          const pts=[-34,4,-18,-3,-8,1,0,-7,13,-4,25,-15,38,-15];
          stroke(c,pts,'#292126',7);stroke(c,pts,'#984731',2);
          stroke(c,[-8,1,0,-7,13,-4],'#db7642',1.1);
          stroke(c,[0,-7,1,-16,10,-19],'#743a2c',1.6);
        }else if(id==='frost'){
          stroke(c,[-29,4,-3,-2,17,-10,30,-9],'#71919f6b',1.6);
          stroke(c,[-3,-2,3,8,18,11],'#7995a34d');
          stroke(c,[12,-13,22,-15,29,-20],'#aad2dc57');
        }else{
          stroke(c,[-17,9,-5,4,4,-3,15,-7],'#617c4e',1.5);
          for(let n=0;n<7;n++){
            const px=n*4-12,py=4-n*1.7,side=n%2?1:-1;
            c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px-7,py+side*3,px-6,py+side*(7+n*.35));
            c.quadraticCurveTo(px,py+side*5,px,py);c.fillStyle=n%3?'#486647':'#6d8152';c.fill();
          }
        }
        c.restore();
      }
    if(id!=='frost')return;
    for(const p of icePatches(g)){
      if(p.x+p.rx<x||p.x-p.rx>x+w||p.y+p.ry<y||p.y-p.ry>y+h)continue;
      c.save();c.translate(p.x,p.y);c.scale(p.rx,p.ry);
      c.beginPath();c.arc(0,0,1,0,tau);c.fillStyle='#548da95c';c.fill();
      c.strokeStyle='#aad9e8a8';c.lineWidth=.014;c.stroke();
      stroke(c,[-.88,.09,-.49,-.05,-.17,.09,.11,-.12,.49,-.05,.76,-.24],'#b7e7f179',.012);
      stroke(c,[-.17,.09,-.05,.31,-.14,.59],'#afd8e369',.01);
      stroke(c,[-.48,-.52,-.2,-.62,.2,-.63],'#d1f2fd6e',.016);
      c.restore();
    }
  }
  function drawLava(c,g,visible){
    for(const h of g.mapHazards||[]){
      if(!visible(h,h.r+20))continue;
      const age=g.time-h.start;
      if(age<0||age>=duration)continue;
      const live=age>=warning,r=h.r,p=live?(age-warning)/(duration-warning):age/warning;
      c.save();c.translate(h.x,h.y);
      c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=live?'rgba(190,58,26,.56)':'rgba(209,76,28,.15)';c.fill();
      c.strokeStyle=live?'#ffb16f':'#ed875b';c.lineWidth=live?2.7:1.8;c.stroke();
      if(!live){
        c.beginPath();c.arc(0,0,r,-Math.PI/2,-Math.PI/2+p*tau);c.strokeStyle='#ffe3a1';c.lineWidth=3.6;c.stroke();
        stroke(c,[0,-9,0,3],'#ffe0a2',3);c.fillStyle='#ffe0a2';c.fillRect(-1.5,6,3,3);
      }else{
        for(let i=0;i<4;i++){
          c.rotate(tau/4);const k=r*(.43+.09*Math.sin(i+age*3));
          stroke(c,[0,-r*.85,-r*.09,-k,r*.02,-k*.7,-r*.07,-r*.19],'#ffbc6ab8',2.1);
        }
        c.beginPath();c.arc(0,0,r*(.58+.11*Math.sin(5*age)),0,tau);c.strokeStyle='#f1945e85';c.lineWidth=1.1;c.stroke();
      }
      c.restore();
    }
  }
  return {defs,normalize,init,icePatches,onIce,glide,tickLava,decorate,drawLava};
})();
