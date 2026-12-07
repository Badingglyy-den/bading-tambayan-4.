(() => {
  "use strict";
  const root = document.getElementById("gameCornerSocial");
  if (!root || root.dataset.boothsReady === "true") return;
  root.dataset.boothsReady = "true";

  const legacyStage = root.querySelector(".gs-stage");
  const showView = document.createElement("section");
  showView.className = "gcb-view";
  showView.id = "gcb-game-show";
  showView.hidden = true;
  const showBack = document.createElement("button");
  showBack.type = "button";
  showBack.className = "gcb-back gcb-show-back";
  showBack.textContent = "← Back to booths";
  showView.appendChild(showBack);
  if (legacyStage) showView.appendChild(legacyStage);

  const style = document.createElement("style");
  style.textContent = [
    "#view-community #gameCornerSocial{display:grid;gap:16px;margin-top:16px}",
    "#view-community .gcb-intro{padding:17px;border:1px solid var(--line);border-radius:17px;background:linear-gradient(135deg,#302448,#50366b);color:#fff}",
    "#view-community .gcb-intro strong{display:block;font-size:clamp(19px,3vw,25px);margin-bottom:5px}",
    "#view-community .gcb-intro p{margin:0;color:#eee2ff;font-size:12px;line-height:1.65}",
    "#view-community .gcb-ticketbar{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 13px;border:1px solid var(--line);border-radius:13px;background:var(--panel);color:var(--text);font-size:12px;font-weight:850}",
    "#view-community .gcb-ticketbar span:last-child{color:#9b70d2}",
    "#view-community .gcb-booths{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}",
    "#view-community .gcb-booth[data-booth=\u0027prizes\u0027]{background:linear-gradient(145deg,#fff0c9,var(--panel) 72%);border-color:#d9b15e}",
    "#view-community .gcb-prize-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:13px}",
    "#view-community .gcb-prize{display:flex;flex-direction:column;gap:8px;min-width:0;padding:13px;border:1px solid var(--line);border-radius:14px;background:var(--panel2)}",
    "#view-community .gcb-prize .gcb-prize-art{display:grid;place-items:center;min-height:64px;border-radius:11px;background:linear-gradient(135deg,#fff0cc,#f5e4ff);font-size:31px}",
    "#view-community .gcb-prize strong{font-size:12px;color:var(--text)}",
    "#view-community .gcb-prize p{margin:0;color:var(--muted);font-size:10px;line-height:1.5}",
    "#view-community .gcb-prize .gcb-price{color:#94652b;font-size:11px;font-weight:950}",
    "#view-community .gcb-prize .gcb-btn{width:100%;margin-top:auto}",
    "#view-community .gcb-collection{margin-top:17px;padding:14px;border:1px dashed var(--line);border-radius:14px}",
    "#view-community .gcb-collection h5{margin:0 0 9px;font-size:13px;color:var(--text)}",
    "#view-community .gcb-owned-list{display:flex;flex-wrap:wrap;gap:7px}",
    "#view-community .gcb-owned{padding:7px 9px;border-radius:20px;background:var(--panel2);color:var(--text);font-size:10px;font-weight:800}",
    "#view-community .gcb-booth{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-height:145px;padding:15px;border:1px solid var(--line);border-radius:17px;background:var(--panel);color:var(--text);text-align:left;cursor:pointer;overflow:hidden;transition:transform .18s,border-color .18s}",
    "#view-community .gcb-booth:not([data-booth=\u0027show\u0027]){color:#2a2034}",
    "#view-community .gcb-booth:not([data-booth=\u0027show\u0027]) small,#view-community .gcb-booth:not([data-booth=\u0027show\u0027]) em{color:#62556f}",
    "#view-community .gcb-booth:active{transform:scale(.985)}",
    "#view-community .gcb-booth:focus-visible{outline:3px solid var(--accent);outline-offset:3px}",
    "#view-community .gcb-booth .gcb-icon{display:grid;place-items:center;width:39px;height:39px;border-radius:13px;font-size:22px;background:var(--panel2)}",
    "#view-community .gcb-booth strong{font-size:14px;line-height:1.25}",
    "#view-community .gcb-booth small{color:var(--muted);font-size:11px;line-height:1.45}",
    "#view-community .gcb-booth em{margin-top:auto;color:var(--muted);font-size:9px;font-style:normal;font-weight:900;letter-spacing:.09em}",
    "#view-community .gcb-booth[data-booth='spin']{background:linear-gradient(145deg,#fff3d5,var(--panel) 72%);border-color:#e7c47b}",
    "#view-community .gcb-booth[data-booth='reaction']{background:linear-gradient(145deg,#e4f5ff,var(--panel) 72%);border-color:#8fc9ed}",
    "#view-community .gcb-booth[data-booth='mystery']{background:linear-gradient(145deg,#eee5ff,var(--panel) 72%);border-color:#bca2e8}",
    "#view-community .gcb-booth[data-booth='skill']{background:linear-gradient(145deg,#e2f8ec,var(--panel) 72%);border-color:#92d4ae}",
    "#view-community .gcb-booth[data-booth='daily']{background:linear-gradient(145deg,#ffe6ee,var(--panel) 72%);border-color:#e9a9bd}",
    "#view-community .gcb-booth[data-booth='show']{background:linear-gradient(145deg,#302448,#50366b);border-color:#a987d4;color:#fff}",
    "#view-community .gcb-booth[data-booth='show'] small,#view-community .gcb-booth[data-booth='show'] em{color:#eadcff}",
    "#view-community .gcb-view{min-width:0;padding:clamp(15px,3vw,23px);border:1px solid var(--line);border-radius:18px;background:var(--panel);color:var(--text)}",
    "#view-community .gcb-view[hidden]{display:none!important}",
    "#view-community .gcb-viewhead{display:flex;align-items:center;gap:11px;margin-bottom:13px}",
    "#view-community .gcb-back{min-height:38px;padding:8px 12px;border:1px solid var(--line);border-radius:11px;background:var(--panel2);color:var(--text);font:inherit;font-size:11px;font-weight:850;cursor:pointer}",
    "#view-community .gcb-viewhead h4{margin:0;font-size:19px;color:var(--text)}",
    "#view-community .gcb-copy{margin:0 0 15px;color:var(--muted);font-size:12px;line-height:1.65}",
    "#view-community .gcb-card{padding:16px;border:1px solid var(--line);border-radius:14px;background:var(--panel2);text-align:center}",
    "#view-community .gcb-card strong{display:block;font-size:16px;line-height:1.5;color:var(--text)}",
    "#view-community .gcb-card p{margin:7px 0 0;color:var(--muted);font-size:12px;line-height:1.6}",
    "#view-community .gcb-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:13px}",
    "#view-community .gcb-btn{min-height:42px;padding:10px 14px;border:1px solid var(--line);border-radius:11px;background:var(--panel2);color:var(--text);font:inherit;font-size:12px;font-weight:850;cursor:pointer}",
    "#view-community .gcb-btn.primary{background:#7953a6;border-color:#7953a6;color:#fff}",
    "#view-community .gcb-btn:disabled{opacity:.45;cursor:not-allowed}",
    "#view-community .gcb-status{min-height:24px;margin:12px 0 0;color:var(--muted);font-size:12px;font-weight:750;line-height:1.5}",
    "#view-community .gcb-wheel-wrap{display:grid;place-items:center;padding:8px}",
    "#view-community .gcb-wheel{display:grid;place-items:center;width:min( min(68vw,250px),250px);aspect-ratio:1;border:8px solid #fff;border-radius:50%;background:conic-gradient(#f5c76d 0 45deg,#e58e9e 45deg 90deg,#8cc8a4 90deg 135deg,#8ab8e5 135deg 180deg,#b69ade 180deg 225deg,#f3a86c 225deg 270deg,#85c7c4 270deg 315deg,#f0d58a 315deg 360deg);box-shadow:0 8px 25px #3a254433;transition:transform 3s cubic-bezier(.12,.75,.12,1);color:#4a315d;font-size:30px;font-weight:1000}",
    "#view-community .gcb-wheel:after{content:'✦';display:grid;place-items:center;width:48px;height:48px;border:4px solid #fff;border-radius:50%;background:#fff;color:#68418d}",
    "#view-community .gcb-reaction-pad{display:grid;place-items:center;min-height:145px;border:1px dashed var(--line);border-radius:15px;background:var(--panel2);text-align:center}",
    "#view-community .gcb-reaction-pad.ready{background:#c9f4d8;border-color:#51b878;color:#174b2d}",
    "#view-community .gcb-reaction-pad.early{background:#ffe0e7;border-color:#df8297;color:#6b2034}",
    "#view-community .gcb-reaction-pad strong{font-size:21px}",
    "#view-community .gcb-reaction-pad span{display:block;margin-top:7px;font-size:11px}",
    "#view-community .gcb-options{display:grid;grid-template-columns:1fr;gap:8px;margin-top:12px}",
    "#view-community .gcb-option{min-height:46px;padding:10px 12px;border:1px solid var(--line);border-radius:11px;background:var(--panel2);color:var(--text);text-align:left;font:inherit;font-size:12px;font-weight:750;cursor:pointer}",
    "#view-community .gcb-option:disabled{opacity:.6}",
    "#view-community .gcb-meter{position:relative;height:27px;margin:18px 0 10px;border:1px solid #8ab99b;border-radius:30px;background:linear-gradient(90deg,#e8a0a0 0 40%,#7bd19b 40% 60%,#e8a0a0 60%);overflow:hidden}",
    "#view-community .gcb-marker{position:absolute;top:-4px;left:0;width:5px;height:35px;border-radius:5px;background:#38244f;box-shadow:0 0 0 2px #fff}",
    "#view-community .gcb-field{width:100%;min-height:45px;padding:10px 12px;border:1px solid var(--line);border-radius:11px;background:var(--bg,var(--panel2));color:var(--text);font:inherit;font-size:14px}",
    "#view-community .gcb-done{display:inline-flex;align-items:center;gap:5px;padding:5px 8px;border-radius:20px;background:#e2f5e8;color:#24613b;font-size:9px;font-weight:900}",
    "@media(max-width:520px){#view-community .gcb-booths{grid-template-columns:1fr 1fr}#view-community .gcb-booth{min-height:139px;padding:12px}#view-community .gcb-ticketbar{align-items:flex-start;flex-direction:column;gap:4px}}",
    "@media(prefers-reduced-motion:reduce){#view-community .gcb-wheel{transition:none}#view-community .gcb-booth{transition:none}}"
  ].join("\n");
  document.head.appendChild(style);

  root.innerHTML = [
    '<div class="gcb-intro"><strong>🎟️ The Little Game Corner</strong><p>Six little booths, six different ways to play. Pick one, take your turn, and collect a few tickets along the way.</p></div>',
    '<div class="gcb-ticketbar"><span>YOUR GAME CORNER TICKETS</span><span id="gcbTickets">0 ✦</span></div>',
    '<div class="gcb-booths" id="gcbBooths" aria-label="Game Corner booths">',
    '<button class="gcb-booth" type="button" data-booth="spin"><span class="gcb-icon">🎡</span><strong>Lucky Spin Booth</strong><small>One daily spin. See what the wheel has for you.</small><em>CHANCE & PRIZES</em></button>',
    '<button class="gcb-booth" type="button" data-booth="reaction"><span class="gcb-icon">⚡</span><strong>Quick Play Arcade</strong><small>Wait for the signal, then react as fast as you can.</small><em>REACTION SPEED</em></button>',
    '<button class="gcb-booth" type="button" data-booth="mystery"><span class="gcb-icon">🕵️</span><strong>Mystery Challenge</strong><small>Read the clues carefully. One detail changes everything.</small><em>DEDUCTION</em></button>',
    '<button class="gcb-booth" type="button" data-booth="skill"><span class="gcb-icon">🎯</span><strong>Skill Games</strong><small>Stop the moving marker inside the sweet spot.</small><em>TIMING & PRECISION</em></button>',
    '<button class="gcb-booth" type="button" data-booth="daily"><span class="gcb-icon">🧩</span><strong>Daily Arcade Challenge</strong><small>A fresh scrambled word every day. Beat your own record.</small><em>DAILY FEATURE</em></button>',
    '<button class="gcb-booth" type="button" data-booth="show"><span class="gcb-icon">🎬</span><strong>The Tambayan Game Show</strong><small>Keep the existing Studio 42 party show, auctions and vaults.</small><em>GROUP PARTY MODE</em></button>',
    '<button class="gcb-booth" type="button" data-booth="prizes"><span class="gcb-icon">🎁</span><strong>Prize Counter</strong><small>Trade your tickets for limited Game Corner keepsakes.</small><em>REDEEM YOUR TICKETS</em></button>',
    '</div>',
    '<section class="gcb-view" id="gcb-prizes" hidden><div class="gcb-viewhead"><button class="gcb-back" type="button">← Booths</button><h4>🎁 Prize Counter</h4></div><p class="gcb-copy">Your tickets are yours to spend. Pick up a little keepsake from the Game Corner collection. Each item can only be redeemed once.</p><div class="gcb-ticketbar"><span>YOUR SPENDABLE TICKETS</span><span id="gcbPrizeBalance">0 ✦</span></div><div class="gcb-prize-grid" id="gcbPrizeGrid"></div><div class="gcb-collection"><h5>🏆 Your Game Corner collection</h5><div class="gcb-owned-list" id="gcbOwnedList"></div><p class="gcb-status" id="gcbCollectionStatus" aria-live="polite">Your keepsakes will appear here after you redeem them.</p></div></section>',
    '<section class="gcb-view" id="gcb-spin" hidden><div class="gcb-viewhead"><button class="gcb-back" type="button">← Booths</button><h4>🎡 Lucky Spin Booth</h4></div><p class="gcb-copy">Give the wheel one spin today. The prize is random, but every result adds a little something to your visit.</p><div class="gcb-wheel-wrap"><div class="gcb-wheel" id="gcbWheel" aria-label="Prize wheel">✦</div></div><div class="gcb-card"><strong id="gcbSpinResult">The wheel is waiting for you.</strong><p>Daily prize · XP goes through your usual Tambayan milestone system.</p></div><div class="gcb-actions"><button class="gcb-btn primary" id="gcbSpin" type="button">Spin the wheel</button></div><p class="gcb-status" id="gcbSpinStatus" aria-live="polite"></p></section>',
    '<section class="gcb-view" id="gcb-reaction" hidden><div class="gcb-viewhead"><button class="gcb-back" type="button">← Booths</button><h4>⚡ Quick Play Arcade</h4></div><p class="gcb-copy">Press start, wait for the green signal, then tap the pad. Jumping the gun counts as a false start.</p><div class="gcb-reaction-pad" id="gcbReactionPad"><div><strong id="gcbReactionText">Ready?</strong><span id="gcbReactionSub">Start when you are focused.</span></div></div><div class="gcb-actions"><button class="gcb-btn primary" id="gcbReactionStart" type="button">Start round</button><button class="gcb-btn" id="gcbReactionTap" type="button" disabled>Tap when green</button></div><p class="gcb-status" id="gcbReactionStatus" aria-live="polite"></p></section>',
    '<section class="gcb-view" id="gcb-mystery" hidden><div class="gcb-viewhead"><button class="gcb-back" type="button">← Booths</button><h4>🕵️ Mystery Challenge</h4></div><p class="gcb-copy">A short deduction file. Pick the only conclusion that fits all the clues.</p><div class="gcb-card"><strong id="gcbMysteryTitle">Case file loading…</strong><p id="gcbMysteryClues"></p></div><div class="gcb-options" id="gcbMysteryOptions"></div><p class="gcb-status" id="gcbMysteryStatus" aria-live="polite"></p></section>',
    '<section class="gcb-view" id="gcb-skill" hidden><div class="gcb-viewhead"><button class="gcb-back" type="button">← Booths</button><h4>🎯 Skill Games</h4></div><p class="gcb-copy">Start the meter and stop the moving marker as close to the center target as possible. The closer you land, the better the score.</p><div class="gcb-card"><strong>HIT THE GREEN ZONE</strong><p>Sweet spot: 40–60. Perfect center: 50.</p></div><div class="gcb-meter"><span class="gcb-marker" id="gcbMarker"></span></div><div class="gcb-actions"><button class="gcb-btn primary" id="gcbSkillStart" type="button">Start meter</button><button class="gcb-btn" id="gcbSkillStop" type="button" disabled>Stop marker</button></div><p class="gcb-status" id="gcbSkillStatus" aria-live="polite"></p></section>',
    '<section class="gcb-view" id="gcb-daily" hidden><div class="gcb-viewhead"><button class="gcb-back" type="button">← Booths</button><h4>🧩 Daily Arcade Challenge</h4></div><p class="gcb-copy">Unscramble the word. The daily word is shared by everyone today, so compare times with your friends.</p><div class="gcb-card"><strong id="gcbScramble">— — — —</strong><p id="gcbDailyHint">A new word is waiting.</p></div><label class="gcb-copy" for="gcbDailyAnswer" style="display:block;margin-top:14px">Your answer</label><input class="gcb-field" id="gcbDailyAnswer" maxlength="18" autocomplete="off" placeholder="Type the word"><div class="gcb-actions"><button class="gcb-btn primary" id="gcbDailyCheck" type="button">Check answer</button></div><p class="gcb-status" id="gcbDailyStatus" aria-live="polite"></p></section>'
  ].join("");
  root.appendChild(showView);

  const $ = id => root.querySelector("#" + id);
  const dateKey = () => { const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()); const part = type => parts.find(item => item.type === type).value; return part("year") + "-" + part("month") + "-" + part("day"); };
  const defaultSave = () => ({ version: 1, date: dateKey(), tickets: 0, completed: {}, bestReaction: null, bestSkill: null, dailyWord: "", ownedPrizes: [] });
  let save = defaultSave();
  try {
    const stored = window.tambayanProgress && window.tambayanProgress.getGameSave("game-corner-booths");
    if (stored && typeof stored === "object") save = Object.assign(defaultSave(), stored);
  } catch (_) {}
  if (!save.completed || typeof save.completed !== "object") save.completed = {};
  if (!Array.isArray(save.ownedPrizes)) save.ownedPrizes = [];
  if (save.date !== dateKey()) {
    save.date = dateKey();
    save.completed = {};
  }
  function persist() {
    try {
      if (window.tambayanProgress && typeof window.tambayanProgress.setGameSave === "function") {
        window.tambayanProgress.setGameSave("game-corner-booths", save);
      }
    } catch (_) {}
    $("gcbTickets").textContent = String(save.tickets || 0) + " ✦";
    updateBoothStates();
    renderPrizeCounter();
  }
  function completed(id) { return save.completed[id] === dateKey(); }
  function reward(id, xp, tickets, reason) {
    if (completed(id)) return false;
    save.completed[id] = dateKey();
    save.tickets = Math.max(0, Number(save.tickets) || 0) + (tickets || 0);
    persist();
    let granted = false;
    try {
      if (typeof window.tambayanApplyLoungeReward === "function") {
        granted = window.tambayanApplyLoungeReward("xp", xp, reason || "Game Corner reward!");
      }
    } catch (_) {}
    const status = "You earned +" + xp + " XP and +" + (tickets || 0) + " tickets" + (granted ? " ✨" : ". Sign in to save XP rewards.");
    return status;
  }
  function updateBoothStates() {
    root.querySelectorAll(".gcb-booth[data-booth]").forEach(button => {
      const id = button.dataset.booth;
      if (id === "show") return;
      let tag = button.querySelector(".gcb-done");
      if (completed(id)) {
        if (!tag) { tag = document.createElement("span"); tag.className = "gcb-done"; button.appendChild(tag); }
        tag.textContent = "✓ TODAY'S REWARD CLAIMED";
      } else if (tag) tag.remove();
    });
  }
  const prizeCatalog = [
    { id: "golden-ticket", icon: "🎟️", name: "Golden Ticket Pin", description: "A tiny golden keepsake from your first lucky visit.", price: 25 },
    { id: "arcade-star", icon: "🌟", name: "Arcade Star Badge", description: "A bright reminder of your quick-play victories.", price: 40 },
    { id: "mystery-lens", icon: "🔎", name: "Detective Lens Charm", description: "For the residents who always notice the little details.", price: 55 },
    { id: "bullseye-ribbon", icon: "🎯", name: "Bullseye Ribbon", description: "A little ribbon for steady hands and good timing.", price: 70 }
  ];
  function renderPrizeCounter() {
    const balance = $("gcbPrizeBalance");
    const grid = $("gcbPrizeGrid");
    const owned = $("gcbOwnedList");
    if (!balance || !grid || !owned) return;
    balance.textContent = String(save.tickets || 0) + " ✦";
    grid.replaceChildren();
    prizeCatalog.forEach(item => {
      const has = save.ownedPrizes.includes(item.id);
      const card = document.createElement("article");
      card.className = "gcb-prize";
      const art = document.createElement("div"); art.className = "gcb-prize-art"; art.textContent = item.icon;
      const name = document.createElement("strong"); name.textContent = item.name;
      const desc = document.createElement("p"); desc.textContent = item.description;
      const price = document.createElement("span"); price.className = "gcb-price"; price.textContent = item.price + " tickets";
      const button = document.createElement("button"); button.type = "button"; button.className = "gcb-btn" + (has ? "" : " primary");
      button.textContent = has ? "✓ Collected" : "Redeem keepsake";
      button.disabled = has || Number(save.tickets || 0) < item.price;
      button.addEventListener("click", () => {
        if (has || Number(save.tickets || 0) < item.price) return;
        save.tickets = Math.max(0, Number(save.tickets) - item.price);
        save.ownedPrizes.push(item.id);
        persist();
        $("gcbCollectionStatus").textContent = item.name + " has been added to your Game Corner collection. ✨";
      });
      card.append(art, name, desc, price, button);
      grid.appendChild(card);
    });
    owned.replaceChildren();
    const ownedItems = prizeCatalog.filter(item => save.ownedPrizes.includes(item.id));
    if (!ownedItems.length) {
      const empty = document.createElement("span"); empty.className = "gcb-owned"; empty.textContent = "No keepsakes yet — play a booth to earn tickets!"; owned.appendChild(empty);
    } else {
      ownedItems.forEach(item => { const chip = document.createElement("span"); chip.className = "gcb-owned"; chip.textContent = item.icon + " " + item.name; owned.appendChild(chip); });
    }
  }

  function openView(id) {
    $("gcbBooths").hidden = true;
    $("gcbTickets").parentElement.hidden = true;
    root.querySelectorAll(".gcb-view").forEach(view => { view.hidden = view.id !== "gcb-" + id; });
    if (id === "show") showView.hidden = false;
  }
  function backToBooths() {
    root.querySelectorAll(".gcb-view").forEach(view => { view.hidden = true; });
    $("gcbBooths").hidden = false;
    $("gcbTickets").parentElement.hidden = false;
  }
  root.querySelectorAll(".gcb-booth").forEach(button => button.addEventListener("click", () => {
    const id = button.dataset.booth;
    openView(id);
    if (id === "mystery") loadMystery();
    if (id === "daily") loadDaily();
    if (id === "spin" && completed("spin")) $("gcbSpinStatus").textContent = "Your daily spin is already claimed. Come back after the next reset.";
    if (id === "reaction" && completed("reaction")) $("gcbReactionStatus").textContent = "Today's reaction reward is already claimed.";
    if (id === "skill" && completed("skill")) $("gcbSkillStatus").textContent = "Today's skill reward is already claimed.";
  }));
  root.querySelectorAll(".gcb-back").forEach(button => button.addEventListener("click", backToBooths));
  $("gcbTickets").textContent = String(save.tickets || 0) + " ✦";
  updateBoothStates();

  const prizes = [
    { label: "A tiny jackpot!", tickets: 12, xp: 6 },
    { label: "Lucky little win!", tickets: 8, xp: 5 },
    { label: "A pocketful of tickets!", tickets: 6, xp: 4 },
    { label: "A sweet bonus!", tickets: 5, xp: 4 },
    { label: "A modest prize, still yours!", tickets: 3, xp: 3 },
    { label: "A consolation sparkle!", tickets: 2, xp: 3 },
    { label: "The wheel says: try again tomorrow.", tickets: 0, xp: 2 },
    { label: "A surprise ticket!", tickets: 10, xp: 5 }
  ];
  let spinning = false;
  $("gcbSpin").addEventListener("click", () => {
    if (spinning || completed("spin")) return;
    spinning = true;
    const index = Math.floor(Math.random() * prizes.length);
    const prize = prizes[index];
    $("gcbWheel").style.transform = "rotate(" + (1440 + index * 45 + 22) + "deg)";
    $("gcbSpin").disabled = true;
    $("gcbSpinResult").textContent = "The wheel is spinning…";
    window.setTimeout(() => {
      $("gcbSpinResult").textContent = prize.label;
      const result = reward("spin", prize.xp, prize.tickets, "Lucky Spin Booth!");
      $("gcbSpinStatus").textContent = result || "Daily spin already claimed.";
      $("gcbSpin").textContent = "Come back tomorrow";
      spinning = false;
    }, 3050);
  });

  let reactionTimer = null, reactionStart = 0, reactionState = "idle";
  const reactionPad = $("gcbReactionPad");
  function resetReaction() {
    if (reactionTimer) window.clearTimeout(reactionTimer);
    reactionTimer = null;
    reactionState = "idle";
    reactionPad.className = "gcb-reaction-pad";
    $("gcbReactionText").textContent = "Ready?";
    $("gcbReactionSub").textContent = "Start when you are focused.";
    $("gcbReactionTap").disabled = true;
  }
  $("gcbReactionStart").addEventListener("click", () => {
    if (completed("reaction")) return;
    resetReaction();
    reactionState = "waiting";
    $("gcbReactionText").textContent = "Wait for green…";
    $("gcbReactionSub").textContent = "Don't tap too early!";
    $("gcbReactionStart").disabled = true;
    reactionTimer = window.setTimeout(() => {
      reactionState = "go";
      reactionStart = performance.now();
      reactionPad.classList.add("ready");
      $("gcbReactionText").textContent = "GO!";
      $("gcbReactionSub").textContent = "Tap the button now!";
      $("gcbReactionTap").disabled = false;
    }, 1400 + Math.random() * 2400);
  });
  $("gcbReactionTap").addEventListener("click", () => {
    if (reactionState === "waiting") {
      if (reactionTimer) window.clearTimeout(reactionTimer);
      reactionState = "early";
      reactionPad.classList.add("early");
      $("gcbReactionText").textContent = "False start!";
      $("gcbReactionSub").textContent = "You tapped before the signal. Try once more.";
      $("gcbReactionTap").disabled = true;
      $("gcbReactionStart").disabled = false;
      $("gcbReactionStatus").textContent = "Too early! No reward was used.";
      return;
    }
    if (reactionState !== "go") return;
    const ms = Math.round(performance.now() - reactionStart);
    reactionState = "done";
    $("gcbReactionTap").disabled = true;
    $("gcbReactionStart").disabled = false;
    if (save.bestReaction === null || ms < save.bestReaction) save.bestReaction = ms;
    const xp = ms < 450 ? 8 : ms < 700 ? 7 : ms < 1000 ? 6 : 4;
    const result = reward("reaction", xp, ms < 700 ? 7 : 4, "Quick Play reaction cleared!");
    $("gcbReactionText").textContent = ms + " ms";
    $("gcbReactionSub").textContent = "Best reaction: " + save.bestReaction + " ms";
    $("gcbReactionStatus").textContent = "Round cleared. " + (result || "Reward already claimed.");
    persist();
  });

  const mysteryCases = [
    { title: "CASE 01 · THE THREE LOCKERS", clues: "Three lockers are labelled A, B and C. Exactly one contains the key. A says: “The key is not in B.” B says: “The key is in C.” C says: “B is lying.” Exactly one statement is true.", options: ["Locker A", "Locker B", "Locker C"], answer: 1, explain: "If the key is in B, A is false, B is false, and C is true. Exactly one statement is true." },
    { title: "CASE 02 · THE LATE ARRIVAL", clues: "Mira, Sol and Ren arrived at different times. Mira was not first. Ren arrived after Sol. Who must have arrived first?", options: ["Mira", "Sol", "Ren"], answer: 1, explain: "Mira cannot be first, and Ren must be after Sol. So Sol is first." },
    { title: "CASE 03 · THE MISSING COOKIE", clues: "Only one of Kai, Bea or Lou took the cookie. Kai says: “Bea took it.” Bea says: “I didn't take it.” Lou says: “Kai is telling the truth.” Exactly one person is telling the truth. Who took it?", options: ["Kai", "Bea", "Lou"], answer: 2, explain: "If Lou took it, Kai's claim is false, Bea's denial is true, and Lou's claim that Kai is truthful is false. Exactly one statement is true." }
  ];
  let activeMystery = null;
  function loadMystery() {
    activeMystery = mysteryCases[Math.floor(Math.random() * mysteryCases.length)];
    $("gcbMysteryTitle").textContent = activeMystery.title;
    $("gcbMysteryClues").textContent = activeMystery.clues;
    $("gcbMysteryStatus").textContent = completed("mystery") ? "Today's mystery reward is already claimed. You can still solve the case for fun." : "Read every statement before choosing.";
    $("gcbMysteryOptions").replaceChildren();
    activeMystery.options.forEach((option, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gcb-option";
      button.textContent = option;
      button.addEventListener("click", () => {
        $("gcbMysteryOptions").querySelectorAll("button").forEach(item => { item.disabled = true; });
        if (index === activeMystery.answer) {
          const result = reward("mystery", 9, 8, "Mystery Challenge solved!");
          $("gcbMysteryStatus").textContent = "Case solved! " + activeMystery.explain + " " + (result || "");
        } else {
          $("gcbMysteryStatus").textContent = "Not quite. " + activeMystery.explain + " Open another case to practise.";
          const retry = document.createElement("button");
          retry.type = "button";
          retry.className = "gcb-btn";
          retry.textContent = "Try another case";
          retry.addEventListener("click", loadMystery);
          $("gcbMysteryStatus").appendChild(document.createTextNode(" "));
          $("gcbMysteryStatus").appendChild(retry);
        }
      });
      $("gcbMysteryOptions").appendChild(button);
    });
  }

  let skillRunning = false, skillFrame = null, skillStart = 0, skillDirection = 1;
  function skillPosition(now) {
    const phase = ((now - skillStart) / 1150) % 2;
    return phase <= 1 ? phase * 100 : (2 - phase) * 100;
  }
  $("gcbSkillStart").addEventListener("click", () => {
    if (completed("skill") || skillRunning) return;
    skillRunning = true;
    skillStart = performance.now();
    $("gcbSkillStart").disabled = true;
    $("gcbSkillStop").disabled = false;
    $("gcbSkillStatus").textContent = "Watch the marker…";
    const tick = now => {
      if (!skillRunning) return;
      $("gcbMarker").style.left = "calc(" + skillPosition(now) + "% - 2px)";
      skillFrame = requestAnimationFrame(tick);
    };
    skillFrame = requestAnimationFrame(tick);
  });
  $("gcbSkillStop").addEventListener("click", () => {
    if (!skillRunning) return;
    const position = skillPosition(performance.now());
    skillRunning = false;
    if (skillFrame) cancelAnimationFrame(skillFrame);
    $("gcbSkillStart").disabled = false;
    $("gcbSkillStop").disabled = true;
    const distance = Math.abs(position - 50);
    $("gcbMarker").style.left = "calc(" + position + "% - 2px)";
    if (distance <= 10) {
      const result = reward("skill", distance <= 4 ? 10 : 7, distance <= 4 ? 10 : 6, "Skill Games precision cleared!");
      $("gcbSkillStatus").textContent = "Bullseye! You stopped at " + Math.round(position) + ". " + (result || "");
    } else {
      $("gcbSkillStatus").textContent = "You stopped at " + Math.round(position) + ". Aim for the green center zone and try again.";
    }
  });

  const dailyWords = [
    { word: "lantern", hint: "A little light you might carry at a festival." },
    { word: "puzzle", hint: "A challenge made of pieces or clues." },
    { word: "comet", hint: "A bright visitor crossing the night sky." },
    { word: "garden", hint: "A place where little things grow." },
    { word: "velvet", hint: "A soft fabric with a rich texture." },
    { word: "planet", hint: "A world orbiting a star." },
    { word: "whisper", hint: "A very quiet way to speak." }
  ];
  let todaysWord = null;
  function scramble(word, seed) {
    const chars = word.split("");
    let n = seed + 17;
    for (let i = chars.length - 1; i > 0; i--) {
      n = (n * 9301 + 49297) % 233280;
      const j = Math.floor((n / 233280) * (i + 1));
      const tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp;
    }
    if (chars.join("") === word) chars.reverse();
    return chars.join(" · ").toUpperCase();
  }
  function loadDaily() {
    const date = dateKey();
    const seed = Number(date.replace(/-/g, ""));
    todaysWord = dailyWords[seed % dailyWords.length];
    $("gcbScramble").textContent = scramble(todaysWord.word, seed);
    $("gcbDailyHint").textContent = todaysWord.hint;
    $("gcbDailyAnswer").value = "";
    $("gcbDailyCheck").disabled = completed("daily");
    $("gcbDailyStatus").textContent = completed("daily") ? "Daily challenge complete. A new word arrives tomorrow." : "One word. One daily reward. Take your time.";
  }
  $("gcbDailyCheck").addEventListener("click", () => {
    if (!todaysWord || completed("daily")) return;
    const answer = $("gcbDailyAnswer").value.trim().toLowerCase().replace(/[^a-z]/g, "");
    if (answer !== todaysWord.word) {
      $("gcbDailyStatus").textContent = "Not quite. Check the clue and rearrange the letters.";
      return;
    }
    const result = reward("daily", 10, 10, "Daily Arcade Challenge completed!");
    $("gcbDailyStatus").textContent = "Perfect solve! " + (result || "");
    $("gcbDailyCheck").disabled = true;
  });
  $("gcbDailyAnswer").addEventListener("keydown", event => { if (event.key === "Enter") $("gcbDailyCheck").click(); });

  persist();
})();