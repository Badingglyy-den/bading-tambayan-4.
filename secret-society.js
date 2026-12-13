(() => {
  "use strict";

  const PANEL_ID = "btSecretSociety";
  const TILE_ID = "btSecretSocietyTile";
  const STYLE_ID = "bt-secret-society-styles";
  let mounted = false;
  let activeCase = 0;
  let revealed = new Set();
  let solved = new Set();
  let usedHint = false;

  const cases = [
    {
      title: "THE VANISHING BELL",
      subtitle: "A locked archive. An empty display. Three people with reasons to be there.",
      briefing: "The old silver bell disappeared from the Heritage Archive during a short evening reception. The archive door was locked when the curator returned. Nobody admits taking it.",
      location: "HERITAGE ARCHIVE",
      suspects: [
        {name:"Mara Vale",role:"Archive curator",detail:"Knows the collection and keeps the archive keys."},
        {name:"Ivo Renn",role:"Night guard",detail:"Patrolled the corridor during the reception."},
        {name:"Celeste Aran",role:"Restoration artist",detail:"Was repairing a frame in the next room."}
      ],
      clues: [
        ["THE WINDOW LEDGE","A thin layer of dust on the inside ledge is perfectly smooth. Nobody climbed in or out through the window."],
        ["THE KEY REGISTER","The archive's spare key was signed out once that evening. The handwriting matches the curator's entry in the visitor ledger."],
        ["THE TEA TRAY","A fresh ring of lavender tea sits beside the empty display. The staff log lists only one person who requested lavender tea that evening: Mara."]
      ],
      hint:"Focus on who had legitimate access and left a personal trace inside the locked room. The window is a distraction.",
      answer:0,
      explanation:"Mara had access to the spare key and her lavender tea was left beside the display. The smooth window dust rules out the dramatic window-entry theory. The clues point to the person who could enter without forcing the room."
    },
    {
      title: "THE UNSENT POSTCARD",
      subtitle: "A message vanished before the final mail collection.",
      briefing: "A postcard addressed to the town's retired lighthouse keeper disappeared from the station's sorting desk. The envelope was never sealed, and three workers were nearby.",
      location: "OLD TOWN POST OFFICE",
      suspects: [
        {name:"Ada Finch",role:"Counter clerk",detail:"Sorted the outgoing letters and handled the queue."},
        {name:"Noel Park",role:"Mail sorter",detail:"Prepared the final collection bags."},
        {name:"Pip Rowan",role:"Delivery runner",detail:"Carried parcels between the station and the depot."}
      ],
      clues: [
        ["THE GLUE FLAKE","A small crescent of sealing gum is stuck to the missing postcard's paper sleeve. The sleeve itself was not sealed by the sender."],
        ["THE SORTING BOARD","The postcard was placed in the outgoing tray, not the parcel basket. Only the mail sorter moved that tray after the clerk's break."],
        ["THE INKED THUMB","A blue-black ink mark appears on the sleeve. The station supply sheet shows Noel signed out the same unusual ink for relabelling damaged mail."]
      ],
      hint:"The person who could move the outgoing tray also had the unusual ink. Separate access from mere proximity.",
      answer:1,
      explanation:"Noel moved the outgoing tray after the clerk's break and had signed out the same unusual ink found on the sleeve. The glue flake suggests the postcard was handled and prepared for concealment, not simply misplaced."
    },
    {
      title: "THE SILENT STAGE",
      subtitle: "A performance cue changed, but the stage manager swears the script was untouched.",
      briefing: "At the Moonlit Theatre, the final spotlight cue was replaced with darkness. The show continued, but the lead actor missed the final mark. Three crew members had access to the cue desk.",
      location: "MOONLIT THEATRE",
      suspects: [
        {name:"Rhea Sol",role:"Stage manager",detail:"Held the master cue sheet and supervised the rehearsal."},
        {name:"Tomas Grey",role:"Lighting technician",detail:"Operated the board and maintained the lamps."},
        {name:"June Bell",role:"Piano accompanist",detail:"Stayed near the wings and followed the performance score."}
      ],
      clues: [
        ["THE PAPER CUT","The replacement cue card was cut with the theatre office's heavy guillotine. That tool is kept in the stage manager's locked office."],
        ["THE LIGHTING BOARD","The board's blackout control was not touched. The cue was changed on paper before the performance began."],
        ["THE MASTER COPY","A faint pencil impression on the master sheet matches Rhea's handwritten correction marks on the rehearsal schedule."]
      ],
      hint:"The blackout was planned on paper, not triggered at the lighting board. Look for the person who controlled the cue sheet and office tool.",
      answer:0,
      explanation:"Rhea controlled the master cue sheet, had access to the office guillotine, and the pencil impression matches her correction marks. The lighting technician's board was never used to create the blackout."
    }
  ];

  const $ = (root, selector) => root.querySelector(selector);
  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #view-community #${PANEL_ID}[hidden]{display:none!important}
      #view-community #${PANEL_ID}{color:var(--text);font-family:inherit}
      #view-community #${PANEL_ID} .ss-shell{max-width:1120px;margin:0 auto;padding:clamp(12px,2.5vw,24px);border:1px solid var(--line);border-radius:22px;background:linear-gradient(145deg,var(--panel),var(--panel2));}
      #view-community #${PANEL_ID} .ss-hero{padding:clamp(18px,4vw,30px);border:1px solid var(--line);border-radius:18px;background:radial-gradient(circle at 90% 5%,color-mix(in srgb,var(--accent) 18%,transparent),transparent 42%),var(--panel)}
      #view-community #${PANEL_ID} .ss-kicker{font-size:10px;font-weight:950;letter-spacing:.18em;color:var(--accent)}
      #view-community #${PANEL_ID} h2{margin:8px 0;color:var(--text);font-size:clamp(27px,5vw,40px);line-height:1.05}
      #view-community #${PANEL_ID} p{color:var(--muted);font-size:13px;line-height:1.65}
      #view-community #${PANEL_ID} .ss-casebar{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
      #view-community #${PANEL_ID} .ss-case-tab{min-height:38px;padding:8px 12px;border:1px solid var(--line);border-radius:11px;background:var(--panel);color:var(--text);font:inherit;font-size:11px;font-weight:800;cursor:pointer}
      #view-community #${PANEL_ID} .ss-case-tab[aria-current=true]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--panel));}
      #view-community #${PANEL_ID} .ss-case-tab:disabled{opacity:.45;cursor:not-allowed}
      #view-community #${PANEL_ID} .ss-brief{padding:17px;border:1px solid var(--line);border-radius:16px;background:var(--panel);margin-bottom:13px}
      #view-community #${PANEL_ID} .ss-brief h3{margin:4px 0;color:var(--text);font-size:19px}
      #view-community #${PANEL_ID} .ss-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:13px}
      #view-community #${PANEL_ID} .ss-box{min-width:0;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}
      #view-community #${PANEL_ID} .ss-box h3{margin:0 0 10px;color:var(--text);font-size:15px}
      #view-community #${PANEL_ID} .ss-clues{display:grid;gap:9px}
      #view-community #${PANEL_ID} .ss-clue{width:100%;padding:13px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--text);text-align:left;cursor:pointer}
      #view-community #${PANEL_ID} .ss-clue strong{display:block;color:var(--text);font-size:11px;letter-spacing:.08em}
      #view-community #${PANEL_ID} .ss-clue span{display:block;margin-top:6px;color:var(--muted);font-size:12px;line-height:1.55}
      #view-community #${PANEL_ID} .ss-clue[aria-expanded=false] span{display:none}
      #view-community #${PANEL_ID} .ss-suspects{display:grid;gap:9px}
      #view-community #${PANEL_ID} .ss-suspect{display:flex;align-items:flex-start;gap:10px;width:100%;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--text);text-align:left;cursor:pointer}
      #view-community #${PANEL_ID} .ss-suspect[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 20%,transparent)}
      #view-community #${PANEL_ID} .ss-suspect b{display:block;color:var(--text);font-size:12px}
      #view-community #${PANEL_ID} .ss-suspect small{display:block;margin-top:3px;color:var(--muted);font-size:10px;line-height:1.45}
      #view-community #${PANEL_ID} .ss-avatar{display:grid;place-items:center;flex:0 0 34px;width:34px;height:34px;border-radius:10px;background:color-mix(in srgb,var(--accent) 20%,var(--panel));font-size:17px}
      #view-community #${PANEL_ID} .ss-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
      #view-community #${PANEL_ID} .ss-btn{min-height:40px;padding:9px 13px;border:1px solid var(--accent);border-radius:11px;background:var(--accent2);color:var(--bt-on-accent,#21172e);font:inherit;font-size:12px;font-weight:850;cursor:pointer}
      #view-community #${PANEL_ID} .ss-btn.alt{background:var(--panel2);color:var(--text)}
      #view-community #${PANEL_ID} .ss-btn:disabled{opacity:.45;cursor:not-allowed}
      #view-community #${PANEL_ID} .ss-feedback{margin-top:12px;padding:13px;border:1px dashed var(--line);border-radius:12px;background:var(--panel2);color:var(--text);font-size:12px;line-height:1.6}
      #view-community #${PANEL_ID} .ss-progress{display:flex;justify-content:space-between;gap:10px;margin:12px 0;color:var(--muted);font-size:11px;font-weight:800}
      #view-community #${PANEL_ID} .ss-locked{opacity:.55}
      @media(max-width:650px){#view-community #${PANEL_ID} .ss-grid{grid-template-columns:1fr}#view-community #${PANEL_ID} .ss-shell{padding:10px;border-radius:17px}#view-community #${PANEL_ID} .ss-box{padding:13px}}
      @media(prefers-reduced-motion:reduce){#view-community #${PANEL_ID} *{animation:none!important;transition:none!important}}
    `;
    document.head.appendChild(style);
  }

  function render(panel) {
    const item = cases[activeCase];
    const isSolved = solved.has(activeCase);
    panel.innerHTML = `
      <div class="ss-shell">
        <header class="ss-hero">
          <span class="ss-kicker">A PRIVATE CIRCLE OF CURIOUS MINDS</span>
          <h2>🕯️ The Secret Society</h2>
          <p>Every mystery leaves a trace. Read the case, examine the evidence, compare the stories, and make your accusation. Nothing here touches your account progress.</p>
        </header>
        <div class="ss-casebar" role="group" aria-label="Case files">
          ${cases.map((c,i)=>`<button class="ss-case-tab" type="button" data-case="${i}" aria-current="${i===activeCase}" ${i>0&&!solved.has(i-1)?"disabled":""}>CASE 0${i+1} ${i>0&&!solved.has(i-1)?"🔒":""}</button>`).join("")}
        </div>
        <div class="ss-brief">
          <span class="ss-kicker">${item.location}</span>
          <h3>${item.title}</h3>
          <p><strong>${item.subtitle}</strong></p>
          <p>${item.briefing}</p>
        </div>
        <div class="ss-progress"><span>Evidence examined: ${revealed.size} / 3</span><span>${solved.size} / 3 cases solved</span></div>
        <div class="ss-grid">
          <section class="ss-box">
            <h3>🗂️ Evidence board</h3>
            <p>Open each evidence envelope. Look for facts that support or rule out a theory.</p>
            <div class="ss-clues">
              ${item.clues.map((clue,i)=>`<button type="button" class="ss-clue" data-clue="${i}" aria-expanded="${revealed.has(i)}"><strong>▣ ${clue[0]}</strong><span>${revealed.has(i)?clue[1]:"Evidence sealed — tap to examine"}</span></button>`).join("")}
            </div>
            <div class="ss-actions"><button type="button" class="ss-btn alt" data-hint ${usedHint||isSolved?"disabled":""}>Request investigator's hint</button></div>
            <div class="ss-feedback" id="ssHint" aria-live="polite">${usedHint?item.hint:"Your case notes will appear here. Hints are optional."}</div>
          </section>
          <section class="ss-box">
            <h3>👁️ Persons of interest</h3>
            <p>Choose the person you believe is responsible. You need to examine all three clues before making a formal accusation.</p>
            <div class="ss-suspects">
              ${item.suspects.map((s,i)=>`<button type="button" class="ss-suspect" data-suspect="${i}" aria-pressed="false"><span class="ss-avatar">${["🗝️","🕰️","🪶"][i]}</span><span><b>${s.name}</b><small>${s.role} · ${s.detail}</small></span></button>`).join("")}
            </div>
            <div class="ss-actions"><button type="button" class="ss-btn" data-accuse ${isSolved||revealed.size<3?"disabled":""}>Submit accusation</button></div>
            <div class="ss-feedback" id="ssVerdict" aria-live="polite">${isSolved?"CASE CLOSED. "+item.explanation:"No accusation filed yet. Gather all evidence before deciding."}</div>
          </section>
        </div>
        <div class="ss-actions"><button type="button" class="ss-btn alt" data-reset>Reset this case</button></div>
      </div>`;
    panel.dataset.selectedSuspect = "";
  }

  function mount() {
    if (mounted) return true;
    const view = document.getElementById("view-community");
    const layout = view?.querySelector(".hangout-layout");
    const grid = view?.querySelector(".lounge-hub-grid");
    const hub = view?.querySelector(".lounge-hub");
    if (!view || !layout || !grid || !hub) return false;
    if (document.getElementById(TILE_ID) || document.getElementById(PANEL_ID)) { mounted=true; return true; }
    addStyles();

    let tile = grid.querySelector('[data-lounge-open="discover"]');
    if (!tile) {
      tile = document.createElement("button");
      grid.appendChild(tile);
    }
    tile.removeAttribute("data-lounge-open");
    tile.id = TILE_ID;
    tile.type = "button";
    tile.className = "lounge-hub-tile";
    tile.setAttribute("aria-controls", PANEL_ID);
    tile.innerHTML = '<span class="lounge-hub-icon" aria-hidden="true">🕯️</span><span class="lounge-hub-copy"><strong>The Secret Society</strong><small>Investigate cases, uncover evidence, find the truth</small></span><span class="lounge-hub-arrow" aria-hidden="true">↗</span>';

    const panel = document.createElement("section");
    panel.id = PANEL_ID;
    panel.className = "lounge-section";
    panel.dataset.loungePanel = "secret-society";
    panel.hidden = true;
    layout.appendChild(panel);
    render(panel);

    tile.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const welcome = layout.querySelector(".lounge-welcome");
      if (welcome) welcome.hidden = true;
      hub.hidden = true;
      view.querySelectorAll("[data-lounge-panel]").forEach(node => node.hidden = true);
      panel.hidden = false;
      const back = view.querySelector(".lounge-back-button");
      if (back) back.hidden = false;
      view.dataset.loungeOpen = "secret-society";
      history.pushState({view:"community",lounge:"secret-society"},"","#community/secret-society");
      window.scrollTo({top:0,behavior:"instant"});
    });

    view.querySelector(".lounge-back-button")?.addEventListener("click", () => { panel.hidden = true; window.__btShowLoungeHub?.(true); });

    panel.addEventListener("click", event => {
      const caseButton = event.target.closest("[data-case]");
      if (caseButton && !caseButton.disabled) {
        activeCase = Number(caseButton.dataset.case);
        revealed = new Set(); usedHint = false; render(panel); return;
      }
      const clueButton = event.target.closest("[data-clue]");
      if (clueButton) {
        const index = Number(clueButton.dataset.clue);
        revealed.add(index);
        render(panel);
        return;
      }
      if (event.target.closest("[data-hint]")) {
        usedHint = true;
        const hint = $(panel,"#ssHint");
        if (hint) hint.textContent = cases[activeCase].hint;
        const button = event.target.closest("[data-hint]");
        if (button) button.disabled = true;
        return;
      }
      const suspectButton = event.target.closest("[data-suspect]");
      if (suspectButton) {
        panel.dataset.selectedSuspect = suspectButton.dataset.suspect;
        panel.querySelectorAll("[data-suspect]").forEach(button => button.setAttribute("aria-pressed",String(button===suspectButton)));
        return;
      }
      if (event.target.closest("[data-accuse]")) {
        if (revealed.size < 3) return;
        const choice = Number(panel.dataset.selectedSuspect);
        const verdict = $(panel,"#ssVerdict");
        if (!Number.isInteger(choice)) {
          verdict.textContent = "Choose a person of interest before submitting your accusation.";
          return;
        }
        if (choice === cases[activeCase].answer) {
          solved.add(activeCase);
          verdict.textContent = "CASE SOLVED. "+cases[activeCase].explanation;
          render(panel);
        } else {
          verdict.textContent = "The evidence does not support that accusation. Revisit the clues and try again.";
        }
        return;
      }
      if (event.target.closest("[data-reset]")) {
        revealed = new Set(); usedHint = false; render(panel);
      }
    });

    mounted = true;
    return true;
  }

  function start() {
    if (mount()) return;
    const observer = new MutationObserver(() => { if (mount()) observer.disconnect(); });
    observer.observe(document.documentElement,{childList:true,subtree:true});
    window.setTimeout(()=>observer.disconnect(),30000);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();