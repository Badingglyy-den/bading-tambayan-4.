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

  // Hard-mode hidden object hunt with progressive levels and persistent best level.
  const huntPool=[...new Set(["🔑","🍓","🧸","⭐","🪴","📎","🧦","🎧","🕯️","🐸","📚","🪙","🧁","🧩","🪄","🌼","🧢","🫧","🖊️","🐱","🍋","🧤","🪥","🧵","🎲","🪶","🧸","🥝","🧷","🧃","🪴","🧼","🪙","🪭","🪇","🪁","🍄","🦋","🧿","🪻","🧯","🧺","🪴","🥨","🪫","🧩","🪞","🪬","🧸","🪙","🧦","🧢","🧃","🪄","🧵","🪥","🧤","🎀","🪇","🧁"] )];
  const huntLevels=[
    {name:"CLUTTERED DESK",targets:6,total:30},
    {name:"MESSY BEDROOM",targets:7,total:36},
    {name:"CHAOTIC STORAGE",targets:8,total:42},
    {name:"THE ULTIMATE MESS",targets:9,total:48}
  ];
  let huntLevel=Math.max(1,Math.min(4,Number(saved.huntLevel||1))),huntTargets=[],huntFound=0,huntLocked=false;
  const huntNext=$("#dopHuntNext");
  function newHunt(){
    const cfg=huntLevels[huntLevel-1];
    const pool=shuffle(huntPool).slice(0,cfg.total);
    huntTargets=shuffle(pool).slice(0,cfg.targets);
    huntFound=0;huntLocked=false;
    const objects=shuffle(pool);
    $("#dopHuntTargets").innerHTML=huntTargets.map((x,i)=>'<span class="dop-hunt-target" data-target-index="'+i+'">'+x+'</span>').join("");
    $("#dopHuntScene").innerHTML=objects.map((x,n)=>'<button class="dop-hunt-object" type="button" data-object-index="'+n+'" data-object="'+x+'" aria-label="Inspect clutter item '+(n+1)+'">'+x+'</button>').join("");
    setText("#dopHuntLevel","LEVEL "+huntLevel+" · "+cfg.name);
    setText("#dopHuntDifficulty","Find all "+cfg.targets+" objects hidden among "+cfg.total+" items.");
    setText("#dopHuntStatus","0 / "+cfg.targets+" found · Level "+huntLevel);
    huntNext.hidden=true;
  }
  $("#dopHuntNew").addEventListener("click",newHunt);
  $("#dopHuntScene").addEventListener("click",e=>{
    const b=e.target.closest("[data-object-index]");if(!b||b.classList.contains("found")||huntLocked)return;
    const item=b.dataset.object;
    const targetIndex=huntTargets.indexOf(item);
    if(targetIndex!==-1){
      b.classList.add("found");b.disabled=true;
      const tag=$("#dopHuntTargets").querySelector('[data-target-index="'+targetIndex+'"]');
      if(tag&&!tag.classList.contains("found")){tag.classList.add("found");huntFound++;}
      const needed=huntLevels[huntLevel-1].targets;
      setText("#dopHuntStatus",huntFound+" / "+needed+" found · Level "+huntLevel);
      if(huntFound===needed){
        huntLocked=true;
        setText("#dopHuntStatus","LEVEL "+huntLevel+" CLEARED! 🎉");
        saved.huntLevel=Math.max(Number(saved.huntLevel||1),Math.min(4,huntLevel+1));
        saved.hunts=(saved.hunts||0)+1;write();
        if(huntLevel<4){huntNext.hidden=false;setText("#dopHuntNext","Unlock level "+(huntLevel+1)+" →");}
        else setText("#dopHuntDifficulty","You conquered the ultimate mess. Restart to play again!");
      }
    } else {
      b.classList.add("wrong-pick");
      setTimeout(()=>b.classList.remove("wrong-pick"),380);
      setText("#dopHuntStatus",huntFound+" / "+huntLevels[huntLevel-1].targets+" found · Not a target—keep searching!");
    }
  });
  huntNext.addEventListener("click",()=>{if(huntLevel>=4)return;huntLevel++;saved.huntLevel=Math.max(Number(saved.huntLevel||1),huntLevel);write();newHunt();});
  newHunt();

  // Hyperfocus room builder.
  const roomItems=["🪴","🧸","💡","📚","🖼️","🐈","🪩","🍓"];
  let roomState=saved.room||{color:"lilac",items:[]};
  // Add a design studio toolbar with rotating challenges and layout controls.
  const focusTools=$(".dop-focus-tools");
  const focusExtras=document.createElement("div");
  focusExtras.className="dop-focus-extras";
  focusExtras.innerHTML='<div class="dop-focus-challenge"><strong>✨ Design challenge</strong><p id="dopFocusChallenge">Create a cozy reading nook with at least 3 objects.</p><button type="button" class="dop-quiet-action" id="dopNewChallenge">New challenge ↻</button></div><div class="dop-focus-actions"><button type="button" class="dop-quiet-action" id="dopFocusShuffle">Rearrange room</button><button type="button" class="dop-quiet-action" id="dopFocusUndo">Undo last move</button></div><p class="dop-game-status" id="dopFocusCount">0 decorations placed</p>';
  focusTools.appendChild(focusExtras);
  const focusChallenges=["Create a cozy reading nook with at least 3 objects.","Build a plant corner: add 3 or more plants.","Make a playful space with 5 different decorations.","Create a calm night corner with a lamp and plushie.","Make a tiny celebration room with 4 decorations."];
  let focusChallengeIndex=0, roomUndo=null, dragMoved=false;
  function saveRoom(){saved.room=roomState;write();setText("#dopFocusStatus","Room saved on this device. ✨");setText("#dopFocusCount",(roomState.items||[]).length+" decorations placed");}
  $("#dopNewChallenge").addEventListener("click",()=>{
    focusChallengeIndex=(focusChallengeIndex+1)%focusChallenges.length;
    setText("#dopFocusChallenge",focusChallenges[focusChallengeIndex]);
  });
  $("#dopFocusShuffle").addEventListener("click",()=>{
    roomUndo=JSON.parse(JSON.stringify(roomState));
    roomState.items=(roomState.items||[]).map(x=>typeof x==="string"?{emoji:x,x:8+Math.random()*76,y:12+Math.random()*65}:({...x,x:8+Math.random()*76,y:12+Math.random()*65}));
    saveRoom();renderRoom();
  });
  $("#dopFocusUndo").addEventListener("click",()=>{
    if(!roomUndo){setText("#dopFocusStatus","Nothing to undo yet.");return;}
    roomState=roomUndo;roomUndo=null;saveRoom();renderRoom();
  });
  function renderRoom(){
    const room=$("#dopFocusRoom");room.dataset.roomColor=roomState.color||"lilac";
    room.querySelectorAll(".dop-focus-object").forEach(x=>x.remove());
    roomState.items=(roomState.items||[]).map(x=>typeof x==="string"?{emoji:x,x:10+Math.random()*72,y:15+Math.random()*55}:x);
    roomState.items.forEach((item,index)=>{
      const b=document.createElement("button");b.type="button";b.className="dop-focus-object";b.textContent=item.emoji;b.setAttribute("aria-label","Move "+item.emoji+" or tap to remove");b.title="Drag to arrange · tap to remove";
      b.style.left=(item.x||10)+"%";b.style.top=(item.y||15)+"%";
      let startX=0,startY=0,originX=0,originY=0,moved=false;
      b.addEventListener("pointerdown",e=>{startX=e.clientX;startY=e.clientY;originX=parseFloat(b.style.left);originY=parseFloat(b.style.top);moved=false;b.setPointerCapture(e.pointerId);});
      b.addEventListener("pointermove",e=>{if(!b.hasPointerCapture(e.pointerId))return;const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)+Math.abs(dy)>6)moved=true;if(moved){const rect=room.getBoundingClientRect();b.style.left=Math.max(2,Math.min(88,originX+dx/rect.width*100))+"%";b.style.top=Math.max(5,Math.min(78,originY+dy/rect.height*100))+"%";}});
      b.addEventListener("pointerup",()=>{if(moved){roomUndo=JSON.parse(JSON.stringify(roomState));item.x=parseFloat(b.style.left);item.y=parseFloat(b.style.top);saveRoom();}else{roomUndo=JSON.parse(JSON.stringify(roomState));roomState.items.splice(index,1);saveRoom();renderRoom();}});
      room.appendChild(b);
    });
    $("#dopRoomColor").value=roomState.color||"lilac";
    setText("#dopFocusCount",(roomState.items||[]).length+" decorations placed");
  }
  function saveRoom(){saved.room=roomState;write();setText("#dopFocusStatus","Room saved on this device. ✨");}
  $("#dopFocusItems").addEventListener("click",e=>{
    const b=e.target.closest("[data-focus-item]");if(!b)return;
    roomUndo=JSON.parse(JSON.stringify(roomState));roomState.items.push({emoji:b.dataset.focusItem,x:12+Math.random()*70,y:15+Math.random()*55});saveRoom();renderRoom();
  });
  $("#dopRoomColor").addEventListener("change",e=>{roomState.color=e.target.value;saveRoom();renderRoom();});
  $("#dopFocusClear").addEventListener("click",()=>{roomUndo=JSON.parse(JSON.stringify(roomState));roomState.items=[];saveRoom();renderRoom();});
  $("#dopFocusSave").addEventListener("click",saveRoom);
  renderRoom();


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