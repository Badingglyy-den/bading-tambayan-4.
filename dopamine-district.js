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
    if (id === "hunt" && !huntTargets.length) renderHuntRoom();
    if (id === "focus") renderDecorRoom();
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

  // Real-room hidden-object exploration. Objects are illustrated SVGs, not emoji tiles.
  const huntRooms=[
    {name:"THE KITCHEN",subtitle:"Find everyday kitchen things among the counters, cupboards, and table clutter.",targets:["mug","apple","spoon","soap","plant"],room:"kitchen",positions:[[9,67],[31,48],[55,72],[76,39],[88,72]]},
    {name:"THE BASEMENT",subtitle:"Search among stored boxes, old tools, and things left on the workbench.",targets:["flashlight","wrench","candle","key","book"],room:"basement",positions:[[12,65],[34,73],[53,47],[70,68],[88,42]]},
    {name:"THE BEDROOM",subtitle:"Look around the bed, bedside table, dresser, and personal belongings.",targets:["teddy","book","headphones","wallet","plant","candle"],room:"bedroom",positions:[[14,66],[32,44],[51,69],[72,48],[88,68],[63,25]]},
    {name:"THE GARAGE",subtitle:"Find the tools and useful bits hidden around the workbench and storage.",targets:["wrench","flashlight","key","candle","wallet","book"],room:"garage",positions:[[10,69],[27,45],[43,73],[59,49],[76,68],[89,43]]},
    {name:"THE LAUNDRY ROOM",subtitle:"Check around the washer, dryer, baskets, and laundry supplies.",targets:["sock","soap","mug","teddy","plant"],room:"laundry",positions:[[12,68],[29,45],[47,71],[64,43],[84,68]]},
    {name:"THE LIVING ROOM",subtitle:"Look around the sofa, TV, shelves, and things people leave behind.",targets:["remote","book","plant","mug","teddy","wallet"],room:"living",positions:[[10,68],[27,43],[45,69],[62,45],[83,69],[91,34]]}
  ];
  const huntRoomClutter={
    kitchen:["mug","apple","spoon","soap","plant","book","candle","key","wallet","mug","apple","spoon","soap","plant","book","candle","key"],
    basement:["flashlight","wrench","candle","key","book","remote","wallet","mug","headphones","flashlight","wrench","candle","key","book","remote","wallet","mug"],
    bedroom:["teddy","book","headphones","wallet","plant","candle","mug","soap","key","teddy","book","headphones","wallet","plant","candle","mug","soap"],
    garage:["wrench","flashlight","key","candle","wallet","book","remote","mug","spoon","wrench","flashlight","key","candle","wallet","book","remote","mug"],
    laundry:["sock","soap","mug","teddy","plant","book","wallet","key","headphones","sock","soap","mug","teddy","plant","book","wallet","key"],
    living:["remote","book","plant","mug","teddy","wallet","headphones","candle","key","remote","book","plant","mug","teddy","wallet","headphones","candle"]
  };
  const huntArt={
    mug:'<path d="M20 22h42v45a12 12 0 0 1-12 12H32a12 12 0 0 1-12-12z" fill="#f5eee4" stroke="#705b4b" stroke-width="4"/><path d="M62 32h9a12 12 0 0 1 0 24h-9" fill="none" stroke="#705b4b" stroke-width="5"/><path d="M31 14q-8-10 0-15M47 14q-8-10 0-15" fill="none" stroke="#b18b6b" stroke-width="4" stroke-linecap="round"/>',
    apple:'<path d="M45 22C13 7 7 43 20 68c12 24 30 18 26 8 3 10 21 16 34-7 14-27 1-57-28-47-4-2-5-2-7 0z" fill="#e85b52" stroke="#873c36" stroke-width="4"/><path d="M46 24q-1-18 13-23" fill="none" stroke="#65472f" stroke-width="6"/><path d="M51 13q19-16 30-3-10 14-30 3" fill="#6f9d62"/>',
    spoon:'<path d="M44 42 30 88" stroke="#9aa6ae" stroke-width="9" stroke-linecap="round"/><ellipse cx="52" cy="25" rx="16" ry="23" fill="#cbd4d9" stroke="#75838c" stroke-width="4"/>',
    key:'<circle cx="28" cy="31" r="17" fill="none" stroke="#d7a83f" stroke-width="9"/><path d="M42 43 81 82m-9-9 10-10m-20 2 9-9" stroke="#d7a83f" stroke-width="9" stroke-linecap="round"/>',
    book:'<path d="M12 20q22-8 38 5v59q-19-13-38-5z" fill="#e77e64" stroke="#704c45" stroke-width="4"/><path d="M50 25q17-13 39-5v59q-22-8-39 5z" fill="#78a9b5" stroke="#45636b" stroke-width="4"/><path d="M22 35q12-4 21 2m-21 9q12-4 21 2m18-11q14-8 22-4" stroke="#fff2d7" stroke-width="3"/>',
    flashlight:'<path d="M29 34h42v47H29z" rx="7" fill="#506b7d" stroke="#283f50" stroke-width="4"/><path d="M24 22h52l-7 14H31z" fill="#a7b9c3" stroke="#536b79" stroke-width="4"/><path d="M36 48h28" stroke="#dce9ed" stroke-width="4"/>',
    wrench:'<path d="M57 15a24 24 0 0 0-27 30L12 63a10 10 0 0 0 14 14l18-18a24 24 0 0 0 30-27L60 46 44 30z" fill="#a9b6bf" stroke="#53616a" stroke-width="5" stroke-linejoin="round"/>',
    sock:'<path d="M31 12h35v42q0 12 18 18 12 5 3 17H26q-12-4-6-17l11-15z" fill="#e7e3f3" stroke="#746c89" stroke-width="4"/><path d="M31 25h35" stroke="#a78ac8" stroke-width="8"/>',
    candle:'<rect x="27" y="33" width="43" height="54" rx="7" fill="#f0d9a6" stroke="#a88a5a" stroke-width="4"/><path d="M48 33q-13-15 0-28 14 14 0 28" fill="#f6a64d" stroke="#d67c38" stroke-width="3"/><path d="M48 34v-9" stroke="#604c3d" stroke-width="3"/>',
    remote:'<rect x="27" y="8" width="43" height="82" rx="13" fill="#343d4c" stroke="#1d2734" stroke-width="4"/><circle cx="48" cy="27" r="7" fill="#e86e68"/><g fill="#c4cbd3"><circle cx="39" cy="47" r="4"/><circle cx="57" cy="47" r="4"/><circle cx="39" cy="62" r="4"/><circle cx="57" cy="62" r="4"/></g>',
    teddy:'<circle cx="29" cy="22" r="13" fill="#b9825c"/><circle cx="68" cy="22" r="13" fill="#b9825c"/><circle cx="49" cy="43" r="31" fill="#c8956d" stroke="#80583f" stroke-width="4"/><ellipse cx="49" cy="52" rx="16" ry="12" fill="#f0d4b6"/><circle cx="38" cy="39" r="4" fill="#392e2b"/><circle cx="60" cy="39" r="4" fill="#392e2b"/><path d="M45 52q4 5 8 0" fill="none" stroke="#6b4436" stroke-width="3"/>',
    headphones:'<path d="M18 54V43a31 31 0 0 1 62 0v11" fill="none" stroke="#46556b" stroke-width="9"/><rect x="10" y="49" width="20" height="34" rx="8" fill="#7f9ac7" stroke="#46556b" stroke-width="4"/><rect x="68" y="49" width="20" height="34" rx="8" fill="#7f9ac7" stroke="#46556b" stroke-width="4"/>',
    wallet:'<rect x="12" y="25" width="78" height="52" rx="9" fill="#8b5f49" stroke="#533b32" stroke-width="4"/><path d="M16 37h68v28H16z" fill="#a9785d"/><rect x="59" y="43" width="30" height="17" rx="5" fill="#d4ad70"/><circle cx="69" cy="51" r="3" fill="#725234"/>',
    plant:'<path d="M30 52h42l-6 38H36z" fill="#c47c56" stroke="#83503d" stroke-width="4"/><path d="M50 53V17m0 22Q18 39 20 12q26-3 30 27m0-7q4-29 31-26 1 28-31 34m-1-9Q38 3 47 1q18 9 3 30" fill="#63966a" stroke="#3e6b4c" stroke-width="4" stroke-linejoin="round"/>',
    soap:'<rect x="24" y="25" width="53" height="65" rx="10" fill="#9acbd2" stroke="#527e86" stroke-width="4"/><rect x="39" y="14" width="24" height="13" rx="3" fill="#e5e8e7" stroke="#527e86" stroke-width="3"/><path d="M36 52h28" stroke="#fff" stroke-width="4"/>'
  };
  function huntSvg(type){
    return '<svg viewBox="0 0 100 100" role="img" aria-hidden="true" focusable="false">'+(huntArt[type]||huntArt.key)+'</svg>';
  }
  const huntRoomDecor={
    kitchen:'<div class="room-window"></div><div class="room-cabinet upper"></div><div class="room-cabinet lower"></div><div class="room-counter"></div><div class="room-fridge"></div><div class="room-table"></div><div class="room-stool"></div><div class="room-sink"></div>',
    basement:'<div class="room-pipe"></div><div class="room-shelf"></div><div class="room-box box-a"></div><div class="room-box box-b"></div><div class="room-workbench"></div><div class="room-toolboard"></div><div class="room-lamp"></div>',
    bedroom:'<div class="room-window"></div><div class="room-bed"><span></span></div><div class="room-bedside"></div><div class="room-dresser"></div><div class="room-rug"></div><div class="room-wardrobe"></div>',
    garage:'<div class="room-garage-door"></div><div class="room-workbench"></div><div class="room-shelf"></div><div class="room-box box-a"></div><div class="room-box box-b"></div><div class="room-bike"></div><div class="room-toolboard"></div>',
    laundry:'<div class="room-window"></div><div class="room-washer"></div><div class="room-dryer"></div><div class="room-shelf"></div><div class="room-basket"></div><div class="room-counter"></div><div class="room-cabinet upper"></div>',
    living:'<div class="room-window"></div><div class="room-sofa"></div><div class="room-coffee-table"></div><div class="room-tv"></div><div class="room-bookcase"></div><div class="room-rug"></div><div class="room-side-table"></div>'
  };
  let huntLevel=Math.max(1,Math.min(huntRooms.length,Number(saved.huntLevel||1))),huntFound=0,huntLocked=false,huntTargets=[];
  const huntNext=$("#dopHuntNext");
  function renderHuntRoom(){
    const cfg=huntRooms[huntLevel-1],scene=$("#dopHuntScene");
    huntTargets=cfg.targets.slice();huntFound=0;huntLocked=false;
    scene.dataset.room=cfg.room;
    scene.innerHTML='<div class="hunt-room-wall"><div class="hunt-room-details">'+huntRoomDecor[cfg.room]+'</div><div class="hunt-room-floor"></div><div class="hunt-room-light"></div><div class="hunt-room-wall-art"></div><div class="hunt-room-trim"></div></div><div class="hunt-room-objects">'+cfg.targets.map((item,i)=>'<button type="button" class="hunt-room-object" data-hunt-object="'+item+'" style="--obj-x:'+cfg.positions[i][0]+'%;--obj-y:'+cfg.positions[i][1]+'%;--obj-tilt:'+([-8,5,-4,7,-6,3,9,-3][i%8])+'deg" aria-label="Find the '+item+'">'+huntSvg(item)+'</button>').join("")+shuffle(huntRoomClutter[cfg.room].filter(item=>!cfg.targets.includes(item))).slice(0,12).map((item,i)=>'<button type="button" class="hunt-room-prop prop-'+i+'" data-hunt-decoy="'+item+'" style="--prop-x:'+([17,39,66,84,24,51,76,11,31,58,72,91,45,6,82,63,28][i])+'%;--prop-y:'+([24,17,22,57,82,84,78,47,62,35,11,73,91,89,43,56,7][i])+'%;--prop-turn:'+([-12,8,4,-7,11,-5,14,-3,6,-10,3,9,-8,5,-4,12,-6][i])+'deg" aria-label="Decorative '+item+'">'+huntSvg(item)+'</button>').join("")+'</div>';
    $("#dopHuntTargets").innerHTML=cfg.targets.map((item,i)=>'<span class="dop-hunt-target" data-target-index="'+i+'">'+huntSvg(item)+'<b>'+item+'</b></span>').join("");
    setText("#dopHuntLevel","ROOM "+huntLevel+" · "+cfg.name);
    setText("#dopHuntDifficulty",cfg.subtitle);
    setText("#dopHuntStatus","0 / "+cfg.targets.length+" found · Explore the room.");
    huntNext.hidden=true;updateHuntProgress();
  }
  function updateHuntProgress(){
    const pct=Math.round(huntFound/huntTargets.length*100);
    $("#dopHuntProgressFill").style.width=pct+"%";
    setText("#dopHuntProgressText",huntFound+" of "+huntTargets.length+" found");
    setText("#dopHuntLevelCount","ROOM "+huntLevel+" / "+huntRooms.length);
  }
  $("#dopHuntNew").addEventListener("click",renderHuntRoom);
  $("#dopHuntScene").addEventListener("click",e=>{
    if(huntLocked)return;
    const decoy=e.target.closest("[data-hunt-decoy]");
    if(decoy){
      if(decoy.dataset.missed==="true")return;
      decoy.dataset.missed="true";decoy.classList.add("wrong-pick");
      setText("#dopHuntStatus","That's just room clutter — keep looking for an item on your list.");
      window.setTimeout(()=>decoy.classList.remove("wrong-pick"),520);
      return;
    }
    const b=e.target.closest("[data-hunt-object]");if(!b||b.classList.contains("found"))return;
    b.classList.add("found");b.disabled=true;
    const idx=huntTargets.indexOf(b.dataset.huntObject),tag=$("#dopHuntTargets").querySelector('[data-target-index="'+idx+'"]');
    if(tag)tag.classList.add("found");
    huntFound++;updateHuntProgress();
    setText("#dopHuntStatus",huntFound+" / "+huntTargets.length+" found · Great spotting!");
    if(huntFound===huntTargets.length){
      huntLocked=true;$(".dop-hunt-board").classList.add("level-cleared");
      saved.huntLevel=Math.max(Number(saved.huntLevel||1),Math.min(huntRooms.length,huntLevel+1));
      saved.huntRoomsCleared=Math.max(Number(saved.huntRoomsCleared||0),huntLevel);write();
      setText("#dopHuntStatus","ROOM CLEARED! You found everything. ✨");
      if(huntLevel<huntRooms.length){huntNext.hidden=false;setText("#dopHuntNext","Explore "+huntRooms[huntLevel].name+" →");}
      else setText("#dopHuntDifficulty","Every room explored. You're a hidden-object champion!");
    }
  });
  huntNext.addEventListener("click",()=>{if(huntLevel>=huntRooms.length)return;huntLevel++;saved.huntLevel=huntLevel;write();renderHuntRoom();});
  renderHuntRoom();

  // Hyperfocus Interior Studio: decorate a real illustrated room with furniture and finishes.
  const roomTypes={
    living:{label:"Living room",wall:"#eadfcf",floor:"#b98d6c"},
    bedroom:{label:"Bedroom",wall:"#d9d8ef",floor:"#b68f79"},
    kitchen:{label:"Kitchen",wall:"#e5eadf",floor:"#b9a28a"},
    studio:{label:"Creative studio",wall:"#dce8ed",floor:"#a98b73"}
  };
  const furniture={
    sofa:{label:"Sofa",category:"Seating",svg:'<rect x="8" y="36" width="84" height="34" rx="9" fill="#668c9c"/><rect x="4" y="26" width="92" height="30" rx="10" fill="#7da8b5"/><rect x="12" y="30" width="34" height="22" rx="7" fill="#a9c5c9"/><rect x="54" y="30" width="34" height="22" rx="7" fill="#a9c5c9"/><path d="M18 68v12m64-12v12" stroke="#604a3c" stroke-width="6"/>'},
    bed:{label:"Bed",category:"Seating",svg:'<rect x="8" y="36" width="84" height="40" rx="5" fill="#8c718f"/><rect x="12" y="24" width="76" height="32" rx="7" fill="#f1e8e0"/><rect x="16" y="28" width="29" height="18" rx="5" fill="#fff"/><rect x="50" y="28" width="32" height="18" rx="5" fill="#fff"/><path d="M15 75v10m70-10v10" stroke="#594b48" stroke-width="5"/>'},
    table:{label:"Dining table",category:"Tables",svg:'<rect x="12" y="25" width="76" height="15" rx="4" fill="#a66e4c"/><path d="M22 39v45m56-45v45" stroke="#75513c" stroke-width="7"/>'},
    coffee:{label:"Coffee table",category:"Tables",svg:'<rect x="10" y="35" width="80" height="13" rx="5" fill="#c28b62"/><path d="M20 47v33m60-33v33" stroke="#76543d" stroke-width="6"/>'},
    bookshelf:{label:"Bookshelf",category:"Storage",svg:'<rect x="18" y="8" width="64" height="82" rx="4" fill="#9b6849"/><path d="M18 35h64M18 62h64" stroke="#704a35" stroke-width="6"/><path d="M25 13v18m12-18v18m12-18v18m12-18v18m12-18v18M25 41v17m12-17v17m12-17v17m12-17v17" stroke="#e3b76e" stroke-width="8"/>'},
    wardrobe:{label:"Wardrobe",category:"Storage",svg:'<rect x="15" y="6" width="70" height="86" rx="5" fill="#a87959"/><path d="M50 8v84" stroke="#694b3b" stroke-width="4"/><circle cx="44" cy="49" r="3" fill="#e5d0a4"/><circle cx="57" cy="49" r="3" fill="#e5d0a4"/>'},
    plant:{label:"Potted plant",category:"Decor",svg:'<path d="M28 56h44l-7 34H35z" fill="#bb7955"/><path d="M50 58V15m0 28Q12 43 18 12q29-4 32 31m0-5q6-32 34-27 0 29-34 37" fill="#63956a" stroke="#47754e" stroke-width="4"/>'},
    lamp:{label:"Floor lamp",category:"Lighting",svg:'<path d="M50 40v47m-22 0h44" stroke="#745e4b" stroke-width="6"/><path d="M25 40 36 9h28l11 31z" fill="#f3d58e" stroke="#9b8158" stroke-width="4"/>'},
    rug:{label:"Area rug",category:"Decor",svg:'<rect x="7" y="20" width="86" height="60" rx="13" fill="#c77f83" stroke="#8f5c68" stroke-width="4"/><path d="M18 30h64v40H18z" fill="none" stroke="#f4d8bd" stroke-width="4" stroke-dasharray="5 4"/>'},
    painting:{label:"Wall art",category:"Wall",svg:'<rect x="10" y="10" width="80" height="76" rx="3" fill="#9b6849"/><rect x="17" y="17" width="66" height="62" fill="#e8d9b8"/><circle cx="59" cy="35" r="13" fill="#e9a75c"/><path d="m19 70 22-26 12 14 11-12 18 24z" fill="#6c9477"/>'},
    mirror:{label:"Mirror",category:"Wall",svg:'<rect x="23" y="5" width="54" height="88" rx="25" fill="#a47752"/><rect x="30" y="12" width="40" height="74" rx="20" fill="#a9d0d9" stroke="#e7f2ed" stroke-width="4"/>'},
    fridge:{label:"Refrigerator",category:"Kitchen",svg:'<rect x="22" y="5" width="56" height="88" rx="6" fill="#d7e0df" stroke="#829795" stroke-width="4"/><path d="M22 43h56" stroke="#829795" stroke-width="4"/><path d="M68 18v17m0 16v18" stroke="#829795" stroke-width="4" stroke-linecap="round"/>'},
    stove:{label:"Stove",category:"Kitchen",svg:'<rect x="10" y="24" width="80" height="66" rx="7" fill="#c8d1d0" stroke="#7f8d8b" stroke-width="4"/><rect x="17" y="9" width="66" height="20" rx="4" fill="#e9efed"/><circle cx="32" cy="19" r="6" fill="#626e70"/><circle cx="52" cy="19" r="6" fill="#626e70"/><circle cx="72" cy="19" r="6" fill="#626e70"/>'},
    counter:{label:"Kitchen counter",category:"Kitchen",svg:'<rect x="7" y="27" width="86" height="16" rx="4" fill="#d7c4a8"/><rect x="12" y="43" width="76" height="45" fill="#9d806b"/><path d="M20 48v36m60-36v36" stroke="#d6b899" stroke-width="4"/>'},
    desk:{label:"Writing desk",category:"Tables",svg:'<rect x="8" y="27" width="84" height="14" rx="3" fill="#a66e4c"/><path d="M17 41v47m66-47v47" stroke="#75513c" stroke-width="6"/>'},
    chair:{label:"Chair",category:"Seating",svg:'<rect x="25" y="8" width="50" height="44" rx="7" fill="#7c9c9d"/><rect x="18" y="49" width="64" height="13" rx="5" fill="#668181"/><path d="M26 61v28m48-28v28" stroke="#665044" stroke-width="6"/>'},
    curtains:{label:"Curtains",category:"Window",svg:'<path d="M8 8h84v78H8z" fill="#b4d5df" stroke="#9b7659" stroke-width="5"/><path d="M8 8q22 15 18 78H8zm84 0Q70 23 74 86h18z" fill="#b57d91"/>'},
    ceiling:{label:"Ceiling light",category:"Lighting",svg:'<path d="M50 4v24" stroke="#755d4d" stroke-width="5"/><path d="M22 30h56L67 58H33z" fill="#f2d48c" stroke="#a88b58" stroke-width="4"/>'}
  };
  const roomPalette={
    living:["#eadfcf","#b98d6c"],bedroom:["#d9d8ef","#b68f79"],kitchen:["#e5eadf","#b9a28a"],studio:["#dce8ed","#a98b73"]
  };
  let decorState=saved.decorRoom||{type:"living",wall:0,floor:0,items:[]};
  decorState.items=decorState.items||[];
  let decorUndo=null;
  const roomWallColors=["#eadfcf","#d9d8ef","#d9eadf","#f3d9cc","#d4e5ef","#e6dfd0"];
  const roomFloorColors=["#b98d6c","#c7a27d","#a98162","#8d7969","#c2ad8d"];
  function furnitureSvg(type){return '<svg viewBox="0 0 100 100" aria-hidden="true">'+(furniture[type]?.svg||furniture.plant.svg)+'</svg>';}
  function saveDecor(){saved.decorRoom=decorState;write();setText("#dopDecorStatus","Your room is saved on this device.");setText("#dopDecorCount",decorState.items.length+" pieces in your room");}
  function renderDecorRoom(){
    const stage=$("#dopDecorRoom");stage.dataset.roomType=decorState.type;setText("#dopDecorRoomTitle",roomTypes[decorState.type].label);
    stage.style.setProperty("--wall-color",roomWallColors[decorState.wall||0]);
    stage.style.setProperty("--floor-color",roomFloorColors[decorState.floor||0]);
    stage.querySelectorAll(".decor-piece").forEach(x=>x.remove());
    decorState.items.forEach((item,index)=>{
      const piece=document.createElement("button");piece.type="button";piece.className="decor-piece decor-"+item.type;
      piece.dataset.decorIndex=index;piece.style.left=item.x+"%";piece.style.top=item.y+"%";
      piece.innerHTML=furnitureSvg(item.type)+'<span>'+furniture[item.type].label+'</span>';
      piece.setAttribute("aria-label",furniture[item.type].label+". Drag to move; tap to select.");
      let sx=0,sy=0,ox=0,oy=0,moved=false;
      piece.addEventListener("pointerdown",e=>{sx=e.clientX;sy=e.clientY;ox=item.x;oy=item.y;moved=false;piece.setPointerCapture(e.pointerId);});
      piece.addEventListener("pointermove",e=>{if(!piece.hasPointerCapture(e.pointerId))return;let dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)+Math.abs(dy)>6)moved=true;if(moved){let r=stage.getBoundingClientRect();piece.style.left=Math.max(3,Math.min(88,ox+dx/r.width*100))+"%";piece.style.top=Math.max(8,Math.min(83,oy+dy/r.height*100))+"%";}});
      piece.addEventListener("pointerup",()=>{if(moved){decorUndo=JSON.parse(JSON.stringify(decorState));item.x=parseFloat(piece.style.left);item.y=parseFloat(piece.style.top);saveDecor();}else{piece.classList.toggle("selected");}});
      stage.appendChild(piece);
    });
    $("#dopDecorRoomType").value=decorState.type;
    $("#dopDecorWall").value=String(decorState.wall||0);
    $("#dopDecorFloor").value=String(decorState.floor||0);
    setText("#dopDecorCount",decorState.items.length+" pieces in your room");
  }
  function renderFurnitureCatalog(category){
    const host=$("#dopDecorCatalog");
    host.innerHTML=Object.keys(furniture).filter(key=>category==="All"||furniture[key].category===category).map(key=>'<button type="button" class="decor-catalog-item" data-add-furniture="'+key+'">'+furnitureSvg(key)+'<span>'+furniture[key].label+'</span></button>').join("");
  }
  $("#dopDecorCategory").addEventListener("change",e=>renderFurnitureCatalog(e.target.value));
  $("#dopDecorCatalog").addEventListener("click",e=>{
    const b=e.target.closest("[data-add-furniture]");if(!b)return;
    decorUndo=JSON.parse(JSON.stringify(decorState));
    const type=b.dataset.addFurniture;
    decorState.items.push({type,x:15+Math.random()*65,y:38+Math.random()*42});
    saveDecor();renderDecorRoom();
  });
  $("#dopDecorRoomType").addEventListener("change",e=>{decorUndo=JSON.parse(JSON.stringify(decorState));decorState.type=e.target.value;saveDecor();renderDecorRoom();});
  $("#dopDecorWall").addEventListener("change",e=>{decorUndo=JSON.parse(JSON.stringify(decorState));decorState.wall=Number(e.target.value);saveDecor();renderDecorRoom();});
  $("#dopDecorFloor").addEventListener("change",e=>{decorUndo=JSON.parse(JSON.stringify(decorState));decorState.floor=Number(e.target.value);saveDecor();renderDecorRoom();});
  $("#dopDecorUndo").addEventListener("click",()=>{if(!decorUndo){setText("#dopDecorStatus","Nothing to undo yet.");return;}decorState=decorUndo;decorUndo=null;saveDecor();renderDecorRoom();});
  $("#dopDecorClear").addEventListener("click",()=>{decorUndo=JSON.parse(JSON.stringify(decorState));decorState.items=[];saveDecor();renderDecorRoom();});
  $("#dopDecorSave").addEventListener("click",saveDecor);
  renderFurnitureCatalog("All");renderDecorRoom();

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