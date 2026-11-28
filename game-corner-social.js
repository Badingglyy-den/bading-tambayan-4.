(() => {
  "use strict";

  const root = document.getElementById("gameCornerSocial");
  if (!root || root.dataset.ready === "true") return;
  root.dataset.ready = "true";


  const style = document.createElement("style");
  style.textContent = `
    #view-community .game-corner-social { display:grid; gap:14px; margin-top:18px; }
    #view-community .gc-intro { color:var(--muted); font-size:13px; line-height:1.65; }
    #view-community .gc-activity-tabs { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:9px; }
    #view-community .gc-tab { min-height:48px; padding:11px 13px; border:1px solid var(--line); border-radius:13px; background:var(--panel); color:var(--text); font:inherit; font-size:12px; font-weight:800; cursor:pointer; }
    #view-community .gc-tab.active { border-color:var(--accent); background:var(--panel2); color:var(--accent); }
    #view-community .gc-game-panel { min-width:0; padding:clamp(16px,3vw,24px); border:1px solid var(--line); border-radius:17px; background:var(--panel); }
    #view-community .gc-game-panel[hidden] { display:none !important; }
    #view-community .gc-game-panel h4 { margin:5px 0 8px; color:var(--text); font-size:clamp(20px,3vw,25px); }
    #view-community .gc-description { max-width:65ch; margin:0 0 16px; color:var(--muted); font-size:13px; line-height:1.7; }
    #view-community .gc-prompt-card { padding:16px; border:1px solid var(--line); border-radius:13px; background:var(--panel2); }
    #view-community .gc-kicker { color:var(--accent); font-size:9px; font-weight:900; letter-spacing:.15em; }
    #view-community .gc-prompt-card > p { margin:9px 0; color:var(--text); font-size:14px; line-height:1.75; font-weight:650; }
    #view-community .gc-case-meta { color:var(--muted); font-size:12px; line-height:1.65; }
    #view-community .gc-actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px; }
    #view-community .gc-actions button { min-height:42px; padding:9px 13px; border:1px solid var(--line); border-radius:10px; background:var(--panel2); color:var(--text); font:inherit; font-size:11px; font-weight:800; cursor:pointer; }
    #view-community .gc-actions button.gc-primary { border-color:var(--accent); background:var(--accent); color:#fff; }
    #view-community .gc-actions button:disabled { opacity:.45; cursor:not-allowed; }
    #view-community .gc-secret { margin-top:12px; padding:13px; border:1px dashed var(--accent); border-radius:11px; background:var(--panel2); color:var(--text); font-size:12px; line-height:1.7; }
    #view-community .gc-label { display:block; margin:16px 0 7px; color:var(--text); font-size:12px; font-weight:800; }
    #view-community .gc-game-panel textarea { display:block; width:100%; min-height:94px; padding:12px; border:1px solid var(--line); border-radius:11px; background:var(--bg, var(--panel2)); color:var(--text); font:inherit; font-size:13px; line-height:1.6; resize:vertical; }
    #view-community .gc-game-panel textarea:focus, #view-community .gc-game-panel input:focus { outline:2px solid var(--accent); outline-offset:2px; }\n    #view-community .gc-game-panel input { display:block; width:100%; min-height:46px; padding:11px 12px; border:1px solid var(--line); border-radius:11px; background:var(--bg, var(--panel2)); color:var(--text); font:inherit; font-size:13px; }\n    #view-community .gc-story-card { margin-top:12px; }\n    #view-community .gc-verdicts button { flex:1 1 130px; }
    #view-community .gc-footnote { margin:12px 0 0; color:var(--muted); font-size:11px; line-height:1.65; }
    #view-community .gc-char-count { margin-left:auto; color:var(--muted); font-size:10px; }
    @media(max-width:560px) {
      #view-community .gc-activity-tabs { grid-template-columns:repeat(2,minmax(0,1fr)); }
      #view-community .gc-actions button { flex:1 1 auto; }
      #view-community .gc-game-panel { padding:15px; }
    }
  `;
  document.head.appendChild(style);

  const cases = [
    { title: "The Great Midnight Snack Disappearance", scene: "At 12:17 AM, the last slice of cake vanished from the shared fridge. Four people were awake, and someone left a suspiciously clean plate in the sink.", evidence: "Clue: A tiny frosting mark was found on the TV remote.", role: "You are the cake culprit. You claim you were asleep, but you accidentally know the cake flavor." },
    { title: "Who Changed the Group Chat Name?", scene: "The group chat name changed to “Definitely Not A Secret Society” at 3:06 AM. Nobody is admitting to it.", evidence: "Clue: The name was changed from a device logged in near the kitchen.", role: "You changed the name because you were bored. Your alibi: you were making instant noodles." },
    { title: "The Missing Left Slipper", scene: "A single left slipper disappeared during movie night. The right slipper was found sitting neatly on the sofa like it knew something.", evidence: "Clue: Someone heard a dramatic squeak near the front door.", role: "You hid the slipper to prank everyone. You insist you spent the whole night on the sofa." },
    { title: "The Case of the Vanishing Plant", scene: "The lounge plant was moved from the sunny window to the bathroom. It now has a tiny paper crown.", evidence: "Clue: A trail of soil leads to the snack shelf.", role: "You relocated the plant because you thought it looked lonely. You deny giving it the crown." },
    { title: "The Suspiciously Early Goodbye", scene: "Someone said “I'm going to sleep” at 9 PM, but was spotted online at 2:43 AM. The group demands an explanation.", evidence: "Clue: Their status changed twice, but no message was sent.", role: "You were secretly binge-watching a show. Your alibi is that you were doing a very long meditation." },
    { title: "The Case of the Switched Playlist", scene: "The party playlist suddenly changed to whale sounds during the chorus of the biggest song.", evidence: "Clue: The speaker was paired to a device named 'Definitely Not Me'.", role: "You changed the playlist to test whether anyone was actually listening. You claim the speaker glitched." },
    { title: "The Disappearing Birthday Candle", scene: "The cake arrived with twelve candles, but the birthday person counted only eleven.", evidence: "Clue: A tiny wax drip is stuck to the sleeve of the person who brought the cake.", role: "You removed one candle because you thought the number was unlucky. You insist the cake came that way." },
    { title: "Who Left the Mysterious Sticky Note?", scene: "A note saying 'I KNOW WHAT YOU DID' appeared on the fridge. Nobody knows who wrote it.", evidence: "Clue: The marker ink matches the one beside the shared grocery list.", role: "You wrote it to remind everyone to wash their dishes. You claim it was a dramatic warning." },
    { title: "The Midnight Balcony Picnic", scene: "A full picnic appeared on the balcony overnight, complete with tiny plates and one strawberry.", evidence: "Clue: The blanket has cat fur, but the snack wrappers are folded neatly.", role: "You hosted a tiny picnic for the neighborhood cat. You deny everything." },
    { title: "The Mystery of the Missing Charger", scene: "Three chargers look identical, but one now reaches the sofa from the wall socket.", evidence: "Clue: A fresh strip of tape marks the cable that was moved.", role: "You moved the charger to your favorite seat and forgot to tell anyone." },
    { title: "The Great Screenshot Leak", scene: "A private group meme appeared in the public chat, but nobody admits sharing it.", evidence: "Clue: The screenshot includes a notification bar from a tablet, not a phone.", role: "You shared it accidentally while showing someone a different photo." },
    { title: "The Suspiciously Clean Kitchen", scene: "The kitchen is spotless, but the sink contains one spoon covered in chocolate.", evidence: "Clue: A chair has been pulled close to the top shelf where the cocoa is stored.", role: "You made a midnight snack and cleaned up everything except the spoon." },
    { title: "The Case of the Borrowed Hoodie", scene: "A hoodie vanished from the coat rack and appeared on a garden statue.", evidence: "Clue: The sleeves are tucked in as if someone dressed the statue carefully.", role: "You dressed the statue because it looked cold. You claim you were nowhere near the garden." },
    { title: "Who Replied From the Wrong Account?", scene: "A message in the group chat was sent from the shared tablet with an oddly formal sign-off.", evidence: "Clue: The tablet's autocorrect changed 'lol' to 'LOL'.", role: "You borrowed the tablet to reply and forgot to switch accounts." },
    { title: "Operation: Stolen Fries", scene: "A plate of fries was left unattended for exactly two minutes. When the owner returned, only one fry remained—and it had been cut in half.", evidence: "Clue: There is ketchup on a notebook belonging to someone nearby.", role: "You took the fries to “quality check” them. You claim you were nowhere near the plate." }
  ];

  const products = [
    { item: "A self-stirring mug that only works when you compliment it", audience: "people who are emotionally attached to their coffee", rule: "You cannot use the words “coffee”, “mug”, or “drink”." },
    { item: "A tiny umbrella for one single grape", audience: "very wealthy fruit enthusiasts", rule: "Your entire pitch must sound like a luxury perfume advertisement." },
    { item: "A pillow that gives unsolicited life advice", audience: "people who keep making questionable decisions", rule: "You must include a completely unnecessary warranty." },
    { item: "A portable doorbell for people who arrive dramatically", audience: "theatre kids and main characters", rule: "You have only three sentences to close the sale." },
    { item: "A calendar that marks every minor inconvenience as a holiday", audience: "people who need more reasons to celebrate", rule: "You must make it sound like an essential productivity tool." },
    { item: "An invisible hat with a very visible attitude", audience: "fashion icons who are already difficult to impress", rule: "You cannot describe what it looks like." },
    { item: "A spoon that judges your food choices", audience: "people who claim they are starting a healthy lifestyle on Monday", rule: "Your pitch must include one fake customer testimonial." },
    { item: "A subscription box containing one mysterious button", audience: "curious people with absolutely no self-control", rule: "Do not explain what the button does." }
  ];

  let activeCase = null;
  let activeProduct = null;

  const $ = id => document.getElementById(id);
  const choose = list => list[Math.floor(Math.random() * list.length)];

  async function copyText(text, button) {
    if (!text || !button) return;
    const original = button.textContent;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const field = document.createElement("textarea");
        field.value = text;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Copy unavailable");
      }
      button.textContent = "Copied ✓";
    } catch (_) {
      button.textContent = "Couldn't copy";
    }
    window.setTimeout(() => { button.textContent = original; }, 1500);
  }

  root.querySelectorAll("[data-gc-tab]").forEach(button => {
    button.addEventListener("click", () => {
      const tab = button.dataset.gcTab;
      root.querySelectorAll("[data-gc-tab]").forEach(item => {
        const selected = item === button;
        item.classList.toggle("active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      root.querySelectorAll("[data-gc-panel]").forEach(panel => {
        panel.hidden = panel.dataset.gcPanel !== tab;
      });
    });
    button.setAttribute("aria-pressed", String(button.classList.contains("active")));
  });

  $("gcDealCase")?.addEventListener("click", () => {
    activeCase = choose(cases);
    $("gcAlibiCase").textContent = activeCase.title + " — " + activeCase.scene;
    $("gcAlibiEvidence").textContent = activeCase.evidence;
    $("gcSecretRole").hidden = true;
    $("gcSecretRole").textContent = "HOST ONLY · " + activeCase.role;
    $("gcCopyCase").disabled = false;
    $("gcRevealRole").disabled = false;
    $("gcAlibiNotes").value = "";
  });

  $("gcCopyCase")?.addEventListener("click", event => {
    if (!activeCase) return;
    copyText("🕵️ THE ALIBI ROOM\n" + activeCase.title + "\n" + activeCase.scene + "\n" + activeCase.evidence + "\n\nEveryone: give your alibi. Ask questions and decide who seems suspicious!", event.currentTarget);
  });

  $("gcRevealRole")?.addEventListener("click", event => {
    if (!activeCase) return;
    const secret = $("gcSecretRole");
    secret.hidden = !secret.hidden;
    event.currentTarget.textContent = secret.hidden ? "Reveal host-only role" : "Hide host-only role";
  });

  $("gcDrawProduct")?.addEventListener("click", () => {
    activeProduct = choose(products);
    $("gcSellProduct").textContent = activeProduct.item;
    $("gcSellConstraint").textContent = "AUDIENCE: " + activeProduct.audience + " · SALES RULE: " + activeProduct.rule;
    $("gcCopyChallenge").disabled = false;
    $("gcCopyPitch").disabled = !$("gcSellPitch").value.trim();
  });

  $("gcCopyChallenge")?.addEventListener("click", event => {
    if (!activeProduct) return;
    copyText("📣 SELL ME THIS\nProduct: " + activeProduct.item + "\nAudience: " + activeProduct.audience + "\nYour sales rule: " + activeProduct.rule + "\n\nMake your pitch. The group decides who sold it best!", event.currentTarget);
  });

  $("gcSellPitch")?.addEventListener("input", event => {
    const value = event.currentTarget.value;
    $("gcPitchCount").textContent = value.length + " / 700";
    $("gcCopyPitch").disabled = !value.trim();
  });

  $("gcCopyPitch")?.addEventListener("click", event => {
    const pitch = $("gcSellPitch").value.trim();
    if (pitch) copyText("📣 MY SELL ME THIS PITCH\n" + (activeProduct ? activeProduct.item + "\n\n" : "") + pitch, event.currentTarget);
  });

  const plotPrompts = [
    "The whole tambayan received a mysterious invitation with no sender...",
    "It was supposed to be a normal Tuesday until the ceiling started whispering...",
    "At exactly midnight, every phone displayed the same message: “Don't open the fridge.”",
    "We accidentally adopted a dragon, and nobody knows who is responsible...",
    "The new neighbor seemed ordinary, except they knew everyone's nickname...",
    "The elevator stopped on a floor that does not exist...",
    "A stranger returned a library book that nobody remembers borrowing...",
    "Every mirror in the house showed the room five minutes in the future...",
    "A voice message arrived from the group chat dated ten years from now...",
    "The neighborhood cat delivered a key with a handwritten map...",
    "A tiny door appeared in the lounge wall, and something knocked from the other side..."
  ];
  const opinionPrompts = [
    "Breakfast food tastes better at night.",
    "Voice notes should come with a skip-intro button.",
    "The best seat in the house is always the floor.",
    "Rewatching a favorite show is better than starting a new one.",
    "A sandwich cut diagonally tastes different. (It does.)",
    "Being early is more stressful than being five minutes late.",
    "The last bite of food should always be offered to someone else.",
    "Rainy days are better when you have absolutely no plans.",
    "A good playlist can fix at least 37% of a bad day.",
    "A nap is a valid weekend plan, not a failure to make plans.",
    "Voice notes over two minutes should include chapter titles.",
    "The best conversations happen when nobody planned to stay up late.",
    "A clean room can wait; a good playlist cannot.",
    "The first person to say goodbye in a group chat never actually leaves.",
    "Every friend group has one unofficial weather reporter.",
    "The group chat is a form of community service."
  ];
  const courtCases = [
    { case: "The accused ate the last piece of pizza after saying, “I'm not hungry.”", question: "Is this a betrayal of the highest order or a perfectly legal snack decision?" },
    { case: "Someone sends “I'm outside” while they are still choosing an outfit at home.", question: "Guilty of misleading the group, or innocent because getting ready is a journey?" },
    { case: "A person watches the next episode without waiting for the group.", question: "Is this an unforgivable spoiler-adjacent crime?" },
    { case: "Someone borrows a charger and returns it with the cable wrapped in a different way.", question: "Is the charger still legally the same charger?" },
    { case: "A friend says “one last game” and then starts five more rounds.", question: "Should the court sentence them to host the next game night?" },
    { case: "A person says they are saving money, then buys a drink because the cup is cute.", question: "Is this a budget violation or an investment in joy?" },
    { case: "Someone starts a story with “long story short” and talks for forty minutes.", question: "Should the court award them a podcast?" },
    { case: "A friend borrows your favorite pen and returns a different pen that writes better.", question: "Is replacement quality a valid defense?" },
    { case: "Someone leaves the group chat to make a dramatic point, then asks for the latest update.", question: "Can the court accept a re-entry without an apology?" },
    { case: "Someone reacts to a message but never replies to the actual question.", question: "Is a reaction a valid legal response?" },
    { case: "A person takes a bite of your food after asking “Can I try?” and takes half.", question: "Was consent obtained under misleading portion expectations?" },
    { case: "Someone says they are five minutes away but has not left the house.", question: "Is this optimism, fiction, or a punishable offense?" }
  ];
  const wordOpeners = [
    "Nobody expected the tiny frog to",
    "At the end of the hallway, we discovered",
    "The group chat went silent when",
    "Everything was normal until the toaster",
    "Our mission was simple: find",
    "The mysterious package contained"
  ];
  let plotStory = [];
  let courtVote = "";
  let wordList = [];
  let currentCourt = null;
  let currentWordOpener = "";

  function updatePlot() {
    const story = plotStory.join(" ");
    $("gcPlotStory").textContent = story || "Your story will appear here.";
    $("gcPlotCopy").disabled = !story;
  }
  $("gcPlotNew")?.addEventListener("click", () => {
    const starter = choose(plotPrompts);
    plotStory = [starter];
    $("gcPlotPrompt").textContent = starter;
    $("gcPlotContribution").value = "";
    $("gcPlotCount").textContent = "0 / 300";
    $("gcPlotAdd").disabled = true;
    updatePlot();
  });
  $("gcPlotContribution")?.addEventListener("input", event => {
    const value = event.currentTarget.value;
    $("gcPlotCount").textContent = value.length + " / 300";
    $("gcPlotAdd").disabled = !value.trim();
  });
  $("gcPlotAdd")?.addEventListener("click", () => {
    const sentence = $("gcPlotContribution").value.trim();
    if (!sentence) return;
    plotStory.push(sentence);
    $("gcPlotContribution").value = "";
    $("gcPlotCount").textContent = "0 / 300";
    $("gcPlotAdd").disabled = true;
    updatePlot();
  });
  $("gcPlotCopy")?.addEventListener("click", event => {
    if (plotStory.length) copyText("📖 PLOT TWIST\n\n" + plotStory.join("\n\n"), event.currentTarget);
  });

  $("gcOpinionNew")?.addEventListener("click", () => {
    $("gcOpinionPrompt").textContent = choose(opinionPrompts);
    $("gcOpinionCopyPrompt").disabled = false;
  });
  $("gcOpinionCopyPrompt")?.addEventListener("click", event => {
    copyText("💬 UNPOPULAR OPINION CLUB\n" + $("gcOpinionPrompt").textContent + "\n\nAgree or disagree? Explain your take.", event.currentTarget);
  });
  $("gcOpinionText")?.addEventListener("input", event => {
    const value = event.currentTarget.value;
    $("gcOpinionCount").textContent = value.length + " / 500";
    $("gcOpinionCopy").disabled = !value.trim();
  });
  $("gcOpinionCopy")?.addEventListener("click", event => {
    const take = $("gcOpinionText").value.trim();
    if (take) copyText("💬 MY UNPOPULAR OPINION\n" + $("gcOpinionPrompt").textContent + "\n\n" + take, event.currentTarget);
  });

  function setCourtVote(vote) {
    if (!currentCourt) return;
    if (courtVote === "guilty") $("gcGuiltyCount").textContent = Math.max(0, Number($("gcGuiltyCount").textContent) - 1);
    if (courtVote === "innocent") $("gcInnocentCount").textContent = Math.max(0, Number($("gcInnocentCount").textContent) - 1);
    courtVote = vote;
    if (vote === "guilty") $("gcGuiltyCount").textContent = Number($("gcGuiltyCount").textContent) + 1;
    if (vote === "innocent") $("gcInnocentCount").textContent = Number($("gcInnocentCount").textContent) + 1;
    $("gcCourtResult").textContent = vote === "guilty" ? "Your verdict: GUILTY. The court has spoken (on this device)." : vote === "innocent" ? "Your verdict: INNOCENT. The accused may leave the snack table." : "You reserved judgment. More evidence is required.";
  }
  $("gcCourtNew")?.addEventListener("click", () => {
    currentCourt = choose(courtCases);
    courtVote = "";
    $("gcCourtCase").textContent = currentCourt.case;
    $("gcCourtQuestion").textContent = currentCourt.question;
    $("gcGuiltyCount").textContent = "0";
    $("gcInnocentCount").textContent = "0";
    ["gcCourtCopy", "gcGuilty", "gcInnocent", "gcAbstain"].forEach(id => { $(id).disabled = false; });
    $("gcCourtResult").textContent = "Case opened. Hear both sides before casting your verdict.";
  });
  $("gcCourtCopy")?.addEventListener("click", event => {
    if (currentCourt) copyText("⚖️ TAMBAYAN COURT\nCASE: " + currentCourt.case + "\nQUESTION: " + currentCourt.question + "\n\nPresent your arguments. Then vote: GUILTY or INNOCENT!", event.currentTarget);
  });
  $("gcGuilty")?.addEventListener("click", () => setCourtVote("guilty"));
  $("gcInnocent")?.addEventListener("click", () => setCourtVote("innocent"));
  $("gcAbstain")?.addEventListener("click", () => setCourtVote("abstain"));

  function updateWordGame() {
    $("gcWordStory").textContent = wordList.length ? wordList.join(" ") : "The group sentence will appear here.";
    $("gcWordCount").textContent = wordList.length + (wordList.length === 1 ? " word" : " words");
    $("gcWordCopy").disabled = !wordList.length;
    $("gcWordUndo").disabled = !wordList.length;
  }
  $("gcWordNew")?.addEventListener("click", () => {
    currentWordOpener = choose(wordOpeners);
    wordList = currentWordOpener.split(/\s+/);
    $("gcWordPrompt").textContent = currentWordOpener;
    $("gcWordInput").value = "";
    $("gcWordAdd").disabled = true;
    $("gcWordStatus").textContent = "New sentence started. Add exactly one word, then pass the turn!";
    updateWordGame();
  });
  $("gcWordInput")?.addEventListener("input", event => {
    const value = event.currentTarget.value.trim();
    $("gcWordAdd").disabled = !/^[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*$/u.test(value);
    $("gcWordStatus").textContent = value && !$("gcWordAdd").disabled ? "Looks like one word. You're good to go!" : value ? "One word only, please—no spaces or punctuation-only turns." : "Enter one word to take your turn.";
  });
  $("gcWordAdd")?.addEventListener("click", () => {
    const word = $("gcWordInput").value.trim();
    if (!/^[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*$/u.test(word)) return;
    wordList.push(word);
    $("gcWordInput").value = "";
    $("gcWordAdd").disabled = true;
    $("gcWordStatus").textContent = "Word added! Pass the turn to the next person.";
    updateWordGame();
  });
  $("gcWordUndo")?.addEventListener("click", () => {
    if (wordList.length > currentWordOpener.split(/\s+/).length) {
      wordList.pop();
      $("gcWordStatus").textContent = "Last word removed.";
      updateWordGame();
    } else {
      $("gcWordStatus").textContent = "The opening line stays. Start a new sentence to reset it.";
    }
  });
  $("gcWordCopy")?.addEventListener("click", event => {
    if (wordList.length) copyText("🧩 ONE WORD AT A TIME\n\n" + wordList.join(" "), event.currentTarget);
  });

})();
