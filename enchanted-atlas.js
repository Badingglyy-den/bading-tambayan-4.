/* THE ENCHANTED ATLAS · Phase 2 playable Astral Sanctuary */
(() => {
  "use strict";
  const overlay = document.getElementById("enchantedAtlasOverlay");
  if (!overlay || overlay.dataset.ready === "1") return;
  overlay.dataset.ready = "1";
  const KEY = "bt_enchanted_atlas_v1";
  const $ = id => overlay.querySelector("#" + id);
  const entrance = $("atlasEntrance"), hub = $("atlasHub");
  const continueBtn = $("atlasContinue"), notice = $("atlasNotice");
  let save = { version: 1, entered: false, lastScreen: "entrance", travelerTitle: "Atlas Traveler", player: {x:480,y:430}, discoveries: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const old = JSON.parse(raw); if (old && old.version === 1) save = { ...save, ...old }; }
  } catch (_) {}
  if (!save.player || !Number.isFinite(save.player.x) || !Number.isFinite(save.player.y)) save.player = {x:480,y:430};
  if (!Array.isArray(save.discoveries)) save.discoveries = [];
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) {} }
  function travelerName() {
    const profile = document.getElementById("profileHeroName");
    return (profile && profile.textContent.trim()) || save.travelerName || "Wandering Traveler";
  }
  function showEntrance() {
    entrance.hidden = false; hub.hidden = true; save.lastScreen = "entrance"; persist();
  }
  function enterSanctuary() {
    entrance.hidden = true; hub.hidden = false; save.entered = true; save.lastScreen = "sanctuary";
    save.travelerName = travelerName(); persist();
    const name = $("atlasTravelerName"); if (name) name.textContent = save.travelerName;
    startGame();
  }
  function openAtlas() {
    overlay.hidden = false; document.body.classList.add("atlas-open"); document.documentElement.style.overflow = "hidden";
    if (save.entered && save.lastScreen === "sanctuary") enterSanctuary(); else showEntrance();
  }
  function closeAtlas() {
    overlay.hidden = true; document.body.classList.remove("atlas-open"); document.documentElement.style.overflow = "";
    save.lastScreen = hub.hidden ? "entrance" : "sanctuary"; persist();
  }
  document.querySelectorAll("[data-open-enchanted-atlas]").forEach(button => button.addEventListener("click", event => { event.preventDefault(); openAtlas(); }));
  $("atlasBegin").addEventListener("click", enterSanctuary);
  $("atlasContinue").addEventListener("click", enterSanctuary);
  $("atlasBackToEntrance").addEventListener("click", showEntrance);
  $("atlasClose").addEventListener("click", closeAtlas);
  overlay.addEventListener("click", event => { if (event.target === overlay) closeAtlas(); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !overlay.hidden) closeAtlas();
    if (!overlay.hidden && !hub.hidden) {
      const k = event.key.toLowerCase();
      if (["arrowup","w","arrowdown","s","arrowleft","a","arrowright","d"].includes(k)) { event.preventDefault(); keys.add(k); }
      if (k === " " || k === "e" || k === "enter") { event.preventDefault(); interact(); }
    }
  });
  document.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
  if (save.entered) continueBtn.hidden = false;

  const locations = [
    {id:"crystal",name:"Crystal Heart",x:480,y:170,emoji:"💎",desc:"The sanctuary's ancient heart hums beneath your fingertips. A thread of starlight answers your touch.",detail:"The Crystal Heart remembers every traveler who has ever crossed the Atlas. Its light will guide the way between realms."},
    {id:"library",name:"Spell Library",x:205,y:175,emoji:"📚",desc:"A floating book turns its pages by itself. The library smells of old paper and rain.",detail:"Shelves stretch into impossible heights. You discover a beginner's spell index, though its first page is still blank."},
    {id:"garden",name:"Familiar Garden",x:755,y:180,emoji:"🦋",desc:"Tiny lights flutter between glowing flowers. Something small and curious peeks out.",detail:"The garden is a safe haven for magical companions. A shy little spirit leaves a shimmering pawprint in the grass."},
    {id:"fountain",name:"Starlight Fountain",x:480,y:350,emoji:"⛲",desc:"Water rises in a slow spiral, carrying tiny constellations.",detail:"The fountain reflects a sky that is not quite the one above you. You make a quiet wish; the water glows in reply."},
    {id:"gallery",name:"Relic Gallery",x:185,y:390,emoji:"🏺",desc:"Ancient relics rest beneath glassy light. One gives a soft, musical chime.",detail:"A moonstone pendant is displayed here. Its inscription reads: 'Every wonder begins with a question.'"},
    {id:"quests",name:"Quest Board",x:785,y:390,emoji:"📜",desc:"A fresh parchment unfurls as you approach.",detail:"Your first task: visit the Crystal Heart, Spell Library, and Familiar Garden. The sanctuary rewards curiosity."},
    {id:"hall",name:"Atlas Hall",x:480,y:495,emoji:"🏛️",desc:"The grand doors are warm with returning magic.",detail:"Atlas Hall is the sanctuary's gathering place. Five sealed gateways wait beyond its central chamber."}
  ];
  const keys = new Set();
  let canvas, ctx, gameWrap, promptEl, panel, player={x:480,y:430}, running=false, raf=0, lastTime=0, nearby=null;
  const obstacles = [
    {x:105,y:85,w:145,h:110},{x:710,y:85,w:145,h:110},
    {x:95,y:300,w:125,h:105},{x:740,y:300,w:125,h:105},
    {x:385,y:105,w:190,h:72},{x:380,y:450,w:200,h:80}
  ];
  function startGame() {
    if (!canvas) buildGame();
    player.x = Math.max(35,Math.min(925,save.player.x)); player.y = Math.max(35,Math.min(525,save.player.y));
    updateProgress(); running=true; cancelAnimationFrame(raf); lastTime=0; raf=requestAnimationFrame(loop);
  }
  function buildGame() {
    const scene = $("atlasScene");
    if (!scene) return;
    gameWrap=document.createElement("div"); gameWrap.className="atlas-game-wrap";
    gameWrap.innerHTML = '<div class="atlas-game-heading"><div><strong>Explore the Sanctuary</strong><small>Wander freely. Walk close to a place and tap INTERACT.</small></div><span class="atlas-discovery-count" id="atlasDiscoveryCount">0 / 7 found</span></div><div class="atlas-game-frame"><canvas id="atlasGameCanvas" width="960" height="560" aria-label="Top-down map of the Astral Sanctuary"></canvas><div class="atlas-game-prompt" id="atlasGamePrompt">✦ Explore the paths</div></div><div class="atlas-game-bottom"><div class="atlas-dpad" aria-label="Movement controls"><button type="button" data-dir="up" aria-label="Move up">▲</button><div><button type="button" data-dir="left" aria-label="Move left">◀</button><button type="button" data-dir="down" aria-label="Move down">▼</button><button type="button" data-dir="right" aria-label="Move right">▶</button></div></div><button class="atlas-interact" id="atlasInteract" type="button">✧ INTERACT</button><span class="atlas-control-hint">Keyboard: WASD / arrows · E to interact</span></div><div class="atlas-discovery-panel" id="atlasDiscoveryPanel" hidden><div><span class="atlas-panel-kicker">SANCTUARY DISCOVERY</span><button type="button" id="atlasPanelClose" aria-label="Close discovery">✕</button></div><h3 id="atlasPanelTitle"></h3><p id="atlasPanelText"></p><small id="atlasPanelStatus"></small></div>';
    scene.insertAdjacentElement("afterend",gameWrap);
    canvas=$("atlasGameCanvas"); ctx=canvas.getContext("2d"); promptEl=$("atlasGamePrompt"); panel=$("atlasDiscoveryPanel");
    $("atlasInteract").addEventListener("click",interact);
    $("atlasPanelClose").addEventListener("click",()=>panel.hidden=true);
    gameWrap.querySelectorAll("[data-dir]").forEach(btn=>{
      const dir=btn.dataset.dir, down=e=>{e.preventDefault();keys.add(dir);}, up=e=>{e.preventDefault();keys.delete(dir);};
      btn.addEventListener("pointerdown",down); ["pointerup","pointercancel","pointerleave"].forEach(type=>btn.addEventListener(type,up));
    });
    canvas.addEventListener("pointerdown",e=>{
      const rect=canvas.getBoundingClientRect(), x=(e.clientX-rect.left)*960/rect.width, y=(e.clientY-rect.top)*560/rect.height;
      const target=locations.filter(p=>Math.hypot(p.x-x,p.y-y)<58).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
      if(target){player.x=target.x;player.y=target.y+62;save.player={...player};persist();interact();}
    });
  }
  function collides(x,y) { return x<24||x>936||y<28||y>536||obstacles.some(o=>x>o.x-18&&x<o.x+o.w+18&&y>o.y-18&&y<o.y+o.h+18); }
  function move(dx,dy) {
    const speed=2.55, nx=player.x+dx*speed, ny=player.y+dy*speed;
    if(!collides(nx,player.y)) player.x=nx;
    if(!collides(player.x,ny)) player.y=ny;
  }
  function findNearby() {
    let best=null,dist=78;
    locations.forEach(p=>{const d=Math.hypot(p.x-player.x,p.y-player.y);if(d<dist){best=p;dist=d;}});
    return best;
  }
  function interact() {
    const place=findNearby();
    if(!place){notice.innerHTML="<strong>No discovery nearby.</strong> Follow the glowing paths and approach a sanctuary landmark.";return;}
    const fresh=!save.discoveries.includes(place.id);
    if(fresh){save.discoveries.push(place.id);persist();}
    $("atlasPanelTitle").textContent=place.emoji+" "+place.name;
    $("atlasPanelText").textContent=place.detail;
    $("atlasPanelStatus").textContent=fresh?"✦ NEW DISCOVERY ADDED TO YOUR JOURNAL":"✧ You have already discovered this place";
    panel.hidden=false;updateProgress();
    notice.innerHTML="<strong>"+place.name+".</strong> "+place.desc;
  }
  function updateProgress() {
    const count=$("atlasDiscoveryCount");if(count)count.textContent=save.discoveries.length+" / 7 found";
    if(save.discoveries.length>=7)notice.innerHTML="<strong>The Sanctuary remembers you.</strong> All seven landmarks have been discovered. The Fairywilds are the first realm waiting beyond the gates.";
  }
  function rounded(x,y,w,h,r,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  }
  function draw() {
    if(!ctx)return;
    const g=ctx.createLinearGradient(0,0,960,560);g.addColorStop(0,"#23334c");g.addColorStop(.55,"#28535a");g.addColorStop(1,"#172d42");ctx.fillStyle=g;ctx.fillRect(0,0,960,560);
    for(let i=0;i<90;i++){const x=(i*137)%960,y=(i*83)%560;ctx.fillStyle=i%3?"rgba(198,231,202,.12)":"rgba(231,211,255,.18)";ctx.beginPath();ctx.arc(x,y,1.5+(i%3),0,Math.PI*2);ctx.fill();}
    ctx.fillStyle="rgba(119,184,147,.28)";ctx.beginPath();ctx.ellipse(480,290,420,235,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(214,194,255,.3)";ctx.lineWidth=46;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(480,530);ctx.lineTo(480,260);ctx.moveTo(480,290);ctx.lineTo(205,290);ctx.lineTo(205,210);ctx.moveTo(480,290);ctx.lineTo(755,290);ctx.lineTo(755,210);ctx.moveTo(205,290);ctx.lineTo(185,390);ctx.moveTo(755,290);ctx.lineTo(785,390);ctx.stroke();
    ctx.strokeStyle="rgba(248,228,180,.18)";ctx.lineWidth=3;ctx.setLineDash([10,13]);ctx.stroke();ctx.setLineDash([]);
    obstacles.forEach((o,i)=>{rounded(o.x,o.y,o.w,o.h,18,i%2?"#35465c":"#4a4568");rounded(o.x+9,o.y+9,o.w-18,o.h-18,13,"rgba(185,165,214,.16)");});
    locations.forEach(p=>{
      const discovered=save.discoveries.includes(p.id),near=nearby&&nearby.id===p.id;
      ctx.save();ctx.shadowColor=near?"#fff0ae":"#9eddd1";ctx.shadowBlur=near?28:14;
      ctx.fillStyle=discovered?"#d7c4ff":"#9ddacb";ctx.beginPath();ctx.arc(p.x,p.y,near?28:23,0,Math.PI*2);ctx.fill();
      ctx.shadowBlur=0;ctx.fillStyle="#1d2c43";ctx.font="24px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(p.emoji,p.x,p.y+1);
      ctx.fillStyle="#fff4d9";ctx.font="bold 15px sans-serif";ctx.fillText(p.name,p.x,p.y+42);
      if(discovered){ctx.fillStyle="#f5d58c";ctx.font="bold 13px sans-serif";ctx.fillText("✦",p.x+25,p.y-23);}
      ctx.restore();
    });
    ctx.save();ctx.shadowColor="#f4d89b";ctx.shadowBlur=22;ctx.fillStyle="#f8dca5";ctx.beginPath();ctx.arc(player.x,player.y,15,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#44345d";ctx.beginPath();ctx.arc(player.x,player.y,7,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.fillText("YOU",player.x,player.y-24);ctx.restore();
  }
  function loop(time) {
    if(!running)return;
    const dt=lastTime?Math.min(32,time-lastTime):16;lastTime=time;
    if(!overlay.hidden&&!hub.hidden){
      let dx=0,dy=0;
      if(keys.has("arrowup")||keys.has("w")||keys.has("up"))dy--;
      if(keys.has("arrowdown")||keys.has("s")||keys.has("down"))dy++;
      if(keys.has("arrowleft")||keys.has("a")||keys.has("left"))dx--;
      if(keys.has("arrowright")||keys.has("d")||keys.has("right"))dx++;
      if(dx&&dy){dx*=.707;dy*=.707;}
      if(dx||dy){move(dx*dt/16,dy*dt/16);save.player={x:Math.round(player.x),y:Math.round(player.y)};}
      nearby=findNearby();
      promptEl.textContent=nearby?"✧ "+nearby.name+" · Tap INTERACT":"✦ Explore the paths";
      $("atlasInteract").disabled=!nearby;
      draw();
      if(Math.floor(time/1200)!==Math.floor((time-dt)/1200))persist();
    }
    raf=requestAnimationFrame(loop);
  }
  overlay.querySelectorAll("[data-atlas-realm]").forEach(button=>{
    button.addEventListener("click",()=>{
      const realm=button.dataset.atlasRealm;
      const messages={
        fairywilds:"<strong>The Fairywilds · First realm to awaken.</strong> Its enchanted paths are waiting beyond the sanctuary gate. We will build this as the first full realm.",
        moonveil:"<strong>The Moonveil Kingdom · Dormant.</strong> Ancient moon magic stirs behind this sealed gate.",
        abyssal:"<strong>The Abyssal Kingdom · Dormant.</strong> The ocean lights are visible, but the tide has not yet opened the way.",
        draconic:"<strong>The Draconic Dominion · Dormant.</strong> A distant roar echoes beyond the mountain portal.",
        celestial:"<strong>The Celestial Expanse · Dormant.</strong> The highest gate will open as the Atlas expands."
      };
      notice.innerHTML=messages[realm]||"A new mystery is waiting beyond this portal.";
    });
  });
  window.EnchantedAtlas={open:openAtlas,close:closeAtlas,getSave:()=>({...save,player:{...save.player},discoveries:[...save.discoveries]})};
})();