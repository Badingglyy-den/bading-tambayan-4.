(() => {
  "use strict";

  const STYLE_ID = "bt-little-festival-styles";
  const PANEL_ID = "btLittleFestival";
  const TILE_ID = "btLittleFestivalTile";
  let mounted = false;
  const passport = new Set();

  const fortunes = [
    ["THE SOFT RESET", "You are allowed to begin again without explaining why."],
    ["THE UNEXPECTED YES", "A small invitation may turn into the best part of your day."],
    ["THE MAIN CHARACTER", "Your quiet effort is still a plot point. Keep going."],
    ["THE LUCKY DETOUR", "The plan changing does not mean the good part is gone."],
    ["THE LITTLE WIN", "Celebrate the thing you almost dismissed. It counts."],
    ["THE COSMIC NUDGE", "Send the message. Drink some water. Stop rereading that one sentence."],
    ["THE HIDDEN DOOR", "Something gets easier when you let someone help."],
    ["THE COMEBACK", "You are not behind. Your story is taking its own route."]
  ];
  const gifts = [
    ["A POCKET-SIZED PARADE", "🎊", "A tiny celebration for making it here."],
    ["THE GOLDEN NAPKIN", "🌟", "Official permission to take a break without guilt."],
    ["A CLOUD IN A JAR", "☁️", "Keep one soft thought for a difficult day."],
    ["THE FRIENDSHIP TICKET", "🎟️", "Invite someone to share a silly little moment."],
    ["A LUCKY BUTTON", "🧿", "Press it whenever you need a fresh start."],
    ["THE CONFETTI CROWN", "👑", "For surviving things nobody saw you handle."]
  ];
  const wheelPrompts = [
    "Give someone in the group a very specific compliment.",
    "Describe your day using only a movie title.",
    "Ask the group: what tiny thing instantly improves your mood?",
    "Share a song that deserves more attention.",
    "Invent a festival mascot and give it a name.",
    "Tell the group one harmless hill you are willing to die on.",
    "Give your current mood a ridiculous weather forecast.",
    "Let someone else choose your next snack, song, or comfort show."
  ];
  const events = [
    ["THE LANTERN PARADE", "Leave one kind sentence for someone who might need it."],
    ["THE MIDNIGHT MARKET", "Share a tiny thing you discovered recently."],
    ["THE FRIENDSHIP FAIR", "Tag or message someone who makes ordinary days better."],
    ["THE DAYDREAM PICNIC", "Describe your perfect no-pressure afternoon."]
  ];

  const pick = list => list[Math.floor(Math.random() * list.length)];
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));
  const stamp = key => {
    if (passport.has(key)) return;
    passport.add(key);
    const count = document.querySelector("#btFestivalStampCount");
    if (count) count.textContent = passport.size + " / 5 stamps";
    const node = document.querySelector('[data-festival-stamp="' + key + '"]');
    if (node) node.classList.add("earned");
  };
  async function copyText(value, button) {
    const original = button.textContent;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const field = document.createElement("textarea");
        field.value = value;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const ok = document.execCommand("copy");
        field.remove();
        if (!ok) throw new Error("Copy unavailable");
      }
      button.textContent = "Copied ✓";
    } catch (_) {
      button.textContent = "Copy unavailable";
    }
    window.setTimeout(() => { button.textContent = original; }, 1500);
  }

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #view-community #${PANEL_ID}{--lf-ink:#352348;--lf-muted:#745f83;--lf-pink:#f8d9e8;--lf-lilac:#e9ddff;--lf-gold:#ffe6a5;color:var(--text,#fff)}
      #view-community #${PANEL_ID}[hidden]{display:none!important}
      #view-community #${PANEL_ID} .lf-shell{max-width:1120px;margin:0 auto;padding:clamp(12px,2.5vw,26px);border:1px solid rgba(235,207,255,.34);border-radius:25px;background:radial-gradient(circle at 8% 0%,#f8d9e8 0,transparent 33%),radial-gradient(circle at 100% 10%,#d9d0ff 0,transparent 34%),linear-gradient(145deg,#fff4df,#f4e8ff 52%,#e3f5f0);color:var(--lf-ink);box-shadow:0 18px 55px rgba(26,13,45,.18);overflow:hidden}
      #view-community #${PANEL_ID} .lf-hero{position:relative;padding:clamp(18px,4vw,34px);border:1px solid #ffffffb8;border-radius:21px;background:linear-gradient(120deg,#fff9edeb,#fce5f0e8 48%,#e8e1ffed);overflow:hidden}
      #view-community #${PANEL_ID} .lf-kicker{font-size:10px;font-weight:950;letter-spacing:.18em;color:#8b659d}
      #view-community #${PANEL_ID} .lf-hero h2{margin:8px 0 6px;color:#422a58;font-size:clamp(27px,5vw,43px);line-height:1.04}
      #view-community #${PANEL_ID} .lf-hero p{max-width:60ch;margin:0;color:#725d80;font-size:13px;line-height:1.65}
      #view-community #${PANEL_ID} .lf-lanterns{display:flex;gap:9px;margin-top:17px;font-size:clamp(22px,4vw,32px)}
      #view-community #${PANEL_ID} .lf-event{display:grid;grid-template-columns:42px minmax(0,1fr);gap:12px;align-items:center;margin:15px 0;padding:14px 16px;border:1px solid #d8c5e9;border-radius:16px;background:#fffaf2d9}
      #view-community #${PANEL_ID} .lf-event-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:14px;background:#f4e1f0;font-size:22px}
      #view-community #${PANEL_ID} .lf-event strong{display:block;color:#51365f;font-size:12px;letter-spacing:.08em}
      #view-community #${PANEL_ID} .lf-event p{margin:4px 0 0;color:#765f82;font-size:12px;line-height:1.5}
      #view-community #${PANEL_ID} .lf-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-top:14px}
      #view-community #${PANEL_ID} .lf-card{min-width:0;padding:17px;border:1px solid #d9c7e8;border-radius:18px;background:#fffaf2e8;box-shadow:0 7px 20px #49315c12}
      #view-community #${PANEL_ID} .lf-card h3{margin:0 0 6px;color:#49315c;font-size:16px}
      #view-community #${PANEL_ID} .lf-card>p{margin:0 0 12px;color:#796486;font-size:12px;line-height:1.55}
      #view-community #${PANEL_ID} .lf-result{min-height:72px;margin:10px 0;padding:12px;border:1px dashed #c7a9dc;border-radius:13px;background:#f8effb;color:#553b67;font-size:13px;line-height:1.55}
      #view-community #${PANEL_ID} .lf-result strong{display:block;margin-bottom:4px;color:#704b85;letter-spacing:.08em;font-size:10px}
      #view-community #${PANEL_ID} .lf-btn{display:inline-flex;align-items:center;justify-content:center;min-height:39px;padding:9px 13px;border:1px solid #b99bcf;border-radius:11px;background:#62477a;color:#fff;font:800 12px/1.2 inherit;cursor:pointer}
      #view-community #${PANEL_ID} .lf-btn.secondary{background:#fff;color:#5a416a}
      #view-community #${PANEL_ID} .lf-btn:focus-visible,#view-community #${PANEL_ID} input:focus-visible{outline:3px solid #b58bdb;outline-offset:2px}
      #view-community #${PANEL_ID} .lf-actions{display:flex;flex-wrap:wrap;gap:8px}
      #view-community #${PANEL_ID} .lf-input{box-sizing:border-box;width:100%;min-width:0;min-height:42px;margin:4px 0 9px;padding:10px 12px;border:1px solid #cbb4d8;border-radius:11px;background:#fff;color:#392747;font:inherit;font-size:14px}
      #view-community #${PANEL_ID} .lf-passport{margin-top:14px;padding:17px;border:1px solid #d7c4e7;border-radius:18px;background:#fffaf2e8}
      #view-community #${PANEL_ID} .lf-passport-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
      #view-community #${PANEL_ID} .lf-passport-head h3{margin:0;color:#49315c;font-size:16px}
      #view-community #${PANEL_ID} .lf-passport-head span{color:#795f89;font-size:11px;font-weight:900}
      #view-community #${PANEL_ID} .lf-stamps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:13px}
      #view-community #${PANEL_ID} .lf-stamp{display:grid;place-items:center;gap:5px;min-width:0;min-height:70px;padding:7px 3px;border:1px dashed #cbb6d9;border-radius:12px;background:#f8f1fb;color:#826f8e;text-align:center;font-size:9px;font-weight:800}
      #view-community #${PANEL_ID} .lf-stamp b{font-size:21px;filter:grayscale(1);opacity:.55}
      #view-community #${PANEL_ID} .lf-stamp.earned{border-style:solid;border-color:#d6ae70;background:#fff0c8;color:#664b29}
      #view-community #${PANEL_ID} .lf-stamp.earned b{filter:none;opacity:1}
      #view-community #${PANEL_ID} .lf-foot{margin:12px 0 0;color:#806d8c;font-size:10px;line-height:1.5}

      /* Festival cards are intentionally light in every site theme, so their
         text must stay dark even when the surrounding app theme is dark. */
      #view-community #${PANEL_ID} .lf-shell,
      #view-community #${PANEL_ID} .lf-shell :is(h2,h3,h4,p,strong,small,label,span,div){
        color:#352348!important;
        -webkit-text-fill-color:#352348!important;
        text-shadow:none!important;
        opacity:1!important;
      }
      #view-community #${PANEL_ID} .lf-shell .lf-kicker{color:#76518c!important;-webkit-text-fill-color:#76518c!important}
      #view-community #${PANEL_ID} .lf-shell .lf-hero h2{color:#422a58!important;-webkit-text-fill-color:#422a58!important}
      #view-community #${PANEL_ID} .lf-shell .lf-hero p,
      #view-community #${PANEL_ID} .lf-shell .lf-card>p,
      #view-community #${PANEL_ID} .lf-shell .lf-event p,
      #view-community #${PANEL_ID} .lf-shell .lf-foot{color:#66516f!important;-webkit-text-fill-color:#66516f!important}
      #view-community #${PANEL_ID} .lf-shell .lf-event strong,
      #view-community #${PANEL_ID} .lf-shell .lf-card h3,
      #view-community #${PANEL_ID} .lf-shell .lf-passport-head h3{color:#49315c!important;-webkit-text-fill-color:#49315c!important}
      #view-community #${PANEL_ID} .lf-shell .lf-result{color:#49315c!important;-webkit-text-fill-color:#49315c!important}
      #view-community #${PANEL_ID} .lf-shell .lf-result strong{color:#704b85!important;-webkit-text-fill-color:#704b85!important}
      #view-community #${PANEL_ID} .lf-shell .lf-stamp{color:#66516f!important;-webkit-text-fill-color:#66516f!important}
      #view-community #${PANEL_ID} .lf-shell .lf-stamp.earned{color:#664b29!important;-webkit-text-fill-color:#664b29!important}
      #view-community #${PANEL_ID} .lf-shell .lf-btn{background:#62477a!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
      #view-community #${PANEL_ID} .lf-shell .lf-btn.secondary{background:#fff!important;color:#49315c!important;-webkit-text-fill-color:#49315c!important}
      #view-community #${PANEL_ID} .lf-shell .lf-btn:disabled{opacity:.58!important}
      #view-community #${PANEL_ID} .lf-shell .lf-input{background:#fff!important;color:#392747!important;-webkit-text-fill-color:#392747!important}
      #view-community #${PANEL_ID} .lf-shell .lf-input::placeholder{color:#877991!important;-webkit-text-fill-color:#877991!important;opacity:1!important}
      @media(max-width:640px){#view-community #${PANEL_ID} .lf-grid{grid-template-columns:1fr}#view-community #${PANEL_ID} .lf-shell{padding:10px;border-radius:18px}#view-community #${PANEL_ID} .lf-card{padding:14px}#view-community #${PANEL_ID} .lf-stamps{gap:5px}#view-community #${PANEL_ID} .lf-stamp{font-size:8px;min-height:62px}}
      @media(prefers-reduced-motion:reduce){#view-community #${PANEL_ID} *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}
    `;
    document.head.appendChild(style);
  }

  function buildPanel(loungeLayout) {
    const panel = document.createElement("section");
    panel.id = PANEL_ID;
    panel.className = "lounge-section";
    panel.dataset.loungePanel = "festival";
    panel.hidden = true;
    panel.innerHTML = `
      <div class="lf-shell">
        <header class="lf-hero">
          <span class="lf-kicker">A LITTLE PLACE TO WANDER</span>
          <h2>🎪 The Little Festival</h2>
          <p>Follow the lanterns, collect little moments, and see what the festival has waiting for you. No leaderboard, no pressure, just a pocket-sized celebration.</p>
          <div class="lf-lanterns" aria-hidden="true">🏮 ✨ 🎠 🌙 🎏</div>
        </header>
        <div class="lf-event">
          <span class="lf-event-icon">🎐</span>
          <div><strong id="lfEventTitle">TODAY AT THE FESTIVAL</strong><p id="lfEventCopy">A new little event is waiting.</p></div>
        </div>
        <div class="lf-grid">
          <article class="lf-card">
            <h3>🔮 Fortune Booth</h3>
            <p>Pick up a playful fortune, a gentle nudge, or a tiny reminder from the universe.</p>
            <div class="lf-result" id="lfFortuneResult" aria-live="polite">Your fortune is still tucked inside the envelope.</div>
            <button class="lf-btn" id="lfFortuneBtn" type="button">Reveal my fortune</button>
          </article>
          <article class="lf-card">
            <h3>🎁 Mystery Gift Stall</h3>
            <p>Choose a wrapped parcel. Every gift is a small festival keepsake, not an account reward.</p>
            <div class="lf-result" id="lfGiftResult" aria-live="polite">Three parcels are waiting. Which one will you open?</div>
            <div class="lf-actions"><button class="lf-btn" data-gift="0" type="button">🎀 Parcel A</button><button class="lf-btn secondary" data-gift="1" type="button">🎀 Parcel B</button><button class="lf-btn secondary" data-gift="2" type="button">🎀 Parcel C</button></div>
          </article>
          <article class="lf-card">
            <h3>🎡 Festival Wheel</h3>
            <p>Spin for a friendly group prompt you can bring into your chat.</p>
            <div class="lf-result" id="lfWheelResult" aria-live="polite">The wheel is ready when you are.</div>
            <button class="lf-btn" id="lfWheelBtn" type="button">Spin the festival wheel</button>
          </article>
          <article class="lf-card">
            <h3>📸 Festival Photo Card</h3>
            <p>Make a little festival identity card and copy it to share with your friends.</p>
            <label class="lf-kicker" for="lfPhotoName">YOUR FESTIVAL NAME</label>
            <input class="lf-input" id="lfPhotoName" maxlength="24" placeholder="Your nickname" autocomplete="off">
            <label class="lf-kicker" for="lfPhotoVibe">YOUR FESTIVAL VIBE</label>
            <input class="lf-input" id="lfPhotoVibe" maxlength="42" placeholder="e.g. professional snack hunter" autocomplete="off">
            <div class="lf-result" id="lfPhotoResult" aria-live="polite">Your festival card will appear here.</div>
            <div class="lf-actions"><button class="lf-btn" id="lfPhotoMake" type="button">Create my card</button><button class="lf-btn secondary" id="lfPhotoCopy" type="button" disabled>Copy card</button></div>
          </article>
        </div>
        <section class="lf-passport">
          <div class="lf-passport-head"><h3>🎟️ Festival Passport</h3><span id="btFestivalStampCount">0 / 5 stamps</span></div>
          <div class="lf-stamps">
            <div class="lf-stamp" data-festival-stamp="fortune"><b>🔮</b>Fortune</div>
            <div class="lf-stamp" data-festival-stamp="gift"><b>🎁</b>Gift</div>
            <div class="lf-stamp" data-festival-stamp="wheel"><b>🎡</b>Wheel</div>
            <div class="lf-stamp" data-festival-stamp="photo"><b>📸</b>Photo Card</div>
            <div class="lf-stamp" data-festival-stamp="event"><b>🏮</b>Pop-up</div>
          </div>
          <p class="lf-foot">Passport stamps last for this visit only. Festival activities do not award or modify stars, XP, collectibles, or account progress.</p>
        </section>
      </div>
    `;
    loungeLayout.appendChild(panel);
    return panel;
  }

  function mount() {
    if (mounted) return true;
    const view = document.getElementById("view-community");
    const loungeLayout = view?.querySelector(".hangout-layout");
    const grid = view?.querySelector(".lounge-hub-grid");
    const hub = view?.querySelector(".lounge-hub");
    if (!view || !loungeLayout || !grid || !hub) return false;
    if (document.getElementById(TILE_ID) || document.getElementById(PANEL_ID)) {
      mounted = true;
      return true;
    }

    addStyles();
    let tile = grid.querySelector('[data-lounge-open="garden"]');
    if (!tile) {
      tile = document.createElement("button");
      grid.appendChild(tile);
    }
    tile.removeAttribute("data-lounge-open");
    tile.id = TILE_ID;
    tile.type = "button";
    tile.className = "lounge-hub-tile";
    tile.setAttribute("aria-controls", PANEL_ID);
    tile.innerHTML = '<span class="lounge-hub-icon" aria-hidden="true">🎪</span><span class="lounge-hub-copy"><strong>The Little Festival</strong><small>Lanterns, fortunes, surprises, and shared moments</small></span><span class="lounge-hub-arrow" aria-hidden="true">↗</span>';

    const panel = buildPanel(loungeLayout);
    tile.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const welcome = loungeLayout.querySelector(".lounge-welcome");
      if (welcome) welcome.hidden = true;
      hub.hidden = true;
      view.querySelectorAll("[data-lounge-panel]").forEach(item => { item.hidden = true; });
      panel.hidden = false;
      const back = view.querySelector(".lounge-back-button");
      if (back) back.hidden = false;
      view.dataset.loungeOpen = "festival";
      history.pushState({ view: "community", lounge: "festival" }, "", "#community/festival");
      window.scrollTo({ top: 0, behavior: "instant" });
    });

    view.querySelector(".lounge-back-button")?.addEventListener("click", () => {
      panel.hidden = true;
    });

    const event = pick(events);
    panel.querySelector("#lfEventTitle").textContent = event[0];
    panel.querySelector("#lfEventCopy").textContent = event[1];

    panel.querySelector("#lfFortuneBtn").addEventListener("click", () => {
      const fortune = pick(fortunes);
      panel.querySelector("#lfFortuneResult").innerHTML = "<strong>" + escapeHTML(fortune[0]) + "</strong>" + escapeHTML(fortune[1]);
      stamp("fortune");
    });
    panel.querySelectorAll("[data-gift]").forEach(button => button.addEventListener("click", () => {
      const gift = pick(gifts);
      panel.querySelector("#lfGiftResult").innerHTML = "<strong>" + escapeHTML(gift[0]) + " " + gift[1] + "</strong>" + escapeHTML(gift[2]);
      panel.querySelectorAll("[data-gift]").forEach(item => item.disabled = true);
      panel.querySelectorAll("[data-gift]").forEach(item => item.textContent = "Parcel opened ✓");
      stamp("gift");
    }));
    panel.querySelector("#lfWheelBtn").addEventListener("click", () => {
      panel.querySelector("#lfWheelResult").textContent = pick(wheelPrompts);
      stamp("wheel");
    });
    panel.querySelector("#lfPhotoMake").addEventListener("click", () => {
      const name = panel.querySelector("#lfPhotoName").value.trim();
      const vibe = panel.querySelector("#lfPhotoVibe").value.trim();
      if (!name) {
        panel.querySelector("#lfPhotoResult").textContent = "Add your festival name first, then create your card.";
        return;
      }
      const card = "🎪 THE LITTLE FESTIVAL · GUEST CARD\n" + name + "\nFestival vibe: " + (vibe || "here for the little joys") + "\n🏮 Officially part of the celebration!";
      panel.dataset.photoCard = card;
      panel.querySelector("#lfPhotoResult").innerHTML = "<strong>YOUR FESTIVAL GUEST CARD</strong>" + escapeHTML(name) + "<br>Festival vibe: " + escapeHTML(vibe || "here for the little joys") + "<br>🏮 Officially part of the celebration!";
      panel.querySelector("#lfPhotoCopy").disabled = false;
      stamp("photo");
    });
    panel.querySelector("#lfPhotoCopy").addEventListener("click", event => {
      copyText(panel.dataset.photoCard || "", event.currentTarget);
    });
    panel.querySelector(".lf-event").addEventListener("click", () => stamp("event"));
    panel.querySelector(".lf-event").style.cursor = "pointer";
    panel.querySelector(".lf-event").setAttribute("role", "button");
    panel.querySelector(".lf-event").setAttribute("tabindex", "0");
    panel.querySelector(".lf-event").addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); stamp("event"); }
    });

    mounted = true;
    return true;
  }

  function start() {
    if (mount()) return;
    const observer = new MutationObserver(() => {
      if (mount()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.setTimeout(() => observer.disconnect(), 30000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();