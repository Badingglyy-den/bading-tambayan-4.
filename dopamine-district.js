(() => {
  "use strict";
  const root = document.getElementById("dopamineDistrict");
  if (!root || root.dataset.initialized === "true") return;
  root.dataset.initialized = "true";
  const $ = selector => root.querySelector(selector);
  const $$ = selector => Array.from(root.querySelectorAll(selector));
  const STORE = "btDopamineDistrictV1";
  const read = () => { try { return JSON.parse(localStorage.getItem(STORE) || "{}"); } catch (_) { return {}; } };
  let saved = read();
  const write = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (_) {} };
  const setText = (selector, value) => { const el = $(selector); if (el) el.textContent = value; };
  const shuffle = items => { const a = items.slice(); for (let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
  let activePanel = null;
  function openPanel(id) {
    activePanel = id;
    $("#dopamineHub").hidden = true;
    $$(".dopamine-attraction").forEach(panel => { panel.hidden = panel.dataset.dopPanel !== id; });
    if (id === "hunt" && !huntTargets.length) newHunt();
    if (id === "focus") renderRoom();
    if (id === "sensory") applySensory();
  }
  function showHub() {
    activePanel = null;
    $("#dopamineHub").hidden = false;
    $$(".dopamine-attraction").forEach(panel => panel.hidden = true);
  }
  root.addEventListener("click", event => {
    const open = event.target.closest("[data-dop-open]");
    if (open) openPanel(open.dataset.dopOpen);
    if (event.target.closest("[data-dop-back]")) showHub();
  });

  // Quick arcade: reaction test.
  let reactionTimer = null, reactionStarted = 0, reactionState = "idle";
  let best = Number(saved.reactionBest || 0);
  const reactionLight = $("#dopReactionLight");
  function resetReaction(message) {
    clearTimeout(reactionTimer); reactionState = "idle";
    reactionLight.classList.remove("is-wait","is-go");
    reactionLight.textContent = "WAIT FOR GREEN";
    $("#dopReactionStart").disabled = false;
    setText("#dopReactionStatus", message || (best ? "Best: "+best+" ms" : "Best: —"));
  }
  $("#dopReactionStart").addEventListener("click", () => {
    if (reactionState === "waiting" || reactionState === "ready") return;
    reactionState = "waiting";
    reactionLight.classList.add("is-wait"); reactionLight.classList.remove("is-go");
    reactionLight.textContent = "WAIT…";
    $("#dopReactionStart").disabled = true;
    setText("#dopReactionStatus","Wait for green. Don't tap early!");
    reactionTimer = setTimeout(() => {
      if (reactionState !== "waiting") return;
      reactionState = "ready"; reactionStarted = performance.now();
      reactionLight.classList.remove("is-wait"); reactionLight.classList.add("is-go");
      reactionLight.textContent = "TAP NOW!";
    }, 1200 + Math.random()*2600);
  });
  function hitReaction() {
    if (reactionState === "waiting") { resetReaction("Too early! Try another round."); return; }
    if (reactionState === "ready") {
      const elapsed = Math.round(performance.now()-reactionStarted);
      if (!best || elapsed < best) { best=elapsed; saved.reactionBest=best; write(); }
      resetReaction("Your time: "+elapsed+" ms · Best: "+best+" ms");
    }
  }
  reactionLight.addEventListener("click", hitReaction);
  reactionLight.addEventListener("keydown", e => { if(e.key==="Enter"||e.key===" "){e.preventDefault();hitReaction();} });

  // Number blink.
  let memoryAnswer = "";
  $("#dopMemoryStart").addEventListener("click", () => {
    memoryAnswer = String(Math.floor(100+Math.random()*900));
    setText("#dopMemoryNumber",memoryAnswer);
    $("#dopMemoryInput").value="";
    setText("#dopMemoryStatus","Memorize it…");
    setTimeout(() => { if ($("#dopMemoryNumber")) { setText("#dopMemoryNumber","•••"); setText("#dopMemoryStatus","Now enter the number you saw."); } },1700);
  });
  $("#dopMemoryCheck").addEventListener("click", () => {
    if (!memoryAnswer) { setText("#dopMemoryStatus","Show a number first."); return; }
    const ok=$("#dopMemoryInput").value.trim()===memoryAnswer;
    setText("#dopMemoryStatus",ok?"You got it! ✨":"Not quite. Try another round.");
    if(ok){saved.memoryWins=(saved.memoryWins||0)+1;write();}
    memoryAnswer="";
  });

  // Color match.
  const colors=["coral","mint","lilac","sun"]; let colorTarget="coral", colorScore=0;
  function nextColor(){
    colorTarget=colors[Math.floor(Math.random()*colors.length)];
    setText("#dopColorPrompt","Find: "+colorTarget);
    const host=$("#dopColorOptions");
    shuffle(colors).forEach(color=>{
      const b=host.querySelector('[data-dop-color="'+color+'"]');
      host.appendChild(b);
    });
  }
  $("#dopColorOptions").addEventListener("click",e=>{
    const b=e.target.closest("[data-dop-color]"); if(!b)return;
    if(b.dataset.dopColor===colorTarget){colorScore++;setText("#dopColorStatus","Correct! Score: "+colorScore);}
    else setText("#dopColorStatus","Not that one. Score: "+colorScore);
    nextColor();
  });
  nextColor();

  // Sensory room preferences.
  const moods={
    lavender:"radial-gradient(circle at 50% 50%,#cbb9ff,transparent 45%),linear-gradient(140deg,#1c244c,#392c68 55%,#243e5d)",
    ocean:"radial-gradient(circle at 50% 50%,#9fe5ee,transparent 45%),linear-gradient(140deg,#102b49,#245d78 55%,#1c4561)",
    peach:"radial-gradient(circle at 50% 50%,#ffd4bd,transparent 45%),linear-gradient(140deg,#55364c,#9b6172 55%,#6e5269)",
    forest:"radial-gradient(circle at 50% 50%,#b9e6c3,transparent 45%),linear-gradient(140deg,#173b36,#315e4d 55%,#203d39)"
  };
  function applySensory(){
    const room=$("#dopSensoryRoom"), mood=$("#dopMood").value, glow=$("#dopGlow").value;
    room.style.background=moods[mood]||moods.lavender;
    room.style.setProperty("--dop-glow",glow+"%");
    $("#dopGlowValue").textContent=glow+"%";
    room.classList.toggle("no-motion",!$("#dopMotion").checked);
    room.classList.toggle("is-breathing",$("#dopBreathing").checked);
    setText("#dopBreathText",$("#dopBreathing").checked?"Breathe gently":"Take your time");
    saved.sensory={mood,glow,motion:$("#dopMotion").checked,breathing:$("#dopBreathing").checked};write();
  }
  const sensory=saved.sensory||{};
  $("#dopMood").value=sensory.mood||"lavender";
  $("#dopGlow").value=sensory.glow||55;
  $("#dopMotion").checked=sensory.motion!==false;
  $("#dopBreathing").checked=!!sensory.breathing;
  ["#dopMood","#dopGlow","#dopMotion","#dopBreathing"].forEach(sel=>$(sel).addEventListener("input",applySensory));
  ["#dopMood","#dopGlow","#dopMotion","#dopBreathing"].forEach(sel=>$(sel).addEventListener("change",applySensory));
  applySensory();

  // Interactive sensory playground: tactile bubble board and a repeatable color rhythm.
  const sensoryPanel=$('[data-dop-panel="sensory"]');
  const sensoryPlay=document.createElement("div");
  sensoryPlay.className="dop-sensory-play";
  sensoryPlay.innerHTML='<div class="dop-sensory-play-head"><div><p class="dopamine-kicker">HANDS-ON RESET</p><h4>Bubble Garden</h4><p>Pop, reset, and make your own little pattern. No timer and no score pressure.</p></div><button type="button" class="dop-quiet-action" id="dopBubbleReset">Reset garden ↻</button></div><div class="dop-sensory-bubbles" id="dopSensoryBubbles" aria-label="Interactive bubble garden"></div><p class="dop-game-status" id="dopSensoryPlayStatus" aria-live="polite">0 bubbles popped · Take your time.</p><div class="dop-sensory-rhythm"><div><strong>Color rhythm</strong><p>Tap the tiles in any order to create a pattern. Tap Clear to start over.</p></div><div class="dop-rhythm-tiles" id="dopRhythmTiles"><button type="button" data-rhythm="0" aria-label="Lilac tile"></button><button type="button" data-rhythm="1" aria-label="Peach tile"></button><button type="button" data-rhythm="2" aria-label="Mint tile"></button><button type="button" data-rhythm="3" aria-label="Blue tile"></button></div><button type="button" class="dop-quiet-action" id="dopRhythmClear">Clear pattern</button><p class="dop-game-status" id="dopRhythmStatus" aria-live="polite">Your pattern: empty</p></div>';
  const sensoryStatus=$('#dopSensoryStatus');
  if(sensoryStatus) sensoryPanel.insertBefore(sensoryPlay,sensoryStatus);
  const bubbleHost=$('#dopSensoryBubbles');
  let poppedBubbles=0, rhythm=[];
  function buildSensoryBubbles(){
    poppedBubbles=0;
    bubbleHost.innerHTML=Array.from({length:20},(_,i)=>'<button type="button" class="dop-sensory-bubble" aria-label="Pop bubble '+(i+1)+'" data-popped="false">●</button>').join("");
    setText("#dopSensoryPlayStatus","0 bubbles popped · Take your time.");
  }
  bubbleHost.addEventListener("click",e=>{
    const b=e.target.closest(".dop-sensory-bubble");
    if(!b||b.dataset.popped==="true")return;
    b.dataset.popped="true";b.textContent="✦";poppedBubbles++;
    setText("#dopSensoryPlayStatus",poppedBubbles+" / 20 bubbles popped"+(poppedBubbles===20?" · Garden cleared! ✨":" · Keep going at your pace."));
    try{if(window.btSound&&typeof window.btSound.play==="function")window.btSound.play("tap");}catch(_){}
  });
  $("#dopBubbleReset").addEventListener("click",buildSensoryBubbles);
  $("#dopRhythmTiles").addEventListener("click",e=>{
    const b=e.target.closest("[data-rhythm]");if(!b)return;
    rhythm.push(Number(b.dataset.rhythm));b.classList.add("is-selected");
    setText("#dopRhythmStatus","Your pattern: "+rhythm.map(n=>["💜","🍑","🌿","💧"][n]).join(" "));
  });
  $("#dopRhythmClear").addEventListener("click",()=>{
    rhythm=[];$("#dopRhythmTiles").querySelectorAll("button").forEach(b=>b.classList.remove("is-selected"));
    setText("#dopRhythmStatus","Your pattern: empty");
  });
  buildSensoryBubbles();

  // Progressive hidden-object adventure: 8 themed levels, animated feedback and saved unlocks.
  const huntPool=[...new Set(["🔑","🍓","🧸","⭐","🪴","📎","🧦","🎧","🕯️","🐸","📚","🪙","🧁","🧩","🪄","🌼","🧢","🫧","🖊️","🐱","🍋","🧤","🪥","🧵","🎲","🪶","🥝","🧷","🧃","🧼","🪭","🪇","🪁","🍄","🦋","🧿","🪻","🧯","🧺","🥨","🪫","🪞","🪬","🎀","🧸","🪴","🪙","🧦","🧢","🧃","🪄","🧵","🪥","🧤","🎈","🧸","🧊","🪵","🪻","🪇","🧴","🪆","🧶","🪬","🪺","🧸","🧿","🧫","🧽","🪣","🪴","🪄","🪙","🧩","🧷","🪭","🪇","🧁","🪞","🪻","🧦","🎒","🧸","🪴","🧴","🧯","🪫","🪆","🧺","🪁","🪇","🧿","🪶","🧵","🧼","🪄","🧸","🪙","🧊","🎀","🪷","🧃","🪩","🪴","🪻","🧤","🪥","🧩","🧁","🧸","🪬","🧶","🧽","🪣","🪺","🧫","🪵","🪆","🎐","🧷","🪭","🪇","🧺","🧴","🧿","🪻","🪙","🧸","🪴","🪄","🧁","🧦","🪞","🧵","🧊","🎒","🧯","🪫","🪩","🪷","🪺","🧶","🧽","🪣","🧫","🪵","🎐","🧷","🪭","🪆","🧴","🧿","🪻","🪙","🧸","🪴","🪄","🧁","🧦","🪞","🧵","🧊","🎒","🧯","🪫","🪩","🪷","🪺","🧶","🧽","🪣","🧫","🪵","🎐","🧷","🪭","🪆","🧴","🧿","🪻","🪙"])];
  const huntLevels=[
    {name:"CLUTTERED DESK",targets:5,total:24,theme:"desk",tag:"A little messy"},
    {name:"MESSY BEDROOM",targets:6,total:28,theme:"bedroom",tag:"Getting tricky"},
    {name:"CHAOTIC STORAGE",targets:7,total:32,theme:"storage",tag:"Crowded chaos"},
    {name:"THE ATTIC MAZE",targets:8,total:36,theme:"attic",tag:"Expert eyes"},
    {name:"MARKET MAYHEM",targets:8,total:40,theme:"market",tag:"A lot to scan"},
    {name:"THE LOST-AND-FOUND",targets:9,total:44,theme:"lost",tag:"Sharp eyes only"},
    {name:"MYSTERY MANSION",targets:10,total:46,theme:"mansion",tag:"Master searcher"},
    {name:"THE IMPOSSIBLE PILE",targets:10,total:48,theme:"final",tag:"Legendary clutter"}
  ];
  let huntLevel=Math.max(1,Math.min(8,Number(saved.huntLevel||1))),huntTargets=[],huntFound=0,huntLocked=false;
  const huntNext=$("#dopHuntNext");
  const huntBoard=$(".dop-hunt-board");
  const huntProgress=document.createElement("div");
  huntProgress.className="dop-hunt-progress";
  huntProgress.innerHTML='<div class="dop-hunt-progress-track"><span id="dopHuntProgressFill"></span></div><div class="dop-hunt-progress-meta"><span id="dopHuntProgressText">0% complete</span><span id="dopHuntLevelCount">1 / 8</span></div>';
  $("#dopHuntDifficulty").after(huntProgress);
  function updateHuntProgress(){
    const needed=huntLevels[huntLevel-1].targets,percent=Math.round(huntFound/needed*100);
    $("#dopHuntProgressFill").style.width=percent+"%";
    setText("#dopHuntProgressText",percent+"% complete");
    setText("#dopHuntLevelCount","LEVEL "+huntLevel+" / 8");
  }
  function newHunt(){
    const cfg=huntLevels[huntLevel-1];
    const pool=shuffle(huntPool).slice(0,cfg.total);
    huntTargets=shuffle(pool).slice(0,cfg.targets);
    huntFound=0;huntLocked=false;
    const objects=shuffle(pool);
    $("#dopHuntScene").dataset.huntTheme=cfg.theme;
    $("#dopHuntTargets").innerHTML=huntTargets.map((x,i)=>'<span class="dop-hunt-target" data-target-index="'+i+'">'+x+'</span>').join("");
    $("#dopHuntScene").innerHTML=objects.map((x,n)=>'<button class="dop-hunt-object" style="--hunt-i:'+n+'" type="button" data-object-index="'+n+'" data-object="'+x+'" aria-label="Inspect clutter item '+(n+1)+'">'+x+'</button>').join("");
    setText("#dopHuntLevel","LEVEL "+huntLevel+" · "+cfg.name);
    setText("#dopHuntDifficulty",cfg.tag+" — find "+cfg.targets+" objects hidden among "+cfg.total+" items.");
    setText("#dopHuntStatus","0 / "+cfg.targets+" found · Take your time.");
    huntNext.hidden=true;
    updateHuntProgress();
  }
  $("#dopHuntNew").addEventListener("click",newHunt);
  $("#dopHuntScene").addEventListener("click",e=>{
    const b=e.target.closest("[data-object-index]");if(!b||b.classList.contains("found")||huntLocked)return;
    const targetIndex=huntTargets.indexOf(b.dataset.object);
    if(targetIndex!==-1){
      b.classList.add("found");b.disabled=true;
      const tag=$("#dopHuntTargets").querySelector('[data-target-index="'+targetIndex+'"]');
      if(tag&&!tag.classList.contains("found")){tag.classList.add("found");huntFound++;}
      const needed=huntLevels[huntLevel-1].targets;
      updateHuntProgress();
      setText("#dopHuntStatus",huntFound+" / "+needed+" found · Nice spotting!");
      if(huntFound===needed){
        huntLocked=true;
        huntBoard.classList.remove("level-cleared");void huntBoard.offsetWidth;huntBoard.classList.add("level-cleared");
        setText("#dopHuntStatus","LEVEL "+huntLevel+" CLEARED! ✨🎉");
        saved.huntLevel=Math.max(Number(saved.huntLevel||1),Math.min(8,huntLevel+1));
        saved.hunts=(saved.hunts||0)+1;write();
        if(huntLevel<8){huntNext.hidden=false;setText("#dopHuntNext","Unlock level "+(huntLevel+1)+" →");}
        else setText("#dopHuntDifficulty","You conquered all 8 stages. You're a legendary finder!");
      }
    }else{
      b.classList.add("wrong-pick");
      setTimeout(()=>b.classList.remove("wrong-pick"),420);
      setText("#dopHuntStatus",huntFound+" / "+huntLevels[huntLevel-1].targets+" found · Not this one. Keep looking!");
    }
  });
  huntNext.addEventListener("click",()=>{if(huntLevel>=8)return;huntLevel++;saved.huntLevel=Math.max(Number(saved.huntLevel||1),huntLevel);write();newHunt();});
  newHunt();

  // Hyperfocus studio: room XP, level unlocks, creative challenges and ambient animations.
  const roomItems=["🪴","🧸","💡","📚","🖼️","🐈","🪩","🍓"];
  let roomState=saved.room||{color:"lilac",items:[]};
  roomState.items=roomState.items||[];
  let focusXP=Number(saved.focusXP||0),focusLevel=Number(saved.focusLevel||1);
  const focusThresholds=[0,5,12,22,35,52,72];
  const focusTools=$(".dop-focus-tools");
  const focusExtras=document.createElement("div");
  focusExtras.className="dop-focus-extras";
  focusExtras.innerHTML='<div class="dop-focus-level-card"><div class="dop-focus-level-top"><strong>✨ YOUR CREATOR LEVEL</strong><span id="dopFocusLevel">LEVEL 1</span></div><div class="dop-focus-xp-track"><span id="dopFocusXPFill"></span></div><p id="dopFocusXPText">0 / 5 creativity points to Level 2</p><div class="dop-focus-unlocks" id="dopFocusUnlocks">Next unlock: new room decorations</div></div><div class="dop-focus-challenge"><strong>🎯 Design challenge</strong><p id="dopFocusChallenge">Create a cozy reading nook with at least 3 objects.</p><button type="button" class="dop-quiet-action" id="dopNewChallenge">New challenge ↻</button><button type="button" class="dop-action" id="dopClaimChallenge" disabled>Complete challenge · +5 XP</button></div><div class="dop-focus-actions"><button type="button" class="dop-quiet-action" id="dopFocusShuffle">✨ Rearrange room</button><button type="button" class="dop-quiet-action" id="dopFocusUndo">↶ Undo last move</button><button type="button" class="dop-quiet-action" id="dopFocusSparkle">✦ Room sparkle</button></div><p class="dop-game-status" id="dopFocusCount">0 decorations placed</p>';
  focusTools.appendChild(focusExtras);
  const focusChallenges=[
    {label:"Create a cozy reading nook with at least 3 objects.",test:()=>roomState.items.length>=3},
    {label:"Build a plant corner: add at least 3 plants.",test:()=>roomState.items.filter(x=>x.emoji==="🪴").length>=3},
    {label:"Make a playful space with 5 decorations.",test:()=>roomState.items.length>=5},
    {label:"Create a calm night corner with a lamp and plushie.",test:()=>roomState.items.some(x=>x.emoji==="💡")&&roomState.items.some(x=>x.emoji==="🧸")},
    {label:"Make a tiny celebration room with 6 decorations.",test:()=>roomState.items.length>=6},
    {label:"Make a pet-friendly hideaway with a cat and a plant.",test:()=>roomState.items.some(x=>x.emoji==="🐈")&&roomState.items.some(x=>x.emoji==="🪴")}
  ];
  let focusChallengeIndex=0,challengeClaimed=false,roomUndo=null;
  const focusUnlocks=[
    {level:2,items:["🪴","🧸","💡","📚","🖼️","🐈","🪩","🍓","🦋","🪷"]},
    {level:3,items:["🎹","🪴","🧶","🪞"]},
    {level:4,items:["🛋️","🕯️","🪴","🎨"]},
    {level:5,items:["🌈","🪐","🦄","🎠"]},
    {level:6,items:["🏆","💎","🪄","🪽"]},
    {level:7,items:["👑","🌟","🪩","🦚"]}
  ];
  const allDecor=[["🪴","Plant"],["🧸","Plushie"],["💡","Lamp"],["📚","Books"],["🖼️","Art"],["🐈","Cat"],["🪩","Disco"],["🍓","Treat"],["🦋","Butterfly"],["🪷","Lotus"],["🎹","Piano"],["🧶","Yarn"],["🪞","Mirror"],["🛋️","Sofa"],["🕯️","Candle"],["🎨","Palette"],["🌈","Rainbow"],["🪐","Planet"],["🦄","Unicorn"],["🎠","Carousel"],["🏆","Trophy"],["💎","Gem"],["🪄","Magic wand"],["🪽","Wings"],["👑","Crown"],["🌟","Star"],["🦚","Peacock"]];
  function currentFocusLevel(){let level=1;focusThresholds.forEach((xp,i)=>{if(focusXP>=xp)level=i+1;});return Math.min(7,level);}
  function addFocusXP(amount){focusXP+=amount;focusLevel=currentFocusLevel();saved.focusXP=focusXP;saved.focusLevel=focusLevel;write();updateFocusProgress();if(focusLevel>Number(saved.focusLevelAnnounced||1)){saved.focusLevelAnnounced=focusLevel;write();focusTools.classList.remove("focus-level-up");void focusTools.offsetWidth;focusTools.classList.add("focus-level-up");setText("#dopFocusStatus","LEVEL UP! You're now Creator Level "+focusLevel+" 🎉");}}
  function updateFocusProgress(){
    focusLevel=currentFocusLevel();
    const start=focusThresholds[focusLevel-1]||0,next=focusThresholds[focusLevel]||start;
    const pct=focusLevel>=7?100:Math.round((focusXP-start)/(next-start)*100);
    setText("#dopFocusLevel","LEVEL "+focusLevel);
    $("#dopFocusXPFill").style.width=pct+"%";
    setText("#dopFocusXPText",focusLevel>=7?focusXP+" creativity points · MAX LEVEL!":(focusXP-start)+" / "+(next-start)+" creativity points to Level "+(focusLevel+1));
    const unlock=focusLevel<7?allDecor.filter((_,i)=>i===[9,13,17,21,25,26][focusLevel-1])[0]:null;
    setText("#dopFocusUnlocks",focusLevel>=7?"All decorations unlocked · Creator legend!":"Next unlock at Level "+(focusLevel+1)+": "+(unlock?unlock[0]+" "+unlock[1]:"new decorations and room styles"));
    const itemHost=$("#dopFocusItems");
    itemHost.innerHTML=allDecor.map((item,i)=>{
      const req=i<8?1:i<10?2:i<14?3:i<17?4:i<21?5:i<25?6:7;
      const locked=focusLevel<req;
      return '<button type="button" data-focus-item="'+item[0]+'" '+(locked?'disabled title="Unlock at Creator Level '+req+'"':'')+'>'+item[0]+' '+item[1]+(locked?' · L'+req:'')+'</button>';
    }).join("");
    $("#dopFocusClaimChallenge").disabled=challengeClaimed||!focusChallenges[focusChallengeIndex].test();
  }
  function saveRoom(){
    saved.room=roomState;saved.focusXP=focusXP;saved.focusLevel=focusLevel;write();
    setText("#dopFocusStatus","Room saved on this device. ✨");
    setText("#dopFocusCount",(roomState.items||[]).length+" decorations placed");
    updateFocusProgress();
  }
  function updateChallenge(){
    setText("#dopFocusChallenge",focusChallenges[focusChallengeIndex].label);
    $("#dopFocusClaimChallenge").disabled=challengeClaimed||!focusChallenges[focusChallengeIndex].test();
  }
  $("#dopNewChallenge").addEventListener("click",()=>{
    focusChallengeIndex=(focusChallengeIndex+1)%focusChallenges.length;challengeClaimed=false;updateChallenge();
  });
  $("#dopClaimChallenge").addEventListener("click",()=>{
    if(challengeClaimed||!focusChallenges[focusChallengeIndex].test())return;
    challengeClaimed=true;addFocusXP(5);setText("#dopFocusStatus","Challenge complete! +5 creativity points 🌟");updateChallenge();
  });
  $("#dopFocusShuffle").addEventListener("click",()=>{
    roomUndo=JSON.parse(JSON.stringify(roomState));
    roomState.items=roomState.items.map(x=>({...x,x:8+Math.random()*76,y:12+Math.random()*65}));
    saveRoom();renderRoom();addFocusXP(1);
  });
  $("#dopFocusUndo").addEventListener("click",()=>{
    if(!roomUndo){setText("#dopFocusStatus","Nothing to undo yet.");return;}
    roomState=roomUndo;roomUndo=null;saveRoom();renderRoom();
  });
  $("#dopFocusSparkle").addEventListener("click",()=>{
    const room=$("#dopFocusRoom");room.classList.remove("room-sparkle");void room.offsetWidth;room.classList.add("room-sparkle");
    setText("#dopFocusStatus","A little sparkle for your space ✨");
  });
  function renderRoom(){
    const room=$("#dopFocusRoom");room.dataset.roomColor=roomState.color||"lilac";room.dataset.roomLevel=focusLevel;
    room.querySelectorAll(".dop-focus-object").forEach(x=>x.remove());
    roomState.items=roomState.items.map(x=>typeof x==="string"?{emoji:x,x:10+Math.random()*72,y:15+Math.random()*55}:x);
    roomState.items.forEach((item,index)=>{
      const b=document.createElement("button");b.type="button";b.className="dop-focus-object";b.textContent=item.emoji;b.dataset.decorIndex=index;b.style.setProperty("--decor-delay",(index%7)*-.35+"s");b.setAttribute("aria-label","Move "+item.emoji+" or tap to remove");b.title="Drag to arrange · tap to remove";
      b.style.left=(item.x||10)+"%";b.style.top=(item.y||15)+"%";
      let startX=0,startY=0,originX=0,originY=0,moved=false;
      b.addEventListener("pointerdown",e=>{startX=e.clientX;startY=e.clientY;originX=parseFloat(b.style.left);originY=parseFloat(b.style.top);moved=false;b.setPointerCapture(e.pointerId);});
      b.addEventListener("pointermove",e=>{if(!b.hasPointerCapture(e.pointerId))return;const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)+Math.abs(dy)>6)moved=true;if(moved){const rect=room.getBoundingClientRect();b.style.left=Math.max(2,Math.min(88,originX+dx/rect.width*100))+"%";b.style.top=Math.max(5,Math.min(78,originY+dy/rect.height*100))+"%";}});
      b.addEventListener("pointerup",()=>{if(moved){roomUndo=JSON.parse(JSON.stringify(roomState));item.x=parseFloat(b.style.left);item.y=parseFloat(b.style.top);saveRoom();}else{roomUndo=JSON.parse(JSON.stringify(roomState));roomState.items.splice(index,1);saveRoom();renderRoom();}});
      room.appendChild(b);
    });
    $("#dopRoomColor").value=roomState.color||"lilac";
    setText("#dopFocusCount",(roomState.items||[]).length+" decorations placed");
    updateChallenge();
  }
  $("#dopFocusItems").addEventListener("click",e=>{
    const b=e.target.closest("[data-focus-item]");if(!b||b.disabled)return;
    roomUndo=JSON.parse(JSON.stringify(roomState));roomState.items.push({emoji:b.dataset.focusItem,x:12+Math.random()*70,y:15+Math.random()*55});
    saveRoom();renderRoom();addFocusXP(1);
  });
  $("#dopRoomColor").addEventListener("change",e=>{roomUndo=JSON.parse(JSON.stringify(roomState));roomState.color=e.target.value;saveRoom();renderRoom();addFocusXP(1);});
  $("#dopFocusClear").addEventListener("click",()=>{roomUndo=JSON.parse(JSON.stringify(roomState));roomState.items=[];saveRoom();renderRoom();});
  $("#dopFocusSave").addEventListener("click",saveRoom);
  updateFocusProgress();updateChallenge();renderRoom();

  // Bubble Pop: optional 20-second round with adjustable pace.
  let bubbleTick=null,bubbleScore=0,bubbleEnd=0;
  const bubbleArena=$("#dopBubbleArena");
  function bubbleFinish(){clearInterval(bubbleTick);bubbleArena.innerHTML="<span>Round complete! ✨</span>";const old=Number(saved.bubbleBest||0);if(bubbleScore>old){saved.bubbleBest=bubbleScore;write();}setText("#dopBubbleStatus","You popped "+bubbleScore+" bubbles · Best: "+Math.max(old,bubbleScore));$("#dopBubbleStart").disabled=false;}
  function spawnBubble(){const b=document.createElement("button");b.type="button";b.className="dop-bubble";b.textContent=["🫧","💜","✨","🩵"][Math.floor(Math.random()*4)];b.setAttribute("aria-label","Pop bubble");b.style.left=(5+Math.random()*78)+"%";b.style.top=(8+Math.random()*65)+"%";b.addEventListener("click",()=>{if(!b.isConnected)return;b.remove();bubbleScore++;setText("#dopBubbleStatus","Pops: "+bubbleScore+" · "+Math.max(0,Math.ceil((bubbleEnd-Date.now())/1000))+"s left");});bubbleArena.appendChild(b);}
  $("#dopBubbleStart").addEventListener("click",()=>{clearInterval(bubbleTick);bubbleScore=0;bubbleEnd=Date.now()+20000;bubbleArena.innerHTML="";$("#dopBubbleStart").disabled=true;const pace=$("#dopBubblePace").value;spawnBubble();bubbleTick=setInterval(()=>{if(Date.now()>=bubbleEnd){bubbleFinish();return;}spawnBubble();},pace==="calm"?1100:550);setTimeout(bubbleFinish,20000);setText("#dopBubbleStatus","Pops: 0 · 20s left");});

  // Pattern Party: repeat an increasingly long sequence.
  let pattern=[],patternInput=[],patternBest=Number(saved.patternBest||0),patternBusy=false;
  const patternButtons=$("#dopPatternButtons [data-pattern]");
  function flashPattern(){patternBusy=true;setText("#dopPatternDisplay","Watch the pattern…");let n=0;const show=()=>{if(n>=pattern.length){patternBusy=false;patternInput=[];setText("#dopPatternDisplay","Your turn! Repeat it.");return;}const b=patternButtons[pattern[n++]];b.classList.add("is-lit");setTimeout(()=>{b.classList.remove("is-lit");setTimeout(show,180);},420);};setTimeout(show,350);}
  $("#dopPatternStart").addEventListener("click",()=>{pattern=[Math.floor(Math.random()*4)];setText("#dopPatternStatus","Level 1 · Best: "+patternBest);flashPattern();});
  $("#dopPatternButtons").addEventListener("click",e=>{const b=e.target.closest("[data-pattern]");if(!b||patternBusy||!pattern.length)return;const chosen=Number(b.dataset.pattern);patternInput.push(chosen);if(chosen!==pattern[patternInput.length-1]){setText("#dopPatternDisplay","Almost! Start a new pattern.");pattern=[];setText("#dopPatternStatus","Best: "+patternBest);return;}if(patternInput.length===pattern.length){patternBest=Math.max(patternBest,pattern.length);saved.patternBest=patternBest;write();setText("#dopPatternStatus","Level "+pattern.length+" · Best: "+patternBest);pattern.push(Math.floor(Math.random()*4));setTimeout(flashPattern,550);}});
  
  // Star Catcher: catch a target that relocates around the arena.
  let starScore=0,starActive=false;
  const starTarget=$("#dopStarTarget");
  function moveStar(){starTarget.style.left=(5+Math.random()*78)+"%";starTarget.style.top=(5+Math.random()*70)+"%";}
  starTarget.addEventListener("click",()=>{if(!starActive)return;starScore++;setText("#dopStarStatus","Stars caught: "+starScore);moveStar();});
  $("#dopStarStart").addEventListener("click",()=>{starScore=0;starActive=true;starTarget.hidden=false;moveStar();setText("#dopStarStatus","Stars caught: 0 · Go!");$("#dopStarStart").disabled=true;setTimeout(()=>{starActive=false;starTarget.hidden=true;$("#dopStarStart").disabled=false;const old=Number(saved.starBest||0);if(starScore>old){saved.starBest=starScore;write();}setText("#dopStarStatus","Round complete: "+starScore+" · Best: "+Math.max(old,starScore));},20000);});

  // Respect the site's existing sound system; use a soft UI confirmation if available.
  root.addEventListener("click",e=>{
    if(e.target.closest(".dopamine-door,.dop-action,.dop-quiet-action")){
      try{if(window.btSound&&typeof window.btSound.play==="function")window.btSound.play("tap");}catch(_){}
    }
  });
})();