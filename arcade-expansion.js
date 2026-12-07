(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const reward = (reason, amount = 8) => {
    if (typeof window.tambayanApplyLoungeReward === "function") {
      window.tambayanApplyLoungeReward("xp", amount, reason || "Arcade puzzle solved!");
    }
  };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const normalize = value => String(value || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");

  // RIDDLE ROOM: CASE FILES
  const riddles = [
    {level:"easy",category:"EVERYDAY",q:"I have pages but I am not a website. I have a spine but no bones. What am I?",a:["book","a book"],hint:"You might find me on a shelf."},
    {level:"easy",category:"NATURE",q:"I fall but never get hurt. I can cover the ground without a blanket. What am I?",a:["snow"],hint:"I am made of frozen water."},
    {level:"easy",category:"OBJECTS",q:"I have a face and hands, but I cannot smile or clap. What am I?",a:["clock","a clock"],hint:"I help you know when it is time."},
    {level:"easy",category:"FOOD",q:"I have a shell, but I am not a turtle. Crack me open and breakfast may be inside. What am I?",a:["egg","an egg"],hint:"Chickens lay me."},
    {level:"easy",category:"NATURE",q:"I have a bed but never sleep, and a mouth but never eat. What am I?",a:["river","a river"],hint:"I flow toward a lake or sea."},
    {level:"easy",category:"OBJECTS",q:"The more I dry, the wetter I become. What am I?",a:["towel","a towel"],hint:"You use me after a shower."},
    {level:"easy",category:"EVERYDAY",q:"I can be opened, closed, and read, but I am not a door. What am I?",a:["book","a book"],hint:"My pages hold words or pictures."},
    {level:"easy",category:"NATURE",q:"I have roots nobody sees, I am taller than trees, and I reach up but never grow. What am I?",a:["mountain","a mountain"],hint:"I am a very high landform."},
    {level:"easy",category:"OBJECTS",q:"I have many teeth but never bite. What am I?",a:["comb","a comb"],hint:"You use me to tidy your hair."},
    {level:"easy",category:"EVERYDAY",q:"I belong to you, but other people say me more often than you do. What am I?",a:["your name","name"],hint:"It is what people call you."},
    {level:"medium",category:"WORDPLAY",q:"What five-letter word becomes shorter when you add two letters to it?",a:["short","the word short"],hint:"The answer is the opposite of long."},
    {level:"medium",category:"LOGIC",q:"A farmer has 17 sheep. All but 9 wander away. How many remain?",a:["9","nine"],hint:"Read the words 'all but' carefully."},
    {level:"medium",category:"WORDPLAY",q:"What can travel around the world while staying in the same corner?",a:["stamp","a stamp"],hint:"You might stick me on an envelope."},
    {level:"medium",category:"LOGIC",q:"Two fathers and two sons go fishing. They catch three fish, and each person gets one. How is that possible?",a:["there are three people","three people","grandfather father son","a grandfather a father and a son"],hint:"One person is both a father and a son."},
    {level:"medium",category:"EVERYDAY",q:"I can fill an entire room but take up no space. What am I?",a:["light"],hint:"Flip a switch and I may appear."},
    {level:"medium",category:"WORDPLAY",q:"What has cities, roads, and rivers, but no people, cars, or water?",a:["map","a map"],hint:"You use me to find your way."},
    {level:"medium",category:"LOGIC",q:"A one-story house is completely blue: blue walls, blue doors, and blue furniture. What color are its stairs?",a:["there are no stairs","no stairs"],hint:"Notice how many floors the house has."},
    {level:"medium",category:"OBJECTS",q:"I have branches, but no leaves, fruit, or trunk. What am I?",a:["bank","a bank"],hint:"People may visit me to deposit money."},
    {level:"medium",category:"LOGIC",q:"Before Mount Everest was discovered, what was the highest mountain in the world?",a:["mount everest","everest"],hint:"Discovering something does not change its height."},
    {level:"medium",category:"WORDPLAY",q:"What gets bigger the more you remove from it?",a:["hole","a hole"],hint:"Digging makes me larger."},
    {level:"hard",category:"LATERAL THINKING",q:"A woman pushes her car to a hotel and immediately knows she is bankrupt. Why?",a:["she is playing monopoly","monopoly"],hint:"The hotel is not a real hotel."},
    {level:"hard",category:"LOGIC",q:"You see a boat filled with people. It has not sunk, but when you look again you cannot see a single person on board. Why?",a:["everyone is married","they are all married","no one is single","there are no single people"],hint:"The word 'single' has another meaning."},
    {level:"hard",category:"WORDPLAY",q:"I am an odd number. Remove one letter and I become even. What number am I?",a:["seven","7"],hint:"Spell the number in English."},
    {level:"hard",category:"LATERAL THINKING",q:"A man shaves several times a day but still has a beard. Who is he?",a:["barber","a barber"],hint:"He shaves other people's faces."},
    {level:"hard",category:"LOGIC",q:"You have three switches outside a closed room and one bulb inside. You may enter the room only once. How can you identify the correct switch?",a:["turn one on wait turn it off turn another on then enter","use heat","heat and light","turn one on then off and another on"],hint:"The bulb gives you more information than whether it is glowing."},
    {level:"hard",category:"WORDPLAY",q:"What English word is pronounced the same even after you remove four of its five letters?",a:["queue"],hint:"It is a word for a line of people waiting."},
    {level:"hard",category:"LATERAL THINKING",q:"A man is found dead in a room with a puddle of water and broken glass. There is no sign of a struggle. What happened?",a:["a fishbowl broke","fishbowl","his fishbowl broke"],hint:"The glass and water may have belonged to something alive."},
    {level:"hard",category:"LOGIC",q:"You have two ropes. Each takes exactly one hour to burn, but they burn unevenly. How can you measure 45 minutes?",a:["light one rope at both ends and the other at one end then light the other end when first burns out","burn one rope at both ends and the other at one end"],hint:"Lighting a rope at both ends changes its total burn time."},
    {level:"hard",category:"LATERAL THINKING",q:"A person looks at a portrait and says: 'Brothers and sisters I have none, but that person's father is my father's son.' Who is in the portrait?",a:["his son","her son","their son","his child","her child","their child"],hint:"If there are no siblings, who is 'my father's son'?"}
  ];
  let riddle=null,riddleSolved=false,riddleHintUsed=false,riddleLast=null,riddleSolvedCount=0,riddleStreak=0;
  const riddleLevel=$("riddleLevel"),riddleHint=$("riddleHint"),riddleMeta=$("riddleMeta");
  function nextRiddle(){
    const level=riddleLevel?.value||"all";
    let pool=riddles.filter(item=>level==="all"||item.level===level);
    if(pool.length>1)pool=pool.filter(item=>item!==riddleLast);
    riddle=pick(pool);riddleLast=riddle;riddleSolved=false;riddleHintUsed=false;
    $("riddlePrompt").textContent=riddle.q;
    $("riddleInput").value="";$("riddleInput").disabled=false;
    $("riddleCheck").disabled=false;$("riddleHint").disabled=false;
    riddleHint.textContent="Need a hint?";
    $("riddleResult").textContent="Case opened. Read carefully and enter your answer.";
    riddleMeta.textContent=riddle.level.toUpperCase()+" · "+riddle.category+" · Solved: "+riddleSolvedCount;
  }
  function useRiddleHint(){
    if(!riddle||riddleSolved||riddleHintUsed)return;
    riddleHintUsed=true;riddleHint.disabled=true;riddleHint.textContent="Hint revealed";
    $("riddleResult").textContent="CASE HINT: "+riddle.hint;
  }
  function checkRiddle(){
    if(riddleSolved)return;
    const answer=normalize($("riddleInput").value);
    if(!answer){$("riddleResult").textContent="Enter your answer first.";return;}
    if(riddle.a.map(normalize).includes(answer)){
      riddleSolved=true;riddleSolvedCount++;riddleStreak++;
      $("riddleResult").textContent="Case solved! Your reasoning is sharp. +8 XP"+(riddleHintUsed?" · Hint used.":" · No hint needed.");
      $("riddleInput").disabled=true;$("riddleCheck").disabled=true;riddleHint.disabled=true;
      $("riddleMeta").textContent=riddle.level.toUpperCase()+" · "+riddle.category+" · Streak: "+riddleStreak+" · Solved: "+riddleSolvedCount;
      reward("Riddle solved!");
    }else{
      riddleStreak=0;
      $("riddleResult").textContent="Not quite. Re-read the clue and consider another interpretation.";
      $("riddleMeta").textContent=riddle.level.toUpperCase()+" · "+riddle.category+" · Streak reset · Solved: "+riddleSolvedCount;
    }
  }
  $("riddleCheck").addEventListener("click",checkRiddle);
  $("riddleNext").addEventListener("click",nextRiddle);
  riddleHint.addEventListener("click",useRiddleHint);
  riddleLevel.addEventListener("change",nextRiddle);
  $("riddleInput").addEventListener("keydown",event=>{if(event.key==="Enter")checkRiddle();});
  nextRiddle();

    // CODE BREAKER: CRACK THE VAULT
  const codeModes={
    starter:{length:3,attempts:8,label:"STARTER"},
    standard:{length:4,attempts:7,label:"STANDARD"},
    expert:{length:5,attempts:6,label:"EXPERT"},
    vault:{length:6,attempts:6,label:"VAULT"}
  };
  let code="",codeAttempts=0,codeSolved=false,codeRound=0,codeLength=4,codeMaxAttempts=7,codeMode="standard",codeHistory=[],codeStreak=0,codeBestStreak=0;
  const codeModeSelect=$("codeMode"),codeMeta=$("codeMeta"),codeHistoryView=$("codeHistory");
  function makeSecretCode(length){
    const digits=["0","1","2","3","4","5","6","7","8","9"];
    for(let i=digits.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[digits[i],digits[j]]=[digits[j],digits[i]];}
    if(digits[0]==="0"){const nonzero=digits.findIndex((digit,index)=>index>0&&digit!=="0");[digits[0],digits[nonzero]]=[digits[nonzero],digits[0]];}
    return digits.slice(0,length).join("");
  }
  function renderCodeHistory(){
    if(!codeHistory.length){codeHistoryView.innerHTML='<span class="code-history-empty">Your attempts will appear here.</span>';return;}
    codeHistoryView.innerHTML=codeHistory.map((item,index)=>'<div class="code-history-row"><span class="code-history-guess">#'+(index+1)+' · '+item.guess+'</span><span class="code-history-clue">'+item.exact+' exact · '+item.near+' misplaced</span></div>').join("");
  }
  function newCode(){
    const config=codeModes[codeMode]||codeModes.standard;
    codeLength=config.length;codeMaxAttempts=config.attempts;
    code=makeSecretCode(codeLength);codeAttempts=0;codeSolved=false;codeHistory=[];
    $("codeInput").value="";$("codeInput").disabled=false;$("codeCheck").disabled=false;
    $("codeInput").placeholder=codeLength+" different digits";
    $("codeResult").textContent="Crack the "+codeLength+"-digit code. Each digit appears only once.";
    codeMeta.textContent=config.label+" · "+codeLength+" DIGITS · "+codeMaxAttempts+" ATTEMPTS";
    renderCodeHistory();
  }
  function checkCode(){
    if(codeSolved||codeAttempts>=codeMaxAttempts)return;
    const guess=$("codeInput").value.trim();
    if(!(new RegExp("^\\d{"+codeLength+"}$")).test(guess)||new Set(guess).size!==codeLength){
      $("codeResult").textContent="Enter exactly "+codeLength+" different digits. Repeated digits are not allowed.";return;
    }
    codeAttempts++;
    let exact=0,near=0;
    [...guess].forEach((digit,i)=>{if(code[i]===digit)exact++;else if(code.includes(digit))near++;});
    codeHistory.push({guess,exact,near});renderCodeHistory();
    if(exact===codeLength){
      codeSolved=true;codeStreak++;codeBestStreak=Math.max(codeBestStreak,codeStreak);
      $("codeResult").textContent="VAULT OPENED! Perfect deduction. +10 XP";
      $("codeInput").disabled=true;$("codeCheck").disabled=true;
      codeMeta.textContent=codeModes[codeMode].label+" · STREAK "+codeStreak+" · BEST "+codeBestStreak;
      reward("Code Breaker solved!",10);
    }else{
      const left=codeMaxAttempts-codeAttempts;
      $("codeResult").textContent="Attempt "+codeAttempts+"/"+codeMaxAttempts+" · "+exact+" exact position ✓ · "+near+" correct digit, wrong position ↗ · "+left+" left";
      if(left===0){
        codeStreak=0;$("codeResult").textContent+=" · Vault sealed. The code was "+code+".";
        $("codeInput").disabled=true;$("codeCheck").disabled=true;
        codeMeta.textContent=codeModes[codeMode].label+" · STREAK RESET · BEST "+codeBestStreak;
      }
    }
    $("codeInput").value="";
  }
  $("codeCheck").addEventListener("click",checkCode);
  $("codeNew").addEventListener("click",newCode);
  codeModeSelect.addEventListener("change",()=>{codeMode=codeModeSelect.value;newCode();});
  $("codeInput").addEventListener("keydown",event=>{if(event.key==="Enter")checkCode();});
  newCode();

    // SPOT THE DIFFERENCE — illustrated scene mode
  const diffScenes = [
    { name:"The Cozy Living Room", bg:"#d9c4a6", wall:"#f2dfc6", floor:"#b77d55", features:[
      {x:100,y:68,r:28,label:"window"},{x:510,y:71,r:24,label:"clock"},{x:312,y:222,r:25,label:"cushion"},{x:555,y:236,r:24,label:"plant"},{x:320,y:324,r:24,label:"rug"}
    ]},
    { name:"The Sunny Garden", bg:"#a9d7e9", wall:"#d8edc7", floor:"#77a85f", features:[
      {x:105,y:65,r:28,label:"sun"},{x:285,y:207,r:23,label:"flower"},{x:506,y:113,r:22,label:"birdhouse"},{x:526,y:290,r:24,label:"watering can"},{x:320,y:330,r:25,label:"path"}
    ]},
    { name:"The Busy Kitchen", bg:"#b9d4df", wall:"#e8edf0", floor:"#a9b6bd", features:[
      {x:107,y:98,r:24,label:"cabinet"},{x:310,y:92,r:23,label:"clock"},{x:399,y:132,r:24,label:"fruit bowl"},{x:150,y:250,r:24,label:"stool"},{x:430,y:320,r:24,label:"tiles"}
    ]},
    { name:"The Quiet Library", bg:"#9b775b", wall:"#ead9bd", floor:"#8c6347", features:[
      {x:100,y:105,r:25,label:"book spine"},{x:290,y:72,r:24,label:"wall picture"},{x:500,y:110,r:25,label:"lamp"},{x:360,y:250,r:25,label:"open book"},{x:545,y:300,r:24,label:"floor mat"}
    ]},
    { name:"The Seaside Picnic", bg:"#65b8d8", wall:"#d9f0f5", floor:"#e5c98b", features:[
      {x:105,y:70,r:27,label:"sun"},{x:270,y:190,r:25,label:"beach ball"},{x:510,y:115,r:24,label:"sail"},{x:410,y:285,r:24,label:"picnic basket"},{x:145,y:300,r:24,label:"shell"}
    ]},
    { name:"The Little Bakery", bg:"#c98f68", wall:"#f3dfc6", floor:"#b97850", features:[
      {x:105,y:95,r:24,label:"menu sign"},{x:300,y:90,r:24,label:"hanging light"},{x:500,y:135,r:25,label:"cake display"},{x:185,y:270,r:24,label:"bread basket"},{x:475,y:300,r:24,label:"floor tile"}
    ]}
  ];
  let diffSceneIndex=0, diffStageIndex=-1, diffFound=new Set(), diffMistakes=0, diffSolved=false, diffSeconds=60, diffTimer=null, diffHintsUsed=0;
  const diffTotal=5;
  const diffLevels=[
    {name:"WARM-UP",seconds:60,maxMistakes:7,radius:42,xp:8},
    {name:"FOCUSED",seconds:45,maxMistakes:5,radius:30,xp:12},
    {name:"EXPERT",seconds:32,maxMistakes:3,radius:22,xp:18},
    {name:"MASTER",seconds:22,maxMistakes:2,radius:17,xp:25}
  ];
  let diffDifficulty=diffLevels[0];
  function sceneSvg(sceneIndex, altered) {
    const s=diffScenes[sceneIndex];
    let art="";
    if(sceneIndex===0) {
      art='<rect width="640" height="360" fill="#b77d55"/><rect width="640" height="270" fill="#f2dfc6"/><path d="M0 270H640" stroke="#8e5d43" stroke-width="5"/>'+
      '<rect x="42" y="42" width="96" height="100" rx="7" fill="#7a4f3c"/><rect x="51" y="51" width="78" height="82" fill="#9dd5e8"/><path d="M90 51V133M51 92H129" stroke="#fff4d9" stroke-width="6"/>'+
      (altered?'<path d="M65 77q-10-15 7-22q10-13 21-2q14-7 22 8q18 7 7 21H65Z" fill="#fff"/>':'<circle cx="111" cy="68" r="15" fill="#f7c95d"/>')+
      '<rect x="442" y="35" width="116" height="72" rx="35" fill="#f8f1df" stroke="#76543e" stroke-width="7"/><circle cx="500" cy="71" r="25" fill="#fff" stroke="#b99a72" stroke-width="3"/><path d="M500 71L500 '+(altered?'49':'53')+' M500 71L'+(altered?'520':'518')+' 79" stroke="#493b32" stroke-width="4" stroke-linecap="round"/>'+
      '<rect x="170" y="174" width="300" height="116" rx="24" fill="#557d88"/><rect x="185" y="188" width="270" height="83" rx="18" fill="#6e9ba0"/><rect x="280" y="195" width="65" height="54" rx="12" fill="'+(altered?'#e7b56d':'#d58d91')+'"/><path d="M185 282V307M450 282V307" stroke="#49382f" stroke-width="12"/>'+
      '<rect x="520" y="205" width="16" height="82" fill="#80583e"/><path d="M528 220q-48-42-57-5q25 20 57 5q15-55 48-34q-4 36-48 34" fill="#4d8a59"/>'+(altered?'<circle cx="555" cy="236" r="10" fill="#f2c45e"/>':'')+
      '<ellipse cx="320" cy="324" rx="150" ry="24" fill="#d8b78a"/><path d="M200 323H440" stroke="'+(altered?'#9b5c42':'#f0dfbd')+'" stroke-width="7" stroke-dasharray="18 12"/>';
    } else if(sceneIndex===1) {
      art='<rect width="640" height="360" fill="#77a85f"/><rect width="640" height="260" fill="#d8edc7"/><path d="M0 260Q150 230 300 265T640 255V360H0Z" fill="#83b86a"/>'+
      (altered?'<path d="M72 83q-16-18 4-28q8-20 26-7q17-11 25 10q20 8 6 25Z" fill="#fff"/>':'<circle cx="105" cy="90" r="31" fill="#f6cf55"/>')+
      '<path d="M285 260V220" stroke="#4f7840" stroke-width="8"/><circle cx="285" cy="207" r="20" fill="'+(altered?'#e9a4b5':'#f4c85a')+'"/><circle cx="285" cy="207" r="7" fill="#805b45"/>'+
      '<rect x="485" y="78" width="44" height="75" rx="7" fill="#a76e45"/><path d="M480 88L507 55L534 88" fill="#8a573a"/><circle cx="506" cy="113" r="7" fill="'+(altered?'#e56d55':'#e9d5a4')+'"/>'+
      '<path d="M525 270q-20-30 0-44q25 14 0 44M525 270q25-32 43-15q-5 25-43 15" fill="#4e884b"/><path d="M500 270H552L545 310H508Z" fill="'+(altered?'#d26c55':'#6b8ea0')+'"/>'+
      '<path d="M270 360Q320 300 370 360" fill="none" stroke="'+(altered?'#d9c59a':'#e8d8ae')+'" stroke-width="28"/>'+
      '<path d="M30 260q10-45 38-42q20 7 22 42M50 260q-5-42-34-38" fill="#568c4e"/><path d="M570 260q10-45 38-42" fill="none" stroke="#568c4e" stroke-width="16"/>';
    } else if(sceneIndex===2) {
      art='<rect width="640" height="360" fill="#a9b6bd"/><rect width="640" height="270" fill="#e8edf0"/><path d="M0 270H640" stroke="#87969d" stroke-width="5"/>'+
      '<rect x="55" y="42" width="105" height="112" rx="8" fill="'+(altered?'#d9b66c':'#8da5ad')+'" stroke="#60747c" stroke-width="7"/><path d="M108 48V148M62 98H153" stroke="#f7f0dc" stroke-width="5"/>'+
      '<circle cx="300" cy="92" r="34" fill="#fff" stroke="#7d8c91" stroke-width="6"/><path d="M300 92L300 '+(altered?'65':'70')+' M300 92L'+(altered?'322':'320')+' 104" stroke="#43545c" stroke-width="4"/>'+
      '<rect x="205" y="155" width="350" height="18" rx="6" fill="#7d8e96"/><rect x="235" y="174" width="15" height="92" fill="#71838a"/><rect x="520" y="174" width="15" height="92" fill="#71838a"/>'+
      '<ellipse cx="395" cy="145" rx="55" ry="19" fill="#fff"/><circle cx="370" cy="132" r="16" fill="#d95d4f"/><circle cx="399" cy="128" r="17" fill="'+(altered?'#e6c44d':'#6fa45d')+'"/><circle cx="425" cy="135" r="14" fill="#e6c44d"/>'+
      '<rect x="95" y="260" width="110" height="15" fill="#755b4a"/><path d="M110 275V335M190 275V335" stroke="#755b4a" stroke-width="9"/><rect x="125" y="238" width="50" height="24" rx="5" fill="'+(altered?'#4f748d':'#c68d62')+'"/>'+
      '<path d="M0 315H640M0 345H640" stroke="'+(altered?'#d9b7a1':'#f7f7f1')+'" stroke-width="5"/><path d="M80 270V360M210 270V360M340 270V360M470 270V360M600 270V360" stroke="#f7f7f1" stroke-width="4"/>';
    } else if(sceneIndex===3) {
      art='<rect width="640" height="360" fill="#8c6347"/><rect width="640" height="270" fill="#ead9bd"/><path d="M0 270H640" stroke="#704b37" stroke-width="6"/>'+
      '<rect x="45" y="55" width="175" height="180" rx="7" fill="#76503a"/><path d="M60 110H205M60 165H205" stroke="#d7b17d" stroke-width="7"/><rect x="75" y="73" width="18" height="35" fill="'+(altered?'#d45d54':'#547ca2')+'"/><rect x="110" y="78" width="18" height="30" fill="#e0b85c"/><rect x="150" y="70" width="18" height="38" fill="#668d67"/>'+
      '<rect x="275" y="45" width="100" height="80" fill="#b5d3d8" stroke="#79583f" stroke-width="8"/><path d="M325 45V125M275 85H375" stroke="#fff4df" stroke-width="5"/>'+
      '<path d="M465 70V160" stroke="#6d513c" stroke-width="9"/><path d="M430 70H500L486 42H444Z" fill="'+(altered?'#e5b94d':'#6f8d9b')+'"/><circle cx="465" cy="164" r="10" fill="#f5d58a"/>'+
      '<rect x="250" y="205" width="260" height="22" rx="6" fill="#805b40"/><rect x="270" y="227" width="18" height="75" fill="#805b40"/><rect x="480" y="227" width="18" height="75" fill="#805b40"/><rect x="340" y="178" width="95" height="22" rx="4" fill="'+(altered?'#b46d4d':'#d8bd8a')+'"/><path d="M0 330H640" stroke="'+(altered?'#d8b5a0':'#f5e7cf')+'" stroke-width="8"/>';
    } else if(sceneIndex===4) {
      art='<rect width="640" height="360" fill="#e5c98b"/><rect width="640" height="235" fill="#d9f0f5"/><path d="M0 235Q120 215 240 240T480 235T640 240V360H0Z" fill="#65b8d8"/>'+
      (altered?'<circle cx="105" cy="70" r="27" fill="#fff0bd"/>':'<circle cx="105" cy="70" r="27" fill="#f7cf55"/>')+
      '<path d="M270 190L270 115L330 190Z" fill="'+(altered?'#e6a0a9':'#fff5df')+'" stroke="#6a8490" stroke-width="4"/><path d="M270 115V195" stroke="#725d4d" stroke-width="5"/><circle cx="270" cy="205" r="20" fill="'+(altered?'#e5b94d':'#f08a71')+'"/>'+
      '<path d="M480 165L515 90L548 165Z" fill="'+(altered?'#d65e55':'#fff4df')+'" stroke="#64828c" stroke-width="4"/><path d="M515 90V165" stroke="#64828c" stroke-width="5"/>'+
      '<rect x="365" y="260" width="90" height="55" rx="12" fill="#9c633f"/><path d="M375 260Q410 220 445 260" fill="none" stroke="#70472e" stroke-width="8"/><path d="M110 300q20-32 40 0q-20 28-40 0" fill="'+(altered?'#d66d69':'#f3e5cc')+'"/><path d="M0 340H640" stroke="#fff1d0" stroke-width="6"/>';
    } else {
      art='<rect width="640" height="360" fill="#b97850"/><rect width="640" height="270" fill="#f3dfc6"/><path d="M0 270H640" stroke="#9a6241" stroke-width="6"/>'+
      '<rect x="45" y="45" width="130" height="90" rx="8" fill="#fff0d6" stroke="#8c5739" stroke-width="7"/><path d="M65 70H155" stroke="#8c5739" stroke-width="5"/><text x="110" y="105" text-anchor="middle" font-size="22" font-weight="bold" fill="'+(altered?'#d15c50':'#5f795d')+'">BAKE</text>'+
      '<path d="M290 35V85" stroke="#76543e" stroke-width="6"/><path d="M260 85H320L310 110H270Z" fill="'+(altered?'#e5bd5c':'#f4e5c8')+'"/>'+
      '<rect x="430" y="125" width="155" height="110" rx="10" fill="#7e5740"/><rect x="445" y="140" width="125" height="80" rx="7" fill="#f6e6d0"/><circle cx="485" cy="180" r="22" fill="'+(altered?'#b96b8b':'#d98b55')+'"/><circle cx="535" cy="180" r="22" fill="#d7ad63"/>'+
      '<ellipse cx="185" cy="270" rx="80" ry="20" fill="#8a5c3d"/><path d="M120 250q15-45 40-20q20-35 45 0q25-22 40 20Z" fill="'+(altered?'#a85d43':'#d99a58')+'"/>'+
      '<path d="M390 280H570M410 305H550" stroke="'+(altered?'#e1b4a0':'#fff0d8')+'" stroke-width="7" stroke-dasharray="14 10"/>';
    }
    const markers=[...diffFound].map(i=>{const p=s.features[i];return '<circle cx="'+p.x+'" cy="'+p.y+'" r="24" fill="none" stroke="#57e3b2" stroke-width="5"/><path d="M'+(p.x-8)+' '+p.y+'l6 7 14-17" fill="none" stroke="#57e3b2" stroke-width="5" stroke-linecap="round"/>';}).join("");
    return '<svg viewBox="0 0 640 360" role="img" aria-label="'+s.name+(altered?' altered scene':' original scene')+'" xmlns="http://www.w3.org/2000/svg">'+art+markers+'</svg>';
  }
  function renderDifference() {
    const s=diffScenes[diffSceneIndex];
    $("differencePuzzle").innerHTML='<div class="difference-heading"><strong>ORIGINAL</strong><strong>CHANGED</strong></div><div class="difference-panels">'+
      '<button class="difference-image" type="button" data-diff-panel="0" aria-label="Find a difference in the original picture">'+sceneSvg(diffSceneIndex,false)+'</button>'+
      '<button class="difference-image" type="button" data-diff-panel="1" aria-label="Find a difference in the changed picture">'+sceneSvg(diffSceneIndex,true)+'</button></div>';
    $("differenceStage").textContent="STAGE "+(diffStageIndex+1)+"/"+(diffScenes.length*diffLevels.length)+" · "+diffDifficulty.name;
    $("differenceResult").textContent=s.name+" · "+diffDifficulty.name+": find all 5 changes. Tap either picture."; 
    $("differenceProgress").textContent=diffFound.size+" / 5 found";
    $("differenceMistakes").textContent=diffMistakes+" / "+diffDifficulty.maxMistakes+" mistakes";
    $("differenceTimer").textContent=diffSeconds+"s";
    $("differenceHint").disabled=diffSolved||diffHintsUsed>=2||diffFound.size===diffTotal;
  }
  function stopDifferenceTimer(){if(diffTimer){clearInterval(diffTimer);diffTimer=null;}}
  function startDifferenceTimer(){
    if(diffTimer||diffSolved)return;
    diffTimer=setInterval(()=>{
      if(diffSolved){stopDifferenceTimer();return;}
      diffSeconds=Math.max(0,diffSeconds-1);
      $("differenceTimer").textContent=diffSeconds+"s";
      if(diffSeconds===0){stopDifferenceTimer();$("differenceResult").textContent="Time is up! You found "+diffFound.size+" of 5. Tap Next Stage to try again.";diffSolved=true;}
    },1000);
  }
  function nextDifference(startTimer=true) {
    stopDifferenceTimer();
    diffStageIndex=(diffStageIndex+1)%(diffScenes.length*diffLevels.length);
    diffSceneIndex=diffStageIndex%diffScenes.length;
    diffDifficulty=diffLevels[Math.floor(diffStageIndex/diffScenes.length)];
    diffFound=new Set(); diffMistakes=0; diffSolved=false; diffHintsUsed=0; diffSeconds=diffDifficulty.seconds;
    renderDifference();
    if(startTimer)startDifferenceTimer();
  }
  $("differencePuzzle").addEventListener("click",e=>{
    const panel=e.target.closest("[data-diff-panel]");
    if(!panel||diffSolved)return;
    // Start the clock on the player's first inspection, not during page load.
    startDifferenceTimer();
    const svg=panel.querySelector("svg"), rect=svg.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width*640, y=(e.clientY-rect.top)/rect.height*360;
    const feature=diffScenes[diffSceneIndex].features;
    let hit=-1, distance=Infinity;
    feature.forEach((p,i)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<Math.max(diffDifficulty.radius,p.r*0.62)&&d<distance){hit=i;distance=d;}});
    if(hit>=0&&!diffFound.has(hit)){
      diffFound.add(hit);
      renderDifference();
      if(diffFound.size===diffTotal){
        diffSolved=true;stopDifferenceTimer();
        $("differenceResult").textContent="Stage cleared! All 5 differences found with "+diffSeconds+"s left. +"+diffDifficulty.xp+" XP";
        const earnedXp=Math.max(4,diffDifficulty.xp-(diffHintsUsed*3));
        $("differenceResult").textContent="Stage cleared! All 5 differences found with "+diffSeconds+"s left. +"+earnedXp+" XP";
        reward("Spot the Difference "+diffDifficulty.name+" stage cleared!", earnedXp);
      }
    } else if(hit<0){
      diffMistakes++; $("differenceMistakes").textContent=diffMistakes+" / "+diffDifficulty.maxMistakes+" mistakes";
      if(diffMistakes>=diffDifficulty.maxMistakes){diffSolved=true;stopDifferenceTimer();$("differenceResult").textContent="Challenge failed. Use Restart Stage to try this level again.";}
      else $("differenceResult").textContent="Not quite—inspect the details more closely. "+(diffDifficulty.maxMistakes-diffMistakes)+" misses left.";
    } else $("differenceResult").textContent="You already found that one. Keep looking!";
  });
  $("differenceHint").addEventListener("click",()=>{
    if(diffSolved||diffHintsUsed>=2)return;
    const missing=diffScenes[diffSceneIndex].features.find((feature,index)=>!diffFound.has(index));
    if(!missing)return;
    diffHintsUsed++;
    $("differenceResult").textContent="CLUE "+diffHintsUsed+"/2: Look closely at the "+missing.label+". Hint use reduces the stage reward by 3 XP.";
    $("differenceHint").disabled=diffHintsUsed>=2;
  });
  $("differenceNext").addEventListener("click",nextDifference);
  $("differenceRestart").addEventListener("click",()=>{
    stopDifferenceTimer();diffFound=new Set();diffMistakes=0;diffSolved=false;diffHintsUsed=0;diffSeconds=diffDifficulty.seconds;
    renderDifference();
    startDifferenceTimer();
  });
  // Prepare the first puzzle without consuming its timer before the player opens it.
  nextDifference(false);

  // ODD ONE OUT: THINK SIDEWAYS
  const oddSets=[
    {level:"easy",category:"SPACE",q:"Which one is not a planet in our solar system?",options:["Mars","Venus","Moon","Jupiter"],a:"Moon",hint:"One of these naturally orbits a planet.",explain:"The Moon is Earth's natural satellite, not a planet."},
    {level:"easy",category:"ANIMALS",q:"Which one is not a mammal?",options:["Dolphin","Bat","Penguin","Whale"],a:"Penguin",hint:"Look for the animal that lays eggs and has feathers.",explain:"Penguins are birds. The others are mammals."},
    {level:"easy",category:"MUSIC",q:"Which one is not a musical instrument?",options:["Violin","Flute","Cello","Canvas"],a:"Canvas",hint:"One belongs in an art studio.",explain:"Canvas is a surface for painting, not an instrument."},
    {level:"easy",category:"TIME",q:"Which one is not a season?",options:["Spring","Summer","Autumn","Midnight"],a:"Midnight",hint:"One is a time of day.",explain:"Midnight is a time, while the others are seasons."},
    {level:"easy",category:"TECH",q:"Which one is not a web browser?",options:["Firefox","Chrome","Safari","Bluetooth"],a:"Bluetooth",hint:"One is a wireless connection technology.",explain:"Bluetooth connects devices; it is not a browser."},
    {level:"easy",category:"SHAPES",q:"Which one is not a two-dimensional shape?",options:["Triangle","Circle","Square","Velvet"],a:"Velvet",hint:"One is a fabric.",explain:"Velvet is a type of fabric, not a geometric shape."},
    {level:"easy",category:"WEATHER",q:"Which one is not a weather condition?",options:["Rain","Snow","Fog","Granite"],a:"Granite",hint:"One is a kind of rock.",explain:"Granite is an igneous rock; the others are weather conditions."},
    {level:"easy",category:"SENSES",q:"Which one is not one of the traditional five senses?",options:["Sight","Hearing","Taste","Magnetism"],a:"Magnetism",hint:"One is a physical force or property.",explain:"Magnetism is not one of the traditional five human senses."},
    {level:"easy",category:"CHESS",q:"Which one is not a standard chess piece?",options:["Bishop","Knight","Rook","Joker"],a:"Joker",hint:"One belongs more naturally in a deck of cards.",explain:"Joker is a playing-card character, not a chess piece."},
    {level:"easy",category:"ENERGY",q:"Which one is not a renewable energy source?",options:["Wind","Solar","Hydro","Coal"],a:"Coal",hint:"One is a fossil fuel.",explain:"Coal is a finite fossil fuel; wind, solar, and hydro are renewable sources."},
    {level:"medium",category:"GEOGRAPHY",q:"Which one is not an ocean?",options:["Atlantic","Indian","Arctic","Mediterranean"],a:"Mediterranean",hint:"It is a sea connected to the Atlantic.",explain:"The Mediterranean is a sea, not one of the world's five oceans."},
    {level:"medium",category:"BIOLOGY",q:"Which one is not a bird?",options:["Ostrich","Penguin","Bat","Eagle"],a:"Bat",hint:"One is a mammal capable of powered flight.",explain:"Bats are mammals; ostriches, penguins, and eagles are birds."},
    {level:"medium",category:"SCIENCE",q:"Which one is not a state of matter commonly taught in basic science?",options:["Solid","Liquid","Gas","Shadow"],a:"Shadow",hint:"One is the absence or blocking of light.",explain:"A shadow is an area where light is blocked, not a state of matter."},
    {level:"medium",category:"LANGUAGE",q:"Which one is not a programming language?",options:["Python","Ruby","Java","Quartz"],a:"Quartz",hint:"One is a mineral.",explain:"Quartz is a mineral; Python, Ruby, and Java are programming languages."},
    {level:"medium",category:"MATH",q:"Which one is not a prime number?",options:["13","17","21","23"],a:"21",hint:"One can be divided evenly by 3 and 7.",explain:"21 = 3 × 7, so it is composite. The others are prime."},
    {level:"medium",category:"ART",q:"Which one is not a primary color in traditional subtractive painting?",options:["Red","Yellow","Blue","Green"],a:"Green",hint:"The traditional set is often taught as red, yellow, and blue.",explain:"In the traditional RYB painting model, green is made by mixing blue and yellow."},
    {level:"medium",category:"FOOD",q:"Which one is not a legume?",options:["Lentil","Chickpea","Peanut","Almond"],a:"Almond",hint:"One is botanically a tree nut.",explain:"Almonds are tree nuts; lentils, chickpeas, and peanuts are legumes."},
    {level:"medium",category:"GEOMETRY",q:"Which one does not have four sides?",options:["Rectangle","Rhombus","Trapezoid","Pentagon"],a:"Pentagon",hint:"The prefix penta means five.",explain:"A pentagon has five sides; the others are quadrilaterals."},
    {level:"medium",category:"ANATOMY",q:"Which one is not part of the human digestive system?",options:["Esophagus","Stomach","Pancreas","Trachea"],a:"Trachea",hint:"One carries air toward the lungs.",explain:"The trachea is part of the respiratory system."},
    {level:"medium",category:"ASTRONOMY",q:"Which one is not a moon of Jupiter?",options:["Europa","Ganymede","Titan","Io"],a:"Titan",hint:"One is a famous moon of Saturn.",explain:"Titan orbits Saturn; Europa, Ganymede, and Io orbit Jupiter."},
    {level:"hard",category:"LOGIC",q:"Which number breaks the pattern: 2, 3, 5, 7, 9, 11?",options:["3","7","9","11"],a:"9",hint:"Check which number has factors other than 1 and itself.",explain:"9 is not prime because 3 × 3 = 9. The others are prime."},
    {level:"hard",category:"WORDPLAY",q:"Which word does not belong by spelling pattern?",options:["Knee","Knot","Know","Kite"],a:"Kite",hint:"Three begin with a silent K.",explain:"The K is silent in knee, knot, and know, but pronounced in kite."},
    {level:"hard",category:"GEOGRAPHY",q:"Which country does not share a land border with Germany?",options:["Poland","Austria","Belgium","Spain"],a:"Spain",hint:"One is on the Iberian Peninsula.",explain:"Spain does not border Germany; Poland, Austria, and Belgium do."},
    {level:"hard",category:"SCIENCE",q:"Which one is not a noble gas?",options:["Neon","Argon","Krypton","Chlorine"],a:"Chlorine",hint:"One is a highly reactive halogen.",explain:"Chlorine is a halogen. Neon, argon, and krypton are noble gases."},
    {level:"hard",category:"MATH",q:"Which fraction is not equal to one half?",options:["3/6","4/8","5/10","6/10"],a:"6/10",hint:"Reduce each fraction to its simplest form.",explain:"6/10 reduces to 3/5, while the others reduce to 1/2."},
    {level:"hard",category:"LANGUAGE",q:"Which one is not an anagram of the word LISTEN?",options:["Silent","Enlist","Tinsel","Little"],a:"Little",hint:"An anagram must use exactly the same letters.",explain:"Little has different letters; silent, enlist, and tinsel rearrange LISTEN."},
    {level:"hard",category:"ASTRONOMY",q:"Which one is not a terrestrial planet?",options:["Mercury","Venus","Earth","Neptune"],a:"Neptune",hint:"One is an ice giant.",explain:"Neptune is an ice giant. Mercury, Venus, and Earth are terrestrial planets."},
    {level:"hard",category:"MUSIC",q:"Which one is not a woodwind instrument?",options:["Oboe","Clarinet","Bassoon","Trombone"],a:"Trombone",hint:"One is played with a slide and belongs to the brass family.",explain:"The trombone is a brass instrument; the others are woodwinds."},
    {level:"hard",category:"BIOLOGY",q:"Which one is not a vertebrate?",options:["Frog","Shark","Octopus","Eagle"],a:"Octopus",hint:"One has no backbone and is a mollusk.",explain:"An octopus is an invertebrate mollusk. Frogs, sharks, and eagles are vertebrates."},
    {level:"hard",category:"LOGIC",q:"Which item breaks the sequence: 1, 4, 9, 16, 24, 36?",options:["4","9","24","36"],a:"24",hint:"These should be consecutive perfect squares.",explain:"The sequence should contain 25 (5²), not 24."}
  ];
  let odd=null,oddSolved=false,oddHintUsed=false,oddLast=null,oddSolvedCount=0,oddStreak=0,oddBestStreak=0;
  const oddLevel=$("oddLevel"),oddMeta=$("oddMeta"),oddHint=$("oddHint");
  function nextOdd(){
    const level=oddLevel.value;
    let pool=oddSets.filter(item=>level==="all"||item.level===level);
    if(pool.length>1)pool=pool.filter(item=>item!==oddLast);
    odd=pick(pool);oddLast=odd;oddSolved=false;oddHintUsed=false;
    $("oddQuestion").textContent=odd.q;
    $("oddChoices").innerHTML=odd.options.map(x=>'<button type="button" class="choice-btn" data-odd="'+x+'">'+x+'</button>').join("");
    oddHint.disabled=false;oddHint.textContent="Need a clue?";
    $("oddResult").textContent="Select the outsider. Look for the rule shared by the other three.";
    oddMeta.textContent=odd.level.toUpperCase()+" · "+odd.category+" · SOLVED: "+oddSolvedCount;
  }
  function useOddHint(){
    if(!odd||oddSolved||oddHintUsed)return;
    oddHintUsed=true;oddHint.disabled=true;oddHint.textContent="Clue revealed";
    $("oddResult").textContent="CLUE: "+odd.hint;
  }
  $("oddChoices").addEventListener("click",e=>{
    const b=e.target.closest("[data-odd]");
    if(!b||oddSolved)return;
    if(b.dataset.odd===odd.a){
      oddSolved=true;oddSolvedCount++;oddStreak++;oddBestStreak=Math.max(oddBestStreak,oddStreak);
      $("oddResult").textContent="Correct! "+odd.explain+" +8 XP";
      $("oddChoices").querySelectorAll("button").forEach(button=>{button.disabled=true;});
      oddHint.disabled=true;
      oddMeta.textContent=odd.level.toUpperCase()+" · "+odd.category+" · STREAK: "+oddStreak+" · BEST: "+oddBestStreak+" · SOLVED: "+oddSolvedCount;
      reward("Odd One Out solved!");
    }else{
      oddStreak=0;
      $("oddResult").textContent="Not that one. "+(oddHintUsed?"Reconsider the clue.":"Try again, or reveal a clue.");
      oddMeta.textContent=odd.level.toUpperCase()+" · "+odd.category+" · STREAK RESET · SOLVED: "+oddSolvedCount;
    }
  });
  $("oddNext").addEventListener("click",nextOdd);
  oddHint.addEventListener("click",useOddHint);
  oddLevel.addEventListener("change",nextOdd);
  nextOdd();

    // PATTERN PANIC: SEQUENCE LAB
  const patterns=[
    {level:"easy",category:"DOUBLING",q:"2 · 4 · 8 · 16 · ?",o:["18","24","32","36"],a:"32",hint:"Each number is multiplied by the same amount.",explain:"The sequence doubles each time: 2, 4, 8, 16, 32."},
    {level:"easy",category:"FIBONACCI",q:"1 · 1 · 2 · 3 · 5 · ?",o:["6","7","8","10"],a:"8",hint:"Add the previous two numbers.",explain:"Each term is the sum of the two before it: 3 + 5 = 8."},
    {level:"easy",category:"COUNTING",q:"3 · 6 · 9 · 12 · ?",o:["14","15","16","18"],a:"15",hint:"The same amount is added each time.",explain:"Add 3 each time. The next number is 15."},
    {level:"easy",category:"LETTERS",q:"A · C · E · G · ?",o:["H","I","J","K"],a:"I",hint:"Skip one letter between each item.",explain:"The sequence takes every second letter: A, C, E, G, I."},
    {level:"easy",category:"SQUARES",q:"1 · 4 · 9 · 16 · ?",o:["20","24","25","36"],a:"25",hint:"These are numbers multiplied by themselves.",explain:"They are square numbers: 1², 2², 3², 4², then 5² = 25."},
    {level:"easy",category:"MULTIPLY",q:"5 · 10 · 20 · 40 · ?",o:["50","60","70","80"],a:"80",hint:"Each number is twice the one before.",explain:"Multiply by 2 each time. 40 × 2 = 80."},
    {level:"easy",category:"SUBTRACTION",q:"20 · 18 · 16 · 14 · ?",o:["10","11","12","13"],a:"12",hint:"Count backward by an even step.",explain:"Subtract 2 each time. The next term is 12."},
    {level:"easy",category:"CUBES",q:"1 · 8 · 27 · 64 · ?",o:["100","121","125","144"],a:"125",hint:"Think of 1³, 2³, 3³, and 4³.",explain:"These are cubes. The next is 5³ = 125."},
    {level:"easy",category:"ALTERNATING",q:"2 · 5 · 3 · 6 · 4 · ?",o:["5","6","7","8"],a:"7",hint:"Two counting sequences are taking turns.",explain:"Odd positions are 2, 3, 4; even positions are 5, 6, 7."},
    {level:"easy",category:"COUNTING",q:"10 · 20 · 30 · 40 · ?",o:["45","50","55","60"],a:"50",hint:"The tens are increasing by one.",explain:"Add 10 each time. The next number is 50."},
    {level:"medium",category:"GROWING GAPS",q:"2 · 5 · 9 · 14 · 20 · ?",o:["25","26","27","28"],a:"27",hint:"The gaps grow by one each time.",explain:"Add 3, then 4, 5, 6, and 7. The answer is 27."},
    {level:"medium",category:"LETTER STEPS",q:"B · D · G · K · ?",o:["N","O","P","Q"],a:"P",hint:"The jumps are getting larger.",explain:"Move forward 2, 3, 4, then 5 letters: K to P."},
    {level:"medium",category:"TRIANGULAR",q:"1 · 3 · 6 · 10 · 15 · ?",o:["19","20","21","22"],a:"21",hint:"Add the next counting number each time.",explain:"Add 2, 3, 4, 5, then 6. The next total is 21."},
    {level:"medium",category:"ALTERNATING",q:"4 · 12 · 6 · 18 · 9 · ?",o:["21","24","27","30"],a:"27",hint:"One step multiplies by 3; the next divides by 2.",explain:"4 × 3 = 12, ÷2 = 6, ×3 = 18, ÷2 = 9, ×3 = 27."},
    {level:"medium",category:"DECREASING GAPS",q:"100 · 90 · 81 · 73 · ?",o:["65","66","67","68"],a:"66",hint:"Subtract 10, then 9, then 8.",explain:"The amounts subtracted shrink: −10, −9, −8, then −7. Answer: 66."},
    {level:"medium",category:"SQUARES",q:"4 · 9 · 16 · 25 · ?",o:["30","32","36","49"],a:"36",hint:"Each number is a square, starting at 2².",explain:"These are 2², 3², 4², 5²; next is 6² = 36."},
    {level:"medium",category:"REVERSE ALPHABET",q:"Z · X · V · T · ?",o:["S","R","Q","P"],a:"R",hint:"Move backward by two letters.",explain:"Z, X, V, T, R: skip one letter each time."},
    {level:"medium",category:"MULTIPLY THEN ADD",q:"2 · 5 · 11 · 23 · 47 · ?",o:["93","94","95","96"],a:"95",hint:"Try doubling each number, then adding one.",explain:"Each term is previous × 2 + 1. 47 × 2 + 1 = 95."},
    {level:"medium",category:"FIBONACCI",q:"2 · 3 · 5 · 8 · 13 · ?",o:["18","20","21","22"],a:"21",hint:"Add the two previous terms.",explain:"8 + 13 = 21. Each term is the sum of the previous two."},
    {level:"medium",category:"ALTERNATING",q:"1 · 10 · 2 · 20 · 3 · ?",o:["25","30","40","60"],a:"30",hint:"Read odd and even positions separately.",explain:"Odd positions count 1, 2, 3; even positions are 10, 20, 30."},
    {level:"hard",category:"INTERLEAVED",q:"3 · 20 · 6 · 18 · 12 · 16 · ?",o:["18","20","24","30"],a:"24",hint:"Separate the odd-position and even-position terms.",explain:"Odd positions double: 3, 6, 12, 24. Even positions decrease by 2."},
    {level:"hard",category:"CUBES",q:"8 · 27 · 64 · 125 · ?",o:["196","216","225","256"],a:"216",hint:"These are consecutive cubes beginning at 2³.",explain:"2³, 3³, 4³, 5³; next is 6³ = 216."},
    {level:"hard",category:"LETTER VALUES",q:"A · C · F · J · O · ?",o:["T","U","V","W"],a:"U",hint:"The alphabet jumps increase by one each time.",explain:"The jumps are +2, +3, +4, +5, then +6: O to U."},
    {level:"hard",category:"GROWING GAPS",q:"1 · 2 · 4 · 7 · 11 · 16 · ?",o:["20","21","22","23"],a:"22",hint:"Look at the differences between neighboring terms.",explain:"Add 1, 2, 3, 4, 5, then 6. The next number is 22."},
    {level:"hard",category:"ALTERNATING OPERATIONS",q:"64 · 32 · 35 · 17.5 · 20.5 · ?",o:["8.25","10.25","12.5","14.5"],a:"10.25",hint:"The operations alternate between halving and adding 3.",explain:"64 ÷ 2 = 32, +3 = 35, ÷2 = 17.5, +3 = 20.5, ÷2 = 10.25."},
    {level:"hard",category:"SQUARE DIFFERENCES",q:"2 · 6 · 12 · 20 · 30 · ?",o:["40","42","44","48"],a:"42",hint:"The terms are products of neighboring whole numbers.",explain:"They are 1×2, 2×3, 3×4, 4×5, 5×6; next is 6×7 = 42."},
    {level:"hard",category:"REVERSE STEPS",q:"90 · 81 · 65 · 40 · ?",o:["4","5","6","7"],a:"4",hint:"Subtract consecutive square numbers: 3², 4², 5², then 6².",explain:"90−9=81, −16=65, −25=40, −36=4."},
    {level:"hard",category:"FIBONACCI VARIANT",q:"2 · 4 · 6 · 10 · 16 · ?",o:["24","25","26","28"],a:"26",hint:"Each term is the sum of the previous two.",explain:"6 + 10 = 16; 10 + 16 = 26."},
    {level:"hard",category:"DIGIT PATTERN",q:"11 · 22 · 44 · 88 · ?",o:["121","166","176","188"],a:"176",hint:"Each number is doubled.",explain:"88 × 2 = 176."},
    {level:"hard",category:"MIXED RULE",q:"5 · 7 · 14 · 16 · 32 · 34 · ?",o:["36","48","64","68"],a:"68",hint:"The operations alternate: add 2, then multiply by 2.",explain:"5+2=7, ×2=14, +2=16, ×2=32, +2=34, ×2=68."}
  ];
  let pattern=null,patternSolved=false,patternHintUsed=false,patternLast=null,patternSolvedCount=0,patternStreak=0,patternBestStreak=0;
  const patternLevel=$("patternLevel"),patternMeta=$("patternMeta"),patternHint=$("patternHint");
  function nextPattern(){
    const level=patternLevel.value;
    let pool=patterns.filter(item=>level==="all"||item.level===level);
    if(pool.length>1)pool=pool.filter(item=>item!==patternLast);
    pattern=pick(pool);patternLast=pattern;patternSolved=false;patternHintUsed=false;
    $("patternQuestion").textContent=pattern.q;
    $("patternChoices").innerHTML=pattern.o.map(x=>'<button type="button" class="choice-btn" data-pattern="'+x+'">'+x+'</button>').join("");
    patternHint.disabled=false;patternHint.textContent="Need a hint?";
    $("patternResult").textContent="Find the hidden rule, then choose what comes next.";
    patternMeta.textContent=pattern.level.toUpperCase()+" · "+pattern.category+" · SOLVED: "+patternSolvedCount;
  }
  function usePatternHint(){
    if(!pattern||patternSolved||patternHintUsed)return;
    patternHintUsed=true;patternHint.disabled=true;patternHint.textContent="Hint revealed";
    $("patternResult").textContent="HINT: "+pattern.hint;
  }
  $("patternChoices").addEventListener("click",e=>{
    const b=e.target.closest("[data-pattern]");
    if(!b||patternSolved)return;
    if(b.dataset.pattern===pattern.a){
      patternSolved=true;patternSolvedCount++;patternStreak++;patternBestStreak=Math.max(patternBestStreak,patternStreak);
      $("patternResult").textContent="Sequence solved! "+pattern.explain+" +8 XP";
      $("patternChoices").querySelectorAll("button").forEach(button=>{button.disabled=true;});
      patternHint.disabled=true;
      patternMeta.textContent=pattern.level.toUpperCase()+" · "+pattern.category+" · STREAK: "+patternStreak+" · BEST: "+patternBestStreak+" · SOLVED: "+patternSolvedCount;
      reward("Pattern Panic solved!");
    }else{
      patternStreak=0;
      $("patternResult").textContent="Not quite. "+(patternHintUsed?"Recheck the rule.":"Try another angle or reveal a hint.");
      patternMeta.textContent=pattern.level.toUpperCase()+" · "+pattern.category+" · STREAK RESET · SOLVED: "+patternSolvedCount;
    }
  });
  $("patternNext").addEventListener("click",nextPattern);
  patternHint.addEventListener("click",usePatternHint);
  patternLevel.addEventListener("change",nextPattern);
  nextPattern();

  // DETECTIVE FILES: THREE LINKED INVESTIGATIONS
  const detectiveCases = [
    {
      title:"THE MISSING MOONSTONE",
      briefing:"A rare moonstone vanished from the East Gallery during a brief blackout. The display seal is intact, so the thief likely used authorized access.",
      suspects:[
        "Mara · Gallery curator — says she left at 8:00 PM",
        "Pavel · Night guard — says he stayed at the west entrance",
        "Rin · Visiting researcher — says she was in the reading room"
      ],
      evidence:[
        "8:10 PM — Gallery lights failed for two minutes",
        "8:11 PM — Badge 14 opened the gallery service door",
        "8:12 PM — The display alarm reset; the case seal remained intact",
        "Badge 14 is assigned to Mara. The exit log shows her leaving at 8:24 PM"
      ],
      steps:[
        {prompt:"Put the key events in the order supported by the records.",choices:["8:10 blackout → 8:11 badge entry → 8:12 alarm reset","8:12 alarm reset → 8:10 blackout → 8:11 badge entry","8:11 badge entry → 8:12 alarm reset → 8:10 blackout"],answer:0,explain:"Correct. The badge was used during the blackout, before the alarm reset."},
        {prompt:"Which piece of evidence most directly challenges Mara's claim that she left at 8:00?",choices:["The display seal was intact","The exit log records Mara leaving at 8:24","The blackout lasted two minutes"],answer:1,explain:"Exactly. The exit record places Mara inside the building after her claimed departure."},
        {prompt:"Who should be the lead suspect based on access and the conflicting alibi?",choices:["Pavel","Rin","Mara"],answer:2,explain:"The badge assigned to Mara was used during the blackout, and her exit record contradicts her statement."}
      ]
    },
    {
      title:"THE LAST TRAIN TICKET",
      briefing:"A sealed envelope containing the final express ticket disappeared from the station office. Three people give different accounts of the ticket machine.",
      suspects:[
        "Ivo · Porter — says he was moving luggage on Platform 2",
        "Leni · Ticket clerk — says she closed the machine before the rain",
        "Sol · Station manager — says no ticket was printed after 9:00 PM"
      ],
      evidence:[
        "8:58 PM — The station clock was checked and found accurate",
        "9:02 PM — Heavy rain began; the platform camera shows the entrance mat getting wet",
        "9:05 PM — The machine printed a duplicate receipt for the final express ticket",
        "9:07 PM — Sol signed the office log, claiming the machine had been closed since 9:00"
      ],
      steps:[
        {prompt:"Which timeline is consistent with the verified records?",choices:["Rain begins 9:02 → receipt prints 9:05 → Sol signs 9:07","Sol signs 9:07 → rain begins 9:02 → receipt prints 9:05","Receipt prints 9:05 → Sol signs 9:07 → rain begins 9:02"],answer:0,explain:"Correct. The verified clock and receipt place the print after the rain began and before Sol signed."},
        {prompt:"Which record directly conflicts with Sol's statement that the machine was closed at 9:00?",choices:["The platform mat became wet","The duplicate receipt printed at 9:05","The clock was checked at 8:58"],answer:1,explain:"Right. A machine that was supposedly closed at 9:00 still produced a receipt at 9:05."},
        {prompt:"Who needs to explain the contradiction in the office log?",choices:["Ivo","Leni","Sol"],answer:2,explain:"Sol's signed statement conflicts with the machine's timestamp. He is the strongest lead."}
      ]
    },
    {
      title:"THE VANISHING RECIPE",
      briefing:"A handwritten recipe disappeared from the locked pantry just before the kitchen's signature dish was prepared. The key register may reveal who had access.",
      suspects:[
        "Nia · Head chef — says she stayed at the prep counter",
        "Theo · Assistant chef — says he only collected a tray",
        "Bea · Pastry chef — says she was beside the oven"
      ],
      evidence:[
        "6:35 PM — Theo checked out the pantry key",
        "6:40 PM — Theo returned the key; the register bears his initials",
        "6:42 PM — The oven timer for the signature dish was started",
        "A fresh flour print was found on the inside pantry latch"
      ],
      steps:[
        {prompt:"Choose the only timeline that matches the key and kitchen records.",choices:["Key returned 6:40 → key checked out 6:35 → oven timer 6:42","Key checked out 6:35 → key returned 6:40 → oven timer 6:42","Oven timer 6:42 → key checked out 6:35 → key returned 6:40"],answer:1,explain:"Correct. Theo had the pantry key from 6:35 to 6:40, immediately before the dish preparation."},
        {prompt:"Which clue most directly establishes who had pantry access?",choices:["The key register shows Theo checked out and returned the key","The oven timer was started at 6:42","A flour print was found on the latch"],answer:0,explain:"Exactly. The signed key register ties Theo to the pantry during the relevant window."},
        {prompt:"Who is the strongest suspect to question about the missing recipe?",choices:["Nia","Theo","Bea"],answer:1,explain:"Theo had documented access to the locked pantry shortly before the recipe was needed."}
      ]
    }
  ];
  let detectiveCaseIndex=0, detectiveStepIndex=0, detectiveAnswered=false, detectiveCaseSolved=false;
  function detectiveRender(){
    const file=detectiveCases[detectiveCaseIndex],step=file.steps[detectiveStepIndex];
    $("detectiveCaseNumber").textContent="FILE "+String(detectiveCaseIndex+1).padStart(2,"0")+" / 03";
    $("detectiveStage").textContent="DEDUCTION "+(detectiveStepIndex+1)+" / 03";
    $("detectiveTitle").textContent=file.title;
    $("detectiveStory").textContent=file.briefing;
    $("detectiveEvidence").replaceChildren(...file.evidence.map((entry,i)=>{const li=document.createElement("li");li.textContent=entry;li.value=i+1;return li;}));
    $("detectiveSuspects").replaceChildren(...file.suspects.map(entry=>{const li=document.createElement("li");li.textContent=entry;return li;}));
    $("detectivePrompt").textContent=step.prompt;
    const choices=$("detectiveChoices");choices.replaceChildren();
    step.choices.forEach((choice,index)=>{const button=document.createElement("button");button.type="button";button.className="choice-btn";button.dataset.caseChoice=String(index);button.textContent=choice;choices.appendChild(button);});
    $("detectiveResult").textContent="Compare the evidence with each statement before choosing.";
    $("detectiveNext").disabled=true;
    $("detectiveNext").textContent="Next deduction →";
    detectiveAnswered=false;detectiveCaseSolved=false;
  }
  $("detectiveChoices").addEventListener("click",event=>{
    const button=event.target.closest("[data-case-choice]");
    if(!button||detectiveAnswered)return;
    const file=detectiveCases[detectiveCaseIndex],step=file.steps[detectiveStepIndex];
    if(Number(button.dataset.caseChoice)!==step.answer){
      $("detectiveResult").textContent="That conclusion doesn't fit every record. Re-check the timeline and evidence.";
      return;
    }
    detectiveAnswered=true;
    $("detectiveResult").textContent=step.explain;
    $("detectiveNext").disabled=false;
    if(detectiveStepIndex===file.steps.length-1){
      detectiveCaseSolved=true;
      reward("Detective Files: "+file.title+" solved!",24);
      $("detectiveResult").textContent+=" Case closed! +24 XP";
      $("detectiveNext").textContent=detectiveCaseIndex===detectiveCases.length-1?"Replay casebook ↻":"Next case →";
    }
  });
  $("detectiveNext").addEventListener("click",()=>{
    if(!detectiveAnswered)return;
    if(detectiveCaseSolved){
      detectiveCaseIndex=(detectiveCaseIndex+1)%detectiveCases.length;
      detectiveStepIndex=0;
    }else detectiveStepIndex++;
    detectiveRender();
  });
  detectiveRender();

  riddles.push(
    {q:"A man pushes his car to a hotel and immediately knows he is bankrupt. Why?",a:["he is playing monopoly","monopoly"]},
    {q:"What five-letter word becomes shorter when you add two letters to it?",a:["short"]},
    {q:"A clock takes five seconds to strike six. How long to strike twelve at the same pace?",a:["eleven seconds"]},
    {q:"A farmer has 17 sheep. All but 9 run away. How many remain?",a:["9","nine"]},
    {q:"What number comes next: 1, 11, 21, 1211, 111221?",a:["312211"]},
    {q:"Two fathers and two sons catch three fish, each gets one. How?",a:["grandfather father and son","three people"]},
    {q:"Which word is pronounced the same if you remove four of its five letters?",a:["queue"]},
    {q:"You enter a dark room with a match, candle, lamp and fireplace. What do you light first?",a:["the match","match"]},
    {q:"You have 8 identical balls; one is heavier. What is the minimum balance-scale weighings to guarantee finding it?",a:["2","two"]},
    {q:"A drawer has 10 black and 10 white socks. In darkness, how many guarantee a matching pair?",a:["3","three"]},
    {q:"A lily pad doubles daily and covers a lake on day 48. When was it half-covered?",a:["47","day 47"]}
  );
  oddSets.push(
    {q:"Which number breaks the rule: 2, 3, 5, 7, 11, 15?",options:["2","7","11","15"],a:"15"},
    {q:"Which item is not a logical fallacy?",options:["Straw man","Ad hominem","Red herring","Deduction"],a:"Deduction"},
    {q:"Which one does not belong in this polygon group?",options:["Triangle","Pentagon","Hexagon","Sphere"],a:"Sphere"},
    {q:"Which one is not a binary number?",options:["1010","1111","1001","1021"],a:"1021"},
    {q:"Which one is not a unit of information?",options:["Bit","Byte","Nibble","Newton"],a:"Newton"},
    {q:"Which one is not a phase of the Moon?",options:["Waxing crescent","Waning gibbous","New moon","Solar eclipse"],a:"Solar eclipse"},
    {q:"Which one is not a data structure?",options:["Stack","Queue","Tree","Compiler"],a:"Compiler"},
    {q:"Which one is not a valid logical operator?",options:["AND","OR","NOT","THEN"],a:"THEN"},
    {q:"Which one is not a prime number?",options:["29","31","37","39"],a:"39"},
    {q:"Which one is not a cryptographic goal?",options:["Confidentiality","Integrity","Availability","Decoration"],a:"Decoration"}
  );
  patterns.push(
    {q:"4 · 9 · 19 · 39 · 79 · ?",o:["119","149","159","169"],a:"159"},
    {q:"2 · 5 · 11 · 23 · 47 · ?",o:["91","93","95","97"],a:"95"},
    {q:"1 · 2 · 6 · 24 · 120 · ?",o:["360","600","720","840"],a:"720"},
    {q:"3 · 8 · 18 · 38 · 78 · ?",o:["148","156","158","160"],a:"158"},
    {q:"A · D · H · M · S · ?",o:["X","Y","Z","W"],a:"Z"},
    {q:"1 · 2 · 4 · 7 · 11 · 16 · ?",o:["20","21","22","23"],a:"22"},
    {q:"81 · 27 · 9 · 3 · ?",o:["0","1","1.5","2"],a:"1"},
    {q:"2 · 12 · 36 · 80 · 150 · ?",o:["216","240","252","280"],a:"252"},
    {q:"C · F · J · O · U · ?",o:["A","B","C","D"],a:"B"},
    {q:"64 · 32 · 16 · 8 · 4 · ?",o:["0","1","2","3"],a:"2"},
    {q:"AZ · BY · CX · DW · ?",o:["EV","EU","FV","EW"],a:"EV"}
  );
  cases.push(
    {story:"A sealed archive was opened without a broken lock. The access log shows one valid entry, but the room sensor recorded no door movement. A paper strip is trapped in the door frame. What should be tested first?",o:["The door may have been held slightly open while the lock engaged","The archive was entered through the roof","The sensor recorded the wrong date"],a:"The door may have been held slightly open while the lock engaged"},
    {story:"Four people give statements about a missing key. A timestamped photo shows the hook empty at 2 PM. Dan says the key was on the hook all afternoon. Which statement is directly contradicted?",o:["Dan's","Ava's","Cara's"],a:"Dan's"},
    {story:"A server room alarm triggered. The door log shows no entry, temperature rose, and the backup fan stopped. A maintenance ticket mentions a replacement fuse. What is the strongest first lead?",o:["Inspect the fan power circuit and replacement fuse","Interview everyone awake","Search the parking lot"],a:"Inspect the fan power circuit and replacement fuse"},
    {story:"A painting disappeared during a power cut. Motion detection stayed active, the window sensor never changed, and dust is undisturbed. A delivery cart was logged inside. What should be checked?",o:["The cart's contents and route","The weather outside","The artist's biography"],a:"The cart's contents and route"},
    {story:"A witness says the hallway was empty at 9:00. A camera clock is seven minutes fast. A badge log records entry at 9:04, while the camera shows 9:11. What is the corrected camera time?",o:["9:04","8:57","9:18"],a:"9:04"},
    {story:"Three envelopes A, B, C: A says the clue is not here; B says it is in A; C says B is lying. Exactly one statement is true. Where is the clue?",o:["Envelope C","Envelope A","Envelope B"],a:"Envelope A"},
    {story:"A laptop vanished from a locked office. The window is sealed. Access records show two unlocks; the second lasted four seconds. What is the best inference?",o:["It may have been removed during the first access","It was never in the office","The charger proves it is still there"],a:"It may have been removed during the first access"},
    {story:"A password changed without the owner's knowledge. There is no unknown successful login, but a recovery email was opened from the owner's device. What should be checked next?",o:["The email session and recovery-link history","The keyboard","The room temperature"],a:"The email session and recovery-link history"}
  );


// CHAOS ARCADE 25 — seven new interactive puzzle types.
const ca25 = {
  sudokuLevel:0, sudokuPuzzle:0,
  mineLevel:0, mine:null, mineFlags:false, mineOver:false,
  nonoLevel:0, nonoPattern:0,
  ladderLevel:0, ladderPath:[], ladderPuzzle:0,
  hanoiDisks:3, hanoiMoves:0, hanoiRods:[], hanoiSelected:-1,hanoiWon:false,
  logicPuzzle:0,logicSolved:false,chessPuzzle:0,chessSolved:false
};
const ca25ById=id=>document.getElementById(id);
const ca25Reward=(label,amount=12)=>reward(label,amount);
function ca25Shuffle(list){
 const out=[...list];
 for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
 return out;
}
let ca25SudokuSolution=[];
let ca25SudokuMask=[];
function ca25BuildSudoku(){
 const digits=ca25Shuffle([1,2,3,4,5,6]);
 const bandOrder=ca25Shuffle([0,1,2]);
 const rowOrder=bandOrder.flatMap(b=>ca25Shuffle([0,1]).map(r=>b*2+r));
 const stackOrder=ca25Shuffle([0,1]);
 const colOrder=stackOrder.flatMap(stack=>ca25Shuffle([0,1,2]).map(c=>stack*3+c));
 ca25SudokuSolution=rowOrder.map(r=>colOrder.map(c=>{
  const base=(r*3+Math.floor(r/2)+c)%6;
  return digits[base];
 }));
 const blanks=[10,14,18,22,26,30][Math.min(5,ca25.sudokuLevel)];
 ca25SudokuMask=ca25Shuffle(Array.from({length:36},(_,i)=>i)).slice(0,blanks).sort((a,b)=>a-b);
}
function ca25RenderSudoku(){
 ca25BuildSudoku();
 ca25ById("ca25SudokuMeta").textContent="SUDOKU · LEVEL "+(ca25.sudokuLevel+1)+" · "+ca25SudokuMask.length+" EMPTY · 6 × 6";
 ca25ById("ca25SudokuBoard").innerHTML=ca25SudokuSolution.flat().map((v,i)=>{
  const blank=ca25SudokuMask.includes(i);
  return blank?'<input class="ca25-sudoku-cell" type="number" min="1" max="6" step="1" inputmode="numeric" data-sudoku="'+i+'" aria-label="Row '+(Math.floor(i/6)+1)+' column '+(i%6+1)+'" autocomplete="off">':'<span class="ca25-sudoku-cell fixed" aria-label="Given '+v+'">'+v+'</span>';
 }).join("");
 ca25ById("ca25SudokuResult").textContent="Fill every empty cell. Each row, column, and 2 × 3 box must contain digits 1–6 exactly once.";
}
ca25ById("ca25SudokuCheck").onclick=()=>{
 const inputs=[...ca25ById("ca25SudokuBoard").querySelectorAll("[data-sudoku]")];
 let filled=true,correct=true,invalid=false;
 inputs.forEach(el=>{
  const raw=el.value.trim(),v=Number(raw),i=Number(el.dataset.sudoku);
  const valid=raw!==""&&Number.isInteger(v)&&v>=1&&v<=6;
  if(!valid)filled=false;
  const wrong=valid&&v!==ca25SudokuSolution[Math.floor(i/6)][i%6];
  el.classList.toggle("wrong",wrong||(!valid&&raw!==""));
  if(wrong||(!valid&&raw!=="")){correct=false;if(!Number.isInteger(v)||v<1||v>6)invalid=true;}
 });
 if(!filled){ca25ById("ca25SudokuResult").textContent="Complete every empty cell with a whole number from 1 to 6.";return;}
 if(correct){
  ca25.sudokuLevel++;
  ca25Reward("Sudoku puzzle solved!",16);
  ca25ById("ca25SudokuResult").textContent="Perfect grid! A fresh randomized puzzle is ready. +16 XP";
  ca25RenderSudoku();
 }else{
  ca25ById("ca25SudokuResult").textContent=invalid?"Use only whole numbers from 1 to 6.":"Not quite. Highlighted cells don't match the solution. Check the row, column, and 2 × 3 box.";
 }
};
ca25ById("ca25SudokuNext").onclick=()=>{
 ca25RenderSudoku();
 ca25ById("ca25SudokuResult").textContent="New randomized puzzle loaded. Take your time!";
};
ca25RenderSudoku();

function ca25MineNew(){
 const size=6+Math.min(2,Math.floor(ca25.mineLevel/2)),count=5+Math.min(8,ca25.mineLevel*2),total=size*size;
 const mines=new Set();while(mines.size<count)mines.add(Math.floor(Math.random()*total));
 ca25.mine={size,mines,revealed:new Set(),flags:new Set(),count};ca25.mineOver=false;ca25.mineFlags=false;
 ca25ById("ca25MineFlag").textContent="Flag mode: OFF";
 ca25ById("ca25MineMeta").textContent="FIELD "+(ca25.mineLevel+1)+" · "+size+" × "+size+" · "+count+" MINES";
 ca25ById("ca25MineResult").textContent="Reveal all "+(total-count)+" safe tiles.";
 ca25MineRender();
}
function ca25MineRender(){
 const m=ca25.mine;if(!m)return;
 ca25ById("ca25MineBoard").style.setProperty("--mine-size",m.size);
 ca25ById("ca25MineBoard").innerHTML=Array.from({length:m.size*m.size},(_,i)=>{
 const shown=m.revealed.has(i),flag=m.flags.has(i),mine=m.mines.has(i);
 let n=0;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(!x&&!y)continue;const r=Math.floor(i/m.size)+y,c=i%m.size+x;if(r>=0&&r<m.size&&c>=0&&c<m.size&&m.mines.has(r*m.size+c))n++;}
 return '<button class="ca25-mine-cell '+(shown?(mine?"mine":"revealed"):"")+'" data-mine="'+i+'" '+(shown||ca25.mineOver?"disabled":"")+'>'+(shown?(mine?"💣":n||""):(flag?"🚩":""))+'</button>';
 }).join("");
}
ca25ById("ca25MineBoard").onclick=e=>{
 const b=e.target.closest("[data-mine]");if(!b||ca25.mineOver)return;
 const i=Number(b.dataset.mine),m=ca25.mine;
 if(ca25.mineFlags){if(m.flags.has(i))m.flags.delete(i);else if(m.flags.size<m.count)m.flags.add(i);ca25MineRender();return;}
 if(m.flags.has(i)||m.revealed.has(i))return;
 if(m.mines.has(i)&&m.revealed.size===0){m.mines.delete(i);let safe=m.size*m.size-1;while(m.mines.has(safe)||safe===i)safe--;m.mines.add(safe);}
 if(m.mines.has(i)){ca25.mineOver=true;ca25ById("ca25MineResult").textContent="Boom! The field got you. Start a fresh field and try again.";m.mines.forEach(x=>m.revealed.add(x));ca25MineRender();return;}
 const reveal=(idx)=>{if(idx<0||idx>=m.size*m.size||m.revealed.has(idx)||m.mines.has(idx))return;m.revealed.add(idx);let n=0;const r=Math.floor(idx/m.size),c=idx%m.size;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const rr=r+y,cc=c+x;if(rr>=0&&rr<m.size&&cc>=0&&cc<m.size&&m.mines.has(rr*m.size+cc))n++;}if(n===0)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const rr=r+y,cc=c+x;if(rr>=0&&rr<m.size&&cc>=0&&cc<m.size)reveal(rr*m.size+cc);}};
 reveal(i);
 if(m.revealed.size===m.size*m.size-m.count){ca25.mineOver=true;ca25.mineLevel++;ca25Reward("Minesweeper field cleared!",18);ca25ById("ca25MineResult").textContent="Field cleared! Next round has more mines. 🎉";}
 else ca25ById("ca25MineResult").textContent=m.revealed.size+" / "+(m.size*m.size-m.count)+" safe tiles revealed.";
 ca25MineRender();
};
ca25ById("ca25MineFlag").onclick=()=>{ca25.mineFlags=!ca25.mineFlags;ca25ById("ca25MineFlag").textContent="Flag mode: "+(ca25.mineFlags?"ON":"OFF");};
ca25ById("ca25MineReset").onclick=ca25MineNew;

const ca25NonoPatterns=[
 ["00100","01110","11111","01110","00100"],
 ["10001","01010","00100","01010","10001"],
 ["11111","10001","10101","10001","11111"],
 ["00100","01110","11111","10101","10101"],
 ["0001000","0011100","0111110","1111111","0011100","0011100","0011100"],
 ["1000001","0100010","0010100","0001000","0010100","0100010","1000001"],
 ["001111100","011111110","111111111","111001111","111111111","011111110","001111100","000111000","000010000"]
];
function ca25Clue(line){const out=[];let n=0;for(const v of line){if(v==="1")n++;else if(n){out.push(n);n=0;}}if(n)out.push(n);return out.length?out.join(" "):"0";}
function ca25NonoRender(){
 const pat=ca25NonoPatterns[ca25.nonoPattern%ca25NonoPatterns.length],size=pat.length;
 const rows=pat.map(r=>ca25Clue(r.split("")));
 const cols=Array.from({length:size},(_,c)=>ca25Clue(pat.map(r=>r[c])));
 ca25ById("ca25NonoMeta").textContent="PUZZLE "+(ca25.nonoLevel+1)+" · "+size+" × "+size;
 ca25ById("ca25NonoClues").innerHTML="<div><b>ROW CLUES</b><br>"+rows.join("<br>")+"</div><div><b>COLUMN CLUES</b><br>"+cols.join(" · ")+"</div>";
 ca25ById("ca25NonoBoard").style.setProperty("--nono-size",size);
 ca25ById("ca25NonoBoard").innerHTML=pat.join("").split("").map((_,i)=>'<button class="ca25-nono-cell" data-nono="'+i+'" aria-label="Cell '+(i+1)+'"></button>').join("");
 ca25ById("ca25NonoResult").textContent="Fill the shaded squares to match both sets of clues.";
}
ca25ById("ca25NonoBoard").onclick=e=>{const b=e.target.closest("[data-nono]");if(b)b.classList.toggle("filled");};
ca25ById("ca25NonoCheck").onclick=()=>{
 const pat=ca25NonoPatterns[ca25.nonoPattern%ca25NonoPatterns.length];
 const ok=[...document.querySelectorAll("[data-nono]")].every((b,i)=>b.classList.contains("filled")===(pat[Math.floor(i/pat.length)][i%pat.length]==="1"));
 if(ok){ca25.nonoLevel++;ca25.nonoPattern++;ca25Reward("Nonogram solved!",16);ca25ById("ca25NonoResult").textContent="Picture revealed! Next pattern awaits. ✨";ca25NonoRender();}
 else ca25ById("ca25NonoResult").textContent="Some squares don't match. Recheck the row and column clues.";
};
ca25ById("ca25NonoNext").onclick=()=>{ca25.nonoLevel++;ca25.nonoPattern++;ca25NonoRender();};

const ca25Ladders=[
 {start:"COLD",target:"WARM",path:["COLD","CORD","CARD","WARD","WARM"]},
 {start:"LEAD",target:"GOLD",path:["LEAD","LOAD","GOAD","GOLD"]},
 {start:"EAST",target:"WEST",path:["EAST","PAST","POST","WEST"]},
 {start:"HEAD",target:"TAIL",path:["HEAD","HEAL","TEAL","TELL","TALL","TAIL"]}
];
function ca25LadderRender(){
 const p=ca25Ladders[ca25.ladderPuzzle%ca25Ladders.length];
 ca25ById("ca25LadderStart").textContent=p.start;ca25ById("ca25LadderTarget").textContent=p.target;
 ca25ById("ca25LadderMeta").textContent=(p.path.length-1)+" MOVES · CHANGE ONE LETTER";
 ca25.ladderPath=[p.start];ca25LadderDraw();ca25ById("ca25LadderResult").textContent="Build a valid chain. Allowed words must lead to the target.";
}
function ca25LadderDraw(){ca25ById("ca25LadderPath").innerHTML=ca25.ladderPath.map((w,i)=>'<span>'+w+'</span>'+(i<ca25.ladderPath.length-1?"<b>→</b>":"")).join("");}
ca25ById("ca25LadderAdd").onclick=()=>{
 const p=ca25Ladders[ca25.ladderPuzzle%ca25Ladders.length],word=ca25ById("ca25LadderInput").value.trim().toUpperCase(),last=ca25.ladderPath.at(-1);
 if(!/^[A-Z]{4}$/.test(word)){ca25ById("ca25LadderResult").textContent="Enter a four-letter word.";return;}
 if(ca25.ladderPath.includes(word)){ca25ById("ca25LadderResult").textContent="You already used that word.";return;}
 const valid=p.path.includes(word),diff=[...word].filter((c,i)=>c!==last[i]).length;
 if(!valid||diff!==1){ca25ById("ca25LadderResult").textContent="That isn't a valid one-letter step in this ladder.";return;}
 const expected=p.path[ca25.ladderPath.length];
 if(word!==expected){ca25ById("ca25LadderResult").textContent="Valid word, but it blocks the shortest route. Try another step.";return;}
 ca25.ladderPath.push(word);ca25ById("ca25LadderInput").value="";ca25LadderDraw();
 if(word===p.target){ca25.ladderLevel++;ca25Reward("Word Ladder solved!",16);ca25ById("ca25LadderResult").textContent="Perfect ladder! You reached the target in the shortest path. 🪜";}
 else ca25ById("ca25LadderResult").textContent="Good step. Keep going.";
};
ca25ById("ca25LadderUndo").onclick=()=>{if(ca25.ladderPath.length>1){ca25.ladderPath.pop();ca25LadderDraw();ca25ById("ca25LadderResult").textContent="Last step removed."; }};
ca25ById("ca25LadderNext").onclick=()=>{ca25.ladderPuzzle++;ca25LadderRender();};

function ca25HanoiReset(){
 ca25.hanoiMoves=0;ca25.hanoiSelected=-1;ca25.hanoiWon=false;ca25.hanoiRods=[[...Array.from({length:ca25.hanoiDisks},(_,i)=>ca25.hanoiDisks-i)],[],[]];
 ca25ById("ca25HanoiMeta").textContent=ca25.hanoiDisks+" DISKS · MINIMUM "+(2**ca25.hanoiDisks-1)+" MOVES";
 ca25ById("ca25HanoiResult").textContent="Select the source rod, then the destination rod.";ca25HanoiDraw();
}
function ca25HanoiDraw(){
 ca25ById("ca25HanoiRods").innerHTML=ca25.hanoiRods.map((rod,i)=>'<button class="ca25-hanoi-rod '+(ca25.hanoiSelected===i?"selected":"")+'" data-rod="'+i+'"><span class="ca25-hanoi-stack">'+rod.map(d=>'<i style="--disk:'+d+'">'+d+'</i>').join("")+'</span><b>'+(["A","B","C"][i])+'</b></button>').join("");
}
ca25ById("ca25HanoiRods").onclick=e=>{
 const b=e.target.closest("[data-rod]");if(!b||ca25.hanoiWon)return;const to=Number(b.dataset.rod);
 if(ca25.hanoiSelected<0){if(!ca25.hanoiRods[to].length)return;ca25.hanoiSelected=to;ca25HanoiDraw();return;}
 const from=ca25.hanoiSelected;ca25.hanoiSelected=-1;
 if(from!==to){const disk=ca25.hanoiRods[from][ca25.hanoiRods[from].length-1],top=ca25.hanoiRods[to][ca25.hanoiRods[to].length-1];if(top&&top<disk){ca25ById("ca25HanoiResult").textContent="Illegal move! A larger disk cannot sit on a smaller one.";ca25HanoiDraw();return;}ca25.hanoiRods[to].push(ca25.hanoiRods[from].pop());ca25.hanoiMoves++;}
 ca25HanoiDraw();
 if(ca25.hanoiRods[2].length===ca25.hanoiDisks){ca25.hanoiWon=true;ca25Reward("Tower of Hanoi completed!",20);ca25ById("ca25HanoiResult").textContent="Tower complete in "+ca25.hanoiMoves+" moves. Minimum: "+(2**ca25.hanoiDisks-1)+".";}
 else ca25ById("ca25HanoiResult").textContent="Moves: "+ca25.hanoiMoves+" · Select another source rod.";
};
ca25ById("ca25HanoiReset").onclick=ca25HanoiReset;
ca25ById("ca25HanoiNext").onclick=()=>{ca25.hanoiDisks=Math.min(7,ca25.hanoiDisks+1);ca25HanoiReset();};

const ca25LogicCases=[
 {people:["Ava","Ben","Cara"],places:["Red","Green","Blue"],clues:["Ben is assigned to the Blue room.","Cara is not in the Red room.","Each person has a different room."],answer:["Red","Blue","Green"]},
 {people:["Eli","Mia","Noah"],places:["Garden","Library","Studio"],clues:["Mia is in the Garden.","Eli is not in the Garden.","Noah is not in the Studio."],answer:["Studio","Garden","Library"]},
 {people:["Iris","Leo","Nia"],places:["North","East","West"],clues:["Leo is assigned to the West room.","Iris is not in the North room.","Nia is not in the West room."],answer:["East","West","North"]},
 {people:["Kai","Luz","Milo"],places:["Café","Gallery","Theatre"],clues:["Luz is in the Gallery.","Kai is not in the Theatre.","Milo is not in the Gallery."],answer:["Café","Gallery","Theatre"]},
 {people:["Amy","Ben","Cole","Dana"],places:["Bakery","Bank","Cinema","Park"],clues:["Ben is at the Park.","Cole is not at the Bank or Park.","Amy is not at the Bakery.","Dana is not at the Bank or Bakery."],answer:["Bank","Park","Bakery","Cinema"]}
];
function ca25LogicRender(){
 ca25.logicSolved=false;
 const p=ca25LogicCases[ca25.logicPuzzle%ca25LogicCases.length];
 ca25ById("ca25LogicMeta").textContent="CASE "+(ca25.logicPuzzle+1)+" · "+p.people.length+" PEOPLE";
 ca25ById("ca25LogicClues").innerHTML=p.clues.map((x,i)=>'<span>'+(i+1)+'. '+x+'</span>').join("");
 ca25ById("ca25LogicRows").innerHTML=p.people.map((name,i)=>'<label>'+name+'<select data-logic="'+i+'"><option value="">Choose a place</option>'+p.places.map(place=>'<option>'+place+'</option>').join("")+'</select></label>').join("");
 ca25ById("ca25LogicResult").textContent="Use each place exactly once.";
}
ca25ById("ca25LogicCheck").onclick=()=>{
 if(ca25.logicSolved)return;
 const p=ca25LogicCases[ca25.logicPuzzle%ca25LogicCases.length],vals=[...document.querySelectorAll("[data-logic]")].map(x=>x.value);
 if(vals.some(x=>!x)){ca25ById("ca25LogicResult").textContent="Assign a place to everyone first.";return;}
 if(new Set(vals).size!==vals.length){ca25ById("ca25LogicResult").textContent="Each place can only be used once.";return;}
 if(vals.every((x,i)=>x===p.answer[i])){ca25.logicSolved=true;ca25Reward("Logic Grid case solved!",20);ca25ById("ca25LogicResult").textContent="Case solved! Every clue checks out. 🗂️";}
 else ca25ById("ca25LogicResult").textContent="Not quite. Re-read every clue and check the exclusions.";
};
ca25ById("ca25LogicNext").onclick=()=>{ca25.logicPuzzle++;ca25LogicRender();};

const ca25ChessCases=[
 {title:"TACTIC 1 · MATE IN ONE",pieces:[["♔",2,5],["♕",2,6],["♚",0,7]],options:["Qg7#","Qf7+","Qh6+"],answer:"Qg7#",explain:"Qg7 is protected by the white king and covers the black king's escape squares."},
 {title:"TACTIC 2 · FORK",pieces:[["♔",7,4],["♘",4,4],["♚",1,7],["♛",1,3]],options:["Nf6+","Nh5","Nc6"],answer:"Nf6+",explain:"Nf6+ checks the king while attacking the queen on d7 in this tactical setup."},
 {title:"TACTIC 3 · MATE IN ONE",pieces:[["♔",2,5],["♕",3,6],["♚",0,7]],options:["Qg7#","Qg6","Qf5"],answer:"Qg7#",explain:"Qg7 is protected by the king and controls the black king's escape squares."},
 {title:"TACTIC 4 · WIN THE QUEEN",pieces:[["♔",7,4],["♗",4,2],["♚",0,7],["♛",1,5]],options:["Bd5","Be6","Bb3"],answer:"Bd5",explain:"Bd5 attacks the queen on f7 along the diagonal. Win material before launching an attack."}
];
function ca25ChessRender(){
 ca25.chessSolved=false;
 const p=ca25ChessCases[ca25.chessPuzzle%ca25ChessCases.length];
 ca25ById("ca25ChessMeta").textContent=p.title;
 const cells=Array.from({length:64},(_,i)=>{const r=Math.floor(i/8),c=i%8,piece=p.pieces.find(x=>x[1]===r&&x[2]===c);return '<span class="ca25-chess-square '+((r+c)%2?"dark":"light")+'">'+(piece?piece[0]:"")+'</span>';});
 ca25ById("ca25ChessBoard").innerHTML=cells.join("");
 ca25ById("ca25ChessOptions").innerHTML=p.options.map(move=>'<button class="choice-btn" data-chess="'+move+'">'+move+'</button>').join("");
 ca25ById("ca25ChessResult").textContent="White to move. Choose the forcing continuation.";
}
ca25ById("ca25ChessOptions").onclick=e=>{
 const b=e.target.closest("[data-chess]");if(!b||ca25.chessSolved)return;
 const p=ca25ChessCases[ca25.chessPuzzle%ca25ChessCases.length];
 if(b.dataset.chess===p.answer){ca25.chessSolved=true;ca25Reward("Chess tactic solved!",22);ca25ById("ca25ChessResult").textContent="Correct! "+p.explain;}
 else ca25ById("ca25ChessResult").textContent="That move misses the tactic. Look for check, capture, or threat.";
};
ca25ById("ca25ChessNext").onclick=()=>{ca25.chessPuzzle++;ca25ChessRender();};

// Arrange every game in a visible difficulty climb.
function ca25OrganizeArcade(){
 const grid=document.querySelector(".game-grid");if(!grid)return;
 const tiers=[
  {name:"01 · STARTER",desc:"Learn the controls and warm up",games:[
   "Guess the Number","Would You Rather","Truth or Dare-ish","Coin of Fate","Rock, Paper, Scissors","Color Reaction Test"
  ]},
  {name:"02 · WARM-UP",desc:"Build speed, recall, and word skills",games:[
   "Memory Match","Math Quest","Word Lab","Emoji Cipher","Higher or Lower: Number Hunt"
  ]},
  {name:"03 · INTERMEDIATE",desc:"Use clues, focus, and careful reasoning",games:[
   "Color Memory","Riddle Room: Case Files","Odd One Out: Think Sideways","Spot the Difference","Sudoku"
  ]},
  {name:"04 · ADVANCED",desc:"Multi-step deduction and pattern solving",games:[
   "Pattern Panic: Sequence Lab","Emoji Detective · Casebook","Code Breaker: Crack the Vault","Minesweeper","Nonogram"
  ]},
  {name:"05 · EXPERT",desc:"Plan several moves ahead",games:[
   "Word Ladder","Tower of Hanoi","Logic Grid Mystery","Chess Tactics","Arcade Championships"
  ]}
 ];
 const cards=[...grid.querySelectorAll(":scope > article.game-card")];
 const byTitle=new Map(cards.map(card=>[
  card.querySelector("h3")?.childNodes[0]?.textContent.trim() || card.querySelector("h3")?.textContent.trim(),
  card
 ]));
 const frag=document.createDocumentFragment();
 const assigned=new Set();
 tiers.forEach((tier,index)=>{
  const heading=document.createElement("div");
  heading.className="ca25-tier-heading";
  heading.dataset.tier=String(index+1);
  heading.innerHTML="<div><span>"+tier.name+"</span><small>"+tier.desc+"</small></div>";
  frag.appendChild(heading);
  tier.games.forEach(title=>{
   const card=byTitle.get(title);
   if(!card)return;
   assigned.add(card);
   card.dataset.difficulty=String(index+1);
   const tag=document.createElement("span");
   tag.className="ca25-difficulty-tag";
   tag.textContent=tier.name.split(" · ")[1];
   const h=card.querySelector("h3");
   if(h&&!h.querySelector(".ca25-difficulty-tag"))h.appendChild(tag);
   frag.appendChild(card);
  });
 });
 cards.forEach(card=>{
  if(assigned.has(card))return;
  card.dataset.difficulty="5";
  const h=card.querySelector("h3");
  if(h&&!h.querySelector(".ca25-difficulty-tag")){
   const tag=document.createElement("span");
   tag.className="ca25-difficulty-tag";
   tag.textContent="EXPERT";
   h.appendChild(tag);
  }
  frag.appendChild(card);
 });
 grid.replaceChildren(frag);
}

function ca25AddFilters(){
 const grid=document.querySelector(".game-grid");
 if(!grid||grid.parentElement.querySelector(".ca25-toolbar"))return;
 const toolbar=document.createElement("div");
 toolbar.className="ca25-toolbar";
 toolbar.innerHTML='<label class="ca25-search-label"><span>Find a game</span><input type="search" id="ca25GameSearch" placeholder="Search puzzles, memory, words…" autocomplete="off"></label><label class="ca25-filter-label"><span>Difficulty</span><select id="ca25GameDifficulty"><option value="all">All levels</option><option value="1">Starter</option><option value="2">Warm-up</option><option value="3">Intermediate</option><option value="4">Advanced</option><option value="5">Expert</option></select></label><output class="ca25-game-count" id="ca25GameCount" aria-live="polite">Showing 25 games</output>';
 grid.parentElement.insertBefore(toolbar,grid);
 const search=toolbar.querySelector("#ca25GameSearch"),select=toolbar.querySelector("#ca25GameDifficulty"),count=toolbar.querySelector("#ca25GameCount");
 const headings=[...grid.querySelectorAll(":scope > .ca25-tier-heading")],cards=[...grid.querySelectorAll(":scope > article.game-card")];
 function apply(){
  const query=search.value.trim().toLowerCase(),tier=select.value;let visible=0;
  cards.forEach(card=>{const matchesText=!query||card.textContent.toLowerCase().includes(query),matchesTier=tier==="all"||card.dataset.difficulty===tier;card.hidden=!(matchesText&&matchesTier);if(!card.hidden)visible++;});
  headings.forEach(heading=>{heading.hidden=!cards.some(card=>card.dataset.difficulty===heading.dataset.tier&&!card.hidden);});
  count.textContent="Showing "+visible+" of "+cards.length+" games";
 }
 search.addEventListener("input",apply);select.addEventListener("change",apply);apply();
}
// Initialize each game independently so one broken board cannot disable the rest.
function ca25SafeInit(label, init){
 try{init();}
 catch(error){console.error("[Chaos Arcade] "+label+" failed to initialize:",error);}
}
ca25SafeInit("Sudoku",ca25RenderSudoku);
ca25SafeInit("Minesweeper",ca25MineNew);
ca25SafeInit("Nonogram",ca25NonoRender);
ca25SafeInit("Word Ladder",ca25LadderRender);
ca25SafeInit("Tower of Hanoi",ca25HanoiReset);
ca25SafeInit("Logic Grid Mystery",ca25LogicRender);
ca25SafeInit("Chess Tactics",ca25ChessRender);
ca25SafeInit("game organization",ca25OrganizeArcade);
ca25SafeInit("game filters",ca25AddFilters);

})();
