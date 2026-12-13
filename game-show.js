(() => {
  "use strict";

  const root = document.getElementById("gameCornerSocial");
  if (!root || root.dataset.gameShowReady === "true") return;
  root.dataset.gameShowReady = "true";

  const style = document.createElement("style");
  style.id = "btGameShowStyles";
  style.textContent = `
    #view-community .game-corner-social { display:grid; gap:16px; margin-top:18px; }
    #view-community .gs-stage { position:relative; overflow:hidden; padding:clamp(16px,3vw,25px); border:1px solid rgba(244,197,255,.32); border-radius:22px; background:radial-gradient(ellipse at 50% -30%,rgba(255,190,106,.25),transparent 55%),linear-gradient(145deg,#26183f,#171126 75%); color:#fff7ff; box-shadow:0 16px 42px rgba(9,4,22,.24); }
    #view-community .gs-stage:before { content:""; position:absolute; inset:0; pointer-events:none; opacity:.28; background:repeating-linear-gradient(115deg,transparent 0 34px,rgba(255,255,255,.035) 35px 36px); }
    #view-community .gs-content { position:relative; z-index:1; display:grid; gap:15px; }
    #view-community .gs-topline { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
    #view-community .gs-kicker { color:#ffd28a; font-size:10px; font-weight:950; letter-spacing:.17em; }
    #view-community .gs-live { display:inline-flex; align-items:center; gap:6px; padding:6px 10px; border:1px solid #ffcf8a66; border-radius:999px; color:#ffe1b3; font-size:10px; font-weight:900; letter-spacing:.08em; }
    #view-community .gs-live:before { content:""; width:7px; height:7px; border-radius:50%; background:#ffb85d; box-shadow:0 0 10px #ffb85d; }
    #view-community .gs-title { margin:0; color:#fff8ff; font-size:clamp(27px,5vw,43px); line-height:1.02; letter-spacing:-.04em; }
    #view-community .gs-subtitle { max-width:62ch; margin:0; color:#d7c9e8; font-size:13px; line-height:1.7; }
    #view-community .gs-lights { display:flex; gap:7px; justify-content:center; padding:3px 0; }
    #view-community .gs-lights i { width:8px; height:8px; border-radius:50%; background:#ffcf8a; box-shadow:0 0 12px #ffcf8a; animation:gsPulse 1.8s ease-in-out infinite alternate; }
    #view-community .gs-lights i:nth-child(2n) { animation-delay:.4s; background:#e5aaff; box-shadow:0 0 12px #e5aaff; }
    @keyframes gsPulse { from{opacity:.35;transform:scale(.8)} to{opacity:1;transform:scale(1.2)} }
    #view-community .gs-panel { padding:15px; border:1px solid rgba(239,218,255,.17); border-radius:16px; background:rgba(255,255,255,.065); }
    #view-community .gs-panel h4 { margin:0 0 8px; color:#fff7ff; font-size:17px; }
    #view-community .gs-panel p { color:#d8cde5; font-size:12px; line-height:1.65; }
    #view-community .gs-label { display:block; margin:10px 0 6px; color:#f6eaff; font-size:11px; font-weight:850; }
    #view-community .gs-input { width:100%; min-width:0; box-sizing:border-box; min-height:44px; padding:11px 12px; border:1px solid rgba(234,207,255,.3); border-radius:11px; background:#120d20; color:#fff; font:inherit; font-size:13px; }
    #view-community .gs-input:focus-visible,#view-community .gs-btn:focus-visible { outline:2px solid #ffd28a; outline-offset:3px; }
    #view-community .gs-btn { min-height:42px; padding:10px 14px; border:1px solid rgba(255,220,169,.4); border-radius:11px; background:rgba(255,255,255,.08); color:#fff7ff; font:inherit; font-size:11px; font-weight:900; cursor:pointer; }
    #view-community .gs-btn.primary { border-color:#ffd28a; background:linear-gradient(135deg,#ffdf9f,#ffb75f); color:#2a1732; box-shadow:0 6px 18px #ffb75f30; }
    #view-community .gs-btn:disabled { opacity:.4; cursor:not-allowed; }
    #view-community .gs-actions { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
    #view-community .gs-roster { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
    #view-community .gs-player { display:flex; align-items:center; justify-content:space-between; gap:8px; min-width:0; padding:10px 11px; border:1px solid rgba(239,218,255,.16); border-radius:12px; background:rgba(255,255,255,.055); }
    #view-community .gs-player.current { border-color:#ffd28a; background:rgba(255,210,138,.12); }
    #view-community .gs-player-name { min-width:0; overflow-wrap:anywhere; color:#fff; font-size:12px; font-weight:850; }
    #view-community .gs-player-score { flex:0 0 auto; color:#ffd28a; font-size:12px; font-weight:950; font-variant-numeric:tabular-nums; }
    #view-community .gs-turn { display:flex; align-items:center; gap:10px; padding:11px 13px; border:1px solid #ffd28a55; border-radius:13px; background:rgba(255,210,138,.1); }
    #view-community .gs-turn strong { color:#ffe1ad; font-size:14px; }
    #view-community .gs-turn small { display:block; color:#d7c9e8; font-size:10px; }
    #view-community .gs-round-number { display:inline-grid; place-items:center; flex:0 0 38px; height:38px; border-radius:12px; background:#ffd28a; color:#2a1732; font-size:14px; font-weight:1000; }
    #view-community .gs-lot-grid,#view-community .gs-vault-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
    #view-community .gs-lot,#view-community .gs-vault { min-width:0; min-height:100px; padding:12px 7px; border:1px solid rgba(239,218,255,.2); border-radius:13px; background:linear-gradient(155deg,rgba(255,255,255,.1),rgba(255,255,255,.035)); color:#fff; text-align:center; cursor:pointer; }
    #view-community .gs-lot strong,#view-community .gs-vault strong { display:block; margin-bottom:5px; color:#ffe0a9; font-size:12px; }
    #view-community .gs-lot span,#view-community .gs-vault span { display:block; color:#d8cde5; font-size:10px; line-height:1.45; }
    #view-community .gs-lot:disabled,#view-community .gs-vault:disabled { opacity:.55; cursor:default; }
    #view-community .gs-feedback { min-height:22px; margin:0; color:#ffe0a9!important; font-size:12px!important; font-weight:800; }
    #view-community .gs-result { padding:13px; border:1px solid #ffd28a66; border-radius:13px; background:rgba(255,210,138,.1); color:#fff3d8; font-size:13px; line-height:1.65; }
    #view-community .gs-hidden { display:none!important; }
    #view-community .gs-scoreboard { display:grid; gap:7px; }
    #view-community .gs-score-row { display:grid; grid-template-columns:28px minmax(0,1fr) auto; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; background:rgba(255,255,255,.055); }
    #view-community .gs-rank { color:#ffd28a; font-size:12px; font-weight:950; }
    #view-community .gs-score-row strong { min-width:0; color:#fff; font-size:11px; overflow-wrap:anywhere; }
    #view-community .gs-score-row span:last-child { color:#ffe0a9; font-size:11px; font-weight:900; }
    #view-community .gs-foot { margin:0; color:#bbaecc!important; font-size:10px!important; line-height:1.6; }
    @media(max-width:520px) {
      #view-community .gs-roster { grid-template-columns:1fr; }
      #view-community .gs-stage { padding:15px; border-radius:17px; }
      #view-community .gs-lot,#view-community .gs-vault { min-height:88px; }
      #view-community .gs-btn { flex:1 1 auto; }
    }
    @media(prefers-reduced-motion:reduce) { #view-community .gs-lights i { animation:none; } }
  `;
  document.head.appendChild(style);

  root.innerHTML = `
    <section class="gs-stage">
      <div class="gs-content">
        <div class="gs-topline"><span class="gs-kicker">TAMBAYAN LOUNGE · LIVE STUDIO</span><span class="gs-live">STUDIO 42</span></div>
        <div class="gs-lights" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div><h3 class="gs-title">THE TAMBAYAN<br>GAME SHOW</h3><p class="gs-subtitle">No ordinary quiz night. Bring your crew to the stage for secret bids, risky vault picks, and one high-stakes finale. Pass the device between contestants or host the rounds together in your chatroom.</p></div>
        <section class="gs-panel" id="gsSetup">
          <h4>🎟️ Assemble your contestants</h4>
          <p>Set up 2–6 players. This is a pass-the-device party session: scores stay on this screen and are not saved to your account.</p>
          <label class="gs-label" for="gsNames">Contestant names · separate with commas</label>
          <input class="gs-input" id="gsNames" maxlength="180" value="Player 1, Player 2, Player 3" autocomplete="off">
          <div class="gs-actions" style="margin-top:12px"><button class="gs-btn primary" id="gsStart" type="button">🎬 Start the show</button><button class="gs-btn" id="gsShare" type="button">Copy show invite</button></div>
          <p class="gs-foot">Tip: for friends joining remotely, copy the round invite and share it in your Public Tambayan or room chat. The live scorekeeper is the person hosting this screen.</p>
        </section>
        <section class="gs-panel gs-hidden" id="gsGame">
          <div class="gs-turn"><span class="gs-round-number" id="gsRoundNumber">1</span><div><strong id="gsRoundTitle">THE AUCTION FLOOR</strong><small id="gsRoundSub">Spend wisely. The prize is hidden.</small></div></div>
          <div id="gsRoundBody" style="margin-top:13px"></div>
          <p class="gs-feedback" id="gsFeedback" role="status" aria-live="polite"></p>
          <div class="gs-actions" id="gsRoundActions"></div>
        </section>
        <section class="gs-panel gs-hidden" id="gsBoard">
          <div class="gs-topline"><h4 style="margin:0">🏆 Studio scoreboard</h4><span class="gs-kicker" id="gsBoardStatus">SHOW IN PROGRESS</span></div>
          <div class="gs-scoreboard" id="gsScores" style="margin-top:11px"></div>
        </section>
        <section class="gs-panel gs-hidden" id="gsWinner">
          <div class="gs-lights" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
          <p class="gs-kicker">THE FINAL REVEAL</p><h4 id="gsWinnerTitle">And the Studio 42 champion is...</h4>
          <div class="gs-result" id="gsWinnerResult"></div>
          <div class="gs-actions" style="margin-top:12px"><button class="gs-btn primary" id="gsReplay" type="button">Run it back</button><button class="gs-btn" id="gsReset" type="button">New contestants</button></div>
        </section>
      </div>
    </section>
  `;

  const $ = id => root.querySelector("#" + id);
  const state = { players: [], round: 0, turn: 0, bids: [], lots: [], vault: [], vaultPicks: [], finalGuesses: [], finalTarget: 0, phase: "setup", usedLots: [] };
  const auctionLots = [
    { name:"The Golden Remote", clue:"A prize with suspiciously powerful couch energy.", value:24 },
    { name:"A VIP Queue Pass", clue:"Skip one imaginary line. Worth more than it looks.", value:18 },
    { name:"The Mystery Crown", clue:"Looks expensive. Its actual value is a surprise.", value:30 },
    { name:"A Bottomless Snack Bowl", clue:"A tiny luxury with a big reputation.", value:27 },
    { name:"The Last Brain Cell", clue:"Rare, fragile, and highly sought after.", value:21 },
    { name:"A Weekend Extension", clue:"A priceless little break from Monday.", value:35 }
  ];
  const finalQuestions = [
    { q:"How many keys are on a standard full-size piano?", answer:88, unit:"keys" },
    { q:"How many minutes are there in one full day?", answer:1440, unit:"minutes" },
    { q:"How many hearts does an octopus have?", answer:3, unit:"hearts" },
    { q:"How many sides does a standard 20-sided die have?", answer:20, unit:"sides" },
    { q:"How many squares are on a standard chessboard?", answer:64, unit:"squares" }
  ];

  function shuffle(items) {
    const copy = items.slice();
    for (let i=copy.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [copy[i],copy[j]]=[copy[j],copy[i]]; }
    return copy;
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
  }
  function say(message) { $("gsFeedback").textContent = message || ""; }
  function renderScores() {
    $("gsBoard").classList.remove("gs-hidden");
    $("gsScores").innerHTML = state.players.map((p,i)=>({p,i})).sort((a,b)=>b.p.score-a.p.score).map((x,rank)=>
      '<div class="gs-score-row"><span class="gs-rank">#'+(rank+1)+'</span><strong>'+escapeHtml(x.p.name)+'</strong><span>'+x.p.score+' pts · '+x.p.tokens+' tokens</span></div>'
    ).join("");
  }
  function setRound(title, sub, number) {
    $("gsRoundNumber").textContent = number;
    $("gsRoundTitle").textContent = title;
    $("gsRoundSub").textContent = sub;
    $("gsRoundBody").replaceChildren();
    $("gsRoundActions").replaceChildren();
    say("");
    renderScores();
  }
  function button(label, action, primary=false) {
    const b=document.createElement("button"); b.type="button"; b.className="gs-btn"+(primary?" primary":""); b.textContent=label; b.addEventListener("click",action); $("gsRoundActions").appendChild(b); return b;
  }
  function playerTurnPrompt(instruction) {
    const p=state.players[state.turn];
    const box=document.createElement("div"); box.className="gs-turn";
    box.innerHTML='<span class="gs-round-number">✦</span><div><strong>'+escapeHtml(p.name)+'</strong><small>'+escapeHtml(instruction)+'</small></div>';
    $("gsRoundBody").appendChild(box);
  }
  function beginShow() {
    const names=$("gsNames").value.split(",").map(x=>x.trim()).filter(Boolean).slice(0,6);
    if(names.length<2){ $("gsFeedback").textContent="Add at least two contestant names to start."; return; }
    const unique=[];
    names.forEach(name=>{if(!unique.some(x=>x.toLowerCase()===name.toLowerCase())) unique.push(name);});
    if(unique.length<2){ $("gsFeedback").textContent="Use at least two different names."; return; }
    state.players=unique.map(name=>({name,score:0,tokens:30}));
    state.round=1; state.turn=0; state.bids=[]; state.vaultPicks=[]; state.finalGuesses=[]; state.usedLots=[];
    $("gsSetup").classList.add("gs-hidden"); $("gsWinner").classList.add("gs-hidden"); $("gsGame").classList.remove("gs-hidden");
    startAuction();
  }
  function startAuction() {
    state.phase="auction"; state.turn=0; state.bids=[];
    const lot=shuffle(auctionLots.filter(x=>!state.usedLots.includes(x.name)))[0] || auctionLots[0];
    state.usedLots.push(lot.name); state.activeLot=lot;
    setRound("THE AUCTION FLOOR","Round 1 · Bid for a mystery prize",1);
    const intro=document.createElement("div"); intro.className="gs-result"; intro.innerHTML='<strong>'+escapeHtml(lot.name)+'</strong><br>'+escapeHtml(lot.clue)+'<br><small>Secret value: hidden until every contestant has bid. Each player has 30 studio tokens.</small>';
    $("gsRoundBody").appendChild(intro);
    playerTurnPrompt("Enter a secret bid from 0 to 30 tokens. Pass the screen after submitting.");
    const label=document.createElement("label"); label.className="gs-label"; label.textContent="Your bid";
    const input=document.createElement("input"); input.className="gs-input"; input.type="number"; input.min="0"; input.max="30"; input.step="1"; input.inputMode="numeric"; input.placeholder="0–30 tokens";
    $("gsRoundBody").append(label,input);
    button("Lock in bid",()=>{
      const bid=Number(input.value), p=state.players[state.turn];
      if(!Number.isInteger(bid)||bid<0||bid>30||bid>p.tokens){say("Enter a whole-number bid within your 30-token budget.");return;}
      state.bids.push({player:state.turn,bid});
      state.turn++;
      if(state.turn<state.players.length){startAuctionTurn();} else revealAuction();
    },true);
  }
  function startAuctionTurn() {
    const lot=state.activeLot;
    setRound("THE AUCTION FLOOR","Round 1 · Secret bids",1);
    const intro=document.createElement("div"); intro.className="gs-result"; intro.textContent=lot.name+" · "+lot.clue+" Your bid stays hidden until the reveal.";
    $("gsRoundBody").appendChild(intro);
    playerTurnPrompt("Next contestant only. Keep previous bids secret.");
    const input=document.createElement("input"); input.className="gs-input"; input.type="number"; input.min="0"; input.max="30"; input.step="1"; input.inputMode="numeric"; input.placeholder="0–30 tokens";
    $("gsRoundBody").appendChild(input);
    button("Lock in bid",()=>{
      const bid=Number(input.value),p=state.players[state.turn];
      if(!Number.isInteger(bid)||bid<0||bid>30||bid>p.tokens){say("Enter a whole-number bid within your 30-token budget.");return;}
      state.bids.push({player:state.turn,bid}); state.turn++;
      if(state.turn<state.players.length) startAuctionTurn(); else revealAuction();
    },true);
  }
  function revealAuction() {
    const highest=Math.max(...state.bids.map(x=>x.bid));
    const winners=state.bids.filter(x=>x.bid===highest);
    const winner=winners.length===1?winners[0]:null;
    state.bids.forEach(x=>{state.players[x.player].tokens-=x.bid;});
    if(winner){state.players[winner.player].score+=state.activeLot.value;}
    setRound("THE AUCTION REVEAL","The bids are open. Did anyone overpay?",1);
    const rows=state.bids.map(x=>'<div class="gs-score-row"><strong>'+escapeHtml(state.players[x.player].name)+'</strong><span>'+x.bid+' tokens</span></div>').join("");
    const result=document.createElement("div"); result.className="gs-result"; result.innerHTML='<strong>Hidden value: '+state.activeLot.value+' points</strong><br>'+(winner?escapeHtml(state.players[winner.player].name)+' wins the lot and '+state.activeLot.value+' points!':"It's a tie at the top — the lot goes unsold. No points awarded.")+'<div style="margin-top:10px">'+rows+'</div>';
    $("gsRoundBody").appendChild(result); renderScores();
    button("Open the mystery vault →",startVault,true);
  }
  function startVault() {
    state.phase="vault"; state.round=2; state.turn=0; state.vault=shuffle([20,15,10,8,5,0,-5,-10]).slice(0,state.players.length); state.vaultPicks=[];
    setRound("THE MYSTERY VAULT","Round 2 · Choose without knowing what is inside",2);
    const intro=document.createElement("div"); intro.className="gs-result"; intro.textContent="Every contestant gets one sealed vault. Some hold a jackpot. One may cost you points. Choose carefully.";
    $("gsRoundBody").appendChild(intro);
    renderVaultTurn();
  }
  function renderVaultTurn() {
    setRound("THE MYSTERY VAULT","Round 2 · Secret envelope picks",2);
    playerTurnPrompt("Choose one sealed vault. Keep the reveal hidden until everyone has picked.");
    const grid=document.createElement("div"); grid.className="gs-vault-grid";
    const icons=["✦","♛","☾","◇","✧","♢","★","⬡"];
    state.vault.forEach((value,index)=>{
      const used=state.vaultPicks.some(x=>x.index===index);
      const b=document.createElement("button"); b.type="button"; b.className="gs-vault"; b.disabled=used;
      b.innerHTML='<strong>'+icons[index%icons.length]+' VAULT '+(index+1)+'</strong><span>'+(used?"Already chosen":"Sealed · choose me?")+'</span>';
      b.addEventListener("click",()=>{
        state.vaultPicks.push({player:state.turn,index,value});
        state.turn++;
        if(state.turn<state.players.length) renderVaultTurn(); else revealVault();
      });
      grid.appendChild(b);
    });
    $("gsRoundBody").appendChild(grid);
    const picked=document.createElement("p"); picked.className="gs-foot"; picked.textContent=state.vaultPicks.length+" of "+state.players.length+" vaults chosen.";
    $("gsRoundBody").appendChild(picked);
  }
  function revealVault() {
    state.vaultPicks.forEach(x=>{state.players[x.player].score+=x.value;});
    setRound("VAULTS UNSEALED","The good, the bad, and the glittering.",2);
    const result=document.createElement("div"); result.className="gs-result";
    result.innerHTML=state.vaultPicks.map(x=>'<div class="gs-score-row"><strong>'+escapeHtml(state.players[x.player].name)+' · Vault '+(x.index+1)+'</strong><span>'+(x.value>0?"+":"")+x.value+' pts</span></div>').join("");
    $("gsRoundBody").appendChild(result); renderScores();
    button("Go to the final wager →",startFinal,true);
  }
  function startFinal() {
    state.phase="final"; state.round=3; state.turn=0; state.finalGuesses=[];
    const q=shuffle(finalQuestions)[0]; state.finalQuestion=q; state.finalTarget=q.answer;
    setRound("THE FINAL WAGER","Round 3 · One answer. One last chance to climb.",3);
    const prompt=document.createElement("div"); prompt.className="gs-result"; prompt.innerHTML='<strong>FINAL QUESTION</strong><br>'+escapeHtml(q.q)+'<br><small>Each contestant wagers 0–10 points, then submits a guess. Closest guess wins their wager as bonus points.</small>';
    $("gsRoundBody").appendChild(prompt);
    renderFinalTurn();
  }
  function renderFinalTurn() {
    setRound("THE FINAL WAGER","Round 3 · Private answers",3);
    const q=state.finalQuestion;
    const prompt=document.createElement("div"); prompt.className="gs-result"; prompt.innerHTML='<strong>FINAL QUESTION</strong><br>'+escapeHtml(q.q);
    $("gsRoundBody").appendChild(prompt);
    playerTurnPrompt("Pass the screen to "+state.players[state.turn].name+". Keep the guess secret.");
    const wagerLabel=document.createElement("label"); wagerLabel.className="gs-label"; wagerLabel.textContent="Your wager (0–10 points)";
    const wager=document.createElement("input"); wager.className="gs-input"; wager.type="number"; wager.min="0"; wager.max="10"; wager.step="1"; wager.value="5"; wager.inputMode="numeric";
    const guessLabel=document.createElement("label"); guessLabel.className="gs-label"; guessLabel.textContent="Your answer";
    const guess=document.createElement("input"); guess.className="gs-input"; guess.type="number"; guess.min="0"; guess.max="100000"; guess.step="1"; guess.placeholder="Enter a number"; guess.inputMode="numeric";
    $("gsRoundBody").append(wagerLabel,wager,guessLabel,guess);
    button("Seal final answer",()=>{
      const w=Number(wager.value),g=Number(guess.value);
      if(!Number.isInteger(w)||w<0||w>10||w>state.players[state.turn].score+10){say("Choose a whole-number wager between 0 and 10.");return;}
      if(!Number.isInteger(g)||g<0||g>100000){say("Enter a whole-number answer.");return;}
      state.finalGuesses.push({player:state.turn,wager:w,guess:g}); state.turn++;
      if(state.turn<state.players.length) renderFinalTurn(); else revealFinal();
    },true);
  }
  function revealFinal() {
    const q=state.finalQuestion;
    const closest=Math.min(...state.finalGuesses.map(x=>Math.abs(x.guess-q.answer)));
    const winners=state.finalGuesses.filter(x=>Math.abs(x.guess-q.answer)===closest);
    winners.forEach(x=>{state.players[x.player].score+=x.wager;});
    setRound("THE FINAL REVEAL","The studio holds its breath...",3);
    const result=document.createElement("div"); result.className="gs-result";
    result.innerHTML='<strong>Correct answer: '+q.answer+' '+escapeHtml(q.unit)+'</strong><br>'+state.finalGuesses.map(x=>'<div class="gs-score-row"><strong>'+escapeHtml(state.players[x.player].name)+' · guessed '+x.guess+'</strong><span>±'+Math.abs(x.guess-q.answer)+' · wager '+x.wager+'</span></div>').join("")+'<p style="margin-bottom:0">'+winners.map(x=>escapeHtml(state.players[x.player].name)).join(" & ")+' takes the final wager bonus!</p>';
    $("gsRoundBody").appendChild(result); renderScores();
    button("Reveal the champion 🏆",finishShow,true);
  }
  function finishShow() {
    state.phase="complete";
    const sorted=state.players.slice().sort((a,b)=>b.score-a.score);
    const winners=sorted.filter(p=>p.score===sorted[0].score);
    $("gsGame").classList.add("gs-hidden"); $("gsWinner").classList.remove("gs-hidden");
    $("gsBoardStatus").textContent="SHOW COMPLETE"; renderScores();
    $("gsWinnerTitle").textContent=winners.length>1?"We have a studio tie!":"The Studio 42 champion is...";
    $("gsWinnerResult").innerHTML='<strong>'+winners.map(p=>escapeHtml(p.name)).join(" & ")+'</strong> · '+sorted[0].score+' points<br><br>'+sorted.map((p,i)=>(i+1)+'. '+escapeHtml(p.name)+' — '+p.score+' points').join("<br>")+'<br><br>Thanks for playing. The stage is yours again whenever your crew is ready.';
  }
  function resetShow(newNames) {
    $("gsGame").classList.add("gs-hidden"); $("gsWinner").classList.add("gs-hidden"); $("gsBoard").classList.add("gs-hidden"); $("gsSetup").classList.remove("gs-hidden");
    if(newNames) $("gsNames").focus();
  }
  $("gsStart").addEventListener("click",beginShow);
  $("gsShare").addEventListener("click",async()=>{
    const text="🎬 THE TAMBAYAN GAME SHOW · STUDIO 42\nBring 2–6 contestants for secret auctions, mystery vaults, and a final wager. Open the Tambayan Lounge → Game Show and bring your crew!";
    try{await navigator.clipboard.writeText(text);$("gsShare").textContent="Invite copied ✓";}catch(_){$("gsShare").textContent="Copy unavailable";}
    setTimeout(()=>{$("gsShare").textContent="Copy show invite";},1600);
  });
  $("gsReplay").addEventListener("click",()=>{ $("gsNames").value=state.players.map(p=>p.name).join(", "); resetShow(false); beginShow(); });
  $("gsReset").addEventListener("click",()=>resetShow(true));
})();