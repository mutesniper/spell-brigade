'use strict';

(() => {
  const mobile=typeof DeviceProfile!=='undefined' && DeviceProfile.mobile;
  const painted=new WeakMap();
  const icons = {
    music:'<path d="M9 17V6l11-2v10M9 9l11-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
    mix:'<path d="M5 4v5m0 4v7m7-16v9m0 4v3m7-16v1m0 4v11M2 9h6m1 8h6m1-12h6"/>',
    abyss:'<path d="m12 2 8.5 5-2.6 9L12 22l-5.9-6L3.5 7z"/><path d="m6 8 6 3.8L18 8m-6 3.8V19"/><path d="m8.8 5.8 3.2 2 3.2-2"/>',
    palette:'<path d="M12 3a9 9 0 1 0 0 18c2 0 3-1 2-3-.8-1.5.1-3 2-3h1a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><circle cx="8" cy="9" r="1"/><circle cx="12" cy="7.4" r="1"/><circle cx="16" cy="9.4" r="1"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    crosshair:'<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
    friendly:'<path d="m4 4 12 12m4-12L8 16M3 3l5 2-3 3zm18 0-5 2 3 3zM3 16l5 5m8-5 5 5m-4-4 4-4M3 13l4 4"/>',
    sound:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9q3 3 0 6m2-9q6 6 0 12"/>',
    muted:'<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6-5 6"/>',
    haptics:'<rect x="8" y="5" width="8" height="14" rx="2"/><path d="M5 8q-2 4 0 8m14-8q2 4 0 8M2.5 6q-3 6 0 12m19-12q3 6 0 12"/>',
    pause:'<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>',
    runes:'<path d="m12 2 8 10-8 10-8-10z"/><path d="m12 7 4 5-4 5-4-5z"/>',
    check:'<path d="m5.5 12 4.5 4.5 8.5-9"/>',
    party:'<circle cx="12" cy="7.5" r="2.5"/><path d="M7.5 19v-2q0-4 4.5-4t4.5 4v2zM4 7a2 2 0 0 1 0 4m16-4a2 2 0 0 0 0 4M2 18v-1q0-3 3-3m17 4v-1q0-3-3-3"/>',
    arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
    swords:'<path d="m4 3 4 1 9 10-3 3L4 7zm16 0-4 1-4 5m-2 4-3 4-3-3 4-4m4 7 6-5m-2 5 4 4m-14-4-4 4m1-9 6 5"/>',
    keyboard:'<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M6 9h.5m3 0h.5m3 0h.5m3 0h.5M6 12h.5m3 0h.5m3 0h.5m3 0h.5M8 15h8"/>',
    mouse:'<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M6 10h12m-6-7v7"/>',
    objective:'<path d="m12 2 8 10-8 10-8-10z"/><circle cx="12" cy="12" r="2"/>',
    blink:'<path d="m12 2-8 12h7l-1 8 10-14h-8zM2 5h4M2 18h4"/>'
  };
  for (const icon of document.querySelectorAll('[data-icon]')) {
    icon.setAttribute('aria-hidden','true');
    icon.innerHTML='<svg viewBox="0 0 24 24" focusable="false">'+(icons[icon.dataset.icon]||'')+'</svg>';
  }
  const aliases = {
    fire:'sun',flame:'fire',pyro:'fire',meteor:'fire',meteors:'fire',bombard:'fire',
    storm:'scholar',lightning:'storm',chain:'storm',thunder:'storm',
    arcane:'walker',missile:'arcane',bolt:'arcane',bolts:'arcane',guard:'guard',evolution:'evolution',
    cold:'frost',ice:'shards',frost:'frost',blades:'blade',blade:'blade',orbit:'blade',slow:'frost',
    poison:'poison',radiant:'radiant',totem:'totem',void:'void',
    'element-fire':'fire','element-ice':'frost','element-lightning':'storm','element-void':'void','element-poison':'poison','element-radiant':'radiant',
    laser:'laser',beam:'laser',nova:'nova',multi:'multi',multicast:'multi',
    burn:'burn',scorch:'burn',giant:'giant',size:'giant',split:'split',bounce:'split'
  };
  const colors={fire:'#ff9e67',storm:'#8bdbfe',arcane:'#c6a1ff',frost:'#b2edf3',laser:'#bb95ff',nova:'#ff9c64',multi:'#a9dfbd',burn:'#ffbc76',giant:'#e5d08f',split:'#a1e4bc',
    shards:'#a8e9ff',blade:'#84e8ea',poison:'#8ae69d',void:'#b393ff',radiant:'#ffe5a0',totem:'#9dbaff',
    sun:'#ffb87b',scholar:'#8ddafa',walker:'#c8a6ff',guard:'#ade5c6',evolution:'#ffda85'};
  function path(c,d,fill,stroke,width=1){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function polygon(c,n,r,rot,x=32,y=32){
    c.beginPath();
    for(let k=0;k<n;k++){const a=rot+k*2*Math.PI/n;const xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;if(k)c.lineTo(xx,yy);else c.moveTo(xx,yy)}
    c.closePath();c.stroke();
  }
  function renderGlyph(canvas) {
    const c=canvas.getContext('2d');if(!c)return;
    const raw=canvas.dataset.glyph, key=aliases[raw]||'arcane';
    const element=raw.startsWith('element-') ? Reactions.elementInfo[raw.slice(8)] : null;
    const classTone=typeof Expedition!=='undefined'&&Expedition.classes[raw]?.color;
    const tone=element?.color || (typeof Palette!=='undefined' && Palette.get(raw)) || classTone || colors[key];
    const signature=raw+'/'+tone+'/'+canvas.width+'/'+canvas.height;
    if(painted.get(canvas)===signature)return;
    painted.set(canvas,signature);
    c.save();c.setTransform(canvas.width/64,0,0,canvas.height/64,0,0);c.clearRect(0,0,64,64);c.lineCap='round';c.lineJoin='round';
    if(raw==='brand'){
      const col='#d7f681';c.strokeStyle=col;c.lineWidth=1.2;
      path(c,'M32 3 57 42 46 51 32 61 18 51 7 42Z',null,'#cbe48a',1.3);
      path(c,'M32 11 52 43 41 39 32 23 22 41 13 44Z',col,null);
      path(c,'M24 46 32 31 40 46 32 42Z',col,null);
      path(c,'M20 47 32 56 44 47M4 47l10-3m36 0 10 3',null,col,1.3);
      c.restore();return;
    }
    if(mobile){
      c.fillStyle=tone+'12';c.beginPath();c.arc(32,32,26,0,Math.PI*2);c.fill();
      c.fillStyle=tone+'18';c.beginPath();c.arc(32,32,17,0,Math.PI*2);c.fill();
    }else{
      const halo=c.createRadialGradient(32,32,0,32,32,31);halo.addColorStop(0,tone+'30');halo.addColorStop(.72,tone+'0d');halo.addColorStop(1,tone+'00');c.fillStyle=halo;c.fillRect(0,0,64,64);
    }
    c.strokeStyle=tone+'55';c.lineWidth=.8;polygon(c,6,27,-Math.PI/2);
    c.setLineDash([2,4]);c.beginPath();c.arc(32,32,22,0,2*Math.PI);c.strokeStyle=tone+'65';c.stroke();c.setLineDash([]);
    if(!mobile){c.shadowColor=tone;c.shadowBlur=5;}
    switch(key){
      case 'sun':
        c.strokeStyle=tone;c.lineWidth=1.5;c.beginPath();c.arc(32,32,13,0,Math.PI*2);c.stroke();
        c.fillStyle=tone+'8c';c.beginPath();c.arc(32,32,8.5,0,Math.PI*2);c.fill();
        for(let j=0;j<8;j++){c.save();c.translate(32,32);c.rotate(j*Math.PI/4);path(c,'M-2 -15 0 -24 2 -15Z',tone,null);c.restore()}
        path(c,'M28 34 32 25 36 33 32 31Z','#fff6c9',null);break;
      case 'scholar':
        path(c,'M12 35 22 33 32 38 42 33 52 35V46L42 44 32 49 22 44 12 46ZM32 38v10',tone+'35',tone,1.5);
        c.strokeStyle=tone;c.lineWidth=1.3;c.beginPath();c.ellipse(32,25,14,5,-.45,0,Math.PI*2);c.stroke();
        path(c,'M32 10 34 21 40 25 34 27 32 34 30 27 24 24 30 22Z','#ddf6ff',tone,1);break;
      case 'walker':
        path(c,'M34 8Q20 14 20 31Q20 44 35 49Q19 54 13 41Q6 26 18 15Q26 8 34 8Z',tone+'87',tone,1.35);
        path(c,'M38 16 44 29 48 37 43 35 39 44 34 36 27 38 32 27Z',tone+'2e',tone,1.4);
        path(c,'m32 31 5-3 5 2-5 3z','#e7dcff',null);break;
      case 'guard':
        path(c,'M12 18 32 10 52 18 49 35Q46 45 32 54Q18 45 15 35Z',tone+'40',tone,1.65);
        path(c,'M17 21 32 15 47 21 44 34Q41 42 32 48Q23 42 20 34Z',null,'#f6df9c',1.15);
        path(c,'M32 20v21m-7-14h14',null,'#f8eabd',2.5);break;
      case 'evolution':
        path(c,'M12 42 8 27 21 32 23 18 30 26 32 9 36 26 43 18 44 32 56 27 52 42 33 48Z',tone+'52',tone,1.6);
        path(c,'M16 45 32 52 48 45M32 28l4 6-4 7-4-7Z',null,'#fff4c5',1.65);break;
      case 'fire':
        path(c,'M32 7C34 17 41 20 40 29Q44 26 44 22C52 34 49 48 37 53Q20 58 15 44C12 37 15 29 22 22Q21 31 25 32C24 23 33 18 32 7Z',tone+'3b',tone,1.6);
        path(c,'M30 24Q31 32 37 36Q39 32 39 30Q45 44 34 50Q24 51 21 42Q18 37 23 32Q22 37 27 39Q24 33 30 24Z',tone,null);
        path(c,'M32 37Q32 41 36 43Q36 49 31 50Q26 48 28 43Q28 45 30 45Z','#fff2ce',null);
        path(c,'M16 19l2-4m29 3 1-3M22 13l1-2',null,tone,1.4);break;
      case 'storm':
        path(c,'m36 7-17 26 11-2-6 23 23-30-13 2z',tone+'57',tone,1.65);
        path(c,'m35 13-9 17 9-2-5 16 12-17-11 2z','#dcfaff',null);
        path(c,'m46 14-4 8 5-2-4 8M18 36l-4 8 6-3-2 8',null,tone,1.65);break;
      case 'arcane':
        path(c,'M32 7 40 29 50 34 38 39 32 54 25 40 13 34 25 28Z',tone+'42',tone,1.5);
        path(c,'m32 13 4 17 9 4-10 2-3 12-3-13-9-1 10-4z','#eadbff',null);
        c.save();c.translate(32,32);c.rotate(-.52);c.strokeStyle=tone+'b8';c.lineWidth=1;c.beginPath();c.ellipse(0,0,25,10,0,.1,4.9);c.stroke();c.restore();break;
      case 'frost':
        for(let k=0;k<6;k++){c.save();c.translate(32,32);c.rotate(k*Math.PI/3);path(c,'M0 -2v-19m0 11-6-4m6 0 5-4',null,tone,2);c.restore()}
        c.strokeStyle='#edfaff';polygon(c,6,5,-Math.PI/2);break;
      case 'shards':
        for(let i=-1;i<=1;i++){
          c.save();c.translate(32,45);c.rotate(i*.55);
          path(c,'M0 -33 4 -18 1 -5 -2 -1 -4 -17Z',tone+'52',tone,1.4);
          path(c,'M0 -28 0 -10',null,'#edffff',1.3);c.restore();
        }break;
      case 'blade':
        c.strokeStyle=tone+'ad';c.lineWidth=1;c.beginPath();c.arc(32,32,17,0,2*Math.PI);c.stroke();
        for(let i=0;i<3;i++){
          c.save();c.translate(32,32);c.rotate(i*2*Math.PI/3);
          path(c,'M-9 -17Q0 -26 12 -20L4 -16 0 -12Z',tone+'8c',tone,1.5);c.restore();
        }c.strokeStyle='#e7ffff';polygon(c,4,4,0);break;
      case 'void':
        c.save();c.translate(32,32);c.rotate(-.55);
        for(let i=0;i<2;i++){c.strokeStyle=tone;c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,22-i*5,10-i*3,0,i*2.8,i*2.8+4.9);c.stroke()}
        c.fillStyle='#242035';c.strokeStyle=tone;c.beginPath();c.arc(0,0,7,0,2*Math.PI);c.fill();c.stroke();c.restore();break;
      case 'poison':
        path(c,'M33 10Q28 23 21 30Q12 44 24 50Q38 56 45 44Q50 36 41 27Q35 21 33 10Z',tone+'43',tone,1.7);
        for(const [x,y,r] of [[27,39,3],[36,33,2],[37,43,1.6],[18,22,1.8],[44,18,1.4]]){
          c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=tone;c.fill();
        }break;
      case 'radiant':
        path(c,'M32 6 35 23 47 30 36 33 32 55 28 35 17 31 28 25Z',tone+'95',tone,1.5);
        path(c,'M32 15v29m-7-14h15',null,'#fffbe7',1.3);
        path(c,'m17 15 5 6m22-7-4 7m-21 24 4-4m20 6-5-7',null,tone,1.35);break;
      case 'totem':
        path(c,'M32 8 42 22 35 36H29L22 22Z',tone+'54',tone,1.6);
        path(c,'m32 13-4 11 5-2-2 9 6-12-5 2z','#edfaff',null);
        path(c,'M28 35v8l-8 5 12 4 12-4-9-5v-8M17 28l-6 5 5-1-3 7m33-14 6-4-3 6 5-1',null,tone,1.6);break;
      case 'laser':
        path(c,'M12 50 43 19 49 15 46 22Z',tone+'aa',tone,1.6);path(c,'M15 48 45 19',null,'#fff9e6',2.1);
        path(c,'m49 7 1 6 7-1-6 4 2 6-5-4-6 3 3-7-5-3 7 1z',tone,null);break;
      case 'nova':
        c.strokeStyle=tone;polygon(c,4,19,0);polygon(c,4,19,Math.PI/4);c.beginPath();c.arc(32,32,11,0,2*Math.PI);c.stroke();break;
      case 'multi':
        for(let k=-1;k<=1;k++){c.save();c.translate(32,45);c.rotate(k*.49);path(c,'M-2 0v-19l-3 2 5-12 5 12-3-2V0z',tone+'a0',tone,1);c.restore()}break;
      case 'burn':
        path(c,'M11 43q10-2 13-12-1 7 3 8 1-12 10-19-3 13 2 17 4-2 7-6-2 7 6 12-20 8-41 0z',tone+'70',tone,1.5);path(c,'M14 48q18 7 36-1',null,tone,1.3);break;
      case 'giant':
        c.strokeStyle=tone;polygon(c,4,9,Math.PI/4);for(let k=0;k<4;k++){c.save();c.translate(32,32);c.rotate(k*Math.PI/2);path(c,'m8-8 9-9m-6 0h6v6',null,tone,2);c.restore()}break;
      case 'split':
        path(c,'M31 51V35q0-11-15-16m1 8-3-10 10 2m8 19q0-14 15-20m-8-1 10-2-3 10',null,tone,2.6);break;
    }
    c.shadowBlur=0;
    for(const [x,y] of [[32,4],[57,46],[7,46]]){c.fillStyle=tone;c.fillRect(x-.7,y-.7,1.4,1.4)}
    c.restore();
  }
  window.paintUiGlyphs=(scope=document)=>{for(const canvas of scope.querySelectorAll('canvas[data-glyph]'))renderGlyph(canvas)};
  window.updateClassUI=classId=>{
    for(const button of document.querySelectorAll('[data-class]')){
      const active=button.dataset.class===classId;
      button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));
    }
    const passive=typeof Expedition!=='undefined'&&Expedition.classes[classId]?.passive;
    if(passive)for(const id of ['classPassive','netClassPassive']){
      const detail=document.getElementById(id);
      if(detail)detail.textContent=passive;
    }
  };
  window.paintUiGlyphs();
})();

const Lobby = (() => {
  const byId = id => document.getElementById(id);
  const dialog = byId('onlineLobby');
  const idle = {role:'solo',status:'idle',code:'',self:0,players:[],ping:null,error:''};
  let room = idle, hooks = {}, lastRoster = '', lastReadyRoster = '', message = '', copyTimer = 0;
  let action = 0, pending = false;
  let localCheck = null, activeRelay = null, relayPersistent = true;

  function setText(node, value) {
    if(node.textContent!==value)node.textContent=value;
  }
  const heatPanels=['menu','net'];
  function bindHeat(){
    for(const prefix of heatPanels){
      const field=byId(prefix+'Heat').querySelector('fieldset');
      const note=document.createElement('p');
      note.textContent='每项为总得分与本局碎片加成 25%，结算时向下取整。';
      field.append(note);
      for(const option of Heat.options){
        const label=document.createElement('label'),box=document.createElement('input');
        const name=document.createElement('b'),effect=document.createElement('small');
        box.type='checkbox';box.dataset.heat=String(option.bit);
        name.textContent=option.name;effect.textContent=option.effect;
        label.append(box,name,effect);field.append(label);
      }
      field.addEventListener('change',e=>{
        const bit=Number(e.target.dataset.heat);
        if(field.disabled||!Heat.options.some(o=>o.bit===bit))return;
        const mask=hooks.getHeat();
        hooks.onHeat(e.target.checked?mask|bit:mask&~bit);
        render();
      });
    }
  }
  function renderHeat(mask,locked){
    for(const prefix of heatPanels){
      const field=byId(prefix+'Heat').querySelector('fieldset');
      field.disabled=locked;
      for(const box of field.querySelectorAll('input'))box.checked=!!(mask&Number(box.dataset.heat));
      setText(byId(prefix+'HeatSummary'),Heat.label(mask));
    }
  }
  function renderMap(mapId,guest,busy) {
    const id=MapThemes.normalize(mapId);
    const map=MapThemes.defs[id];
    for(const prefix of ['menu','net']){
      const select=byId(prefix+'Map');
      select.value=id;
      select.disabled=guest||busy;
      select.parentElement.style.setProperty('--map-tone',map.color);
      setText(byId(prefix+'MapHint'),(guest?'房主已选择。':'')+map.desc);
    }
    setText(byId('menuMapName'),map.name);
  }
  function renderRematch(game=hooks.game?.(),info=room) {
    const active=!!game?.online&&game.mode==='over'&&info?.status==='ready';
    const section=byId('endRematch'),readyButton=byId('rematchReady');
    section.hidden=!active;
    byId('retryBtn').hidden=active;
    const menu=byId('menuBtn');
    setText(menu,active?(info.role==='host'?'队伍大厅':'离开房间'):'职业选择');
    menu.title=active&&info.role==='host'?'全队返回大厅，保留当前房间':'';
    if(!active){lastReadyRoster='';return;}
    const state=game.rematch;
    const players=state?.players?.length?state.players:info.players||[];
    const ready=new Set(state?.ready||[]);
    const count=players.reduce((n,p)=>n+Number(ready.has(p.slot)),0);
    setText(readyButton,'准备下一局（已准备 '+count+'/'+players.length+'）');
    const mine=ready.has(info.self);
    readyButton.setAttribute('aria-pressed',String(mine));
    readyButton.disabled=mine||!players.some(p=>p.slot===info.self);
    byId('rematchStart').hidden=info.role!=='host';
    const signature=JSON.stringify(players.map(p=>[p.slot,p.nickname,p.titleId,ready.has(p.slot)]))+':'+info.self;
    if(lastReadyRoster===signature)return;
    lastReadyRoster=signature;
    const list=byId('rematchRoster'),fragment=document.createDocumentFragment();
    for(const player of players){
      const row=document.createElement('li'),dot=document.createElement('i');
      const name=document.createElement('b'),status=document.createElement('span');
      row.dataset.slot=String(player.slot);
      row.dataset.ready=String(ready.has(player.slot));
      dot.setAttribute('aria-hidden','true');
      Identity.writeName(name,player,player.slot===info.self?' · 你':'');
      status.textContent=ready.has(player.slot)?'已准备':'待准备';
      row.append(dot,name,status);
      fragment.append(row);
    }
    list.replaceChildren(fragment);
  }
  function footerMessage(value) {
    const line=byId('netMessage');
    line.hidden=Boolean(value && value===room.diagnostic);
    setText(line,value);
  }
  function status(value, announce = true) {
    message=typeof value==='string'?value:'';
    footerMessage(message || room.error || '');
    if(announce && message && !dialog.open && typeof toast==='function')toast(message);
  }
  function seatList(players,self) {
    const signature=JSON.stringify([self,players.map(p=>[p.slot,p.kind,p.nickname,p.titleId,Identity.color(p)])]);
    if(signature===lastRoster)return;
    lastRoster=signature;
    const table=byId('netPlayers'), fragment=document.createDocumentFragment();
    for(let slot=0;slot<4;slot++){
      const member=players.find(p=>p.slot===slot);
      const row=document.createElement('li');
      const icon=document.createElement('canvas');
      const label=document.createElement('div');
      const title=document.createElement('strong');
      const subtitle=document.createElement('span');
      const type=document.createElement('small');
      row.className=member?'net-member occupied':'net-member vacant';
      row.dataset.slot=String(slot);
      if(member && slot===self)row.classList.add('self');
      icon.width=icon.height=44;
      icon.dataset.glyph=member && Expedition.classes[member.kind]?member.kind:'runes';
      icon.setAttribute('aria-hidden','true');
      if(member)Identity.writeName(title,member);else title.textContent='空席';
      subtitle.textContent=member?(Expedition.classes[member.kind]?.name||'法师'):'等待好友加入';
      type.textContent=member?(slot===0?'房主':'队员')+(slot===self?' · 你':''):'';
      if(member)row.style.setProperty('--member-tone',Identity.color(member));
      label.append(title,subtitle);row.append(icon,label,type);fragment.append(row);
    }
    table.replaceChildren(fragment);
    window.paintUiGlyphs?.(table);
  }
  function render(next) {
    room=next || (typeof Net!=='undefined'?Net.info():idle);
    const players=Array.isArray(room.players)?room.players:[];
    const connected=room.status==='ready' && (room.role==='host'||room.role==='client');
    const host=connected && room.role==='host';
    const busy=pending || room.status==='connecting';
    const guest=connected && !host;
    renderMap(connected?room.mapId:hooks.getMap?.(),guest,busy);
    renderHeat(connected?room.heat:hooks.getHeat?.(),guest||busy);
    renderRematch(hooks.game?.(),room);
    const count=players.length;
    const current=hooks.getKind?.() || 'fire';
    for(const b of dialog.querySelectorAll('[data-net-class]')){
      b.setAttribute('aria-pressed',String(current===b.dataset.netClass));
      b.disabled=busy;
    }
    // A guest can return to the lobby to choose a class; the host owns the run.
    byId('startBtn').disabled=guest || busy;
    setText(byId('startBtn').querySelector('strong'),guest?'等待房主出战':host?'开始联机战斗':'进入战场');
    setText(byId('onlineBtn').querySelector('strong'),connected?'我的房间':'联机大厅');
    byId('netEntry').hidden=connected;
    byId('netRoom').hidden=!connected;
    const ff=byId('netFriendlyFire');
    ff.disabled=!host;
    ff.setAttribute('aria-checked',String(room.friendlyFire===true));
    setText(ff,'友军伤害：'+(room.friendlyFire?'开启（硬核互坑）':'关闭（纯合作）'));
    ff.title=host?'切换全队友军伤害规则':'由房主设置';
    byId('netCreate').disabled=busy;
    byId('netJoin').disabled=busy;
    byId('netCodeInput').disabled=busy;
    for(const field of byId('netRelay').querySelectorAll('input,button'))field.disabled=busy||connected;
    byId('netCopyInvite').hidden=!host;
    if(connected)byId('netInviteNotice').hidden=true;
    byId('netCode').value=connected?room.code:'';
    byId('netBegin').hidden=!host;
    byId('netAwaitHost').hidden=!guest;
    byId('netLeave').hidden=!connected&&!busy;
    setText(byId('netLeave'),connected?(host?'解散房间':'离开房间'):'取消连接');
    setText(byId('netHumanCount'),count+' / 4 位玩家');
    setText(byId('squadCaption'),connected?'真人联机小队':'三人法师小队');
    setText(byId('squadFormation'),connected?count+' / 4 位真人':'1 玩家 + 2 AI');
    setText(byId('squadHint'),connected?'以当前在线阵容出战，怪潮随人数变化。':'两位 AI 队友将携不同流派一同出战。');
    // Mode controls remain usable by the room owner behind this dialog.
    for(const btn of byId('variantSelector').querySelectorAll('button'))btn.disabled=guest;
    const ping=byId('netPing');
    ping.hidden=!connected;
    if(connected){
      seatList(players,room.self);
      const label=host?'房主':'联机';
      const delay=Number.isFinite(room.ping)?Math.max(0,Math.round(room.ping))+' ms':'— ms';
      setText(byId('netPingRole'),label);
      setText(byId('netPingValue'),delay);
      ping.title=room.code+' · 点击复制房间 ID';
      ping.setAttribute('aria-label',label+'，延迟 '+delay+'，复制房间 ID');
    }else lastRoster='';
    const diagnostic=byId('netDiagnostic');
    if(busy||connected)localCheck=null;
    byId('netRTCCheck').disabled=busy||connected;
    const connectionText=localCheck?.message || room.diagnostic || '等待创建或加入房间。';
    if(diagnostic.textContent!==connectionText)Identity.writeNotice(diagnostic,connectionText);
    diagnostic.parentElement.dataset.state=localCheck?(localCheck.ok?'ready':'error'):
      room.error?'error':busy?'connecting':connected?'ready':'idle';
    footerMessage(localCheck?'':room.error || message || (connected && host?'将邀请链接发给好友，即可加入。':''));
  }
  function open() {
    if(dialog.open||hooks.canOpen?.()===false)return;
    render();
    dialog.showModal();
  }
  function close() {if(dialog.open)dialog.close();}
  function showCredential(visible) {
    byId('netRelayPassword').type=visible?'text':'password';
    const button=byId('netRelayEye');
    button.setAttribute('aria-pressed',String(visible));
    button.title=visible?'隐藏中继密码':'显示中继密码';
    button.setAttribute('aria-label',button.title);
  }
  function offerInvite(invite) {
    const cfg=invite.config;
    byId('netRelayUrl').value=cfg?.url||'';
    byId('netRelayUser').value=cfg?.user||'';
    byId('netRelayPassword').value=cfg?.cred||'';
    showCredential(false);
    if(!invite.matched)return;
    if(invite.room)byId('netCodeInput').value=invite.room;
    const notice=byId('netInviteNotice');
    let text='';
    if(invite.room && invite.imported)text='已通过邀请链接自动加载房间号与中继配置，点击加入即可开黑';
    else if(invite.room)text='已加载邀请房间号，点击加入即可开黑。';
    else if(invite.imported)text='已加载邀请中的 TURN 配置，请填写要加入的房间号。';
    if(invite.error)text+=(text?' ':'')+invite.error;
    if(!invite.persistent)text+=' 浏览器未能写入本地存储，此配置仅在本页生效。';
    notice.dataset.state=invite.error?'warning':'ready';
    setText(notice,text);
    notice.hidden=!text;
    if(!pending && room.status==='idle')open();
  }
  function applyRelaySettings(persist=false) {
    try{
      const cfg=RelayInvite.normalize({url:byId('netRelayUrl').value,user:byId('netRelayUser').value,cred:byId('netRelayPassword').value});
      Net.configureRelay(cfg);
      if(persist){
        relayPersistent=RelayInvite.save(cfg).persistent;
        activeRelay=cfg;
        showCredential(false);
      }
    }catch(error){
      byId('netRelay').open=true;
      status(error.message||'请检查自定义 TURN 地址和凭据。',false);
      return false;
    }
    return true;
  }
  async function connect(joining) {
    if(pending||room.status==='ready'||room.status==='connecting')return;
    localCheck=null;
    render();
    const input=byId('netCodeInput');
    const code=input.value.trim().toLowerCase();
    if(joining&&!code){input.focus();return;}
    if(!applyRelaySettings(true))return;
    pending=true;
    const ticket=++action;
    byId('netRelay').open=false;
    status(joining?'正在连接房主…':'正在创建房间…',false);
    render();
    try {
      const ok=joining?await hooks.onJoin(code):await hooks.onCreate();
      if(ticket!==action)return;
      message=ok===false?'连接未完成，可重新尝试。':!relayPersistent?'浏览器未能写入本地存储，中继设置仅在本页生效。':'';
    }catch{
      if(ticket===action)message='连接未完成，请检查网络和房间 ID 后重试。';
    }finally{
      if(ticket===action){pending=false;render();}
    }
  }
  async function copyText(value) {
    try {
      if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);return true;}
    }catch{}
    const field=document.createElement('textarea'),previous=document.activeElement;
    field.value=value;field.readOnly=true;
    field.className='clipboard-fallback';
    (dialog.open?dialog:document.body).append(field);
    try{
      field.focus({preventScroll:true});field.select();
      return document.execCommand('copy');
    }catch{return false;}
    finally{field.value='';field.remove();previous?.focus({preventScroll:true});}
  }
  async function copyInvite() {
    const code=room.code;
    if(room.role!=='host'||room.status!=='ready'||!code)return;
    try{
      const copied=await copyText(RelayInvite.makeLink(code,activeRelay));
      if(room.code===code)status(copied?'邀请链接已复制。':'剪贴板不可用，可点击“仅复制房间号”。');
    }catch(error){status(error.message);}
  }
  async function copyCode() {
    const code=room.code;
    if(room.status!=='ready'||!code)return;
    const copied=await copyText(code);
    if(room.code!==code)return;
    if(!copied&&dialog.open){byId('netCode').focus();byId('netCode').select();}
    clearTimeout(copyTimer);
    setText(byId('netCopy'),copied?'已复制':'选择 ID');
    status(copied?'房间 ID 已复制':('房间 ID 为 '+code+'，可手动复制。'));
    copyTimer=setTimeout(()=>{setText(byId('netCopy'),'仅复制房间号');},1500);
  }
  function wait(ready,total,chosen=false) {
    const line=byId('netUpgradeWait');
    line.hidden=total<=0;
    const pending=total>0 && chosen;
    setText(line,total>0
      ?(pending?'已选定，等待队友':'全队战术暂停')+' · 已选择 '+ready+' / '+total
      :'');
    const grid=byId('choiceGrid');
    grid.classList.toggle('net-chosen',pending);
    for(const b of grid.querySelectorAll('[data-choice]'))b.disabled=pending;
  }
  function cooldown(time) {
    const left=Math.max(0,Number(time)||0);
    setText(byId('ultStatus'),left>0?left.toFixed(1)+' s':'就绪');
    setText(byId('touchUlt'),left>0?Math.ceil(left)+'s':'大招');
    byId('touchUlt').disabled=left>0;
  }
  function bind(callbacks) {
    hooks=callbacks;
    bindHeat();
    for(const id of ['menuMap','netMap']){
      const select=byId(id);
      const options=Object.entries(MapThemes.defs).map(([key,map])=>{
        const option=document.createElement('option');
        option.value=key;
        option.textContent=map.name+(key==='forest'?'（标准）':'');
        return option;
      });
      select.replaceChildren(...options);
      select.addEventListener('change',()=>{
        if(select.disabled)return;
        hooks.onMap?.(select.value);
        render();
      });
    }
    byId('rematchReady').addEventListener('click',()=>{
      if(!byId('endRematch').hidden&&!byId('rematchReady').disabled)hooks.onReady?.();
    });
    byId('rematchStart').addEventListener('click',()=>{
      if(!byId('endRematch').hidden&&room.role==='host')hooks.onRematch?.();
    });
    Identity.bind([byId('menuNickname'),byId('netNickname')],Net.rename);
    document.addEventListener('arcane-title-change',()=>{
      if(room.role!=='solo')Net.profile(myProfile());
      const g=hooks.game?.(),actor=g?.team?.find(a=>a.id===0);
      if(actor&&!g.online){actor.titleId=Identity.equipped();Expedition.register(g,actor);}
    });
    byId('netFriendlyFire').addEventListener('click',()=>Net.setFriendlyFire(!room.friendlyFire));
    byId('onlineBtn').addEventListener('click',open);
    byId('netLobbyClose').addEventListener('click',close);
    dialog.addEventListener('close',()=>showCredential(false));
    byId('netRelayEye').addEventListener('click',()=>showCredential(byId('netRelayPassword').type==='password'));
    byId('netRelaySave').addEventListener('click',()=>{
      localCheck=null;
      if(!applyRelaySettings(true))return;
      status(!relayPersistent?'浏览器未能写入本地存储，设置仅在本页生效。':activeRelay?'中继设置已保存到此浏览器。':'已清除本机的中继设置。',false);
    });
    window.addEventListener('hashchange',()=>{
      const invite=RelayInvite.consume();
      if(invite.matched)offerInvite(invite);
    });
    byId('netCreate').addEventListener('click',()=>connect(false));
    byId('netRTCCheck').addEventListener('click',()=>{
      if(pending||room.status!=='idle')return;
      localCheck=null;
      localCheck=applyRelaySettings()?Net.checkWebRTC():{ok:false,message};
      message='';
      render();
    });
    byId('netJoinForm').addEventListener('submit',e=>{e.preventDefault();connect(true);});
    byId('netLeave').addEventListener('click',()=>{
      ++action;pending=false;localCheck=null;message='';hooks.onLeave();render();
    });
    byId('netBegin').addEventListener('click',()=>{
      if(room.status==='ready'&&room.role==='host'){close();hooks.onStart();}
    });
    byId('netCopy').addEventListener('click',copyCode);
    byId('netCopyInvite').addEventListener('click',copyInvite);
    byId('netPing').addEventListener('click',copyCode);
    for(const b of dialog.querySelectorAll('[data-net-class]')){
      b.addEventListener('click',()=>{hooks.onKind?.(b.dataset.netClass);render();});
    }
    render();
  }
  return {bind,render,renderRematch,open,close,offerInvite,isOpen:()=>dialog.open,wait,cooldown,status};
})();

const Online = (() => {
  let hooks,info,run=0,generation=0,roundNumber=0,barrier=null,guestRound=null;
  const inputs=new Map();
  const guestCallouts=new Map();
  const seatKeys=new Map(),activeKeys=new Map(),parked=new Map(),readySlots=new Set();
  const finishers=new Map();
  let rematchRevision=0,guestBoard=null,guestEligible=true;
  let signalSequence=0;
  const validCallout=id=>Number.isInteger(id)&&id>=1&&id<=4;
  const calloutText=['','集合！','小心友伤！','救命！','漂亮！'];
  const member=(g,slot)=>g?.team.find(a=>a.id===slot);
  function announce(g,text) {
    if(typeof battleNotice==='function')battleNotice(g,text);
    else hooks.notice(text);
  }
  function addMember(g,slot,profile) {
    const anchor=g.team.find(a=>a.hp>0)||{x:g.w/2,y:g.h/2};
    const angle=slot*Math.PI/2;
    const x=Math.min(g.w-28,Math.max(28,anchor.x+32*Math.cos(angle)));
    const y=Math.min(g.h-28,Math.max(28,anchor.y+32*Math.sin(angle)));
    const actor=hooks.makeActor(slot,profile.kind,x,y);
    g.team.push(actor);
    g.team.sort((a,b)=>a.id-b.id);
    return actor;
  }
  function activeHost(){
    const g=hooks.game();
    return info.role==='host'&&g?.online&&g.runId===run&&g.mode!=='menu'?g:null;
  }
  function lookupReturn(key){
    const clock=performance.now();
    for(const [id,record] of parked)if(record.expires<=clock)parked.delete(id);
    return key?parked.get(key):null;
  }
  function catchUp(g,a,record){
    const completed=Math.max(0,g.level-1+(g.bossDraftsCompleted||0)-
      (barrier&&g.upgradeSource!=='boss'?1:0));
    let due=completed-(a.draftCredits||0);
    if(due<=0)return;
    if(record?.cards&&record.round!==barrier?.id){
      Combat.apply(g,record.cards[record.pick??0],a);due--;
    }
    while(due>0){
      const cards=Combat.choices(g,a);
      if(cards.every(c=>c.enchant==='mastery')){
        const book=Object.entries(a.spells).filter(([id])=>!Combat.draftBudget(a).banned.includes('spell:'+id)).map(([,s])=>s);
        const each=Math.floor(due/book.length),remainder=due%book.length;
        book.forEach((s,i)=>{s.en.mastery=(s.en.mastery||0)+each+Number(i<remainder);delete s.bladeSpec;});
        break;
      }
      const preferred=cards.find(c=>c.evolution)||cards.find(c=>c.double)||
        cards.find(c=>!c.enchant&&c.spell===Combat.startSpell[a.kind])||
        cards.find(c=>!c.enchant)||cards[0];
      Combat.apply(g,preferred,a);due--;
    }
    a.draftCredits=completed;
  }
  function refreshBoard(g,broadcast=true){
    const players=Net.info().players.map(({slot,nickname,kind,titleId})=>({slot,nickname,kind,titleId}));
    const ready=players.map(p=>p.slot).filter(id=>readySlots.has(id));
    g.rematch={revision:++rematchRevision,players,ready};
    hooks.onRematch?.(g.rematch);
    if(broadcast)Net.send('rematch',{run,state:g.rematch});
  }
  function hostReady(slot){
    const g=activeHost();
    if(!g||g.mode!=='over'||readySlots.has(slot)||!Net.info().players.some(p=>p.slot===slot))return false;
    readySlots.add(slot);refreshBoard(g);return true;
  }
  function readyNext(){
    if(info.role==='host')return hostReady(0);
    if(info.role==='client'&&hooks.game()?.mode==='over'&&run&&!guestBoard?.ready.includes(info.self))
      return Net.send('readyNext',{run});
    return false;
  }
  function guestView(g){
    if(!g)return g;
    g.resultEligible=guestEligible;
    if(g.mode==='over'){
      if(g.rematch&&(!guestBoard||g.rematch.revision>guestBoard.revision))guestBoard=g.rematch;
      if(guestBoard)g.rematch=guestBoard;
    }
    return g;
  }
  function hostStart(g){
    inputs.clear();clearBarrier();roundNumber=0;
    parked.clear();activeKeys.clear();finishers.clear();readySlots.clear();rematchRevision=0;
    run=++generation;g.runId=run;g.selfId=0;
    const room=Net.info(),people=room.players;
    g.mapId=room.mapId||'forest';
    g.heat=Heat.normalize(room.heat);
    g.bossDraftsCompleted=0;g.rematch=null;
    g.friendlyFire=room.friendlyFire;
    g.team=g.team.filter(a=>people.some(p=>p.slot===a.id));
    for(const p of people){
      const a=member(g,p.slot)||addMember(g,p.slot,p);
      a.talents={...p.talents};
      a.draftCredits=0;
      if(seatKeys.has(p.slot))activeKeys.set(p.slot,seatKeys.get(p.slot));
      Sim.setHuman(g,a,p,true);
    }
    World.rebalance(g);
  }
  function announceRun(g,slot,eligible=true,returningActor=null){
    Net.send('run',{run,eligible,frame:Snapshots.pack(g,returningActor,slot)},slot);
  }
  function setCallout(g,actor,id){
    if(!actor||g.mode!=='game'||!validCallout(id))return false;
    // The same game clock drives both throttling and expiry, including tactical pauses.
    if((actor.calloutUntil||0)>g.time+2.15)return false;
    actor.callout=id;actor.calloutUntil=g.time+2.5;
    return true;
  }
  function hostCallout(slot,id){
    const g=activeHost(), a=member(g,slot);
    if(!a?.human||!setCallout(g,a,id))return false;
    Net.send('callout',{run,slot,id,owner:a.participantId,until:a.calloutUntil});
    announce(g,Identity.name(a)+' · '+calloutText[id]);
    return true;
  }
  function signal(id){
    const g=hooks.game();
    if(!validCallout(id)||g?.mode!=='game')return false;
    if(info.role==='client'){
      return !!run&&Net.send('callout',{run,id,seq:++signalSequence});
    }
    if(info.role==='host'&&g.online)return hostCallout(0,id);
    if(!setCallout(g,g.team[0],id))return false;
    announce(g,Identity.name(g.team[0],Identity.get())+' · '+calloutText[id]);
    return true;
  }
  function hostMode(g,mode){
    if(info.role!=='host'||g.runId!==run)return;
    if(mode==='menu'||mode==='over')clearBarrier();
    if(mode==='menu'){
      Net.send('lobby',{run});run=0;inputs.clear();parked.clear();readySlots.clear();activeKeys.clear();finishers.clear();barrier=null;return;
    }
    if(mode==='over'){
      lookupReturn(null);
      for(const [slot,key] of activeKeys)finishers.set(key,member(g,slot));
      for(const [key,record] of parked)finishers.set(key,record.actor);
      refreshBoard(g,false);
    }
    const kind={game:'resume',pause:'pause',over:'end'}[mode];
    if(kind)Net.send(kind,{run,frame:Snapshots.pack(g)});
    for(const state of inputs.values()){
      state.time=-Infinity;
      state.blink=state.input.blink;state.ult=state.input.ult;
    }
  }
  function remotes(g,dt){
    const t=performance.now();
    for(const a of g.team){
      if(a.id===0||!a.human)continue;
      const state=inputs.get(a.id);
      const fresh=state && t-state.time<=350;
      const p=fresh?state.input:{x:0,y:0,auto:a.auto!==false,aimX:a.aim?.x,aimY:a.aim?.y};
      Sim.control(g,a,p,dt);
      // Echo the guest's own input clock at the last simulated movement tick.
      // It is used for drawing on that guest only, never to set host delta time.
      if(fresh&&p.moveStamp>0){
        if(state.applied!==p.seq){a.moveStamp=p.moveStamp;state.applied=p.seq;}
        a.moveStamp+=dt*1000;
      }
      if(!state)continue;
      if(fresh&&p.blink>state.blink)Sim.blink(g,a,p);
      if(fresh&&p.ult>state.ult)Sim.ultimate(g,a);
      state.blink=state.input.blink;state.ult=state.input.ult;
    }
  }
  function receiveInput(slot,p){
    const g=activeHost();
    if(!g||!member(g,slot)?.human||p.run!==run)return;
    if(g.mode==='level'&&expireDraft(g,barrier))return;
    let state=inputs.get(slot);
    if(!state){state={blink:0,ult:0};inputs.set(slot,state);}
    state.input=p;state.time=performance.now();
    if(g.mode!=='game'){state.blink=p.blink;state.ult=p.ult;state.time=-Infinity;}
  }
  function wireCard(card){
    return [card.spell,card.enchant||'',card.level,(card.evolution?1:0)|(card.double?2:0)];
  }
  function readCards(cards){
    if(!Array.isArray(cards)||cards.length!==3)return null;
    const result=[];
    for(const row of cards){
      if(!Array.isArray(row))return null;
      const [spell,tag,level,flags]=row;
      if(!Object.hasOwn(Combat.spells,spell)||!Number.isSafeInteger(level)||level<1||
         !Number.isInteger(flags)||flags<0||flags>3||typeof tag!=='string'||
         (tag&&!Object.hasOwn(Combat.enchants,tag)))return null;
      const actor=member(Snapshots.latest,info.self);
      result.push(Combat.cardFor(spell,tag,level,!!(flags&1),!!(flags&2),actor));
    }
    return result;
  }
  function seats(g){return g.team.filter(a=>a.human);}
  const draftWindowMs=15000;
  function clearBarrier(){
    if(barrier?.timer)clearTimeout(barrier.timer);
    barrier=null;
  }
  function expireDraft(g,b){
    if(!b||barrier!==b||!b.deadline||g.mode!=='level')return false;
    if(performance.now()<b.deadline)return false;
    for(const a of seats(g))if(!b.picks.has(a.id))b.picks.set(a.id,0);
    updateBarrier(g);
    return true;
  }
  function startDraftClock(g){
    const b=barrier;
    if(!b||b.deadline||seats(g).length<2)return;
    b.deadline=performance.now()+draftWindowMs;
    const check=()=>{
      if(barrier!==b||activeHost()!==g)return;
      if(!expireDraft(g,b)&&g.mode==='level')b.timer=setTimeout(check,Math.max(1,Math.ceil(b.deadline-performance.now())));
    };
    b.timer=setTimeout(check,draftWindowMs);
  }
  function draftView(){
    const b=info.role==='host'?barrier:guestRound;
    if(!b)return null;
    const host=info.role==='host';
    const budget=host?Combat.draftBudget(member(hooks.game(),0)):b;
    return {rerolls:budget.rerolls,banishes:budget.banishes,locked:host?b.picks.has(0):b.chosen||b.pending,
      seconds:b.deadline?Math.max(0,Math.ceil((b.deadline-performance.now())/1000)):null};
  }
  function progress(g){
    const human=seats(g);
    const ms=barrier.deadline?Math.max(0,Math.ceil(barrier.deadline-performance.now())):null;
    return {run,round:barrier.id,ms,ready:human.filter(a=>barrier.picks.has(a.id)).length,total:human.length};
  }
  function offer(slot,g){
    const cards=barrier.cards.get(slot), counts=progress(g);
    if(slot===0)hooks.onLevel(cards,counts.ready,counts.total,barrier.picks.has(0));
    else {
      const {rerolls,banishes}=Combat.draftBudget(member(g,slot));
      Net.send('level',{...counts,cards:cards.map(wireCard),chosen:barrier.picks.has(slot),
        rev:barrier.revs.get(slot)||0,rerolls,banishes},slot);
    }
  }
  function updateBarrier(g){
    if(!barrier)return;
    const counts=progress(g);
    for(const a of seats(g)){
      const chosen=barrier.picks.has(a.id);
      if(a.id===0)hooks.onWait(counts.ready,counts.total,chosen);
      else Net.send('pickState',{...counts,chosen},a.id);
    }
    if(counts.ready!==counts.total)return;
    const completed=barrier;
    clearBarrier();
    if(g.upgradeSource==='boss')g.bossDraftsCompleted=(g.bossDraftsCompleted||0)+1;
    for(const a of g.team){
      const options=completed.cards.get(a.id);
      const i=completed.picks.get(a.id)??0;
      Combat.apply(g,options[i],a);
      a.draftCredits=(a.draftCredits||0)+1;
    }
    hooks.resumeHost();
  }
  function beginLevel(g){
    clearBarrier();
    barrier={id:++roundNumber,cards:new Map(),picks:new Map(),revs:new Map(),deadline:0,timer:0};
    for(const a of g.team)barrier.cards.set(a.id,Combat.choices(g,a));
    startDraftClock(g);
    offer(0,g);
    const frame=Snapshots.pack(g);
    Net.send('sync',{run,frame});
    for(const a of seats(g))if(a.id!==0)offer(a.id,g);
  }
  function choose(slot,i,rev=0){
    const g=activeHost();
    if(!g||g.mode!=='level'||!barrier||barrier.picks.has(slot)||!member(g,slot)?.human||
      !Number.isInteger(i)||i<0||i>2)return;
    if(expireDraft(g,barrier))return;
    if((barrier.revs.get(slot)||0)!==rev){offer(slot,g);return;}
    barrier.picks.set(slot,i);updateBarrier(g);
  }
  function pick(i){
    if(info.role==='host'&&barrier)choose(0,i,barrier.revs.get(0)||0);
    else if(info.role==='client'&&guestRound&&!guestRound.chosen&&!guestRound.pending&&Number.isInteger(i)&&i>=0&&i<3){
      if(Net.send('pick',{run,round:guestRound.id,choice:i,rev:guestRound.rev})){
        guestRound.chosen=true;hooks.onWait(guestRound.ready,guestRound.total,true);
      }
    }
  }
  function hostEdit(slot,action,choice,rev){
    const g=activeHost();
    if(!g||g.mode!=='level'||!barrier||!barrier.cards.has(slot)||barrier.picks.has(slot))return false;
    if(expireDraft(g,barrier))return false;
    const current=barrier.revs.get(slot)||0;
    const changed=current===rev&&Combat.editDraft(g,member(g,slot),barrier.cards.get(slot),action,choice);
    if(changed){barrier.cards.set(slot,changed);barrier.revs.set(slot,current+1);}
    offer(slot,g);
    return !!changed;
  }
  function edit(action,choice=0){
    if(info.role==='host'&&barrier)return hostEdit(0,action,choice,barrier.revs.get(0)||0);
    if(info.role!=='client'||!guestRound||guestRound.chosen||guestRound.pending)return false;
    guestRound.pending=Net.send('draft',{run,round:guestRound.id,rev:guestRound.rev,action,choice});
    return guestRound.pending;
  }
  function guestDeadline(ms){
    return Number.isFinite(ms)?performance.now()+Math.max(0,Math.min(draftWindowMs,ms)-(Number(info.ping)||0)/2):0;
  }
  function clientFrame(p,kind){
    if(!p.frame||p.frame.run!==run||!Snapshots.push(p.frame))return false;
    hooks.onWorld(guestView(Snapshots.sample()),kind);
    return true;
  }
  function message(type,p,slot){
    if(!p||!Number.isSafeInteger(p.run))return;
    if(info.role==='host'){
      if(type==='readyNext'&&p.run===run)hostReady(slot);
      if(type==='pick'&&p.run===run&&p.round===barrier?.id)choose(slot,p.choice,p.rev||0);
      if(type==='draft'&&p.run===run&&p.round===barrier?.id)hostEdit(slot,p.action,p.choice,p.rev);
      if(type==='callout'&&p.run===run)hostCallout(slot,p.id);
      return;
    }
    if(info.role!=='client')return;
    if(type==='waiting'&&!run){hooks.notice('本局已结束，等待房主开启下一局');return;}
    if(type==='run'){
      if(p.run<=run&&run!==0)return;
      Snapshots.reset();guestRound=null;guestBoard=null;guestEligible=p.eligible!==false;guestCallouts.clear();run=p.run;
      clientFrame(p,'run');return;
    }
    if(p.run!==run||!run)return;
    if(type==='rematch'){
      const state=Snapshots.rematchState(p.state);
      if(state&&(!guestBoard||state.revision>guestBoard.revision)){
        guestBoard=state;hooks.onRematch?.(state);
      }
      return;
    }
    if(type==='lobby'){
      run=0;guestRound=null;Snapshots.reset();hooks.onMenu('房主已返回大厅');return;
    }
    if(type==='callout'){
      if(Number.isInteger(p.slot)&&p.slot>=0&&p.slot<4&&validCallout(p.id)&&Number.isFinite(p.until)){
        guestCallouts.set(p.slot,{id:p.id,owner:p.owner,until:p.until});
      }
      return;
    }
    if(type==='level'){
      const cards=readCards(p.cards);
      if(!cards||!Number.isSafeInteger(p.round))return;
      const rev=p.rev||0;
      if(guestRound&&(p.round<guestRound.id||(p.round===guestRound.id&&rev<guestRound.rev)))return;
      guestRound={id:p.round,rev,ready:p.ready,total:p.total,chosen:!!p.chosen,pending:false,
        rerolls:Math.max(0,Math.min(5,p.rerolls||0)),banishes:p.banishes===1?1:0,deadline:guestDeadline(p.ms)};
      hooks.onLevel(cards,p.ready,p.total,guestRound.chosen);
    }else if(type==='pickState'&&guestRound?.id===p.round){
      guestRound.ready=p.ready;guestRound.total=p.total;guestRound.chosen=guestRound.chosen||!!p.chosen;
      guestRound.deadline=guestDeadline(p.ms);
      hooks.onWait(p.ready,p.total,guestRound.chosen);
    }else if(['pause','resume','end','sync'].includes(type)){
      if(type!=='sync')guestRound=null;
      clientFrame(p,type);
    }
  }
  function bind(callbacks){
    hooks=callbacks;info=Net.info();
    Net.bind({
      canSetMap:()=>!activeHost(),
      resumeProfile(key,p){
        const g=activeHost();
        if(!g||!key)return p;
        if(g.mode==='over'){
          const actor=finishers.get(key);
          return actor?{...p,kind:actor.kind}:p;
        }
        const slot=[...activeKeys].find(([,k])=>k===key)?.[0];
        const actor=member(g,slot)||lookupReturn(key)?.actor;
        return actor?{...p,kind:actor.kind,talents:actor.talents}:p;
      },
      onRoom(next){
        info=next;
        if(next.role==='host'){
          const g=activeHost();
          if(g)g.friendlyFire=next.friendlyFire;
        }
        if(next.role==='client')for(const slot of guestCallouts.keys())if(!next.players.some(p=>p.slot===slot))guestCallouts.delete(slot);
        hooks.onRoom(next);
      },
      onJoin(slot,profile,replacingLink,key,handshakeRetry=replacingLink){
        if(key)seatKeys.set(slot,key);
        const g=activeHost();if(!g)return;
        const record=lookupReturn(key);
        if(g.mode==='over'){
          const eligible=finishers.has(key);
          refreshBoard(g);announceRun(g,slot,eligible,finishers.get(key));
          return;
        }
        const existing=member(g,slot);
        const actor=existing||record?.actor||addMember(g,slot,profile);
        if(record&&!existing){
          actor.id=slot;actor.rescuers=0;actor.moving=false;actor.glideX=actor.glideY=0;
          g.team.push(actor);g.team.sort((a,b)=>a.id-b.id);
          World.prepareHero(g,actor);
        }
        if(key){parked.delete(key);activeKeys.set(slot,key);}
        inputs.delete(slot);
        actor.moveStamp=0;
        if(!existing&&!record)actor.talents={...profile.talents};
        Sim.setHuman(g,actor,profile,!existing&&!record);
        Expedition.register(g,actor);
        if(!existing){
          if(!record)hooks.onFirstControl?.(actor);
          catchUp(g,actor,record);
          World.rebalance(g);
        }
        // A transport retry can replay a welcome for an already admitted actor.
        if(!handshakeRetry||(!existing&&!record)){
          actor.dropX=actor.x;actor.dropY=actor.y;actor.dropUntil=g.time+3;
          if(actor.hp>0)actor.invuln=Math.max(3,actor.invuln||0);
          announce(g,(actor.titleId?Identity.name(actor):'【'+actor.nickname+'】')+'已空降支援！');
        }
        announceRun(g,slot);
        if(barrier){
          if(!barrier.cards.has(slot)){
            const sameRound=record&&record.round===barrier.id;
            barrier.cards.set(slot,sameRound?record.cards:Combat.choices(g,actor));
            if(sameRound)barrier.revs.set(slot,record.rev||0);
            if(sameRound&&Number.isInteger(record.pick))barrier.picks.set(slot,record.pick);
          }
          startDraftClock(g);
          if(!expireDraft(g,barrier)){offer(slot,g);updateBarrier(g);}
        }
      },
      onLeave(slot,nickname,key){
        inputs.delete(slot);seatKeys.delete(slot);readySlots.delete(slot);
        const issued=activeKeys.get(slot);activeKeys.delete(slot);
        const g=activeHost();if(!g)return;
        if(g.mode==='over'){refreshBoard(g);return;}
        const actor=member(g,slot);
        lookupReturn(key);
        if(key&&key===issued&&actor&&!parked.has(key)){
          parked.set(key,{actor,expires:performance.now()+120000,
            round:barrier?.id,cards:barrier?.cards.get(slot),pick:barrier?.picks.get(slot),rev:barrier?.revs.get(slot)});
        }
        if(!actor)return;
        Reactions.forgetActor?.(g,actor);
        g.team=g.team.filter(a=>a!==actor);
        for(const group of ['shots','zones','scorches','decoys','voltLinks']){
          if(g[group])g[group]=g[group].filter(fx=>fx.spec?.owner!==actor && fx.ownerId!==slot);
        }
        if(barrier){barrier.cards.delete(slot);barrier.picks.delete(slot);barrier.revs.delete(slot);}
        World.rebalance(g);
        announce(g,Identity.name(actor,nickname)+' 已离开战斗');
        if(Sim.wiped(g)){clearBarrier();hooks.onWipe();return;}
        if(barrier)updateBarrier(g);
      },
      onProfile(slot,p){
        const g=activeHost();if(!g)return;
        if(g.mode==='over'){refreshBoard(g);return;}
        const actor=member(g,slot);if(!actor)return;
        Sim.setHuman(g,actor,p,false);
        Expedition.register(g,actor);
      },
      onInput:receiveInput,onMessage:message,
      onSnapshot(p){if(info.role==='client'&&run&&p.run===run)Snapshots.push(p);},
      getInput(){return info.role==='client'&&run?{...hooks.input(),run}:null;},
      getSnapshot(){
        const g=activeHost();
        return g&&g.mode!=='over'?Snapshots.pack(g):null;
      },
      onClose(reason){
        const hadRun=Boolean(run);run=0;clearBarrier();guestRound=null;inputs.clear();guestCallouts.clear();Snapshots.reset();
        guestBoard=null;parked.clear();activeKeys.clear();finishers.clear();seatKeys.clear();readySlots.clear();
        if(hadRun)hooks.onMenu(reason||'已离开房间');
        else if(reason)hooks.notice(reason);
      }
    });
  }
  function sample(now){
    if(info.role!=='client'||!run)return null;
    const playing=hooks.game()?.mode==='game';
    const g=guestView(Snapshots.sampleLive(now,info.self,playing?hooks.input():null,playing));
    if(!g||!guestCallouts.size)return g;
    // The reliable event can precede its first snapshot. Overlay it on the guest's
    // interpolation clock without modifying the snapshot history.
    g.team=g.team.map(a=>{
      const cue=guestCallouts.get(a.id);
      if(!cue)return a;
      if(a.participantId!==cue.owner||g.time>=cue.until){guestCallouts.delete(a.id);return a;}
      if(g.time+0.001<cue.until-2.5||(a.calloutUntil||0)>=cue.until)return a;
      return {...a,callout:cue.id,calloutUntil:cue.until};
    });
    return g;
  }
  return {bind,hostStart,announceRun,hostMode,remotes,beginLevel,pick,edit,draftView,readyNext,signal,sample};
})();

const MobileInput = (() => {
  const neutral={x:0,y:0};
  let hooks,moveStick,aimStick,moveVector=neutral,aimVector=null;

  function drawKnob(stick,x,y){
    stick.knob.style.transform='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
  }
  function releaseMove(){
    moveVector=neutral;
    if(moveStick?.id==null)return;
    moveStick.id=null;
    moveStick.node.removeAttribute('data-engaged');
    drawKnob(moveStick,0,0);
  }
  function releaseAim(){
    if(aimStick?.id==null)return;
    const id=aimStick.id;
    aimStick.id=null;
    aimStick.node.removeAttribute('data-engaged');
    drawKnob(aimStick,0,0);
    window.removeEventListener('pointermove',moveAim,true);
    if(aimStick.node.hasPointerCapture?.(id))aimStick.node.releasePointerCapture(id);
  }
  function reset(clearDirection=false){
    releaseMove();
    releaseAim();
    if(clearDirection)aimVector=null;
  }
  function sync(){
    if(!hooks)return;
    const auto=hooks.getAuto();
    if(auto){
      aimVector=null;
      releaseAim();
    }
    const toggle=document.getElementById('touchCast');
    toggle.textContent=auto?'自动锁定':'手动瞄准';
    toggle.setAttribute('aria-pressed',String(auto));
    toggle.setAttribute('aria-label',auto?'切换为手动瞄准':'切换为自动锁定');
  }
  function track(stick,event){
    const dx=(event.clientX-stick.cx)/stick.limit,dy=(event.clientY-stick.cy)/stick.limit;
    const distance=Math.hypot(dx,dy), radius=Math.min(1,distance);
    const x=distance?dx/distance:0,y=distance?dy/distance:0;
    drawKnob(stick,x*radius*stick.limit,y*radius*stick.limit);
    if(stick===moveStick){
      const speed=Math.max(0,(radius-.05)/.95);
      moveVector=speed?{x:x*speed,y:y*speed}:neutral;
    }else if(radius>.18){
      if(hooks.getAuto())hooks.setAuto(false);
      aimVector={x,y,strength:Math.min(1,(radius-.18)/.82)};
      hooks.onAim?.(aimVector);
    }
  }
  function moveAim(event){
    if(aimStick.id!==event.pointerId)return;
    if(!hooks.canPlay()){reset(true);return;}
    track(aimStick,event);
  }
  function makeStick(node){
    return {node,knob:node.querySelector('.stick-knob'),id:null,cx:0,cy:0,limit:1};
  }
  function bindMove(arena){
    arena.addEventListener('touchstart',event=>{
      if(moveStick.id!==null||!hooks.canPlay()||document.querySelector('dialog[open]'))return;
      for(const touch of event.changedTouches){
        if(touch.target!==arena||touch.clientX>=window.innerWidth/2)continue;
        // A touch keeps its original target even when its finger crosses onto a HUD button.
        moveStick.id=touch.identifier;
        moveStick.cx=touch.clientX;
        moveStick.cy=touch.clientY;
        moveStick.node.style.left=touch.clientX+'px';
        moveStick.node.style.top=touch.clientY+'px';
        moveStick.node.dataset.engaged='true';
        moveStick.limit=Math.max(1,moveStick.node.getBoundingClientRect().width*.31);
        moveVector=neutral;
        if(event.cancelable)event.preventDefault();
        break;
      }
    },{passive:false});
    arena.addEventListener('touchmove',event=>{
      if(moveStick.id===null)return;
      if(!hooks.canPlay()){releaseMove();return;}
      for(const touch of event.changedTouches){
        if(touch.identifier!==moveStick.id)continue;
        track(moveStick,touch);
        if(event.cancelable)event.preventDefault();
        break;
      }
    },{passive:false});
    const finishMove=event=>{
      for(const touch of event.changedTouches){
        if(touch.identifier===moveStick.id){releaseMove();break;}
      }
    };
    arena.addEventListener('touchend',finishMove,{passive:true});
    arena.addEventListener('touchcancel',finishMove,{passive:true});
  }
  function bindAim(){
    const stick=aimStick,node=stick.node;
    node.addEventListener('pointerdown',event=>{
      if(!hooks.canPlay()||stick.id!==null||event.button!==0)return;
      event.preventDefault();
      const rect=node.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      stick.cx=rect.left+rect.width/2;stick.cy=rect.top+rect.height/2;
      stick.limit=Math.min(rect.width,rect.height)*.31;
      stick.id=event.pointerId;
      node.dataset.engaged='true';
      window.addEventListener('pointermove',moveAim,{capture:true,passive:true});
      // Window-level end/cancel handlers also cover browsers that drop pointer capture.
      try{node.setPointerCapture(event.pointerId);}catch{}
      track(stick,event);
    });
    node.addEventListener('lostpointercapture',event=>{
      if(stick.id!==event.pointerId)return;
      aimVector=null;
      releaseAim();
    });
    node.addEventListener('contextmenu',event=>event.preventDefault());
  }
  function action(id,perform){
    const button=document.getElementById(id);
    const invoke=()=>{if(hooks.canPlay()&&!button.disabled)perform();};
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||button.disabled||!hooks.canPlay())return;
      e.preventDefault();
      invoke();
    });
    // A secondary touch does not produce click on every browser. Pointerdown handles
    // fingers immediately; keyboard and assistive activation still receive a click.
    button.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType)invoke();});
    button.addEventListener('contextmenu',e=>e.preventDefault());
  }
  function bind(callbacks){
    if(hooks)return;
    hooks=callbacks;
    const root=document.documentElement;
    root.dataset.touchControls=String(DeviceProfile.touch);
    moveStick=makeStick(document.getElementById('touchPad'));
    aimStick=makeStick(document.getElementById('touchAim'));
    if(DeviceProfile.touch)bindMove(document.getElementById('arena'));
    bindAim();
    action('touchCast',()=>{hooks.setAuto(!hooks.getAuto());sync();});
    action('touchDash',()=>hooks.blink());
    action('touchUlt',()=>hooks.ultimate());
    const finish=e=>{
      if(aimStick.id===e.pointerId){
        if(e.type==='pointercancel')aimVector=null;
        releaseAim();
      }
    };
    window.addEventListener('pointerup',finish,true);
    window.addEventListener('pointercancel',finish,true);
    window.addEventListener('blur',()=>reset(true));
    window.addEventListener('pagehide',()=>reset(true));
    window.addEventListener('resize',()=>reset(true));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)reset(true);});
    document.addEventListener('toggle',event=>{
      if(event.target instanceof HTMLDialogElement && event.target.open)reset(true);
    },true);
    sync();
  }
  return {bind,move:()=>moveVector,aim:()=>aimVector,clearAim:()=>{aimVector=null;},reset,sync};
})();

const Spectate = (() => {
  let bar,label,rescue,button,onDown,runKey=null,locked=null;
  function bind(game,releaseInput){
    onDown=releaseInput;
    bar=document.getElementById('spectateBar');
    label=document.getElementById('spectateLabel');
    rescue=document.getElementById('spectateRescue');
    button=document.getElementById('spectateCycle');
    button.addEventListener('click',()=>cycle(game()));
  }
  function mode(value){
    if(bar&&value!=='game')bar.hidden=true;
    if(value==='menu'||value==='over'){runKey=null;locked=null;}
  }
  function actorKey(actor){return actor.participantId??actor.id;}
  function show(self,target){
    if(!bar)return;
    if(!target){if(!bar.hidden)bar.hidden=true;return;}
    const name='正在观战：'+(target.titleId?actorLabel(target):'【'+actorLabel(target)+'】');
    if(label.textContent!==name){
      Identity.writeNotice(label,name);
      label.title=name;
      bar.style.setProperty('--watch-color',Identity.color(target));
    }
    const percentage=Math.max(0,Math.min(99,Math.floor((self.rescueProgress||0)*100)));
    const text=(self.rescuers?self.rescuers+' 人正在救援':'等待队友救援')+' · '+percentage+'%';
    if(rescue.textContent!==text)rescue.textContent=text;
    if(bar.hidden)bar.hidden=false;
  }
  function target(g,self){
    const key=g.rewardKey||g.runId||'solo';
    if(key!==runKey){runKey=key;locked=null;}
    if(!self||self.hp>0){locked=null;show(self,null);return self;}
    let current=null,closest=null,shortest=Infinity;
    for(const actor of g.team){
      if(actor===self||actor.hp<=0)continue;
      if(actorKey(actor)===locked){current=actor;break;}
      const squared=(actor.x-self.x)**2+(actor.y-self.y)**2;
      if(squared<shortest){shortest=squared;closest=actor;}
    }
    current=current||closest;
    if(current&&locked===null)onDown?.();
    locked=current?actorKey(current):null;
    show(self,g.mode==='game'?current:null);
    return current||self;
  }
  function cycle(g,reverse=false){
    if(g.mode!=='game')return false;
    const self=g.team.find(a=>a.id===(g.selfId??0));
    if(!self||self.hp>0)return false;
    const current=target(g,self);
    if(current===self)return false;
    const live=g.team.filter(a=>a.hp>0).sort((a,b)=>a.id-b.id);
    const next=live[(live.indexOf(current)+(reverse?-1:1)+live.length)%live.length];
    locked=actorKey(next);
    show(self,next);
    return true;
  }
  function tab(event,g){
    if(event.code!=='Tab'||g.mode!=='game'||!bar||bar.hidden)return false;
    const origin=event.target;
    if(origin===button&&event.shiftKey)return true;
    if(origin!==button&&origin?.closest?.('button,input,select,textarea,summary,[contenteditable="true"],dialog'))return true;
    if(!event.repeat)cycle(g,event.shiftKey);
    event.preventDefault();
    return true;
  }
  return {bind,mode,target,tab};
})();

const Synergy = (() => {
  function spellElements(id, spell, enchant) {
    const elements=Reactions.spellElements({
      id, burn:enchant==='burn'||spell?.en?.burn, cold:enchant==='cold'||spell?.en?.cold
    });
    const added=enchant==='burn'?'fire':enchant==='cold'?'ice':null;
    return added&&elements.includes(added)?[added,...elements.filter(element=>element!==added)]:elements;
  }

  function allies(team,selfId) {
    return team.filter(a=>a.id!==selfId&&a.hp>0).map(a=>{
      const elements=new Set();
      for(const [id,spell] of Object.entries(a.spells||{})){
        for(const element of spellElements(id,spell))elements.add(element);
      }
      return {name:a.nickname||Expedition.classes[a.kind]?.name||'法师 '+(a.id+1),elements};
    });
  }

  function hints(card,self,partners) {
    const matches=[];
    for(const own of spellElements(card.spell,self.spells?.[card.spell],card.enchant)){
      for(const recipe of Reactions.recipes){
        const [a,b]=recipe.pair;
        const other=a===own?b:b===own?a:null;
        if(!other)continue;
        for(const partner of partners){
          if(partner.elements.has(other)){
            matches.push('可与【'+partner.name+'】的'+Reactions.elements[other]+'属性触发【'+recipe.name+'】');
          }
        }
      }
    }
    return matches;
  }

  function decorate(grid,cards,team,selfId) {
    const self=team.find(actor=>actor.id===selfId);
    if(!self)return;
    const partners=allies(team,selfId);
    if(!partners.length)return;
    for(let i=0;i<cards.length;i++){
      const matches=hints(cards[i],self,partners);
      if(!matches.length)continue;
      const button=grid.querySelector('[data-choice="'+i+'"]');
      const tag=document.createElement('span');
      tag.className='synergy-hint';
      tag.textContent='⚡ '+matches[0];
      button.insertBefore(tag,button.querySelector('em'));
      if(matches.length>1){
        button.title=matches.join('\n');
        button.setAttribute('aria-description',matches.slice(1).join('。'));
      }
    }
  }

  return {decorate};
})();

const $id = id => document.getElementById(id);
const arena = $id('arena');
const gameCtx = arena.getContext('2d', {alpha:false});
const classes = Expedition.classes;
const clampGame = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const timeLabel = seconds => {
  const whole = Math.max(0, Math.floor(seconds));
  return String(Math.floor(whole/60)).padStart(2,'0') + ':' + String(whole%60).padStart(2,'0');
};
const numLabel = value => Math.round(value || 0).toLocaleString('zh-CN');
const screenState = {width:1,height:1,dpr:1};
const renderLoad={crowded:false,scale:1,last:0,elapsed:0,frames:0,stable:0};
let nextMobileFrame=0, lastMobileRaf=0, mobileRafInterval=16.67, sceneDirty=true;
const pressed = new Set();
const pointer = {x:0,y:0,valid:false};
const controls = {muted:false,ffEnabled:false,ffPercent:15,auto:true};
let selectedClass='fire', G, choices=[], toastTimeout=0, lastHUD=0, lastBuildKey='', buffered=0;
let lastTime=performance.now(), menuSeconds=0;
let selectedVariant='classic', selectedMap='forest', selectedHeat=0, frameHandle=0, readingCodex=false, resumeAfterCodex=false;
let roomView={role:'solo',status:'idle',self:0,players:[]};
let guestPhase='menu', guestInspect=false, activeGuestRun=0, heardSound=0;
let hostAwayPause=false;
let resultKey='';
const actions={blink:0,ult:0};
const remoteSoundTypes=new Set(['missile','lightning','meteor','ice','laser','hit','gem','blink','boss','chest','nova','superconduct','blackhole','overload']);
function guest(){return roomView.role==='client';}
function localActor(){return G.team.find(a=>a.id===(G.selfId||0));}
function actorLabel(a) {
  return Identity.name(a,a.id===0?Identity.get():classes[a.kind].name);
}
function htmlText(text){
  return String(text).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}
function battleNotice(g,text){
  if(!g||!text||typeof text!=='string')return;
  const feed=g.notices||(g.notices=[]);
  if(feed.some(item=>item.text===text&&g.time-item.time<1))return;
  feed.push({id:(g.noticeNumber=(g.noticeNumber||0)+1),time:g.time,text:text.slice(0,84)});
  if(feed.length>4)feed.shift();
}
function myProfile() {
  return {kind:selectedClass,nickname:Identity.get(),titleId:Identity.equipped(),talents:Talents.profile(),palette:Object.fromEntries(Object.keys(Combat.spells).map(id=>[id,Palette.get(id)]))};
}
function changeClass(kind) {
  if(G.mode!=='menu'||!classes[kind])return;
  selectedClass=kind;G.selected=kind;updateClassUI(kind);
  if(roomView.status==='ready')Net.profile(myProfile());
  Sound.unlock();Sound.play('select');
}
function updateRoom(info) {
  roomView=info;
  if(G?.mode==='menu'){G.mapId=menuMap();G.heat=menuHeat();}
  Lobby.render(info);
  if(G?.mode==='menu')G.lobbyRoster=info.status==='ready'?info.players:[];
  if(G)syncControls();
  const locked=info.role==='client'&&info.status==='ready';
  for(const b of $id('variantSelector').querySelectorAll('button'))b.disabled=locked;
  $id('startBtn').disabled=locked||info.status==='connecting';
}
function menuMap() {
  return MapThemes.normalize(roomView.status==='ready'?roomView.mapId:selectedMap);
}
function menuHeat(){
  return roomView.status==='ready'?Heat.normalize(roomView.heat):selectedHeat;
}
function selectHeat(mask){
  if(G?.mode!=='menu'||guest()||roomView.status==='connecting'||!Heat.valid(mask))return;
  if(roomView.role==='host'&&!Net.setHeat(mask))return;
  selectedHeat=mask;
  G.heat=mask;
}
function selectMap(id) {
  if(G?.mode!=='menu'||guest()||roomView.status==='connecting'||!Object.hasOwn(MapThemes.defs,id))return;
  selectedMap=id;
  G.mapId=id;
  if(roomView.role==='host'&&roomView.status==='ready')Net.setMap(id);
  Lobby.render(roomView);
}

function newState(mode) {
  const cx=1600, cy=1200;
  return {...Expedition.fresh(),mode,variant:selectedVariant,mapId:menuMap(),heat:menuHeat(),selected:selectedClass,time:0,w:3200,h:2400,team:[],enemies:[],gems:[],zones:[],
    shots:[],fx:[],texts:[],scorches:[],beamFx:[],events:[],chests:[],relics:[],
    stats:{damage:0,friendly:0,kills:0,bosses:0,reactions:0,rescues:0,escorts:0},level:1,xp:0,need:World.nextLevelXp(1),freePicks:0,upgradeSource:'xp',threatLevel:1,cam:{x:cx,y:cy},
    startBest:Scores.best,nextScoreSave:5,
    aim:{x:cx+160,y:cy},auto:controls.auto,friendlyFire:controls.ffEnabled,ff:controls.ffEnabled?controls.ffPercent/100:0,notices:[],
    dashCooldown:0,shake:0,lastMove:{x:1,y:0},blinks:[],vw:screenState.width,vh:screenState.height,
    online:false,selfId:0,netAudio:[],nextSoundId:1,lobbyRoster:roomView.status==='ready'?roomView.players:[]};
}

function liveCombo() {
  return G.combo && G.time<G.combo.until ? G.combo.count : 0;
}
function syncMusic(bossAlive) {
  const playing=G.mode==='game'&&!readingCodex&&!document.hidden;
  const boss=playing && (bossAlive ?? G.enemies.some(e=>e.hp>0&&e.kind==='boss'));
  Music.sync({playing,boss,combo:playing?liveCombo():0});
}
function setMode(mode) {
  Spectate.mode(mode);
  if(mode!=='game')showRelic(null);
  if(mode!=='game')MobileInput.reset(true);
  sceneDirty=true;
  nextMobileFrame=0;
  G.mode=mode;
  $id('quitBtn').textContent=guest()?'离开房间':'结束本局';
  $id('resumeBtn').disabled=guest()&&guestPhase==='pause';
  $id('resumeBtn').querySelector('strong').textContent=guest()&&guestPhase==='pause'?'等待房主继续':'继续战斗';
  if(mode==='pause')$id('pauseScreen').querySelector('.modal-sub').textContent=G.online?
    (guest()?(guestPhase==='pause'?'房主已暂停全队战斗。':'正在本地查看构筑，房间战斗仍在继续。'):'全队已暂停，可查看构筑或图鉴。'):'当前法术与旅团附魔';
  $id('retryBtn').disabled=guest();
  $id('retryBtn').querySelector('strong').textContent=guest()?'等待房主再战':'再次出战';
  document.body.dataset.mode=mode;
  Object.entries({menu:'menu',pauseScreen:'pause',upgradeScreen:'level',endScreen:'over'}).forEach(([id,state]) => {
    const visible = mode===state;
    $id(id).classList.toggle('hidden',!visible);
    $id(id).hidden=!visible;
  });
  $id('hud').classList.toggle('hidden',mode==='menu');
  $id('hud').hidden=mode==='menu';
  const modalOpen=['level','pause','over'].includes(mode);
  document.querySelector('.topbar').inert=modalOpen;
  $id('hud').inert=modalOpen;
  if(mode!=='game') pressed.clear();
  $id('pauseBtn').disabled = !['game','pause'].includes(mode);
  if(mode!=='game') closeFF();
  const mixer=$id('bgmMixer');
  if(mixer?.tagName==='DETAILS')mixer.open=false;
  $id('tacticMenu').open=false;
  buffered=0;
  syncMusic();
}

function toast(message) {
  const el=$id('toast');
  Identity.writeNotice(el,message);
  el.hidden=false;
  el.classList.remove('hidden');
  el.classList.add('show','visible');
  clearTimeout(toastTimeout);
  toastTimeout=setTimeout(() => {el.classList.remove('show','visible');el.classList.add('hidden');},2600);
}
function clearToast() {
  clearTimeout(toastTimeout);
  $id('toast').classList.remove('show','visible');
  $id('toast').classList.add('hidden');
}

function makeActor(id,kind,x,y) {
  const playerStats=G.online||id===0;
  const maxHp=Math.round((playerStats?120:100)*(kind==='guard'?1.4:1));
  const actor={id,kind,x,y,r:13,hp:maxHp,maxHp,baseMaxHp:maxHp,shield:0,shieldUntil:0,speed:playerStats?193:180,facing:-0.35,
    invuln:0,moving:false};
  Combat.initActor(actor);
  return actor;
}

function applyStartingSpell(actor) {
  Combat.draftBudget(actor);
  const first=actor.spells[Combat.startSpell[actor.kind]];
  if(first)first.level=Math.min(5,Math.max(first.level,1+(actor.talents?.spell||0)));
}

function startRun() {
  roomView=Net.info();
  if(!['menu','over'].includes(G.mode)||guest()||roomView.status==='connecting')return;
  Sound.unlock();
  Music.reset();
  Music.unlock();
  clearToast();
  Scores.load();
  G=newState('game');
  G.rewardKey=crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  G.online=roomView.role==='host'&&roomView.status==='ready';
  const others=Object.keys(classes).filter(key=>key!==selectedClass);
  if(G.online){
    const offsets=[[0,0],[-42,37],[42,37],[0,66]];
    G.team=roomView.players.map(p=>makeActor(p.slot,p.kind,1600+offsets[p.slot][0],1200+offsets[p.slot][1]));
    G.friendlyFire=roomView.friendlyFire===true;
    G.ff=G.friendlyFire?controls.ffPercent/100:0;
    Online.hostStart(G);
  }else {
    for(let i=others.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [others[i],others[j]]=[others[j],others[i]];
    }
    G.team=[makeActor(0,selectedClass,1600,1200),makeActor(1,others[0],1545,1240),makeActor(2,others[1],1648,1252)];
    G.team[0].nickname=Identity.get();
    G.team[0].titleId=Identity.equipped();
    G.team[0].talents=Talents.profile();
    for(const a of G.team.slice(1))a.nickname=classes[a.kind].name+' · AI';
  }
  for(const actor of G.team)applyStartingSpell(actor);
  World.init(G);
  G.team.forEach(a=>Expedition.register(G,a));
  Haptics.observe(G,0,false);
  Talents.close();
  Lobby.close();Lobby.wait(0,0);
  actions.blink=actions.ult=0;
  choices=[];hostAwayPause=false;
  MobileInput.reset(true);
  $id('abyssAffix').open=false;
  lastBuildKey='';
  pointer.valid=false;
  pressed.clear();
  setMode('game');
  if(G.online)Online.announceRun(G);
  Sound.play('start');
  refreshHUD(true);
  $id('startBtn').blur();
  arena.focus({preventScroll:true});
  toast(MapThemes.defs[G.mapId].name+' · '+(G.friendlyFire?'硬核互坑':'纯合作'));
}
function backToMenu(notifyHost=true) {
  if(notifyHost&&G?.online&&roomView.role==='host')Online.hostMode(G,'menu');
  clearToast();
  guestPhase='menu';guestInspect=false;activeGuestRun=0;heardSound=0;
  actions.blink=actions.ult=0;
  G=newState('menu');
  Scores.load();
  showBest();
  choices=[];
  Lobby.wait(0,0);
  setMode('menu');
  updateClassUI(selectedClass);
  selectVariant(selectedVariant);
  showWaveModifiers();
  syncControls();
}
function finishRun(fromNetwork=false) {
  if(G.mode==='over'&&!fromNetwork)return;
  if(guest()&&!fromNetwork){Net.leave();backToMenu(false);return;}
  if(resultKey&&resultKey===G.rewardKey&&document.body.dataset.mode==='over'){
    Lobby.renderRematch(G,roomView);
    return;
  }
  if(!fromNetwork){
    G.outcome=G.extracted?'extracted':Sim.wiped(G)?'wipe':'retired';
    G.awards=Expedition.awards(G);
  }
  const key=G.rewardKey;
  resultKey=key;
  clearToast();
  const score=Scores.total(G);
  const eligible=G.resultEligible!==false;
  if(eligible)Achievements.observe(G,localActor(),true);
  if(eligible)Scores.record(score);
  setMode('over');
  Lobby.wait(0,0);
  if(G.online&&roomView.role==='host')Online.hostMode(G,'over');
  showBest();
  $id('endScore').textContent=numLabel(score);
  $id('endHeat').textContent=Heat.label(G.heat);
  const extracted=G.outcome==='extracted';
  $id('resultTitle').textContent=extracted?'全队撤离成功':G.outcome==='wipe'?'旅团全员倒地':'战斗结算';
  $id('endScreen').dataset.outcome=G.outcome||'retired';
  $id('endRescues').textContent=numLabel(G.stats.rescues);
  $id('endEscorts').textContent=numLabel(G.stats.escorts);
  const shards=$id('endShards');
  shards.textContent=eligible?'结算中':'候场';
  shards.title=eligible?'':'下一局开始后加入战斗';
  if(eligible)Talents.settle(G,key).then(reward=>{
    if(G.mode!=='over'||G.rewardKey!==key)return;
    shards.textContent='+'+numLabel(reward.amount)+(reward.persistent?'':'（仅本页）');
    shards.title='当前余额 '+numLabel(reward.balance);
  }).catch(()=>{
    if(G.mode==='over'&&G.rewardKey===key)shards.textContent='存档不可用';
  });
  $id('resultVariant').textContent=(G.variant==='abyss'?'无尽深渊':'经典生存')+' · '+MapThemes.defs[MapThemes.normalize(G.mapId)].name;
  $id('endReactions').textContent=numLabel(G.stats.reactions)+' 次';
  $id('newBestTag').hidden=!eligible||score<=G.startBest||score<Scores.best;
  $id('endTime').textContent=timeLabel(G.time);
  $id('endDamage').textContent=numLabel(G.stats.damage);
  $id('endFriendly').textContent=numLabel(G.stats.friendly);
  $id('endKills').textContent=numLabel(G.stats.kills);
  $id('endLevel').textContent=G.level;
  $id('endBoss').textContent=G.stats.bosses;
  renderAwards(G.awards);
  renderDamageReport(eligible?localActor():null);
  Lobby.renderRematch(G,roomView);
  $id(G.online?'rematchReady':'retryBtn').focus({preventScroll:true});
  refreshHUD(true);
  Sound.play(extracted?'level':G.outcome==='wipe'?'defeat':'select');
}

function renderAwards(awards) {
  const rows=[];
  for(const award of awards||[]){
    const title=Expedition.titles[award.key];
    if(!title)continue;
    const item=document.createElement('li'),heading=document.createElement('strong');
    const winners=document.createElement('span'),value=document.createElement('small');
    heading.textContent=title.name;
    Identity.writeNotice(winners,award.winners.length?award.winners.map(p=>Identity.name(p)).join('、'):'本局无人获奖');
    const score=award.key==='distance'?(award.value||'<0.1').toLocaleString('zh-CN'):numLabel(award.value);
    value.textContent=award.winners.length?score+' '+title.unit:'—';
    item.dataset.award=award.key;
    item.append(heading,winners,value);
    rows.push(item);
  }
  $id('awardRows').replaceChildren(...rows);
}

function renderDamageReport(actor){
  const details=$id('damageDetails'),rows=$id('damageRows');
  details.open=false;
  const metrics=actor?.metrics,total=metrics?.damage||0;
  $id('personalDamageTotal').textContent=actor?numLabel(total):'候场';
  const by={...metrics?.damageBySource};
  const known=Object.values(by).reduce((sum,value)=>sum+value,0);
  if(total>known)by.other=(by.other||0)+total-known;
  const items=[];
  if(total>0){
    const ids=Expedition.damageIds.filter(id=>by[id]>0||actor.spells?.[id]||id==='reaction');
    ids.sort((a,b)=>(by[b]||0)-(by[a]||0));
    // Round by largest remainder so the printed percentages sum to 100.0%.
    const parts=ids.map(id=>Math.floor((by[id]||0)*1000/total));
    let remaining=1000-parts.reduce((a,b)=>a+b,0);
    const order=ids.map((id,i)=>({i,remainder:(by[id]||0)*1000%total})).sort((a,b)=>b.remainder-a.remainder);
    for(const {i} of order){if(remaining--<=0)break;parts[i]++;}
    for(let i=0;i<ids.length;i++){
      const id=ids[i],amount=by[id]||0;
      const def=Combat.spells[id]||Expedition.damageLabels[id];
      const name=document.createElement('span'),value=document.createElement('b'),percent=document.createElement('small');
      const track=document.createElement('div'),bar=document.createElement('i'),item=document.createElement('li');
      item.dataset.source=id;item.dataset.damage=amount;item.dataset.share=(parts[i]/10).toFixed(1);
      name.textContent=def.name;value.textContent=numLabel(amount);percent.textContent=item.dataset.share+'%';
      track.className='damage-track';track.setAttribute('aria-hidden','true');
      bar.style.width=(amount*100/total)+'%';
      bar.style.backgroundColor=(Combat.spells[id]||def.spell)?Combat.colorFor(actor,def.spell||id):def.color;
      track.append(bar);item.append(name,value,percent,track);items.push(item);
    }
  }
  rows.replaceChildren(...items);
  $id('damageEmpty').hidden=items.length>0;
  if(!items.length)$id('damageEmpty').textContent=actor?'本局尚未对敌人造成伤害。':'从下一局开始记录个人输出。';
}

function togglePause() {
  if(G.mode==='game') {
    if(guest())guestInspect=true;
    checkpointScore();
    populateBuild();
    setMode('pause');
    if(G.online&&!guest())Online.hostMode(G,'pause');
    $id('resumeBtn').focus({preventScroll:true});
  } else if(G.mode==='pause') {
    if(guest()&&guestPhase!=='game')return;
    guestInspect=false;
    setMode('game');
    if(G.online&&!guest())Online.hostMode(G,'game');
    lastTime=performance.now();
    arena.focus({preventScroll:true});
  }
}

function glyph(key,size) {
  if(key==='cold')key='frost';
  return '<canvas data-glyph="'+key+'" width="'+size+'" height="'+size+'" aria-hidden="true"></canvas>';
}
function buildRow(icon,color,name,description,badge) {
  return '<div class="build-item" style="--tone:'+color+'">'+glyph(icon,44)+'<div><strong>'+name+
    '</strong><p>'+description+'</p></div><b>'+badge+'</b></div>';
}
function populateBuild() {
  $id('pauseHeat').textContent=Heat.label(G.heat);
  $id('pauseHeat').title=Heat.options.filter(o=>G.heat&o.bit).map(o=>o.name+' · '+o.effect).join('；');
  const list=$id('buildList');
  $id('pauseReactionCount').textContent=numLabel(G.stats.reactions);
  const rows=[];
  for(const actor of G.team){
    const owner=htmlText(actorLabel(actor));
    rows.push('<h3 class="build-owner" style="--tone:'+Identity.color(actor)+'">'+owner+' · '+classes[actor.kind].name+'</h3>');
    for(const s of Combat.build(actor)){
      const tags=s.enchantments?.length?' · '+s.enchantments.join('、'):'';
      rows.push(buildRow(s.id,s.evolved?'#ffe09a':s.color,s.name,s.desc+tags,s.evolved?'超频':'Lv.'+s.level));
    }
  }
  if(G.relics.length) {
    const counts=new Map();
    for(const n of G.relics)counts.set(n,(counts.get(n)||0)+1);
    rows.push('<h3 class="build-owner relic-heading">全队遗物</h3>');
    for(const [n,count] of counts)rows.push(buildRow('nova','#c1e986',n,World.relicInfo(n),'×'+count));
  }
  list.innerHTML=rows.join('');
  paintUiGlyphs(list);
}

function showLevelUp() {
  if(guest())return;
  if(G.freePicks>0){
    G.freePicks--;
    G.upgradeSource='boss';
  }else{
    if(G.xp<G.need)return;
    G.xp-=G.need;
    G.need=World.nextLevelXp(++G.level);
    G.upgradeSource='xp';
  }
  if(G.online){Online.beginLevel(G);return;}
  showCards(Combat.choices(G));
}
function showCards(cards) {
  const entering=G.mode!=='level'||$id('upgradeScreen').hidden;
  choices=cards;
  $id('upgradeHint').textContent=G.upgradeSource==='boss'?'领主宝箱 · 每位法师免费选择一项强化。':'共享经验已充满，点击卡牌或按 1／2／3 选择。';
  const grid=$id('choiceGrid');
  grid.innerHTML=choices.map((c,i)=>{
    const tag=c.evolution?'质变进化':c.enchant?'附魔':'Lv.'+c.level;
    const bannedName=c.enchant&&c.enchant!=='mastery'?Combat.enchants[c.enchant].name:Combat.spells[c.spell].name;
    return '<div class="draft-choice"><button type="button" class="choice-card" data-choice="'+i+'" data-evolution="'+!!c.evolution+'" data-double="'+!!c.double+'" style="--tone:'+c.color+'"><small>0'+(i+1)+' / '+c.type+(c.double?' · 双倍强化':'')+
      '</small>'+glyph(c.enchant||c.spell||c.id,76)+'<strong>'+c.name+'</strong><p>'+c.desc+
      '</p><em>['+(i+1)+'] 选择 · '+tag+' ↗</em></button>'+
      '<button type="button" class="banish-card" data-banish="'+i+'" title="本局禁用'+bannedName+'并补抽一张" aria-label="本局禁用'+bannedName+'">禁用</button></div>';
  }).join('');
  const snapshot=guest()?Snapshots.latest:null;
  const team=snapshot&&snapshot.runId===G.runId?snapshot.team:G.team;
  Synergy.decorate(grid,cards,team,guest()?roomView.self:G.selfId);
  paintUiGlyphs(grid);
  setMode('level');
  if(entering)grid.querySelector('[data-choice]')?.focus({preventScroll:true});
  paintDraftStatus(true);
  refreshHUD(true);
  if(entering)Sound.play('level');
}

let displayedDraft='',nextDraftPaint=0;
function paintDraftStatus(force=false){
  if(G.mode!=='level')return;
  const {rerolls,banishes,locked,seconds}=draftStatus();
  const signature=[rerolls,banishes,locked,seconds].join('/');
  if(!force&&displayedDraft===signature)return;
  displayedDraft=signature;
  const roll=$id('rerollDraft'),clock=$id('draftTimer');
  hudText(roll,'刷新卡牌（剩余 '+rerolls+'）');
  roll.disabled=locked||rerolls<=0;
  hudText($id('banishRemaining'),'禁用剩余 '+banishes+' 次');
  for(const button of $id('choiceGrid').querySelectorAll('[data-banish]'))button.disabled=locked||banishes<=0;
  clock.hidden=seconds==null;
  if(seconds!=null){
    hudText(clock,'自动择卡 '+seconds+' 秒');
    clock.dataset.urgent=String(seconds<=5);
  }
}
function draftStatus() {
  if(G.online)return Online.draftView()||{rerolls:0,banishes:0,locked:true,seconds:null};
  const actor=localActor();
  if(!actor)return {rerolls:0,banishes:0,locked:true,seconds:null};
  const {rerolls,banishes}=Combat.draftBudget(actor);
  return {rerolls,banishes,locked:G.mode!=='level',seconds:null};
}
function draftAction(action,index=0) {
  if(G.mode!=='level'||!choices.length)return false;
  if(G.online)return Online.edit(action,index);
  const next=Combat.editDraft(G,localActor(),choices,action,index);
  if(!next)return false;
  showCards(next);
  return true;
}
function pickUpgrade(index) {
  if(G.mode!=='level'||!choices[index])return;
  if(G.online){Online.pick(index);return;}
  const card=choices[index];
  Combat.apply(G,card);
  choices=[];
  lastBuildKey='';
  Sound.play('select');
  setMode('game');
  toast(card.name+' · 强化生效');
  refreshHUD(true);
  if(G.freePicks>0||G.xp>=G.need)showLevelUp(); else arena.focus({preventScroll:true});
}
function startBlink() {
  if(G.mode!=='game'||readingCodex)return;
  if(guest()){actions.blink++;return;}
  const a=localActor(), move=getMove(), target=a&&stickTarget(a);
  if(target&&!move.x&&!move.y){move.x=target.x-a.x;move.y=target.y-a.y;}
  if(Sim.blink(G,a,move))refreshHUD(true);
}
function startUltimate(){
  if(G.mode!=='game'||readingCodex)return;
  if(guest()){actions.ult++;return;}
  if(Sim.ultimate(G,localActor()))refreshHUD(true);
}

function getMove() {
  const stick=MobileInput.move();
  const x=stick.x+Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'));
  const y=stick.y+Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-Number(pressed.has('KeyW')||pressed.has('ArrowUp'));
  const scale=Math.max(1,Math.hypot(x,y));
  return {x:x/scale,y:y/scale};
}

function updateGame(dt) {
  if(guest()||G.mode!=='game'||readingCodex)return;
  G.time+=dt;
  Sim.control(G,G.team[0],localInput(),dt);
  if(G.online)Online.remotes(G,dt);
  G.shake=Math.max(0,G.shake-dt*18);
  for(const b of G.blinks)b.life-=dt;
  G.blinks=G.blinks.filter(b=>b.life>0);
  World.tick(G,dt,true);
  if(!Sim.wiped(G))Combat.tick(G,dt);
  World.postCombat(G,dt);
  followLocalCamera(dt);
  if(Sim.wiped(G)||G.extracted)finishRun();
  else if(G.freePicks>0||G.xp>=G.need)showLevelUp();
}
function followLocalCamera(dt) {
  const a=Spectate.target(G,localActor());
  if(!a)return;
  const halfW=Math.min(G.w/2,screenState.width/2),halfH=Math.min(G.h/2,screenState.height/2);
  const follow=1-Math.exp(-dt*10);
  G.cam.x+=(clampGame(a.x,halfW,G.w-halfW)-G.cam.x)*follow;
  G.cam.y+=(clampGame(a.y,halfH,G.h-halfH)-G.cam.y)*follow;
}
function stickTarget(a){
  const dir=MobileInput.aim();
  if(!dir||controls.auto)return null;
  const xOnScreen=a.x-G.cam.x+screenState.width/2, yOnScreen=a.y-G.cam.y+screenState.height/2;
  const edgeX=dir.x>0?screenState.width-14-xOnScreen:14-xOnScreen;
  const edgeY=dir.y>0?screenState.height-14-yOnScreen:14-yOnScreen;
  const maxRange=Math.max(1,Math.min(370,dir.x?edgeX/dir.x:Infinity,dir.y?edgeY/dir.y:Infinity));
  const near=Math.min(maxRange,28);
  const range=near+(maxRange-near)*dir.strength;
  return {x:clampGame(a.x+dir.x*range,0,G.w),y:clampGame(a.y+dir.y*range,0,G.h)};
}
function localInput(){
  const active=G.mode==='game'&&!readingCodex&&!Palette.isOpen()&&!document.hidden;
  const move=active?getMove():{x:0,y:0};
  const a=localActor()||G.cam;
  const target=stickTarget(a);
  const aimX=target?.x??(pointer.valid?G.cam.x+pointer.x-screenState.width/2:a.x+Math.cos(a.facing||0)*220);
  const aimY=target?.y??(pointer.valid?G.cam.y+pointer.y-screenState.height/2:a.y+Math.sin(a.facing||0)*220);
  return {...move,aimX,aimY,auto:controls.auto,blink:actions.blink,ult:actions.ult,run:G.runId||0};
}

function hudText(node,value){
  const s=String(value);
  if(node.textContent!==s)node.textContent=s;
}
const relicGlyphs={'玻璃大炮':'giant','静电跑鞋':'lightning','余烬之心':'burn','霜月棱镜':'frost','风暴羽印':'split'};
let relicRun='',relicNumber=-1,pinnedRelic=null;
function showRelic(name,pin=false){
  if(pin)pinnedRelic=name;
  if(!name)pinnedRelic=null;
  const tip=$id('relicTip');
  tip.hidden=!name;
  if(name)hudText(tip,name+' · '+World.relicInfo(name));
  for(const b of $id('relicIcons').children)b.setAttribute('aria-expanded',String(b.dataset.relic===name));
}
function refreshRelics(){
  const list=G.relics;
  if(relicRun===G.rewardKey&&relicNumber===list.length)return;
  if(relicRun!==G.rewardKey)showRelic(null);
  relicRun=G.rewardKey;relicNumber=list.length;
  $id('relicEmpty').hidden=!!list.length;
  const icons=$id('relicIcons'),counts=new Map();
  for(const name of list)counts.set(name,(counts.get(name)||0)+1);
  const rows=[];
  for(const [name,rank] of counts){
    const button=document.createElement('button');
    button.type='button';button.dataset.relic=name;
    button.setAttribute('aria-label',name+' ×'+rank+'，'+World.relicInfo(name));
    button.setAttribute('aria-controls','relicTip');
    button.setAttribute('aria-expanded',String(name===pinnedRelic));
    button.innerHTML=glyph(relicGlyphs[name]||'runes',28)+'<small>×'+rank+'</small>';
    rows.push(button);
  }
  icons.replaceChildren(...rows);
  paintUiGlyphs(icons);
}
function refreshHUD(force=false) {
  const now=performance.now();
  if(!G.team.length || (!force&&now-lastHUD<(DeviceProfile.mobile?110:95)))return;
  lastHUD=now;
  if(G.mode!=='over')Achievements.observe(G,localActor());
  refreshRelics();
  const drive=G.overdrive,boosted=Expedition.active(G);
  const overdriveHud=$id('overdriveHud');
  const seconds=boosted?Math.max(0,drive.until-G.time):0;
  const charge=clampGame(boosted?seconds*10:drive?.charge||0,0,100);
  overdriveHud.dataset.active=String(boosted);
  hudText($id('overdriveLabel'),boosted?'奥术狂热':'共鸣狂热');
  hudText($id('overdriveValue'),boosted?Math.ceil(seconds)+' 秒':Math.floor(charge)+'%');
  $id('overdriveFill').style.transform='scaleX('+(charge/100).toFixed(3)+')';
  hudText($id('levelNum'),G.level);
  const percentage=clampGame(G.xp/G.need*100,0,100);
  $id('xpFill').style.width=percentage+'%';
  hudText($id('xpPercent'),Math.floor(percentage)+'%');
  hudText($id('threatLevel'),G.threatLevel||1);
  const recent=(G.notices||[]).filter(n=>G.time-n.time<6).slice(-3),feed=$id('combatFeed');
  const noticeKey=recent.map(n=>n.id+' '+n.text).join('|');
  if(feed.dataset.events!==noticeKey){
    feed.dataset.events=noticeKey;
    feed.replaceChildren(...recent.map(n=>{const li=document.createElement('li');Identity.writeNotice(li,n.text);return li;}));
    feed.hidden=!recent.length;
  }
  hudText($id('timer'),timeLabel(G.time));
  hudText($id('waveNum'),String(Abyss.wave(G.time)).padStart(2,'0'));
  hudText($id('killNum'),numLabel(G.stats.kills));
  const combo=liveCombo(),comboMeter=$id('comboMeter');
  hudText($id('comboCount'),numLabel(combo));
  const hot=String(combo>=Music.comboThreshold);
  if(comboMeter.dataset.hot!==hot)comboMeter.dataset.hot=hot;
  showWaveModifiers();
  hudText($id('runScore'),numLabel(Scores.total(G)));
  if(G.time>=G.nextScoreSave){
    checkpointScore();
    G.nextScoreSave=G.time+5;
  }
  const reaction=G.reactionState?.latest;
  const signal=$id('reactionSignal');
  signal.hidden=!reaction||G.time-reaction.time>2.2||G.mode!=='game';
  if(!signal.hidden){
    const recipe=Reactions.recipes.find(r=>r.id===reaction.id);
    if(recipe){
      const authors=(reaction.actors||[]).map(id=>G.team.find(a=>a.id===id)).filter(Boolean).map(actorLabel);
      const key=recipe.id+'/'+authors.join('+');
      if(signal.dataset.recipe!==key){
        signal.dataset.recipe=key;
        signal.style.setProperty('--tone',recipe.color);
        $id('reactionSignalName').textContent=recipe.name;
        Identity.writeNotice($id('reactionPartners'),authors.join(' × '));
      }
    }
  }
  const party=$id('partyRows');
  const nameKey=G.team.map(a=>a.kind+actorLabel(a)+Identity.color(a)).join(',');
  if(party.children.length!==G.team.length||party.dataset.names!==nameKey) {
    party.dataset.names=nameKey;
    party.innerHTML=G.team.map(a=>'<div class="party-row" style="--tone:'+Identity.color(a)+
      '"><i class="party-mark"></i><span class="party-name" title="'+htmlText(actorLabel(a)+' · '+classes[a.kind].name)+'">'+
      '</span><span class="party-hp"></span><div class="hp-track"><i></i></div></div>').join('');
    G.team.forEach((a,i)=>Identity.writeNotice(party.children[i].querySelector('.party-name'),actorLabel(a)));
  }
  G.team.forEach((a,i)=>{
    const row=party.children[i];
    const down=a.hp<=0;
    const rescued=Math.min(99,Math.floor((a.rescueProgress||0)*100));
    hudText(row.querySelector('.party-hp'),down?(rescued||a.rescuers?'救援 '+rescued+'%':'待救援'):Math.ceil(a.hp)+' / '+a.maxHp);
    row.querySelector('.hp-track i').style.width=clampGame(down?rescued:100*a.hp/a.maxHp,0,100)+'%';
    row.classList.toggle('down',a.hp<=0);
  });
  const slots=$id('spellSlots');
  const player=localActor();
  if(!player)return;
  const build=Combat.build(player);
  const key=build.map(s=>s.id+s.level+Number(!!s.evolved)+s.enchantments?.join(',')).join('/');
  if(lastBuildKey!==key) {
    lastBuildKey=key;
    slots.innerHTML=build.map(s=>'<span class="spell-slot" data-evolved="'+!!s.evolved+'" style="--tone:'+s.color+'" title="'+s.name+' Lv.'+s.level+
      '" aria-label="'+s.name+' '+s.level+'级">'+glyph(s.id,40)+'<b>'+(s.evolved?'★':s.level)+'</b></span>').join('');
    paintUiGlyphs(slots);
  }
  const blinkCd=player.dashCooldown??G.dashCooldown;
  hudText($id('dashStatus'),blinkCd>0?blinkCd.toFixed(1)+' s':'就绪');
  if(DeviceProfile.touch){
    const dash=$id('touchDash');
    dash.disabled=player.hp<=0||blinkCd>0;
    hudText(dash,blinkCd>0?Math.ceil(blinkCd)+'s':'闪烁');
  }
  Lobby.cooldown(player.ultCooldown||0);
  const distanceToPlayer=p=>(p.x-player.x)**2+(p.y-player.y)**2;
  const nearest=items=>items.reduce((best,p)=>!best||distanceToPlayer(p)<distanceToPlayer(best)?p:best,null);
  const fallen=nearest(G.team.filter(a=>a.hp<=0));
  const objective=fallen||G.events.find(e=>e.kind==='extraction')||G.events.find(e=>e.kind==='corrupt'||e.kind==='treasure')||nearest([...G.events,...G.chests]);
  $id('eventHud').classList.toggle('hidden',!objective);
  $id('eventHud').hidden=!objective;
  if(objective){
    const dx=objective.x-player.x,dy=objective.y-player.y,dist=Math.hypot(dx,dy);
    const arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
    const kind=fallen?'rescue':objective.kind||'chest';
    const p=fallen?(fallen.rescueProgress||0):(objective.progress??1);
    const count=objective.members||0;
    let title,info;
    switch(kind){
      case 'rescue':
        title=fallen===player?'你已倒地':'救援 · '+actorLabel(fallen);
        info=fallen.rescuers?fallen.rescuers+' 人救援 · '+Math.min(99,Math.floor(p*100))+'%':
          fallen===player?'等待队友入阵 · 按 3 呼救':'入阵救援 · 单人需 3 秒';
        break;
      case 'extraction':
        title='终局撤离 · '+count+'/'+G.team.length+' 人';
        info=count===G.team.length?'全员坚守 · 还需 '+Math.ceil(20*(1-p))+' 秒':'全队前往中央传送门';
        break;
      case 'escort':
        title='护送能量球';
        info=(count?count+' 人护送':'靠近能量球，随球移动')+' · '+Math.floor(p*100)+'%';
        break;
      case 'ritual': title='净化仪式圈';info='进入法阵充能';break;
      case 'obelisk': title='黑暗方尖碑';info='集中火力摧毁';break;
      case 'corrupt': case 'treasure':
        title=kind==='corrupt'?'摧毁腐化方尖碑':'猎杀黄金宝藏怪';
        info='剩余 '+Math.max(0,Math.ceil(objective.deadline-G.time))+' 秒 · 目标生命 '+Math.ceil((1-clampGame(p,0,1))*100)+'%';
        break;
      default: title=objective.boss?'领主宝箱':'补给宝箱';info='靠近领取奖励';
    }
    const within=dist<=(fallen?World.rescueRadius:objective.r||42);
    $id('eventHud').dataset.event=kind;
    $id('eventTitle').textContent=title;
    $id('eventFill').style.width=clampGame(p*100,0,100)+'%';
    $id('eventInfo').textContent=info+(within?'':' · '+arrow+' '+Math.round(dist/10)+' m');
  }
  const boss=G.enemies.find(e=>e.kind==='boss'&&e.hp>0);
  syncMusic(!!boss);
  $id('bossHud').classList.toggle('hidden',!boss);
  $id('bossHud').hidden=!boss;
  if(boss){
    const aura={haste:'疾行',ward:'守护',fury:'狂怒'}[boss.aura];
    hudText($id('bossTitle'),(World.bossNames[boss.bossType]||'深渊领主')+' · 阶段 '+(boss.phase||1)+(aura?' · '+aura+'光环':''));
    $id('bossFill').style.width=clampGame(100*boss.hp/boss.maxHp,0,100)+'%';
  }
}

function selectVariant(variant) {
  if(G.mode!=='menu'||!['classic','abyss'].includes(variant))return;
  selectedVariant=variant;
  G.variant=variant;
  document.body.dataset.variant=variant;
  $id('variantSelector').dataset.variant=variant;
  for(const button of $id('variantSelector').querySelectorAll('button[data-variant]')){
    button.setAttribute('aria-pressed',String(button.dataset.variant===variant));
  }
}
function showWaveModifiers() {
  const state=G.variant==='abyss'?G.abyss:null;
  const banner=$id('abyssBanner'),tag=$id('abyssAffix');
  const active=!!state && G.mode!=='menu';
  tag.hidden=!active;
  banner.hidden=!active||G.mode!=='game'||G.time-state.startedAt>=4;
  if(document.body.dataset.variant!==G.variant)document.body.dataset.variant=G.variant;
  if(!active){banner.dataset.wave='';return;}
  const key=state.wave+'/'+state.affix;
  if(banner.dataset.wave===key)return;
  const modifier=Abyss.affixes[state.affix];
  banner.dataset.wave=key;
  $id('abyssBannerWave').textContent='无尽深渊 · 第 '+String(state.wave).padStart(2,'0')+' 波';
  $id('abyssBannerName').textContent=modifier.name;
  $id('abyssBannerDesc').textContent=modifier.desc;
  $id('abyssAffixName').textContent=modifier.name;
  $id('abyssAffixDesc').textContent=modifier.desc;
  banner.style.setProperty('--tone',modifier.color);
  tag.style.setProperty('--tone',modifier.color);
  syncFriendlyLabel();
}
function syncFriendlyLabel() {
  const inRoom=roomView.status==='ready';
  const remote=guest()&&inRoom;
  const base=remote?Math.round(G.ff*100):controls.ffPercent;
  const enabled=inRoom?roomView.friendlyFire===true:controls.ffEnabled;
  const frenzy=G?.mode!=='menu'&&G?.abyss?.affix==='frenzy' && enabled;
  $id('ffValue').textContent=base+'%'+(frenzy?' × 2':'');
  $id('ffLabel').textContent='友伤 '+(enabled?(base*(frenzy?2:1))+'%':'关闭');
  $id('friendlyBtn').disabled=!!remote;
  $id('ffSwitch').checked=enabled;
  $id('ffSwitch').disabled=remote;
  $id('ffRatio').disabled=!enabled||remote;
  if(G){
    G.friendlyFire=enabled;
    if(!remote)G.ff=enabled?controls.ffPercent/100:0;
  }
}
function syncMusicControls() {
  const button=$id('bgmBtn');
  const pct=Math.round(Music.volume*100);
  button.setAttribute('aria-pressed',String(Music.enabled));
  button.setAttribute('aria-label',Music.enabled?'关闭背景音乐':'开启背景音乐');
  button.title=Music.enabled?'关闭背景音乐':'开启背景音乐';
  $id('bgmVolume').value=String(pct);
  $id('bgmVolume').setAttribute('aria-valuetext',pct+'%');
  $id('bgmVolumeValue').textContent=pct+'%';
}
function syncControls() {
  const sound=$id('soundBtn'),auto=$id('autoBtn'),ff=$id('friendlyBtn');
  sound.setAttribute('aria-pressed',String(controls.muted));
  sound.setAttribute('aria-label',controls.muted?'打开音效':'音效静音');
  sound.title=controls.muted?'打开音效':'音效静音';
  auto.setAttribute('aria-pressed',String(controls.auto));
  document.body.dataset.aim=controls.auto?'auto':'manual';
  $id('autoLabel').textContent=controls.auto?'自动瞄准':'手动瞄准';
  MobileInput.sync();
  auto.title=controls.auto?'切换为鼠标瞄准 [F]':'切换为自动瞄准 [F]';
  $id('ffRatio').value=String(controls.ffPercent);
  syncFriendlyLabel();
  syncMusicControls();
  ff.title='调整友军伤害';
  if(G)G.auto=controls.auto;
}

function checkpointScore() {
  if(G?.team.length&&G.resultEligible!==false)Scores.record(Scores.total(G));
}
function showBest() {
  const caption=Scores.available?'本地最高分':'本次打开最高分';
  $id('lobbyBestLabel').textContent=caption;
  $id('endBestLabel').textContent=caption;
  $id('lobbyBest').textContent=numLabel(Scores.best);
  $id('endBest').textContent=numLabel(Scores.best);
}
function closeFF() {
  $id('ffPanel').classList.add('hidden');
  $id('ffPanel').hidden=true;
  $id('friendlyBtn').setAttribute('aria-expanded','false');
}
function setAuto(enabled) {
  if(controls.auto===enabled)return;
  controls.auto=enabled;
  syncControls();
  if(G.mode==='game'&&!DeviceProfile.touch)toast(controls.auto?'自动瞄准已开启':'鼠标瞄准 · 主法术持续施放');
}
function toggleAuto(){setAuto(!controls.auto);}

function drawBlinkTrails(ctx) {
  if(!G.blinks.length)return;
  ctx.save();
  ctx.translate(screenState.width/2-G.cam.x,screenState.height/2-G.cam.y);
  ctx.globalCompositeOperation='lighter';
  for(const b of G.blinks){
    const f=b.life/0.34;
    ctx.strokeStyle=b.color;
    ctx.lineCap='round';
    ctx.globalAlpha=f*0.5;
    ctx.lineWidth=f*10+1;
    ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.toX,b.toY);ctx.stroke();
    ctx.globalAlpha=f;
    ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(b.x,b.y,13+(1-f)*19,8+(1-f)*12,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
}

function applyCanvasResolution(){
  const device=Math.min(DeviceProfile.maxDpr,window.devicePixelRatio||1);
  const cap=renderLoad.crowded?Math.min(DeviceProfile.mobile?1:1.3,Math.sqrt(1550000/(screenState.width*screenState.height))):DeviceProfile.maxDpr;
  screenState.dpr=Math.min(device,cap)*renderLoad.scale;
  const width=Math.max(1,Math.floor(screenState.width*screenState.dpr));
  const height=Math.max(1,Math.floor(screenState.height*screenState.dpr));
  if(arena.width!==width||arena.height!==height){arena.width=width;arena.height=height;}
  gameCtx.setTransform(width/screenState.width,0,0,height/screenState.height,0,0);
}
function tuneBattlefield(now){
  const count=G.enemies.length, r=renderLoad;
  const enter=DeviceProfile.mobile?100:170,exit=DeviceProfile.mobile?74:135;
  const crowded=G.mode!=='menu'&&count>=(r.crowded?exit:enter);
  const interval=now-r.last;
  r.last=now;
  if(crowded!==r.crowded){
    r.crowded=crowded;r.scale=crowded?.86:1;r.elapsed=r.frames=r.stable=0;
    applyCanvasResolution();
  }
  G.lowDetail=crowded;
  if((!crowded&&!DeviceProfile.mobile)||G.mode!=='game'||document.hidden||interval<3||interval>95)return;
  r.elapsed+=interval;r.frames++;
  if(r.elapsed<800)return;
  const average=r.elapsed/r.frames;
  const old=r.scale;
  if(average>18){r.scale=Math.max(.64,r.scale-.1);r.stable=0;}
  else if(average<17.2&&++r.stable>=6){r.scale=Math.min(1,r.scale+.05);r.stable=0;}
  else if(average>=17.2)r.stable=0;
  r.frames=0;r.elapsed=0;
  if(old!==r.scale)applyCanvasResolution();
}
function resizeGame() {
  const box=arena.getBoundingClientRect();
  screenState.width=Math.max(1,box.width);screenState.height=Math.max(1,box.height);
  applyCanvasResolution();
  if(G){G.vw=screenState.width;G.vh=screenState.height;}
  sceneDirty=true;
  nextMobileFrame=0;
  if(G&&readingCodex)paintBattlefield();
}
function paintBattlefield() {
  tuneBattlefield(performance.now());
  const t=G.mode==='menu'?menuSeconds:G.time;
  if(G.mode==='game')Art.updateRadar(G,screenState.width,screenState.height);
  Art.render(gameCtx,screenState.width,screenState.height,G,t);
  if(G.mode!=='menu')drawBlinkTrails(gameCtx);
  if(G.mode==='game'&&!controls.auto&&MobileInput.aim()){
    const a=localActor(),p=a&&a.hp>0?stickTarget(a):null;
    if(p){
      const x=p.x-G.cam.x+screenState.width/2, y=p.y-G.cam.y+screenState.height/2;
      const c=gameCtx;
      c.save();c.translate(x,y);c.beginPath();c.arc(0,0,7,0,Math.PI*2);
      c.moveTo(-12,0);c.lineTo(-5,0);c.moveTo(5,0);c.lineTo(12,0);
      c.moveTo(0,-12);c.lineTo(0,-5);c.moveTo(0,5);c.lineTo(0,12);
      c.strokeStyle='#201c2b';c.lineWidth=3.5;c.stroke();
      c.strokeStyle='#e4f6d7';c.lineWidth=1.5;c.stroke();c.restore();
    }
  }
  sceneDirty=false;
}
function closePersonalPanels() {
  resumeAfterCodex=false;
  if(CodexBook.isOpen())$id('reactionGuide').close();
  if(Palette.isOpen())Palette.close();
  Achievements.close();
  Talents.close();
  Lobby.close();
  pressed.clear();
}
function placeRemote(s,dt,first=false) {
  const actor=s?.team.find(a=>a.id===roomView.self)||(s?.mode==='over'&&(s.team[0]||{x:s.w/2,y:s.h/2}));
  if(!actor)return;
  const prev=G;
  const ready=activeGuestRun===s.runId&&!first;
  G={...s,online:true,selfId:roomView.self,mode:guestInspect&&guestPhase==='game'?'pause':guestPhase,
    cam:ready?{...prev.cam}:{x:actor.x,y:actor.y},auto:controls.auto,
    vw:screenState.width,vh:screenState.height,
    startBest:ready?prev.startBest:Scores.best,nextScoreSave:ready?prev.nextScoreSave:s.time+5};
  followLocalCamera(first?1:dt);
  for(const event of s.netAudio||[]){
    if(event.id<=heardSound)continue;
    heardSound=event.id;
    if(!first&&G.mode==='game'&&s.time-event.time<.6)Sound.play(event.kind,event.intensity);
  }
  if(first||s.ff!==prev.ff||s.friendlyFire!==prev.friendlyFire)syncFriendlyLabel();
}
function receiveWorld(s,kind) {
  if(!guest()||!s)return;
  const first=kind==='run';
  if(first){
    closePersonalPanels();actions.blink=actions.ult=0;
    MobileInput.reset(true);choices=[];hostAwayPause=false;
    guestInspect=false;heardSound=0;pointer.valid=false;lastBuildKey='';
    Scores.load();Music.reset();clearToast();
  }
  guestPhase=s.mode;
  if(guestPhase!=='game'){guestInspect=false;closePersonalPanels();}
  placeRemote(s,0,first);activeGuestRun=s.runId;
  if(first&&s.mode!=='over'&&localActor())selectedClass=localActor().kind;
  if(guestPhase==='over'){finishRun(true);return;}
  if(guestPhase!=='level'){choices=[];Lobby.wait(0,0);}
  setMode(guestInspect&&guestPhase==='game'?'pause':guestPhase);
  if(G.mode==='pause')populateBuild();
  refreshHUD(true);
  if(first&&localActor()){Sound.play('start');toast(actorLabel(localActor())+' · '+classes[localActor().kind].name+' 已出战');}
}
function setupOnline() {
  Lobby.bind({
    canOpen:()=>G?.mode==='menu',getKind:()=>selectedClass,onKind:changeClass,
    game:()=>G,getMap:menuMap,onMap:selectMap,getHeat:menuHeat,onHeat:selectHeat,onReady:()=>Online.readyNext(),
    onRematch:()=>{if(G.mode==='over'&&G.online&&roomView.role==='host')startRun();},
    onCreate:()=>{Sound.unlock();Music.unlock();return Net.create(myProfile(),selectedMap,selectedHeat);},
    onJoin:code=>{Sound.unlock();Music.unlock();return Net.join(code,myProfile());},
    onStart:startRun,onLeave:()=>Net.leave()
  });
  Online.bind({
    game:()=>G,input:localInput,makeActor,onWipe:()=>finishRun(),onFirstControl:applyStartingSpell,onRoom:updateRoom,notice:text=>Lobby.status(text),
    onWorld:receiveWorld,onRematch:state=>{
      if(G?.mode!=='over')return;
      G.rematch=state;
      Lobby.renderRematch(G,roomView);
    },
    onMenu:msg=>{
      if(G?.online){
        checkpointScore();closePersonalPanels();backToMenu(false);
        if(Net.info().status==='ready')Lobby.open();
      }
      if(msg)Lobby.status(msg);
    },
    onLevel:(cards,ready,total,chosen)=>{
      if(guest()){guestPhase='level';guestInspect=false;closePersonalPanels();}
      showCards(cards);Lobby.wait(ready,total,chosen);
    },
    onWait:(ready,total,chosen)=>Lobby.wait(ready,total,chosen),
    resumeHost:()=>{
      choices=[];lastBuildKey='';Lobby.wait(0,0);setMode('game');
      Online.hostMode(G,'game');Sound.play('select');refreshHUD(true);
      if(G.freePicks>0||G.xp>=G.need)showLevelUp();else arena.focus({preventScroll:true});
    }
  });
  let lastEventRun=null,lastBySound={};
  Sound.observe((kind,intensity)=>{
    if(roomView.role!=='host'||!G?.online||G.mode!=='game'||!remoteSoundTypes.has(kind))return;
    if(G!==lastEventRun){lastEventRun=G;lastBySound={};}
    if(G.time-(lastBySound[kind]??-1)<.12)return;
    lastBySound[kind]=G.time;
    if(G.netAudio.length>=20)G.netAudio.shift();
    G.netAudio.push({id:G.nextSoundId++,kind,intensity,time:G.time});
  });
}
function nextFrame() {
  if(!readingCodex&&!frameHandle)frameHandle=requestAnimationFrame(frame);
}
function frame(now) {
  frameHandle=0;
  if(readingCodex)return;
  if(G.mode==='level'&&now>=nextDraftPaint){nextDraftPaint=now+90;paintDraftStatus();}
  if(DeviceProfile.mobile){
    const interval=now-lastMobileRaf;
    if(interval>2&&interval<90)mobileRafInterval+=(interval-mobileRafInterval)*.08;
    lastMobileRaf=now;
    const period=1000/(G.mode==='game'?60:G.mode==='menu'?30:15);
    if(G.mode==='game'&&mobileRafInterval>=15)nextMobileFrame=0;
    else{
      if(!sceneDirty&&now+.8<nextMobileFrame){nextFrame();return;}
      if(!nextMobileFrame||now-nextMobileFrame>period*3)nextMobileFrame=now+period;
      else nextMobileFrame+=period;
    }
  }
  const delta=Math.min((now-lastTime)/1000,0.18);
  lastTime=now;
  if(guest()&&activeGuestRun){
    const state=Online.sample(now);
    if(state&&state.runId===activeGuestRun)placeRemote(state,Math.max(0,delta));
    if(G.mode!=='menu')refreshHUD();
  } else if(G.mode==='game') {
    buffered+=Math.max(0,delta);
    while(buffered>=1/60&&G.mode==='game'){buffered-=1/60;updateGame(1/60);}
    refreshHUD();
  } else if(G.mode==='menu')menuSeconds+=delta;
  if(G.team.length){
    const authoritative=guest()&&Snapshots.latest?.runId===G.runId?Snapshots.latest:G;
    Haptics.observe(authoritative,G.selfId||0,G.mode==='game'||G.mode==='over');
  }
  const staticBackdrop=DeviceProfile.mobile && G.mode!=='game' &&
    (G.mode!=='menu'||Lobby.isOpen()||Palette.isOpen()||Talents.isOpen()||Achievements.isOpen());
  if(!staticBackdrop||sceneDirty)paintBattlefield();
  nextFrame();
}

function bindGameUI() {
  Achievements.init();
  Spectate.bind(()=>G,()=>{MobileInput.reset(true);pressed.clear();});
  MobileInput.bind({canPlay:()=>G?.mode==='game'&&localActor()?.hp>0&&!readingCodex&&!document.hidden,
    getAuto:()=>controls.auto,setAuto,blink:startBlink,ultimate:startUltimate,onAim:()=>{pointer.valid=false;}});
  setupOnline();
  Talents.init({onChange:()=>{
    if(G?.mode==='menu'&&roomView.status==='ready')Net.profile(myProfile());
  }});
  Palette.bind({
    beforeOpen:()=>{
      if(!['game','pause','menu'].includes(G.mode))return false;
      if(G.mode==='game')togglePause();
      closeFF();
      return true;
    },
    onChange:()=>{
      lastBuildKey='';sceneDirty=true;
      for(const actor of G.team){
        if(actor.spells?.blade)delete actor.spells.blade.bladeSpec;
      }
      if(roomView.status==='ready')Net.profile(myProfile());
      if(G?.team.length)refreshHUD(true);
      if(G?.mode==='pause')populateBuild();
    },
    afterClose:()=>{if(G?.mode==='pause')$id('resumeBtn').focus({preventScroll:true});}
  });
  CodexBook.bind({
    getGame:()=>G,
    beforeOpen:()=>{
      if(!G||!['game','pause','menu'].includes(G.mode)||Palette.isOpen())return false;
      resumeAfterCodex=G.mode==='game';
      readingCodex=true;
      if(resumeAfterCodex)togglePause();
      pressed.clear();
      closeFF();
      cancelAnimationFrame(frameHandle);
      frameHandle=0;
      return true;
    },
    afterClose:()=>{
      readingCodex=false;
      if(resumeAfterCodex&&G.mode==='pause'&&!document.hidden)togglePause();
      resumeAfterCodex=false;
      lastTime=performance.now();
      buffered=0;
      nextFrame();
    }
  });
  window.addEventListener('storage',e=>{if(Scores.sync(e))showBest();});
  window.addEventListener('pagehide',()=>{resumeAfterCodex=false;checkpointScore();});
  for(const btn of $id('variantSelector').querySelectorAll('button[data-variant]')){
    btn.addEventListener('click',()=>{selectVariant(btn.dataset.variant);Sound.unlock();Sound.play('select');});
  }
  document.querySelectorAll('[data-class]').forEach(btn=>btn.addEventListener('click',()=>changeClass(btn.dataset.class)));
  $id('startBtn').addEventListener('click',startRun);
  $id('resumeBtn').addEventListener('click',togglePause);
  $id('quitBtn').addEventListener('click',()=>finishRun());
  $id('retryBtn').addEventListener('click',startRun);
  $id('menuBtn').addEventListener('click',()=>{
    if(guest()){Net.leave();return;}
    const inRoom=G.online&&roomView.role==='host';
    backToMenu();
    if(inRoom)Lobby.open();
  });
  $id('pauseBtn').addEventListener('click',togglePause);
  $id('autoBtn').addEventListener('click',toggleAuto);
  $id('rerollDraft').addEventListener('click',()=>{draftAction('reroll');paintDraftStatus();});
  $id('choiceGrid').addEventListener('click',e=>{
    const ban=e.target.closest('[data-banish]');
    if(ban){draftAction('banish',Number(ban.dataset.banish));paintDraftStatus();return;}
    const b=e.target.closest('[data-choice]');
    if(b)pickUpgrade(Number(b.dataset.choice));
  });
  $id('soundBtn').addEventListener('click',()=>{
    controls.muted=!controls.muted;
    Sound.unlock();Sound.mute(controls.muted);syncControls();
    if(!controls.muted)Sound.play('select');
  });
  const vibration=$id('hapticsBtn');
  function syncHaptics(){
    vibration.setAttribute('aria-pressed',String(Haptics.enabled));
    vibration.title=Haptics.enabled?'震动已开启，点击关闭':'震动已关闭，点击开启';
  }
  vibration.addEventListener('click',()=>{
    Haptics.setEnabled(!Haptics.enabled);
    syncHaptics();
  });
  syncHaptics();
  $id('bgmBtn').addEventListener('click',()=>{
    Music.unlock();
    Music.setEnabled(!Music.enabled);
    syncMusicControls();syncMusic();
  });
  $id('bgmVolume').addEventListener('input',e=>{
    Music.unlock();
    Music.setVolume(Number(e.target.value)/100);
    syncMusicControls();
  });
  $id('friendlyBtn').addEventListener('click',()=>{
    const panel=$id('ffPanel'),open=panel.hidden||panel.classList.contains('hidden');
    panel.hidden=!open;panel.classList.toggle('hidden',!open);
    $id('friendlyBtn').setAttribute('aria-expanded',String(open));
  });
  $id('ffSwitch').addEventListener('change',e=>{
    if(roomView.status==='ready'){
      if(roomView.role==='host')Net.setFriendlyFire(e.target.checked);
    }else controls.ffEnabled=e.target.checked;
    syncControls();
  });
  const ratio=$id('ffRatio');
  ratio.min='0';ratio.max='100';ratio.step='5';
  ratio.addEventListener('input',e=>{controls.ffPercent=Number(e.target.value);syncControls();});
  document.addEventListener('pointerdown',e=>{
    if(!$id('relicHud').contains(e.target)&&!$id('relicTip').hidden)showRelic(null);
    if(!e.target.closest('#friendlyBtn,#ffPanel'))closeFF();
    if(!$id('tacticMenu').contains(e.target))$id('tacticMenu').open=false;
    const mixer=$id('bgmMixer');
    if(mixer?.open&&!e.target.closest('.music-tools'))mixer.open=false;
    const affix=$id('abyssAffix');
    if(affix.open&&!affix.contains(e.target))affix.open=false;
  });
  const relicIcons=$id('relicIcons');
  relicIcons.addEventListener('click',e=>{
    const b=e.target.closest('[data-relic]');
    if(b)showRelic(pinnedRelic===b.dataset.relic?null:b.dataset.relic,true);
  });
  relicIcons.addEventListener('pointerover',e=>{
    const b=e.target.closest('[data-relic]');
    if(b&&e.pointerType==='mouse'&&!pinnedRelic)showRelic(b.dataset.relic);
  });
  relicIcons.addEventListener('pointerleave',()=>{if(!pinnedRelic)showRelic(null);});
  relicIcons.addEventListener('focusin',e=>{if(e.target.dataset.relic)showRelic(e.target.dataset.relic);});
  relicIcons.addEventListener('focusout',e=>{if(!relicIcons.contains(e.relatedTarget))showRelic(null);});
  arena.addEventListener('pointermove',e=>{
    if(G.mode!=='game'||readingCodex)return;
    if(e.pointerType==='touch')return;
    MobileInput.clearAim();
    const box=arena.getBoundingClientRect();
    pointer.x=e.clientX-box.left;pointer.y=e.clientY-box.top;pointer.valid=true;
  });
  arena.addEventListener('pointerdown',e=>{
    if(G.mode!=='game')return;
    Sound.unlock();
    if(e.pointerType==='touch'&&e.clientX<window.innerWidth/2)return;
    MobileInput.clearAim();
    const box=arena.getBoundingClientRect();
    pointer.x=e.clientX-box.left;pointer.y=e.clientY-box.top;pointer.valid=true;
    arena.focus({preventScroll:true});
  });
  document.addEventListener('keydown',e=>{
    if(Lobby.isOpen()||Palette.isOpen()||Talents.isOpen()||Achievements.isOpen()||readingCodex||CodexBook.isOpen())return;
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='KeyG'&&!e.repeat&&!e.target.matches('input')&&['game','menu','pause'].includes(G.mode)){
      e.preventDefault();CodexBook.open();return;
    }
    if(e.code==='Escape'&&($id('bgmMixer')?.open||$id('abyssAffix').open||$id('tacticMenu').open)){
      e.preventDefault();$id('bgmMixer').open=false;$id('abyssAffix').open=false;$id('tacticMenu').open=false;return;
    }
    if(!e.repeat&&e.code==='Escape'&&!$id('ffPanel').hidden){e.preventDefault();closeFF();return;}
    if(Spectate.tab(e,G))return;
    if((e.code==='Escape'||e.code==='Tab')&&['game','pause'].includes(G.mode)){
      if(e.code==='Tab'&&(G.mode==='pause'||e.target.closest('.topbar,#abyssAffix')))return;
      e.preventDefault();if(!e.repeat)togglePause();return;
    }
    if(G.mode==='menu'&&e.code==='Enter'&&!e.repeat&&
      (e.target===document.body||e.target===arena||e.target.closest('[data-class]'))){
      e.preventDefault();startRun();return;
    }
    if(G.mode==='level'&&!e.repeat&&/^(Digit|Numpad)[123]$/.test(e.code)){
      e.preventDefault();pickUpgrade(Number(e.code.slice(-1))-1);return;
    }
    if(G.mode!=='game'||e.target.matches('input'))return;
    if(/^(Digit|Numpad)[1-4]$/.test(e.code)){
      e.preventDefault();
      if(!e.repeat){Online.signal(Number(e.code.slice(-1)));$id('tacticMenu').open=false;}
    }else if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code)){
      e.preventDefault();pressed.add(e.code);
    }else if(e.code==='Space'){
      e.preventDefault();if(!e.repeat)startBlink();
    }else if(e.code==='KeyQ'){
      e.preventDefault();if(!e.repeat)startUltimate();
    }else if(e.code==='KeyF'&&!e.repeat){
      e.preventDefault();toggleAuto();
    }
  });
  document.addEventListener('keyup',e=>pressed.delete(e.code));
  $id('tacticMenu').addEventListener('click',e=>{
    const button=e.target.closest('[data-callout]');
    if(!button||G.mode!=='game')return;
    Online.signal(Number(button.dataset.callout));
    $id('tacticMenu').open=false;
    arena.focus({preventScroll:true});
  });
  const suspend=()=>{resumeAfterCodex=false;pressed.clear();if(G.mode==='game'&&!G.online)togglePause();lastTime=performance.now();};
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      Haptics.reset();
      checkpointScore();suspend();
      if(G.online&&roomView.role==='host'&&G.mode==='game'){
        hostAwayPause=true;togglePause();
      }
    }else if(hostAwayPause){
      hostAwayPause=false;
      if(roomView.role==='host'&&G.online&&G.mode==='pause'&&!readingCodex&&!Palette.isOpen())togglePause();
    }
  });
  window.addEventListener('resize',resizeGame);
}

arena.tabIndex=-1;
bindGameUI();
resizeGame();
backToMenu();
Lobby.offerInvite(initialInvite);
paintUiGlyphs(document);
nextFrame();
