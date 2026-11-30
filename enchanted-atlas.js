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
  function persist() {
    if (!window.tambayanProgress?.accountProgressReady) {
      try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) {}
    }
    window.tambayanProgress?.setGameSave?.("enchanted-atlas", save);
    renderQuestJournal();renderAtlasInventory();renderFamiliars();renderRealmTrials();renderSecretChambers();renderSixthRealm();
  }

  function restoreAccountSave() {
    const cloudSave = window.tambayanProgress?.getGameSave?.("enchanted-atlas");
    if (cloudSave && cloudSave.version === 1) {
      save = { ...save, ...cloudSave };
    } else {
      const legacy = JSON.parse(JSON.stringify(save));
      const hasLegacyProgress = legacy.entered || legacy.discoveries.length ||
        Object.keys(legacy).some(key => !["version","entered","lastScreen","travelerTitle","player","discoveries"].includes(key));
      if (hasLegacyProgress && window.confirm(
        "Import this device's existing Enchanted Atlas journey into your signed-in account? Your original device save will be kept."
      )) {
        save = legacy;
      } else if (hasLegacyProgress) {
        save = { version: 1, entered: false, lastScreen: "entrance", travelerTitle: "Atlas Traveler", player: {x:480,y:430}, discoveries: [] };
      }
    }
    persist();
  }

  window.addEventListener("tambayan:account-progress-ready", restoreAccountSave);
  if (window.tambayanProgress?.accountProgressReady) restoreAccountSave();
  let questJournal=null,questJournalBody=null;
  let sixthRealmPanel=null,sixthRealmRun=null,sixthRealmBossRaf=0,sixthRealmTick=0;


  // PHASE 3 · FAMILIAR COMPANIONS
  let familiarPanel=null,familiarPlayState=null,familiarPlayReadyAt=0;
  const familiarRoster=[
    {id:"mossling",name:"Mossling",realm:"The Fairywilds",emoji:"🧚",title:"The Petal Sprite",ability:"Verdant Glimmer",desc:"A gentle forest spirit whose glow helps you notice the small wonders hidden along woodland paths.",unlock:"Discover your first Fairywilds relic."},
    {id:"lunelle",name:"Lunelle",realm:"The Moonveil Kingdom",emoji:"🦉",title:"The Moonlit Owl",ability:"Moonwise Insight",desc:"A quiet keeper of silver secrets. Lunelle offers a little guidance when the old kingdom's mysteries feel tangled.",unlock:"Discover your first Moonveil sigil."},
    {id:"coralie",name:"Coralie",realm:"The Abyssal Kingdom",emoji:"🐬",title:"The Tide Dancer",ability:"Tidal Grace",desc:"A playful sea companion whose calm song helps the traveler feel at home beneath the waves.",unlock:"Discover your first Abyssal pearl."},
    {id:"emberkin",name:"Emberkin",realm:"The Draconic Dominion",emoji:"🐲",title:"The Cinder Whelp",ability:"Emberheart",desc:"A brave little dragon with a warm heart. Its sparks remind the traveler to keep going through difficult trials.",unlock:"Discover your first Draconic ember."},
    {id:"stella",name:"Stella",realm:"The Celestial Expanse",emoji:"🦊",title:"The Starfox",ability:"Stardrift",desc:"A curious fox born from a fallen constellation. Stella senses distant lights and the paths that connect them.",unlock:"Discover your first Celestial star fragment."}
  ];
  function familiarUnlocked(f){
    const p=save[{fairywilds:"fairywilds","The Moonveil Kingdom":"moonveil","The Abyssal Kingdom":"abyssal","The Draconic Dominion":"draconic","The Celestial Expanse":"celestial"}[f.realm]]||{};
    const prefixes={mossling:"petal",lunelle:"seal",coralie:"pearl",emberkin:"ember",stella:"star"};
    return Array.isArray(p.discoveries)&&p.discoveries.some(id=>id.startsWith(prefixes[f.id]));
  }

  // PHASE 4 · LIVING COMPANIONS: animated canvas followers and usable abilities.
  let familiarAbilityUntil=0,familiarAbilityReadyAt=0,familiarAbilityMessage="",familiarGuideTarget=null,familiarGuideUntil=0,familiarGuideType="";
  function activeFamiliarData(){return familiarRoster.find(f=>f.id===(save.activeFamiliar||"")&&familiarUnlocked(f))||null;}
  function drawFamiliarFollower(c,x,y,t){
    const f=activeFamiliarData();if(!f)return;
    const bob=Math.sin(t*4.2)*3,fx=x-34,fy=y+13+bob,boost=performance.now()<familiarAbilityUntil;
    c.save();c.translate(fx,fy);
    const aura=c.createRadialGradient(0,0,2,0,0,boost?42:27);aura.addColorStop(0,boost?"rgba(255,238,174,.48)":"rgba(183,166,255,.26)");aura.addColorStop(1,"rgba(150,180,255,0)");
    c.fillStyle=aura;c.beginPath();c.arc(0,0,boost?42:27,0,Math.PI*2);c.fill();
    c.shadowColor=boost?"#fff0a8":"#b8a4ff";c.shadowBlur=boost?30:16;
    // Soft shadow and a polished, layered companion medallion.
    c.fillStyle="rgba(5,10,28,.42)";c.beginPath();c.ellipse(0,13,15,5,0,0,Math.PI*2);c.fill();
    const orb=c.createRadialGradient(-6,-8,2,0,0,20);orb.addColorStop(0,"#fff8e8");orb.addColorStop(.32,f.id==="emberkin"?"#ffb477":f.id==="coralie"?"#9ff8ee":f.id==="lunelle"?"#e4d7ff":f.id==="mossling"?"#d7ffc1":"#d8d8ff");orb.addColorStop(1,"#625d9d");
    c.fillStyle=orb;c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.fill();c.shadowBlur=0;
    c.strokeStyle="rgba(255,255,255,.8)";c.lineWidth=1.5;c.beginPath();c.arc(0,0,17,0,Math.PI*2);c.stroke();
    // Animated wings / elemental fins / star wisps.
    if(f.id==="mossling"){for(let side of [-1,1]){c.save();c.translate(side*10,-7);c.rotate(side*(.35+Math.sin(t*9)*.22));c.fillStyle="rgba(220,255,211,.78)";c.beginPath();c.ellipse(side*5,-3,7,12,side*.5,0,Math.PI*2);c.fill();c.restore();}}
    if(f.id==="lunelle"){for(let side of [-1,1]){c.fillStyle="#f0e7ff";c.beginPath();c.moveTo(side*6,-10);c.lineTo(side*13,-24);c.lineTo(side*15,-6);c.closePath();c.fill();}}
    if(f.id==="coralie"){c.strokeStyle="#a8fff2";c.lineWidth=3;c.beginPath();c.moveTo(-12,5);c.quadraticCurveTo(-25,0,-18,-12);c.moveTo(12,5);c.quadraticCurveTo(25,0,18,-12);c.stroke();}
    if(f.id==="emberkin"){c.fillStyle="#ffcf86";c.beginPath();c.moveTo(-7,-11);c.lineTo(-12,-24);c.lineTo(-1,-15);c.moveTo(7,-11);c.lineTo(12,-24);c.lineTo(1,-15);c.fill();}
    if(f.id==="stella"){c.strokeStyle="#fff1b5";c.lineWidth=2;c.beginPath();c.arc(0,0,22,t*1.7,t*1.7+Math.PI*1.5);c.stroke();for(let i=0;i<3;i++){const a=t*1.8+i*2.1;c.fillStyle="#fff3b8";c.beginPath();c.arc(Math.cos(a)*23,Math.sin(a)*23,2,0,Math.PI*2);c.fill();}}
    c.font="21px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(f.emoji,0,1);
    c.fillStyle="#fff";c.font="bold 10px sans-serif";c.fillText(f.name,0,-29);
    if(boost){c.strokeStyle="rgba(255,244,190,.9)";c.lineWidth=2;c.beginPath();c.arc(0,0,29+Math.sin(t*12)*4,0,Math.PI*2);c.stroke();}
    c.restore();
  }
  function drawFamiliarGuide(c,x,y,t){
    if(!familiarGuideTarget||performance.now()>familiarGuideUntil)return;
    const p=familiarGuideTarget,colors={mossling:"#baff9c",lunelle:"#e1d0ff",coralie:"#8fffee",emberkin:"#ffad70",stella:"#fff0a8"},color=colors[familiarGuideType]||"#fff";
    const pulse=1+Math.sin(t*5)*.16,dx=p.x-x,dy=p.y-y;
    c.save();c.setLineDash([7,11]);c.lineWidth=3;c.strokeStyle=color;c.globalAlpha=.62;c.shadowColor=color;c.shadowBlur=12;c.beginPath();c.moveTo(x,y);c.lineTo(p.x,p.y);c.stroke();c.setLineDash([]);c.globalAlpha=1;
    c.translate(p.x,p.y);c.strokeStyle=color;c.lineWidth=3;c.shadowColor=color;c.shadowBlur=20;c.beginPath();c.arc(0,0,30*pulse,t*1.4,t*1.4+Math.PI*1.55);c.stroke();c.beginPath();c.arc(0,0,39/pulse,-t*1.1,-t*1.1+Math.PI*1.1);c.stroke();
    c.fillStyle=color;c.globalAlpha=.22;c.beginPath();c.arc(0,0,23*pulse,0,Math.PI*2);c.fill();c.globalAlpha=1;c.font="bold 13px sans-serif";c.textAlign="center";c.fillText("✧ "+p.name,0,-49);c.restore();
  }
  function attachFamiliarAbility(screen,prompt,points,realmId,getPlayer){
    if(!screen||screen.querySelector(".atlas-familiar-action"))return;
    const bottom=screen.querySelector(".atlas-game-bottom");if(!bottom)return;
    const wrap=document.createElement("div");wrap.className="atlas-familiar-action";
    const btn=document.createElement("button");btn.type="button";btn.className="atlas-familiar-cast";btn.innerHTML="✧ Use Familiar Ability";
    const status=document.createElement("span");status.className="atlas-familiar-cast-status";status.textContent="Choose a companion in the Familiar Garden.";
    btn.addEventListener("click",()=>{
      const f=activeFamiliarData();
      if(!f){status.textContent="Befriend and select a familiar in the Astral Sanctuary first.";return;}
      const now=performance.now();
      if(now<familiarAbilityReadyAt){status.textContent="✧ Ability recharging · "+Math.ceil((familiarAbilityReadyAt-now)/1000)+"s";return;}
      const progress=save[realmId]||{},foundKinds={mossling:["petal"],lunelle:["lore"],coralie:["pearl"],emberkin:["ember"],stella:["star"]}[f.id]||[];
      const player=getPlayer(),discovered=progress.discoveries||[];
      const found=(points||[]).filter(p=>foundKinds.includes(p.kind)&&!discovered.includes(p.id)).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
      if(!found){status.textContent="✧ "+f.name+" has no unseen "+(f.id==="lunelle"?"lore clue":"relic")+" to reveal in this realm. Keep exploring!";return;}
      const bond=bondLevel(f.id);familiarAbilityUntil=now+6500+(bond-1)*800;familiarAbilityReadyAt=now+18000-(bond-1)*1500;familiarGuideTarget=found;familiarGuideUntil=now+12000+(bond-1)*3000;familiarGuideType=f.id;
      const lines={mossling:"Verdant Glimmer reveals a hidden petal trail.",lunelle:"Moonwise Insight uncovers a forgotten lore inscription.",coralie:"Tidal Grace sends a living current toward an ocean pearl.",emberkin:"Emberheart lights a fiery trail to an elemental ember.",stella:"Stardrift draws a constellation path to a lost star."};
      status.textContent="✦ "+lines[f.id]+" Follow the glowing trail to "+found.name+".";
      if(prompt)prompt.textContent=status.textContent;
      btn.classList.add("is-casting");setTimeout(()=>btn.classList.remove("is-casting"),650);
    });
    wrap.append(btn,status);bottom.appendChild(wrap);
  }

  function buildFamiliarPanel(){
    if(familiarPanel)return;
    familiarPanel=document.createElement("section");familiarPanel.className="atlas-familiar-panel";
    familiarPanel.innerHTML='<div class="atlas-familiar-head"><div><span class="atlas-kicker">YOUR MAGICAL TRAVEL PARTNERS</span><h3>🐾 Familiar Garden</h3><p>Meet the companions who can join your journey across the realms.</p></div><span class="atlas-familiar-active" id="atlasFamiliarActive">No companion selected</span></div><div class="atlas-familiar-grid" id="atlasFamiliarGrid"></div><section class="atlas-bond-play" id="atlasBondPlay"><div class="atlas-bond-play-title">✧ Companion Playtime</div><p>Choose an unlocked familiar, then play a little memory game together to strengthen your bond.</p><div class="atlas-bond-play-stage" id="atlasBondPlayStage">Choose a companion to begin.</div><div class="atlas-bond-play-actions" id="atlasBondPlayActions"></div></section><p class="atlas-familiar-note">Discover relics and lore with your active companion, or play together in the garden. Bond progress is saved on this device.</p>';
    const inv=hub.querySelector(".atlas-inventory");if(inv)inv.insertAdjacentElement("afterend",familiarPanel);else hub.appendChild(familiarPanel);
    renderFamiliars();
  }
  const bondThresholds=[0,3,7,12,18];
  function bondData(id){if(!save.familiarBonds||typeof save.familiarBonds!=="object")save.familiarBonds={};if(!save.familiarBonds[id])save.familiarBonds[id]={xp:0};return save.familiarBonds[id];}
  function bondLevel(id){const xp=bondData(id).xp||0;let level=1;for(let i=1;i<bondThresholds.length;i++)if(xp>=bondThresholds[i])level=i+1;return level;}
  function bondNext(id){const level=bondLevel(id);return level>=5?{current:18,next:18,level}:{current:bondData(id).xp-bondThresholds[level-1],next:bondThresholds[level]-bondThresholds[level-1],level};}
  function grantFamiliarBond(id,amount,reason){
    if(!id)return;const f=familiarRoster.find(x=>x.id===id);if(!f||!familiarUnlocked(f))return;
    const b=bondData(id),before=bondLevel(id);b.xp=Math.min(18,(b.xp||0)+amount);const after=bondLevel(id);
    if(familiarPanel){const stage=familiarPanel.querySelector("#atlasBondPlayStage");if(stage&&reason)stage.textContent=reason+(after>before?" ✨ "+f.name+" reached Bond Level "+after+"!":"");}
    renderFamiliars();persist();
  }
  function startFamiliarPlay(id){
    const f=familiarRoster.find(x=>x.id===id);if(!f||!familiarUnlocked(f))return;
    const now=performance.now();if(now<familiarPlayReadyAt){familiarPanel.querySelector("#atlasBondPlayStage").textContent="Your companion needs a little rest. Try again in "+Math.ceil((familiarPlayReadyAt-now)/1000)+"s.";return;}
    const symbols=["🌸","✨","💧","🌙"],seed=Math.floor(now/17)%4,sequence=[symbols[seed],symbols[(seed+1+(Math.floor(now/31)%2))%4],symbols[(seed+3)%4]];
    familiarPlayState={id,sequence,index:0,showing:true};
    const stage=familiarPanel.querySelector("#atlasBondPlayStage"),actions=familiarPanel.querySelector("#atlasBondPlayActions");
    stage.textContent="Remember this little sparkle pattern: "+sequence.join("  →  ");actions.innerHTML="";
    window.setTimeout(()=>{if(!familiarPlayState||familiarPlayState.id!==id)return;familiarPlayState.showing=false;stage.textContent="Your turn! Repeat the 3 symbols in the same order.";actions.innerHTML=symbols.map(v=>'<button type="button" class="atlas-bond-symbol" data-bond-symbol="'+v+'">'+v+'</button>').join("");actions.querySelectorAll("[data-bond-symbol]").forEach(btn=>btn.addEventListener("click",()=>{if(!familiarPlayState||familiarPlayState.id!==id||familiarPlayState.showing)return;const expected=familiarPlayState.sequence[familiarPlayState.index];if(btn.dataset.bondSymbol!==expected){familiarPlayState=null;familiarPlayReadyAt=performance.now()+5000;stage.textContent="Almost! Your companion giggles. Try the pattern again in a moment.";actions.innerHTML='<button type="button" class="atlas-secondary" data-bond-retry="'+id+'">Try again</button>';actions.querySelector("[data-bond-retry]").addEventListener("click",()=>startFamiliarPlay(id));return;}familiarPlayState.index++;btn.classList.add("is-correct");if(familiarPlayState.index===3){familiarPlayState=null;familiarPlayReadyAt=performance.now()+12000;actions.innerHTML="";grantFamiliarBond(id,2,"You completed the sparkle pattern together! +2 Bond XP.");}else stage.textContent="Lovely! "+familiarPlayState.index+"/3 symbols remembered."; }));},1700);
  }
  function renderFamiliars(){
    if(!familiarPanel)return;
    const active=save.activeFamiliar||"";
    familiarPanel.querySelector("#atlasFamiliarActive").textContent=active?"Traveling with "+(familiarRoster.find(f=>f.id===active)?.name||"a familiar"):"No companion selected";
    familiarPanel.querySelector("#atlasFamiliarGrid").innerHTML=familiarRoster.map(f=>{
      const unlocked=familiarUnlocked(f),chosen=active===f.id,b=bondNext(f.id),pct=b.level>=5?100:Math.max(0,Math.min(100,b.current/b.next*100));
      return '<article class="atlas-familiar-card '+(unlocked?"is-unlocked":"is-locked")+(chosen?" is-active":"")+'"><div class="atlas-familiar-art">'+(unlocked?f.emoji:"✧")+'</div><div class="atlas-familiar-info"><span>'+(unlocked?f.title:"MYSTERY COMPANION")+'</span><strong>'+(unlocked?f.name:"Not yet discovered")+'</strong><small>'+f.realm+'</small><p>'+(unlocked?f.desc:f.unlock)+'</p>'+(unlocked?'<em>✦ '+f.ability+'</em><div class="atlas-bond-level">Bond Level '+b.level+' / 5 · '+(b.level===5?"Best friends!":bondData(f.id).xp+" XP")+'</div><div class="atlas-bond-track"><i style="width:'+pct+'%"></i></div>':'<em>🔒 Explore to befriend</em>')+'</div><div class="atlas-familiar-card-actions"><button type="button" class="atlas-secondary" data-familiar="'+f.id+'" '+(!unlocked?"disabled":"")+'>'+(chosen?"Traveling with you ✓":unlocked?"Choose companion":"Locked")+'</button>'+(unlocked?'<button type="button" class="atlas-bond-play-btn" data-play-familiar="'+f.id+'">♡ Play together</button>':'')+'</div></article>';
    }).join("");
    familiarPanel.querySelectorAll("[data-familiar]").forEach(btn=>btn.addEventListener("click",()=>{const f=familiarRoster.find(x=>x.id===btn.dataset.familiar);if(!f||!familiarUnlocked(f))return;save.activeFamiliar=save.activeFamiliar===f.id?"":f.id;renderFamiliars();persist();}));
    familiarPanel.querySelectorAll("[data-play-familiar]").forEach(btn=>btn.addEventListener("click",()=>startFamiliarPlay(btn.dataset.playFamiliar)));
  }

  let atlasInventory=null,atlasInventoryBody=null,inventoryFilter="all",inventorySelected=null;
  const atlasInventoryItems=[
    {id:"crystal",realm:"Astral Sanctuary",kind:"landmark",name:"Crystal Heart",emoji:"💎",detail:"The sanctuary's ancient heart hums beneath your fingertips. It remembers every traveler who has crossed the Atlas."},
    {id:"library",realm:"Astral Sanctuary",kind:"landmark",name:"Spell Library",emoji:"📚",detail:"A floating book turns its pages by itself. You discover a beginner's spell index, though its first page is still blank."},
    {id:"garden",realm:"Astral Sanctuary",kind:"landmark",name:"Familiar Garden",emoji:"🦋",detail:"Tiny lights flutter between glowing flowers. A shy little spirit leaves a shimmering pawprint in the grass."},
    {id:"fountain",realm:"Astral Sanctuary",kind:"landmark",name:"Starlight Fountain",emoji:"⛲",detail:"Water rises in a slow spiral, carrying tiny constellations. The fountain reflects a sky beyond this one."},
    {id:"gallery",realm:"Astral Sanctuary",kind:"landmark",name:"Relic Gallery",emoji:"🏺",detail:"Ancient relics rest beneath glassy light. A moonstone pendant bears the inscription: Every wonder begins with a question."},
    {id:"quests",realm:"Astral Sanctuary",kind:"landmark",name:"Quest Board",emoji:"📜",detail:"A fresh parchment unfurls as you approach. The ink rearranges itself into a new invitation."},
    {id:"hall",realm:"Astral Sanctuary",kind:"landmark",name:"Atlas Hall",emoji:"🗺️",detail:"A vast map room where the five realm paths converge. The ink shifts whenever a distant gate awakens."},
    {id:"petal1",realm:"The Fairywilds",kind:"relic",name:"Dewdrop Petal",emoji:"🌸",detail:"A tiny petal holds a perfect bead of morning dew."},
    {id:"petal2",realm:"The Fairywilds",kind:"relic",name:"Sunbeam Petal",emoji:"🌼",detail:"Warm sunlight has settled into this golden petal."},
    {id:"petal3",realm:"The Fairywilds",kind:"relic",name:"Moonlit Petal",emoji:"🪷",detail:"A pale petal that blooms only beneath moonlight."},
    {id:"petal4",realm:"The Fairywilds",kind:"relic",name:"Stardust Petal",emoji:"✨",detail:"A little star seems to have fallen into the grass."},
    {id:"petal5",realm:"The Fairywilds",kind:"relic",name:"Whisper Petal",emoji:"🍃",detail:"The petal whispers your name before dissolving into a gentle green glow."},
    {id:"oak",realm:"The Fairywilds",kind:"lore",name:"The Ancient Oak",emoji:"🌳",detail:"Its roots remember the first Atlas Travelers."},
    {id:"pond",realm:"The Fairywilds",kind:"lore",name:"Mirrorpond",emoji:"💧",detail:"The pond reflects a possible future: a forest filled with awakened lights."},
    {id:"mushroom",realm:"The Fairywilds",kind:"lore",name:"The Lantern Mushrooms",emoji:"🍄",detail:"Their glow forms a tiny trail toward the heart of the forest."},
    {id:"seal1",realm:"The Moonveil Kingdom",kind:"relic",name:"Waning Moon Sigil",emoji:"🌘",detail:"A silver rune shaped like the fading moon."},
    {id:"seal2",realm:"The Moonveil Kingdom",kind:"relic",name:"Crescent Moon Sigil",emoji:"🌙",detail:"A moon-shaped sigil that hums with old magic."},
    {id:"seal3",realm:"The Moonveil Kingdom",kind:"relic",name:"Veiled Moon Sigil",emoji:"☾",detail:"A dark crescent surrounded by tiny stars."},
    {id:"seal4",realm:"The Moonveil Kingdom",kind:"relic",name:"Blood Moon Sigil",emoji:"🌑",detail:"A rare red shimmer glows inside this rune."},
    {id:"seal5",realm:"The Moonveil Kingdom",kind:"relic",name:"Eclipse Moon Sigil",emoji:"🌕",detail:"The final sigil completes the lunar sequence."},
    {id:"bell",realm:"The Moonveil Kingdom",kind:"lore",name:"The Bell Tower",emoji:"🔔",detail:"Its bell rings only when the moon is hidden."},
    {id:"archive",realm:"The Moonveil Kingdom",kind:"lore",name:"The Silver Archive",emoji:"📜",detail:"Witch-librarians once stored memories here in silver thread."},
    {id:"well",realm:"The Moonveil Kingdom",kind:"lore",name:"The Veilwell",emoji:"🪞",detail:"A still pool that reflects a sky from another hour."},
    {id:"pearl1",realm:"The Abyssal Kingdom",kind:"relic",name:"Tideglass Pearl",emoji:"🫧",detail:"A pearl holding the quiet light of the deep."},
    {id:"pearl2",realm:"The Abyssal Kingdom",kind:"relic",name:"Coralheart Pearl",emoji:"🪸",detail:"A living pearl that hums beside the ancient coral."},
    {id:"pearl3",realm:"The Abyssal Kingdom",kind:"relic",name:"Abyssal Pearl",emoji:"🐚",detail:"A dark pearl surrounded by tiny points of light."},
    {id:"pearl4",realm:"The Abyssal Kingdom",kind:"relic",name:"Trenchlight Pearl",emoji:"🪼",detail:"A rare light from the deepest trench."},
    {id:"pearl5",realm:"The Abyssal Kingdom",kind:"relic",name:"Pearl of the Deep",emoji:"💠",detail:"The final pearl completes the ocean sequence."},
    {id:"bell",realm:"The Abyssal Kingdom",kind:"lore",name:"The Singing Reef",emoji:"🐬",detail:"The reef's song carries a warning that the veil is thinning."},
    {id:"archive",realm:"The Abyssal Kingdom",kind:"lore",name:"The Sunken Library",emoji:"📖",detail:"A page writes your name, then fades before you can read the rest."},
    {id:"well",realm:"The Abyssal Kingdom",kind:"lore",name:"The Bioluminescent Grotto",emoji:"🫧",detail:"A quiet pool where silence becomes a kind of answer."},
    {id:"ember1",realm:"The Draconic Dominion",kind:"relic",name:"Cinderheart Ember",emoji:"🔥",detail:"A living coal rests inside a black crystal."},
    {id:"ember2",realm:"The Draconic Dominion",kind:"relic",name:"Stormscale Ember",emoji:"🐲",detail:"A storm-lit ember that hums with ancient power."},
    {id:"ember3",realm:"The Draconic Dominion",kind:"relic",name:"Draconic Ember",emoji:"🛡️",detail:"A dark ember surrounded by tiny sparks."},
    {id:"ember4",realm:"The Draconic Dominion",kind:"relic",name:"Frostfire Ember",emoji:"⚡",detail:"A blue-white flame burns without consuming its crystal."},
    {id:"ember5",realm:"The Draconic Dominion",kind:"relic",name:"Dragonheart Ember",emoji:"❤️‍🔥",detail:"The final ember completes the elemental crest."},
    {id:"bell",realm:"The Draconic Dominion",kind:"lore",name:"The Wyrmwatch Spire",emoji:"🐉",detail:"Dragon sentinels once watched the skies from its highest ledge."},
    {id:"archive",realm:"The Draconic Dominion",kind:"lore",name:"The Ember Archive",emoji:"📜",detail:"Dragon scribes etched the first elemental oaths into obsidian."},
    {id:"well",realm:"The Draconic Dominion",kind:"lore",name:"The Molten Heart",emoji:"🔥",detail:"A living magma heart pulses beneath volcanic glass."},
    {id:"star1",realm:"The Celestial Expanse",kind:"relic",name:"The First Starlight",emoji:"✦",detail:"A bright fragment of the first star remembers the night sky's first light."},
    {id:"star2",realm:"The Celestial Expanse",kind:"relic",name:"The Nebula Shard",emoji:"💠",detail:"A prism of violet and rose light, condensed from a distant nebula."},
    {id:"star3",realm:"The Celestial Expanse",kind:"relic",name:"The Comet's Wish",emoji:"☄️",detail:"A trail of silver dust curls around this fragment."},
    {id:"star4",realm:"The Celestial Expanse",kind:"relic",name:"The Lunar Spark",emoji:"🌙",detail:"A cool, pearl-white spark gathered from the edge of a quiet moon."},
    {id:"star5",realm:"The Celestial Expanse",kind:"relic",name:"The Heart of the Cosmos",emoji:"🌟",detail:"The fifth fragment completes the constellation above the temple."},
    {id:"observatory",realm:"The Celestial Expanse",kind:"lore",name:"The Starwatch Observatory",emoji:"🔭",detail:"An ancient observatory that mapped paths between worlds."},
    {id:"archive",realm:"The Celestial Expanse",kind:"lore",name:"The Constellation Archive",emoji:"📖",detail:"A library of living star maps, each one a traveler's story."},
    {id:"sanctum",realm:"The Celestial Expanse",kind:"lore",name:"The Quiet of the Void",emoji:"🪐",detail:"A still pool of cosmic light where silence becomes a kind of answer."},
    {id:"fairywilds",realm:"The Fairywilds",kind:"secret",name:"Heartseed of the First Grove",emoji:"🌱",detail:"A seed from the first living tree. It glows whenever someone chooses to protect a smaller life."},
    {id:"moonveil",realm:"The Moonveil Kingdom",kind:"secret",name:"The Witchglass Diadem",emoji:"👑",detail:"A mirror-silver crown that reveals the truth behind illusions."},
    {id:"abyssal",realm:"The Abyssal Kingdom",kind:"secret",name:"The Pearl of Tidesong",emoji:"🐚",detail:"A pearl carrying the first song ever heard beneath the sea."},
    {id:"draconic",realm:"The Draconic Dominion",kind:"secret",name:"The Ember Crown Scale",emoji:"🔥",detail:"An ancient scale that holds the warmth of a guardian dragon."},
    {id:"celestial",realm:"The Celestial Expanse",kind:"secret",name:"The Chronostar Astrolabe",emoji:"⌛",detail:"A star-forged instrument that remembers paths through time."}
  ];
  function inventoryHas(item){
    if(item.kind==="secret")return !!(save.secretRewards&&save.secretRewards.includes(item.id));
    if(item.realm==="Astral Sanctuary")return save.discoveries.includes(item.id);
    const key=item.realm==="The Fairywilds"?"fairywilds":item.realm==="The Moonveil Kingdom"?"moonveil":item.realm==="The Abyssal Kingdom"?"abyssal":item.realm==="The Draconic Dominion"?"draconic":"celestial";
    return !!(save[key]&&Array.isArray(save[key].discoveries)&&save[key].discoveries.includes(item.id));
  }
  function buildAtlasInventory(){
    if(atlasInventory)return;
    const journal=hub.querySelector(".atlas-quest-journal");if(!journal)return;
    atlasInventory=document.createElement("section");atlasInventory.className="atlas-inventory";
    atlasInventory.innerHTML='<div class="atlas-inventory-head"><div><span class="atlas-kicker">TREASURES · MEMORIES · DISCOVERIES</span><h3>🎒 Traveler\'s Inventory</h3><p>Your collection grows with every step across the Atlas.</p></div><button type="button" class="atlas-secondary" id="atlasInventoryToggle" aria-expanded="false">Open inventory ✧</button></div><div class="atlas-inventory-body" id="atlasInventoryBody" hidden><div class="atlas-inventory-summary"><strong id="atlasInventoryCount">0 / 47 discovered</strong><span id="atlasInventoryRelics">0 relics · 0 lore entries</span></div><div class="atlas-inventory-filters" role="group" aria-label="Filter inventory"><button type="button" data-inv-filter="all" class="is-active">All</button><button type="button" data-inv-filter="relic">Relics</button><button type="button" data-inv-filter="lore">Lore</button><button type="button" data-inv-filter="landmark">Sanctuary</button></div><div class="atlas-inventory-grid" id="atlasInventoryGrid"></div><div class="atlas-inventory-detail" id="atlasInventoryDetail" aria-live="polite">✦ Select a discovered item to read its story.</div><p class="atlas-inventory-note">Undiscovered entries remain hidden until you find them. Your collection updates automatically as you explore.</p></div>';
    journal.insertAdjacentElement("afterend",atlasInventory);
    atlasInventoryBody=atlasInventory.querySelector("#atlasInventoryBody");
    atlasInventory.querySelector("#atlasInventoryToggle").addEventListener("click",()=>{
      const open=atlasInventoryBody.hidden;atlasInventoryBody.hidden=!open;
      atlasInventory.querySelector("#atlasInventoryToggle").textContent=open?"Close inventory ×":"Open inventory ✧";
      atlasInventory.querySelector("#atlasInventoryToggle").setAttribute("aria-expanded",String(open));
      if(open)renderAtlasInventory();
    });
    atlasInventory.querySelectorAll("[data-inv-filter]").forEach(btn=>btn.addEventListener("click",()=>{
      inventoryFilter=btn.dataset.invFilter;
      atlasInventory.querySelectorAll("[data-inv-filter]").forEach(b=>b.classList.toggle("is-active",b===btn));
      renderAtlasInventory();
    }));
    renderAtlasInventory();
  }
  function renderAtlasInventory(){
    if(!atlasInventory||!atlasInventoryBody||atlasInventoryBody.hidden)return;
    const found=atlasInventoryItems.filter(inventoryHas),relics=found.filter(x=>x.kind==="relic"||x.kind==="secret").length,lore=found.filter(x=>x.kind==="lore").length;
    atlasInventory.querySelector("#atlasInventoryCount").textContent=found.length+" / "+atlasInventoryItems.length+" discovered";
    atlasInventory.querySelector("#atlasInventoryRelics").textContent=relics+" relics · "+lore+" lore entries · "+found.filter(x=>x.kind==="landmark").length+" landmarks";
    const visible=atlasInventoryItems.filter(x=>inventoryFilter==="all"||x.kind===inventoryFilter);
    atlasInventory.querySelector("#atlasInventoryGrid").innerHTML=visible.map(item=>{
      const yes=inventoryHas(item),kind=item.kind==="relic"?"RELIC":item.kind==="lore"?"LORE":item.kind==="secret"?"SECRET RELIC":"LANDMARK";
      return '<button type="button" class="atlas-inventory-item '+(yes?"is-found":"is-unknown")+'" data-inventory-id="'+item.realm+'|'+item.id+'"><span class="atlas-inventory-icon">'+(yes?item.emoji:"✧")+'</span><span class="atlas-inventory-item-name">'+(yes?item.name:"Undiscovered")+'</span><small>'+item.realm+'</small><em>'+(yes?kind:"NOT YET FOUND")+'</em></button>';
    }).join("");
    atlasInventory.querySelectorAll("[data-inventory-id]").forEach(btn=>btn.addEventListener("click",()=>{
      const [realm,id]=btn.dataset.inventoryId.split("|"),item=atlasInventoryItems.find(x=>x.realm===realm&&x.id===id);
      if(!item||!inventoryHas(item))return;
      inventorySelected=item;
      atlasInventory.querySelector("#atlasInventoryDetail").innerHTML='<strong>'+item.emoji+' '+item.name+'</strong><span>'+item.realm+' · '+(item.kind==="secret"?"Secret chamber relic":item.kind==="relic"?"Collected relic":item.kind==="lore"?"Journal entry":"Sanctuary discovery")+'</span><p>'+item.detail+'</p>';
      atlasInventory.querySelectorAll(".atlas-inventory-item").forEach(b=>b.classList.toggle("is-selected",b===btn));
    }));
    if(inventorySelected&&inventoryHas(inventorySelected)){
      const el=atlasInventory.querySelector('[data-inventory-id="'+inventorySelected.realm+'|'+inventorySelected.id+'"]');
      if(el)el.classList.add("is-selected");
    }
  }

  const atlasQuestRealms=[
    {key:"fairywilds",title:"The Fairywilds",emoji:"🧚",prefix:"petal",lore:["oak","pond","mushroom"],gate:"Fairy Gate",story:"The forest remembers the first promise made to the Atlas."},
    {key:"moonveil",title:"The Moonveil Kingdom",emoji:"🌙",prefix:"seal",lore:["bell","archive","well"],gate:"Moonveil Gate",story:"The witches hid a memory inside the phases of the moon."},
    {key:"abyssal",title:"The Abyssal Kingdom",emoji:"🪸",prefix:"pearl",lore:["bell","archive","well"],gate:"Tidal Gate",story:"Beneath the waves, the merfolk guard a song older than the sea."},
    {key:"draconic",title:"The Draconic Dominion",emoji:"🐉",prefix:"ember",lore:["bell","archive","well"],gate:"Dragonheart Gate",story:"The dragon clans remember why the worlds were bound together."},
    {key:"celestial",title:"The Celestial Expanse",emoji:"🌌",prefix:"star",lore:["observatory","archive","sanctum"],gate:"Astral Crown Gate",story:"At the edge of the sky, the final map waits to be read."}
  ];
  function questRealmProgress(def){
    const p=save[def.key]||{discoveries:[],awakened:false},d=Array.isArray(p.discoveries)?p.discoveries:[];
    const relics=d.filter(id=>id.startsWith(def.prefix)).length,lore=def.lore.filter(id=>d.includes(id)).length,gate=!!p.awakened;
    return {relics,lore,gate,done:relics===5&&lore===3&&gate,points:relics+lore+(gate?1:0)};
  }
  function buildQuestJournal(){
    const grid=hub.querySelector(".atlas-realm-grid");if(!grid||questJournal)return;
    questJournal=document.createElement("section");questJournal.className="atlas-quest-journal";
    questJournal.innerHTML='<div class="atlas-quest-journal-head"><div><span class="atlas-kicker">YOUR ADVENTURE · STORY & OBJECTIVES</span><h3>📜 Atlas Quest Journal</h3><p>Every discovery brings the five realms closer to the truth.</p></div><button type="button" class="atlas-secondary" id="atlasQuestToggle" aria-expanded="false">Open journal ✧</button></div><div class="atlas-quest-journal-body" id="atlasQuestBody" hidden><div class="atlas-quest-main" id="atlasMainQuest"></div><div class="atlas-quest-list" id="atlasQuestList"></div><p class="atlas-quest-save-note">✦ Quest progress is calculated from your discoveries and saved automatically with your Atlas journey.</p></div>';
    grid.insertAdjacentElement("afterend",questJournal);questJournalBody=questJournal.querySelector("#atlasQuestBody");
    questJournal.querySelector("#atlasQuestToggle").addEventListener("click",()=>{
      const open=questJournalBody.hidden;questJournalBody.hidden=!open;
      questJournal.querySelector("#atlasQuestToggle").textContent=open?"Close journal ×":"Open journal ✧";
      questJournal.querySelector("#atlasQuestToggle").setAttribute("aria-expanded",String(open));
      if(open)renderQuestJournal();
    });
    renderQuestJournal();
  }
  function renderQuestJournal(){
    if(!questJournal||!questJournalBody||questJournalBody.hidden)return;
    const sanctuary=Math.min(7,save.discoveries.length),realms=atlasQuestRealms.map(def=>({def,...questRealmProgress(def)}));
    const total=7+realms.length*9,earned=sanctuary+realms.reduce((n,r)=>n+r.points,0),pct=Math.round(earned/total*100);
    let current;
    if(sanctuary<7)current={title:"Chapter I · A Sanctuary Remembers",desc:"Explore the Astral Sanctuary and discover all seven landmarks. The Crystal Heart is beginning to remember a forgotten traveler.",objective:sanctuary+"/7 sanctuary landmarks",progress:sanctuary/7};
    else {
      const next=realms.find(r=>!r.done);
      if(next)current={title:"Chapter "+(realms.indexOf(next)+2)+" · "+next.def.title,desc:next.def.story+" Gather its five realm relics, uncover three pieces of lost lore, and awaken its gate.",objective:next.relics+"/5 relics · "+next.lore+"/3 lore · "+(next.gate?"Gate awakened":"Gate still sleeping"),progress:next.points/9};
      else current={title:"The Final Chapter · The Atlas Remembers",desc:"All five gates have awakened. The memories of every realm now point toward one truth: the Atlas was made to keep the worlds connected, not apart.",objective:"All five realms restored · Story complete",progress:1};
    }
    const main=questJournal.querySelector("#atlasMainQuest");
    main.innerHTML='<span class="atlas-quest-kicker">✦ MAIN STORY · '+pct+'% ATLAS RESTORED</span><h4>'+current.title+'</h4><p>'+current.desc+'</p><div class="atlas-quest-progress"><span style="width:'+Math.round(current.progress*100)+'%"></span></div><small>'+current.objective+'</small><div class="atlas-quest-total"><span>Overall Atlas restoration</span><strong>'+earned+' / '+total+'</strong></div><div class="atlas-quest-progress atlas-quest-total-bar"><span style="width:'+pct+'%"></span></div>';
    const list=questJournal.querySelector("#atlasQuestList");
    list.innerHTML=realms.map(r=>'<article class="atlas-quest-card '+(r.done?'is-complete':'')+'"><div class="atlas-quest-card-top"><strong>'+r.def.emoji+' '+r.def.title+'</strong><span>'+(r.done?'✦ RESTORED':r.relics+'/5 RELICS')+'</span></div><p>'+r.relics+'/5 relics · '+r.lore+'/3 lore · '+(r.gate?'Gate awakened':'Gate sleeping')+'</p><div class="atlas-quest-progress"><span style="width:'+Math.round(r.points/9*100)+'%"></span></div></article>').join("");
  }

  buildQuestJournal();
  buildAtlasInventory();
  buildFamiliarPanel();
  // PHASE 6 · FIVE REALM TRIALS
  let realmTrialsPanel=null,realmTrialRun=null;
  const realmTrialDefs=[
    {id:"fairywilds",title:"The Bloomkeeper's Riddle",emoji:"🌸",prefix:"petal",realm:"The Fairywilds",intro:"The forest flowers bloom by an ancient rhythm. Read each clue and choose the living symbol that completes it.",questions:[
      {q:"The first flower wakes when morning arrives. Which light calls it?",opts:["🌙 Moonlight","☀️ Sunlight","❄️ Frost"],a:1,why:"The Sunbeam Petal wakes with the first sunlight."},
      {q:"A quiet pool mirrors the night. Which petal belongs to its reflection?",opts:["🪷 Moonlit Petal","🔥 Ember Petal","🌼 Sunbeam Petal"],a:0,why:"The Moonlit Petal carries the pond's silver reflection."},
      {q:"The final bloom listens rather than shines. What guides it?",opts:["A loud bell","A whispered breeze","A falling stone"],a:1,why:"The Whisper Petal answers the softest voice."}
    ]},
    {id:"moonveil",title:"The Veilwitch's Cipher",emoji:"🌙",prefix:"seal",realm:"The Moonveil Kingdom",intro:"The moon changes in a repeating cycle. Follow the phases to restore the kingdom's lunar order.",questions:[
      {q:"A new moon is followed by which growing phase?",opts:["🌕 Full moon","🌒 Waxing crescent","🌘 Waning crescent"],a:1,why:"The waxing crescent is the first visible growing phase."},
      {q:"After the first quarter, the moon continues toward…",opts:["🌔 Waxing gibbous","🌑 New moon","🌘 Waning crescent"],a:0,why:"The waxing gibbous grows brighter before the full moon."},
      {q:"After the full moon, the light begins to…",opts:["Grow again","Wane","Disappear forever"],a:1,why:"The moon wanes after fullness, beginning the return."}
    ]},
    {id:"abyssal",title:"The Tidecaller’s Resonance",emoji:"🫧",prefix:"pearl",realm:"The Abyssal Kingdom",intro:"Three shell chimes carry the tide's message. Listen to each clue and choose the sound that belongs.",questions:[
      {q:"Which sound would call a gentle incoming tide?",opts:["🐚 A soft, rising chime","⚡ A sharp crack","🪨 A heavy thud"],a:0,why:"A gentle rising chime mirrors the incoming tide."},
      {q:"The deep trench answers with a low voice. Which shell responds?",opts:["A tiny bright shell","A deep conch","A dry leaf"],a:1,why:"The conch carries a low resonance through deep water."},
      {q:"When the three currents meet, what completes the harmony?",opts:["Silence and still water","A fourth storm","A fading flame"],a:0,why:"Still water lets the three currents settle into harmony."}
    ]},
    {id:"draconic",title:"The Dragonkeeper's Trial",emoji:"🔥",prefix:"ember",realm:"The Draconic Dominion",intro:"The elemental crest tests judgment, not strength. Choose the force that keeps each element in balance.",questions:[
      {q:"A wildfire races toward the ancient grove. What calms it?",opts:["More flame","A controlled stream of water","A lightning strike"],a:1,why:"Water checks flame and protects the grove."},
      {q:"A frozen pass blocks the dragon's path. What safely opens it?",opts:["A measured warmth","More frost","A violent storm"],a:0,why:"Measured warmth melts the pass without breaking it."},
      {q:"The final crest needs strength without destruction. Which element steadies it?",opts:["Unrestrained fire","Balanced earth","Endless lightning"],a:1,why:"Earth anchors the crest and steadies its power."}
    ]},
    {id:"celestial",title:"The Starweaver's Alignment",emoji:"🌌",prefix:"star",realm:"The Celestial Expanse",intro:"The observatory has lost its constellation map. Follow the starweaver's clues to align the final pattern.",questions:[
      {q:"The first star marks the beginning of every journey. Which direction does it point?",opts:["Toward the known and safe","Toward wonder and discovery","Away from every light"],a:1,why:"The Atlas begins wherever a traveler chooses wonder."},
      {q:"A constellation connects distant lights. What makes it meaningful?",opts:["The lines between them","The darkness alone","The brightest star only"],a:0,why:"The connections turn separate lights into a shared story."},
      {q:"The final star can only shine when the realms are…",opts:["Kept apart","Forgotten","Connected"],a:2,why:"The Atlas was made to keep its worlds connected."}
    ]}
  ];
  function realmTrialSave(){if(!save.realmTrials||typeof save.realmTrials!=="object")save.realmTrials={};return save.realmTrials;}
  function realmTrialProgress(def){const realm=save[def.id],found=(realm&&realm.discoveries||[]).filter(id=>id.startsWith(def.prefix)).length;return {found,unlocked:found>=3,done:!!realmTrialSave()[def.id]};}
  function buildRealmTrials(){
    if(realmTrialsPanel)return;
    realmTrialsPanel=document.createElement("section");realmTrialsPanel.className="atlas-realm-trials";
    realmTrialsPanel.innerHTML='<div class="atlas-realm-trials-head"><div><span class="atlas-kicker">SIDE STORIES · PUZZLES · SECRET REWARDS</span><h3>🗝️ The Five Realm Trials</h3><p>Every realm hides a trial. Find three of its relics to earn the right to solve its puzzle.</p></div><span class="atlas-trial-count" id="atlasTrialCount">0 / 5 solved</span></div><div class="atlas-trial-grid" id="atlasTrialGrid"></div><div class="atlas-trial-play" id="atlasTrialPlay" hidden><div class="atlas-trial-play-head"><strong id="atlasTrialTitle">Realm Trial</strong><button type="button" class="atlas-secondary" id="atlasTrialClose">Close ×</button></div><p id="atlasTrialIntro"></p><div class="atlas-trial-question" id="atlasTrialQuestion"></div><div class="atlas-trial-choices" id="atlasTrialChoices"></div><div class="atlas-trial-feedback" id="atlasTrialFeedback" aria-live="polite"></div></div>';
    familiarPanel.insertAdjacentElement("afterend",realmTrialsPanel);
    realmTrialsPanel.querySelector("#atlasTrialClose").addEventListener("click",()=>{realmTrialRun=null;realmTrialsPanel.querySelector("#atlasTrialPlay").hidden=true;});
    renderRealmTrials();
  }
  function renderRealmTrials(){
    if(!realmTrialsPanel)return;
    const done=realmTrialDefs.filter(d=>realmTrialProgress(d).done).length;
    realmTrialsPanel.querySelector("#atlasTrialCount").textContent=done+" / 5 solved";
    realmTrialsPanel.querySelector("#atlasTrialGrid").innerHTML=realmTrialDefs.map(d=>{
      const p=realmTrialProgress(d),status=p.done?"✦ TRIAL COMPLETE":p.unlocked?"READY TO BEGIN":p.found+"/3 RELICS";
      return '<article class="atlas-trial-card '+(p.done?"is-complete":p.unlocked?"is-ready":"is-locked")+'"><div class="atlas-trial-card-icon">'+d.emoji+'</div><div class="atlas-trial-card-copy"><strong>'+d.title+'</strong><small>'+d.realm+'</small><span>'+status+'</span></div><button type="button" class="atlas-secondary" data-trial="'+d.id+'" '+(!p.unlocked||p.done?"disabled":"")+'>'+(p.done?"Solved ✓":p.unlocked?"Begin trial":"Locked")+'</button></article>';
    }).join("");
    realmTrialsPanel.querySelectorAll("[data-trial]").forEach(btn=>btn.addEventListener("click",()=>startRealmTrial(btn.dataset.trial)));
  }
  function startRealmTrial(id){
    const def=realmTrialDefs.find(d=>d.id===id),p=def&&realmTrialProgress(def);if(!def||!p||!p.unlocked||p.done)return;
    realmTrialRun={id,index:0,lives:3};
    const panel=realmTrialsPanel.querySelector("#atlasTrialPlay");panel.hidden=false;
    realmTrialsPanel.querySelector("#atlasTrialTitle").textContent=def.emoji+" "+def.title;
    realmTrialsPanel.querySelector("#atlasTrialIntro").textContent=def.intro;
    renderRealmTrialQuestion();
    panel.scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  function renderRealmTrialQuestion(){
    if(!realmTrialRun)return;
    const def=realmTrialDefs.find(d=>d.id===realmTrialRun.id),q=def.questions[realmTrialRun.index],panel=realmTrialsPanel;
    panel.querySelector("#atlasTrialQuestion").textContent="Riddle "+(realmTrialRun.index+1)+" / 3  ·  "+q.q;
    panel.querySelector("#atlasTrialFeedback").textContent="✦ Chances remaining: "+"♥ ".repeat(realmTrialRun.lives);
    panel.querySelector("#atlasTrialChoices").innerHTML=q.opts.map((o,i)=>'<button type="button" class="atlas-trial-choice" data-trial-answer="'+i+'">'+o+'</button>').join("");
    panel.querySelectorAll("[data-trial-answer]").forEach(btn=>btn.addEventListener("click",()=>answerRealmTrial(Number(btn.dataset.trialAnswer))));
  }
  function answerRealmTrial(choice){
    if(!realmTrialRun)return;
    const def=realmTrialDefs.find(d=>d.id===realmTrialRun.id),q=def.questions[realmTrialRun.index],feedback=realmTrialsPanel.querySelector("#atlasTrialFeedback");
    if(choice!==q.a){
      realmTrialRun.lives--;feedback.textContent="Not quite. "+q.why+" · Chances left: "+"♥ ".repeat(realmTrialRun.lives);
      if(realmTrialRun.lives<=0){feedback.textContent="The trial resets, but the clues remain. Take a breath and try again.";realmTrialRun=null;realmTrialsPanel.querySelector("#atlasTrialChoices").innerHTML='<button type="button" class="atlas-secondary" id="atlasTrialRetry">Retry trial</button>';realmTrialsPanel.querySelector("#atlasTrialRetry").addEventListener("click",()=>startRealmTrial(def.id));}
      return;
    }
    realmTrialRun.index++;
    if(realmTrialRun.index>=3){
      realmTrialSave()[def.id]=true;realmTrialRun=null;persist();
      feedback.textContent="✦ TRIAL SOLVED! "+def.realm+" has revealed a hidden Atlas memory. "+(save.activeFamiliar?"Your companion shares the joy.":"Choose a familiar to share future discoveries.");
      realmTrialsPanel.querySelector("#atlasTrialQuestion").textContent="✧ "+def.title+" — Complete";
      realmTrialsPanel.querySelector("#atlasTrialChoices").innerHTML='<span class="atlas-trial-reward">✦ Hidden Atlas Memory restored · +3 Bond XP</span>';
      if(save.activeFamiliar)grantFamiliarBond(save.activeFamiliar,3,"The realm trial brought you closer! +3 Bond XP.");
      renderRealmTrials();
      return;
    }
    feedback.textContent="Correct! "+q.why;
    renderRealmTrialQuestion();
    realmTrialsPanel.querySelector("#atlasTrialFeedback").textContent="Correct! "+q.why+" · Chances: "+"♥ ".repeat(realmTrialRun.lives);
  }

  // ATLAS SECRET CHAMBERS PHASE · five persistent, multi-stage hidden-room mysteries.
  let secretChambersPanel=null,secretChamberRun=null;
  const secretChamberDefs=[
    {id:"fairywilds",realm:"The Fairywilds",name:"The Rootbound Conservatory",emoji:"🌿",tone:"A forgotten greenhouse breathes beneath the oldest tree.",relic:"Heartseed of the First Grove",stages:[
      {title:"The Living Door",q:"The roots curl around three carvings. Which one asks the forest to awaken?",choices:["A leaf opening toward the sun","A stone with no mark","A fallen branch"],answer:0,why:"A living leaf means growth freely given."},
      {title:"The Seed Vault",q:"A seed sleeps in darkness. What does it need first?",choices:["A crown of gold","Water and patient care","A louder spell"],answer:1,why:"The oldest magic begins with care, not force."},
      {title:"The Grove Guardian",q:"The guardian asks what makes a forest truly alive.",choices:["The tallest tree","The rarest flower","Every living thing protecting another"],answer:2,why:"The grove survives through connection."}
    ]},
    {id:"moonveil",realm:"The Moonveil Kingdom",name:"The Mirrorwitch Sanctum",emoji:"🌙",tone:"A hidden chamber waits behind a moonlit reflection.",relic:"The Witchglass Diadem",stages:[
      {title:"The Silver Reflection",q:"The mirror shows a moon with no light of its own. What gives it its glow?",choices:["The sun","A silver crown","The mirror itself"],answer:0,why:"The moon reflects light borrowed from the sun."},
      {title:"The Cipher Cabinet",q:"A spell is written backward. What reveals its meaning?",choices:["Burn the page","Read it in the mirror","Speak any name"],answer:1,why:"The mirror reverses the script without destroying it."},
      {title:"The Veilwitch",q:"The guardian asks what should guide magic when power is limitless.",choices:["Fear","Pride","Wisdom and restraint"],answer:2,why:"True mastery includes knowing when not to cast."}
    ]},
    {id:"abyssal",realm:"The Abyssal Kingdom",name:"The Drowned Bell Archive",emoji:"🫧",tone:"A bell tower lies beneath the reef, sealed by a song.",relic:"The Pearl of Tidesong",stages:[
      {title:"The Silent Bell",q:"The bell cannot be struck. How can it be heard?",choices:["Listen to the current","Break its shell","Shout at the tower"],answer:0,why:"The current carries the bell's remembered resonance."},
      {title:"The Coral Lock",q:"Three coral branches move with the tide. Which moment opens the lock?",choices:["At the lowest ebb","At the turning tide","Only during a storm"],answer:1,why:"The turning tide is the meeting point of two currents."},
      {title:"The Deep Guardian",q:"What protects the ocean's oldest stories?",choices:["A wall of stone","A king's command","Those who listen and remember"],answer:2,why:"The sea keeps its stories alive through memory."}
    ]},
    {id:"draconic",realm:"The Draconic Dominion",name:"The Ashen Wyrm Vault",emoji:"🔥",tone:"A sealed vault glows beneath the citadel's oldest forge.",relic:"The Ember Crown Scale",stages:[
      {title:"The Forge Sigil",q:"The forge burns cold. Which flame can wake it?",choices:["A flame carried with purpose","A random spark","A storm cloud"],answer:0,why:"The forge answers to intent, not destruction."},
      {title:"The Wyrm's Oath",q:"A dragon guards its treasure but offers a riddle. What earns its trust?",choices:["Taking the treasure","Keeping a promise","Winning a race"],answer:1,why:"A dragon's oath is worth more than gold."},
      {title:"The Elder Wyrm",q:"What is the strongest fire?",choices:["The hottest flame","The longest flame","The flame that warms without consuming"],answer:2,why:"Power is greatest when it can protect."}
    ]},
    {id:"celestial",realm:"The Celestial Expanse",name:"The Observatory Beyond Time",emoji:"🌌",tone:"A star door opens to an observatory outside the constellations.",relic:"The Chronostar Astrolabe",stages:[
      {title:"The Star Map",q:"A constellation disappears from the sky. Where can it still be found?",choices:["In the memory of its watchers","Under the ocean","Inside a mountain"],answer:0,why:"Stories keep a constellation alive even when it is unseen."},
      {title:"The Clockwork Orbit",q:"Two planets circle at different speeds. What keeps their paths in harmony?",choices:["Perfect stillness","Gravity and balance","A fixed star chain"],answer:1,why:"Their motion is held in balance by gravity."},
      {title:"The Cosmic Warden",q:"The final guardian asks what gives a journey meaning.",choices:["Reaching the end first","Collecting every treasure","What we learn and who we help along the way"],answer:2,why:"The Atlas remembers the kindness and wonder carried between worlds."}
    ]}
  ];
  function secretChamberSave(){if(!save.secretChambers||typeof save.secretChambers!=="object")save.secretChambers={};return save.secretChambers;}
  function secretChamberReady(d){
    const trial=realmTrialDefs.find(x=>x.id===d.id),realm=save[d.id]||{},found=(realm.discoveries||[]).filter(x=>x.startsWith(trial?trial.prefix:"")).length;
    return found>=5&&!!(save.realmTrials&&save.realmTrials[d.id]);
  }
  function buildSecretChambers(){
    if(secretChambersPanel)return;
    secretChambersPanel=document.createElement("section");secretChambersPanel.className="atlas-secret-chambers";
    secretChambersPanel.innerHTML='<div class="atlas-secret-head"><div><span class="atlas-kicker">HIDDEN PATHS · GUARDIAN MYSTERIES · RARE RELICS</span><h3>🗝️ The Forgotten Chambers</h3><p>Every realm has a room that was erased from its maps. Find all five realm relics and solve that realm’s trial to reveal its hidden entrance.</p></div><span class="atlas-secret-count" id="atlasSecretCount">0 / 5 revealed</span></div><div class="atlas-secret-grid" id="atlasSecretGrid"></div><div class="atlas-secret-play" id="atlasSecretPlay" hidden><div class="atlas-secret-play-head"><div><small id="atlasSecretRealm"></small><strong id="atlasSecretTitle"></strong></div><button type="button" class="atlas-secondary" id="atlasSecretClose">Close ×</button></div><p id="atlasSecretStory"></p><div class="atlas-secret-stage" id="atlasSecretStage"></div><div class="atlas-secret-choices" id="atlasSecretChoices"></div><div class="atlas-secret-feedback" id="atlasSecretFeedback" aria-live="polite"></div></div>';
    realmTrialsPanel.insertAdjacentElement("afterend",secretChambersPanel);
    secretChambersPanel.querySelector("#atlasSecretClose").addEventListener("click",()=>{secretChamberRun=null;secretChambersPanel.querySelector("#atlasSecretPlay").hidden=true;});
    renderSecretChambers();
  }
  function renderSecretChambers(){
    if(!secretChambersPanel)return;
    const done=secretChamberDefs.filter(d=>secretChamberSave()[d.id]?.complete).length;
    secretChambersPanel.querySelector("#atlasSecretCount").textContent=done+" / 5 revealed";
    secretChambersPanel.querySelector("#atlasSecretGrid").innerHTML=secretChamberDefs.map(d=>{
      const ready=secretChamberReady(d),state=secretChamberSave()[d.id]||{},complete=!!state.complete;
      return '<article class="atlas-secret-card '+(complete?"is-open":ready?"is-ready":"is-hidden")+'"><div class="atlas-secret-art">'+(complete?"✧":ready?d.emoji:"🔒")+'</div><div class="atlas-secret-copy"><strong>'+(ready||complete?d.name:"Uncharted Chamber")+'</strong><small>'+d.realm+'</small><span>'+(complete?"CHAMBER RESTORED":ready?"A SECRET DOOR HAS APPEARED": "Requires 5 relics + completed realm trial")+'</span></div><button type="button" class="atlas-secondary" data-secret-chamber="'+d.id+'" '+(!ready&&!complete?"disabled":"")+'>'+(complete?"Revisit chamber":ready?"Enter hidden room":"Not yet revealed")+'</button></article>';
    }).join("");
    secretChambersPanel.querySelectorAll("[data-secret-chamber]").forEach(btn=>btn.addEventListener("click",()=>openSecretChamber(btn.dataset.secretChamber)));
  }
  function openSecretChamber(id){
    const d=secretChamberDefs.find(x=>x.id===id);if(!d)return;
    if(!secretChamberReady(d)&&!secretChamberSave()[id]?.complete)return;
    const state=secretChamberSave()[id]||(secretChamberSave()[id]={stage:0,complete:false});
    secretChamberRun={id,stage:state.stage||0};
    const panel=secretChambersPanel.querySelector("#atlasSecretPlay");panel.hidden=false;
    secretChambersPanel.querySelector("#atlasSecretRealm").textContent=d.realm.toUpperCase()+" · HIDDEN AREA";
    secretChambersPanel.querySelector("#atlasSecretTitle").textContent=d.name;
    secretChambersPanel.querySelector("#atlasSecretStory").textContent=d.tone+" Three mechanisms stand between you and the chamber's forgotten treasure.";
    renderSecretChamberStage();
    panel.scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  function renderSecretChamberStage(){
    if(!secretChamberRun)return;
    const d=secretChamberDefs.find(x=>x.id===secretChamberRun.id),state=secretChamberSave()[d.id],panel=secretChambersPanel;
    if(state.complete){
      panel.querySelector("#atlasSecretStage").innerHTML='<span class="atlas-secret-complete">✦ THE CHAMBER IS RESTORED ✦</span>';
      panel.querySelector("#atlasSecretChoices").innerHTML="";
      panel.querySelector("#atlasSecretFeedback").textContent="You recovered "+d.relic+". Its story has been added to your Atlas memories.";
      return;
    }
    const n=secretChamberRun.stage,q=d.stages[n];
    panel.querySelector("#atlasSecretStage").textContent="MECHANISM "+(n+1)+" OF 3 · "+q.title;
    panel.querySelector("#atlasSecretChoices").innerHTML=q.choices.map((choice,i)=>'<button type="button" class="atlas-secret-choice" data-secret-answer="'+i+'">'+choice+'</button>').join("");
    panel.querySelector("#atlasSecretFeedback").textContent="Choose carefully. The chamber remembers each step.";
    panel.querySelectorAll("[data-secret-answer]").forEach(btn=>btn.addEventListener("click",()=>answerSecretChamber(Number(btn.dataset.secretAnswer))));
  }
  function answerSecretChamber(answer){
    if(!secretChamberRun)return;
    const d=secretChamberDefs.find(x=>x.id===secretChamberRun.id),state=secretChamberSave()[d.id],q=d.stages[secretChamberRun.stage],feedback=secretChambersPanel.querySelector("#atlasSecretFeedback");
    if(answer!==q.answer){feedback.textContent="The mechanism settles but does not open. "+q.why+" Try another symbol.";return;}
    feedback.textContent="✧ The mechanism responds. "+q.why;
    secretChamberRun.stage++;state.stage=secretChamberRun.stage;
    if(secretChamberRun.stage>=d.stages.length){
      state.complete=true;state.stage=3;save.secretRewards=save.secretRewards||[];if(!save.secretRewards.includes(d.id))save.secretRewards.push(d.id);
      const familiar=activeFamiliarData();if(familiar)grantFamiliarBond(familiar.id,4,"Hidden chamber restored! +4 Bond XP.");
      persist();renderSecretChambers();renderSecretChamberStage();
    }else{
      persist();window.setTimeout(()=>{if(secretChamberRun&&secretChamberRun.id===d.id)renderSecretChamberStage();},900);
    }
  }
  buildRealmTrials();
  buildSecretChambers();

  // PHASE 8 · FIVE REALM GUARDIANS — expanded multi-phase boss encounters
  let guardianPanel=null,guardianRun=null,guardianRaf=0,guardianTick=0;

  // Stop canvas animation work whenever the Atlas is not being viewed.
  function stopAtlasAnimationLoops(){
    running=false;
    if(raf){cancelAnimationFrame(raf);raf=0;}
    if(guardianRaf){cancelAnimationFrame(guardianRaf);guardianRaf=0;}
  }
  function resumeGuardianAnimation(){
    if(guardianRun&&guardianPanel&&!guardianPanel.querySelector("#atlasGuardianBattle").hidden){
      if(guardianRaf)cancelAnimationFrame(guardianRaf);
      guardianRaf=requestAnimationFrame(animateGuardianArena);
    }
  }
  const guardianDefs=[
    {id:"fairywilds",name:"The Ancient Bloomkeeper",realm:"The Fairywilds",emoji:"🌿",tone:"#9be6a0",attack:"Thornwake",arena:"Heartroot Glade",reward:"Bloomkeeper's Verdant Crown",story:"A guardian grown from the first seed tests whether you protect the wild or merely claim its treasures.",scene:"A cathedral of ancient roots, luminous blossoms and drifting pollen."},
    {id:"moonveil",name:"The Veiled Oracle",realm:"The Moonveil Kingdom",emoji:"🌙",tone:"#c5b5ff",attack:"Eclipse Veil",arena:"Hall of Seven Moons",reward:"Oracle's Silver Omen",story:"The Oracle bends moonlight into false paths. Slip past the veil, then strike its true form.",scene:"A moonlit court of silver pillars, floating mirrors and violet mist."},
    {id:"abyssal",name:"The Drowned Sovereign",realm:"The Abyssal Kingdom",emoji:"🫧",tone:"#79e8ed",attack:"Riptide Crown",arena:"Sunken Throne",reward:"Sovereign's Tidal Heart",story:"The Sovereign commands crushing tides. Read the current and move with the surge.",scene:"A sunken palace surrounded by coral towers and deep ocean light."},
    {id:"draconic",name:"The First Flame",realm:"The Draconic Dominion",emoji:"🔥",tone:"#ffad72",attack:"Cataclysm Breath",arena:"Caldera of Ages",reward:"First Flame's Scale",story:"The First Flame tests your courage with volcanic bursts. Dodge the flare and punish its cooling core.",scene:"A volcanic throne ringed by molten rivers and black obsidian spires."},
    {id:"celestial",name:"The Last Astral Keeper",realm:"The Celestial Expanse",emoji:"🌌",tone:"#d4c3ff",attack:"Eventide Nova",arena:"Observatory at Time's Edge",reward:"Keeper's Chronostar",story:"The Keeper folds starlight into a collapsing constellation. Find the true opening between cosmic waves.",scene:"A broken observatory floating above a swirling nebula."}
  ];
  function guardianSave(){if(!save.guardians||typeof save.guardians!=="object")save.guardians={};return save.guardians;}
  function guardianUnlocked(d){return !!(save.secretChambers&&save.secretChambers[d.id]&&save.secretChambers[d.id].complete);}
  function guardianComboFor(r){
    if(r.phase===1)return 1;
    if(r.phase===2)return r.id==="celestial"||r.id==="draconic"?2:1;
    return r.id==="celestial"?3:2;
  }
  function prepareGuardianAttack(r){
    r.warning=true;r.exposed=false;r.comboRemaining=guardianComboFor(r);
    r.attackName=r.phase===1?"Opening strike":r.phase===2?"Rising combo":"Final tempest";
  }
  function buildGuardianSanctum(){
    if(guardianPanel)return;
    guardianPanel=document.createElement("section");guardianPanel.className="atlas-guardians";
    guardianPanel.innerHTML='<div class="atlas-guardian-head"><div><span class="atlas-kicker">BOSS ENCOUNTERS · READ THE TELLS · MASTER THE REALMS</span><h3>⚔️ The Five Realm Guardians</h3><p>Each guardian has three battle phases, unique arena effects and escalating attack patterns. Dodge every wave in a combo, strike only when the core opens, and call your familiar when you need help.</p></div><span class="atlas-guardian-count" id="atlasGuardianCount">0 / 5 defeated</span></div><div class="atlas-guardian-grid" id="atlasGuardianGrid"></div><div class="atlas-guardian-battle" id="atlasGuardianBattle" hidden><div class="atlas-guardian-battle-head"><div><small id="atlasGuardianRealm"></small><strong id="atlasGuardianName"></strong></div><button type="button" class="atlas-secondary" id="atlasGuardianClose">Leave arena ×</button></div><canvas id="atlasGuardianCanvas" width="900" height="360" aria-label="Animated realm guardian battle arena"></canvas><div class="atlas-guardian-bars"><div><span>GUARDIAN</span><div class="atlas-guardian-bar"><i id="atlasBossBar"></i></div><b id="atlasBossHp">100 / 100</b></div><div><span>TRAVELER</span><div class="atlas-guardian-bar player"><i id="atlasPlayerBar"></i></div><b id="atlasPlayerHp">♥ ♥ ♥ ♥</b></div></div><div class="atlas-guardian-phase" id="atlasGuardianPhase">PHASE I · AWAKENING</div><div class="atlas-guardian-combo" id="atlasGuardianCombo">INCOMING ATTACK · 1 WAVE</div><div class="atlas-guardian-log" id="atlasGuardianLog" aria-live="polite"></div><div class="atlas-guardian-actions"><button type="button" data-guardian-action="dodge">↗ DODGE</button><button type="button" data-guardian-action="attack">⚔ STRIKE</button><button type="button" data-guardian-action="familiar">✦ FAMILIAR ASSIST</button></div><small class="atlas-guardian-tip">Dodge every wave shown in the attack tell. A perfect sequence exposes the core. Strike during that opening. A missed strike costs a heart; familiar assist shields you, restores one heart and exposes the core once per battle.</small></div>';
    secretChambersPanel.insertAdjacentElement("afterend",guardianPanel);
    guardianPanel.querySelector("#atlasGuardianClose").addEventListener("click",closeGuardianBattle);
    guardianPanel.querySelectorAll("[data-guardian-action]").forEach(b=>b.addEventListener("click",()=>guardianAction(b.dataset.guardianAction)));
    renderGuardians();
  }
  function renderGuardians(){
    if(!guardianPanel)return;
    const done=guardianDefs.filter(d=>guardianSave()[d.id]&&guardianSave()[d.id].defeated).length;
    guardianPanel.querySelector("#atlasGuardianCount").textContent=done+" / 5 defeated";
    guardianPanel.querySelector("#atlasGuardianGrid").innerHTML=guardianDefs.map(d=>{
      const unlocked=guardianUnlocked(d),won=!!(guardianSave()[d.id]&&guardianSave()[d.id].defeated);
      return '<article class="atlas-guardian-card '+(won?"is-won":unlocked?"is-ready":"is-locked")+'"><div class="atlas-guardian-art" style="--guardian-tone:'+d.tone+'">'+(won?"✦":unlocked?d.emoji:"🔒")+'</div><div class="atlas-guardian-copy"><strong>'+(unlocked||won?d.name:"Unawakened Guardian")+'</strong><small>'+d.realm+'</small><span>'+(won?"GUARDIAN DEFEATED":unlocked?"THREE-PHASE ARENA OPEN":"Restore this realm’s Forgotten Chamber")+'</span></div><button type="button" class="atlas-secondary" data-guardian-start="'+d.id+'" '+(!unlocked?"disabled":"")+'>'+(won?"Challenge again":unlocked?"Enter arena":"Locked")+'</button></article>';
    }).join("");
    guardianPanel.querySelectorAll("[data-guardian-start]").forEach(b=>b.addEventListener("click",()=>startGuardianBattle(b.dataset.guardianStart)));
  }
  function startGuardianBattle(id){
    const d=guardianDefs.find(x=>x.id===id);if(!d||!guardianUnlocked(d))return;
    guardianRun={id:id,boss:100,hp:4,exposed:false,warning:true,shield:false,familiarUsed:false,phase:1,won:false,comboRemaining:1,perfectDodges:0,impact:0,playerFlash:0};
    prepareGuardianAttack(guardianRun);
    guardianPanel.querySelector("#atlasGuardianBattle").hidden=false;
    guardianPanel.querySelector("#atlasGuardianRealm").textContent=d.realm.toUpperCase()+" · "+d.arena.toUpperCase();
    guardianPanel.querySelector("#atlasGuardianName").textContent=d.name;
    guardianPanel.querySelector("#atlasGuardianLog").textContent=d.story+" "+d.attack+" is gathering. Watch the glowing tell, then dodge!";
    guardianPanel.scrollIntoView({behavior:"smooth",block:"nearest"});
    updateGuardianHud();cancelAnimationFrame(guardianRaf);guardianRaf=requestAnimationFrame(animateGuardianArena);
  }
  function updateGuardianHud(){
    if(!guardianRun)return;const r=guardianRun,p=guardianPanel;
    r.phase=r.boss<=33?3:r.boss<=66?2:1;
    p.querySelector("#atlasBossBar").style.width=Math.max(0,r.boss)+"%";
    p.querySelector("#atlasPlayerBar").style.width=(r.hp/4*100)+"%";
    p.querySelector("#atlasBossHp").textContent=Math.max(0,r.boss)+" / 100";
    p.querySelector("#atlasPlayerHp").textContent=Array.from({length:4},(_,i)=>i<r.hp?"♥":"♡").join(" ");
    p.querySelector("#atlasGuardianPhase").textContent="PHASE "+["I · AWAKENING","II · RISING FURY","III · FINAL TEMPEST"][r.phase-1];
    const combo=p.querySelector("#atlasGuardianCombo");
    combo.textContent=r.exposed?"✧ CORE EXPOSED · STRIKE NOW":r.warning?"⚠ "+r.attackName.toUpperCase()+" · "+r.comboRemaining+" WAVE"+(r.comboRemaining===1?"":"S")+" LEFT":"THE GUARDIAN WATCHES";
    combo.classList.toggle("is-danger",r.warning);combo.classList.toggle("is-open",r.exposed);
    p.querySelectorAll("[data-guardian-action]").forEach(b=>b.disabled=r.won||r.hp<=0||(b.dataset.guardianAction==="familiar"&&r.familiarUsed));
    p.querySelector('[data-guardian-action="familiar"]').textContent=r.familiarUsed?"✦ FAMILIAR SPENT":"✦ FAMILIAR ASSIST";
  }
  function guardianAction(action){
    const r=guardianRun;if(!r||r.won||r.hp<=0)return;
    const d=guardianDefs.find(x=>x.id===r.id),log=guardianPanel.querySelector("#atlasGuardianLog");
    if(action==="dodge"){
      if(!r.warning){log.textContent="There is no incoming wave to dodge. The guardian is exposed — strike now!";return;}
      r.perfectDodges++;r.impact=0;r.playerFlash=0;
      r.comboRemaining=Math.max(0,r.comboRemaining-1);
      if(r.comboRemaining>0){log.textContent="Perfect dodge! You slipped through the first wave. The combo continues — dodge the next surge!";}
      else{r.warning=false;r.exposed=true;log.textContent="✧ PERFECT SEQUENCE! "+d.attack+" tears past you. "+d.name+"'s core is exposed — STRIKE!";}
    }else if(action==="attack"){
      if(r.exposed){
        const dmg=r.phase===3?27:r.phase===2?30:34;
        r.boss=Math.max(0,r.boss-dmg);r.exposed=false;r.impact=performance.now()+360;
        log.textContent="Direct hit! "+dmg+" damage. The arena trembles as "+d.name+" prepares its next pattern.";
        r.phase=r.boss<=33?3:r.boss<=66?2:1;
        if(r.boss>0)prepareGuardianAttack(r);
      }else{
        if(r.shield){r.shield=false;log.textContent="Your familiar’s ward absorbs the counterblow. The weak point flickers — finish the opening with a dodge sequence!";}
        else{r.hp=Math.max(0,r.hp-1);r.playerFlash=1;log.textContent="The strike was deflected! "+d.attack+" catches you for one heart. Wait for the tell, then dodge.";}
        r.impact=1;
      }
    }else if(action==="familiar"){
      r.familiarUsed=true;r.shield=true;r.hp=Math.min(4,r.hp+1);r.warning=false;r.exposed=true;r.comboRemaining=0;
      const f=activeFamiliarData();log.textContent=(f?f.name:"Your familiar")+" bursts into light, restoring one heart and revealing the guardian’s weak point. Strike while it shines!";
    }
    if(r.boss<=0){
      r.won=true;log.textContent="✦ VICTORY! "+d.name+" bows before the Atlas Traveler. "+d.reward+" is yours.";
      guardianSave()[r.id]={defeated:true,reward:d.reward,defeatedAt:Date.now()};
      save.guardianRewards=save.guardianRewards||[];if(!save.guardianRewards.includes(r.id))save.guardianRewards.push(r.id);
      const f=activeFamiliarData();if(f)grantFamiliarBond(f.id,6,"Guardian defeated! +6 Bond XP.");
      persist();renderGuardians();
    }else if(r.hp<=0){r.won=true;log.textContent="The guardian overwhelms you. Your discoveries are safe. Retry the encounter and learn its attack rhythm.";}
    updateGuardianHud();
  }
  function closeGuardianBattle(){cancelAnimationFrame(guardianRaf);guardianRaf=0;guardianRun=null;guardianPanel.querySelector("#atlasGuardianBattle").hidden=true;renderGuardians();}
  function drawGuardianArena(){
    if(!guardianRun)return;
    const c=guardianPanel.querySelector("#atlasGuardianCanvas"),x=c.getContext("2d"),d=guardianDefs.find(v=>v.id===guardianRun.id),r=guardianRun,w=c.width,h=c.height,t=guardianTick*.016;
    const palettes={
      fairy:["#102d2b","#183d35","#9be6a0"],moon:["#17152f","#30204b","#c5b5ff"],abyss:["#082b3e","#075267","#79e8ed"],draconic:["#351a20","#622b22","#ffad72"],celestial:["#111b43","#34265c","#d4c3ff"]
    },key={fairywilds:"fairy",moonveil:"moon",abyssal:"abyss",draconic:"draconic",celestial:"celestial"}[r.id],pal=palettes[key];
    const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,pal[0]);bg.addColorStop(.62,pal[1]);bg.addColorStop(1,"#07121f");x.fillStyle=bg;x.fillRect(0,0,w,h);
    // Distant silhouettes and realm-specific atmosphere.
    for(let i=0;i<9;i++){const px=i*118-20,ph=55+(i*37%85);x.globalAlpha=.18;x.fillStyle=pal[2];x.beginPath();x.moveTo(px,h*.67);x.lineTo(px+35,h*.67-ph);x.lineTo(px+80,h*.67);x.closePath();x.fill();}x.globalAlpha=1;
    for(let i=0;i<95;i++){const px=(i*137+Math.sin(t*1.3+i)*13)%w,py=(i*71+t*(r.id==="abyssal"?-12:8)+h*4)%h;x.globalAlpha=.1+(Math.sin(t*2+i)*.08+.08);x.fillStyle=pal[2];x.beginPath();x.arc(px,py,1+i%3,0,Math.PI*2);x.fill();}x.globalAlpha=1;
    // Glowing arena floor and layered rune circles.
    const floor=x.createRadialGradient(w*.52,h*.79,8,w*.52,h*.79,310);floor.addColorStop(0,pal[2]+"55");floor.addColorStop(1,"rgba(2,8,20,0)");x.fillStyle=floor;x.fillRect(0,h*.43,w,h*.57);
    for(let i=0;i<4;i++){x.strokeStyle=pal[2];x.globalAlpha=.15-i*.025;x.lineWidth=i===0?3:1.4;x.beginPath();x.ellipse(w*.51,h*.81,145+i*36,25+i*7,0,0,Math.PI*2);x.stroke();}x.globalAlpha=1;
    // A unique silhouette for each realm guardian.
    const pulse=1+Math.sin(t*2.8)*.035,shake=r.impact>performance.now()?Math.sin(t*38)*5:0;
    x.save();x.translate(w*.69+shake,h*.48);x.scale(pulse,pulse);x.shadowColor=pal[2];x.shadowBlur=r.warning?42:24;
    const body=x.createRadialGradient(-18,-25,5,0,0,95);body.addColorStop(0,"#fff7df");body.addColorStop(.22,pal[2]);body.addColorStop(1,pal[0]);x.fillStyle=body;
    if(r.id==="fairywilds"){
      x.beginPath();x.moveTo(-52,55);x.quadraticCurveTo(-62,0,-28,-28);x.quadraticCurveTo(-10,-78,18,-28);x.quadraticCurveTo(65,-2,52,55);x.closePath();x.fill();
      for(let i=0;i<7;i++){const a=i*Math.PI*2/7;x.save();x.rotate(a);x.fillStyle="#c8ffb0";x.beginPath();x.ellipse(0,-68,16,38,0,0,Math.PI*2);x.fill();x.restore();}
      x.strokeStyle="#8a593f";x.lineWidth=9;x.beginPath();x.moveTo(-24,35);x.quadraticCurveTo(-48,68,-70,75);x.moveTo(22,35);x.quadraticCurveTo(45,68,68,75);x.stroke();
    }else if(r.id==="moonveil"){
      x.beginPath();x.arc(0,0,66,0,Math.PI*2);x.fill();x.fillStyle=pal[0];x.beginPath();x.arc(27,-19,58,0,Math.PI*2);x.fill();
      x.strokeStyle="#f3e6ff";x.lineWidth=5;x.beginPath();x.arc(0,0,82,-1.2,1.7);x.stroke();
      for(let i=0;i<5;i++){x.fillStyle="#d9c5ff";x.beginPath();x.arc(Math.cos(i*1.25)*88,Math.sin(i*1.25)*65,7,0,Math.PI*2);x.fill();}
    }else if(r.id==="abyssal"){
      x.beginPath();x.ellipse(0,-8,57,69,0,0,Math.PI*2);x.fill();
      for(let i=0;i<6;i++){x.strokeStyle="#a8fff3";x.lineWidth=8;x.beginPath();x.moveTo(-35+i*14,38);x.bezierCurveTo(-70+i*18,72,-65+i*18,96,-30+i*18,104);x.stroke();}
      x.fillStyle="#b9fff6";x.beginPath();x.moveTo(-48,-45);x.lineTo(-25,-95);x.lineTo(-8,-44);x.lineTo(15,-102);x.lineTo(35,-42);x.closePath();x.fill();
    }else if(r.id==="draconic"){
      x.beginPath();x.moveTo(-62,38);x.lineTo(-42,-25);x.lineTo(-93,-82);x.lineTo(-16,-55);x.lineTo(0,-100);x.lineTo(23,-54);x.lineTo(91,-85);x.lineTo(53,-20);x.lineTo(68,43);x.closePath();x.fill();
      x.fillStyle="#ffcf86";x.beginPath();x.moveTo(-30,-34);x.lineTo(-85,-91);x.lineTo(-12,-66);x.moveTo(30,-34);x.lineTo(85,-91);x.lineTo(12,-66);x.fill();
      x.strokeStyle="#ff8c56";x.lineWidth=12;x.beginPath();x.moveTo(0,42);x.quadraticCurveTo(72,84,96,36);x.stroke();
    }else{
      x.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,rr=i%2?39:91;x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}x.closePath();x.fill();
      x.strokeStyle="#fff0b8";x.lineWidth=4;x.beginPath();x.arc(0,0,105,t,-t+Math.PI*1.4);x.stroke();
      for(let i=0;i<4;i++){const a=t+i*Math.PI/2;x.fillStyle="#fff0b8";x.beginPath();x.arc(Math.cos(a)*108,Math.sin(a)*108,6,0,Math.PI*2);x.fill();}
    }
    x.shadowBlur=0;x.fillStyle="#fff8e7";x.beginPath();x.arc(-19,-8,6,0,Math.PI*2);x.arc(19,-8,6,0,Math.PI*2);x.fill();x.fillStyle="#1a1732";x.beginPath();x.arc(-19,-8,2.5,0,Math.PI*2);x.arc(19,-8,2.5,0,Math.PI*2);x.fill();x.restore();
    // Telegraph waves: each visible ring represents one dodge still required.
    if(r.warning){for(let i=0;i<r.comboRemaining;i++){const rr=80+(guardianTick*.7+i*48)%170;x.strokeStyle=pal[2];x.globalAlpha=.65-i*.12;x.lineWidth=4-i*.5;x.beginPath();x.ellipse(w*.69,h*.51,rr,rr*.42,0,0,Math.PI*2);x.stroke();}x.globalAlpha=1;}
    if(r.exposed){x.strokeStyle="#fff4a8";x.lineWidth=5;x.shadowColor="#fff4a8";x.shadowBlur=24;x.beginPath();x.arc(w*.69,h*.48,103+Math.sin(t*9)*8,0,Math.PI*2);x.stroke();x.shadowBlur=0;}
    // Traveler, cloak and active familiar light.
    const px=w*.27,py=h*.69+Math.sin(t*5)*3;x.fillStyle="rgba(0,0,0,.38)";x.beginPath();x.ellipse(px,py+15,28,8,0,0,Math.PI*2);x.fill();
    x.fillStyle="#7c6bc1";x.beginPath();x.moveTo(px-20,py+5);x.lineTo(px,py-32);x.lineTo(px+20,py+5);x.lineTo(px+12,py+17);x.lineTo(px-12,py+17);x.closePath();x.fill();
    x.fillStyle="#ffe5c4";x.beginPath();x.arc(px,py-31,11,0,Math.PI*2);x.fill();x.fillStyle="#d7c5ff";x.beginPath();x.arc(px,py-35,12,Math.PI,Math.PI*2);x.fill();
    if(r.shield){x.strokeStyle="#fff0a8";x.lineWidth=4;x.shadowColor="#fff0a8";x.shadowBlur=20;x.beginPath();x.arc(px,py-12,42,0,Math.PI*2);x.stroke();x.shadowBlur=0;}
    if(r.playerFlash>performance.now()){x.fillStyle="rgba(255,95,110,.22)";x.fillRect(0,0,w,h);}
    x.fillStyle="#fff";x.font="bold 16px system-ui";x.fillText(d.arena,24,30);x.fillStyle=pal[2];x.font="bold 12px system-ui";x.fillText(r.warning?d.attack+" · INCOMING":r.exposed?"WEAK POINT REVEALED · STRIKE":"THE GUARDIAN WATCHES",24,h-20);
  }
  function animateGuardianArena(ts){if(!guardianRun||guardianPanel.querySelector("#atlasGuardianBattle").hidden)return;guardianTick=ts||guardianTick+16;drawGuardianArena();guardianRaf=requestAnimationFrame(animateGuardianArena);}
  buildGuardianSanctum();

  // PHASE 9 · THE UNWRITTEN REACH — a quiet, room-by-room finale
  function sixthRealmState(){
    if(!save.sixthRealm||typeof save.sixthRealm!=="object")save.sixthRealm={stage:0,thresholdSolved:false,archiveSolved:false,bossDefeated:false,ending:null,secretFound:false,bossHp:100,hearts:4};
    return save.sixthRealm;
  }
  function allGuardiansDefeated(){return guardianDefs.every(d=>guardianSave()[d.id]&&guardianSave()[d.id].defeated);}
  function buildSixthRealm(){
    if(sixthRealmPanel)return;
    sixthRealmPanel=document.createElement("section");sixthRealmPanel.className="atlas-sixth-realm";
    sixthRealmPanel.innerHTML='<div class="atlas-sixth-head"><div><span class="atlas-kicker">THE LAST ATLAS MYSTERY · A QUIETER KIND OF WONDER</span><h3>✧ The Unwritten Reach</h3><p>A hidden world beyond the five realms. Its doors open only when every guardian has been defeated.</p></div><span class="atlas-sixth-lock" id="sixthRealmLock">SEALED · 0 / 5</span></div><div class="atlas-sixth-progress" id="sixthRealmProgress"><span class="is-current">01 · THRESHOLD</span><i></i><span>02 · ARCHIVE</span><i></i><span>03 · HEART</span></div><div class="atlas-sixth-landing" id="sixthRealmLanding"><div class="atlas-sixth-art" aria-hidden="true"><span class="sixth-orbit orbit-one"></span><span class="sixth-orbit orbit-two"></span><span class="sixth-core">✧</span><span class="sixth-star star-a">✦</span><span class="sixth-star star-b">✧</span><span class="sixth-star star-c">✦</span></div><div class="atlas-sixth-landing-copy"><strong id="sixthRealmLandingTitle">A world not written on any map</strong><p id="sixthRealmLandingText">Five guardian seals are needed to reveal the path. The journey unfolds one quiet chamber at a time.</p><button type="button" class="atlas-secondary" id="sixthRealmEnter" disabled>Await the five seals</button></div></div><div class="atlas-sixth-room" id="sixthRealmRoom" hidden></div><div class="atlas-sixth-ending" id="sixthRealmEnding" hidden></div>';
    guardianPanel.insertAdjacentElement("afterend",sixthRealmPanel);
    sixthRealmPanel.querySelector("#sixthRealmEnter").addEventListener("click",enterSixthRealm);
    renderSixthRealm();
  }
  function renderSixthRealm(){
    if(!sixthRealmPanel)return;
    const count=guardianDefs.filter(d=>guardianSave()[d.id]&&guardianSave()[d.id].defeated).length,unlocked=count===5,state=sixthRealmState();
    const lock=sixthRealmPanel.querySelector("#sixthRealmLock"),btn=sixthRealmPanel.querySelector("#sixthRealmEnter");
    lock.textContent=unlocked?"PATH REVEALED · 5 / 5": "SEALED · "+count+" / 5";
    lock.classList.toggle("is-open",unlocked);
    btn.disabled=!unlocked;btn.textContent=state.ending?"Journey completed ✧":state.stage>0?"Continue the journey":"Enter the Unwritten Reach";
    sixthRealmPanel.querySelector("#sixthRealmLandingTitle").textContent=state.ending?"The Atlas remembers your choice":"A world not written on any map";
    sixthRealmPanel.querySelector("#sixthRealmLandingText").textContent=state.ending?"Your ending is preserved. You may revisit the final chamber and reflect on the path you chose.":unlocked?"The five seals have fallen into place. Beyond the threshold, only one chamber will appear at a time.": "Five guardian seals are needed to reveal the path. The journey unfolds one quiet chamber at a time.";
    const stages=sixthRealmPanel.querySelectorAll("#sixthRealmProgress span");
    stages.forEach((el,i)=>{el.classList.toggle("is-done",state.stage>i);el.classList.toggle("is-current",state.stage===i);});
  }
  function enterSixthRealm(){
    if(!allGuardiansDefeated())return;
    const state=sixthRealmState();sixthRealmRun={archivePick:[]};
    sixthRealmPanel.querySelector("#sixthRealmLanding").hidden=true;
    sixthRealmPanel.querySelector("#sixthRealmRoom").hidden=false;
    renderSixthRoom();
    sixthRealmPanel.scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  function renderSixthRoom(){
    const state=sixthRealmState(),room=sixthRealmPanel.querySelector("#sixthRealmRoom");
    if(state.ending){renderSixthEnding();return;}
    if(state.stage===0){
      room.innerHTML='<div class="atlas-sixth-room-head"><small>CHAMBER ONE · THE SILENT THRESHOLD</small><h4>The door that remembers light</h4><p>Three lights appear in the dark. The inscription reads: “I am born in darkness, yet I help lost travelers find their way. I have no flame, but I shine.”</p></div><div class="atlas-sixth-riddle"><span>✧</span><span>☾</span><span>✦</span></div><div class="atlas-sixth-choices"><button data-sixth-answer="moon">☾ The Moon</button><button data-sixth-answer="star">✦ The Star</button><button data-sixth-answer="flame">♨ The Flame</button></div><p class="atlas-sixth-feedback" id="sixthFeedback" aria-live="polite">Choose the light that guides travelers across the night.</p>';
      room.querySelectorAll("[data-sixth-answer]").forEach(b=>b.addEventListener("click",()=>{
        const feedback=room.querySelector("#sixthFeedback");
        if(b.dataset.sixthAnswer==="star"){state.thresholdSolved=true;state.stage=1;persist();feedback.textContent="The star answers. A quiet corridor unfolds beyond the threshold.";setTimeout(()=>{if(sixthRealmRun)renderSixthRoom();},550);}
        else{feedback.textContent="The light dims, but the inscription remains. Read it once more and try again.";}
      }));
    }else if(state.stage===1){
      room.innerHTML='<div class="atlas-sixth-room-head"><small>CHAMBER TWO · THE ARCHIVE OF NAMES</small><h4>Restore the first promise</h4><p>A faded record describes the first circle of life: “The seed wakes the tide. The tide feeds the flame.” Select the three symbols in that order.</p></div><div class="atlas-sixth-sequence" id="sixthSequence"><span>?</span><span>?</span><span>?</span></div><div class="atlas-sixth-choices"><button data-sixth-glyph="leaf">❧ Seed</button><button data-sixth-glyph="wave">≈ Tide</button><button data-sixth-glyph="flame">♨ Flame</button></div><p class="atlas-sixth-feedback" id="sixthFeedback" aria-live="polite">Sequence: 0 / 3</p>';
      const picked=sixthRealmRun?.archivePick||[];const slots=room.querySelectorAll("#sixthSequence span");picked.forEach((v,i)=>{if(slots[i])slots[i].textContent=({leaf:"❧",wave:"≈",flame:"♨"})[v];});
      room.querySelectorAll("[data-sixth-glyph]").forEach(b=>b.addEventListener("click",()=>{
        const expected=["leaf","wave","flame"],pick=sixthRealmRun.archivePick;
        if(b.dataset.sixthGlyph!==expected[pick.length]){sixthRealmRun.archivePick=[];room.querySelector("#sixthFeedback").textContent="The memory slips away. The sequence has reset — follow the inscription.";renderSixthRoom();return;}
        pick.push(b.dataset.sixthGlyph);room.querySelectorAll("#sixthSequence span")[pick.length-1].textContent=({leaf:"❧",wave:"≈",flame:"♨"})[b.dataset.sixthGlyph];
        room.querySelector("#sixthFeedback").textContent="The archive remembers · "+pick.length+" / 3";
        if(pick.length===3){state.archiveSolved=true;state.stage=2;persist();room.querySelector("#sixthFeedback").textContent="The names return. The Heart Chamber opens.";setTimeout(()=>{if(sixthRealmRun)renderSixthRoom();},650);}
      }));
    }else if(state.stage===2){
      if(!state.bossHp)state.bossHp=100;if(!state.hearts)state.hearts=4;
      const phase=state.bossHp<=33?3:state.bossHp<=66?2:1;
      room.innerHTML='<div class="atlas-sixth-room-head"><small>CHAMBER THREE · THE HEART OF THE ATLAS</small><h4>The Keeper of the Unwritten</h4><p>The Atlas has no final owner. Its last keeper asks whether you can protect a world without possessing it.</p></div><div class="atlas-sixth-boss-art"><div class="sixth-boss-halo"></div><div class="sixth-boss-sigil">✧</div><span>THE UNWRITTEN KEEPER</span></div><div class="atlas-sixth-boss-bars"><label>KEEPER <b id="sixthBossHp">'+state.bossHp+' / 100</b><i><em id="sixthBossBar" style="width:'+state.bossHp+'%"></em></i></label><label>TRAVELER <b id="sixthPlayerHp">'+state.hearts+' / 4 hearts</b><i><em id="sixthPlayerBar" style="width:'+(state.hearts*25)+'%"></em></i></label></div><div class="atlas-sixth-boss-phase" id="sixthBossPhase">PHASE '+phase+' · '+(phase===1?"THE FIRST QUESTION":phase===2?"THE WORLD REMEMBERS":"THE LAST LIGHT")+'</div><p class="atlas-sixth-feedback" id="sixthBossFeedback">'+(state.bossWarning===false?"The Keeper is exposed. Strike now.":"The Keeper gathers a wave of forgotten stars. Dodge!")+'</p><div class="atlas-sixth-choices"><button data-sixth-boss="dodge">↗ Dodge</button><button data-sixth-boss="strike">⚔ Strike</button><button data-sixth-boss="familiar" '+(state.familiarUsed?"disabled":"")+'>'+(state.familiarUsed?"✦ Familiar used":"✦ Familiar ward")+'</button></div>';
      room.querySelectorAll("[data-sixth-boss]").forEach(b=>b.addEventListener("click",()=>sixthBossAction(b.dataset.sixthBoss)));
    }
    const back=document.createElement("button");back.type="button";back.className="atlas-secondary atlas-sixth-back";back.textContent="← Return to the Atlas";back.addEventListener("click",()=>{sixthRealmRun=null;room.hidden=true;sixthRealmPanel.querySelector("#sixthRealmLanding").hidden=false;renderSixthRealm();});room.appendChild(back);
  }
  function sixthBossAction(action){
    const state=sixthRealmState(),room=sixthRealmPanel.querySelector("#sixthRealmRoom"),feedback=room.querySelector("#sixthBossFeedback");
    if(action==="dodge"){
      if(state.bossWarning===false){feedback.textContent="The Keeper is already exposed. Strike before the light fades.";return;}
      state.bossWarning=false;feedback.textContent="Perfect dodge. The wave passes through the empty space you left behind. Strike!";
    }else if(action==="strike"){
      if(state.bossWarning===false){state.bossHp=Math.max(0,state.bossHp-(state.bossHp<=33?27:state.bossHp<=66?30:34));state.bossWarning=true;feedback.textContent="A clear strike lands. The chamber shifts as the Keeper prepares another wave.";}
      else{state.hearts=Math.max(0,state.hearts-1);feedback.textContent="The Keeper's shield turns your strike aside. You lose one heart. Wait for the attack tell and dodge.";}
    }else if(action==="familiar"){
      if(state.familiarUsed)return;state.familiarUsed=true;state.hearts=Math.min(4,state.hearts+1);state.bossWarning=false;feedback.textContent="Your familiar surrounds you with a protective glow and reveals the Keeper's weak point.";
    }
    if(state.bossHp<=0){
      state.bossDefeated=true;state.stage=3;persist();renderSixthEnding();return;
    }
    if(state.hearts<=0){
      state.hearts=4;state.bossHp=Math.min(100,state.bossHp+10);state.bossWarning=true;state.familiarUsed=false;
      feedback.textContent="The Keeper sends you back to the threshold of the Heart Chamber. Your progress is safe; the trial has reset gently.";
    }
    persist();renderSixthRoom();
  }
  function renderSixthEnding(){
    const state=sixthRealmState(),room=sixthRealmPanel.querySelector("#sixthRealmRoom"),ending=sixthRealmPanel.querySelector("#sixthRealmEnding");
    room.hidden=true;ending.hidden=false;
    if(state.ending){
      const titles={restore:"The Living Atlas",rewrite:"A Thousand New Paths",release:"The Open Sky"};
      const texts={restore:"You restore the Atlas as a living bridge. The five realms remain distinct, yet their paths are open to one another.",rewrite:"You rewrite the Atlas so every traveler can add a path of their own. The map will never be finished again.",release:"You release the Atlas from its keeper. The realms choose their own futures, connected by wonder rather than a single map."};
      ending.innerHTML='<div class="atlas-sixth-ending-mark">✧</div><small>YOUR ATLAS ENDING</small><h4>'+titles[state.ending]+'</h4><p>'+texts[state.ending]+'</p><button type="button" class="atlas-secondary" id="sixthEndingReturn">Return to the Atlas</button>';
      ending.querySelector("#sixthEndingReturn").addEventListener("click",()=>{ending.hidden=true;sixthRealmPanel.querySelector("#sixthRealmLanding").hidden=false;sixthRealmRun=null;renderSixthRealm();});
      return;
    }
    ending.innerHTML='<div class="atlas-sixth-ending-mark">✧</div><small>THE LAST CHOICE · THE ATLAS IS YOURS TO ANSWER</small><h4>What should become of the Atlas?</h4><p>The Keeper is defeated. You could preserve what exists, make room for new paths, or let every realm choose its own horizon. There is no wrong answer.</p><div class="atlas-sixth-ending-choices"><button data-sixth-ending="restore"><strong>Restore the Atlas</strong><span>Keep the five realms connected as a living bridge.</span></button><button data-sixth-ending="rewrite"><strong>Rewrite the Atlas</strong><span>Leave its pages open for journeys yet to come.</span></button><button data-sixth-ending="release"><strong>Release the Atlas</strong><span>Let every realm choose its own future.</span></button></div>';
    ending.querySelectorAll("[data-sixth-ending]").forEach(b=>b.addEventListener("click",()=>{state.ending=b.dataset.sixthEnding;state.stage=4;persist();renderSixthEnding();}));
  }
  buildSixthRealm();

  function travelerName() {
    const profile = document.getElementById("profileHeroName");
    return (profile && profile.textContent.trim()) || save.travelerName || "Wandering Traveler";
  }
  function showEntrance() {
    stopAtlasAnimationLoops();
    entrance.hidden = false; hub.hidden = true; save.lastScreen = "entrance"; persist();
  }
  function enterSanctuary() {
    entrance.hidden = true; hub.hidden = false; save.entered = true; save.lastScreen = "sanctuary";
    save.travelerName = travelerName(); persist();
    const name = $("atlasTravelerName"); if (name) name.textContent = save.travelerName;
    startGame();
    resumeGuardianAnimation();
  }
  function openAtlas() {
    overlay.hidden = false; document.body.classList.add("atlas-open"); document.documentElement.style.overflow = "hidden";
    if (save.entered && save.lastScreen === "sanctuary") enterSanctuary(); else showEntrance();
  }
  function closeAtlas() {
    stopAtlasAnimationLoops();
    if(realmMode){realmMode=false;realmTarget=null;if(realmScreen)realmScreen.hidden=true;}
    if(moonMode){moonMode=false;realmTarget=null;if(moonScreen)moonScreen.hidden=true;}
    if(abyssMode){abyssMode=false;abyssTarget=null;if(abyssScreen)abyssScreen.hidden=true;}
    if(dragonMode){dragonMode=false;dragonTarget=null;if(dragonScreen)dragonScreen.hidden=true;}
    if(celestialMode){celestialMode=false;celestialTarget=null;if(celestialScreen)celestialScreen.hidden=true;}
    keys.clear();
    [...hub.children].forEach(el=>{if(el!==realmScreen&&el!==moonScreen&&el!==abyssScreen&&el!==dragonScreen)el.hidden=false;});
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
      if (k === " " || k === "e" || k === "enter") { event.preventDefault(); if(realmMode)interactFairy();else if(moonMode)interactMoon();else if(abyssMode)interactAbyss();else if(dragonMode)interactDragon();else if(celestialMode)interactCelestial();else interact(); }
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
    {x:385,y:105,w:190,h:72}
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
      if(target){player.x=target.x;player.y=Math.min(520,target.y+62);save.player={...player};persist();interact();}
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
    ctx.save();ctx.shadowColor="#f4d89b";ctx.shadowBlur=22;ctx.fillStyle="#f8dca5";ctx.beginPath();ctx.arc(player.x,player.y,15,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#44345d";ctx.beginPath();ctx.arc(player.x,player.y,7,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.fillText("YOU",player.x,player.y-24);ctx.restore();drawFamiliarFollower(ctx,player.x,player.y,performance.now()/1000);
  }
  function loop(time) {
    if(!running)return;
    const dt=lastTime?Math.min(32,time-lastTime):16;lastTime=time;
    if(!overlay.hidden&&!hub.hidden){
      if(realmMode){fairyTick(dt);raf=requestAnimationFrame(loop);return;}
      if(moonMode){moonTick(dt);raf=requestAnimationFrame(loop);return;}
      if(abyssMode){abyssTick(dt);raf=requestAnimationFrame(loop);return;}
      if(dragonMode){dragonTick(dt);raf=requestAnimationFrame(loop);return;}
      if(celestialMode){celestialTick(dt);raf=requestAnimationFrame(loop);return;}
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

  /* FAIRYWILDS · first explorable realm */
  let realmMode=false, realmScreen=null, realmCanvas=null, realmCtx=null, realmPrompt=null, realmPanel=null, realmPlayer={x:480,y:470}, realmNearby=null, realmTarget=null;
  const fairyPoints=[
    {id:"petal1",kind:"petal",name:"Dewdrop Petal",x:170,y:145,emoji:"🌸",detail:"A tiny petal holds a perfect bead of morning dew. It glimmers as it joins your collection."},
    {id:"petal2",kind:"petal",name:"Sunbeam Petal",x:760,y:145,emoji:"🌼",detail:"Warm sunlight has settled into this golden petal. It feels pleasantly warm in your hand."},
    {id:"petal3",kind:"petal",name:"Moonlit Petal",x:165,y:390,emoji:"🪷",detail:"This pale petal only blooms beneath moonlight. A soft silver shimmer trails behind it."},
    {id:"petal4",kind:"petal",name:"Stardust Petal",x:790,y:390,emoji:"✨",detail:"A little star seems to have fallen into the grass. You carefully gather its sparkling petal."},
    {id:"petal5",kind:"petal",name:"Whisper Petal",x:480,y:250,emoji:"🍃",detail:"The petal whispers your name before dissolving into a gentle green glow."},
    {id:"oak",kind:"lore",name:"The Ancient Oak",x:300,y:185,emoji:"🌳",detail:"The oldest tree in the Fairywilds. Its roots remember the first Atlas Travelers, and its branches shelter generations of tiny spirits."},
    {id:"pond",kind:"lore",name:"Mirrorpond",x:665,y:300,emoji:"💧",detail:"The pond reflects not your face, but a possible future: a forest filled with awakened lights."},
    {id:"mushroom",kind:"lore",name:"The Lantern Mushrooms",x:300,y:455,emoji:"🍄",detail:"These mushrooms glow when someone kind walks nearby. Their light forms a tiny trail toward the heart of the forest."},
    {id:"gate",kind:"gate",name:"The Fairy Gate",x:480,y:85,emoji:"🧚",detail:"A delicate arch woven from living branches. Five luminous petals are needed to awaken the gateway."}
  ];
  const fairyTrees=[{x:70,y:65,r:47},{x:185,y:70,r:35},{x:365,y:70,r:38},{x:600,y:65,r:42},{x:790,y:65,r:42},{x:895,y:115,r:45},{x:70,y:265,r:42},{x:885,y:275,r:42},{x:80,y:485,r:48},{x:895,y:490,r:48},{x:385,y:365,r:35},{x:565,y:455,r:38}];
  const fairyRocks=[{x:430,y:180,w:85,h:42},{x:570,y:210,w:55,h:36},{x:120,y:300,w:52,h:35},{x:825,y:300,w:52,h:35}];
  function fairySave(){if(!save.fairywilds)save.fairywilds={x:480,y:470,discoveries:[],awakened:false};if(!Array.isArray(save.fairywilds.discoveries))save.fairywilds.discoveries=[];return save.fairywilds;}
  function buildFairywilds(){
    if(realmScreen)return;
    realmScreen=document.createElement("section");realmScreen.className="atlas-realm-screen";realmScreen.hidden=true;
    realmScreen.innerHTML='<div class="atlas-realm-top"><button type="button" class="atlas-secondary" id="fairyReturn">← Astral Sanctuary</button><div><span>REALM 01 · THE ENCHANTED FOREST</span><h2>🧚 The Fairywilds</h2><p>Where every leaf remembers a little magic.</p></div><span class="atlas-realm-progress" id="fairyProgress">0 / 5 petals</span></div><div class="atlas-realm-story"><strong>A whisper in the trees</strong><p>The forest gate has opened just enough to let you pass. Five luminous petals are scattered through the glade. Find them, meet the forest\'s quiet wonders, and awaken the Fairy Gate.</p></div><div class="atlas-realm-canvas-wrap"><canvas id="fairyCanvas" width="960" height="560" aria-label="Top-down explorable map of the Fairywilds forest"></canvas><div class="atlas-game-prompt" id="fairyPrompt">✦ Follow the fireflies</div></div><div class="atlas-game-bottom"><div class="atlas-dpad" aria-label="Fairywilds movement controls"><button type="button" data-fairy-dir="up">▲</button><div><button type="button" data-fairy-dir="left">◀</button><button type="button" data-fairy-dir="down">▼</button><button type="button" data-fairy-dir="right">▶</button></div></div><button class="atlas-interact" id="fairyInteract" type="button" disabled>✧ INTERACT</button><span class="atlas-control-hint">WASD / arrows · E to interact</span></div><div class="atlas-discovery-panel" id="fairyPanel" hidden><div><span class="atlas-panel-kicker">FAIRYWILDS FIELD JOURNAL</span><button type="button" id="fairyPanelClose" aria-label="Close discovery">✕</button></div><h3 id="fairyPanelTitle"></h3><p id="fairyPanelText"></p><small id="fairyPanelStatus"></small></div><div class="atlas-realm-footer"><span>✦ PETALS GATHERED: <b id="fairyPetalCount">0 / 5</b></span><span>YOUR PROGRESS SAVES AUTOMATICALLY</span></div>';
    hub.appendChild(realmScreen);
    realmCanvas=realmScreen.querySelector("#fairyCanvas");realmCtx=realmCanvas.getContext("2d");
    realmPrompt=realmScreen.querySelector("#fairyPrompt");realmPanel=realmScreen.querySelector("#fairyPanel");
    realmScreen.querySelector("#fairyReturn").addEventListener("click",closeFairywilds);
    realmScreen.querySelector("#fairyPanelClose").addEventListener("click",()=>realmPanel.hidden=true);
    realmScreen.querySelector("#fairyInteract").addEventListener("click",interactFairy);
    realmScreen.querySelectorAll("[data-fairy-dir]").forEach(btn=>{
      const dir=btn.dataset.fairyDir,down=e=>{e.preventDefault();keys.add("fairy-"+dir);},up=e=>{e.preventDefault();keys.delete("fairy-"+dir);};
      btn.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(t=>btn.addEventListener(t,up));
    });
    realmCanvas.addEventListener("pointerdown",e=>{
      const rect=realmCanvas.getBoundingClientRect(),x=(e.clientX-rect.left)*960/rect.width,y=(e.clientY-rect.top)*560/rect.height;
      const p=fairyPoints.filter(q=>Math.hypot(q.x-x,q.y-y)<48).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
      if(p){realmPlayer.x=p.x;realmPlayer.y=Math.min(520,p.y+48);realmTarget=null;interactFairy();}
      else realmTarget={x,y};
    });
  }
  function openFairywilds(){
    attachFamiliarAbility(realmScreen,realmPrompt,fairyPoints,"fairywilds",()=>realmPlayer);
    buildFairywilds();const progress=fairySave();
    realmPlayer={x:Math.max(28,Math.min(932,progress.x||480)),y:Math.max(30,Math.min(530,progress.y||470))};
    [...hub.children].forEach(el=>{if(el!==realmScreen)el.hidden=true;});
    realmScreen.hidden=false;realmMode=true;realmTarget=null;realmPanel.hidden=true;updateFairyProgress();drawFairywilds();
  }
  function closeFairywilds(){
    realmMode=false;realmTarget=null;keys.clear();if(realmScreen)realmScreen.hidden=true;
    [...hub.children].forEach(el=>{if(el!==realmScreen)el.hidden=false;});
    save.lastScreen="sanctuary";persist();
  }
  function updateFairyProgress(){
    const p=fairySave(),n=p.discoveries.filter(id=>id.startsWith("petal")).length;
    const a=realmScreen.querySelector("#fairyProgress"),b=realmScreen.querySelector("#fairyPetalCount");
    if(a)a.textContent=n+" / 5 petals";if(b)b.textContent=n+" / 5";
    const gate=fairyPoints.find(x=>x.id==="gate");if(gate)gate.detail=n===5?"All five petals answer the gate. The living branches unfold, revealing a path deeper into the Fairywilds.":"The Fairy Gate is still sleeping. Gather all five luminous petals to wake it.";
  }
  function fairyBlocked(x,y){
    if(x<24||x>936||y<24||y>536)return true;
    if(fairyTrees.some(t=>Math.hypot(x-t.x,y-t.y)<t.r*.68))return true;
    if(fairyRocks.some(r=>x>r.x-15&&x<r.x+r.w+15&&y>r.y-15&&y<r.y+r.h+15))return true;
    if(x>575&&x<755&&y>255&&y<345)return true;
    return false;
  }
  function fairyMove(dx,dy,dt){
    const speed=(performance.now()<familiarAbilityUntil?3.65:2.5)*dt/16,nx=realmPlayer.x+dx*speed,ny=realmPlayer.y+dy*speed;
    if(!fairyBlocked(nx,realmPlayer.y))realmPlayer.x=nx;
    if(!fairyBlocked(realmPlayer.x,ny))realmPlayer.y=ny;
    const p=fairySave();p.x=Math.round(realmPlayer.x);p.y=Math.round(realmPlayer.y);
  }
  function nearestFairyPoint(){
    let best=null,distance=66;
    fairyPoints.forEach(p=>{const d=Math.hypot(p.x-realmPlayer.x,p.y-realmPlayer.y);if(d<distance){best=p;distance=d;}});
    return best;
  }
  function interactFairy(){
    const p=nearestFairyPoint();
    if(!p){realmPrompt.textContent="✦ Wander closer to a glowing landmark";return;}
    const progress=fairySave(),already=progress.discoveries.includes(p.id);
    if(p.kind==="petal"&&!already){progress.discoveries.push(p.id);grantFamiliarBond(save.activeFamiliar,1,"Your companion celebrates the discovery! +1 Bond XP.");}
    if(p.kind==="lore"&&!already){progress.discoveries.push(p.id);grantFamiliarBond(save.activeFamiliar,1,"Your companion celebrates the discovery! +1 Bond XP.");}
    if(p.kind==="gate"&&progress.discoveries.filter(id=>id.startsWith("petal")).length===5)progress.awakened=true;
    updateFairyProgress();persist();
    realmScreen.querySelector("#fairyPanelTitle").textContent=p.emoji+" "+p.name;
    realmScreen.querySelector("#fairyPanelText").textContent=p.detail;
    realmScreen.querySelector("#fairyPanelStatus").textContent=p.kind==="petal"?(already?"✧ This petal is already in your pouch":"✦ LUMINOUS PETAL ADDED · "+progress.discoveries.filter(id=>id.startsWith("petal")).length+"/5"):p.kind==="gate"?(progress.awakened?"✦ THE FAIRY GATE HAS AWAKENED":"✧ GATE SEALED · "+(5-progress.discoveries.filter(id=>id.startsWith("petal")).length)+" petals remain"):(already?"✧ Added to your field journal":"✦ NEW FIELD JOURNAL ENTRY");
    realmPanel.hidden=false;drawFairywilds();
  }
  function drawFairywilds(){
    if(!realmCtx)return;const c=realmCtx,t=performance.now()/1000;
    const bg=c.createLinearGradient(0,0,960,560);bg.addColorStop(0,"#102f32");bg.addColorStop(.42,"#1e5948");bg.addColorStop(1,"#102d38");c.fillStyle=bg;c.fillRect(0,0,960,560);
    // Soft pools of woodland light and a fine, varied forest-floor texture.
    let glow=c.createRadialGradient(470,235,25,470,235,470);glow.addColorStop(0,"rgba(181,226,132,.25)");glow.addColorStop(1,"rgba(13,40,37,0)");c.fillStyle=glow;c.fillRect(0,0,960,560);
    for(let i=0;i<420;i++){const x=(i*157+((i*13)%31))%960,y=(i*97+((i*19)%23))%560;c.fillStyle=i%4===0?"rgba(235,239,165,.16)":i%3===0?"rgba(7,28,24,.2)":"rgba(199,238,169,.075)";c.beginPath();c.ellipse(x,y,1+(i%3),2+(i%4),i*.7,0,Math.PI*2);c.fill();}
    // Winding paths: dark earth edge, warm center, and scattered stepping stones.
    c.lineCap="round";c.lineJoin="round";c.strokeStyle="rgba(15,37,32,.48)";c.lineWidth=82;c.beginPath();c.moveTo(480,570);c.lineTo(480,300);c.lineTo(480,110);c.moveTo(480,300);c.lineTo(300,300);c.lineTo(300,185);c.moveTo(480,300);c.lineTo(790,300);c.lineTo(790,390);c.moveTo(480,390);c.lineTo(300,455);c.stroke();
    c.strokeStyle="#8a7950";c.lineWidth=65;c.beginPath();c.moveTo(480,570);c.lineTo(480,300);c.lineTo(480,110);c.moveTo(480,300);c.lineTo(300,300);c.lineTo(300,185);c.moveTo(480,300);c.lineTo(790,300);c.lineTo(790,390);c.moveTo(480,390);c.lineTo(300,455);c.stroke();
    c.strokeStyle="rgba(226,205,139,.48)";c.lineWidth=2;c.setLineDash([5,17]);c.stroke();c.setLineDash([]);
    for(let i=0;i<34;i++){const x=455+(i*31)%50,y=125+(i*67)%410;c.fillStyle="rgba(221,203,151,.24)";c.beginPath();c.ellipse(x,y,3,5,(i%5)*.3,0,Math.PI*2);c.fill();}
    // Mirrorpond has a shaded bank, deep water, luminous shallows and moving ripples.
    c.save();c.shadowColor="rgba(74,213,198,.45)";c.shadowBlur=24;c.fillStyle="#244b42";c.beginPath();c.ellipse(665,300,111,72,-.2,0,Math.PI*2);c.fill();c.restore();
    const water=c.createRadialGradient(642,280,8,665,300,112);water.addColorStop(0,"#9ad9bd");water.addColorStop(.38,"#398f83");water.addColorStop(1,"#174d52");c.fillStyle=water;c.beginPath();c.ellipse(665,300,99,61,-.2,0,Math.PI*2);c.fill();
    c.save();c.beginPath();c.ellipse(665,300,96,58,-.2,0,Math.PI*2);c.clip();
    for(let i=0;i<7;i++){const x=600+((i*41+t*10)%135),y=273+Math.sin(t*1.2+i)*24;c.strokeStyle="rgba(204,255,226,"+(.18+(i%3)*.09)+")";c.lineWidth=1.5;c.beginPath();c.ellipse(x,y,12+(i%3)*8,3+(i%2)*2,-.2,0,Math.PI*2);c.stroke();}
    c.fillStyle="rgba(231,255,212,.28)";c.beginPath();c.ellipse(640,280,25,5,-.35,0,Math.PI*2);c.fill();c.restore();
    // Stones use layered shading rather than flat circles.
    fairyRocks.forEach((r,i)=>{const x=r.x+r.w/2,y=r.y+r.h/2;c.save();c.shadowColor="rgba(0,0,0,.35)";c.shadowBlur=12;c.shadowOffsetY=7;const rg=c.createLinearGradient(x-r.w/2,y-r.h/2,x+r.w/2,y+r.h/2);rg.addColorStop(0,"#a0a88a");rg.addColorStop(.35,"#647b6c");rg.addColorStop(1,"#304d49");c.fillStyle=rg;c.beginPath();c.ellipse(x,y,r.w/2,r.h/2,0,0,Math.PI*2);c.fill();c.restore();c.fillStyle="rgba(218,238,185,.28)";c.beginPath();c.ellipse(x-r.w*.16,y-r.h*.18,r.w*.19,r.h*.13,-.3,0,Math.PI*2);c.fill();});
    // Layered canopies, visible trunks, highlights and moss give each tree depth.
    fairyTrees.forEach((tr,i)=>{const x=tr.x,y=tr.y,r=tr.r;c.save();c.fillStyle="rgba(5,24,22,.35)";c.beginPath();c.ellipse(x+5,y+r*.55,r*.8,r*.27,0,0,Math.PI*2);c.fill();const trunk=c.createLinearGradient(x-8,y,x+9,y+r);trunk.addColorStop(0,"#98765a");trunk.addColorStop(.5,"#604b3c");trunk.addColorStop(1,"#352f2a");c.fillStyle=trunk;c.fillRect(x-8,y+4,16,r*.9);c.strokeStyle="rgba(208,171,117,.35)";c.lineWidth=3;c.beginPath();c.moveTo(x,y+r*.25);c.lineTo(x-10,y+r*.62);c.moveTo(x+2,y+r*.42);c.lineTo(x+12,y+r*.7);c.stroke();
      const leaf=c.createRadialGradient(x-r*.3,y-r*.4,3,x,y,r*1.12);leaf.addColorStop(0,i%2?"#a6d58b":"#b8df91");leaf.addColorStop(.42,i%2?"#4e9a68":"#43865c");leaf.addColorStop(1,"#1e5749");c.shadowColor="rgba(111,220,139,.22)";c.shadowBlur=13;c.fillStyle=leaf;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.shadowBlur=0;
      for(let k=0;k<3;k++){const a=k*2.1+.5,px=x+Math.cos(a)*r*.48,py=y+Math.sin(a)*r*.42;c.fillStyle=k===1?"rgba(211,244,164,.24)":"rgba(174,226,150,.19)";c.beginPath();c.ellipse(px,py,r*.34,r*.2,a,0,Math.PI*2);c.fill();}c.restore();});
    // Ferns, tiny blossoms and mushrooms decorate the clearings.
    for(let i=0;i<28;i++){const x=(i*113+42)%930+15,y=(i*71+38)%520+20;c.save();c.translate(x,y);c.strokeStyle="rgba(129,196,127,.62)";c.lineWidth=2;c.beginPath();c.moveTo(0,8);c.quadraticCurveTo(-9,-3,-13,-12);c.moveTo(0,8);c.quadraticCurveTo(8,-5,13,-13);c.moveTo(0,8);c.quadraticCurveTo(0,-5,1,-17);c.stroke();c.fillStyle=i%2?"#b7d98b":"#e5d69b";c.beginPath();c.arc(-13,-12,3,0,Math.PI*2);c.arc(13,-13,3,0,Math.PI*2);c.arc(1,-17,3,0,Math.PI*2);c.fill();c.restore();}
    for(let i=0;i<9;i++){const x=105+i*91,y=510-(i%3)*19;c.fillStyle="#e4d9bd";c.fillRect(x-2,y,4,11);c.fillStyle=i%2?"#d98b83":"#d7b0d8";c.beginPath();c.arc(x,y,7,Math.PI,Math.PI*2);c.fill();c.fillStyle="rgba(255,242,208,.55)";c.beginPath();c.arc(x-2,y-3,2,0,Math.PI*2);c.fill();}
    const progress=fairySave();
    // Collectibles and lore markers glow softly, with a pulsing halo when approached.
    fairyPoints.forEach(p=>{const found=progress.discoveries.includes(p.id);if(found&&p.kind==="petal")return;const near=realmNearby&&realmNearby.id===p.id;const pulse=1+Math.sin(t*2.4+(p.x+p.y)*.01)*.08;c.save();c.translate(p.x,p.y);c.scale(pulse,pulse);c.shadowColor=p.kind==="gate"?"#d7b7ff":p.kind==="petal"?"#fff0a6":"#b6f4c4";c.shadowBlur=near?34:21;c.fillStyle=p.kind==="gate"?(progress.awakened?"#f0dcff":"#9278ad"):p.kind==="petal"?"#f7e9a9":"#a9e8b2";c.beginPath();c.arc(0,0,near?24:18,0,Math.PI*2);c.fill();c.shadowBlur=0;c.strokeStyle="rgba(255,255,235,.72)";c.lineWidth=2;c.beginPath();c.arc(0,0,near?28:22,0,Math.PI*2);c.stroke();c.font="23px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(p.emoji,0,0);c.fillStyle="#fff8dd";c.font="bold 14px sans-serif";c.shadowColor="#193b31";c.shadowBlur=5;c.fillText(p.name,0,35);c.restore();});
    // Fireflies drift through the glade; deterministic positions keep rendering light.
    for(let i=0;i<22;i++){const x=(i*137+Math.sin(t*.7+i)*18+960)%960,y=(i*83+Math.cos(t*.9+i)*13+560)%560;c.save();c.globalAlpha=.45+.4*(.5+.5*Math.sin(t*3+i));c.shadowColor="#eaff9b";c.shadowBlur=10;c.fillStyle="#efffae";c.beginPath();c.arc(x,y,1.5+(i%3)*.5,0,Math.PI*2);c.fill();c.restore();}
    // Traveler shadow and glowing, layered silhouette.
    c.save();c.fillStyle="rgba(5,24,25,.4)";c.beginPath();c.ellipse(realmPlayer.x,realmPlayer.y+11,13,6,0,0,Math.PI*2);c.fill();c.shadowColor="#fff0ad";c.shadowBlur=24;c.fillStyle="#fff0ad";c.beginPath();c.arc(realmPlayer.x,realmPlayer.y,14,0,Math.PI*2);c.fill();c.shadowBlur=0;c.fillStyle="#47775b";c.beginPath();c.arc(realmPlayer.x,realmPlayer.y,8,0,Math.PI*2);c.fill();c.fillStyle="#f8e8c1";c.beginPath();c.arc(realmPlayer.x,realmPlayer.y-2,4,0,Math.PI*2);c.fill();c.fillStyle="#fff";c.font="bold 12px sans-serif";c.textAlign="center";c.shadowColor="#18382f";c.shadowBlur=5;c.fillText("YOU",realmPlayer.x,realmPlayer.y-23);c.restore();drawFamiliarFollower(c,realmPlayer.x,realmPlayer.y,t);drawFamiliarGuide(c,realmPlayer.x,realmPlayer.y,t);drawFamiliarFollower(c,realmPlayer.x,realmPlayer.y,t);
    // Gentle vignette frames the scene like an illustrated storybook map.
    const vignette=c.createRadialGradient(480,280,220,480,280,610);vignette.addColorStop(0,"rgba(4,18,20,0)");vignette.addColorStop(1,"rgba(3,17,21,.43)");c.fillStyle=vignette;c.fillRect(0,0,960,560);
  }
  function fairyTick(dt){
    let dx=0,dy=0;
    if(keys.has("arrowup")||keys.has("w")||keys.has("fairy-up"))dy--;
    if(keys.has("arrowdown")||keys.has("s")||keys.has("fairy-down"))dy++;
    if(keys.has("arrowleft")||keys.has("a")||keys.has("fairy-left"))dx--;
    if(keys.has("arrowright")||keys.has("d")||keys.has("fairy-right"))dx++;
    if(dx&&dy){dx*=.707;dy*=.707;}
    if(dx||dy){realmTarget=null;fairyMove(dx,dy,dt);}
    else if(realmTarget){const dx2=realmTarget.x-realmPlayer.x,dy2=realmTarget.y-realmPlayer.y,d=Math.hypot(dx2,dy2);if(d>5)fairyMove(dx2/d,dy2/d,dt);else realmTarget=null;}
    realmNearby=nearestFairyPoint();
    realmPrompt.textContent=realmNearby?"✧ "+realmNearby.name+" · Tap INTERACT":"✦ Follow the fireflies";
    realmScreen.querySelector("#fairyInteract").disabled=!realmNearby;
    drawFairywilds();if(Math.floor(performance.now()/900)!==Math.floor((performance.now()-dt)/900))persist();
  }


  /* MOONVEIL KINGDOM · Realm 02 */
  let moonMode=false,moonScreen=null,moonCanvas=null,moonCtx=null,moonPrompt=null,moonPanel=null;
  const moonPoints=[
    {id:"seal1",kind:"seal",name:"Waning Moon Sigil",x:155,y:145,emoji:"🌘",detail:"A silver rune shaped like the fading moon. Its light is cool and quiet, as if it remembers a secret."},
    {id:"seal2",kind:"seal",name:"Crescent Moon Sigil",x:800,y:145,emoji:"🌙",detail:"A scale-shaped ember glows inside a volcanic geode. A faint rumble follows your touch."},
    {id:"seal3",kind:"seal",name:"Veiled Moon Sigil",x:155,y:420,emoji:"☾",detail:"A shard of fireglass flickers with a storm trapped inside. It crackles when you draw near."},
    {id:"seal4",kind:"seal",name:"Blood Moon Sigil",x:805,y:420,emoji:"🌑",detail:"A rare red shimmer glows inside this rune. Even the oldest witches speak of its power in whispers."},
    {id:"seal5",kind:"seal",name:"Eclipse Moon Sigil",x:480,y:285,emoji:"🌕",detail:"The final sigil completes the lunar sequence. Five lights now orbit your journal."},
    {id:"bell",kind:"lore",name:"The Bell Tower",x:300,y:180,emoji:"🔔",detail:"The bell rings only when the moon is hidden. Its sound travels through the kingdom as a warning that the veil is thinning."},
    {id:"archive",kind:"lore",name:"The Silver Archive",x:665,y:180,emoji:"📜",detail:"Witch-librarians once stored memories here in silver thread. One page writes your name, then fades before you can read the rest."},
    {id:"well",kind:"lore",name:"The Veilwell",x:300,y:455,emoji:"🪞",detail:"A still pool that reflects a sky from another hour. It is said to show the path your heart is afraid to take."},
    {id:"moonGate",kind:"gate",name:"The Moonveil Gate",x:480,y:85,emoji:"🌙",detail:"A towering arch of black stone and silver filigree. Five lunar sigils are needed to unseal its hidden stair."}
  ];
  const moonPillars=[{x:70,y:70,r:30},{x:890,y:70,r:30},{x:70,y:490,r:32},{x:890,y:490,r:32},{x:480,y:185,r:24},{x:480,y:410,r:24},{x:220,y:300,r:23},{x:740,y:300,r:23}];
  function moonSave(){if(!save.moonveil)save.moonveil={x:480,y:500,discoveries:[],awakened:false};if(!Array.isArray(save.moonveil.discoveries))save.moonveil.discoveries=[];return save.moonveil;}
  function buildMoonveil(){
    if(moonScreen)return;
    moonScreen=document.createElement("section");moonScreen.className="atlas-realm-screen atlas-moonveil-screen";moonScreen.hidden=true;
    moonScreen.innerHTML='<div class="atlas-realm-top"><button type="button" class="atlas-secondary" id="moonReturn">← Astral Sanctuary</button><div><span>REALM 02 · THE WITCHING KINGDOM</span><h2>🌙 The Moonveil Kingdom</h2><p>Where silver moonlight remembers every spell.</p></div><span class="atlas-realm-progress" id="moonProgress">0 / 5 sigils</span></div><div class="atlas-realm-story"><strong>The kingdom beneath the veil</strong><p>The old witches have sealed the moon gate. Five lunar sigils are scattered through the castle grounds. Explore the silent courtyard, uncover its forgotten places, and restore the moon\'s hidden sequence.</p></div><div class="atlas-realm-canvas-wrap"><canvas id="moonCanvas" width="960" height="560" aria-label="Top-down explorable map of the Moonveil Kingdom"></canvas><div class="atlas-game-prompt" id="moonPrompt">✦ Listen for the silver chimes</div></div><div class="atlas-game-bottom"><div class="atlas-dpad" aria-label="Moonveil movement controls"><button type="button" data-moon-dir="up">▲</button><div><button type="button" data-moon-dir="left">◀</button><button type="button" data-moon-dir="down">▼</button><button type="button" data-moon-dir="right">▶</button></div></div><button class="atlas-interact" id="moonInteract" type="button" disabled>✧ INTERACT</button><span class="atlas-control-hint">WASD / arrows · E to interact</span></div><div class="atlas-discovery-panel" id="moonPanel" hidden><div><span class="atlas-panel-kicker">MOONVEIL FIELD JOURNAL</span><button type="button" id="moonPanelClose" aria-label="Close discovery">✕</button></div><h3 id="moonPanelTitle"></h3><p id="moonPanelText"></p><small id="moonPanelStatus"></small></div><div class="atlas-realm-footer"><span>✦ LUNAR SIGILS: <b id="moonSigilCount">0 / 5</b></span><span>YOUR PROGRESS SAVES AUTOMATICALLY</span></div>';
    hub.appendChild(moonScreen);moonCanvas=moonScreen.querySelector("#moonCanvas");moonCtx=moonCanvas.getContext("2d");
    moonPrompt=moonScreen.querySelector("#moonPrompt");moonPanel=moonScreen.querySelector("#moonPanel");
    moonScreen.querySelector("#moonReturn").addEventListener("click",closeMoonveil);
    moonScreen.querySelector("#moonPanelClose").addEventListener("click",()=>moonPanel.hidden=true);
    moonScreen.querySelector("#moonInteract").addEventListener("click",interactMoon);
    moonScreen.querySelectorAll("[data-moon-dir]").forEach(btn=>{const dir=btn.dataset.moonDir,down=e=>{e.preventDefault();keys.add("moon-"+dir);},up=e=>{e.preventDefault();keys.delete("moon-"+dir);};btn.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(t=>btn.addEventListener(t,up));});
    moonCanvas.addEventListener("pointerdown",e=>{const r=moonCanvas.getBoundingClientRect(),x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*560/r.height;const p=moonPoints.filter(q=>Math.hypot(q.x-x,q.y-y)<50).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(p){realmPlayer.x=p.x;realmPlayer.y=Math.min(520,p.y+48);realmTarget=null;interactMoon();}else realmTarget={x,y};});
  }
  function openMoonveil(){
    attachFamiliarAbility(moonScreen,moonPrompt,moonPoints,"moonveil",()=>realmPlayer);
    buildMoonveil();const p=moonSave();realmPlayer={x:Math.max(28,Math.min(932,p.x||480)),y:Math.max(30,Math.min(530,p.y||500))};
    [...hub.children].forEach(el=>{if(el!==moonScreen)el.hidden=true;});moonScreen.hidden=false;moonMode=true;realmTarget=null;moonPanel.hidden=true;updateMoonProgress();drawMoonveil();
  }
  function closeMoonveil(){moonMode=false;realmTarget=null;keys.clear();if(moonScreen)moonScreen.hidden=true;[...hub.children].forEach(el=>{if(el!==moonScreen&&el!==abyssScreen)el.hidden=false;});save.lastScreen="sanctuary";persist();}
  function updateMoonProgress(){const p=moonSave(),n=p.discoveries.filter(id=>id.startsWith("seal")).length;const a=moonScreen.querySelector("#moonProgress"),b=moonScreen.querySelector("#moonSigilCount");if(a)a.textContent=n+" / 5 sigils";if(b)b.textContent=n+" / 5";const g=moonPoints.find(x=>x.id==="moonGate");if(g)g.detail=n===5?"All five lunar sigils resonate together. The silver arch unfolds, revealing a staircase beneath the kingdom.":"The Moonveil Gate remains sealed. Gather all five lunar sigils to reveal the hidden stair."; }
  function moonBlocked(x,y){if(x<24||x>936||y<24||y>536)return true;if(moonPillars.some(p=>Math.hypot(x-p.x,y-p.y)<p.r*.8))return true;if(x>390&&x<570&&y>125&&y<220)return true;if(x>575&&x<755&&y>245&&y<355)return true;return false;}
  function moonMove(dx,dy,dt){const speed=(performance.now()<familiarAbilityUntil?3.65:2.5)*dt/16,nx=realmPlayer.x+dx*speed,ny=realmPlayer.y+dy*speed;if(!moonBlocked(nx,realmPlayer.y))realmPlayer.x=nx;if(!moonBlocked(realmPlayer.x,ny))realmPlayer.y=ny;const p=moonSave();p.x=Math.round(realmPlayer.x);p.y=Math.round(realmPlayer.y);}
  function nearestMoonPoint(){let best=null,distance=68;moonPoints.forEach(p=>{const d=Math.hypot(p.x-realmPlayer.x,p.y-realmPlayer.y);if(d<distance){best=p;distance=d;}});return best;}
  function interactMoon(){const p=nearestMoonPoint();if(!p){moonPrompt.textContent="✦ Move closer to a moonlit landmark";return;}const s=moonSave(),already=s.discoveries.includes(p.id);if((p.kind==="seal"||p.kind==="lore")&&!already){s.discoveries.push(p.id);grantFamiliarBond(save.activeFamiliar,1,"Your companion celebrates the discovery! +1 Bond XP.");}if(p.kind==="gate"&&s.discoveries.filter(id=>id.startsWith("seal")).length===5)s.awakened=true;updateMoonProgress();persist();moonScreen.querySelector("#moonPanelTitle").textContent=p.emoji+" "+p.name;moonScreen.querySelector("#moonPanelText").textContent=p.detail;moonScreen.querySelector("#moonPanelStatus").textContent=p.kind==="seal"?(already?"✧ This sigil is already recorded":"✦ OCEAN PEARL RECORDED · "+s.discoveries.filter(id=>id.startsWith("seal")).length+"/5"):p.kind==="gate"?(s.awakened?"✦ THE TIDAL GATE HAS AWAKENED":"✧ GATE SEALED · "+(5-s.discoveries.filter(id=>id.startsWith("seal")).length)+" sigils remain"):(already?"✧ Already written in your field journal":"✦ NEW FIELD JOURNAL ENTRY");moonPanel.hidden=false;drawMoonveil();}
  function drawMoonveil(){
    if(!moonCtx)return;const c=moonCtx,t=performance.now()/1000;
    const bg=c.createLinearGradient(0,0,960,560);bg.addColorStop(0,"#11142f");bg.addColorStop(.5,"#29254f");bg.addColorStop(1,"#111b35");c.fillStyle=bg;c.fillRect(0,0,960,560);
    const haze=c.createRadialGradient(500,160,10,500,160,440);haze.addColorStop(0,"rgba(157,143,225,.22)");haze.addColorStop(1,"rgba(30,24,65,0)");c.fillStyle=haze;c.fillRect(0,0,960,560);
    for(let i=0;i<180;i++){const x=(i*173)%960,y=(i*97)%560;c.globalAlpha=.25+.55*(.5+.5*Math.sin(t*1.5+i));c.fillStyle=i%5===0?"#d8caff":"#fff3d3";c.beginPath();c.arc(x,y,i%7===0?2:1,0,Math.PI*2);c.fill();}c.globalAlpha=1;
    // Moonlit flagstones and silver inlaid paths.
    c.fillStyle="#343451";c.beginPath();c.moveTo(430,560);c.lineTo(430,300);c.lineTo(480,220);c.lineTo(530,300);c.lineTo(530,560);c.fill();
    c.strokeStyle="rgba(201,195,245,.25)";c.lineWidth=2;for(let y=260;y<560;y+=38){c.beginPath();c.moveTo(432,y);c.lineTo(528,y);c.stroke();}
    c.strokeStyle="#77739d";c.lineWidth=52;c.lineCap="round";c.beginPath();c.moveTo(480,560);c.lineTo(480,300);c.moveTo(480,300);c.lineTo(300,300);c.lineTo(300,180);c.moveTo(480,300);c.lineTo(665,300);c.lineTo(665,180);c.moveTo(480,300);c.lineTo(300,455);c.stroke();
    c.strokeStyle="rgba(213,208,255,.35)";c.lineWidth=2;c.setLineDash([4,13]);c.stroke();c.setLineDash([]);
    // Castle silhouette and high lancet windows.
    c.save();c.shadowColor="rgba(177,161,255,.45)";c.shadowBlur=24;c.fillStyle="#24213e";c.fillRect(385,82,190,115);c.fillRect(405,48,38,150);c.fillRect(517,48,38,150);c.fillRect(455,25,50,172);c.restore();
    for(let i=0;i<7;i++){const x=399+i*27;c.fillStyle=i%2?"#d5c3ff":"#b8c9f7";c.shadowColor="#b9a7ff";c.shadowBlur=12;c.beginPath();c.roundRect(x,112,9,30,5);c.fill();}c.shadowBlur=0;
    // A vast moon and its halo.
    const mg=c.createRadialGradient(145,115,5,145,115,110);mg.addColorStop(0,"rgba(246,241,255,.95)");mg.addColorStop(.35,"rgba(196,190,244,.35)");mg.addColorStop(1,"rgba(174,157,235,0)");c.fillStyle=mg;c.fillRect(20,0,250,240);c.fillStyle="#e6e1f7";c.beginPath();c.arc(145,115,43,0,Math.PI*2);c.fill();c.fillStyle="#c7c0df";c.beginPath();c.arc(130,102,7,0,Math.PI*2);c.arc(161,128,5,0,Math.PI*2);c.fill();
    // Reflecting veilwell and silver archive pools.
    const water=c.createRadialGradient(665,300,4,665,300,88);water.addColorStop(0,"#a9a2d5");water.addColorStop(.45,"#535b91");water.addColorStop(1,"#25294e");c.fillStyle=water;c.beginPath();c.ellipse(665,300,87,55,-.2,0,Math.PI*2);c.fill();for(let i=0;i<5;i++){c.strokeStyle="rgba(226,220,255,.42)";c.beginPath();c.ellipse(665,300,22+i*12,8+i*5,-.2,0,Math.PI*2);c.stroke();}
    // Pillars, witch-lanterns and engraved circles.
    moonPillars.forEach((p,i)=>{const g=c.createLinearGradient(p.x-p.r,p.y-p.r,p.x+p.r,p.y+p.r);g.addColorStop(0,"#aaa4c7");g.addColorStop(.4,"#5c587c");g.addColorStop(1,"#292941");c.fillStyle=g;c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*.72,0,0,Math.PI*2);c.fill();c.strokeStyle="rgba(224,216,255,.35)";c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y-3,p.r*.72,p.r*.5,0,0,Math.PI*2);c.stroke();c.fillStyle="#c8b9ff";c.shadowColor="#a99bff";c.shadowBlur=12;c.beginPath();c.arc(p.x,p.y-10,3+(i%3),0,Math.PI*2);c.fill();c.shadowBlur=0;});
    // Sigils and lore markers.
    const progress=moonSave();moonPoints.forEach(p=>{if(p.kind==="seal"&&progress.discoveries.includes(p.id))return;const near=moonNearby&&moonNearby.id===p.id,pulse=1+Math.sin(t*2.2+p.x*.02)*.09;c.save();c.translate(p.x,p.y);c.scale(pulse,pulse);c.shadowColor=p.kind==="gate"?"#e4d5ff":p.kind==="seal"?"#c8c1ff":"#b8e6ff";c.shadowBlur=near?35:21;c.fillStyle=p.kind==="gate"?(progress.awakened?"#e9d9ff":"#8177aa"):p.kind==="seal"?"#c8c5ee":"#b6cce8";c.beginPath();c.arc(0,0,near?23:17,0,Math.PI*2);c.fill();c.shadowBlur=0;c.strokeStyle="rgba(255,255,255,.75)";c.lineWidth=2;c.beginPath();c.arc(0,0,near?28:22,0,Math.PI*2);c.stroke();c.font="22px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(p.emoji,0,0);c.fillStyle="#f5efff";c.font="bold 13px sans-serif";c.shadowColor="#17152e";c.shadowBlur=5;c.fillText(p.name,0,34);c.restore();});
    // Drifting witch-lights.
    for(let i=0;i<18;i++){const x=(i*149+Math.sin(t*.6+i)*17+960)%960,y=(i*89+Math.cos(t*.8+i)*16+560)%560;c.globalAlpha=.45+.45*(.5+.5*Math.sin(t*2+i));c.fillStyle=i%2?"#d8c7ff":"#c7e6ff";c.shadowColor=c.fillStyle;c.shadowBlur=12;c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill();}c.globalAlpha=1;c.shadowBlur=0;
    c.save();c.fillStyle="rgba(4,5,20,.5)";c.beginPath();c.ellipse(realmPlayer.x,realmPlayer.y+11,13,6,0,0,Math.PI*2);c.fill();c.shadowColor="#e5dcff";c.shadowBlur=23;c.fillStyle="#e8e1ff";c.beginPath();c.arc(realmPlayer.x,realmPlayer.y,14,0,Math.PI*2);c.fill();c.shadowBlur=0;c.fillStyle="#45466e";c.beginPath();c.arc(realmPlayer.x,realmPlayer.y,8,0,Math.PI*2);c.fill();c.fillStyle="#fff";c.font="bold 12px sans-serif";c.textAlign="center";c.shadowColor="#17152e";c.shadowBlur=5;c.fillText("YOU",realmPlayer.x,realmPlayer.y-23);c.restore();
    const v=c.createRadialGradient(480,280,220,480,280,620);v.addColorStop(0,"rgba(4,5,20,0)");v.addColorStop(1,"rgba(4,5,20,.5)");c.fillStyle=v;c.fillRect(0,0,960,560);
  }
  function moonTick(dt){let dx=0,dy=0;if(keys.has("arrowup")||keys.has("w")||keys.has("moon-up"))dy--;if(keys.has("arrowdown")||keys.has("s")||keys.has("moon-down"))dy++;if(keys.has("arrowleft")||keys.has("a")||keys.has("moon-left"))dx--;if(keys.has("arrowright")||keys.has("d")||keys.has("moon-right"))dx++;if(dx&&dy){dx*=.707;dy*=.707;}if(dx||dy){realmTarget=null;moonMove(dx,dy,dt);}else if(realmTarget){const ax=realmTarget.x-realmPlayer.x,ay=realmTarget.y-realmPlayer.y,d=Math.hypot(ax,ay);if(d>5)moonMove(ax/d,ay/d,dt);else realmTarget=null;}moonNearby=nearestMoonPoint();moonPrompt.textContent=moonNearby?"✧ "+moonNearby.name+" · Tap INTERACT":"✦ Listen for the silver chimes";moonScreen.querySelector("#moonInteract").disabled=!moonNearby;drawMoonveil();if(Math.floor(performance.now()/900)!==Math.floor((performance.now()-dt)/900))persist();}
  let moonNearby=null;

  /* ABYSSAL KINGDOM · Realm 03 */
  let abyssMode=false,abyssScreen=null,abyssCanvas=null,abyssCtx=null,abyssPrompt=null,abyssPanel=null,abyssPlayer={x:480,y:500},abyssTarget=null;
  const abyssPoints=[
    {id:"pearl1",kind:"pearl",name:"Tideglass Pearl",x:155,y:145,emoji:"🫧",detail:"A pearl rune shaped like the fading abyss. Its light is cool and quiet, as if it remembers a secret."},
    {id:"pearl2",kind:"pearl",name:"Coralheart Pearl",x:800,y:145,emoji:"🪸",detail:"A crescent carved into the old stone. It hums when you hold your hand above it."},
    {id:"pearl3",kind:"pearl",name:"Abyssal Pearl",x:155,y:420,emoji:"🐚",detail:"A dark crescent surrounded by tiny stars. The veil magic is beginning to recognize you."},
    {id:"pearl4",kind:"pearl",name:"Trenchlight Pearl",x:805,y:420,emoji:"🪼",detail:"A rare red shimmer glows inside this rune. Even the oldest merfolk speak of its power in whispers."},
    {id:"pearl5",kind:"pearl",name:"Pearl of the Deep",x:480,y:285,emoji:"💠",detail:"The final pearl completes the ocean sequence. Five lights now orbit your journal."},
    {id:"bell",kind:"lore",name:"The Singing Reef",x:300,y:180,emoji:"🐬",detail:"The bell rings only when the abyss is hidden. Its sound travels through the kingdom as a warning that the veil is thinning."},
    {id:"archive",kind:"lore",name:"The Sunken Library",x:665,y:180,emoji:"📖",detail:"Witch-librarians once stored memories here in pearl thread. One page writes your name, then fades before you can read the rest."},
    {id:"well",kind:"lore",name:"The Bioluminescent Grotto",x:300,y:455,emoji:"🫧",detail:"A still pool that reflects a sky from another hour. It is said to show the path your heart is afraid to take."},
    {id:"abyssGate",kind:"gate",name:"The Tidal Gate",x:480,y:85,emoji:"🪸",detail:"A towering arch of black stone and pearl filigree. Five ocean pearls are needed to reveal its hidden passage."}
  ];
  const abyssCoral=[{x:70,y:70,r:30},{x:890,y:70,r:30},{x:70,y:490,r:32},{x:890,y:490,r:32},{x:480,y:185,r:24},{x:480,y:410,r:24},{x:220,y:300,r:23},{x:740,y:300,r:23}];
  function abyssSave(){if(!save.abyssal)save.abyssal={x:480,y:500,discoveries:[],awakened:false};if(!Array.isArray(save.abyssal.discoveries))save.abyssal.discoveries=[];return save.abyssal;}
  function buildAbyssal(){
    if(abyssScreen)return;
    abyssScreen=document.createElement("section");abyssScreen.className="atlas-realm-screen atlas-abyssal-screen";abyssScreen.hidden=true;
    abyssScreen.innerHTML='<div class="atlas-realm-top"><button type="button" class="atlas-secondary" id="abyssReturn">← Astral Sanctuary</button><div><span>REALM 03 · THE UNDERSEA KINGDOM</span><h2>🪸 The Abyssal Kingdom</h2><p>Where pearl abysslight remembers every spell.</p></div><span class="atlas-realm-progress" id="abyssProgress">0 / 5 pearls</span></div><div class="atlas-realm-story"><strong>The kingdom beneath the waves</strong><p>The old merfolk have pearled the abyss gate. Five ocean pearls are scattered through the reef palace grounds. Explore the silent coral gardens, uncover its forgotten places, and restore the abyss\'s hidden sequence.</p></div><div class="atlas-realm-canvas-wrap"><canvas id="abyssCanvas" width="960" height="560" aria-label="Top-down explorable map of the Abyssal Kingdom"></canvas><div class="atlas-game-prompt" id="abyssPrompt">✦ Listen for the pearl chimes</div></div><div class="atlas-game-bottom"><div class="atlas-dpad" aria-label="Abyssal movement controls"><button type="button" data-abyss-dir="up">▲</button><div><button type="button" data-abyss-dir="left">◀</button><button type="button" data-abyss-dir="down">▼</button><button type="button" data-abyss-dir="right">▶</button></div></div><button class="atlas-interact" id="abyssInteract" type="button" disabled>✧ INTERACT</button><span class="atlas-control-hint">WASD / arrows · E to interact</span></div><div class="atlas-discovery-panel" id="abyssPanel" hidden><div><span class="atlas-panel-kicker">ABYSSAL FIELD JOURNAL</span><button type="button" id="abyssPanelClose" aria-label="Close discovery">✕</button></div><h3 id="abyssPanelTitle"></h3><p id="abyssPanelText"></p><small id="abyssPanelStatus"></small></div><div class="atlas-realm-footer"><span>✦ OCEAN PEARLS: <b id="abyssPearlCount">0 / 5</b></span><span>YOUR PROGRESS SAVES AUTOMATICALLY</span></div>';
    hub.appendChild(abyssScreen);abyssCanvas=abyssScreen.querySelector("#abyssCanvas");abyssCtx=abyssCanvas.getContext("2d");
    abyssPrompt=abyssScreen.querySelector("#abyssPrompt");abyssPanel=abyssScreen.querySelector("#abyssPanel");
    abyssScreen.querySelector("#abyssReturn").addEventListener("click",closeAbyssal);
    abyssScreen.querySelector("#abyssPanelClose").addEventListener("click",()=>abyssPanel.hidden=true);
    abyssScreen.querySelector("#abyssInteract").addEventListener("click",interactAbyss);
    abyssScreen.querySelectorAll("[data-abyss-dir]").forEach(btn=>{const dir=btn.dataset.abyssDir,down=e=>{e.preventDefault();keys.add("abyss-"+dir);},up=e=>{e.preventDefault();keys.delete("abyss-"+dir);};btn.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(t=>btn.addEventListener(t,up));});
    abyssCanvas.addEventListener("pointerdown",e=>{const r=abyssCanvas.getBoundingClientRect(),x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*560/r.height;const p=abyssPoints.filter(q=>Math.hypot(q.x-x,q.y-y)<50).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(p){abyssPlayer.x=p.x;abyssPlayer.y=Math.min(520,p.y+48);abyssTarget=null;interactAbyss();}else abyssTarget={x,y};});
  }
  function openAbyssal(){
    attachFamiliarAbility(abyssScreen,abyssPrompt,abyssPoints,"abyssal",()=>abyssPlayer);
    buildAbyssal();const p=abyssSave();abyssPlayer={x:Math.max(28,Math.min(932,p.x||480)),y:Math.max(30,Math.min(530,p.y||500))};
    [...hub.children].forEach(el=>{if(el!==abyssScreen)el.hidden=true;});abyssScreen.hidden=false;abyssMode=true;abyssTarget=null;abyssPanel.hidden=true;updateAbyssProgress();drawAbyssal();
  }
  function closeAbyssal(){abyssMode=false;abyssTarget=null;keys.clear();if(abyssScreen)abyssScreen.hidden=true;[...hub.children].forEach(el=>{if(el!==abyssScreen)el.hidden=false;});save.lastScreen="sanctuary";persist();}
  function updateAbyssProgress(){const p=abyssSave(),n=p.discoveries.filter(id=>id.startsWith("pearl")).length;const a=abyssScreen.querySelector("#abyssProgress"),b=abyssScreen.querySelector("#abyssPearlCount");if(a)a.textContent=n+" / 5 pearls";if(b)b.textContent=n+" / 5";const g=abyssPoints.find(x=>x.id==="abyssGate");if(g)g.detail=n===5?"All five ocean pearls resonate together. The pearl arch unfolds, revealing a staircase beneath the kingdom.":"The Tidal Gate remains pearled. Gather all five ocean pearls to reveal the hidden stair."; }
  function abyssBlocked(x,y){if(x<24||x>936||y<24||y>536)return true;if(abyssCoral.some(p=>Math.hypot(x-p.x,y-p.y)<p.r*.8))return true;if(x>390&&x<570&&y>125&&y<220)return true;if(x>575&&x<755&&y>245&&y<355)return true;return false;}
  function abyssMove(dx,dy,dt){const speed=(performance.now()<familiarAbilityUntil?3.65:2.5)*dt/16,nx=abyssPlayer.x+dx*speed,ny=abyssPlayer.y+dy*speed;if(!abyssBlocked(nx,abyssPlayer.y))abyssPlayer.x=nx;if(!abyssBlocked(abyssPlayer.x,ny))abyssPlayer.y=ny;const p=abyssSave();p.x=Math.round(abyssPlayer.x);p.y=Math.round(abyssPlayer.y);}
  function nearestAbyssPoint(){let best=null,distance=68;abyssPoints.forEach(p=>{const d=Math.hypot(p.x-abyssPlayer.x,p.y-abyssPlayer.y);if(d<distance){best=p;distance=d;}});return best;}
  function interactAbyss(){const p=nearestAbyssPoint();if(!p){abyssPrompt.textContent="✦ Move closer to an underwater landmark";return;}const s=abyssSave(),already=s.discoveries.includes(p.id);if((p.kind==="pearl"||p.kind==="lore")&&!already){s.discoveries.push(p.id);grantFamiliarBond(save.activeFamiliar,1,"Your companion celebrates the discovery! +1 Bond XP.");}if(p.kind==="gate"&&s.discoveries.filter(id=>id.startsWith("pearl")).length===5)s.awakened=true;updateAbyssProgress();persist();abyssScreen.querySelector("#abyssPanelTitle").textContent=p.emoji+" "+p.name;abyssScreen.querySelector("#abyssPanelText").textContent=p.detail;abyssScreen.querySelector("#abyssPanelStatus").textContent=p.kind==="pearl"?(already?"✧ This pearl is already recorded":"✦ OCEAN PEARL RECORDED · "+s.discoveries.filter(id=>id.startsWith("pearl")).length+"/5"):p.kind==="gate"?(s.awakened?"✦ THE TIDAL GATE HAS AWAKENED":"✧ GATE SEALED · "+(5-s.discoveries.filter(id=>id.startsWith("pearl")).length)+" pearls remain"):(already?"✧ Already written in your field journal":"✦ NEW FIELD JOURNAL ENTRY");abyssPanel.hidden=false;drawAbyssal();}
  function drawAbyssal(){
    if(!abyssCtx)return;
    const c=abyssCtx,t=performance.now()/1000;
    const bg=c.createLinearGradient(0,0,0,560);
    bg.addColorStop(0,"#082d4b");bg.addColorStop(.48,"#087b91");bg.addColorStop(1,"#052b48");
    c.fillStyle=bg;c.fillRect(0,0,960,560);
    const sun=c.createRadialGradient(160,10,5,160,10,420);
    sun.addColorStop(0,"rgba(202,255,240,.4)");sun.addColorStop(1,"rgba(72,208,213,0)");
    c.fillStyle=sun;c.fillRect(0,0,520,430);
    for(let i=0;i<12;i++){
      const x=(i*91+Math.sin(t*.35+i)*22+960)%960;
      c.fillStyle="rgba(177,255,242,.07)";c.beginPath();c.moveTo(x,0);c.lineTo(x+20,0);c.lineTo(x+150,560);c.lineTo(x+90,560);c.fill();
    }
    c.fillStyle="#174e58";c.beginPath();c.moveTo(0,430);c.quadraticCurveTo(220,385,420,455);c.quadraticCurveTo(690,525,960,410);c.lineTo(960,560);c.lineTo(0,560);c.fill();
    c.strokeStyle="rgba(128,235,218,.36)";c.lineWidth=48;c.lineCap="round";c.beginPath();
    c.moveTo(480,560);c.bezierCurveTo(440,430,520,365,480,300);c.bezierCurveTo(390,240,280,300,300,180);
    c.moveTo(480,300);c.bezierCurveTo(600,250,700,340,665,180);c.stroke();
    c.strokeStyle="rgba(225,255,238,.3)";c.lineWidth=2;c.setLineDash([5,13]);c.stroke();c.setLineDash([]);
    c.save();c.shadowColor="rgba(79,224,220,.48)";c.shadowBlur=28;c.fillStyle="#123d58";c.beginPath();
    c.moveTo(360,185);c.lineTo(380,95);c.lineTo(410,150);c.lineTo(435,60);c.lineTo(470,145);c.lineTo(505,48);c.lineTo(535,145);c.lineTo(570,85);c.lineTo(600,185);c.closePath();c.fill();c.restore();
    for(let i=0;i<8;i++){const x=375+i*28;c.strokeStyle=i%2?"#63c9bd":"#b3e8d7";c.lineWidth=7;c.lineCap="round";c.beginPath();c.moveTo(x,178);c.quadraticCurveTo(x-24,125,x-8,86);c.moveTo(x,178);c.quadraticCurveTo(x+24,120,x+14,72);c.stroke();}
    const water=c.createRadialGradient(665,300,4,665,300,105);water.addColorStop(0,"#c3fff0");water.addColorStop(.35,"#37b8b4");water.addColorStop(1,"#07516d");
    c.fillStyle=water;c.beginPath();c.ellipse(665,300,102,67,-.2,0,Math.PI*2);c.fill();
    for(let i=0;i<6;i++){c.strokeStyle="rgba(211,255,244,.46)";c.lineWidth=2;c.beginPath();c.ellipse(665,300,24+i*14,10+i*7,-.2,0,Math.PI*2);c.stroke();}
    abyssCoral.forEach((p,i)=>{
      const g=c.createLinearGradient(p.x-p.r,p.y-p.r,p.x+p.r,p.y+p.r);
      g.addColorStop(0,"#f2c7b7");g.addColorStop(.45,"#c77e86");g.addColorStop(1,"#4b6474");
      c.fillStyle=g;c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*.72,0,0,Math.PI*2);c.fill();
      c.fillStyle="#b7fff0";c.shadowColor="#6ffff0";c.shadowBlur=14;c.beginPath();c.arc(p.x,p.y-12,3+(i%3),0,Math.PI*2);c.fill();c.shadowBlur=0;
    });
    for(let i=0;i<32;i++){
      const x=(i*83+Math.sin(t*.55+i)*19+960)%960,y=560-((t*19+i*37)%620);
      c.globalAlpha=.25+.45*(.5+.5*Math.sin(t*1.4+i));c.strokeStyle="#b9fff2";c.lineWidth=1.5;c.beginPath();c.arc(x,y,2+i%4,0,Math.PI*2);c.stroke();
    }
    c.globalAlpha=1;
    const progress=abyssSave();
    abyssPoints.forEach(p=>{
      if(p.kind==="pearl"&&progress.discoveries.includes(p.id))return;
      const near=abyssNearby&&abyssNearby.id===p.id,pulse=1+Math.sin(t*2.2+p.x*.02)*.09;
      c.save();c.translate(p.x,p.y);c.scale(pulse,pulse);
      c.shadowColor=p.kind==="gate"?"#e0fff7":p.kind==="pearl"?"#a5fff0":"#72dbe8";c.shadowBlur=near?36:22;
      c.fillStyle=p.kind==="gate"?(progress.awakened?"#effff5":"#398c9a"):p.kind==="pearl"?"#bafff1":"#7bdce1";
      c.beginPath();c.arc(0,0,near?23:17,0,Math.PI*2);c.fill();c.shadowBlur=0;
      c.strokeStyle="rgba(255,255,255,.8)";c.lineWidth=2;c.beginPath();c.arc(0,0,near?28:22,0,Math.PI*2);c.stroke();
      c.font="22px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(p.emoji,0,0);
      c.fillStyle="#e9fff7";c.font="bold 13px sans-serif";c.fillText(p.name,0,34);c.restore();
    });
    for(let i=0;i<24;i++){
      const x=(i*79+Math.sin(t*.45+i)*17+960)%960,y=(i*67+Math.cos(t*.7+i)*13+560)%560;
      c.globalAlpha=.3+.5*(.5+.5*Math.sin(t*2+i));c.fillStyle=i%2?"#d8fff4":"#8eeef2";c.shadowColor=c.fillStyle;c.shadowBlur=13;c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;c.shadowBlur=0;
    c.save();c.fillStyle="rgba(0,20,36,.42)";c.beginPath();c.ellipse(abyssPlayer.x,abyssPlayer.y+12,14,6,0,0,Math.PI*2);c.fill();
    c.shadowColor="#a6fff0";c.shadowBlur=25;c.fillStyle="#c5fff1";c.beginPath();c.arc(abyssPlayer.x,abyssPlayer.y,14,0,Math.PI*2);c.fill();
    c.shadowBlur=0;c.fillStyle="#17617a";c.beginPath();c.arc(abyssPlayer.x,abyssPlayer.y,8,0,Math.PI*2);c.fill();
    c.fillStyle="#fff";c.font="bold 12px sans-serif";c.textAlign="center";c.fillText("YOU",abyssPlayer.x,abyssPlayer.y-23);c.restore();drawFamiliarFollower(c,abyssPlayer.x,abyssPlayer.y,t);drawFamiliarGuide(c,abyssPlayer.x,abyssPlayer.y,t);
    const v=c.createRadialGradient(480,280,220,480,280,620);v.addColorStop(0,"rgba(0,20,38,0)");v.addColorStop(1,"rgba(0,20,38,.48)");c.fillStyle=v;c.fillRect(0,0,960,560);
  }
  function abyssTick(dt){let dx=0,dy=0;if(keys.has("arrowup")||keys.has("w")||keys.has("abyss-up"))dy--;if(keys.has("arrowdown")||keys.has("s")||keys.has("abyss-down"))dy++;if(keys.has("arrowleft")||keys.has("a")||keys.has("abyss-left"))dx--;if(keys.has("arrowright")||keys.has("d")||keys.has("abyss-right"))dx++;if(dx&&dy){dx*=.707;dy*=.707;}if(dx||dy){abyssTarget=null;abyssMove(dx,dy,dt);}else if(abyssTarget){const ax=abyssTarget.x-abyssPlayer.x,ay=abyssTarget.y-abyssPlayer.y,d=Math.hypot(ax,ay);if(d>5)abyssMove(ax/d,ay/d,dt);else abyssTarget=null;}abyssNearby=nearestAbyssPoint();abyssPrompt.textContent=abyssNearby?"✧ "+abyssNearby.name+" · Tap INTERACT":"✦ Listen for the pearl chimes";abyssScreen.querySelector("#abyssInteract").disabled=!abyssNearby;drawAbyssal();if(Math.floor(performance.now()/900)!==Math.floor((performance.now()-dt)/900))persist();}
  let abyssNearby=null;

  /* DRACONIC DOMINION · Realm 04 */
  let dragonMode=false,dragonScreen=null,dragonCanvas=null,dragonCtx=null,dragonPrompt=null,dragonPanel=null,dragonPlayer={x:480,y:500},dragonTarget=null;
  const dragonPoints=[
    {id:"ember1",kind:"ember",name:"Cinderheart Ember",x:155,y:145,emoji:"🔥",detail:"A living coal rests inside a black crystal. Its warmth answers the pulse of an ancient dragon."},
    {id:"ember2",kind:"ember",name:"Stormscale Ember",x:800,y:145,emoji:"🐲",detail:"A crescent carved into the old stone. It hums when you hold your hand above it."},
    {id:"ember3",kind:"ember",name:"Draconic Ember",x:155,y:420,emoji:"🛡️",detail:"A dark crescent surrounded by tiny stars. The veil magic is beginning to recognize you."},
    {id:"ember4",kind:"ember",name:"Frostfire Ember",x:805,y:420,emoji:"⚡",detail:"A blue-white flame burns without consuming its crystal. The oldest dragonkeepers call it a sign of balance."},
    {id:"ember5",kind:"ember",name:"Dragonheart Ember",x:480,y:285,emoji:"❤️‍🔥",detail:"The final ember completes the elemental crest. Five ancient lights now answer your call."},
    {id:"bell",kind:"lore",name:"The Wyrmwatch Spire",x:300,y:180,emoji:"🐉",detail:"A watchtower carved into the basalt cliffs. Dragon sentinels once watched the skies from its highest ledge."},
    {id:"archive",kind:"lore",name:"The Ember Archive",x:665,y:180,emoji:"📜",detail:"Dragon scribes etched the first elemental oaths into obsidian tablets. One inscription glows with a name not yet spoken."},
    {id:"well",kind:"lore",name:"The Molten Heart",x:300,y:455,emoji:"🔥",detail:"A living magma heart pulses beneath a clear shell of volcanic glass. Its rhythm matches the oldest dragon songs."},
    {id:"flameGate",kind:"gate",name:"The Dragonheart Gate",x:480,y:85,emoji:"🐲",detail:"A towering arch of black stone and ember filigree. Five elemental embers are needed to reveal its hidden passage."}
  ];
  const dragonRocks=[{x:70,y:70,r:30},{x:890,y:70,r:30},{x:70,y:490,r:32},{x:890,y:490,r:32},{x:480,y:185,r:24},{x:480,y:410,r:24},{x:220,y:300,r:23},{x:740,y:300,r:23}];
  function dragonSave(){if(!save.draconic)save.draconic={x:480,y:500,discoveries:[],awakened:false};if(!Array.isArray(save.draconic.discoveries))save.draconic.discoveries=[];return save.draconic;}
  function buildDraconic(){
    if(dragonScreen)return;
    dragonScreen=document.createElement("section");dragonScreen.className="atlas-realm-screen atlas-draconic-screen";dragonScreen.hidden=true;
    dragonScreen.innerHTML='<div class="atlas-realm-top"><button type="button" class="atlas-secondary" id="flameReturn">← Astral Sanctuary</button><div><span>REALM 04 · THE DRACONIC DOMINION</span><h2>🐲 The Draconic Dominion</h2><p>Where ancient fire and storm answer the call of dragons.</p></div><span class="atlas-realm-progress" id="flameProgress">0 / 5 embers</span></div><div class="atlas-realm-story"><strong>The dominion beyond the fire mountains</strong><p>The ancient dragon clans sealed the Dragonheart Gate. Five elemental embers lie scattered across the volcanic citadel. Explore the fire mountains, uncover the lost dragon lore, and awaken the elemental crest.</p></div><div class="atlas-realm-canvas-wrap"><canvas id="dragonCanvas" width="960" height="560" aria-label="Top-down explorable map of the Draconic Kingdom"></canvas><div class="atlas-game-prompt" id="dragonPrompt">✦ Listen for the ember chimes</div></div><div class="atlas-game-bottom"><div class="atlas-dpad" aria-label="Draconic movement controls"><button type="button" data-flame-dir="up">▲</button><div><button type="button" data-flame-dir="left">◀</button><button type="button" data-flame-dir="down">▼</button><button type="button" data-flame-dir="right">▶</button></div></div><button class="atlas-interact" id="flameInteract" type="button" disabled>✧ INTERACT</button><span class="atlas-control-hint">WASD / arrows · E to interact</span></div><div class="atlas-discovery-panel" id="dragonPanel" hidden><div><span class="atlas-panel-kicker">DRACONIC FIELD JOURNAL</span><button type="button" id="dragonPanelClose" aria-label="Close discovery">✕</button></div><h3 id="dragonPanelTitle"></h3><p id="dragonPanelText"></p><small id="dragonPanelStatus"></small></div><div class="atlas-realm-footer"><span>✦ ELEMENTAL EMBERS: <b id="flameEmberCount">0 / 5</b></span><span>YOUR PROGRESS SAVES AUTOMATICALLY</span></div>';
    hub.appendChild(dragonScreen);dragonCanvas=dragonScreen.querySelector("#dragonCanvas");dragonCtx=dragonCanvas.getContext("2d");
    dragonPrompt=dragonScreen.querySelector("#dragonPrompt");dragonPanel=dragonScreen.querySelector("#dragonPanel");
    dragonScreen.querySelector("#flameReturn").addEventListener("click",closeDraconic);
    dragonScreen.querySelector("#dragonPanelClose").addEventListener("click",()=>dragonPanel.hidden=true);
    dragonScreen.querySelector("#flameInteract").addEventListener("click",interactDragon);
    dragonScreen.querySelectorAll("[data-flame-dir]").forEach(btn=>{const dir=btn.dataset.flameDir,down=e=>{e.preventDefault();keys.add("flame-"+dir);},up=e=>{e.preventDefault();keys.delete("flame-"+dir);};btn.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(t=>btn.addEventListener(t,up));});
    dragonCanvas.addEventListener("pointerdown",e=>{const r=dragonCanvas.getBoundingClientRect(),x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*560/r.height;const p=dragonPoints.filter(q=>Math.hypot(q.x-x,q.y-y)<50).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(p){dragonPlayer.x=p.x;dragonPlayer.y=Math.min(520,p.y+48);dragonTarget=null;interactDragon();}else dragonTarget={x,y};});
  }
  function openDraconic(){
    attachFamiliarAbility(dragonScreen,dragonPrompt,dragonPoints,"draconic",()=>dragonPlayer);
    buildDraconic();const p=dragonSave();dragonPlayer={x:Math.max(28,Math.min(932,p.x||480)),y:Math.max(30,Math.min(530,p.y||500))};
    [...hub.children].forEach(el=>{if(el!==dragonScreen)el.hidden=true;});dragonScreen.hidden=false;dragonMode=true;dragonTarget=null;dragonPanel.hidden=true;updateDragonProgress();drawDraconic();
  }
  function closeDraconic(){dragonMode=false;dragonTarget=null;keys.clear();if(dragonScreen)dragonScreen.hidden=true;[...hub.children].forEach(el=>{if(el!==dragonScreen)el.hidden=false;});save.lastScreen="sanctuary";persist();}
  function updateDragonProgress(){const p=dragonSave(),n=p.discoveries.filter(id=>id.startsWith("ember")).length;const a=dragonScreen.querySelector("#flameProgress"),b=dragonScreen.querySelector("#flameEmberCount");if(a)a.textContent=n+" / 5 embers";if(b)b.textContent=n+" / 5";const g=dragonPoints.find(x=>x.id==="flameGate");if(g)g.detail=n===5?"All five elemental embers resonate together. The Dragonheart Gate unfolds, revealing the ancient dragon sanctuary.":"The Dragonheart Gate remains sealed. Gather all five elemental embers to awaken the ancient passage."; }
  function dragonBlocked(x,y){if(x<24||x>936||y<24||y>536)return true;if(dragonRocks.some(p=>Math.hypot(x-p.x,y-p.y)<p.r*.8))return true;if(x>390&&x<570&&y>125&&y<220)return true;if(x>575&&x<755&&y>245&&y<355)return true;return false;}
  function dragonMove(dx,dy,dt){const speed=(performance.now()<familiarAbilityUntil?3.65:2.5)*dt/16,nx=dragonPlayer.x+dx*speed,ny=dragonPlayer.y+dy*speed;if(!dragonBlocked(nx,dragonPlayer.y))dragonPlayer.x=nx;if(!dragonBlocked(dragonPlayer.x,ny))dragonPlayer.y=ny;const p=dragonSave();p.x=Math.round(dragonPlayer.x);p.y=Math.round(dragonPlayer.y);}
  function nearestDragonPoint(){let best=null,distance=68;dragonPoints.forEach(p=>{const d=Math.hypot(p.x-dragonPlayer.x,p.y-dragonPlayer.y);if(d<distance){best=p;distance=d;}});return best;}
  function interactDragon(){const p=nearestDragonPoint();if(!p){dragonPrompt.textContent="✦ Move closer to an mountain landmark";return;}const s=dragonSave(),already=s.discoveries.includes(p.id);if((p.kind==="ember"||p.kind==="lore")&&!already){s.discoveries.push(p.id);grantFamiliarBond(save.activeFamiliar,1,"Your companion celebrates the discovery! +1 Bond XP.");}if(p.kind==="gate"&&s.discoveries.filter(id=>id.startsWith("ember")).length===5)s.awakened=true;updateDragonProgress();persist();dragonScreen.querySelector("#dragonPanelTitle").textContent=p.emoji+" "+p.name;dragonScreen.querySelector("#dragonPanelText").textContent=p.detail;dragonScreen.querySelector("#dragonPanelStatus").textContent=p.kind==="ember"?(already?"✧ This ember is already recorded":"✦ OCEAN PEARL RECORDED · "+s.discoveries.filter(id=>id.startsWith("ember")).length+"/5"):p.kind==="gate"?(s.awakened?"✦ THE TIDAL GATE HAS AWAKENED":"✧ GATE SEALED · "+(5-s.discoveries.filter(id=>id.startsWith("ember")).length)+" embers remain"):(already?"✧ Already written in your field journal":"✦ NEW FIELD JOURNAL ENTRY");dragonPanel.hidden=false;drawDraconic();}
  function drawDraconic(){
    if(!dragonCtx)return;const c=dragonCtx,t=performance.now()/1000;
    const sky=c.createLinearGradient(0,0,0,560);sky.addColorStop(0,"#21172b");sky.addColorStop(.5,"#713b35");sky.addColorStop(1,"#211c28");c.fillStyle=sky;c.fillRect(0,0,960,560);
    const glow=c.createRadialGradient(480,320,8,480,320,390);glow.addColorStop(0,"rgba(255,151,68,.35)");glow.addColorStop(1,"rgba(255,90,40,0)");c.fillStyle=glow;c.fillRect(0,0,960,560);
    for(let i=0;i<10;i++){const x=i*112+Math.sin(t*.22+i)*18;c.fillStyle="rgba(255,173,100,.12)";c.beginPath();c.moveTo(x,0);c.lineTo(x+70,0);c.lineTo(x+20,330);c.lineTo(x-40,330);c.fill();}
    c.fillStyle="#201c29";c.beginPath();c.moveTo(0,250);c.lineTo(130,95);c.lineTo(215,205);c.lineTo(330,65);c.lineTo(450,220);c.lineTo(575,72);c.lineTo(700,210);c.lineTo(825,88);c.lineTo(960,250);c.lineTo(960,560);c.lineTo(0,560);c.fill();
    c.fillStyle="#3c3035";c.beginPath();c.moveTo(0,450);c.quadraticCurveTo(220,380,420,470);c.quadraticCurveTo(690,520,960,420);c.lineTo(960,560);c.lineTo(0,560);c.fill();
    c.strokeStyle="rgba(255,151,82,.38)";c.lineWidth=42;c.lineCap="round";c.beginPath();c.moveTo(480,560);c.bezierCurveTo(400,450,560,390,480,300);c.bezierCurveTo(390,235,300,300,300,180);c.moveTo(480,300);c.bezierCurveTo(600,250,690,320,665,180);c.stroke();
    c.strokeStyle="rgba(255,207,143,.42)";c.lineWidth=3;c.setLineDash([8,12]);c.stroke();c.setLineDash([]);
    // Dragon citadel and horned towers.
    c.save();c.shadowColor="#ff874c";c.shadowBlur=30;c.fillStyle="#30232e";c.beginPath();c.moveTo(355,190);c.lineTo(375,105);c.lineTo(410,145);c.lineTo(430,65);c.lineTo(465,145);c.lineTo(500,45);c.lineTo(535,145);c.lineTo(570,75);c.lineTo(600,190);c.closePath();c.fill();c.restore();
    for(let i=0;i<5;i++){const x=390+i*45;c.fillStyle="#e67b4d";c.fillRect(x,155,13,34);c.fillStyle="#ffce8c";c.fillRect(x+4,163,4,17);}
    // Molten pools and glowing lava seams.
    for(let i=0;i<5;i++){const x=130+i*175,y=390+(i%2)*54;const g=c.createRadialGradient(x,y,2,x,y,45);g.addColorStop(0,"#fff0a2");g.addColorStop(.35,"#ff9a45");g.addColorStop(1,"rgba(132,38,35,0)");c.fillStyle=g;c.beginPath();c.ellipse(x,y,48,22,0,0,Math.PI*2);c.fill();}
    // Obsidian boulders and ember-lit crystals.
    dragonRocks.forEach((p,i)=>{const g=c.createLinearGradient(p.x-p.r,p.y-p.r,p.x+p.r,p.y+p.r);g.addColorStop(0,"#8c6860");g.addColorStop(.5,"#453440");g.addColorStop(1,"#211f2c");c.fillStyle=g;c.beginPath();c.moveTo(p.x-p.r,p.y+p.r*.5);c.lineTo(p.x-p.r*.6,p.y-p.r*.7);c.lineTo(p.x+p.r*.1,p.y-p.r);c.lineTo(p.x+p.r,p.y-p.r*.2);c.lineTo(p.x+p.r*.7,p.y+p.r);c.closePath();c.fill();c.fillStyle="#ffbd71";c.shadowColor="#ff763f";c.shadowBlur=15;c.beginPath();c.arc(p.x,p.y-p.r*.35,3+i%3,0,Math.PI*2);c.fill();c.shadowBlur=0;});
    for(let i=0;i<36;i++){const x=(i*79+Math.sin(t*.5+i)*18+960)%960,y=560-((t*23+i*43)%620);c.globalAlpha=.2+.6*(.5+.5*Math.sin(t*1.6+i));c.fillStyle=i%3?"#ffb46c":"#fff0a2";c.shadowColor="#ff8c4b";c.shadowBlur=12;c.beginPath();c.arc(x,y,1.5+i%3,0,Math.PI*2);c.fill();}
    c.globalAlpha=1;c.shadowBlur=0;
    const progress=dragonSave();dragonPoints.forEach(p=>{if(p.kind==="ember"&&progress.discoveries.includes(p.id))return;const near=dragonNearby&&dragonNearby.id===p.id,pulse=1+Math.sin(t*2+p.x*.02)*.1;c.save();c.translate(p.x,p.y);c.scale(pulse,pulse);c.shadowColor=p.kind==="gate"?"#ffe9a7":"#ff9a53";c.shadowBlur=near?38:23;c.fillStyle=p.kind==="gate"?(progress.awakened?"#fff1bf":"#8e5148"):p.kind==="ember"?"#ffbc72":"#e6a16a";c.beginPath();c.arc(0,0,near?23:17,0,Math.PI*2);c.fill();c.shadowBlur=0;c.strokeStyle="rgba(255,236,198,.85)";c.lineWidth=2;c.beginPath();c.arc(0,0,near?28:22,0,Math.PI*2);c.stroke();c.font="22px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(p.emoji,0,0);c.fillStyle="#fff1d9";c.font="bold 13px sans-serif";c.fillText(p.name,0,34);c.restore();});
    c.save();c.fillStyle="rgba(0,0,0,.42)";c.beginPath();c.ellipse(dragonPlayer.x,dragonPlayer.y+12,14,6,0,0,Math.PI*2);c.fill();c.shadowColor="#ffc17c";c.shadowBlur=26;c.fillStyle="#ffe0ad";c.beginPath();c.arc(dragonPlayer.x,dragonPlayer.y,14,0,Math.PI*2);c.fill();c.shadowBlur=0;c.fillStyle="#8d493c";c.beginPath();c.arc(dragonPlayer.x,dragonPlayer.y,8,0,Math.PI*2);c.fill();c.fillStyle="#fff";c.font="bold 12px sans-serif";c.textAlign="center";c.fillText("YOU",dragonPlayer.x,dragonPlayer.y-23);c.restore();drawFamiliarFollower(c,dragonPlayer.x,dragonPlayer.y,t);drawFamiliarGuide(c,dragonPlayer.x,dragonPlayer.y,t);
    const v=c.createRadialGradient(480,280,220,480,280,620);v.addColorStop(0,"rgba(20,8,20,0)");v.addColorStop(1,"rgba(20,8,20,.5)");c.fillStyle=v;c.fillRect(0,0,960,560);
  }
  function dragonTick(dt){let dx=0,dy=0;if(keys.has("arrowup")||keys.has("w")||keys.has("flame-up"))dy--;if(keys.has("arrowdown")||keys.has("s")||keys.has("flame-down"))dy++;if(keys.has("arrowleft")||keys.has("a")||keys.has("flame-left"))dx--;if(keys.has("arrowright")||keys.has("d")||keys.has("flame-right"))dx++;if(dx&&dy){dx*=.707;dy*=.707;}if(dx||dy){dragonTarget=null;dragonMove(dx,dy,dt);}else if(dragonTarget){const ax=dragonTarget.x-dragonPlayer.x,ay=dragonTarget.y-dragonPlayer.y,d=Math.hypot(ax,ay);if(d>5)dragonMove(ax/d,ay/d,dt);else dragonTarget=null;}dragonNearby=nearestDragonPoint();dragonPrompt.textContent=dragonNearby?"✧ "+dragonNearby.name+" · Tap INTERACT":"✦ Listen for the ember chimes";dragonScreen.querySelector("#flameInteract").disabled=!dragonNearby;drawDraconic();if(Math.floor(performance.now()/900)!==Math.floor((performance.now()-dt)/900))persist();}
  let dragonNearby=null;


  /* CELESTIAL EXPANSE · Realm 05, the final Atlas realm */
  let celestialMode=false,celestialScreen=null,celestialCanvas=null,celestialCtx=null,celestialPrompt=null,celestialPanel=null,celestialPlayer={x:480,y:510},celestialTarget=null,celestialNearby=null;
  const celestialPoints=[
    {id:"star1",kind:"star",name:"The First Starlight",x:150,y:145,emoji:"✦",detail:"A bright fragment of the first star rests in your palm. It remembers the moment the night sky learned to shine."},
    {id:"star2",kind:"star",name:"The Nebula Shard",x:810,y:145,emoji:"💠",detail:"A prism of violet and rose light, condensed from a distant nebula. Colors shift inside it like a tiny living universe."},
    {id:"star3",kind:"star",name:"The Comet's Wish",x:150,y:420,emoji:"☄️",detail:"A trail of silver dust curls around this fragment. Somewhere, a forgotten wish is still traveling between stars."},
    {id:"star4",kind:"star",name:"The Lunar Spark",x:810,y:420,emoji:"🌙",detail:"A cool, pearl-white spark gathered from the edge of a quiet moon. It glows softly against your fingertips."},
    {id:"star5",kind:"star",name:"The Heart of the Cosmos",x:480,y:285,emoji:"🌟",detail:"The fifth fragment joins the others. The constellation above the temple completes itself, and the whole expanse seems to breathe."},
    {id:"observatory",kind:"lore",name:"The Starwatch Observatory",x:300,y:180,emoji:"🔭",detail:"An ancient observatory suspended above the clouds. Its brass telescope once mapped paths between worlds, not merely stars."},
    {id:"archive",kind:"lore",name:"The Constellation Archive",x:660,y:180,emoji:"📖",detail:"A library of living star maps. Each constellation is a story written by travelers who chose wonder over certainty."},
    {id:"sanctum",kind:"lore",name:"The Quiet of the Void",x:300,y:455,emoji:"🪐",detail:"A still pool of cosmic light. Here, even distant galaxies seem close enough to hear, and silence becomes a kind of answer."},
    {id:"gate",kind:"gate",name:"The Astral Crown Gate",x:480,y:85,emoji:"👑",detail:"The final gateway of the Enchanted Atlas. Five star fragments are needed to restore the crown constellation and reveal what lies beyond."}
  ];
  function celestialSave(){if(!save.celestial)save.celestial={x:480,y:510,discoveries:[],awakened:false};if(!Array.isArray(save.celestial.discoveries))save.celestial.discoveries=[];return save.celestial;}
  function buildCelestial(){
    if(celestialScreen)return;
    celestialScreen=document.createElement("section");celestialScreen.className="atlas-realm-screen atlas-celestial-screen";celestialScreen.hidden=true;
    celestialScreen.innerHTML='<div class="atlas-realm-top"><button type="button" class="atlas-secondary" id="celestialReturn">← Astral Sanctuary</button><div><span>REALM 05 · THE FINAL REALM</span><h2>🌌 The Celestial Expanse</h2><p>Where the stars remember every world and every traveler.</p></div><span class="atlas-realm-progress" id="celestialProgress">0 / 5 stars</span></div><div class="atlas-realm-story"><strong>The last map beyond the known sky</strong><p>At the edge of the Atlas, floating observatories drift between constellations and rivers of nebula light. Find five lost star fragments, uncover the keepers’ stories, and awaken the Astral Crown Gate. The final secret is waiting among the stars.</p></div><div class="atlas-realm-canvas-wrap"><canvas id="celestialCanvas" width="960" height="560" aria-label="Top-down explorable map of the Celestial Expanse"></canvas><div class="atlas-game-prompt" id="celestialPrompt">✦ Follow the constellation bridges</div></div><div class="atlas-game-bottom"><div class="atlas-dpad" aria-label="Celestial movement controls"><button type="button" data-celestial-dir="up">▲</button><div><button type="button" data-celestial-dir="left">◀</button><button type="button" data-celestial-dir="down">▼</button><button type="button" data-celestial-dir="right">▶</button></div></div><button class="atlas-interact" id="celestialInteract" type="button" disabled>✧ INTERACT</button><span class="atlas-control-hint">WASD / arrows · E to interact</span></div><div class="atlas-discovery-panel" id="celestialPanel" hidden><div><span class="atlas-panel-kicker">CELESTIAL FIELD JOURNAL</span><button type="button" id="celestialPanelClose" aria-label="Close discovery">✕</button></div><h3 id="celestialPanelTitle"></h3><p id="celestialPanelText"></p><small id="celestialPanelStatus"></small></div><div class="atlas-realm-footer"><span>✦ STAR FRAGMENTS: <b id="celestialStarCount">0 / 5</b></span><span>YOUR PROGRESS SAVES AUTOMATICALLY</span></div>';
    hub.appendChild(celestialScreen);celestialCanvas=celestialScreen.querySelector("#celestialCanvas");celestialCtx=celestialCanvas.getContext("2d");celestialPrompt=celestialScreen.querySelector("#celestialPrompt");celestialPanel=celestialScreen.querySelector("#celestialPanel");
    celestialScreen.querySelector("#celestialReturn").addEventListener("click",closeCelestial);celestialScreen.querySelector("#celestialPanelClose").addEventListener("click",()=>celestialPanel.hidden=true);celestialScreen.querySelector("#celestialInteract").addEventListener("click",interactCelestial);
    celestialScreen.querySelectorAll("[data-celestial-dir]").forEach(btn=>{const dir=btn.dataset.celestialDir,down=e=>{e.preventDefault();keys.add("celestial-"+dir);},up=e=>{e.preventDefault();keys.delete("celestial-"+dir);};btn.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(t=>btn.addEventListener(t,up));});
    celestialCanvas.addEventListener("pointerdown",e=>{const r=celestialCanvas.getBoundingClientRect(),x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*560/r.height;const p=celestialPoints.filter(q=>Math.hypot(q.x-x,q.y-y)<52).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(p){celestialPlayer.x=p.x;celestialPlayer.y=Math.min(520,p.y+48);celestialTarget=null;interactCelestial();}else celestialTarget={x,y};});
  }
  function openCelestial(){buildCelestial();const p=celestialSave();celestialPlayer={x:Math.max(28,Math.min(932,p.x||480)),y:Math.max(30,Math.min(530,p.y||510))};[...hub.children].forEach(el=>{if(el!==celestialScreen)el.hidden=true;});celestialScreen.hidden=false;celestialMode=true;celestialTarget=null;celestialPanel.hidden=true;updateCelestialProgress();drawCelestial();}
    attachFamiliarAbility(celestialScreen,celestialPrompt,celestialPoints,"celestial",()=>celestialPlayer);
  function closeCelestial(){celestialMode=false;celestialTarget=null;keys.clear();if(celestialScreen)celestialScreen.hidden=true;[...hub.children].forEach(el=>{if(el!==celestialScreen)el.hidden=false;});save.lastScreen="sanctuary";persist();}
  function updateCelestialProgress(){const p=celestialSave(),n=p.discoveries.filter(id=>id.startsWith("star")).length,a=celestialScreen.querySelector("#celestialProgress"),b=celestialScreen.querySelector("#celestialStarCount");if(a)a.textContent=n+" / 5 stars";if(b)b.textContent=n+" / 5";const g=celestialPoints.find(x=>x.id==="gate");if(g)g.detail=n===5?"All five fragments join the crown constellation. The Astral Crown Gate unfolds, revealing the Atlas’s final secret.":"The Astral Crown Gate remains sealed. Gather all five star fragments to restore the crown constellation.";}
  function celestialBlocked(x,y){return x<24||x>936||y<24||y>536;}
  function celestialMove(dx,dy,dt){const speed=(performance.now()<familiarAbilityUntil?3.65:2.5)*dt/16,nx=celestialPlayer.x+dx*speed,ny=celestialPlayer.y+dy*speed;if(!celestialBlocked(nx,celestialPlayer.y))celestialPlayer.x=nx;if(!celestialBlocked(celestialPlayer.x,ny))celestialPlayer.y=ny;const p=celestialSave();p.x=Math.round(celestialPlayer.x);p.y=Math.round(celestialPlayer.y);}
  function nearestCelestialPoint(){let best=null,distance=70;celestialPoints.forEach(p=>{const d=Math.hypot(p.x-celestialPlayer.x,p.y-celestialPlayer.y);if(d<distance){best=p;distance=d;}});return best;}
  function interactCelestial(){const p=nearestCelestialPoint();if(!p){celestialPrompt.textContent="✦ Move closer to a celestial landmark";return;}const s=celestialSave(),already=s.discoveries.includes(p.id);if((p.kind==="star"||p.kind==="lore")&&!already){s.discoveries.push(p.id);grantFamiliarBond(save.activeFamiliar,1,"Your companion celebrates the discovery! +1 Bond XP.");}if(p.kind==="gate"&&s.discoveries.filter(id=>id.startsWith("star")).length===5)s.awakened=true;updateCelestialProgress();persist();celestialScreen.querySelector("#celestialPanelTitle").textContent=p.emoji+" "+p.name;celestialScreen.querySelector("#celestialPanelText").textContent=p.detail;celestialScreen.querySelector("#celestialPanelStatus").textContent=p.kind==="star"?(already?"✧ This fragment is already recorded":"✦ STAR FRAGMENT RECORDED · "+s.discoveries.filter(id=>id.startsWith("star")).length+"/5"):p.kind==="gate"?(s.awakened?"✦ THE ASTRAL CROWN GATE HAS AWAKENED":"✧ GATE SEALED · "+(5-s.discoveries.filter(id=>id.startsWith("star")).length)+" fragments remain"):(already?"✧ Already written in your field journal":"✦ NEW FIELD JOURNAL ENTRY");celestialPanel.hidden=false;drawCelestial();}
  function drawCelestial(){
    if(!celestialCtx)return;const c=celestialCtx,t=performance.now()/1000;
    const rr=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);};
    const glow=(x,y,r,color)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"rgba(80,100,210,0)");c.fillStyle=g;rr(x,y,r);c.fill();};
    const path=(pts,color,width)=>{c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.lineJoin="round";c.stroke();};
    // Deep space gradient and layered nebula clouds.
    const sky=c.createLinearGradient(0,0,0,560);sky.addColorStop(0,"#070d29");sky.addColorStop(.36,"#171b50");sky.addColorStop(.72,"#28235e");sky.addColorStop(1,"#0a183b");c.fillStyle=sky;c.fillRect(0,0,960,560);
    glow(210,180,300,"rgba(81,126,255,.22)");glow(590,250,390,"rgba(199,93,222,.2)");glow(830,420,260,"rgba(53,203,219,.16)");
    for(let i=0;i<11;i++){const x=(i*113+Math.sin(t*.09+i)*24)%1060-50,y=80+(i*67)%390; c.save();c.translate(x,y);c.rotate(-.28+i*.06);const g=c.createLinearGradient(-170,0,170,0);g.addColorStop(0,"rgba(92,119,255,0)");g.addColorStop(.5,i%2?"rgba(183,120,255,.07)":"rgba(85,219,231,.075)");g.addColorStop(1,"rgba(92,119,255,0)");c.fillStyle=g;c.beginPath();c.ellipse(0,0,210,34+i%3*13,0,0,Math.PI*2);c.fill();c.restore();}
    // Distant stars, with subtle cross-shaped glints.
    for(let i=0;i<210;i++){const x=(i*173)%960,y=(i*97)%540,r=.45+(i%5)*.42,a=.32+.58*(.5+.5*Math.sin(t*(.55+i%3*.18)+i));c.globalAlpha=a;c.fillStyle=i%11===0?"#ffd9fa":i%7===0?"#a9f4ff":"#e7edff";c.shadowColor=c.fillStyle;c.shadowBlur=i%9===0?11:3;rr(x,y,r);c.fill();if(i%23===0){c.globalAlpha=a*.7;c.fillRect(x-5,y-.6,10,1.2);c.fillRect(x-.6,y-5,1.2,10);}}
    c.globalAlpha=1;c.shadowBlur=0;
    // Ringed planet and a smaller moon.
    const pg=c.createRadialGradient(785,115,8,785,115,105);pg.addColorStop(0,"#fff0f4");pg.addColorStop(.32,"#e4c5ff");pg.addColorStop(.7,"#827bd1");pg.addColorStop(1,"rgba(87,94,177,.08)");c.fillStyle=pg;rr(785,115,100);c.fill();c.save();c.translate(785,115);c.rotate(-.22);c.strokeStyle="rgba(235,211,255,.6)";c.lineWidth=11;c.beginPath();c.ellipse(0,0,153,35,0,Math.PI,Math.PI*2);c.stroke();c.strokeStyle="rgba(117,230,255,.42)";c.lineWidth=3;c.beginPath();c.ellipse(0,0,153,35,0,0,Math.PI);c.stroke();c.restore();
    const moon=c.createRadialGradient(175,90,2,175,90,34);moon.addColorStop(0,"#f4f4ff");moon.addColorStop(.7,"#a9b6ed");moon.addColorStop(1,"rgba(130,145,210,0)");c.fillStyle=moon;rr(175,90,34);c.fill();
    // Distant floating rock silhouettes.
    c.fillStyle="#10183f";c.beginPath();c.moveTo(0,305);c.lineTo(90,260);c.lineTo(180,286);c.lineTo(285,235);c.lineTo(380,300);c.lineTo(510,248);c.lineTo(635,292);c.lineTo(750,238);c.lineTo(860,280);c.lineTo(960,240);c.lineTo(960,560);c.lineTo(0,560);c.fill();
    // Aurora curtains.
    for(let i=0;i<5;i++){c.save();c.globalAlpha=.16;c.strokeStyle=i%2?"#7af2ec":"#c7a4ff";c.lineWidth=26-i*3;c.beginPath();c.moveTo(i*235-40,0);c.bezierCurveTo(i*235+95,125+Math.sin(t*.4+i)*25,i*235-65,205,i*235+70,350);c.stroke();c.restore();}
    // Floating island platforms: shaded top, beveled rim and hanging crystal roots.
    const islands=[[120,335,103,48],[840,340,105,49],[480,185,136,61],[280,500,79,36],[690,500,82,37]];
    islands.forEach(([x,y,rx,ry],i)=>{c.save();c.shadowColor="#6e9dff";c.shadowBlur=27;c.fillStyle="#111b4c";c.beginPath();c.moveTo(x-rx*.82,y+ry*.12);c.lineTo(x-rx*.62,y+ry*.65);c.lineTo(x-rx*.24,y+ry*1.7);c.lineTo(x+rx*.05,y+ry*1.92);c.lineTo(x+rx*.37,y+ry*1.12);c.lineTo(x+rx*.78,y+ry*.55);c.lineTo(x+rx*.9,y);c.closePath();c.fill();c.restore();
      const top=c.createLinearGradient(x,y-ry,x,y+ry);top.addColorStop(0,i===2?"#6875b5":"#53679f");top.addColorStop(.55,"#344778");top.addColorStop(1,"#202e5e");c.fillStyle=top;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();c.strokeStyle="rgba(174,211,255,.52)";c.lineWidth=3;c.beginPath();c.ellipse(x,y-2,rx*.94,ry*.91,0,0,Math.PI*2);c.stroke();
      // Tiny terrace tiles and luminous edge runes.
      for(let k=0;k<7;k++){const a=(k/7)*Math.PI*2,tx=x+Math.cos(a)*rx*.76,ty=y+Math.sin(a)*ry*.68;c.fillStyle="rgba(190,211,255,.28)";c.beginPath();c.ellipse(tx,ty,8,3,a,0,Math.PI*2);c.fill();}
      for(let k=0;k<3;k++){const cx=x+(k-1)*19;c.fillStyle="rgba(111,229,255,.55)";c.beginPath();c.moveTo(cx,y+ry*.7);c.lineTo(cx+5,y+ry*1.18);c.lineTo(cx,y+ry*1.45);c.lineTo(cx-5,y+ry*1.18);c.closePath();c.fill();}
    });
    // Walkways: layered glass bridge, gold inlay and star-shaped paving.
    c.save();c.lineCap="round";c.lineJoin="round";c.beginPath();c.moveTo(480,560);c.bezierCurveTo(395,468,555,395,480,290);c.bezierCurveTo(390,245,270,315,300,185);c.moveTo(480,290);c.bezierCurveTo(585,242,715,315,660,185);c.strokeStyle="rgba(9,15,46,.75)";c.lineWidth=49;c.stroke();c.strokeStyle="rgba(103,135,220,.44)";c.lineWidth=39;c.stroke();c.strokeStyle="rgba(202,220,255,.42)";c.lineWidth=3;c.setLineDash([2,13]);c.stroke();c.setLineDash([]);c.strokeStyle="rgba(255,221,170,.48)";c.lineWidth=2;c.beginPath();c.moveTo(480,560);c.bezierCurveTo(395,468,555,395,480,290);c.stroke();c.restore();
    // Ornate central astral palace with layered towers, arches and glowing windows.
    c.save();c.shadowColor="#9ebaff";c.shadowBlur=35;
    c.fillStyle="#171f50";c.beginPath();c.moveTo(350,207);c.lineTo(370,145);c.lineTo(398,165);c.lineTo(414,112);c.lineTo(438,164);c.lineTo(456,126);c.lineTo(480,55);c.lineTo(504,126);c.lineTo(526,164);c.lineTo(550,112);c.lineTo(566,165);c.lineTo(594,145);c.lineTo(610,207);c.closePath();c.fill();
    c.fillStyle="#303d79";c.fillRect(373,176,214,48);c.fillStyle="#5c65a0";c.fillRect(395,161,170,18);
    c.restore();
    // Tower finials, glowing lancet windows and carved arch.
    for(let i=0;i<7;i++){const x=388+i*30;c.fillStyle="#9ca9e1";c.fillRect(x,173,12,35);c.fillStyle=i%2?"#a4f1ff":"#ffe1b2";c.shadowColor=c.fillStyle;c.shadowBlur=10;c.beginPath();c.moveTo(x,190);c.quadraticCurveTo(x+6,177,x+12,190);c.lineTo(x+12,204);c.lineTo(x,204);c.fill();c.shadowBlur=0;}
    c.strokeStyle="rgba(223,220,255,.8)";c.lineWidth=5;c.beginPath();c.arc(480,184,42,Math.PI,Math.PI*2);c.stroke();c.strokeStyle="rgba(255,224,171,.65)";c.lineWidth=2;c.beginPath();c.arc(480,184,51,Math.PI,Math.PI*2);c.stroke();
    // Observatory domes and telescopes on the side platforms.
    [[120,320],[840,326]].forEach(([x,y],i)=>{c.save();c.translate(x,y);c.fillStyle="#202c63";c.beginPath();c.ellipse(0,-9,43,21,0,Math.PI,Math.PI*2);c.fill();c.fillStyle="#7585c5";c.fillRect(-43,-10,86,17);c.strokeStyle="#d8dcff";c.lineWidth=3;c.beginPath();c.arc(0,-9,43,Math.PI,Math.PI*2);c.stroke();c.save();c.rotate(i?.45:-.45);c.fillStyle="#e7d8ad";c.fillRect(-4,-51,8,44);c.fillStyle="#8feaff";c.fillRect(-7,-54,14,7);c.restore();c.restore();});
    // Constellation crown, star lines and a rotating celestial ring.
    const crown=[[432,72],[455,35],[480,57],[505,35],[528,72],[480,88],[432,72]];path(crown,"rgba(255,226,171,.82)",2.5);c.fillStyle="#fff0bd";crown.slice(0,5).forEach(([x,y],i)=>{c.shadowColor="#ffe6a5";c.shadowBlur=16+Math.sin(t*2+i)*4;rr(x,y,3.5);c.fill();});c.shadowBlur=0;
    c.save();c.translate(480,276);c.rotate(t*.09);c.strokeStyle="rgba(151,215,255,.36)";c.lineWidth=2;c.beginPath();c.ellipse(0,0,66,19,0,0,Math.PI*2);c.stroke();c.restore();
    // Decorative crystal spires, floating lanterns and glyph circles.
    [[95,180],[860,190],[85,450],[875,455],[690,275],[270,275],[480,420]].forEach(([x,y],i)=>{c.save();c.translate(x,y);c.rotate(Math.sin(t*.5+i)*.08);glow(0,0,36,"rgba(93,213,255,.25)");c.shadowColor="#9beaff";c.shadowBlur=20;c.fillStyle=i%2?"#8d91e8":"#8adbf0";c.beginPath();c.moveTo(0,-27);c.lineTo(13,-2);c.lineTo(0,27);c.lineTo(-13,-2);c.closePath();c.fill();c.fillStyle="rgba(255,255,255,.72)";c.beginPath();c.moveTo(0,-21);c.lineTo(3,-2);c.lineTo(0,8);c.closePath();c.fill();c.restore();});
    // Animated shooting stars with luminous tails.
    for(let i=0;i<5;i++){const x=(t*(68+i*13)+i*241)%1120-90,y=(i*73+Math.sin(t*.35+i)*38)%245;c.save();c.globalAlpha=.28+.48*(.5+.5*Math.sin(t+i));const g=c.createLinearGradient(x-55,y+25,x,y);g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(1,"#e7f6ff");c.strokeStyle=g;c.lineWidth=2.5;c.beginPath();c.moveTo(x-58,y+28);c.lineTo(x,y);c.stroke();glow(x,y,13,"rgba(206,238,255,.5)");c.restore();}
    // Ground glimmers and drifting motes.
    for(let i=0;i<42;i++){const x=(i*127+Math.sin(t*.3+i)*12)%960,y=(i*61+t*(5+i%4)*2)%560;c.globalAlpha=.18+.35*(.5+.5*Math.sin(t+i));c.fillStyle=i%3?"#b7d7ff":"#ffe6b7";rr(x,y,1+i%2);c.fill();}c.globalAlpha=1;
    // Interactive discoveries are luminous, layered sigil beacons.
    const progress=celestialSave();celestialPoints.forEach(p=>{if(p.kind==="star"&&progress.discoveries.includes(p.id))return;const near=celestialNearby&&celestialNearby.id===p.id,pulse=1+Math.sin(t*2+p.x*.02)*.1;c.save();c.translate(p.x,p.y);c.scale(pulse,pulse);glow(0,0,near?58:43,p.kind==="gate"?"rgba(255,219,157,.34)":"rgba(135,194,255,.3)");c.shadowColor=p.kind==="gate"?"#ffe7ad":"#b8dfff";c.shadowBlur=near?34:22;c.fillStyle=p.kind==="gate"?(progress.awakened?"#fff0c2":"#a6a6e8"):p.kind==="star"?"#e6e5ff":"#b8c9ff";c.beginPath();c.arc(0,0,near?21:16,0,Math.PI*2);c.fill();c.shadowBlur=0;c.strokeStyle="rgba(255,255,255,.9)";c.lineWidth=2;c.beginPath();c.arc(0,0,near?29:23,0,Math.PI*2);c.stroke();c.strokeStyle="rgba(255,224,171,.72)";c.beginPath();c.arc(0,0,near?35:29,t*.6,t*.6+Math.PI*1.25);c.stroke();c.font="22px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(p.emoji,0,0);c.fillStyle="#f2efff";c.font="bold 13px sans-serif";c.shadowColor="#11183e";c.shadowBlur=5;c.fillText(p.name,0,42);c.shadowBlur=0;c.restore();});
    // Traveler: shadow, aura, cloak silhouette, head and orbiting spark.
    c.save();c.translate(celestialPlayer.x,celestialPlayer.y);c.fillStyle="rgba(0,0,0,.42)";c.beginPath();c.ellipse(0,14,17,7,0,0,Math.PI*2);c.fill();glow(0,0,42,"rgba(173,191,255,.26)");c.shadowColor="#fff0bd";c.shadowBlur=25;c.fillStyle="#e8dfff";c.beginPath();c.moveTo(0,-10);c.lineTo(13,7);c.lineTo(8,17);c.lineTo(-8,17);c.lineTo(-13,7);c.closePath();c.fill();c.shadowBlur=0;c.fillStyle="#7369b8";c.beginPath();c.arc(0,-3,7,0,Math.PI*2);c.fill();c.fillStyle="#fff4d2";c.beginPath();c.arc(0,-5,4,0,Math.PI*2);c.fill();c.strokeStyle="rgba(210,224,255,.8)";c.lineWidth=2;c.beginPath();c.arc(0,2,19,Math.sin(t*2),Math.sin(t*2)+Math.PI*1.15);c.stroke();c.fillStyle="#fff0b7";c.shadowColor="#ffe6a5";c.shadowBlur=12;rr(17*Math.cos(t*1.8),2+17*Math.sin(t*1.8),2.5);c.fill();c.shadowBlur=0;c.fillStyle="#fff";c.font="bold 12px sans-serif";c.textAlign="center";c.fillText("YOU",0,-25);c.restore();drawFamiliarFollower(c,celestialPlayer.x,celestialPlayer.y,t);drawFamiliarGuide(c,celestialPlayer.x,celestialPlayer.y,t);
    const vignette=c.createRadialGradient(480,280,230,480,280,650);vignette.addColorStop(0,"rgba(5,8,30,0)");vignette.addColorStop(1,"rgba(5,8,30,.55)");c.fillStyle=vignette;c.fillRect(0,0,960,560);
  }
  function celestialTick(dt){let dx=0,dy=0;if(keys.has("arrowup")||keys.has("w")||keys.has("celestial-up"))dy--;if(keys.has("arrowdown")||keys.has("s")||keys.has("celestial-down"))dy++;if(keys.has("arrowleft")||keys.has("a")||keys.has("celestial-left"))dx--;if(keys.has("arrowright")||keys.has("d")||keys.has("celestial-right"))dx++;if(dx&&dy){dx*=.707;dy*=.707;}if(dx||dy){celestialTarget=null;celestialMove(dx,dy,dt);}else if(celestialTarget){const ax=celestialTarget.x-celestialPlayer.x,ay=celestialTarget.y-celestialPlayer.y,d=Math.hypot(ax,ay);if(d>5)celestialMove(ax/d,ay/d,dt);else celestialTarget=null;}celestialNearby=nearestCelestialPoint();celestialPrompt.textContent=celestialNearby?"✧ "+celestialNearby.name+" · Tap INTERACT":"✦ Follow the constellation bridges";celestialScreen.querySelector("#celestialInteract").disabled=!celestialNearby;drawCelestial();if(Math.floor(performance.now()/900)!==Math.floor((performance.now()-dt)/900))persist();}

  overlay.querySelectorAll("[data-atlas-realm]").forEach(button=>{
    button.addEventListener("click",()=>{
      const realm=button.dataset.atlasRealm;
      if(realm==="fairywilds"){openFairywilds();return;}
      if(realm==="moonveil"){openMoonveil();return;}
      if(realm==="abyssal"){openAbyssal();return;}
      if(realm==="draconic"){openDraconic();return;}
      if(realm==="celestial"){openCelestial();return;}
      const messages={
        fairywilds:"<strong>The Fairywilds · First realm to awaken.</strong> Its enchanted paths are waiting beyond the sanctuary gate. We will build this as the first full realm.",
        moonveil:"<strong>The Moonveil Kingdom · Ready to explore.</strong> Step through the silver gate and recover five lunar sigils.",
        abyssal:"<strong>The Abyssal Kingdom · Ready to explore.</strong> Explore the coral gardens, collect five ocean pearls, and awaken the Tidal Gate.",
        abyssal:"<strong>The Abyssal Kingdom · Dormant.</strong> The ocean lights are visible, but the tide has not yet opened the way.",
        draconic:"<strong>The Draconic Dominion · Dormant.</strong> A distant roar echoes beyond the mountain portal.",
        celestial:"<strong>The Celestial Expanse · Dormant.</strong> The highest gate will open as the Atlas expands."
      };
      notice.innerHTML=messages[realm]||"A new mystery is waiting beyond this portal.";
    });
  });
  window.EnchantedAtlas={open:openAtlas,close:closeAtlas,getSave:()=>({...save,player:{...save.player},discoveries:[...save.discoveries],fairywilds:save.fairywilds?{...save.fairywilds,discoveries:[...save.fairywilds.discoveries]}:null,moonveil:save.moonveil?{...save.moonveil,discoveries:[...save.moonveil.discoveries]}:null,abyssal:save.abyssal?{...save.abyssal,discoveries:[...save.abyssal.discoveries]}:null,draconic:save.draconic?{...save.draconic,discoveries:[...save.draconic.discoveries]}:null,celestial:save.celestial?{...save.celestial,discoveries:[...save.celestial.discoveries]}:null})};
})();