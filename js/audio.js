const Sound = (() => {
  let ctx, master, noiseBuffer;
  let muted = false, onEvent = null;
  const last = Object.create(null);
  const intervals = { missile:.085, lightning:.20, meteor:.22, ice:.15, laser:.20, level:.20, hit:.16, gem:.12, blink:.12, select:.04, boss:1, chest:.30, defeat:1, nova:.24, start:.4 };

  function unlock() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        ctx = new Audio();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : .42;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -13;
        limiter.knee.value = 10;
        limiter.ratio.value = 8;
        limiter.attack.value = .003;
        limiter.release.value = .14;
        master.connect(limiter);
        limiter.connect(ctx.destination);
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      } catch (e) { ctx = undefined; return; }
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
  }
  function mute(value) {
    muted = !!value;
    if (master) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(muted ? 0 : .42, t, .012);
    }
    return muted;
  }
  function envelope(source, volume, t, duration, attack, filter) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), t + Math.min(attack, duration * .45));
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    if (filter) {
      source.connect(filter);
      filter.connect(gain);
    } else source.connect(gain);
    gain.connect(master);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (filter) filter.disconnect();
    };
  }
  function tone(t, f0, f1, duration, volume, type = 'sine', attack = .008) {
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(f0, t);
    source.frequency.exponentialRampToValueAtTime(f1, t + duration);
    envelope(source, volume, t, duration, attack);
    source.start(t);
    source.stop(t + duration + .01);
  }
  function noise(t, f0, f1, duration, volume, q = .8, type = 'bandpass') {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(f1, t + duration);
    envelope(source, volume, t, duration, .004, filter);
    source.start(t, Math.random() * .8);
    source.stop(t + duration + .01);
  }
  function chime(t, notes, gap, duration, volume) {
    notes.forEach((freq, i) => {
      const at = t + i * gap;
      tone(at, freq * 1.003, freq, duration, volume);
      tone(at, freq * 2.01, freq * 2, duration * .5, volume * .25, 'triangle');
    });
  }
  function play(kind, intensity = 1) {
    if(onEvent)onEvent(kind,intensity);
    if (muted || !ctx || !master || ctx.state === 'closed') return;
    const t = ctx.currentTime + .003;
    if (last[kind] !== undefined && t - last[kind] < (intervals[kind] || .1)) return;
    last[kind] = t;
    const v = Math.min(1.35, Math.max(.04, Number(intensity) || 1));
    switch (kind) {
      case 'missile':
        tone(t, 510, 147, .15, v * .16, 'triangle');
        tone(t, 1110, 370, .075, v * .055);
        break;
      case 'lightning':
        noise(t, 6300, 360, .23, v * .55, .9, 'lowpass');
        noise(t + .045, 5200, 1200, .035, v * .35);
        tone(t, 144, 43, .22, v * .22, 'triangle');
        break;
      case 'meteor':
        noise(t, 2900, 110, .62, v * .68, .75, 'lowpass');
        tone(t, 135, 34, .46, v * .47);
        tone(t + .05, 79, 38, .4, v * .17, 'triangle'); break;
      case 'ice':
        chime(t, [1110, 1661], .024, .19, v * .075);
        noise(t, 3800, 7200, .11, v * .12, 1.8); break;
      case 'laser':
        tone(t, 385, 133, .29, v * .13, 'sawtooth', .024);
        tone(t, 784, 248, .32, v * .10, 'sine', .02); break;
      case 'level':
        chime(t, [392, 493.88, 587.33, 783.99, 987.77], .073, .82, v * .24); break;
      case 'hit':
        noise(t, 1300, 240, .095, v * .24);
        tone(t, 150, 68, .1, v * .23, 'triangle'); break;
      case 'gem':
        tone(t, 1090, 1380, .075, v * .065); break;
      case 'blink':
        noise(t, 480, 4800, .16, v * .39);
        tone(t, 330, 930, .13, v * .13, 'triangle'); break;
      case 'select':
        tone(t, 554, 740, .09, v * .105, 'triangle'); break;
      case 'boss':
        [65.41, 69.3, 98].forEach((f, i) => tone(t + i * .13, f * 1.05, f, 1.28, v * .19, 'sawtooth', .12));
        noise(t, 200, 1700, .9, v * .23); break;
      case 'chest':
        chime(t, [523.25, 659.25, 783.99, 1046.5], .054, .58, v * .18); break;
      case 'defeat':
        chime(t, [392, 349.23, 311.13, 196], .22, .94, v * .23); break;
      case 'nova':
        tone(t, 290, 48, .47, v * .33, 'triangle');
        noise(t, 700, 6100, .13, v * .45);
        noise(t + .09, 3800, 330, .34, v * .4); break;
      case 'superconduct':
        noise(t, 6900, 2100, .18, v * .31, 1.4);
        chime(t, [831, 1245, 1661], .045, .42, v * .12);
        tone(t + .08, 290, 86, .32, v * .18, 'triangle'); break;
      case 'blackhole':
        tone(t, 175, 31, .84, v * .35, 'sine', .08);
        tone(t + .04, 185, 37, .71, v * .13, 'triangle', .09);
        noise(t, 850, 150, .78, v * .22, 1.7); break;
      case 'overload':
        tone(t, 251, 421, .20, v * .13, 'triangle');
        tone(t + .24, 422, 688, .16, v * .14, 'triangle');
        noise(t + .48, 1560, 4500, .19, v * .27); break;
      case 'start':
        chime(t, [220, 329.63, 440, 659.25], .105, .54, v * .2); break;
    }
  }
  return Object.freeze({ unlock, mute, play, observe(fn){onEvent=fn;}, get context(){return ctx;} });
})();

const Music = (() => {
  // Each bar contains sixteen steps. The last chord borrows C sharp from D harmonic minor.
  const sixteenth=60/96/4;
  const harmony=[
    {bass:38, pad:[50,57,65,76], upper:[74,77,81,76,81,77,84,81]},
    {bass:34, pad:[50,53,57,70], upper:[74,77,82,81,77,74,81,77]},
    {bass:31, pad:[50,55,58,69], upper:[70,74,79,81,79,74,82,79]},
    {bass:33, pad:[49,55,57,64], upper:[73,76,81,79,76,73,70,73]}
  ];
  const bassPattern=[0,null,null,null,0,null,12,null,null,null,7,null,0,null,null,12];
  const prefsKey='arcane-brigade.music.v1';
  const comboThreshold=12;
  let enabled=true, volume=.38;
  let ctx=null, output=null, hatBuffer=null, run=null;
  let playing=false, fierce=false, cursor=0;

  function readPrefs(){
    try{
      const p=JSON.parse(localStorage.getItem(prefsKey));
      if(typeof p?.enabled==='boolean')enabled=p.enabled;
      if(Number.isFinite(p?.volume))volume=Math.max(0,Math.min(1,p.volume));
    }catch{}
  }
  function savePrefs(){
    try{localStorage.setItem(prefsKey,JSON.stringify({enabled,volume}));}catch{}
  }
  function prepare(){
    const audio=Sound.context;
    if(!audio||ctx===audio)return;
    ctx=audio;
    output=ctx.createGain();
    output.gain.value=volume;
    // The effects bus has its own mute and limiter. Only the music bus enters this compressor.
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-15;comp.knee.value=14;comp.ratio.value=3;
    comp.attack.value=.009;comp.release.value=.22;
    output.connect(comp);comp.connect(ctx.destination);
    hatBuffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*.18),ctx.sampleRate);
    const data=hatBuffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    ctx.addEventListener('statechange',reconcile);
  }
  function unlock(){
    Sound.unlock();
    prepare();reconcile();
  }
  function setEnabled(value){
    enabled=Boolean(value);savePrefs();reconcile();
  }
  function setVolume(value){
    if(!Number.isFinite(value))return;
    volume=Math.max(0,Math.min(1,value));
    if(output)output.gain.setTargetAtTime(volume,ctx.currentTime,.025);
    savePrefs();
  }
  const hz=midi=>440*Math.pow(2,(midi-69)/12);

  function voice(s,source,t,length,level,attack,sustain,bus,filter){
    const amp=ctx.createGain(), gain=amp.gain;
    gain.setValueAtTime(.00001,t);
    gain.exponentialRampToValueAtTime(level,t+attack);
    gain.exponentialRampToValueAtTime(Math.max(.00002,level*sustain),t+Math.max(attack+.002,length*.67));
    gain.exponentialRampToValueAtTime(.00001,t+length);
    if(filter){source.connect(filter);filter.connect(amp);}else source.connect(amp);
    amp.connect(bus);
    s.voices.add(source);
    source.onended=()=>{
      source.disconnect();if(filter)filter.disconnect();amp.disconnect();
      s.voices.delete(source);
      if(s.stopped&&!s.voices.size)disconnect(s);
    };
    source.start(t);source.stop(t+length+.012);
  }
  function note(s,type,midi,t,length,level,attack,sustain,bus,cutoff=0,detune=0){
    const source=ctx.createOscillator();
    source.type=type;source.frequency.value=hz(midi);source.detune.value=detune;
    let filter=null;
    if(cutoff){
      filter=ctx.createBiquadFilter();filter.type='lowpass';
      filter.Q.value=.7;filter.frequency.setValueAtTime(cutoff,t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(110,cutoff*.49),t+length);
    }
    voice(s,source,t,length,level,attack,sustain,bus,filter);
  }
  function pad(s,chord,t,length){
    // Soft filtered strings fade into each new voicing, with alternating detune.
    const attack=Math.min(.45,length*.25);
    chord.pad.forEach((m,i)=>note(s,i===3?'triangle':'sawtooth',m,t+i*.012,length,
      i===3?.024:.037,attack,.8,s.bus,520+i*180,i%2?4:-4));
  }
  function kick(s,t,accent){
    const body=ctx.createOscillator();
    body.frequency.setValueAtTime(139,t);
    body.frequency.exponentialRampToValueAtTime(46,t+.085);
    body.frequency.exponentialRampToValueAtTime(32,t+.22);
    voice(s,body,t,.24,.46*accent,.005,.12,s.tension);
  }
  function hat(s,t,open,accent){
    const noise=ctx.createBufferSource();noise.buffer=hatBuffer;
    const high=ctx.createBiquadFilter();high.type='highpass';
    high.frequency.value=open?5400:6900;high.Q.value=.72;
    voice(s,noise,t,open?.15:.052,.135*accent,.003,.16,s.tension,high);
  }
  function schedule(s,index,t){
    const step=index%16, bar=Math.floor(index/16);
    const chord=harmony[bar%harmony.length];
    if(step===0)pad(s,chord,t,sixteenth*16+.21);
    const offset=bassPattern[step];
    if(offset!==null){
      const strength=step%4===0?1:.66;
      const length=(step===0?3.2:step===4?1.6:1.15)*sixteenth;
      note(s,'triangle',chord.bass+offset,t,length,.235*strength,.012,.48,s.bus,720);
      note(s,'sine',chord.bass+offset-12,t,length*.94,.11*strength,.015,.55,s.bus);
    }
    // Continue scoring the outgoing layer only as long as its crossfade remains audible.
    if(!fierce && t>=s.releaseUntil)return;
    if(step===0||step===8||step===10&&bar%2||step===14&&bar%4===3)kick(s,t,step%8===0?1:.58);
    if(step%2===0||bar%2&&step===15)hat(s,t+(step%4===2?.011:0),step===14,step%4===0?.58:1);
    if(step%2===0){
      const degree=chord.upper[(step/2+(bar>=4?2:0))%8];
      note(s,'sawtooth',degree,t,.18,step%4===0?.088:.062,.013,.4,s.tension,1900);
      if(step===6||step===14)note(s,'sine',degree+12,t+.07,.24,.031,.023,.4,s.tension);
    }
  }
  function pump(s){
    if(run!==s||s.stopped)return;
    const now=ctx.currentTime;
    if(s.next<now-.12){
      // Skip missed steps if the tab or audio clock stalls; never play a queue of old notes.
      const skip=Math.ceil((now+.025-s.next)/sixteenth);
      s.index+=skip;s.next+=skip*sixteenth;
    }
    while(s.next<now+.16){
      schedule(s,s.index,s.next);
      s.next+=sixteenth;s.index++;
    }
  }
  function disconnect(s){s.tension.disconnect();s.bus.disconnect();}
  function stop(){
    if(!run)return;
    const s=run,now=ctx.currentTime;
    run=null;s.stopped=true;clearInterval(s.clock);
    cursor=s.index;
    s.bus.gain.cancelScheduledValues(now);
    s.bus.gain.setTargetAtTime(0,now,.012);
    for(const source of s.voices){try{source.stop(now+.055);}catch{}}
    if(!s.voices.size)disconnect(s);
  }
  function start(){
    const t=ctx.currentTime;
    const s={index:cursor,next:t+.026,bus:ctx.createGain(),tension:ctx.createGain(),
      releaseUntil:0,voices:new Set(),stopped:false,clock:null};
    s.bus.gain.setValueAtTime(.0001,t);s.bus.gain.setTargetAtTime(1,t,.04);
    s.tension.gain.value=0;
    s.tension.gain.setTargetAtTime(fierce?1:0,t,.35);
    s.tension.connect(s.bus);s.bus.connect(output);
    run=s;
    const step=cursor%16;
    if(step)pad(s,harmony[Math.floor(cursor/16)%4],s.next,(16-step)*sixteenth+.18);
    pump(s);s.clock=setInterval(()=>pump(s),40);
  }
  function reconcile(){
    if(playing&&enabled&&ctx?.state==='running'&&!document.hidden){
      if(!run)start();
    }else stop();
  }
  function sync(state){
    const nextFierce=Boolean(state.boss)||state.combo>=comboThreshold;
    if(run && nextFierce!==fierce){
      const now=ctx.currentTime;
      run.tension.gain.setTargetAtTime(nextFierce?1:0,now,nextFierce?.31:.54);
      run.releaseUntil=nextFierce?0:now+2.5;
    }
    playing=Boolean(state.playing);fierce=nextFierce;reconcile();
  }
  function reset(){stop();cursor=0;playing=false;fierce=false;}
  readPrefs();
  document.addEventListener('visibilitychange',reconcile);
  window.addEventListener('pagehide',stop);
  return Object.freeze({unlock,sync,reset,setEnabled,setVolume,comboThreshold,
    get enabled(){return enabled;}, get volume(){return volume;},
    get scene(){return run?(fierce?'climax':'explore'):'silent';}
  });
})();
