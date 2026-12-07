/* Secret Encounters — a small, story-led discovery trail across the Tambayanverse.
   Saves through the existing account game-save bridge; no separate storage or resets. */
(() => {
  "use strict";
  const ROOT_ID = "secretEncounters";
  const SAVE_KEY = "secret-encounters";
  const STORIES = [
    {
      id: "ticket",
      place: "CHAOS ARCADE",
      world: "WORLD 01",
      character: "Bibi",
      characterId: "bibi",
      title: "The Ticket That Wasn't There",
      teaser: "A warm arcade ticket slips from an empty machine. Someone has written your name on the back.",
      clue: "The machine is unplugged, but the ticket is warm. Three tiny marks are printed beneath your name: a frog, a crescent, and a star.",
      choices: [
        { label: "Ask who left it", reply: "A familiar giggle comes from behind the prize counter. “Okay, okay. I left it. But the machine did the dramatic part.”", outcome: "Bibi admits she planted the ticket as an invitation. She wanted to see whether you would follow a mystery just because it looked small." },
        { label: "Keep it and inspect the marks", reply: "The ink shimmers. The frog mark wiggles, then points toward a little green footprint.", outcome: "The ticket becomes your first keepsake clue. A tiny footprint leads away from the arcade." },
        { label: "Leave a note for the stranger", reply: "A folded reply appears under the machine: “Good. You didn't need to know who I was before you chose kindness.”", outcome: "Someone noticed your choice. The note is signed with one very messy frog doodle." }
      ],
      reward: 12
    },
    {
      id: "book",
      place: "MYSTERY LIBRARY",
      world: "WORLD 04",
      character: "Ruru",
      characterId: "ruru",
      title: "The Book That Remembered You",
      teaser: "A book opens to a page describing a tiny moment you thought nobody noticed.",
      clue: "The page describes a small kindness from an ordinary day. The final line is missing, torn neatly from the binding.",
      choices: [
        { label: "Search for the missing page", reply: "Ruru peeks over a shelf. “I found it. I was keeping it safe until someone came looking for the rest of the story.”", outcome: "The missing page says that little moments matter even when nobody applauds them." },
        { label: "Read the page aloud", reply: "The library answers with a soft rustle. A bookmark slides out, carrying Ruru's tiny paw-print seal.", outcome: "Ruru explains that the book collects moments people almost forget to value." },
        { label: "Write your own final line", reply: "Your words settle into the paper. Ruru smiles: “That's the part the book was waiting for.”", outcome: "The book keeps your ending beside the memory. The story is no longer missing anything." }
      ],
      reward: 12
    },
    {
      id: "lantern",
      place: "COMFORT CORNER",
      world: "WORLD 02",
      character: "Yuki",
      characterId: "yuki",
      title: "The Lantern at the Window",
      teaser: "A little lantern glows outside the window, although there is no path beneath it.",
      clue: "The lantern flickers in three gentle pulses. A note tied to its handle reads: “You can bring the light inside, or let it guide someone else.”",
      choices: [
        { label: "Carry the lantern inside", reply: "Yuki appears beside the window. “Then let's keep a little light here for anyone who needs a quiet place.”", outcome: "The lantern becomes a permanent glow in the Comfort Corner. Yuki says it will never ask anyone to be cheerful." },
        { label: "Leave it outside for the next visitor", reply: "Yuki nods. “A light doesn't become smaller because someone else finds it.”", outcome: "The lantern shines brighter along the path. Somewhere, another visitor has found their way." },
        { label: "Sit beside it for a moment", reply: "The glow settles into a soft moon shape. Yuki sits with you without asking a single question.", outcome: "You discover that not every encounter needs an answer. Sometimes staying is the whole story." }
      ],
      reward: 12
    }
  ];
  const $ = (id) => document.getElementById(id);
  const root = $(ROOT_ID);
  if (!root) return;
  const trail = root.querySelector("#seTrail");
  const detail = root.querySelector("#seDetail");
  const status = root.querySelector("#seStatus");
  const progress = root.querySelector("#seProgress");
  const journal = root.querySelector("#seJournal");
  let save = { version: 1, found: [], choices: {}, completed: false };
  let active = null;

  function bridgeReady() {
    return !!(window.tambayanProgress && window.tambayanProgress.accountProgressReady);
  }
  function normalize(raw) {
    const found = Array.isArray(raw?.found) ? STORIES.map(s => s.id).filter(id => raw.found.includes(id)) : [];
    const choices = raw?.choices && typeof raw.choices === "object" ? raw.choices : {};
    return { version: 1, found, choices, completed: found.length === STORIES.length };
  }
  function persist() {
    if (!bridgeReady()) return false;
    return window.tambayanProgress.setGameSave(SAVE_KEY, save);
  }
  function safeText(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
  }
  function render() {
    const found = new Set(save.found);
    const count = found.size;
    progress.textContent = count + " / " + STORIES.length + " encounters found";
    progress.style.setProperty("--se-progress", (count / STORIES.length * 100) + "%");
    trail.replaceChildren();
    STORIES.forEach((story, index) => {
      const unlocked = index === 0 || found.has(STORIES[index - 1].id);
      const done = found.has(story.id);
      const card = document.createElement("article");
      card.className = "se-card" + (done ? " is-found" : "") + (!unlocked ? " is-locked" : "");
      card.innerHTML = '<div class="se-card-top"><span class="se-world">' + story.world + ' · ' + story.place + '</span><span class="se-state">' + (done ? "FOUND ✦" : unlocked ? "HIDDEN CLUE" : "LOCKED") + '</span></div><div class="se-art se-art-' + story.id + '" aria-hidden="true"><i></i><b></b><span>' + (story.id === "ticket" ? "✧" : story.id === "book" ? "⌑" : "☾") + '</span></div><h3>' + story.title + '</h3><p>' + story.teaser + '</p><button type="button" class="se-open" data-open="' + story.id + '"' + (!unlocked ? " disabled" : "") + '>' + (done ? "Revisit encounter" : unlocked ? "Investigate ↗" : "Find the previous clue first") + '</button>';
      trail.appendChild(card);
    });
    journal.innerHTML = count ? STORIES.filter(s => found.has(s.id)).map(s => '<div class="se-journal-entry"><span>✦</span><div><strong>' + safeText(s.title) + '</strong><small>' + safeText(s.character) + ' · ' + safeText(s.place) + '</small></div><b>Found</b></div>').join("") : '<p>Your encounter journal is empty. The first clue is waiting in the Chaos Arcade.</p>';
    if (save.completed) {
      status.textContent = "All three encounters are complete. The Tambayanverse has a new little story because you followed the clues. ✨";
    } else if (!bridgeReady()) {
      status.textContent = "Sign in to save discoveries and collect their XP rewards.";
    } else {
      status.textContent = count ? "Your discoveries are saved to your Tambayan account. The next clue is now available." : "Three small mysteries are waiting. Each encounter unlocks the next.";
    }
  }
  function openStory(id) {
    const index = STORIES.findIndex(s => s.id === id);
    const story = STORIES[index];
    if (!story || (index > 0 && !save.found.includes(STORIES[index - 1].id))) return;
    active = story;
    const alreadyFound = save.found.includes(id);
    detail.hidden = false;
    detail.innerHTML = '<div class="se-detail-head"><div><small>' + story.world + ' · ' + story.place + '</small><h3>' + story.title + '</h3></div><button type="button" class="se-close" aria-label="Close encounter">×</button></div><p class="se-clue">' + story.clue + '</p><div class="se-character"><span class="se-character-art" data-character="' + story.characterId + '"></span><div><small>YOU FOUND</small><strong>' + story.character + '</strong><p>' + (alreadyFound ? 'You have met before. What would you like to say this time?' : 'A familiar resident is waiting to see what you do.') + '</p></div></div><p class="se-prompt">How will you respond?</p><div class="se-choices">' + story.choices.map((choice, i) => '<button type="button" data-choice="' + i + '">' + safeText(choice.label) + '</button>').join("") + '</div><p class="se-reply" id="seReply" role="status">' + (alreadyFound && save.choices[id] ? safeText(story.choices[save.choices[id]].reply) : "Choose a response to continue.") + '</p><p class="se-outcome" id="seOutcome" hidden></p>';
    const portrait = detail.querySelector(".se-character-art");
    if (typeof window.createTambayanNPCPortrait === "function") {
      const art = window.createTambayanNPCPortrait(story.characterId, "se-npc-portrait");
      portrait.replaceWith(art);
    } else {
      portrait.textContent = story.characterId === "bibi" ? "🐸" : story.characterId === "ruru" ? "🦝" : "🌙";
    }
    if (alreadyFound) {
      const outcome = detail.querySelector("#seOutcome");
      outcome.hidden = false;
      outcome.textContent = story.choices[save.choices[id] ?? 0].outcome;
    }
    detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  trail.addEventListener("click", event => {
    const button = event.target.closest("[data-open]");
    if (button && !button.disabled) openStory(button.dataset.open);
  });
  detail.addEventListener("click", event => {
    if (event.target.closest(".se-close")) { detail.hidden = true; active = null; return; }
    const choiceButton = event.target.closest("[data-choice]");
    if (!choiceButton || !active) return;
    if (!bridgeReady()) { status.textContent = "Please sign in before saving this encounter."; return; }
    const choiceIndex = Number(choiceButton.dataset.choice);
    if (!Number.isInteger(choiceIndex) || !active.choices[choiceIndex]) return;
    const isNew = !save.found.includes(active.id);
    if (isNew) {
      save.found.push(active.id);
      save.choices[active.id] = choiceIndex;
      save.completed = save.found.length === STORIES.length;
      if (!persist()) {
        save.found = save.found.filter(id => id !== active.id);
        delete save.choices[active.id];
        save.completed = false;
        status.textContent = "Your discovery could not be saved. Please try again.";
        return;
      }
      if (typeof window.tambayanAwardXP === "function") window.tambayanAwardXP(active.reward, "Secret Encounter found");
      if (save.completed && typeof window.tambayanAwardXP === "function") window.tambayanAwardXP(20, "Secret Encounters complete");
    }
    const choice = active.choices[choiceIndex];
    detail.querySelectorAll("[data-choice]").forEach(button => { button.disabled = true; button.setAttribute("aria-pressed", String(button === choiceButton)); });
    detail.querySelector("#seReply").textContent = choice.reply;
    const outcome = detail.querySelector("#seOutcome");
    outcome.hidden = false;
    outcome.textContent = choice.outcome;
    if (isNew) {
      render();
      status.textContent = "Encounter saved! +" + active.reward + " XP" + (save.completed ? " · +20 completion XP" : "") + " ✦";
    } else {
      status.textContent = "A familiar moment. Your first discovery and reward are already safely saved.";
    }
  });
  function load() {
    if (!bridgeReady()) { render(); return; }
    save = normalize(window.tambayanProgress.getGameSave(SAVE_KEY) || {});
    render();
  }
  window.addEventListener("tambayan:account-progress-ready", load);
  if (bridgeReady()) load(); else render();
})();