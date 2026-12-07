(() => {
  "use strict";
  const host = document.getElementById("arcadeChampionship");
  if (!host || host.dataset.ready === "true") return;
  host.dataset.ready = "true";

  const questions = [
    {tier:"bronze",q:"Which planet is known as the Red Planet?",a:["Mars","Venus","Jupiter","Mercury"],correct:0,why:"Mars looks reddish because of iron-rich dust."},
    {tier:"bronze",q:"How many sides does a hexagon have?",a:["Five","Six","Seven","Eight"],correct:1,why:"A hexagon has six sides."},
    {tier:"bronze",q:"Which animal is a mammal that can fly?",a:["Penguin","Bat","Eagle","Butterfly"],correct:1,why:"Bats are the only mammals capable of sustained flight."},
    {tier:"bronze",q:"What is the opposite of 'scarce'?",a:["Rare","Limited","Abundant","Tiny"],correct:2,why:"Abundant means plentiful."},
    {tier:"bronze",q:"Which ocean is the largest?",a:["Atlantic","Indian","Arctic","Pacific"],correct:3,why:"The Pacific is the largest and deepest ocean."},
    {tier:"bronze",q:"What do bees collect from flowers?",a:["Nectar","Dew","Sap","Pollen only"],correct:0,why:"Bees collect nectar and pollen; nectar is their main sugary energy source."},
    {tier:"bronze",q:"Which instrument has black and white keys?",a:["Violin","Flute","Piano","Drum"],correct:2,why:"A piano keyboard uses black and white keys."},
    {tier:"bronze",q:"How many minutes are in two hours?",a:["100","110","120","140"],correct:2,why:"Two times 60 minutes equals 120."},
    {tier:"silver",q:"What is the chemical symbol for sodium?",a:["So","Na","S","Sn"],correct:1,why:"Na comes from the Latin name natrium."},
    {tier:"silver",q:"Which number is prime?",a:["21","27","29","33"],correct:2,why:"29 has no positive divisors other than 1 and itself."},
    {tier:"silver",q:"What is the process by which plants lose water vapor?",a:["Respiration","Transpiration","Fermentation","Germination"],correct:1,why:"Transpiration is water loss from plant surfaces, especially leaves."},
    {tier:"silver",q:"Which language family does Spanish belong to?",a:["Germanic","Slavic","Romance","Celtic"],correct:2,why:"Spanish developed from Latin and is a Romance language."},
    {tier:"silver",q:"What is the value of 3² + 4²?",a:["12","25","49","7"],correct:1,why:"9 + 16 = 25."},
    {tier:"silver",q:"Which layer of Earth is liquid?",a:["Inner core","Outer core","Crust","Upper mantle"],correct:1,why:"Earth's outer core is liquid metal."},
    {tier:"silver",q:"In computing, what does RAM stand for?",a:["Read Access Memory","Random Access Memory","Rapid Active Module","Remote Allocation Mode"],correct:1,why:"RAM stands for Random Access Memory."},
    {tier:"silver",q:"Which artist painted The Starry Night?",a:["Claude Monet","Vincent van Gogh","Pablo Picasso","Edvard Munch"],correct:1,why:"Vincent van Gogh painted it in 1889."},
    {tier:"gold",q:"Which number is the smallest perfect number?",a:["4","6","8","12"],correct:1,why:"6 = 1 + 2 + 3, its positive proper divisors."},
    {tier:"gold",q:"What is the term for a word that is its own opposite in different contexts?",a:["Homophone","Contronym","Palindrome","Acronym"],correct:1,why:"A contronym (also called an auto-antonym) has opposite meanings."},
    {tier:"gold",q:"Which scientist formulated the uncertainty principle?",a:["Niels Bohr","Erwin Schrödinger","Werner Heisenberg","Max Planck"],correct:2,why:"Heisenberg introduced the uncertainty principle."},
    {tier:"gold",q:"What is the next prime number after 47?",a:["49","51","53","57"],correct:2,why:"53 is prime; 49, 51, and 57 are composite."},
    {tier:"gold",q:"Which ancient writing system used wedge-shaped marks?",a:["Hieroglyphics","Cuneiform","Linear B","Runes"],correct:1,why:"Cuneiform was pressed into clay using a wedge-shaped stylus."},
    {tier:"gold",q:"What does the acronym 'LASER' describe?",a:["Light Amplification by Stimulated Emission of Radiation","Low Amplitude Signal Energy Reflection","Light Alignment through Solar Emission Rays","Linear Amplification by Spectral Energy Resonance"],correct:0,why:"LASER expands to Light Amplification by Stimulated Emission of Radiation."},
    {tier:"gold",q:"Which mathematical constant is the ratio of a circle's circumference to its diameter?",a:["e","phi","pi","sqrt(2)"],correct:2,why:"That ratio is pi, approximately 3.14159."},
    {tier:"gold",q:"Which blood vessels carry blood away from the heart?",a:["Veins","Arteries","Capillaries","Venules"],correct:1,why:"Arteries carry blood away from the heart."}
  ];

  const $ = id => document.getElementById(id);
  const defaults = {season:"S1",best:0,attempts:0,wins:0,totalCorrect:0,rewardClaimed:[]};
  let saved = {...defaults};
  let tier = "bronze", deck = [], index = 0, score = 0, correctCount = 0, streak = 0, bestStreak = 0;
  let seconds = 90, timer = null, active = false, answered = false;

  function load() {
    try {
      const bridge = window.tambayanProgress;
      if (bridge?.accountProgressReady) {
        const value = bridge.getGameSave?.("arcade-championships");
        if (value && typeof value === "object") saved = {...defaults,...value};
      }
    } catch (_) {}
    renderRecord();
  }
  function persist() {
    try {
      const bridge = window.tambayanProgress;
      if (bridge?.accountProgressReady) bridge.setGameSave?.("arcade-championships", saved);
    } catch (error) { console.warn("Championship save skipped:", error); }
    renderRecord();
  }
  function renderRecord() {
    $("champBest").textContent = saved.best.toLocaleString();
    $("champWins").textContent = saved.wins.toLocaleString();
    $("champAttempts").textContent = saved.attempts.toLocaleString();
  }
  function shuffle(list) {
    const copy = list.slice();
    for (let i=copy.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function stopTimer() {
    if (timer) clearInterval(timer);
    timer = null;
  }
  function paintClock() {
    $("champClock").textContent = seconds + "s";
    $("champClock").classList.toggle("urgent", seconds <= 15);
  }
  function finish(message) {
    if (!active) return;
    active = false;
    stopTimer();
    saved.attempts += 1;
    saved.totalCorrect += correctCount;
    saved.best = Math.max(saved.best, score);
    const won = correctCount >= 6;
    if (won) saved.wins += 1;
    persist();
    $("champQuestion").textContent = won ? "🏆 Championship cleared!" : "Round complete";
    $("champChoices").replaceChildren();
    $("champFeedback").textContent = message + " Final score: " + score.toLocaleString() + " · " + correctCount + "/8 correct.";
    $("champStart").textContent = "Play another championship";
    $("champStart").disabled = false;
    $("champProgress").textContent = "SEASON 1 · " + (won ? "QUALIFIED" : "KEEP TRAINING");
    const rewardKey = "season-1-" + (tier || "bronze");
    if (won && !saved.rewardClaimed.includes(rewardKey)) {
      const amount = tier === "gold" ? 20 : tier === "silver" ? 15 : 10;
      if (typeof window.tambayanApplyLoungeReward === "function") {
        window.tambayanApplyLoungeReward("xp", amount, "Arcade Championship cleared!");
        saved.rewardClaimed.push(rewardKey);
        persist();
        $("champFeedback").textContent += " +" + amount + " XP season-clear bonus!";
      }
    }
  }
  function renderQuestion() {
    const item = deck[index];
    answered = false;
    $("champProgress").textContent = "ROUND " + (index+1) + " / 8 · " + tier.toUpperCase();
    $("champQuestion").textContent = item.q;
    $("champChoices").replaceChildren();
    item.a.forEach((answer,i) => {
      const button=document.createElement("button");
      button.type="button"; button.className="champ-choice"; button.textContent=answer;
      button.addEventListener("click",()=>choose(i,button));
      $("champChoices").appendChild(button);
    });
    $("champFeedback").textContent = "Choose carefully. You have one answer per round.";
    $("champScore").textContent = score.toLocaleString();
    $("champStreak").textContent = streak;
  }
  function choose(choice, button) {
    if (!active || answered) return;
    answered = true;
    const item=deck[index];
    const buttons=[...$("champChoices").querySelectorAll("button")];
    buttons.forEach((b,i)=>{b.disabled=true;if(i===item.correct)b.classList.add("correct");});
    if (choice===item.correct) {
      correctCount++; streak++; bestStreak=Math.max(bestStreak,streak);
      const bonus=Math.max(50,100+seconds*2+Math.min(streak,5)*20);
      score+=bonus;
      $("champFeedback").textContent="Correct! +" + bonus + " points. " + item.why;
    } else {
      streak=0; button.classList.add("wrong");
      $("champFeedback").textContent="Not this time. " + item.why;
    }
    $("champScore").textContent=score.toLocaleString();
    $("champStreak").textContent=streak;
    window.setTimeout(()=>{
      if (!active) return;
      index++;
      if (index>=deck.length) finish("You completed all eight rounds.");
      else renderQuestion();
    },950);
  }
  function start() {
    stopTimer();
    tier=$("champTier").value;
    deck=shuffle(questions.filter(q=>q.tier===tier)).slice(0,8);
    index=0;score=0;correctCount=0;streak=0;bestStreak=0;seconds=90;active=true;
    $("champStart").disabled=true;
    $("champTier").disabled=true;
    $("champFeedback").textContent="The clock is live. Good luck!";
    paintClock();renderQuestion();
    timer=window.setInterval(()=>{
      if (!active) return;
      seconds--;paintClock();
      if (seconds<=0) finish("Time is up!");
    },1000);
  }
  $("champStart").addEventListener("click",start);
  $("champTier").addEventListener("change",()=>{if(!active)$("champFeedback").textContent="Tier selected. Start when you're ready.";});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&active){stopTimer();finish("Round ended because the game was left.");}});
  window.addEventListener("tambayan:account-progress-ready",load);
  $("champStart").addEventListener("click",()=>{if(!active)$("champTier").disabled=false;});
  const style=document.createElement("style");
  style.textContent=`
    #arcadeChampionship{grid-column:1/-1;position:relative;overflow:hidden;border:1px solid rgba(208,177,255,.42);background:radial-gradient(ellipse at 85% 0%,rgba(255,202,120,.2),transparent 42%),linear-gradient(145deg,#292044,#171326);color:#fff;padding:clamp(17px,3vw,25px);border-radius:22px;box-shadow:0 15px 36px #09051455}
    #arcadeChampionship .champ-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
    #arcadeChampionship .champ-kicker{font-size:.72rem;letter-spacing:.16em;font-weight:900;color:#f5ce8d}
    #arcadeChampionship h3{margin:7px 0;color:#fff;font-size:clamp(1.3rem,3vw,1.8rem)}
    #arcadeChampionship p{color:#e2d8f2;line-height:1.55}
    #arcadeChampionship .champ-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:16px 0}
    #arcadeChampionship .champ-stat{padding:11px;border:1px solid #ffffff24;border-radius:13px;background:#ffffff0d;min-width:0}
    #arcadeChampionship .champ-stat b{display:block;font-size:1.15rem;color:#fff}
    #arcadeChampionship .champ-stat small{font-size:.68rem;color:#cfc1e4;font-weight:800;letter-spacing:.08em}
    #arcadeChampionship .champ-controls{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
    #arcadeChampionship select,#arcadeChampionship button{min-height:42px;border-radius:11px;font:inherit}
    #arcadeChampionship select{padding:8px 12px;background:#211a31;color:#fff;border:1px solid #bba1db}
    #arcadeChampionship button{padding:9px 15px;border:1px solid #f3d9a6;background:linear-gradient(120deg,#f5d69d,#cba3ed);color:#251a32;font-weight:900}
    #arcadeChampionship button:disabled{opacity:.62;cursor:not-allowed}
    #arcadeChampionship .champ-arena{margin-top:14px;padding:clamp(14px,2.5vw,20px);border-radius:16px;background:#100d1dbb;border:1px solid #ffffff1d}
    #arcadeChampionship .champ-meta{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;color:#d9c9ed;font-size:.78rem;font-weight:900;letter-spacing:.08em}
    #arcadeChampionship #champClock.urgent{color:#ff8b9d}
    #arcadeChampionship #champQuestion{font-size:clamp(1.05rem,2.4vw,1.35rem);line-height:1.4;color:#fff;margin:18px 0}
    #arcadeChampionship .champ-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    #arcadeChampionship .champ-choice{background:#37294e;color:#fff;border:1px solid #8f76aa;text-align:left}
    #arcadeChampionship .champ-choice.correct{background:#23523f;color:#e6ffef;border-color:#78d6a2}
    #arcadeChampionship .champ-choice.wrong{background:#632e45;color:#fff0f4;border-color:#ff9bb2}
    #arcadeChampionship #champFeedback{min-height:48px;margin:12px 0 0;color:#e6d9f6}
    @media(max-width:560px){#arcadeChampionship .champ-stats{grid-template-columns:repeat(2,minmax(0,1fr))}#arcadeChampionship .champ-choices{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);
  load();
})();