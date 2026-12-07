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
  const write = () => {
    if (!window.tambayanProgress?.accountProgressReady) {
      try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (_) {}
    }
    window.tambayanProgress?.setGameSave?.("dopamine-district", saved);
  };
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

  // Memory Under Pressure: progressively longer number recall with a shrinking answer timer.
  let memoryAnswer="",memoryLevel=1,memoryDeadline=0,memoryTimer=null,memoryRunId=0;
  const memoryStart=$("#dopMemoryStart"),memoryCheck=$("#dopMemoryCheck"),memoryInput=$("#dopMemoryInput"),memoryDisplay=$("#dopMemoryNumber");
  function memoryChallenge(level){
    return {digits:Math.min(3+level-1,9),preview:Math.max(620,1650-(level-1)*110),answerSeconds:Math.max(3,9-Math.floor((level-1)/2))};
  }
  function memoryStatus(){
    const best=Number(saved.memoryPressureBest||0);
    const cfg=memoryChallenge(memoryLevel);
    setText("#dopMemoryStatus","Level "+memoryLevel+" · "+cfg.digits+" digits · "+cfg.answerSeconds+"s to answer · Best: "+best);
  }
  function stopMemoryTimer(){
    if(memoryTimer){clearInterval(memoryTimer);memoryTimer=null;}
  }
  function finishMemoryRound(message){
    stopMemoryTimer();memoryRunId++;memoryDeadline=0;memoryAnswer="";memoryLevel=1;
    memoryInput.disabled=true;memoryCheck.disabled=true;memoryStart.disabled=false;
    setText("#dopMemoryStatus",message+" · Best level: "+Number(saved.memoryPressureBest||0)+". Press Start for another attempt.");
  }
  memoryStart.addEventListener("click",()=>{
    stopMemoryTimer();
    const runId=++memoryRunId,cfg=memoryChallenge(memoryLevel);
    memoryAnswer=Array.from({length:cfg.digits},(_,i)=>i===0?String(1+Math.floor(Math.random()*9)):String(Math.floor(Math.random()*10))).join("");
    memoryInput.value="";memoryInput.maxLength=cfg.digits;memoryInput.disabled=true;memoryCheck.disabled=true;memoryStart.disabled=true;
    memoryDisplay.textContent=memoryAnswer;
    setText("#dopMemoryStatus","Memorize "+cfg.digits+" digits · Level "+memoryLevel);
    setTimeout(()=>{
      if(runId!==memoryRunId)return;
      memoryDisplay.textContent="•••••••••".slice(0,cfg.digits);
      memoryInput.disabled=false;memoryCheck.disabled=false;memoryInput.focus();
      memoryDeadline=Date.now()+cfg.answerSeconds*1000;
      const updateClock=()=>{
        if(runId!==memoryRunId)return;
        const left=Math.max(0,Math.ceil((memoryDeadline-Date.now())/1000));
        setText("#dopMemoryStatus","Level "+memoryLevel+" · "+cfg.digits+" digits · "+left+"s left · Best: "+Number(saved.memoryPressureBest||0));
        if(left<=0)finishMemoryRound("Time's up! The number was "+memoryAnswer);
      };
      updateClock();memoryTimer=setInterval(updateClock,200);
    },cfg.preview);
  });
  function checkMemoryAnswer(){
    if(!memoryAnswer||memoryInput.disabled)return;
    if(Date.now()>=memoryDeadline){finishMemoryRound("Time's up! The number was "+memoryAnswer);return;}
    if(memoryInput.value.trim()!==memoryAnswer){
      const answer=memoryAnswer;
      memoryLevel=1;
      finishMemoryRound("Not quite — the number was "+answer);
      return;
    }
    stopMemoryTimer();memoryRunId++;memoryAnswer="";memoryDeadline=0;
    saved.memoryWins=(Number(saved.memoryWins)||0)+1;
    memoryLevel++;
    saved.memoryPressureBest=Math.max(Number(saved.memoryPressureBest||0),memoryLevel-1);
    write();
    memoryInput.value="";memoryInput.disabled=true;memoryCheck.disabled=true;memoryStart.disabled=false;
    memoryDisplay.textContent="✓";
    setText("#dopMemoryStatus","Correct! Level "+(memoryLevel-1)+" cleared. Next: "+memoryChallenge(memoryLevel).digits+" digits with "+memoryChallenge(memoryLevel).answerSeconds+" seconds.");
  }
  memoryCheck.addEventListener("click",checkMemoryAnswer);
  memoryInput.addEventListener("keydown",e=>{if(e.key==="Enter")checkMemoryAnswer();});
  memoryStatus();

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
    {name:"THE KITCHEN",subtitle:"Search the counters, cupboards, and breakfast nook for eight kitchen essentials.",targets:["toaster","kettle","plate","fork","oven mitt","cutting board","bowl","bottle"],room:"kitchen",positions:[[8,68],[20,42],[33,72],[45,45],[58,68],[70,43],[82,70],[92,43]]},
    {name:"THE BASEMENT",subtitle:"Look through the storage shelves and workbench for eight things tucked away downstairs.",targets:["toolbox","paint can","helmet","rope","boots","radio","bucket","suitcase"],room:"basement",positions:[[8,68],[20,42],[33,72],[45,45],[58,68],[70,43],[82,70],[92,43]]},
    {name:"THE BEDROOM",subtitle:"Check the bedside table, dresser, wardrobe, and cozy corners for eight personal items.",targets:["pillow","alarm clock","perfume","comb","slippers","glasses","scarf","jewelry box"],room:"bedroom",positions:[[8,68],[20,42],[33,72],[45,45],[58,68],[70,43],[82,70],[92,43]]},
    {name:"THE GARAGE",subtitle:"Explore the work area and storage corners to spot eight garage tools and supplies.",targets:["tire","oil can","jumper cables","funnel","shovel","spray can","tape measure","work gloves"],room:"garage",positions:[[8,68],[20,42],[33,72],[45,45],[58,68],[70,43],[82,70],[92,43]]},
    {name:"THE LAUNDRY ROOM",subtitle:"Search the washer, shelves, baskets, and folding area for eight laundry-day items.",targets:["detergent","hanger","iron","clothespin","towel","laundry basket","bleach bottle","lint roller"],room:"laundry",positions:[[8,68],[20,42],[33,72],[45,45],[58,68],[70,43],[82,70],[92,43]]},
    {name:"THE LIVING ROOM",subtitle:"Look around the sofa, TV, shelves, and side tables for eight living-room things.",targets:["cushion","vase","game controller","coaster","photo frame","speaker","magazine","blanket"],room:"living",positions:[[8,68],[20,42],[33,72],[45,45],[58,68],[70,43],[82,70],[92,43]]}
  ];
  const huntRoomClutter={
    kitchen:["flashlight","wrench","candle","key","book","remote","wallet","headphones","teddy","sock","glasses","scarf"],
    basement:["mug","apple","spoon","soap","plant","teddy","headphones","wallet","pillow","perfume","slippers","comb"],
    bedroom:["toaster","kettle","plate","fork","oven mitt","bowl","bottle","toolbox","paint can","helmet","rope","radio"],
    garage:["alarm clock","perfume","comb","slippers","glasses","scarf","jewelry box","detergent","hanger","iron","towel","lint roller"],
    laundry:["tire","oil can","jumper cables","funnel","shovel","spray can","tape measure","work gloves","toolbox","helmet","boots","radio"],
    living:["detergent","hanger","iron","clothespin","towel","laundry basket","bleach bottle","lint roller","toaster","kettle","plate","cutting board"]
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
  // Additional illustrated objects: every room has its own distinct target set.
  const huntExtraArt={
    toaster:'<rect x="15" y="30" width="70" height="53" rx="12" fill="#d5a36e" stroke="#795b45" stroke-width="4"/><path d="M30 28V14m38 14V14" stroke="#795b45" stroke-width="5"/><path d="M28 47h44" stroke="#f7dfb9" stroke-width="5"/>',
    kettle:'<path d="M28 37q0-18 22-18t22 18v42H28z" fill="#8fbac0" stroke="#4e777d" stroke-width="4"/><path d="M72 42q25-5 18 20l-18 4M39 19q0-15 12-15t12 15" fill="none" stroke="#4e777d" stroke-width="5"/><path d="M43 53h18" stroke="#e8f4ef" stroke-width="4"/>',
    plate:'<ellipse cx="50" cy="51" rx="42" ry="31" fill="#e8e2d5" stroke="#8d887d" stroke-width="4"/><ellipse cx="50" cy="51" rx="27" ry="18" fill="none" stroke="#b5a998" stroke-width="3"/>',
    fork:'<path d="M50 43v48" stroke="#aab7bd" stroke-width="8" stroke-linecap="round"/><path d="M27 10v22m15-22v22m16-22v22m15-22v22q0 15-23 15T27 32" fill="none" stroke="#aab7bd" stroke-width="6" stroke-linecap="round"/>',
    "oven mitt":'<path d="M27 87q-13-8-9-28l9-37q3-12 12-8 7 3 3 17l5-20q4-11 12-6 7 4 2 19l5-14q5-10 12-4 6 5-1 20l-2 27q-1 23-19 34z" fill="#d77f76" stroke="#8e4e50" stroke-width="4"/>',
    "cutting board":'<path d="M28 12h44q9 0 9 10v65H19V22q0-10 9-10z" fill="#c79562" stroke="#805b3e" stroke-width="4"/><circle cx="50" cy="24" r="4" fill="#f2dfbd"/><path d="M31 48h38" stroke="#e3bd8e" stroke-width="3"/>',
    bowl:'<path d="M12 35h76q-4 48-38 48T12 35z" fill="#a8c8d2" stroke="#5e8490" stroke-width="4"/><path d="M18 43h64" stroke="#e7f2ee" stroke-width="4"/>',
    bottle:'<path d="M40 10h20v17l12 12v48H28V39l12-12z" fill="#82b9a2" stroke="#4c796a" stroke-width="4"/><rect x="39" y="5" width="22" height="9" rx="2" fill="#d9e4d7"/><path d="M33 57h34" stroke="#dff1e6" stroke-width="5"/>',
    toolbox:'<rect x="12" y="35" width="76" height="49" rx="7" fill="#c66d53" stroke="#75483e" stroke-width="4"/><path d="M34 35V22q0-7 8-7h16q8 0 8 7v13" fill="none" stroke="#75483e" stroke-width="6"/><path d="M12 53h76" stroke="#f1bd77" stroke-width="5"/><rect x="43" y="56" width="14" height="10" rx="2" fill="#f2d69b"/>',
    "paint can":'<path d="M24 25h52l-5 62H29z" fill="#7fa6bd" stroke="#4e6c7d" stroke-width="4"/><ellipse cx="50" cy="25" rx="26" ry="8" fill="#d4dadd" stroke="#6f818a" stroke-width="3"/><path d="M29 42h42" stroke="#f1e5ca" stroke-width="8"/>',
    helmet:'<path d="M14 62a36 36 0 0 1 72 0v10H14z" fill="#e0b84f" stroke="#806b39" stroke-width="4"/><path d="M50 27v34M31 37l7 25m31-25-7 25" stroke="#f8df8a" stroke-width="5"/><path d="M10 72h80" stroke="#806b39" stroke-width="5"/>',
    rope:'<path d="M25 18q-20 18 0 34t0 34q-8 12 7 12 13 0 7-15t0-28q-7-13 5-22t0-23" fill="none" stroke="#b58b54" stroke-width="10" stroke-linecap="round"/>',
    boots:'<path d="M18 12h29v42q0 10 16 14l18 7v13H13q-8-9 5-21z" fill="#8a644e" stroke="#563f35" stroke-width="4"/><path d="M18 28h29" stroke="#d0a77a" stroke-width="5"/>',
    radio:'<rect x="12" y="24" width="76" height="59" rx="9" fill="#6d8790" stroke="#40555d" stroke-width="4"/><path d="M22 24 76 8" stroke="#40555d" stroke-width="5"/><rect x="22" y="36" width="35" height="23" rx="3" fill="#d4e2d7"/><circle cx="72" cy="47" r="9" fill="#d9b16b"/><path d="M23 70h54" stroke="#b8c9c7" stroke-width="4"/>',
    bucket:'<path d="M20 34h60l-7 54H27z" fill="#8ab3b8" stroke="#4f7479" stroke-width="4"/><path d="M27 34q0-28 23-28t23 28" fill="none" stroke="#4f7479" stroke-width="5"/>',
    suitcase:'<rect x="12" y="30" width="76" height="57" rx="8" fill="#9c789d" stroke="#5e4d6c" stroke-width="4"/><path d="M34 30V18q0-7 8-7h16q8 0 8 7v12M50 31v55" fill="none" stroke="#5e4d6c" stroke-width="5"/><path d="M18 57h64" stroke="#d8bfdc" stroke-width="4"/>',
    pillow:'<path d="M15 26q35-20 70 0 20 25 0 50-35 20-70 0Q-5 51 15 26z" fill="#b5a8d7" stroke="#76658e" stroke-width="4"/><path d="M28 34q22-12 44 0 12 17 0 34-22 12-44 0-12-17 0-34z" fill="none" stroke="#e9e1f5" stroke-width="3"/>',
    "alarm clock":'<circle cx="50" cy="53" r="34" fill="#e8c77c" stroke="#806b4a" stroke-width="5"/><path d="M50 53V31m0 22 16 8" stroke="#66563f" stroke-width="5" stroke-linecap="round"/><path d="M24 18 15 8m61 10 9-10" stroke="#806b4a" stroke-width="6" stroke-linecap="round"/>',
    perfume:'<path d="M34 30h32v57H34z" rx="7" fill="#d69ab6" stroke="#875d7b" stroke-width="4"/><path d="M41 30V17h18v13m-12-13V8h7v9" fill="none" stroke="#875d7b" stroke-width="4"/><path d="M41 55h18" stroke="#f7e6ef" stroke-width="4"/>',
    comb:'<rect x="14" y="25" width="72" height="18" rx="5" fill="#d18b77" stroke="#80544a" stroke-width="4"/><path d="M22 43v18m12-18v18m12-18v18m12-18v18m12-18v18m12-18v18" stroke="#80544a" stroke-width="4"/>',
    slippers:'<path d="M17 18q25-8 31 28l-2 39H13q-9-12 4-67z" fill="#91b7a5" stroke="#547568" stroke-width="4"/><path d="M59 18q25-8 31 28l-2 39H55q-9-12 4-67z" fill="#d9a0a0" stroke="#8c5e67" stroke-width="4"/>',
    glasses:'<circle cx="28" cy="49" r="19" fill="none" stroke="#6b6874" stroke-width="7"/><circle cx="72" cy="49" r="19" fill="none" stroke="#6b6874" stroke-width="7"/><path d="M47 47q3-7 6 0m-44-5-8-7m87 7 8-7" fill="none" stroke="#6b6874" stroke-width="5"/>',
    scarf:'<path d="M28 9h22v48l20 23-12 12-29-31z" fill="#cf7d86" stroke="#884f61" stroke-width="4"/><path d="M50 9h22v30L50 58z" fill="#e8a5a3" stroke="#884f61" stroke-width="4"/><path d="m58 84 8 8m-17-3 7 8" stroke="#884f61" stroke-width="4"/>',
    "jewelry box":'<rect x="13" y="37" width="74" height="49" rx="7" fill="#a77ca8" stroke="#654d70" stroke-width="4"/><path d="M13 37 25 17h50l12 20z" fill="#d1a4c9" stroke="#654d70" stroke-width="4"/><circle cx="50" cy="60" r="9" fill="#e8d28e"/>',
    tire:'<circle cx="50" cy="50" r="39" fill="#3e4850" stroke="#202a30" stroke-width="5"/><circle cx="50" cy="50" r="20" fill="#aeb8b9" stroke="#657174" stroke-width="5"/><circle cx="50" cy="50" r="8" fill="#59666a"/><path d="M50 11v10m0 58v10M11 50h10m58 0h10" stroke="#6b777b" stroke-width="4"/>',
    "oil can":'<path d="M27 33h45v54H27z" fill="#d3a34e" stroke="#806437" stroke-width="4"/><path d="M72 44 91 29m-19 22 17-6" stroke="#806437" stroke-width="6" stroke-linecap="round"/><path d="M37 33V19h26v14" fill="none" stroke="#806437" stroke-width="5"/>',
    "jumper cables":'<path d="M25 20q-25 20 0 40t0 27m50-67q25 20 0 40t0 27" fill="none" stroke="#bd5b53" stroke-width="7"/><path d="M25 20v-9m0 9-8-5m58 5V11m0 9 8-5" stroke="#8d8e91" stroke-width="7" stroke-linecap="round"/>',
    funnel:'<path d="M15 14h70L57 58v30H43V58z" fill="#d47d65" stroke="#874d43" stroke-width="4"/><path d="M27 25h46" stroke="#f3c3a5" stroke-width="5"/>',
    shovel:'<path d="M47 25h9v58h-9z" fill="#9a7654" stroke="#674d3d" stroke-width="3"/><path d="M30 15q20-18 40 0l-5 22H35z" fill="#aebcc2" stroke="#65757d" stroke-width="4"/>',
    "spray can":'<rect x="28" y="24" width="44" height="65" rx="8" fill="#7e9db8" stroke="#4d667e" stroke-width="4"/><path d="M39 24V12h22v12m-4-12h18l8 8" fill="none" stroke="#4d667e" stroke-width="5"/><path d="M35 52h30" stroke="#e3eaf0" stroke-width="6"/>',
    "tape measure":'<rect x="18" y="25" width="64" height="53" rx="12" fill="#e0bc4f" stroke="#806d35" stroke-width="4"/><circle cx="50" cy="51" r="15" fill="#f1e5bc" stroke="#806d35" stroke-width="3"/><path d="M50 51 89 51v12H72" fill="none" stroke="#d5dadd" stroke-width="6"/>',
    "work gloves":'<path d="M23 84q-10-7-6-23l4-32q2-9 9-5 6 2 4 13l3-22q3-9 9-5 6 3 3 16l4-16q4-8 10-3 5 4 0 17l5-10q5-7 10-2 4 5-2 17l-2 31q-1 21-22 25z" fill="#d9a45f" stroke="#80603f" stroke-width="4"/>',
    detergent:'<path d="M29 23h47l7 66H22z" fill="#6ea9bf" stroke="#456d7d" stroke-width="4"/><path d="M38 23V10h28v13" fill="none" stroke="#456d7d" stroke-width="5"/><rect x="31" y="46" width="42" height="22" rx="4" fill="#e9e4c8"/><path d="M39 57h26" stroke="#83a66e" stroke-width="4"/>',
    hanger:'<path d="M50 25q-16-18 0-20 13 0 7 15L15 57q-7 7 2 7h66q9 0 2-7L50 25" fill="none" stroke="#b77e9d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    iron:'<path d="M15 68q5-39 34-47 23-7 37 26l-2 21z" fill="#9ab9c2" stroke="#57747c" stroke-width="4"/><path d="M36 30h35" stroke="#e9f2ee" stroke-width="6"/><path d="M25 69h59" stroke="#57747c" stroke-width="5"/>',
    clothespin:'<path d="M30 12h40v76H30z" rx="5" fill="#d5a25e" stroke="#805d37" stroke-width="4"/><path d="M50 12v76m-20-38h40" stroke="#805d37" stroke-width="4"/><circle cx="50" cy="50" r="7" fill="#e8d6ae"/>',
    towel:'<path d="M22 12h56v76H22z" fill="#86b9b0" stroke="#4d7c76" stroke-width="4"/><path d="M22 25h56m-56 9h56m-56 32h56m-56 9h56" stroke="#d7ece4" stroke-width="4"/>',
    "laundry basket":'<path d="M15 33h70l-8 55H23z" fill="#c5a178" stroke="#80684c" stroke-width="4"/><path d="M24 44h52m-49 15h46m-43 15h40" stroke="#f0d6ad" stroke-width="5"/><path d="M28 33q0-23 22-23t22 23" fill="none" stroke="#80684c" stroke-width="5"/>',
    "bleach bottle":'<path d="M32 29h42l8 59H22z" fill="#d9e1df" stroke="#7a8e8b" stroke-width="4"/><path d="M36 29V13h26v16m0-16h15" fill="none" stroke="#7a8e8b" stroke-width="5"/><path d="M31 55h40" stroke="#9ac8d5" stroke-width="8"/>',
    "lint roller":'<rect x="26" y="9" width="48" height="47" rx="9" fill="#d7b4cf" stroke="#805d7a" stroke-width="4"/><path d="M50 56v34m-12 0h24" stroke="#8c9ba2" stroke-width="7" stroke-linecap="round"/>',
    cushion:'<rect x="12" y="17" width="76" height="68" rx="19" fill="#d58b86" stroke="#87565b" stroke-width="4"/><path d="M27 32q23-14 46 0v38q-23 14-46 0z" fill="none" stroke="#f2c7b5" stroke-width="4"/>',
    vase:'<path d="M39 10h22v20q0 9 13 23 12 17 0 34H26q-12-17 0-34 13-14 13-23z" fill="#83aeb0" stroke="#4d7376" stroke-width="4"/><path d="M39 20h22" stroke="#dcebe4" stroke-width="4"/>',
    "game controller":'<path d="M23 32q-12 0-15 18l-3 21q-2 19 16 15l18-16h22l18 16q18 4 16-15l-3-21q-3-18-15-18z" fill="#777b9f" stroke="#4b4f70" stroke-width="4"/><path d="M28 44v22m-11-11h22" stroke="#eee8f2" stroke-width="6"/><circle cx="68" cy="49" r="5" fill="#e9b26c"/><circle cx="79" cy="62" r="5" fill="#e9b26c"/>',
    coaster:'<circle cx="50" cy="50" r="38" fill="#d7b27d" stroke="#876a47" stroke-width="4"/><circle cx="50" cy="50" r="27" fill="none" stroke="#f1dfbd" stroke-width="4"/><path d="M31 50h38" stroke="#f1dfbd" stroke-width="3"/>',
    "photo frame":'<rect x="13" y="12" width="74" height="76" rx="4" fill="#a8784f" stroke="#654c3b" stroke-width="4"/><rect x="21" y="20" width="58" height="51" fill="#b7d4d7"/><circle cx="62" cy="34" r="10" fill="#edc47a"/><path d="m22 67 20-23 13 15 9-10 14 18z" fill="#759b78"/>',
    speaker:'<rect x="23" y="8" width="54" height="84" rx="8" fill="#4e596b" stroke="#2d394a" stroke-width="4"/><circle cx="50" cy="36" r="15" fill="#9ba9b8" stroke="#d8e0e3" stroke-width="4"/><circle cx="50" cy="72" r="9" fill="#9ba9b8" stroke="#d8e0e3" stroke-width="3"/>',
    magazine:'<path d="M18 12h64v78H18z" fill="#e2a16f" stroke="#805b49" stroke-width="4"/><path d="M25 20h50v38H25z" fill="#83a9b5"/><circle cx="60" cy="36" r="10" fill="#f3d17d"/><path d="m26 55 16-17 12 14 8-8 12 11z" fill="#63866c"/><path d="M27 69h45m-45 8h34" stroke="#fff0d9" stroke-width="3"/>',
    blanket:'<path d="M18 10h64v80H18z" fill="#8e9fbe" stroke="#536581" stroke-width="4"/><path d="M18 29h64m-64 20h64m-64 20h64" stroke="#d8ddef" stroke-width="5" stroke-dasharray="7 5"/><path d="M25 90v7m12-7v7m12-7v7m12-7v7m12-7v7" stroke="#536581" stroke-width="4"/>'
  };
  function huntSvg(type){
    const art=huntArt[type]||huntExtraArt[type]||huntArt.key;
    return '<svg viewBox="0 0 100 100" role="img" aria-hidden="true" focusable="false">'+art+'</svg>';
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
    scene.innerHTML='<div class="hunt-room-wall"><div class="hunt-room-details">'+huntRoomDecor[cfg.room]+'</div><div class="hunt-room-floor"></div><div class="hunt-room-light"></div><div class="hunt-room-wall-art"></div><div class="hunt-room-trim"></div></div><div class="hunt-room-objects">'+cfg.targets.map((item,i)=>'<button type="button" class="hunt-room-object" data-hunt-object="'+item+'" style="--obj-x:'+cfg.positions[i][0]+'%;--obj-y:'+cfg.positions[i][1]+'%;--obj-tilt:'+([-8,5,-4,7,-6,3,9,-3][i%8])+'deg" aria-label="Find the '+item+'">'+huntSvg(item)+'</button>').join("")+shuffle(huntRoomClutter[cfg.room].filter(item=>!cfg.targets.includes(item))) .slice(0,12).map((item,i)=>'<button type="button" class="hunt-room-prop prop-'+i+'" data-hunt-decoy="'+item+'" style="--prop-x:'+([17,39,66,84,24,51,76,11,31,58,72,91,45,6,82,63,28][i])+'%;--prop-y:'+([24,17,22,57,82,84,78,47,62,35,11,73,91,89,43,56,7][i])+'%;--prop-turn:'+([-12,8,4,-7,11,-5,14,-3,6,-10,3,9,-8,5,-4,12,-6][i])+'deg" aria-label="Decorative '+item+'">'+huntSvg(item)+'</button>').join("")+'</div>';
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

  // Color Memory: progressive sequence length and faster previews as levels rise.
  const patternColors=[
    {name:"RED",hex:"#ef5350"},
    {name:"BLUE",hex:"#4285f4"},
    {name:"GREEN",hex:"#35b86b"},
    {name:"YELLOW",hex:"#f4c542"}
  ];
  let pattern=[],patternBest=Number(saved.patternBest||0),patternBusy=false,patternRound=0,patternRunId=0;
  const patternDisplay=$("#dopPatternDisplay"),patternAnswer=$("#dopPatternAnswer"),patternSubmit=$("#dopPatternSubmit");
  function patternDifficulty(level){
    if(level<=3)return {name:"WARM-UP",flash:760,gap:260};
    if(level<=6)return {name:"FOCUSED",flash:640,gap:220};
    if(level<=9)return {name:"ADVANCED",flash:520,gap:180};
    if(level<=12)return {name:"EXPERT",flash:410,gap:150};
    return {name:"MASTER",flash:320,gap:120};
  }
  function patternProgressText(level){
    const difficulty=patternDifficulty(level);
    return "Level "+level+" · "+difficulty.name+" · "+difficulty.flash+"ms preview · Best: "+patternBest;
  }
  function clearPatternDisplay(){
    patternDisplay.textContent="";
    patternDisplay.style.backgroundColor="transparent";
    patternDisplay.style.visibility="hidden";
    patternDisplay.style.color="var(--dop-text, #fff)";
  }
  function showPatternSequence(){
    const runId=++patternRunId;
    const difficulty=patternDifficulty(pattern.length);
    patternBusy=true;patternAnswer.disabled=true;patternSubmit.disabled=true;patternAnswer.value="";
    clearPatternDisplay();
    setText("#dopPatternStatus","Watch carefully · "+pattern.length+" colors · "+difficulty.name+" · "+difficulty.flash+"ms each");
    let n=0;
    const showNext=()=>{
      if(runId!==patternRunId)return;
      if(n>=pattern.length){
        clearPatternDisplay();
        setText("#dopPatternStatus","Your turn · Level "+pattern.length+" · "+difficulty.name+" · Type the colors in exact order. Best: "+patternBest);
        patternBusy=false;patternAnswer.disabled=false;patternSubmit.disabled=false;patternAnswer.focus();
        return;
      }
      const color=patternColors[pattern[n++]];
      patternDisplay.textContent=color.name;
      patternDisplay.style.visibility="visible";
      patternDisplay.style.backgroundColor=color.hex;
      patternDisplay.style.color=color.name==="YELLOW"?"#20232b":"#fff";
      setTimeout(()=>{
        if(runId!==patternRunId)return;
        clearPatternDisplay();
        setTimeout(showNext,difficulty.gap);
      },difficulty.flash);
    };
    setTimeout(showNext,300);
  }
  function checkPatternAnswer(){
    if(patternBusy||!pattern.length||patternAnswer.disabled)return;
    const entered=patternAnswer.value.trim().toUpperCase().split(/[\s,;>→-]+/).filter(Boolean);
    const expected=pattern.map(i=>patternColors[i].name);
    if(entered.join("|")!==expected.join("|")){
      patternRunId++;
      clearPatternDisplay();
      patternAnswer.value="";patternAnswer.disabled=true;patternSubmit.disabled=true;
      pattern=[];patternRound=0;
      setText("#dopPatternStatus","Not quite. The sequence was: "+expected.join(" → ")+". Your best remains "+patternBest+". Press Start to try again.");
      return;
    }
    patternRound=pattern.length;
    patternBest=Math.max(patternBest,patternRound);saved.patternBest=patternBest;write();
    setText("#dopPatternStatus","Level "+patternRound+" cleared! "+patternDifficulty(patternRound).name+" complete · Best: "+patternBest);
    pattern.push(Math.floor(Math.random()*patternColors.length));
    patternAnswer.value="";patternAnswer.disabled=true;patternSubmit.disabled=true;
    const runId=++patternRunId;
    setTimeout(()=>{if(runId===patternRunId)showPatternSequence();},600);
  }
  $("#dopPatternStart").addEventListener("click",()=>{
    patternRunId++;
    pattern=[Math.floor(Math.random()*patternColors.length)];patternRound=0;
    clearPatternDisplay();
    setText("#dopPatternStatus",patternProgressText(1)+" · Get ready!");
    showPatternSequence();
  });
  patternSubmit.addEventListener("click",checkPatternAnswer);
  patternAnswer.addEventListener("keydown",e=>{if(e.key==="Enter")checkPatternAnswer();});
  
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

  function restoreDopamineAccountSave() {
    const cloudSave=window.tambayanProgress?.getGameSave?.("dopamine-district");
    if(cloudSave&&typeof cloudSave==="object") {
      saved=cloudSave;
    } else {
      const legacy=JSON.parse(JSON.stringify(saved));
      if(Object.keys(legacy).length&&window.confirm(
        "Import this device's existing Dopamine District records and room design into your signed-in account? Your original device save will be kept."
      )) saved=legacy;
      else saved={};
    }
    huntLevel=Math.max(1,Math.min(huntRooms.length,Number(saved.huntLevel||1)));
    decorState=saved.decorRoom||{type:"living",wall:0,floor:0,items:[]};
    decorState.items=Array.isArray(decorState.items)?decorState.items:[];
    patternBest=Number(saved.patternBest)||0;
    renderHuntRoom();
    renderDecorRoom();
    applySensory();
    setText("#dopBubbleStatus", "Personal best: "+(Number(saved.bubbleBest)||0)+" bubbles");
    setText("#dopStarStatus", "Personal best: "+(Number(saved.starBest)||0)+" stars");
    setText("#dopPatternStatus", "Best: "+patternBest+" colors");
    memoryLevel=1;memoryStatus();
    write();
  }
  window.addEventListener("tambayan:account-progress-ready",restoreDopamineAccountSave);
  if(window.tambayanProgress?.accountProgressReady)restoreDopamineAccountSave();
})();