(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const W = 480, H = 270, FLOOR = 222;
  const $ = id => document.getElementById(id);
  const images = {
    david: new Image(),
    grenbaud: new Image()
  };
  images.david.src = 'assets/sprites/david-rubino.png';
  images.grenbaud.src = 'assets/sprites/grenbaud.png';
  const names = { david: 'DAVID RUBINO', grenbaud: 'GRENBAUD' };
  const stats = {
    david: { power: 1.22, speed: 0.88, color: '#b76aff', special: 24 },
    grenbaud: { power: 0.95, speed: 1.18, color: '#8f5cff', special: 20 }
  };
  const ui = {
    menu: $('menu'), end: $('end-screen'), start: $('start'), rematch: $('rematch'), back: $('back-menu'),
    p1: $('p1-label'), p2: $('p2-label'), p1h: $('p1-health'), p2h: $('p2-health'),
    p1e: $('p1-energy'), p2e: $('p2-energy'), clock: $('clock'), status: $('status'),
    winner: $('winner-title'), subtitle: $('winner-subtitle'), toast: $('toast')
  };
  const input = { left:false, right:false, block:false, jump:false, punch:false, kick:false, special:false };
  let selected = 'david', player, cpu, running = false, gameOver = false, timer = 99, timerAcc = 0;
  let lastTime = 0, toastTimer = 0, shake = 0, particles = [], stars = [], frame = 0, hitStop = 0;
  let audioCtx = null;

  function makeFighter(kind, x, side, isPlayer) {
    return { kind, x, y:FLOOR, vy:0, facing:side === 'left' ? 1 : -1, hp:100, energy:0,
      side, isPlayer, action:'idle', actionTime:0, cooldown:0, hitDone:false, stun:0,
      walk:0, block:false, grounded:true, invuln:0, flash:0, wins:0 };
  }
  function startGame() {
    player = makeFighter(selected, 143, 'left', true);
    cpu = makeFighter(selected === 'david' ? 'grenbaud' : 'david', 337, 'right', false);
    timer=99; timerAcc=0; particles=[]; shake=0; hitStop=0; gameOver=false; running=true;
    ui.p1.textContent=names[player.kind]; ui.p2.textContent=names[cpu.kind];
    ui.menu.classList.remove('visible'); ui.end.classList.remove('visible');
    ui.status.textContent='FIGHT!'; updateHud(); toast('FIGHT!');
  }
  function updateHud() {
    if (!player || !cpu) return;
    ui.p1h.style.width = `${Math.max(0,player.hp)}%`; ui.p2h.style.width = `${Math.max(0,cpu.hp)}%`;
    ui.p1e.style.width = `${player.energy}%`; ui.p2e.style.width = `${cpu.energy}%`;
    ui.clock.textContent = String(Math.max(0,timer)).padStart(2,'0');
  }
  function toast(text) { ui.toast.textContent=text; ui.toast.classList.add('show'); toastTimer=0.7; }
  function sound(freq=180, duration=.07, type='square') {
    try { audioCtx ||= new (window.AudioContext||window.webkitAudioContext)(); const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.type=type; o.frequency.setValueAtTime(freq,audioCtx.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(55,freq*.55),audioCtx.currentTime+duration); g.gain.setValueAtTime(.035,audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration); o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration); } catch(_) {}
  }
  function spawnHit(x,y,color,strong=false) {
    const n=strong?18:9;
    for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=(strong?1.6:1)+Math.random()*2.2;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.25+Math.random()*.25,color,size:strong?2.5:2});}
    shake=strong?7:3; hitStop=strong?.07:.035;
  }
  function attack(f, type) {
    if (!running || gameOver || f.cooldown>0 || f.stun>0 || f.action==='attack') return;
    if (type==='special') { if(f.energy<45) { if(f.isPlayer) toast('ENERGIA INSUFFICIENTE'); return; } f.energy-=45; f.action='attack'; f.attackType='special'; f.actionTime=.43; f.cooldown=.62; f.hitDone=false; sound(420,.18,'sawtooth'); return; }
    f.action='attack'; f.attackType=type; f.actionTime=type==='kick'?.34:.27; f.cooldown=type==='kick'?.43:.34; f.hitDone=false;
    sound(type==='kick'?245:155,.06);
  }
  function jump(f){if(f.grounded && running && !gameOver && f.stun<=0){f.vy=-6.7;f.grounded=false;f.action='jump';sound(300,.06,'triangle');}}
  function applyAttack(attacker, defender, dt) {
    if(attacker.action!=='attack' || attacker.hitDone) return;
    const t=attacker.actionTime, type=attacker.attackType;
    const active = type==='special' ? t<.34&&t>.13 : t<.23&&t>.08;
    const reach=type==='kick'?67:(type==='special'?96:57);
    if(active && Math.abs(attacker.x-defender.x)<reach && Math.abs(attacker.y-defender.y)<48) {
      attacker.hitDone=true;
      const blocked=defender.block && defender.grounded && defender.stun<=0;
      const raw=(type==='special'?29:type==='kick'?14:10)*stats[attacker.kind].power;
      const damage=blocked?Math.ceil(raw*.18):Math.ceil(raw);
      defender.hp=Math.max(0,defender.hp-damage);
      defender.stun=blocked?.12:.28;
      defender.invuln=.18;
      defender.x += attacker.facing*(blocked?4:type==='special'?22:12);
      defender.x=Math.max(45,Math.min(W-45,defender.x));
      attacker.energy=Math.min(100,attacker.energy+(blocked?5: type==='special'?0:13));
      if(!blocked) defender.energy=Math.min(100,defender.energy+5);
      spawnHit((attacker.x+defender.x)/2, defender.y-65, type==='special'?'#dca2ff':blocked?'#79e5ff':'#ffe184',type==='special');
      if(attacker.isPlayer) toast(blocked?'GUARD!':type==='special'?'SPECIAL HIT!':'HIT!');
      sound(blocked?300:type==='special'?95:120,.13,blocked?'triangle':'sawtooth');
    }
  }
  function updateFighter(f, enemy, dt) {
    f.cooldown=Math.max(0,f.cooldown-dt); f.stun=Math.max(0,f.stun-dt); f.invuln=Math.max(0,f.invuln-dt); f.flash=Math.max(0,f.flash-dt);
    f.block=f.isPlayer?input.block:false;
    if(f.action==='attack'){f.actionTime-=dt;if(f.actionTime<=0)f.action='idle';}
    let move=0;
    if(f.isPlayer){ if(f.stun<=0 && f.action!=='attack'){move=(input.left?-1:0)+(input.right?1:0);if(input.jump){jump(f);input.jump=false;} if(input.punch){attack(f,'punch');input.punch=false;} if(input.kick){attack(f,'kick');input.kick=false;} if(input.special){attack(f,'special');input.special=false;}} }
    else if(f.stun<=0){
      const d=enemy.x-f.x, ad=Math.abs(d); f.facing=d>=0?1:-1;
      if(f.action!=='attack') {
        if(ad>67) move=Math.sign(d);
        else if(f.cooldown<=0){const r=Math.random();attack(f,r<.18&&f.energy>=45?'special':r<.52?'kick':'punch');}
        if(f.grounded && ad<110 && Math.random()<.0018) jump(f);
      }
    }
    if(move!==0 && f.action!=='attack' && f.stun<=0){f.x+=move*102*stats[f.kind].speed*dt;f.walk+=dt*10;f.action='walk';} else if(f.action==='walk')f.action='idle';
    if(!f.isPlayer && f.action!=='attack' && f.block && Math.abs(enemy.x-f.x)<65)f.block=true;
    f.x=Math.max(42,Math.min(W-42,f.x));
    f.vy+=17*dt; f.y+=f.vy;
    if(f.y>=FLOOR){f.y=FLOOR;f.vy=0;f.grounded=true;if(f.action==='jump')f.action='idle';}
    if(f.isPlayer && f.action==='attack') f.x+=f.facing*(f.attackType==='special'?22: f.attackType==='kick'?12:8)*dt*6;
    if(!f.isPlayer && f.action==='attack') f.x+=f.facing*(f.attackType==='special'?16:8)*dt*5;
    f.x=Math.max(42,Math.min(W-42,f.x));
    applyAttack(f,enemy,dt);
  }
  function finishGame(winner) {
    gameOver=true;running=false;ui.status.textContent='K.O.';ui.winner.textContent=winner==='player'?'K.O.':'K.O.';
    ui.subtitle.textContent=winner==='player'?`${names[player.kind]} VINCE!`:`${names[cpu.kind]} VINCE!`;
    ui.end.classList.add('visible');toast('K.O.');sound(75,.45,'sawtooth');
  }
  function update(dt) {
    if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)ui.toast.classList.remove('show');}
    if(shake>0)shake=Math.max(0,shake-dt*28);
    for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.06;p.life-=dt;if(p.life<=0)particles.splice(i,1);}
    if(!running||gameOver)return;
    if(hitStop>0){hitStop-=dt;return;}
    timerAcc+=dt;if(timerAcc>=1){timer--;timerAcc=0;if(timer<=0){finishGame(player.hp>=cpu.hp?'player':'cpu');return;}}
    const gap=Math.abs(player.x-cpu.x); if(gap<48){const push=(48-gap)*.5;player.x-=push;cpu.x+=push;}
    player.facing=player.x<cpu.x?1:-1;cpu.facing=-player.facing;
    updateFighter(player,cpu,dt); updateFighter(cpu,player,dt);
    updateHud();
    if(player.hp<=0)finishGame('cpu');else if(cpu.hp<=0)finishGame('player');
  }
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  function drawBackground(t) {
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#141239');g.addColorStop(.57,'#39206d');g.addColorStop(1,'#090d22');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // Pixel-art skyline
    for(let i=0;i<17;i++){const x=i*31-4,h=42+((i*37)%57);rect(x,120-h,24,h,'#171a3c');rect(x+3,123-h,18,h-4,'#24204e');for(let wy=0;wy<4;wy++)for(let wx=0;wx<2;wx++)if((i+wx+wy)%3!==0)rect(x+5+wx*8,130-h+wy*10,3,4,(i%2?'#8b4fff':'#46c7ef')+'88');}
    // Giant streaming room sign
    rect(190,55,100,54,'#22174a');rect(194,59,92,46,'#6d37a7');rect(197,62,86,40,'#15102f');
    ctx.fillStyle='#be72ff';ctx.font='bold 18px monospace';ctx.textAlign='center';ctx.fillText('LIVE',240,88);
    // LED side panels
    rect(19,83,29,60,'#19264c');rect(22,86,23,54,'#224e76');rect(433,82,28,61,'#241849');rect(436,85,22,55,'#6933a1');
    for(let i=0;i<5;i++){rect(25,92+i*9,17,3,i%2?'#d26bff':'#65d9ff');rect(439,92+i*9,15,3,i%2?'#ff648b':'#9d70ff');}
    // Floor
    rect(0,181,W,89,'#18112d');rect(0,181,W,5,'#c15cff');
    for(let y=190;y<274;y+=11){line(0,y,W,y,'#523078',1);}
    for(let x=-100;x<600;x+=38){line(240,184,x,270,'#573477',1);}
    // Neon floor reflection
    rect(70,187,90,2,'#944cff');rect(320,194,88,2,'#e34d9c');
    // Audience silhouettes
    for(let i=0;i<25;i++){const x=(i*23+((t*3)|0)%23)%480;rect(x,174-(i%3)*3,5,8,'#08091c');rect(x+1,171-(i%3)*3,3,3,'#252044');}
  }
  function drawFighter(f,t) {
    const img=images[f.kind]; if(!img.complete||!img.naturalWidth){rect(f.x-14,f.y-78,28,75,stats[f.kind].color);return;}
    const idle=Math.sin(t*5+(f.isPlayer?0:1))*1.5;
    const walking=f.action==='walk'?Math.sin(f.walk*1.9)*3:0;
    const jumping=f.y<FLOOR-1;
    const attackProgress=f.action==='attack'?1-Math.max(0,f.actionTime)/.43:0;
    const lunge=f.action==='attack'?Math.sin(Math.min(1,attackProgress)*Math.PI)* (f.attackType==='special'?10:6):0;
    const height=150, width=height*(img.naturalWidth/img.naturalHeight);
    const x=f.x-(width/2)+f.facing*lunge;
    const y=f.y-height+(jumping?0:idle+walking*.25);
    // Ground shadow
    ctx.save();ctx.globalAlpha=jumping?.15:.34;ctx.fillStyle='#03040b';ctx.beginPath();ctx.ellipse(f.x,FLOOR+1,27+(jumping?-7:0),4,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(f.x,0);ctx.scale(f.facing,1);ctx.translate(-f.x,0);
    if(f.action==='attack' && f.attackType==='special') {ctx.shadowColor='#bc70ff';ctx.shadowBlur=22;}
    if(f.invuln>0 && Math.floor(t*22)%2===0)ctx.globalAlpha=.5;
    if(f.flash>0){ctx.filter='brightness(1.55)';}
    if(f.block){ctx.translate(-3,0);}
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,Math.round(x),Math.round(y),Math.round(width),height);
    ctx.filter='none';ctx.shadowBlur=0;ctx.globalAlpha=1;
    // Hit aura for super move
    if(f.action==='attack'&&f.attackType==='special'){
      ctx.globalAlpha=.5;ctx.fillStyle='#bc70ff';ctx.beginPath();ctx.ellipse(f.x+f.facing*38,f.y-75,25+attackProgress*16,9,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    }
    ctx.restore();
    if(f.block){ctx.strokeStyle='#6be4ff';ctx.lineWidth=2;ctx.strokeRect(f.x-24,f.y-123,48,78);}
  }
  function drawParticles(){for(const p of particles){ctx.globalAlpha=Math.max(0,p.life*3);rect(p.x,p.y,p.size,p.size,p.color);ctx.globalAlpha=1;}}
  function render(now) {
    const t=now/1000;ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    drawBackground(t);
    if(player&&cpu){
      drawFighter(cpu,t);drawFighter(player,t);
      // center divider glimmer
      if(running){ctx.globalAlpha=.35+Math.sin(t*5)*.12;rect(239,185,2,7,'#e3a9ff');ctx.globalAlpha=1;}
    } else {
      // title-screen silhouettes
      const a=images.david,b=images.grenbaud;
      [a,b].forEach((img,i)=>{if(img.complete&&img.naturalWidth){ctx.save();ctx.globalAlpha=.72;ctx.translate(i?370:110,0);ctx.scale(i?-1:1,1);ctx.drawImage(img,-62,61,124,154);ctx.restore();}});
      ctx.fillStyle='#e2d6ff';ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText('SCEGLI IL TUO FIGHTER',240,155);
    }
    drawParticles();ctx.restore();
  }
  function loop(now){const dt=Math.min(.034,(now-lastTime)/1000||0);lastTime=now;frame++;update(dt);render(now);requestAnimationFrame(loop);}
  function clearInput(){Object.keys(input).forEach(k=>input[k]=false);document.querySelectorAll('button.pressed').forEach(b=>b.classList.remove('pressed'));}
  function bindHold(btn,key){const on=e=>{e.preventDefault();input[key]=true;btn.classList.add('pressed');try{btn.setPointerCapture(e.pointerId);}catch(_){}};const off=e=>{e.preventDefault();input[key]=false;btn.classList.remove('pressed');};btn.addEventListener('pointerdown',on);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>btn.addEventListener(ev,off));}
  function bindAction(btn,key){const on=e=>{e.preventDefault();input[key]=true;btn.classList.add('pressed');try{btn.setPointerCapture(e.pointerId);}catch(_){}};const off=e=>{e.preventDefault();btn.classList.remove('pressed');};btn.addEventListener('pointerdown',on);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>btn.addEventListener(ev,off));}
  document.querySelectorAll('[data-hold]').forEach(btn=>bindHold(btn,btn.dataset.hold));
  document.querySelectorAll('[data-action]').forEach(btn=>bindAction(btn,btn.dataset.action));
  document.querySelectorAll('[data-choice]').forEach(btn=>btn.addEventListener('click',()=>{selected=btn.dataset.choice;document.querySelectorAll('[data-choice]').forEach(b=>b.classList.toggle('selected',b===btn));}));
  ui.start.addEventListener('click',startGame);ui.rematch.addEventListener('click',startGame);ui.back.addEventListener('click',()=>{clearInput();ui.end.classList.remove('visible');ui.menu.classList.add('visible');running=false;gameOver=false;});
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='a'||k==='arrowleft')input.left=true;if(k==='d'||k==='arrowright')input.right=true;if(k==='w'||k===' ')input.jump=true;if(k==='j')input.punch=true;if(k==='k')input.kick=true;if(k==='l')input.block=true;if(k==='u')input.special=true;});
  window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='a'||k==='arrowleft')input.left=false;if(k==='d'||k==='arrowright')input.right=false;if(k==='l')input.block=false;});
  window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
  updateHud();requestAnimationFrame(loop);
})();
