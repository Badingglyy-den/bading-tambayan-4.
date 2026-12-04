
(() => {
  "use strict";

  // Install the Inbox tap listener before any feature initialization runs.
  // The handler resolves its dependencies only when the user taps, after the
  // rest of this script has had a chance to finish initializing.
  window.addEventListener("click", function (event) {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    const launcher = target?.closest("#btDmLauncher");
    if (!launcher) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    try {
      ensureDmDock();
      const panel = document.getElementById("btDmPanel");
      if (!panel) throw new Error("Inbox panel could not be created.");
      panel.hidden = !panel.hidden;
      launcher.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
      if (!panel.hidden) {
        if (currentUser && !currentUser.is_anonymous) {
          loadDmDirectory().catch(error => {
            console.error("[BT INBOX] Could not load inbox:", error);
            const list = document.getElementById("btDmList");
            if (list) list.textContent = error?.message || "Couldn't load your inbox. Please try again.";
          });
        } else {
          const list = document.getElementById("btDmList");
          if (list) list.innerHTML = '<p style="padding:12px;color:#c6b5d7">Please log in to view your private messages.</p>';
        }
      }
    } catch (error) {
      console.error("[BT INBOX] Launcher failed:", error);
      const list = document.getElementById("btDmList");
      if (list) list.textContent = error?.message || "The inbox could not open.";
    }
  }, true);

  const SUPABASE_URL = "https://lieisalrqexbqvgjwekv.supabase.co";
  const SUPABASE_KEY = "sb_publishable_sDPQI0S05ykOaMye6_CrzA_zMOskR0P";

  const style = document.createElement("style");
  style.textContent = `
    #onlineTambayan { margin: 28px 0 42px; }
    #onlineTambayan .online-panel {
      background: var(--panel, #21183b);
      border: 1px solid rgba(190,160,255,.22);
      border-radius: 22px;
      padding: 22px;
      color: var(--text, #fff);
    }
    #onlineTambayan h3 { margin: 0 0 8px; }
    #onlineTambayan p { line-height: 1.55; }
    #onlineTambayan .online-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit,minmax(220px,1fr));
      gap: 12px;
      margin: 16px 0;
    }
    #onlineTambayan input, #onlineTambayan button { font: inherit; }
    #onlineTambayan input {
      width: 100%; box-sizing: border-box; border-radius: 12px;
      border: 1px solid rgba(190,160,255,.3); padding: 12px;
      background: rgba(255,255,255,.07); color: inherit; margin: 5px 0;
    }
    #onlineTambayan button {
      cursor: pointer; border: 0; border-radius: 12px;
      padding: 11px 15px; margin: 5px 5px 5px 0;
      background: #a98bff; color: #1b1231; font-weight: 700;
    }
    #onlineTambayan button:disabled { opacity: .5; cursor: not-allowed; }
    #onlineTambayan .online-muted { opacity: .75; font-size: .92rem; }
    #onlineTambayan .online-status {
      min-height: 1.4em; color: #cbbaff; font-size: .92rem;
    }
    #onlineTambayan .online-room-list {
      display: grid; gap: 8px; margin: 12px 0 18px;
    }
    #onlineTambayan .online-room-card {
      display: flex; align-items: center; justify-content: space-between;
      gap: 10px; width: 100%; text-align: left; margin: 0;
      background: rgba(255,255,255,.06); color: inherit;
      border: 1px solid rgba(190,160,255,.2);
    }
    #onlineTambayan .online-room-card.active {
      border-color: #a98bff; background: rgba(169,139,255,.16);
    }
    #onlineTambayan .online-room-card span { display: block; }
    #onlineTambayan .online-room-card small { opacity: .7; font-weight: 400; }
    #onlineTambayan .online-room {
      display: none; margin-top: 18px;
      border-top: 1px solid rgba(190,160,255,.2); padding-top: 18px;
    }
    #onlineTambayan .online-room-top {
      display: flex; flex-wrap: wrap; align-items: center;
      justify-content: space-between; gap: 10px;
    }
    #onlineTambayan .online-room-actions {
      display: flex; flex-wrap: wrap; gap: 6px;
    }
    #onlineTambayan .online-danger-button {
      background: #7f354e; color: #fff;
      border: 1px solid rgba(255,180,200,.35);
    }
    #onlineTambayan .online-code {
      font-size: 1.2rem; letter-spacing: .18em;
      font-weight: 800; color: #d9c9ff;
    }
    #onlineTambayan .online-columns {
      display: grid; grid-template-columns: minmax(0,2fr) minmax(180px,1fr);
      gap: 14px; margin-top: 14px;
    }
    #onlineTambayan .online-box {
      border: 1px solid rgba(190,160,255,.2);
      border-radius: 16px; padding: 14px; min-width: 0;
    }
    #onlineTambayan .online-messages {
      height: 270px; overflow: auto; display: flex;
      flex-direction: column; gap: 9px; padding: 5px 0;
    }
    #onlineTambayan .online-message {
      background: rgba(255,255,255,.07); padding: 9px 11px;
      border-radius: 12px; overflow-wrap: anywhere;
    }
    #onlineTambayan .online-message small {
      display: block; opacity: .85; margin-bottom: 5px;
    }
    #onlineTambayan .online-message strong { color: #d9c9ff; }
    #onlineTambayan .online-message-receipt {
      display: block; text-align: right; margin-top: 5px;
      color: #cbbaff; font-size: .78rem; opacity: .9;
    }
    #onlineTambayan .online-members {
      display: flex; flex-direction: column; gap: 8px;
    }
    #onlineTambayan .online-member {
      padding: 8px; border-radius: 10px;
      background: rgba(255,255,255,.06);
    }
    #onlineTambayan .online-compose {
      display: flex; gap: 6px; align-items: center;
    }
    #onlineTambayan .online-compose input { flex: 1; }
    #onlineTambayan .online-reactions button { font-size: 1.15rem; padding: 7px 10px; }
    #onlineTambayan .online-typing {
      min-height: 22px; font-size: .86rem; color: #cbbaff;
      font-style: italic; margin: 3px 0 8px;
    }
    .online-photo-button {
  cursor: pointer;
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  box-sizing: border-box;
  padding: 8px;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 11px;
  background: #bd8cff;
  color: #241532;
  border: 1px solid rgba(255,255,255,.22);
}

.online-chat-photo {
  display: block;
  max-width: 220px;
  max-height: 220px;
  width: auto;
  height: auto;
  object-fit: cover;
  border-radius: 12px;
  margin-top: 6px;
  cursor: zoom-in;
}

    /* ONLINE TAMBAYAN — VISUAL REFRESH */

    #onlineTambayan {
      margin: 34px 0 48px;
    }

    #onlineTambayan .section-heading {
      margin-bottom: 16px;
    }

    #onlineTambayan .online-panel {
      background:
        radial-gradient(ellipse at top left, rgba(151,105,255,.16), transparent 48%),
        linear-gradient(145deg, #211735, #171126);
      border: 1px solid rgba(194,158,255,.28);
      border-radius: 25px;
      padding: 24px;
      box-shadow: 0 18px 45px rgba(0,0,0,.2);
    }

    #onlineTambayan .online-grid > div,
    #onlineTambayan .online-box {
      background: rgba(255,255,255,.035);
      border: 1px solid rgba(194,158,255,.17);
      border-radius: 19px;
      padding: 17px;
      min-width: 0;
    }

    #onlineTambayan h3 {
      color: #eadcff;
      letter-spacing: .01em;
    }

    #onlineTambayan label {
      display: block;
      margin-top: 10px;
      color: #cbb9e9;
      font-size: .88rem;
      font-weight: 700;
    }

    #onlineTambayan input {
      min-height: 46px;
      border-radius: 13px;
      border: 1px solid rgba(194,158,255,.25);
      background: rgba(12,8,25,.55);
      color: #fff;
      padding: 12px 14px;
      outline: none;
    }

    #onlineTambayan input:focus {
      border-color: #c6a5ff;
      box-shadow: 0 0 0 3px rgba(169,139,255,.13);
    }

    #onlineTambayan input::placeholder {
      color: #9385aa;
    }

    #onlineTambayan button {
      min-height: 42px;
      border-radius: 13px;
      background: linear-gradient(135deg, #c3a2ff, #9872ed);
      color: #211432;
      box-shadow: 0 5px 16px rgba(137,96,220,.18);
      transition: transform .18s ease, filter .18s ease;
    }

    #onlineTambayan button:hover {
      filter: brightness(1.09);
      transform: translateY(-1px);
    }

    #onlineTambayan button:active {
      transform: scale(.97);
    }

    #onlineTambayan .online-status {
      padding: 11px 14px;
      border-radius: 12px;
      background: rgba(169,139,255,.09);
      border: 1px solid rgba(194,158,255,.15);
    }

    #onlineTambayan .online-room-card {
      min-height: 62px;
      padding: 13px 15px;
      border-radius: 14px;
      background: rgba(255,255,255,.045);
      border: 1px solid rgba(194,158,255,.17);
    }

    #onlineTambayan .online-room-card.active {
      background: rgba(169,139,255,.16);
      border-color: #b99aff;
      box-shadow: 0 0 18px rgba(169,139,255,.12);
    }

    #onlineTambayan .online-room {
      border-top: 1px solid rgba(194,158,255,.2);
      margin-top: 22px;
      padding-top: 22px;
    }

    #onlineTambayan .online-code {
      display: inline-block;
      margin-top: 5px;
      padding: 8px 13px;
      border-radius: 10px;
      background: rgba(169,139,255,.13);
      border: 1px dashed rgba(194,158,255,.4);
      letter-spacing: .22em;
    }

    #onlineTambayan .online-columns {
      gap: 16px;
    }

    #onlineTambayan .online-messages {
      height: 320px;
      padding: 12px;
      border-radius: 14px;
      background: rgba(9,6,19,.35);
      border: 1px solid rgba(194,158,255,.12);
    }

    #onlineTambayan .online-message {
      max-width: 90%;
      padding: 12px 14px;
      border-radius: 15px;
      background: rgba(169,139,255,.12);
      border: 1px solid rgba(194,158,255,.12);
      line-height: 1.5;
    }

    #onlineTambayan .online-message strong {
      color: #e0caff;
    }

    #onlineTambayan .online-message-receipt {
      color: #cbb2ff;
    }

    #onlineTambayan .online-member {
      padding: 11px 13px;
      border: 1px solid rgba(194,158,255,.12);
      border-radius: 12px;
      background: rgba(169,139,255,.08);
    }

    #onlineTambayan .online-compose {
      gap: 9px;
      margin-top: 10px;
    }

    #onlineTambayan .online-compose input {
      margin: 0;
      min-width: 0;
    }

    #onlineTambayan .online-compose button {
      flex-shrink: 0;
      margin: 0;
    }

    #onlineTambayan .online-reactions {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-top: 10px;
    }

    #onlineTambayan .online-reactions button {
      min-width: 43px;
      margin: 0;
      background: rgba(169,139,255,.13);
      color: #f0e5ff;
      border: 1px solid rgba(194,158,255,.2);
      box-shadow: none;
    }

    #onlineTambayan .online-danger-button {
      background: linear-gradient(135deg, #a94f70, #78334f);
      color: #fff;
    }

    @media(max-width:620px) {
      #onlineTambayan {
        margin: 24px 0 35px;
      }

      #onlineTambayan .online-panel {
        padding: 13px;
        border-radius: 19px;
      }

      #onlineTambayan .online-grid {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-grid > div,
      #onlineTambayan .online-box {
        padding: 13px;
      }

      #onlineTambayan .online-columns {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-messages {
        height: 280px;
      }

      #onlineTambayan .online-room-top {
        align-items: flex-start;
      }

      #onlineTambayan .online-room-actions {
        width: 100%;
      }

      #onlineTambayan .online-room-actions button {
        flex: 1;
      }

      #onlineTambayan .online-message {
        max-width: 96%;
      }
    }

    @media(prefers-reduced-motion: reduce) {
      #onlineTambayan button {
        transition: none;
      }
    }
  `;
  document.head.appendChild(style);
  
  // ONLINE TAMBAYAN — CHATROOM REDESIGN
  const layoutStyle = document.createElement("style");
  layoutStyle.textContent = `
    #onlineTambayan {
      margin: 30px 0 45px;
    }

    #onlineTambayan .section-heading {
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    #onlineTambayan .online-panel {
      padding: 20px;
      border-radius: 24px;
      background:
        radial-gradient(ellipse at 10% 0%, rgba(174,130,255,.15), transparent 42%),
        linear-gradient(145deg, #211735, #151020);
    }

    /* Compact setup area */
    #onlineTambayan .online-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      margin: 16px 0;
    }

    #onlineTambayan .online-grid > div {
      padding: 16px;
      border-radius: 17px;
      background: rgba(255,255,255,.045);
      border: 1px solid rgba(194,158,255,.16);
    }

    #onlineTambayan .online-grid h3 {
      font-size: 1rem;
      margin-bottom: 10px;
    }

    #onlineTambayan .online-grid button {
      width: 100%;
      margin: 7px 0 0;
    }

    /* Status and room list */
    #onlineTambayan .online-status {
      margin: 12px 0;
      font-size: .88rem;
    }

    #onlineTambayan #onlineMyRoomsBox {
      margin-top: 14px;
      padding: 17px;
      background: rgba(255,255,255,.035);
    }

    #onlineTambayan #onlineMyRoomsBox h3 {
      margin-bottom: 4px;
    }

    #onlineTambayan .online-room-list {
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 9px;
    }

    #onlineTambayan .online-room-card {
      min-width: 0;
      min-height: 64px;
      padding: 12px;
      overflow-wrap: anywhere;
    }

    #onlineTambayan .online-room-card span {
      min-width: 0;
    }

    /* Active room */
    #onlineTambayan .online-room {
      margin-top: 18px;
      padding-top: 18px;
    }

    #onlineTambayan .online-room-top {
      padding: 15px;
      border: 1px solid rgba(194,158,255,.18);
      border-radius: 17px;
      background: rgba(169,139,255,.07);
    }

    #onlineTambayan .online-room-top h3 {
      font-size: 1.2rem;
      margin: 3px 0 8px;
    }

    #onlineTambayan .online-columns {
      grid-template-columns: minmax(0, 1fr) 220px;
      align-items: start;
      gap: 13px;
    }

    #onlineTambayan .online-columns > .online-box {
      padding: 15px;
      border-radius: 18px;
      background: rgba(255,255,255,.035);
    }

    #onlineTambayan .online-columns > .online-box:first-child {
      min-width: 0;
    }

    #onlineTambayan .online-messages {
      height: 360px;
      padding: 13px;
      gap: 11px;
      border-radius: 15px;
      background: rgba(8,5,18,.42);
    }

    #onlineTambayan .online-message {
      width: fit-content;
      max-width: 88%;
      border-radius: 15px 15px 15px 5px;
    }

    #onlineTambayan .online-compose {
      margin-top: 12px;
    }

    #onlineTambayan .online-compose input {
      min-height: 48px;
    }

    #onlineTambayan .online-compose button {
      min-width: 70px;
      min-height: 48px;
    }

    #onlineTambayan .online-members {
      gap: 9px;
    }

    #onlineTambayan .online-member {
      overflow-wrap: anywhere;
    }

    #onlineTambayan .online-reactions {
      padding-top: 3px;
    }

    /* Phone layout */
    @media (max-width: 620px) {
      #onlineTambayan {
        margin: 22px 0 32px;
      }

      #onlineTambayan .online-panel {
        padding: 12px;
        border-radius: 19px;
      }

      #onlineTambayan .online-grid {
        grid-template-columns: 1fr;
        gap: 10px;
      }

      #onlineTambayan .online-grid > div {
        padding: 14px;
      }

      #onlineTambayan #onlineMyRoomsBox {
        padding: 13px;
      }

      #onlineTambayan .online-room-list {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-room-top {
        padding: 13px;
      }

      #onlineTambayan .online-room-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 7px;
      }

      #onlineTambayan .online-room-actions button {
        min-width: 0;
        margin: 0;
        padding: 10px 7px;
        font-size: .82rem;
      }

      #onlineTambayan .online-columns {
        grid-template-columns: 1fr;
        gap: 10px;
      }

      #onlineTambayan .online-columns > .online-box {
        padding: 12px;
      }

      #onlineTambayan .online-messages {
        height: 310px;
      }

      #onlineTambayan .online-message {
        max-width: 94%;
      }

      #onlineTambayan .online-compose {
        gap: 6px;
      }

      #onlineTambayan .online-compose button {
        min-width: 62px;
        padding: 9px;
      }

      #onlineTambayan .online-reactions {
        gap: 6px;
      }
    }

    @media (max-width: 360px) {
      #onlineTambayan .online-room-actions {
        grid-template-columns: 1fr;
      }
    }
  `;
  document.head.appendChild(layoutStyle);
  
  // ONLINE TAMBAYAN — SEPARATE SECTION CARDS
  const sectionStyle = document.createElement("style");
  sectionStyle.textContent = `
    #onlineTambayan .online-panel {
      padding: 0;
      background: transparent;
      border: 0;
      box-shadow: none;
    }

    #onlineTambayan .online-panel > .online-muted:first-child {
      padding: 15px 18px;
      margin-bottom: 16px;
      border-radius: 16px;
      background: rgba(169,139,255,.09);
      border: 1px solid rgba(194,158,255,.17);
    }

    #onlineTambayan .online-grid {
      margin: 0 0 16px;
      padding: 16px;
      border-radius: 21px;
      background: linear-gradient(145deg, #211735, #171122);
      border: 1px solid rgba(194,158,255,.2);
    }

    #onlineTambayan .online-status {
      padding: 12px 15px;
      border-radius: 13px;
      background: rgba(169,139,255,.08);
      border: 1px solid rgba(194,158,255,.14);
    }

    #onlineTambayan #onlineMyRoomsBox {
      margin: 16px 0;
      padding: 18px;
      border-radius: 21px;
      background: linear-gradient(145deg, #211735, #171122);
      border: 1px solid rgba(194,158,255,.2);
    }

    #onlineTambayan .online-room {
      margin-top: 18px;
      padding: 18px;
      border-radius: 22px;
      background: linear-gradient(145deg, #211735, #171122);
      border: 1px solid rgba(194,158,255,.22);
    }

    #onlineTambayan .online-room-top {
      margin-bottom: 14px;
    }

    #onlineTambayan .online-columns > .online-box {
      background: rgba(10,7,20,.45);
      border: 1px solid rgba(194,158,255,.14);
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-grid {
        padding: 12px;
      }

      #onlineTambayan #onlineMyRoomsBox {
        padding: 14px;
      }

      #onlineTambayan .online-room {
        padding: 12px;
      }
    }
  `;
  document.head.appendChild(sectionStyle);
  
  // ONLINE TAMBAYAN — CHAT BUBBLE POLISH
  const chatStyle = document.createElement("style");
  chatStyle.textContent = `
    #onlineTambayan .online-messages {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 13px;
      scroll-behavior: smooth;
    }

    #onlineTambayan .online-message {
      width: fit-content;
      max-width: 82%;
      padding: 12px 15px;
      border-radius: 17px 17px 17px 5px;
      background: rgba(169,139,255,.13);
      border: 1px solid rgba(194,158,255,.2);
      box-shadow: 0 3px 12px rgba(0,0,0,.12);
    }

    #onlineTambayan .online-message.is-mine {
      align-self: flex-end;
      border-radius: 17px 17px 5px 17px;
      background: linear-gradient(135deg, #7655ae, #594080);
      border-color: rgba(220,195,255,.28);
    }

    #onlineTambayan .online-message.is-other {
      align-self: flex-start;
    }

    #onlineTambayan .online-message small {
      font-size: .78rem;
      opacity: .85;
    }

    #onlineTambayan .online-message-receipt {
      font-size: .72rem;
      opacity: .85;
    }

    #onlineTambayan .online-members {
      gap: 10px;
    }

    #onlineTambayan .online-member {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 11px 13px;
      border-radius: 13px;
      background: rgba(169,139,255,.1);
      border: 1px solid rgba(194,158,255,.16);
    }

    #onlineTambayan .online-member small {
      margin-left: auto;
      opacity: .7;
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-message {
        max-width: 91%;
      }
    }
  `;
  document.head.appendChild(chatStyle);
  
  // ONLINE TAMBAYAN — MESSAGE COMPOSER POLISH
  const composerStyle = document.createElement("style");
  composerStyle.textContent = `
    #onlineTambayan .online-compose {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 14px;
      padding: 7px;
      border-radius: 17px;
      background: rgba(169,139,255,.09);
      border: 1px solid rgba(194,158,255,.2);
    }

    #onlineTambayan .online-compose input {
      flex: 1;
      min-width: 0;
      min-height: 46px;
      margin: 0;
      padding: 11px 14px;
      border: 0;
      border-radius: 12px;
      background: transparent;
      box-shadow: none;
    }

    #onlineTambayan .online-compose input:focus {
      border: 0;
      box-shadow: none;
      outline: 2px solid rgba(194,158,255,.3);
    }

    #onlineTambayan .online-compose button {
      flex-shrink: 0;
      min-width: 76px;
      min-height: 44px;
      margin: 0;
      border-radius: 12px;
      background: linear-gradient(135deg, #d2b5ff, #a17bea);
      color: #211432;
      font-weight: 800;
    }

    #onlineTambayan .online-reactions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 13px;
    }

    #onlineTambayan .online-reactions button {
      min-width: 43px;
      min-height: 40px;
      margin: 0;
      padding: 7px 11px;
      border-radius: 13px;
      background: rgba(169,139,255,.1);
      border: 1px solid rgba(194,158,255,.2);
      box-shadow: none;
      font-size: 1.15rem;
      transition: background .18s ease, transform .18s ease;
    }

    #onlineTambayan .online-reactions button:hover {
      background: rgba(169,139,255,.25);
      transform: translateY(-2px);
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-compose {
        gap: 6px;
        padding: 5px;
      }

      #onlineTambayan .online-compose button {
        min-width: 62px;
        padding: 9px;
      }

      #onlineTambayan .online-reactions {
        gap: 6px;
      }
    }
  `;
  document.head.appendChild(composerStyle);
  
  // ONLINE TAMBAYAN — STRONGER COMPOSER DESIGN
  const composerHighlightStyle = document.createElement("style");
  composerHighlightStyle.textContent = `
    #onlineTambayan .online-compose {
      margin-top: 18px;
      padding: 10px;
      border-radius: 19px;
      background: rgba(169,139,255,.19);
      border: 1px solid rgba(205,177,255,.42);
      box-shadow: 0 0 18px rgba(169,139,255,.09);
    }

    #onlineTambayan .online-compose input {
      min-height: 48px;
      background: rgba(255,255,255,.09);
      border: 1px solid rgba(220,200,255,.25);
      border-radius: 13px;
      color: #fff;
    }

    #onlineTambayan .online-compose input:focus {
      border: 1px solid #d7baff;
      box-shadow: 0 0 0 3px rgba(190,150,255,.18);
    }

    #onlineTambayan .online-compose button {
      min-width: 82px;
      background: linear-gradient(135deg, #e0caff, #b18aff);
      color: #24143d;
      box-shadow: 0 4px 14px rgba(177,138,255,.3);
      font-weight: 800;
    }

    #onlineTambayan .online-compose button:hover {
      filter: brightness(1.12);
      box-shadow: 0 5px 18px rgba(177,138,255,.4);
    }

    #onlineTambayan .online-reactions {
      padding-top: 14px;
      border-top: 1px solid rgba(194,158,255,.2);
    }

    #onlineTambayan .online-reactions button {
      min-width: 46px;
      min-height: 43px;
      background: rgba(169,139,255,.17);
      border: 1px solid rgba(205,177,255,.3);
      box-shadow: 0 3px 9px rgba(0,0,0,.12);
    }

    #onlineTambayan .online-reactions button:active {
      transform: scale(.92);
      background: rgba(190,150,255,.35);
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-compose {
        padding: 7px;
      }

      #onlineTambayan .online-compose button {
        min-width: 68px;
      }
    }
  `;
  document.head.appendChild(composerHighlightStyle);
  
  // ONLINE TAMBAYAN — ROOM LIST & HEADER POLISH
  const roomPolishStyle = document.createElement("style");
  roomPolishStyle.textContent = `
    /* My Chatrooms */
    #onlineTambayan #onlineMyRoomsBox h3 {
      color: #eadcff;
      font-size: 1.12rem;
      margin-bottom: 6px;
    }

    #onlineTambayan #onlineMyRoomsBox > .online-muted {
      display: block;
      line-height: 1.5;
      margin-bottom: 14px;
    }

    #onlineTambayan .online-room-list {
      gap: 10px;
    }

    #onlineTambayan .online-room-card {
      min-height: 72px;
      padding: 14px 16px;
      border-radius: 16px;
      background: linear-gradient(135deg, rgba(169,139,255,.12), rgba(255,255,255,.035));
      border: 1px solid rgba(194,158,255,.2);
      transition: background .2s ease, border-color .2s ease, transform .2s ease;
    }

    #onlineTambayan .online-room-card span:first-child {
      line-height: 1.5;
    }

    #onlineTambayan .online-room-card strong {
      color: #f0e5ff;
      font-size: .98rem;
    }

    #onlineTambayan .online-room-card small {
      display: block;
      margin-top: 4px;
      color: #cbbaff;
      font-size: .78rem;
      letter-spacing: .04em;
    }

    #onlineTambayan .online-room-card.active {
      background: linear-gradient(135deg, rgba(169,139,255,.27), rgba(116,83,170,.18));
      border-color: #c5a7ff;
      box-shadow: 0 0 16px rgba(169,139,255,.13);
    }

    #onlineTambayan .online-room-card:hover {
      transform: translateY(-2px);
      border-color: rgba(205,177,255,.55);
    }

    /* Active room header */
    #onlineTambayan .online-room-top {
      padding: 18px;
      border-radius: 19px;
      background:
        radial-gradient(ellipse at top left, rgba(190,150,255,.2), transparent 65%),
        linear-gradient(135deg, rgba(169,139,255,.13), rgba(255,255,255,.035));
      border: 1px solid rgba(205,177,255,.28);
      gap: 14px;
    }

    #onlineTambayan .online-room-top .online-muted {
      margin: 0 0 5px;
      color: #cbbaff;
      font-size: .76rem;
      font-weight: 800;
      letter-spacing: .12em;
    }

    #onlineTambayan .online-room-top h3 {
      color: #f1e5ff;
      font-size: 1.3rem;
      overflow-wrap: anywhere;
    }

    #onlineTambayan .online-code {
      margin-top: 8px;
      padding: 8px 13px;
      border-radius: 11px;
      background: rgba(10,7,20,.4);
      border: 1px dashed rgba(205,177,255,.4);
      color: #e0caff;
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-room-card {
        min-height: 68px;
        padding: 12px 13px;
      }

      #onlineTambayan .online-room-top {
        padding: 14px;
      }

      #onlineTambayan .online-room-top h3 {
        font-size: 1.15rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      #onlineTambayan .online-room-card {
        transition: none;
      }
    }
  `;
  document.head.appendChild(roomPolishStyle);
  
  // ONLINE TAMBAYAN — FINAL RESPONSIVE POLISH
  const responsiveStyle = document.createElement("style");
  responsiveStyle.textContent = `
    #onlineTambayan,
    #onlineTambayan * {
      box-sizing: border-box;
    }

    #onlineTambayan .online-columns,
    #onlineTambayan .online-box {
      min-width: 0;
    }

    /* Tablet layout */
    @media (max-width: 820px) {
      #onlineTambayan .online-columns {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-members {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      }
    }

    /* Phone layout */
    @media (max-width: 620px) {
      #onlineTambayan .online-messages {
        height: 300px;
        padding: 10px;
      }

      #onlineTambayan .online-compose {
        width: 100%;
        gap: 7px;
      }

      #onlineTambayan .online-compose input {
        font-size: 16px;
        min-width: 0;
      }

      #onlineTambayan .online-compose button {
        min-width: 65px;
        padding-left: 10px;
        padding-right: 10px;
      }

      #onlineTambayan .online-members {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      #onlineTambayan .online-member {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      #onlineTambayan .online-reactions button {
        min-width: 42px;
      }
    }

    /* Very narrow phones */
    @media (max-width: 380px) {
      #onlineTambayan .online-members {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-compose {
        gap: 5px;
        padding: 6px;
      }

      #onlineTambayan .online-compose button {
        min-width: 58px;
        font-size: .82rem;
      }
    }
  `;
  document.head.appendChild(responsiveStyle);
    // ONLINE TAMBAYAN — NOTIFICATION CONTROL
  const notificationStyle = document.createElement("style");
  notificationStyle.textContent = `
    #onlineTambayan .online-notification-settings {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin: 10px 0 18px;
      padding: 12px 15px;
      border-radius: 14px;
      background: rgba(169,139,255,.08);
      border: 1px solid rgba(194,158,255,.18);
    }

    #onlineTambayan .online-notification-settings button {
      margin: 0;
    }

    #onlineTambayan #onlineNotificationStatus {
      color: #cbbaff;
      font-size: .85rem;
    }

    @media (max-width: 480px) {
      #onlineTambayan .online-notification-settings {
        align-items: flex-start;
        flex-direction: column;
      }
    }
  `;
  document.head.appendChild(notificationStyle);


  // ONLINE TAMBAYAN — WIDE DESKTOP LAYOUT
  const desktopChatStyle = document.createElement("style");
  desktopChatStyle.textContent = `
    @media (min-width: 1000px) {
      #onlineTambayan {
        width: 100%;
        max-width: none;
        margin: 30px auto 44px;
      }

      #onlineTambayan .online-panel {
        width: 100%;
        max-width: none;
      }

      #onlineTambayan .online-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px;
      }

      #onlineTambayan .online-room {
        width: 100%;
        padding: 26px;
      }

      #onlineTambayan .online-room-top {
        padding: 24px;
      }

      #onlineTambayan .online-columns {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(280px, 340px);
        gap: 22px;
        align-items: stretch;
      }

      #onlineTambayan .online-columns > .online-box {
        min-width: 0;
        padding: 24px;
      }

      #onlineTambayan .online-messages {
        height: clamp(480px, 62vh, 760px);
        padding: 20px;
        gap: 16px;
      }

      #onlineTambayan .online-message {
        max-width: min(76%, 780px);
        padding: 15px 19px;
        font-size: 1rem;
        line-height: 1.6;
      }

      #onlineTambayan .online-message small {
        font-size: .82rem;
      }

      #onlineTambayan .online-compose {
        gap: 12px;
        padding: 12px;
      }

      #onlineTambayan .online-compose input {
        min-height: 56px;
        font-size: 1rem;
      }

      #onlineTambayan .online-compose button {
        min-width: 100px;
        min-height: 52px;
        font-size: 1rem;
      }

      #onlineTambayan .online-reactions button {
        min-width: 48px;
        min-height: 46px;
      }
    }

    @media (min-width: 1500px) {
      #onlineTambayan .online-columns {
        grid-template-columns: minmax(0, 1fr) 380px;
        gap: 26px;
      }

      #onlineTambayan .online-messages {
        height: min(68vh, 820px);
      }
    }
  `;
  document.head.appendChild(desktopChatStyle);

  const section = document.createElement("section");
  section.id = "onlineTambayan";
  section.innerHTML = `
    <div class="section-heading">
      <div>
        <p class="eyebrow">WORLD 06 · REAL-TIME ONLINE</p>
        <h2>Online Tambayan</h2>
      </div>
      <span class="section-note">Meet your fellow tambays</span>
    </div>
    <div class="online-panel">
      <p class="online-muted">Create a private room, share its six-character code, and chat live with friends.</p>
      <div class="online-grid">
        <div>
          <h3>🪩 Your online profile</h3>
          <label for="onlineName">Nickname</label>
          <input id="onlineName" maxlength="24" placeholder="Your tambayan nickname">
          <label for="onlineAvatar">Avatar (emoji)</label>
          <input id="onlineAvatar" maxlength="8" value="💜">
          <button id="onlineSaveProfile">Save profile</button>
        </div>
        <div>
          <h3>✨ Create a room</h3>
          <input id="onlineRoomName" maxlength="40" placeholder="Give your room a name">
          <button id="onlineCreateRoom">Create private room</button>
          <h3 style="margin-top:14px">🔑 Join with a code</h3>
          <input id="onlineJoinCode" maxlength="6" placeholder="Six-character code">
          <button id="onlineJoinRoom">Join room</button>
        </div>
      </div>
            <div class="online-box" id="onlineAccountBox">
  <h3>💜 My Tambayan Account</h3>
  <p class="online-muted">Your account is connected to Bading Tambayan.</p>

  <p class="online-muted">Signed in as:</p>
  <strong id="onlineAccountEmailDisplay">Loading account...</strong>

  <button type="button" id="onlineManageAccount">
    Manage account & security
  </button>

  <p class="online-muted">
    Manage your login details or log out securely.
  </p>
</div>
      <p class="online-status" id="onlineStatus" role="status" aria-live="polite">Connecting to the online tambayan…</p>
      <div class="online-notification-settings">
  <button type="button" id="onlineNotificationButton">
    🔔 Enable notifications
  </button>
  <span id="onlineNotificationStatus" role="status">
    Get alerts when new messages arrive
  </span>
</div>
      <div class="online-box" id="onlineMyRoomsBox">
        <h3>🗂️ My Chatrooms</h3>
        <p class="online-muted">Your joined rooms are saved here. Choose one to switch conversations.</p>
        <div class="online-room-list" id="onlineRoomList"><span class="online-muted">Loading your rooms…</span></div>
      </div>
      <div class="online-room" id="onlineRoom">
        <div class="online-room-top">
          <div>
            <p class="online-muted">YOU'RE IN</p>
            <h3 id="onlineRoomTitle">Room</h3>
            <div class="online-code" id="onlineRoomCode"></div>
          </div>
          <div class="online-room-actions">
            <button type="button" id="onlineRoomMaximize" aria-label="Maximize chatroom" title="Maximize chatroom">⛶ Maximize</button><button type="button" data-open-media-album="room" title="Open shared media album">▦ Media</button><button type="button" id="onlineLeaveRoom">Back to room list</button>
            <button type="button" id="onlineLeaveMembership" class="online-danger-button">Leave chatroom</button>
          </div>
        </div>
        <div class="online-columns">
          <div class="online-box">
            <h3>💬 Live chat</h3>
            <p id="onlineOlderMessagesStatus" class="online-muted" style="display:none;text-align:center;margin:8px 0;">
  Loading older messages...
</p>
<div class="online-messages" id="onlineMessages" aria-live="polite"></div>
            <p class="online-typing" id="onlineTypingIndicator" aria-live="polite"></p>
            <div id="onlineReplyComposer" class="online-reply-composer" hidden></div>
            <form class="online-compose" id="onlineMessageForm">
  <label for="onlinePhotoInput" class="online-photo-button" title="Send a photo">
    📷
  </label>
  <input
    id="onlinePhotoInput"
    type="file"
    accept="image/jpeg,image/png,image/webp,image/gif"
    hidden
  >
  <input id="onlineMessageInput" maxlength="1000" placeholder="Say something...">
  <button type="button" id="onlineVoiceRecordButton" class="online-voice-record-button" aria-label="Start voice recording" title="Record a voice message">🎙️</button>
  <button type="submit">Send</button>
</form>
<div id="onlineVoiceRecordingStatus" class="online-voice-recording-status" hidden>Recording… tap Stop when you're done.</div>
<div id="onlineVoicePreview" class="online-voice-preview" hidden>
  <audio id="onlineVoicePreviewAudio" controls></audio>
  <div class="online-voice-preview-actions">
    <button type="button" id="onlineVoiceDiscardButton" class="online-voice-discard-button">Discard</button>
    <button type="button" id="onlineVoiceSendButton">Send voice</button>
  </div>
</div>
      
              
            <div class="online-reactions" aria-label="Insert an emoji into your message">
              <button type="button" data-reaction="💜" aria-label="Insert 💜" title="Insert 💜">💜</button>
              <button type="button" data-reaction="❤️" aria-label="Insert ❤️" title="Insert ❤️">❤️</button>
              <button type="button" data-reaction="🩷" aria-label="Insert 🩷" title="Insert 🩷">🩷</button>
              <button type="button" data-reaction="🧡" aria-label="Insert 🧡" title="Insert 🧡">🧡</button>
              <button type="button" data-reaction="💛" aria-label="Insert 💛" title="Insert 💛">💛</button>
              <button type="button" data-reaction="💚" aria-label="Insert 💚" title="Insert 💚">💚</button>
              <button type="button" data-reaction="💙" aria-label="Insert 💙" title="Insert 💙">💙</button>
              <button type="button" data-reaction="🤍" aria-label="Insert 🤍" title="Insert 🤍">🤍</button>
              <button type="button" data-reaction="😂" aria-label="Insert 😂" title="Insert 😂">😂</button>
              <button type="button" data-reaction="😭" aria-label="Insert 😭" title="Insert 😭">😭</button>
              <button type="button" data-reaction="🥹" aria-label="Insert 🥹" title="Insert 🥹">🥹</button>
              <button type="button" data-reaction="😍" aria-label="Insert 😍" title="Insert 😍">😍</button>
              <button type="button" data-reaction="😘" aria-label="Insert 😘" title="Insert 😘">😘</button>
              <button type="button" data-reaction="🫶" aria-label="Insert 🫶" title="Insert 🫶">🫶</button>
              <button type="button" data-reaction="👏" aria-label="Insert 👏" title="Insert 👏">👏</button>
              <button type="button" data-reaction="🙌" aria-label="Insert 🙌" title="Insert 🙌">🙌</button>
              <button type="button" data-reaction="🔥" aria-label="Insert 🔥" title="Insert 🔥">🔥</button>
              <button type="button" data-reaction="💀" aria-label="Insert 💀" title="Insert 💀">💀</button>
              <button type="button" data-reaction="🤡" aria-label="Insert 🤡" title="Insert 🤡">🤡</button>
              <button type="button" data-reaction="🙄" aria-label="Insert 🙄" title="Insert 🙄">🙄</button>
              <button type="button" data-reaction="👀" aria-label="Insert 👀" title="Insert 👀">👀</button>
              <button type="button" data-reaction="😎" aria-label="Insert 😎" title="Insert 😎">😎</button>
              <button type="button" data-reaction="🤔" aria-label="Insert 🤔" title="Insert 🤔">🤔</button>
              <button type="button" data-reaction="😤" aria-label="Insert 😤" title="Insert 😤">😤</button>
              <button type="button" data-reaction="🙏" aria-label="Insert 🙏" title="Insert 🙏">🙏</button>
              <button type="button" data-reaction="💯" aria-label="Insert 💯" title="Insert 💯">💯</button>
              <button type="button" data-reaction="🎉" aria-label="Insert 🎉" title="Insert 🎉">🎉</button>
              <button type="button" data-reaction="🥳" aria-label="Insert 🥳" title="Insert 🥳">🥳</button>
              <button type="button" data-reaction="✨" aria-label="Insert ✨" title="Insert ✨">✨</button>
              <button type="button" data-reaction="🌈" aria-label="Insert 🌈" title="Insert 🌈">🌈</button>
              <button type="button" data-reaction="☕" aria-label="Insert ☕" title="Insert ☕">☕</button>
              <button type="button" data-reaction="🍿" aria-label="Insert 🍿" title="Insert 🍿">🍿</button>
            </div>
          </div>
          <div class="online-box">
            <h3>🟢 Online members</h3>
            <div class="online-members" id="onlineMembers"><span class="online-muted">Waiting for members…</span></div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Place Online Tambayan inside the Lounge instead of after it.
  const anchor = document.querySelector(".hangout-layout");
  if (anchor) {
    anchor.appendChild(section);
  } else {
    document.querySelector("main")?.appendChild(section);
  }

  const $ = id => document.getElementById(id);

  // Tambayan Lounge: turn the account/profile/room areas into four simple views.
  const onlinePanel = section.querySelector(".online-panel");
  const originalGrid = onlinePanel?.querySelector(".online-grid");
  const profileCard = originalGrid?.children[0];
  const createRoomCard = originalGrid?.children[1];
  const accountCard = section.querySelector("#onlineAccountBox");
  const statusLine = section.querySelector("#onlineStatus");
  const notificationArea = section.querySelector(".online-notification-settings");
  const roomsCard = section.querySelector("#onlineMyRoomsBox");
  const activeRoom = section.querySelector("#onlineRoom");

  if (onlinePanel && originalGrid && profileCard && createRoomCard && accountCard && roomsCard && activeRoom) {
    const nav = document.createElement("div");
    nav.className = "online-section-nav";
    nav.setAttribute("aria-label", "Tambayan account and chat sections");
    nav.innerHTML = `
      <button type="button" data-online-view="account">💜 Tambayan Account</button>
      <button type="button" data-online-view="profile">🪩 Your Online Profile</button>
      <button type="button" data-online-view="create">✨ Create a Room</button>
      <button type="button" data-online-view="chat" class="active" aria-pressed="true">💬 Chat Room</button>
    `;

    const views = {};
    for (const [key, label] of [["account","Tambayan Account"],["profile","Your Online Profile"],["create","Create a Room"],["chat","Chat Room"]]) {
      const view = document.createElement("div");
      view.className = "online-section-view";
      view.dataset.onlinePanel = key;
      view.setAttribute("aria-label", label);
      views[key] = view;
    }

    profileCard.classList.add("online-box");
    createRoomCard.classList.add("online-box");
    views.account.appendChild(accountCard);
    views.profile.appendChild(profileCard);
    views.create.appendChild(createRoomCard);
    if (statusLine) views.chat.appendChild(statusLine);
    if (notificationArea) views.chat.appendChild(notificationArea);
    views.chat.appendChild(roomsCard);
    views.chat.appendChild(activeRoom);

    originalGrid.remove();
    onlinePanel.insertBefore(nav, onlinePanel.children[1] || null);
    Object.values(views).forEach(view => onlinePanel.appendChild(view));

    const showOnlineView = key => {
      Object.entries(views).forEach(([name, view]) => {
        view.hidden = name !== key;
      });
      nav.querySelectorAll("button[data-online-view]").forEach(button => {
        const selected = button.dataset.onlineView === key;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", selected ? "true" : "false");
      });
    };
    // Expose the view switcher to the room-opening flow. Calling it directly
    // is more reliable than synthesizing a tap on a navigation button.
    section.__btShowOnlineView = showOnlineView;
    nav.addEventListener("click", event => {
      const button = event.target.closest("button[data-online-view]");
      if (button) showOnlineView(button.dataset.onlineView);
    });
    showOnlineView("chat");

    const sectionNavStyle = document.createElement("style");
    sectionNavStyle.textContent = `
      /* These are direct children of the 12-column online panel.
         Make each view span the full panel so it cannot collapse to one grid track. */
      #onlineTambayan .online-section-nav,
      #onlineTambayan .online-section-view {
        grid-column: 1 / -1 !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
      }
      #onlineTambayan .online-section-nav {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 10px !important;
        margin: 16px 0 !important;
        align-items: stretch;
      }
      #onlineTambayan .online-section-nav button {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        width: 100% !important;
        min-width: 0 !important;
        min-height: 58px !important;
        margin: 0 !important;
        padding: 13px 14px !important;
        white-space: normal !important;
        overflow-wrap: anywhere;
        line-height: 1.3 !important;
        border:1px solid rgba(194,158,255,.22);
        background:rgba(169,139,255,.09); color:inherit;
        box-shadow:none; text-align:left;
      }
      #onlineTambayan .online-section-nav button.active {
        background:linear-gradient(135deg,#c3a2ff,#9872ed);
        color:#211432; border-color:#c7a8ff;
      }
      #onlineTambayan .online-section-view { display: block; }
      #onlineTambayan .online-section-view[hidden] { display:none !important; }
      #onlineTambayan .online-section-view > .online-box,
      #onlineTambayan .online-section-view > .online-grid > div {
        margin:0; width:100%; box-sizing:border-box;
      }
      #onlineTambayan .online-section-view > .online-status,
      #onlineTambayan .online-section-view > .online-notification-settings {
        margin-bottom:12px;
      }
      @media(max-width:380px) {
        #onlineTambayan .online-section-nav { grid-template-columns:1fr !important; }
      }
    `;
    document.head.appendChild(sectionNavStyle);
  }


  // Personal chat appearance and a collapsible emoji picker.
  const chatThemeChoices = [
    ["lavender", "Lavender Dreams", "#f2eafa", "#493657", "#e7d8f4", "#765b91"],
    ["peach", "Peachy Cozy", "#fff0e7", "#684536", "#f6dfd2", "#9a6754"],
    ["matcha", "Matcha Garden", "#e9f2e8", "#34533b", "#d8e8d5", "#55745a"],
    ["midnight", "Midnight Glow", "#242238", "#f7f0ff", "#37324f", "#cfc2e8"],
    ["rose", "Rose Garden", "#f8e7ee", "#633b4d", "#f1d5e0", "#956276"],
    ["ocean", "Ocean Breeze", "#e4f0f5", "#294b5c", "#d3e6ee", "#527b8c"],
    ["midnight-blue", "Midnight Blue", "#101d35", "#eaf3ff", "#1d3558", "#75a9e8"],
    ["amoled", "AMOLED Black", "#050608", "#f4f6ff", "#171a22", "#9ca8bd"],
    ["neon", "Neon Pulse", "#100d20", "#f7f1ff", "#211638", "#00f5d4"],
    ["neon-pink", "Neon Dream", "#180b1c", "#fff0fb", "#32132f", "#ff4fd8"]
  ];
  const themeButton = document.createElement("button");
  themeButton.type = "button";
  themeButton.id = "onlineChatThemeToggle";
  themeButton.className = "online-chat-theme-toggle";
  themeButton.textContent = "🎨 Chat theme";
  themeButton.setAttribute("aria-expanded", "false");
  const roomActions = section.querySelector(".online-room-actions");
  if (roomActions) {
    roomActions.appendChild(themeButton);
  } else {
    section.querySelector(".online-room-top")?.appendChild(themeButton);
  }

  const themePanel = document.createElement("div");
  themePanel.id = "onlineChatThemePanel";
  themePanel.className = "online-chat-theme-panel";
  themePanel.hidden = true;
  themePanel.innerHTML = '<div class="online-chat-theme-panel-head"><strong>Chat appearance</strong><button type="button" class="online-chat-theme-close" aria-label="Close themes">×</button></div><p>Only you will see your selected theme.</p><div class="online-chat-theme-options"></div>';
  const themeRoom = section.querySelector(".online-room");
  const themeRoomTop = themeRoom?.querySelector(".online-room-top");
  if (themeRoom && themeRoomTop) {
    themeRoomTop.insertAdjacentElement("afterend", themePanel);
  } else {
    themeRoom?.prepend(themePanel);
  }
  const themeOptions = themePanel.querySelector(".online-chat-theme-options");
  chatThemeChoices.forEach(([id, name, bg, fg, bubble, muted]) => {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "online-chat-theme-choice";
    choice.dataset.chatTheme = id;
    choice.innerHTML = '<span class="online-chat-theme-swatch"></span><span></span>';
    choice.querySelector(".online-chat-theme-swatch").style.background = `linear-gradient(135deg,${bg} 0 50%,${bubble} 50% 100%)`;
    choice.querySelector("span:last-child").textContent = name;
    choice.setAttribute("aria-label", name);
    themeOptions.appendChild(choice);
  });
  function chatThemeStorageKey() {
    return "bt_online_chat_theme_" + (currentUser?.id || "guest");
  }
  function applyChatTheme(themeId) {
    const choice = chatThemeChoices.find(item => item[0] === themeId) || chatThemeChoices[0];
    const [, , bg, fg, bubble, muted] = choice;
    section.dataset.chatTheme = choice[0];
    section.style.setProperty("--chat-personal-bg", bg);
    section.style.setProperty("--chat-personal-fg", fg);
    section.style.setProperty("--chat-personal-bubble", bubble);
    section.style.setProperty("--chat-personal-muted", muted);
    themeOptions?.querySelectorAll("[data-chat-theme]").forEach(button => {
      button.classList.toggle("active", button.dataset.chatTheme === choice[0]);
      button.setAttribute("aria-pressed", button.dataset.chatTheme === choice[0] ? "true" : "false");
    });
    try { localStorage.setItem(chatThemeStorageKey(), choice[0]); } catch (_) {}
  }
  themeButton.addEventListener("click", () => {
    themePanel.hidden = !themePanel.hidden;
    themeButton.setAttribute("aria-expanded", themePanel.hidden ? "false" : "true");
  });
  themePanel.querySelector(".online-chat-theme-close").addEventListener("click", () => {
    themePanel.hidden = true;
    themeButton.setAttribute("aria-expanded", "false");
  });
  themeOptions.addEventListener("click", event => {
    const button = event.target.closest("[data-chat-theme]");
    if (button) applyChatTheme(button.dataset.chatTheme);
  });

  const emojiPanel = section.querySelector(".online-reactions");
  const composer = section.querySelector(".online-compose");
  if (emojiPanel && composer) {
    emojiPanel.hidden = true;
    const emojiToggle = document.createElement("button");
    emojiToggle.type = "button";
    emojiToggle.id = "onlineEmojiToggle";
    emojiToggle.className = "online-emoji-toggle";
    emojiToggle.textContent = "😊";
    emojiToggle.setAttribute("aria-label", "Show emojis");
    emojiToggle.setAttribute("aria-expanded", "false");
    const voiceButton = $("onlineVoiceRecordButton");
    composer.insertBefore(emojiToggle, voiceButton || composer.lastElementChild);
    emojiToggle.addEventListener("click", () => {
      emojiPanel.hidden = !emojiPanel.hidden;
      emojiToggle.setAttribute("aria-expanded", emojiPanel.hidden ? "false" : "true");
    });
    emojiPanel.addEventListener("click", event => {
      if (event.target.closest("[data-reaction]")) {
        emojiPanel.hidden = true;
        emojiToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  function showWelcomeUniverse() {
    const screen = $("welcomeUniverse");
    if (!screen) return;
    // Remember that the welcome screen was shown across app/browser restarts.
    // localStorage persists when the app is closed and reopened; sessionStorage does not.
    try {
      if (localStorage.getItem("tambayanWelcomeShown") === "yes") return;
      localStorage.setItem("tambayanWelcomeShown", "yes");
    } catch (_) {
      try {
        if (sessionStorage.getItem("tambayanWelcomeShown") === "yes") return;
        sessionStorage.setItem("tambayanWelcomeShown", "yes");
      } catch (_) {}
    }
    screen.hidden = false;
    document.documentElement.classList.add("welcome-open");
    const enter = $("enterUniverseButton");
    if (enter) enter.onclick = () => {
      screen.classList.add("is-entering");
      window.setTimeout(() => {
        screen.hidden = true;
        screen.classList.remove("is-entering");
        document.documentElement.classList.remove("welcome-open");
        window.scrollTo(0, 0);
      }, 560);
    };
  }
  let client = null;
  let currentUser = null;
  if (window.tambayanProgress) window.tambayanProgress.accountProgressReady = false;
  let currentRoom = null;
  let replyToMessage = null;
  let voiceRecorder = null;
  let voiceStream = null;
  let voiceChunks = [];
  let voicePreviewBlob = null;
  let voicePreviewUrl = null;
  let voiceStopTimer = null;
  let roomChannel = null;
  let profile = { display_name: "Tambay", avatar: "💜" };
  let messageIds = new Set();
  let oldestMessageCursor = null;
let hasMoreMessages = true;
let loadingOlderMessages = false;
  const profileCache = new Map();
  const typingUsers = new Map();
  const seenMessageIds = new Set();
  const receiptMessageIds = new Set();
  let typingTimer = null;
  let isTyping = false;
  let joinedRooms = [];
  const backgroundRoomChannels = new Map();
  let roomReadStateChannel = null;
  const roomUnreadCounts = new Map();
  const roomLatestMessages = new Map();
const backgroundNotificationCounts = new Map();
let pushSubscriptionActive = false;
  let backgroundNotificationCount = 0;
let notificationQueue = Promise.resolve();

async function refreshRoomChatheadUnreadCounts() {
  if (!client || !currentUser) return;
  try {
    await refreshUnreadCounts();
    renderRoomList();
    if (typeof renderDmHeads === "function") renderDmHeads();
  } catch (error) {
    console.warn("Could not refresh room chathead unread counts:", error);
  }
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    backgroundNotificationCount = 0;
    backgroundNotificationCounts.clear();
    refreshRoomChatheadUnreadCounts();
  }
});
window.addEventListener("focus", refreshRoomChatheadUnreadCounts);
window.addEventListener("pageshow", refreshRoomChatheadUnreadCounts);

  // Keep the last active room per anonymous Supabase account on this device.
  const ACTIVE_ROOM_KEY = () => "tambayan_active_room_" + (currentUser?.id || "guest");

  function saveActiveRoom(room) {
    try {
      if (room) localStorage.setItem(ACTIVE_ROOM_KEY(), JSON.stringify({ id: room.id }));
      else localStorage.removeItem(ACTIVE_ROOM_KEY());
    } catch (error) {
      console.warn("Could not save active room:", error);
    }
  }

  function getSavedActiveRoom() {
    try {
      return JSON.parse(localStorage.getItem(ACTIVE_ROOM_KEY()) || "null");
    } catch (_) {
      return null;
    }
  }

  function status(message, error = false) {
    const statusElement = $("onlineStatus");
    // Some app views do not render the optional online-status label.
    // A missing label must never interrupt inbox actions or chat opening.
    if (!statusElement) {
      console.info("[BT STATUS]", message);
      return;
    }
    statusElement.textContent = message;
    statusElement.style.color = error ? "#ffaaaa" : "#cbbaff";
  }

  function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function loadSupabase() {
    return new Promise((resolve, reject) => {
      if (window.supabase?.createClient) return resolve();
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load Supabase."));
      document.head.appendChild(script);
    });
  }
  let progressSyncTimer = null;
let progressSyncReady = false;

async function savePlayerProgress(progress) {
  if (!client || !currentUser || !progress || typeof progress !== "object") return;

  const { error } = await client.from("player_progress").upsert({
    user_id: currentUser.id,
    progress,
    updated_at: new Date().toISOString()
  }, { onConflict: "user_id" });

  if (error) throw error;
}

let progressWriteQueue = Promise.resolve();

function queuePlayerProgressSave(progress) {
  progressWriteQueue = progressWriteQueue.catch(() => {}).then(() => savePlayerProgress(progress));
  return progressWriteQueue;
}

async function flushPlayerProgressSync() {
  if (!progressSyncReady || !client || !currentUser || !window.tambayanProgress) return;
  clearTimeout(progressSyncTimer);
  await queuePlayerProgressSave(window.tambayanProgress.getState());
}

async function restoreMainProfilePhotoFromCloudProgress(progress) {
  if (!client || !currentUser || !progress || typeof progress !== "object") return false;

  // Older Avatar Studio saves kept the JPEG data URL inside player_progress.
  // Restore only the signed-in user's own photo, and never replace an existing URL.
  const photoData = String(progress.profile?.photo || "");
  if (!photoData.startsWith("data:image/jpeg;base64,")) return false;

  const { data: existingProfile, error: profileReadError } = await client
    .from("profiles")
    .select("photo_url")
    .eq("user_id", currentUser.id)
    .maybeSingle();
  if (profileReadError) throw profileReadError;
  if (existingProfile?.photo_url) return false;

  const response = await fetch(photoData);
  if (!response.ok) throw new Error("Could not read the saved profile photo.");
  const photoBlob = await response.blob();
  if (photoBlob.type !== "image/jpeg" || !photoBlob.size || photoBlob.size > 8 * 1024 * 1024) {
    throw new Error("The saved profile photo is not a valid JPEG within the 8 MB limit.");
  }

  const photoPath = currentUser.id + "/main-profile.jpg";
  const { error: uploadError } = await client.storage.from("profile-photos")
    .upload(photoPath, photoBlob, {
      contentType: "image/jpeg",
      upsert: true,
      cacheControl: "3600"
    });
  if (uploadError) throw uploadError;

  const publicUrl = client.storage.from("profile-photos").getPublicUrl(photoPath).data?.publicUrl || "";
  if (!publicUrl) throw new Error("The restored profile photo URL could not be created.");

  const { error: profileUpdateError } = await client.from("profiles")
    .update({ photo_url: publicUrl + "?v=" + Date.now() })
    .eq("user_id", currentUser.id);
  if (profileUpdateError) throw profileUpdateError;

  console.info("[BT PROFILE] Restored main profile photo from cloud progress.");
  return true;
}

async function syncPlayerProgress() {
  if (!client || !currentUser || !window.tambayanProgress) return;

  // Switch the game to this user's private local save before reading cloud data.
  window.tambayanProgress.useAccount(currentUser.id);

  const { data: cloudRow, error } = await client
    .from("player_progress")
    .select("progress,updated_at")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) throw error;

  if (cloudRow?.progress) {
    await restoreMainProfilePhotoFromCloudProgress(cloudRow.progress);
  }

  let mergedProgress = window.tambayanProgress.getState();

  if (
    cloudRow?.progress &&
    typeof cloudRow.progress === "object" &&
    !Array.isArray(cloudRow.progress)
  ) {
    mergedProgress = window.tambayanProgress.applyCloudProgress(cloudRow.progress);
  }

  // Persist even a new account's initial state to its own cloud row.
  await savePlayerProgress(mergedProgress);

  window.removeEventListener("tambayan:progress-saved", handleProgressSaved);
  window.addEventListener("tambayan:progress-saved", handleProgressSaved);
  progressSyncReady = true;
  window.tambayanProgress.accountProgressReady = true;
  window.dispatchEvent(new CustomEvent("tambayan:account-progress-ready"));
}

function handleProgressSaved(event) {
  if (!progressSyncReady || !client || !currentUser) return;

  const progress = event.detail?.progress;
  if (!progress || typeof progress !== "object") return;

  clearTimeout(progressSyncTimer);

  progressSyncTimer = setTimeout(async () => {
    try {
      await queuePlayerProgressSave(progress);
    } catch (error) {
      console.error("Could not sync player progress:", error);
      status("Your progress is saved on this device, but cloud sync failed. 💜", true);
    }
  }, 800);
}

  async function initialize() {
    try {
      await loadSupabase();
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      window.tambayanSupabaseClient = client;
      const { data: sessionData, error: sessionError } = await client.auth.getSession();

if (sessionError) throw sessionError;

currentUser = sessionData.session?.user || null;

// Maintenance stays active for everyone except the verified site owner.
// The query parameter only reveals the login form; it never grants access by itself.
const previewRequested = new URLSearchParams(window.location.search).get("bt-preview") === "1";
const previewOwnerEmail = "glydelarat@gmail.com";
if (previewRequested && currentUser && !currentUser.is_anonymous &&
    String(currentUser.email || "").toLowerCase() === previewOwnerEmail) {
  document.documentElement.classList.remove("bt-maintenance-active", "bt-maintenance-preview-requested");
  document.documentElement.classList.add("bt-maintenance-preview");
  if (!document.getElementById("bt-owner-preview-banner")) {
    const previewBanner = document.createElement("div");
    previewBanner.id = "bt-owner-preview-banner";
    previewBanner.innerHTML = '👑 OWNER PREVIEW · PUBLIC SITE IS STILL IN MAINTENANCE <button type="button" id="bt-owner-preview-exit">Exit preview</button>';
    document.body.appendChild(previewBanner);
    document.getElementById("bt-owner-preview-exit").addEventListener("click", () => {
      window.location.href = window.location.pathname;
    });
  }
} else if (previewRequested && currentUser && !currentUser.is_anonymous) {
  document.documentElement.classList.remove("bt-maintenance-preview-requested");
  document.documentElement.classList.add("bt-maintenance-active");
}


// Link an existing device subscription to this signed-in account automatically.
// This is safe to repeat and prevents the app asking for manual sync each launch.
if (currentUser && !currentUser.is_anonymous) {
  await restoreChatPushSubscription();
} else {
  pushSubscriptionActive = false;
}

try {
  const savedChatTheme = localStorage.getItem(chatThemeStorageKey()) || "lavender";
  applyChatTheme(savedChatTheme);
} catch (_) {
  applyChatTheme("lavender");
}

if (!currentUser || currentUser.is_anonymous) {
  document.documentElement.classList.remove("auth-checking");
  document.documentElement.classList.add("auth-locked");

  // Visitors go straight to the actual email/password form.
  const gate = $("authGate");
  if (gate) gate.style.display = "none";
  const dialog = $("accountDialog");
  if (dialog && !dialog.open) {
    $("accountTitle").textContent = "Welcome back! 💜";
    $("accountDescription").textContent = "Log in to continue your Bading Tambayan journey.";
    $("accountEmail").style.display = "";
    $("accountPassword").style.display = "";
    $("accountLogin").style.display = "";
    $("accountSignup").style.display = "";
    $("accountForgot").style.display = "";
    $("accountNewPasswordLabel").style.display = "none";
    $("accountNewPassword").style.display = "none";
    $("accountChangePassword").style.display = "none";
    $("accountStatus").textContent = "";
    dialog.showModal();
  }
  return;
}

// A valid session is enough to reveal the site. Do not keep the login gate
// visible while the slower profile/progress synchronization runs.
document.documentElement.classList.remove("auth-checking", "auth-locked");

try {
  await syncPlayerProgress();
} catch (progressError) {
  console.error("Player progress sync failed:", progressError);
  status("Cloud sync couldn't load. Your local progress is safe. 💜", true);
}
document.documentElement.classList.remove("auth-checking");
document.documentElement.classList.remove("auth-locked");

      const accountEmailDisplay = $("onlineAccountEmailDisplay");
if (accountEmailDisplay) {
  accountEmailDisplay.textContent =
    currentUser.email || "Email not available";
}

      const savedProgress = window.tambayanProgress?.getState?.();
      const localName = savedProgress?.profile?.name ||
        document.getElementById("welcomeName")?.textContent ||
        "Tambay";
      const localAvatar = savedProgress?.profile?.avatar || "💜";

      // Ensure the overall Bading Tambayan identity exists independently
      // of the Online Tambayan/chatroom profile. Older accounts may predate
      // the public profiles sync, so seed it from the main saved game profile
      // only when no main profile row exists yet.
      const {data: mainProfile, error: mainProfileError} = await client
        .from("profiles").select("user_id,display_name,avatar")
        .eq("user_id", currentUser.id).maybeSingle();
      if (mainProfileError) throw mainProfileError;
      // Never overwrite an existing main profile during login. The saved
      // progress cache may be stale or belong to a previous profile state;
      // Avatar Studio's explicit Save action is the authoritative updater.
      // Only seed legacy accounts that do not yet have a main profile row.
      if (!mainProfile) {
        const {error: seedMainProfileError} = await client.from("profiles").upsert({
          user_id:currentUser.id,
          display_name:localName.trim().slice(0,24)||"Tambay",
          avatar:localAvatar
        }, {onConflict:"user_id"});
        if (seedMainProfileError) throw seedMainProfileError;
      }

      // This profile is exclusively for the Online Tambayan/chatroom.
      const { data: savedProfile, error: profileError } = await client
        .from("chat_profiles").select("display_name,avatar")
        .eq("user_id", currentUser.id).maybeSingle();
      if (profileError) throw profileError;

      // Keep the chatroom identity independent from the main site profile.
      profile = savedProfile
        ? {
            display_name: (savedProfile.display_name || localName).trim().slice(0, 24) || "Tambay",
            avatar: savedProfile.avatar || localAvatar
          }
        : {
            display_name: localName.trim().slice(0, 24) || "Tambay",
            avatar: localAvatar
          };

      $("onlineName").value = profile.display_name;
      $("onlineAvatar").value = profile.avatar;

      // Only create a profile when this account does not already have one.
      if (!savedProfile) await saveProfile(false);

      const notificationParams = new URLSearchParams(window.location.search);
      const notificationDmId = notificationParams.get("openDm");
      const notificationRoomId = notificationParams.get("openRoom");
      const notificationMessageId = notificationParams.get("openMessage");
      // Hydrate both inbox sources in a deterministic order on first load.
      // Rooms must be ready before the DM directory's first render; then load
      // conversations and member profiles so private chats are visible immediately.
      await refreshRoomList();
      await initializeDirectMessages();
      if (!notificationDmId) await loadDmDirectory(true);

      if (notificationDmId) {
        // Remove the one-time deep link so refreshes do not reopen the same chat.
        window.history.replaceState({}, "", window.location.pathname + window.location.hash);
        // initializeDirectMessages already loads the inbox; open directly from its warm cache.
        const dmPeer = dmConversations.get(notificationDmId);
        if (dmPeer) {
          const welcomeScreen = $("welcomeUniverse");
          if (welcomeScreen) welcomeScreen.hidden = true;
          document.documentElement.classList.remove("welcome-open");
          await openDmConversation(notificationDmId);
          if (notificationMessageId) {
            const targetMessage = $("btDmMessages")?.querySelector('[data-dm-message="' + CSS.escape(notificationMessageId) + '"]');
            if (targetMessage) {
              targetMessage.scrollIntoView({ behavior: "smooth", block: "center" });
              targetMessage.style.outline = "2px solid #c69aff";
              targetMessage.style.outlineOffset = "4px";
              window.setTimeout(() => { targetMessage.style.outline = ""; targetMessage.style.outlineOffset = ""; }, 3500);
            }
          }
          status("Opened your private conversation. 💜");
        } else {
          // A notification should never strand the user on the welcome screen.
          const welcomeScreen = $("welcomeUniverse");
          if (welcomeScreen) welcomeScreen.hidden = true;
          document.documentElement.classList.remove("welcome-open");
          $("btDmPanel").hidden = false;
          await loadDmDirectory();
          status("Your inbox is open, but that conversation couldn't be matched. Please choose it from the inbox.", true);
        }
      } else if (notificationRoomId) {
        // Only open rooms this signed-in account is already a member of.
        const notificationRoom = joinedRooms.find(room => String(room.id) === String(notificationRoomId));
        window.history.replaceState({}, "", window.location.pathname + window.location.hash);

        if (notificationRoom) {
          const welcomeScreen = $("welcomeUniverse");
          if (welcomeScreen) welcomeScreen.hidden = true;
          document.documentElement.classList.remove("welcome-open");
          // Reveal the destination and its loading state immediately; let
          // the room history hydrate into the visible conversation.
          showChatroomView(notificationRoom.id);
          await enterRoom(notificationRoom.id, notificationRoom.room_code, notificationRoom.room_name);
          if (notificationMessageId) {
            const targetMessage = $("onlineMessages")?.querySelector('[data-message-id="' + CSS.escape(notificationMessageId) + '"]');
            if (targetMessage) {
              targetMessage.scrollIntoView({ behavior: "smooth", block: "center" });
              targetMessage.style.outline = "2px solid #c69aff";
              targetMessage.style.outlineOffset = "4px";
              targetMessage.style.borderRadius = "12px";
              window.setTimeout(() => {
                targetMessage.style.outline = "";
                targetMessage.style.outlineOffset = "";
              }, 3500);
            }
          }
        } else {
          saveActiveRoom(null);
          $("onlineRoom").style.display = "none";
          renderRoomList();
          showWelcomeUniverse();
          status("That chatroom isn't available on this account.", true);
        }
      } else {
        status("You're connected! Create a room or join with a code. 💜");
        // Normal visits continue to show the chatroom list.
        saveActiveRoom(null);
        $("onlineRoom").style.display = "none";
        renderRoomList();
        showWelcomeUniverse();
      }
    } catch (error) {
      console.error("Online Tambayan initialization failed:", error);
      const message = error.message || "Could not connect to Online Tambayan. Please refresh.";
      status(message, true);
      // Never leave the visitor on an endless session-restoration screen.
      document.documentElement.classList.remove("auth-checking");
      if (document.documentElement.classList.contains("auth-locked")) {
        const gateMessage = $("authGate")?.querySelector(".auth-gate-description");
        if (gateMessage) gateMessage.textContent = "We couldn't connect just yet. Check your internet connection and try logging in again.";
      }
    }
  }

  async function saveProfile(showNotice = true) {
    if (!client || !currentUser) return;
    const name = $("onlineName").value.trim().slice(0, 24) || "Tambay";
    const avatar = $("onlineAvatar").value.trim().slice(0, 8) || "💜";
    const { error } = await client.from("chat_profiles").upsert({
      user_id: currentUser.id, display_name: name, avatar
    }, { onConflict: "user_id" });
    if (error) throw error;
    profile = { display_name: name, avatar };
    profileCache.clear();
    if (roomChannel && currentRoom) {
      await roomChannel.track({
        user_id: currentUser.id, display_name: profile.display_name,
        avatar: profile.avatar, online_at: new Date().toISOString()
      });
      renderMembers();
    }
    if (showNotice) status("Online profile saved! ✨");
  }

  // Avatar Studio updates the main Tambayan identity only.
  // The chatroom nickname/avatar remain independently stored in chat_profiles.
  window.tambayanSyncPublicProfile = async function (details) {
    if (!client || !currentUser) throw new Error("Account connection is not ready.");
    const name = String(details?.name || "Tambay").trim().slice(0, 24) || "Tambay";
    const avatar = String(details?.avatar || "💜").slice(0, 8) || "💜";
    const photoData = String(details?.photo || "");
    let photoUrl = "";
    if (photoData.startsWith("data:image/")) {
      const response = await fetch(photoData);
      const photoBlob = await response.blob();
      const photoPath = currentUser.id + "/main-profile.jpg";
      const { error: uploadError } = await client.storage.from("profile-photos")
        .upload(photoPath, photoBlob, { contentType: "image/jpeg", upsert: true, cacheControl: "3600" });
      if (uploadError) throw uploadError;
      const publicUrl = client.storage.from("profile-photos").getPublicUrl(photoPath).data?.publicUrl || "";
      photoUrl = publicUrl + "?v=" + Date.now();
    }
    const { data: oldProfile, error: oldProfileError } = await client.from("profiles")
      .select("photo_url").eq("user_id", currentUser.id).maybeSingle();
    if (oldProfileError) throw oldProfileError;
    if (!photoData && oldProfile?.photo_url) {
      await client.storage.from("profile-photos").remove([currentUser.id + "/main-profile.jpg"]);
    }
    const { error } = await client.from("profiles").upsert({
      user_id: currentUser.id,
      display_name: name,
      avatar,
      photo_url: photoUrl || null
    }, { onConflict: "user_id" });
    if (error) throw error;
    return true;
  };

  async function refreshRoomList() {
    if (!client || !currentUser) return;

    const list = $("onlineRoomList");
    list.innerHTML = '<span class="online-muted">Loading your rooms…</span>';

    const { data: memberships, error: memberError } = await client
      .from("room_members")
      .select("room_id")
      .eq("user_id", currentUser.id);

    if (memberError) {
      console.warn("Could not load joined rooms:", memberError);
      list.innerHTML = '<span class="online-muted">Could not load your rooms. You can still join with a code.</span>';
      return;
    }

    const ids = [...new Set((memberships || []).map(row => row.room_id).filter(Boolean))];
    if (!ids.length) {
      roomUnreadCounts.clear();
      roomLatestMessages.clear();
      joinedRooms = [];
      syncBackgroundRoomListeners();
      renderRoomList();
      if (typeof renderDmHeads === "function") renderDmHeads();
      if (typeof renderDmDirectory === "function") await renderDmDirectory();
      return;
    }

    const { data: rooms, error: roomsError } = await client
      .from("rooms")
      .select("id,room_code,room_name")
      .in("id", ids);

    if (roomsError) {
      console.warn("Could not load room details:", roomsError);
      list.innerHTML = '<span class="online-muted">Could not load room details. Please refresh.</span>';
      return;
    }

    joinedRooms = rooms || [];
    await refreshUnreadCounts();
    await refreshRoomInboxLatestMessages();
    syncBackgroundRoomListeners();
    renderRoomList();
    if (typeof renderDmDirectory === "function") await renderDmDirectory();
  }

  async function refreshRoomInboxLatestMessages() {
    roomLatestMessages.clear();
    const ids = joinedRooms.map(room => String(room.id));
    if (!ids.length) return;
    const { data, error } = await client.from("messages")
      .select("id,room_id,user_id,content,created_at")
      .in("room_id", ids)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) {
      console.warn("Could not load latest chatroom inbox messages:", error);
      return;
    }
    for (const message of data || []) {
      const id = String(message.room_id);
      if (!roomLatestMessages.has(id)) roomLatestMessages.set(id, message);
    }
  }

  async function refreshUnreadCounts() {
    const { data, error } = await client.rpc("get_my_room_unread_counts");

    if (error) {
      console.warn("Could not load unread counts:", error);
      return;
    }

    roomUnreadCounts.clear();

    // Supabase RPCs may return either a JSON object keyed by room ID or
    // a table-shaped array such as [{ room_id, unread_count }].
    if (Array.isArray(data)) {
      for (const row of data) {
        if (!row) continue;
        const roomId = row.room_id ?? row.roomId ?? row.id;
        const count = row.unread_count ?? row.unreadCount ?? row.unread ?? row.count;
        const unread = Number(count);
        if (roomId != null && Number.isFinite(unread) && unread > 0) {
          roomUnreadCounts.set(String(roomId), unread);
        }
      }
    } else if (data && typeof data === "object") {
      for (const [roomId, value] of Object.entries(data)) {
        const count = value && typeof value === "object"
          ? (value.unread_count ?? value.unreadCount ?? value.unread ?? value.count)
          : value;
        const unread = Number(count);
        if (Number.isFinite(unread) && unread > 0) {
          roomUnreadCounts.set(String(roomId), unread);
        }
      }
    }
    if (typeof renderDmHeads === "function") renderDmHeads();
  }

  function renderRoomList() {
    const list = $("onlineRoomList");
    if (!list) return;

    if (!joinedRooms.length) {
      list.innerHTML = '<span class="online-muted">No chatrooms yet. Create one or join using a code!</span>';
      return;
    }

    list.innerHTML = joinedRooms.map(room => `
      <button type="button"
        class="online-room-card ${currentRoom?.id === room.id ? "active" : ""}"
        data-open-room="${safeText(room.id)}">
                <span>💬 <strong>${safeText(room.room_name || "Tambayan Room")}</strong>
          ${(roomUnreadCounts.get(String(room.id)) || 0) > 0
            ? '<span style="display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;margin-left:6px;border-radius:20px;background:#e85d91;color:white;font-size:11px;font-weight:800;">' +
              Math.min(roomUnreadCounts.get(String(room.id)), 99) +
              (roomUnreadCounts.get(String(room.id)) > 99 ? "+" : "") +
              '</span>'
            : ""}
          <small>Code: ${safeText(room.room_code || "")}</small>
        </span>
        <span aria-hidden="true">›</span>
      </button>
    `).join("");

    list.querySelectorAll("[data-open-room]").forEach(button => {
      button.onclick = async () => {
        const room = joinedRooms.find(item => item.id === button.dataset.openRoom);
        if (!room) return;
        try {
          showChatroomView(room.id);
          await enterRoom(room.id, room.room_code, room.room_name);
        } catch (error) {
          console.error(error);
          status(error.message || "Couldn't open room.", true);
        }
      };
    });
  }
    function syncBackgroundRoomListeners() {
    if (!client || !currentUser) return;

    // Refresh room unread totals when this user marks messages read on another device.
    if (!roomReadStateChannel) {
      roomReadStateChannel = client.channel("room-read-state-" + currentUser.id)
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "message_reads",
          filter: "user_id=eq." + currentUser.id
        }, async () => {
          try {
            await refreshUnreadCounts();
            renderRoomList();
            if (typeof renderDmHeads === "function") renderDmHeads();
          } catch (error) {
            console.warn("Could not refresh room chathead read state:", error);
          }
        })
        .subscribe();
    }

    const joinedIds = new Set(joinedRooms.map(room => String(room.id)));

    for (const [roomId, channel] of backgroundRoomChannels) {
      if (!joinedIds.has(roomId)) {
        client.removeChannel(channel);
        backgroundRoomChannels.delete(roomId);
        backgroundNotificationCounts.delete(roomId);
      }
    }

    for (const room of joinedRooms) {
      const roomId = String(room.id);
      if (backgroundRoomChannels.has(roomId)) continue;

      const channel = client.channel("background-room-" + roomId);

      channel
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: "room_id=eq." + room.id
        }, async payload => {
          const message = payload.new;
if (!message) return;

roomLatestMessages.set(roomId, message);
if (typeof renderDmDirectory === "function" && !$("btDmPanel")?.hidden) renderDmDirectory();
if (message.user_id === currentUser.id) return;

if (currentRoom?.id !== roomId) {
  const unread = (roomUnreadCounts.get(roomId) || 0) + 1;
  roomUnreadCounts.set(roomId, unread);
  renderRoomList();
  if (typeof renderDmHeads === "function") renderDmHeads();
}

if (!document.hidden && currentRoom?.id === roomId) return;
if (!document.hidden) {
  document.dispatchEvent(new Event("tambayan:notification"));
}
if (pushSubscriptionActive) return;
if (!("Notification" in window) || Notification.permission !== "granted") return;

          const count = (backgroundNotificationCounts.get(roomId) || 0) + 1;
          backgroundNotificationCounts.set(roomId, count);

          let senderName = "Someone";
          try {
            const { data } = await client.from("chat_profiles")
              .select("display_name")
              .eq("user_id", message.user_id)
              .maybeSingle();
            if (data?.display_name) senderName = data.display_name;
          } catch (error) {
            console.warn("Could not load notification sender:", error);
          }

          const preview = String(message.content || "").slice(0, 160);
          const roomName = room.room_name || "Online Tambayan";

          notificationQueue = notificationQueue.then(async () => {
            const registration = await navigator.serviceWorker.ready;
            await registration.showNotification(roomName, {
              body: count === 1
                ? senderName + ": " + preview
                : count + " new messages · Latest: " + senderName + ": " + preview,
              tag: "tambayan-room-" + roomId,
              renotify: true,
              timestamp: Date.now(),
              data: { roomId }
            });
          }).catch(error => {
            console.warn("Could not show background room notification:", error);
          });
        })
        .subscribe(state => {
          if (state === "CHANNEL_ERROR") {
            console.warn("Background listener connection error for room:", roomId);
          }
        });

      backgroundRoomChannels.set(roomId, channel);
    }
            }

  function showChatroomView(roomId = currentRoom?.id || "") {
    // Open the dedicated conversation destination without activating the Lounge.
    if (typeof window.__btOpenChatroomPage === "function") {
      window.__btOpenChatroomPage(roomId, Boolean(roomId));
    }
    if (typeof section.__btShowOnlineView === "function") {
      section.__btShowOnlineView("chat");
      return;
    }
    const chatTab = section.querySelector('.online-section-nav button[data-online-view="chat"]');
    if (chatTab) chatTab.click();
  }

  async function createRoom() {
    if (!client) return status("Still connecting. Please wait.", true);
    const name = $("onlineRoomName").value.trim() || "Tambayan Room";
    try {
      await saveProfile(false);
      const { data, error } = await client.rpc("create_room", { p_name: name });
      if (error) throw error;
      const result = Array.isArray(data) ? data[0] : data;
      if (!result?.room_id || !result?.room_code) throw new Error("Unexpected room response.");
      await enterRoom(result.room_id, result.room_code, name, "🎉 Your room, " + name + ", was created successfully! To find it later, open Online Tambayan → Chat → My Chatrooms.");
      $("onlineRoomName").value = "";
      showChatroomView();
    } catch (error) {
      console.error(error);
      status(error.message || "Couldn't create room.", true);
    }
  }

  async function joinRoom() {
    if (!client) return status("Still connecting. Please wait.", true);
    const code = $("onlineJoinCode").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return status("Enter the six-character room code.", true);
    try {
      await saveProfile(false);
      const { data, error } = await client.rpc("join_room", { p_code: code });
      if (error) throw error;
      const roomId = typeof data === "string" ? data :
        Array.isArray(data) ? data[0] : data?.room_id;
      if (!roomId) throw new Error("Couldn't read room ID.");
      const { data: room, error: roomError } = await client
        .from("rooms").select("id,room_code,room_name").eq("id", roomId).single();
      if (roomError) throw roomError;
      await enterRoom(room.id, room.room_code, room.room_name, "🎉 Successfully joined " + room.room_name + "! To find it later, open Online Tambayan → Chat → My Chatrooms.");
      notifyRoomJoin(room.id);
      showChatroomView();
    } catch (error) {
      console.error(error);
      status(error.message || "Couldn't join room.", true);
    }
  }

  async function enterRoom(roomId, code, roomName, connectedNotice = "") {
    $("onlineRoom")?.classList.remove("bt-room-maximized");

    await leaveRoom(false);
    currentRoom = { id: roomId, code, name: roomName };
saveActiveRoom(currentRoom);
roomUnreadCounts.delete(String(roomId));
if (typeof renderDmHeads === "function") renderDmHeads();
$("onlineRoom").style.display = "block";
renderRoomList();
    $("onlineRoomTitle").textContent = roomName;
    $("onlineRoomCode").textContent = code;
    $("onlineTypingIndicator").textContent = "";
    messageIds = new Set();
    oldestMessageCursor = null;
    hasMoreMessages = true;
    loadingOlderMessages = false;
    seenMessageIds.clear();
    receiptMessageIds.clear();
    profileCache.clear();
    typingUsers.clear();

    await loadMessages();
    // Only the latest 50 messages are rendered; mark the full room history
    // read so older unread messages cannot leave a chathead badge stuck.
    await markRoomHistoryRead(roomId);
    await refreshRoomList();
    renderRoomList();

    roomChannel = client.channel("online-room-" + roomId, {
      config: { presence: { key: currentUser.id }, broadcast: { self: false, ack: true } }
    });

        roomChannel
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "messages",
        filter: "room_id=eq." + roomId
      }, async payload => {
        if (payload.new?.user_id !== currentUser.id && !document.hidden) {
          document.dispatchEvent(new Event("tambayan:notification"));
        }
        await appendMessage(payload.new);
      })
      .on("postgres_changes", {
        event: "UPDATE", schema: "public", table: "messages", filter: "room_id=eq." + roomId
      }, payload => { updateEditedMessageBubble(payload.new, "room"); })
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "chat_message_reactions",
        filter: "room_id=eq." + roomId
      }, payload => {
        const row=payload.new;
        const item=document.querySelector('.online-message[data-message-id="'+String(row?.message_id||"")+'"]');
        if(item&&row)refreshBubbleReactions(item,{id:row.message_id,room_id:roomId},"room");
      })
      .on("postgres_changes", {
        event: "DELETE", schema: "public", table: "chat_message_reactions",
        filter: "room_id=eq." + roomId
      }, payload => {
        const row=payload.old;
        if(row?.message_id){const item=document.querySelector('.online-message[data-message-id="'+String(row.message_id)+'"]');if(item)refreshBubbleReactions(item,{id:row.message_id,room_id:roomId},"room");}
        else document.querySelectorAll("#onlineMessages .online-message").forEach(item=>refreshBubbleReactions(item,{id:item.dataset.messageId,room_id:roomId},"room"));
      })
      .on("postgres_changes", {
        event: "DELETE", schema: "public", table: "messages", filter: "room_id=eq." + roomId
      }, payload => { const deletedId = String(payload.old?.id || ""); document.querySelector(`.online-message[data-message-id="${deletedId}"]`)?.remove(); messageIds.delete(deletedId); })
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "message_reads"
      }, payload => { handleReadReceipt(payload.new); })
      .on("presence", { event: "sync" }, renderMembers)
      .on("broadcast", { event: "typing" }, event => { handleTyping(event?.payload); })
      .subscribe(async state => {
        if (state === "SUBSCRIBED") {
                    await roomChannel.track({
            user_id: currentUser.id, display_name: profile.display_name,
            avatar: profile.avatar, online_at: new Date().toISOString()
          });

          await catchUpRoomMessages();

          status(connectedNotice || ("You're in " + roomName + ". Share code " + code + " with friends!"));
        } else if (state === "CHANNEL_ERROR") {
          status("Room connection error. Please rejoin.", true);
        }
      });
  }
  async function prepareMessageReceipts(messages) {
    const ownMessageIds = messages
      .filter(message => message.user_id === currentUser.id)
      .map(message => message.id);
    const incomingMessages = messages.filter(message => message.user_id !== currentUser.id);
    const senderIds = [...new Set(incomingMessages.map(message => message.user_id).filter(Boolean))]
      .filter(userId => !profileCache.has(userId));

    const tasks = [];

    if (senderIds.length) {
      tasks.push((async () => {
        const { data, error } = await client.from("chat_profiles")
          .select("user_id,display_name,avatar")
          .in("user_id", senderIds);
        if (error) {
          console.warn("Could not preload chat profiles:", error);
          return;
        }
        for (const senderId of senderIds) {
          const found = (data || []).find(row => row.user_id === senderId);
          profileCache.set(senderId, found
            ? { display_name: found.display_name || "Tambay", avatar: found.avatar || "💜" }
            : { display_name: "Tambay", avatar: "💜" });
        }
      })());
    }

    if (ownMessageIds.length) {
      tasks.push((async () => {
        const { data, error } = await client.from("message_reads")
          .select("message_id,user_id")
          .in("message_id", ownMessageIds);
        if (error) {
          console.warn("Could not load read receipts:", error);
          return;
        }
        for (const read of data || []) {
          if (read.user_id !== currentUser.id) {
            receiptMessageIds.add(String(read.message_id));
          }
        }
      })());
    }

    if (incomingMessages.length) {
      const rows = incomingMessages.map(message => ({
        message_id: message.id,
        user_id: currentUser.id
      }));
      for (const message of incomingMessages) seenMessageIds.add(String(message.id));
      tasks.push((async () => {
        const { error } = await client.from("message_reads")
          .upsert(rows, { onConflict: "message_id,user_id", ignoreDuplicates: true });
        if (error) {
          for (const message of incomingMessages) seenMessageIds.delete(String(message.id));
          console.warn("Could not mark loaded messages as seen:", error);
        }
      })());
    }

    await Promise.all(tasks);
  }

  // Opening a chatroom marks the entire room history as read, not only
  // the latest 50 messages rendered in the chat window. Otherwise older
  // unread messages can leave a chathead badge stuck at a small number.
  async function markRoomHistoryRead(roomId) {
    if (!client || !currentUser || !roomId) return;
    const pageSize = 500;
    let offset = 0;

    try {
      while (true) {
        const { data, error } = await client.from("messages")
          .select("id")
          .eq("room_id", roomId)
          .neq("user_id", currentUser.id)
          .order("created_at", { ascending: true })
          .range(offset, offset + pageSize - 1);

        if (error) throw error;
        const rows = (data || []).map(message => ({
          message_id: message.id,
          user_id: currentUser.id
        }));

        if (rows.length) {
          const { error: receiptError } = await client.from("message_reads")
            .upsert(rows, { onConflict: "message_id,user_id", ignoreDuplicates: true });
          if (receiptError) throw receiptError;
        }

        if (!data || data.length < pageSize) break;
        offset += pageSize;
      }

      await refreshUnreadCounts();
      renderRoomList();
      if (typeof renderDmHeads === "function") renderDmHeads();
    } catch (error) {
      console.warn("Could not mark the full chatroom history as read:", error);
    }
  }

  async function loadMessages() {
    const messagesBox = $("onlineMessages");
    const roomId = currentRoom.id;

    messagesBox.innerHTML = '<span class="online-muted">Loading chat…</span>';
    oldestMessageCursor = null;
    hasMoreMessages = true;
    loadingOlderMessages = false;
    messageIds = new Set();

    const olderStatus = $("onlineOlderMessagesStatus");
    if (olderStatus) olderStatus.style.display = "none";

    const { data, error } = await client.from("messages")
      .select("id,user_id,content,created_at,reply_to")
      .eq("room_id", roomId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(50);

    if (error) throw error;
    if (!currentRoom || currentRoom.id !== roomId) return;

    const messages = (data || []).reverse();
    messagesBox.innerHTML = "";
    hasMoreMessages = messages.length === 50;

    if (messages.length) {
      const oldest = messages[0];
      oldestMessageCursor = { created_at: oldest.created_at, id: oldest.id };
    }

    await prepareMessageReceipts(messages);
    for (const message of messages) {
      await appendMessage(message, false, false);
    }

    // Always open a room at its newest message.
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }
  async function catchUpRoomMessages() {
    if (!currentRoom) return;

    const roomId = currentRoom.id;
    try {
      const { data, error } = await client.from("messages")
        .select("id,user_id,content,created_at,reply_to")
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(100);

      if (error) throw error;
      if (!currentRoom || currentRoom.id !== roomId) return;

      const messages = (data || []).reverse();
      await prepareMessageReceipts(messages);

      for (const message of messages) {
        await appendMessage(message, false, false);
      }

      // Catch-up can add messages received during connection; stay at the bottom.
      $("onlineMessages").scrollTop = $("onlineMessages").scrollHeight;
    } catch (error) {
      console.warn("Could not catch up on room messages:", error);
    }
  }
      async function loadOlderMessages() {
  if (
    !currentRoom ||
    !oldestMessageCursor ||
    !hasMoreMessages ||
    loadingOlderMessages
  ) return;

  loadingOlderMessages = true;

  const messagesBox = $("onlineMessages");
  const olderStatus = $("onlineOlderMessagesStatus");

  const roomId = currentRoom.id;
  const oldScrollHeight = messagesBox.scrollHeight;
  const oldScrollTop = messagesBox.scrollTop;

  if (olderStatus) {
    olderStatus.textContent = "Loading older messages...";
    olderStatus.style.display = "block";
  }

  try {
    const cursor = oldestMessageCursor;

    const { data, error } = await client.from("messages")
      .select("id,user_id,content,created_at,reply_to")
      .eq("room_id", roomId)
      .or(
        `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(50);

    if (error) throw error;

    if (!currentRoom || currentRoom.id !== roomId) return;

    const messages = (data || []).reverse();

    if (!messages.length) {
      hasMoreMessages = false;
      return;
    }

    hasMoreMessages = messages.length === 50;

    const oldest = messages[0];

    oldestMessageCursor = {
      created_at: oldest.created_at,
      id: oldest.id
    };

    await prepareMessageReceipts(messages);
    for (const message of messages) {
      await appendMessage(message, false, false);
    }

    const newScrollHeight = messagesBox.scrollHeight;

    messagesBox.scrollTop =
      oldScrollTop + (newScrollHeight - oldScrollHeight);

  } catch (error) {
    console.warn("Could not load older messages:", error);
  } finally {
    loadingOlderMessages = false;

    if (olderStatus) {
      olderStatus.style.display = "none";
    }
  }
    }

  async function getMessageProfile(userId) {
    if (!userId) return { display_name: "Tambay", avatar: "💜" };
    if (userId === currentUser.id) return profile;
    if (profileCache.has(userId)) return profileCache.get(userId);
    const fallback = { display_name: "Tambay", avatar: "💜" };
    const { data, error } = await client.from("chat_profiles")
      .select("display_name,avatar").eq("user_id", userId).maybeSingle();
    const result = !error && data ? data : fallback;
    profileCache.set(userId, result);
    return result;
  }

  function updateReceiptDisplay(messageId) {
    const item = $("onlineMessages").querySelector(
      '[data-message-id="' + CSS.escape(String(messageId)) + '"]'
    );
    if (!item) return;
    const receipt = item.querySelector(".online-message-receipt");
    if (!receipt) return;
    receipt.textContent = receiptMessageIds.has(String(messageId)) ? "✓✓ Seen" : "✓ Sent";
  }

  function handleReadReceipt(read) {
    if (!read || !read.message_id || read.user_id === currentUser.id) return;
    const id = String(read.message_id);
    receiptMessageIds.add(id);
    updateReceiptDisplay(id);
  }

  async function markMessageRead(message) {
    if (!message || message.user_id === currentUser.id) return;
    const id = String(message.id);
    if (seenMessageIds.has(id)) return;
    seenMessageIds.add(id);
    const { error } = await client.from("message_reads").upsert({
      message_id: message.id,
      user_id: currentUser.id
    }, { onConflict: "message_id,user_id", ignoreDuplicates: true });
    if (error) {
      seenMessageIds.delete(id);
      console.warn("Could not mark message as seen:", error);
    }
  }
  function showPhotoPreview(url) {
  let preview = document.getElementById("onlinePhotoPreview");

  if (!preview) {
    preview = document.createElement("div");
    preview.id = "onlinePhotoPreview";
    preview.style.cssText = `
      position:fixed;
      inset:0;
      background:rgba(0,0,0,.9);
      display:flex;
      align-items:center;
      justify-content:center;
      z-index:99999;
      padding:20px;
      cursor:pointer;
    `;

    preview.innerHTML = `
      <img style="max-width:100%;max-height:90vh;object-fit:contain;border-radius:12px;">
      <span style="position:absolute;top:20px;right:24px;color:white;font-size:32px;">×</span>
    `;

    preview.addEventListener("click", () => {
      preview.style.display = "none";
    });

    document.body.appendChild(preview);
  }

  preview.querySelector("img").src = url;
  preview.style.display = "flex";
      }

  // Reactions are stored separately from message text and composer emoji controls.
  // The picker uses standard Unicode emoji graphemes supported by modern Android/iOS browsers.
  const btQuickReactionEmojis = ["❤️","😂","😭","🥹","😍","🔥","💀","👀","👍","🫶","👏","🙌","🥰","✨","💜"];
  const btPublicQuickReactionEmojis = ["❤️","😂","😭","🥹","😍","🔥","💀","👀","👍","🫶"];
  const btMoreReactionEmojis = [
    "👍","👎","🫶","👏","🙌","🤝","🙏","💪","🫡","🤗","🤔","🤨","😐","😑","🙄","😏",
    "😳","🥺","🥰","😘","😚","😋","😜","🤪","😝","🤣","🥲","😊","😁","😆","😅","😉",
    "😎","🤓","🤩","🥳","😮","😲","😱","😤","😡","🤬","😢","☹️","🙁","😞","😔","😟",
    "😣","😖","😫","😭","😴","🤤","🤧","🤒","🤕","🤢","🤮","🥴","😵","🤯","🥶","🥵",
    "💜","💙","💚","💛","🧡","🩷","🩵","🤍","🖤","🤎","💔","❤️‍🔥","❤️‍🩹","💕","💞","💓",
    "💗","💖","💘","💝","💟","❣️","💯","💢","💥","💫","💦","💨","💤","✨","⭐","🌟",
    "🎉","🎊","🎈","🎁","🏆","🥇","🗣️","👑","💅","🤡","👻","💀","☠️","👽","🤖",
    "🐱","🐶","🐸","🐼","🐻","🦋","🌈","🌸","🌷","🌹","🌻","🍀","🌙","☀️","⚡","🔥",
    "🍓","🍒","🍑","🍉","🍇","🍰","🧋","☕","🍿","🎧","🎵","🎶","📸","💌","💬","🫧"
  ];
  let btActiveReactionPicker = null;
  function closeBubbleReactionPicker() {
    if (btActiveReactionPicker) btActiveReactionPicker.remove();
    btActiveReactionPicker = null;
  }
  const btReactionRefreshVersions = new WeakMap();
  async function refreshBubbleReactions(item, message, kind) {
    if (!item || !message || !client) return;
    // Local updates and Supabase realtime can request the same refresh together.
    // Only the newest request for this message bubble may render its result.
    const refreshVersion = (btReactionRefreshVersions.get(item) || 0) + 1;
    btReactionRefreshVersions.set(item, refreshVersion);
    const isLatestRefresh = () => btReactionRefreshVersions.get(item) === refreshVersion;
    const dm = kind === "dm";
    const table = dm ? "dm_message_reactions" : "chat_message_reactions";
    const {data,error} = await client.from(table).select("emoji,user_id").eq("message_id",message.id);
    if (error) { console.warn("Could not load message reactions:",error); return {error}; }
    if (!isLatestRefresh()) return;
    let list=item.querySelector(".bt-message-reaction-list");
    if(!list){list=document.createElement("div");list.className="bt-message-reaction-list";list.style.cssText="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px";const actions=item.querySelector(dm?".bt-dm-message-actions":".online-message-actions");if(actions)actions.before(list);else item.appendChild(list);}
    list.replaceChildren();
    const grouped=new Map();
    for(const row of data||[]){if(!grouped.has(row.emoji))grouped.set(row.emoji,[]);grouped.get(row.emoji).push(row.user_id);}
    const reactingIds=[...new Set([...grouped.values()].flat())];
    let reactingNames=new Map();
    if(reactingIds.length){
      const {data:names}=await client.from("chat_profiles").select("user_id,display_name").in("user_id",reactingIds);
      if (!isLatestRefresh()) return;
      for(const person of names||[])reactingNames.set(person.user_id,person.display_name||"Tambay");
    }
    for(const [emoji,users] of grouped){
      const pill=document.createElement("button");pill.type="button";pill.textContent=emoji+" "+users.length;
      pill.className="bt-message-reaction-pill"+(users.includes(currentUser.id)?" is-mine":"");
      pill.title=users.map(id=>reactingNames.get(id)||"Member").join(", ")+" · tap to toggle yours";
      pill.style.cssText="border:1px solid rgba(190,150,230,.3);border-radius:999px;padding:3px 8px;background:"+(users.includes(currentUser.id)?"rgba(190,140,255,.32)":"rgba(160,120,220,.16)")+";color:inherit;font:inherit;font-size:12px;cursor:pointer";
      pill.onclick=async event=>{event.stopPropagation();try{if(users.includes(currentUser.id)){const {error:e}=await client.from(table).delete().eq("message_id",message.id).eq("user_id",currentUser.id).eq("emoji",emoji);if(e)throw e;}else{const row=dm?{message_id:message.id,conversation_id:message.conversation_id,user_id:currentUser.id,emoji}:{message_id:message.id,room_id:message.room_id||currentRoom?.id,user_id:currentUser.id,emoji};const {error:e}=await client.from(table).insert(row);if(e&&e.code!=="23505")throw e;if(!e)window.btPushActivityNotification?.(dm?"dm_reaction":"chat_reaction",dm?"dm_message":"chat_message",message.id);}const refreshed=await refreshBubbleReactions(item,message,kind);if(refreshed?.error)throw refreshed.error;}catch(e){console.warn("Reaction update failed:",e);alert("Could not update this reaction: "+(e?.message||"Please try again."));}};
      list.appendChild(pill);
    }
    list.hidden=!grouped.size;
  }
  function showBubbleReactionPicker(item,message,kind){
    if(!item||!message||!currentUser)return;
    closeBubbleReactionPicker();
    const picker=document.createElement("div");
    picker.className="bt-bubble-reaction-picker";
    picker.setAttribute("role","group");
    picker.setAttribute("aria-label","React to message");
    picker.style.cssText="position:fixed;z-index:2147483647;display:flex;flex-wrap:wrap;align-content:flex-start;gap:5px;width:max-content;max-width:min(330px,calc(100vw - 24px));max-height:min(48vh,360px);overflow-y:auto;overscroll-behavior:contain;padding:8px;border:1px solid rgba(205,170,245,.35);border-radius:18px;background:#211a2b;box-shadow:0 10px 35px rgba(0,0,0,.38)";
    const add=async emoji=>{
      try{
        const dm=kind==="dm",table=dm?"dm_message_reactions":"chat_message_reactions";
        if(dm&&(!message.conversation_id||String(message.conversation_id)!==String(dmActiveConversation)))throw new Error("This message is not linked to the active DM conversation. Reopen the conversation and try again.");
        const {data:existing,error:readError}=await client.from(table).select("emoji").eq("message_id",message.id).eq("user_id",currentUser.id).eq("emoji",emoji).maybeSingle();
        if(readError)throw readError;
        if(existing){
          const {error}=await client.from(table).delete().eq("message_id",message.id).eq("user_id",currentUser.id).eq("emoji",emoji);
          if(error)throw error;
        }else{
          const row=dm?{message_id:message.id,conversation_id:message.conversation_id,user_id:currentUser.id,emoji}:{message_id:message.id,room_id:message.room_id||currentRoom?.id,user_id:currentUser.id,emoji};
          const {error}=await client.from(table).insert(row);
          if(error&&error.code!=="23505")throw error;
          if(!error)window.btPushActivityNotification?.(dm?"dm_reaction":"chat_reaction",dm?"dm_message":"chat_message",message.id);
        }
        const refreshed=await refreshBubbleReactions(item,message,kind);
        if(refreshed?.error)throw refreshed.error;
        closeBubbleReactionPicker();
      }catch(e){console.warn("Could not toggle reaction:",e);alert("Could not add your reaction: "+(e?.message||"Please try again."));}
    };
    const render=emoji=>{
      const b=document.createElement("button");b.type="button";b.textContent=emoji;
      b.setAttribute("aria-label","React with "+emoji);b.title="React with "+emoji;
      b.style.cssText="flex:0 0 36px;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:10px;background:rgba(255,255,255,.08);font-size:21px;line-height:1;cursor:pointer;touch-action:manipulation";
      b.onclick=e=>{e.preventDefault();e.stopPropagation();add(emoji);};
      picker.appendChild(b);
    };
    (kind === "dm" ? btQuickReactionEmojis : btPublicQuickReactionEmojis).forEach(render);
    // DM uses a fixed set of 15 quick reactions; no expansion control.
    function positionPicker(){
      const anchor=item.getBoundingClientRect(),bounds=picker.getBoundingClientRect();
      picker.style.left=Math.max(12,Math.min(innerWidth-bounds.width-12,anchor.left))+"px";
      picker.style.top=Math.max(12,Math.min(innerHeight-bounds.height-12,anchor.top-bounds.height-8))+"px";
    }
    document.body.appendChild(picker);
    positionPicker();
    btActiveReactionPicker=picker;
    // Dismiss on completed outside clicks, not pointerdown. On mobile,
    // removing the picker during pointerdown can prevent the emoji button's
    // synthesized click event from firing.
    const dismiss=e=>{
      if(!picker.contains(e.target)){
        closeBubbleReactionPicker();
        document.removeEventListener("click",dismiss,true);
        document.removeEventListener("keydown",onKey,true);
      }
    };
    const onKey=e=>{
      if(e.key==="Escape"){
        closeBubbleReactionPicker();
        document.removeEventListener("click",dismiss,true);
        document.removeEventListener("keydown",onKey,true);
      }
    };
    picker.addEventListener("click",e=>e.stopPropagation());
    setTimeout(()=>{
      document.addEventListener("click",dismiss,true);
      document.addEventListener("keydown",onKey,true);
    },0);
  }
  function attachBubbleReactionGesture(item,message,kind){
    let timer=null,longPressed=false,startX=0,startY=0;
    const cancel=()=>{if(timer)clearTimeout(timer);timer=null;};
    const ignored=target=>!!target?.closest?.("button,a,input,audio,video,textarea,select,.bt-message-reaction-list");
    item.addEventListener("contextmenu",e=>{if(ignored(e.target))return;e.preventDefault();showBubbleReactionPicker(item,message,kind);});
    item.addEventListener("pointerdown",e=>{
      if(ignored(e.target)||e.button===2||e.pointerType==="touch")return;
      longPressed=false;cancel();startX=e.clientX;startY=e.clientY;
      timer=setTimeout(()=>{timer=null;longPressed=true;showBubbleReactionPicker(item,message,kind);},400);
    });
    item.addEventListener("pointermove",e=>{
      if(e.pointerType!=="touch"&&timer&&(Math.abs(e.clientX-startX)>12||Math.abs(e.clientY-startY)>12))cancel();
    });
    // Android/iOS: use native touch events for a reliable long press.
    item.addEventListener("touchstart",e=>{
      if(ignored(e.target)||!e.touches?.length)return;
      const t=e.touches[0];longPressed=false;cancel();startX=t.clientX;startY=t.clientY;
      timer=setTimeout(()=>{timer=null;longPressed=true;showBubbleReactionPicker(item,message,kind);},450);
    },{passive:true});
    item.addEventListener("touchmove",e=>{
      if(!timer||!e.touches?.length)return;
      const t=e.touches[0];
      if(Math.abs(t.clientX-startX)>14||Math.abs(t.clientY-startY)>14)cancel();
    },{passive:true});
    ["touchend","touchcancel","pointerup","pointercancel","pointerleave"].forEach(name=>item.addEventListener(name,cancel));
    item.addEventListener("click",e=>{
      if(longPressed){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation?.();longPressed=false;}
    },true);
  }


  function updateEditedMessageBubble(row, kind) {
    if (!row || !row.id) return;
    const selector = kind === "dm"
      ? '[data-dm-message="' + CSS.escape(String(row.id)) + '"]'
      : '.online-message[data-message-id="' + CSS.escape(String(row.id)) + '"]';
    const item = document.querySelector(selector);
    if (!item) return;
    const content = item.querySelector(kind === "dm" ? ".bt-dm-message-content" : ".online-message-content");
    if (!content) return;
    content.textContent = String(row.content || "");
    let marker = item.querySelector(".bt-message-edited");
    if (!marker) {
      marker = document.createElement("small");
      marker.className = "bt-message-edited";
      marker.textContent = "Edited";
      marker.style.cssText = "display:inline-block;margin:4px 0 0 5px;font-size:10px;opacity:.68;font-style:italic";
      content.after(marker);
    }
  }

  async function beginInlineMessageEdit(message, item, kind, contentNode) {
    if (!message || !item || !contentNode || !currentUser) return;
    const ownerId = kind === "dm" ? message.sender_id : message.user_id;
    const raw = String(message.content || "");
    if (ownerId !== currentUser.id || raw.startsWith("[[PHOTO]]") || raw.startsWith("[[VOICE]]")) return;
    if (item.querySelector(".bt-inline-message-editor")) return;

    const editor = document.createElement("div");
    editor.className = "bt-inline-message-editor";
    editor.style.cssText = "display:grid;gap:7px;margin-top:7px;width:100%";
    const field = document.createElement("textarea");
    field.value = raw;
    field.rows = Math.max(2, Math.min(5, raw.split("\n").length));
    field.setAttribute("aria-label", "Edit your message");
    field.style.cssText = "box-sizing:border-box;width:100%;min-width:0;resize:vertical;padding:9px 10px;border:1px solid rgba(198,154,255,.55);border-radius:10px;background:rgba(12,8,25,.55);color:inherit;font:inherit";
    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;gap:7px;flex-wrap:wrap";
    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "Save edit";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    [save, cancel].forEach(button => {
      button.style.cssText = "min-height:30px;padding:5px 10px;border:1px solid rgba(198,154,255,.28);border-radius:8px;background:rgba(169,139,255,.16);color:inherit;font:inherit;font-size:12px;cursor:pointer";
    });
    controls.append(save, cancel);
    editor.append(field, controls);
    contentNode.hidden = true;
    contentNode.after(editor);
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);

    const close = () => {
      editor.remove();
      contentNode.hidden = false;
    };
    cancel.onclick = close;
    save.onclick = async () => {
      const next = field.value.trim();
      if (!next) {
        field.focus();
        return;
      }
      if (next === raw) {
        close();
        return;
      }
      save.disabled = cancel.disabled = true;
      save.textContent = "Saving…";
      try {
        let query = kind === "dm"
          ? client.from("dm_messages").update({ content: next }).eq("id", message.id)
              .eq("conversation_id", message.conversation_id).eq("sender_id", currentUser.id)
          : client.from("messages").update({ content: next }).eq("id", message.id)
              .eq("user_id", currentUser.id);
        const { data, error } = await query.select("id,content").maybeSingle();
        if (error) throw error;
        if (!data) throw new Error("The message was not updated. Check your connection or message permissions, then try again.");
        message.content = data.content;
        close();
        contentNode.textContent = String(data.content || "");
        updateEditedMessageBubble({ id: message.id, content: data.content }, kind);
        let note = item.querySelector(".bt-message-edit-status");
        if (!note) {
          note = document.createElement("small");
          note.className = "bt-message-edit-status";
          note.style.cssText = "display:block;margin-top:4px;color:#cdb6f4;font-size:11px";
          item.appendChild(note);
        }
        note.textContent = "Message updated";
      } catch (error) {
        save.disabled = cancel.disabled = false;
        save.textContent = "Save edit";
        let note = item.querySelector(".bt-message-edit-status");
        if (!note) {
          note = document.createElement("small");
          note.className = "bt-message-edit-status";
          note.style.cssText = "display:block;margin-top:4px;color:#ffb6c5;font-size:11px";
          editor.after(note);
        }
        note.textContent = error?.message || "Could not update this message.";
      }
    };
  }


  // Shared media album: reads existing chat messages and signs their existing storage paths.
  let btMediaAlbumItems = [];
  let btMediaAlbumScope = null;
  let btMediaAlbumFilter = "all";
  function ensureMediaAlbumStyles() {
    if (document.getElementById("btMediaAlbumStyles")) return;
    const style = document.createElement("style");
    style.id = "btMediaAlbumStyles";
    style.textContent = `
      #btMediaAlbum { position:fixed; inset:0; z-index:2147483647; display:flex; align-items:center; justify-content:center; padding:12px; background:rgba(8,7,17,.82); backdrop-filter:blur(12px); }
      #btMediaAlbum[hidden] { display:none!important; }
      #btMediaAlbum .bt-ma-shell { width:min(920px,100%); max-height:min(88vh,900px); display:flex; flex-direction:column; overflow:hidden; border:1px solid rgba(210,183,255,.22); border-radius:22px; background:linear-gradient(145deg,#211a32,#111827); color:#fff; box-shadow:0 24px 80px rgba(0,0,0,.48); }
      #btMediaAlbum .bt-ma-head { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:16px 18px; border-bottom:1px solid rgba(255,255,255,.1); }
      #btMediaAlbum .bt-ma-head strong { display:block; font:600 19px Georgia,serif; }
      #btMediaAlbum .bt-ma-head small { display:block; margin-top:4px; color:#c5b8d6; font-size:11px; }
      #btMediaAlbum button { font:inherit; cursor:pointer; }
      #btMediaAlbum .bt-ma-close { width:38px; height:38px; border:1px solid rgba(255,255,255,.18); border-radius:12px; background:rgba(255,255,255,.08); color:#fff; font-size:23px; }
      #btMediaAlbum .bt-ma-tabs { display:flex; gap:8px; padding:12px 16px; border-bottom:1px solid rgba(255,255,255,.08); }
      #btMediaAlbum .bt-ma-tab { padding:8px 13px; border:1px solid rgba(255,255,255,.14); border-radius:99px; background:rgba(255,255,255,.05); color:#e9def7; font-size:12px; font-weight:800; }
      #btMediaAlbum .bt-ma-tab[aria-pressed="true"] { background:#d9c2ff; border-color:#d9c2ff; color:#281b3a; }
      #btMediaAlbum .bt-ma-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(132px,1fr)); gap:10px; padding:14px; overflow:auto; overscroll-behavior:contain; }
      #btMediaAlbum .bt-ma-card { min-width:0; overflow:hidden; padding:0; border:1px solid rgba(255,255,255,.12); border-radius:13px; background:rgba(255,255,255,.055); color:#fff; text-align:left; }
      #btMediaAlbum .bt-ma-thumb { display:block; width:100%; aspect-ratio:1; object-fit:cover; background:#151521; }
      #btMediaAlbum .bt-ma-meta { display:block; padding:8px; }
      #btMediaAlbum .bt-ma-meta b { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:11px; }
      #btMediaAlbum .bt-ma-meta small { display:block; margin-top:4px; color:#bfb3d1; font-size:10px; }
      #btMediaAlbum .bt-ma-empty { grid-column:1/-1; padding:36px 14px; color:#c7bad9; text-align:center; font-size:13px; line-height:1.6; }
      #btMediaAlbum .bt-ma-viewer { position:fixed; inset:0; z-index:1; display:flex; align-items:center; justify-content:center; padding:20px; background:rgba(0,0,0,.94); }
      #btMediaAlbum .bt-ma-viewer[hidden] { display:none!important; }
      #btMediaAlbum .bt-ma-viewer-media { max-width:100%; max-height:72vh; object-fit:contain; }
      #btMediaAlbum .bt-ma-viewer-actions { position:absolute; left:12px; right:12px; bottom:max(14px,env(safe-area-inset-bottom)); display:flex; justify-content:center; gap:9px; }
      #btMediaAlbum .bt-ma-viewer-actions button { padding:10px 14px; border:1px solid rgba(255,255,255,.22); border-radius:12px; background:rgba(255,255,255,.12); color:#fff; font-weight:800; }
      #btMediaAlbum .bt-ma-viewer-actions button:last-child { background:#d9c2ff; color:#281b3a; }
      @media(max-width:520px) { #btMediaAlbum { padding:0; align-items:stretch; } #btMediaAlbum .bt-ma-shell { max-height:100%; border-radius:0; padding-bottom:env(safe-area-inset-bottom); } #btMediaAlbum .bt-ma-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:7px; padding:10px; } #btMediaAlbum .bt-ma-meta { padding:6px; } #btMediaAlbum .bt-ma-meta b { font-size:10px; } }
    `;
    document.head.appendChild(style);
  }
  function closeMediaAlbum() {
    const modal = document.getElementById("btMediaAlbum");
    if (modal) modal.hidden = true;
    btMediaAlbumScope = null;
  }
  function renderMediaAlbumGrid() {
    const modal = document.getElementById("btMediaAlbum");
    if (!modal) return;
    const grid = modal.querySelector(".bt-ma-grid");
    grid.replaceChildren();
    const items = btMediaAlbumItems.filter(item => btMediaAlbumFilter === "all" || item.kind === btMediaAlbumFilter);
    if (!items.length) {
      const empty = document.createElement("div"); empty.className = "bt-ma-empty";
      empty.textContent = btMediaAlbumFilter === "videos" ? "No videos have been shared in this conversation yet." : "No shared media here yet. Photos and videos sent in this chat will appear here.";
      grid.appendChild(empty); return;
    }
    for (const item of items) {
      const card = document.createElement("button"); card.type = "button"; card.className = "bt-ma-card";
      const media = item.kind === "videos" ? document.createElement("video") : document.createElement("img");
      media.className = "bt-ma-thumb"; media.src = item.url; media.alt = item.kind === "videos" ? "Shared video" : "Shared photo";
      if (item.kind === "videos") { media.muted = true; media.playsInline = true; media.preload = "metadata"; }
      else media.loading = "lazy";
      const meta = document.createElement("span"); meta.className = "bt-ma-meta";
      const sender = document.createElement("b"); sender.textContent = item.sender || "Tambay";
      const date = document.createElement("small"); date.textContent = item.created_at ? new Date(item.created_at).toLocaleString([], {month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"}) : "";
      meta.append(sender,date); card.append(media,meta);
      card.addEventListener("click", () => showMediaAlbumViewer(item));
      grid.appendChild(card);
    }
  }
  function showMediaAlbumViewer(item) {
    const modal = document.getElementById("btMediaAlbum"); if (!modal) return;
    const viewer = modal.querySelector(".bt-ma-viewer"); const stage = viewer.querySelector(".bt-ma-viewer-stage"); stage.replaceChildren();
    const media = item.kind === "videos" ? document.createElement("video") : document.createElement("img");
    media.className = "bt-ma-viewer-media"; media.src = item.url; media.alt = "Shared " + (item.kind === "videos" ? "video" : "photo");
    if (item.kind === "videos") { media.controls = true; media.autoplay = true; media.playsInline = true; }
    stage.appendChild(media);
    viewer.querySelector(".bt-ma-viewer-caption").textContent = (item.sender || "Tambay") + " · " + (item.created_at ? new Date(item.created_at).toLocaleString() : "");
    viewer.hidden = false;
    viewer.querySelector("[data-ma-back]").onclick = () => { const v=stage.querySelector("video"); if(v)v.pause(); viewer.hidden=true; modal.hidden=false; };
    viewer.querySelector("[data-ma-jump]").onclick = async () => {
      const scope = btMediaAlbumScope;
      const v=stage.querySelector("video"); if(v)v.pause();
      viewer.hidden=true; modal.hidden=true;
      try {
        if (scope?.kind === "dm") {
          let target = document.querySelector('#btDmMessages [data-dm-message="' + CSS.escape(String(item.id)) + '"]');
          if (!target) {
            const {data,error}=await client.from("dm_messages").select("id,conversation_id,sender_id,content,created_at,reply_to").eq("id",item.id).eq("conversation_id",scope.id).maybeSingle();
            if(error)throw error; if(data) { await appendDmMessage(data); const box=$("btDmMessages"); const bubbles=[...box.querySelectorAll(".bt-dm-bubble")].sort((a,b)=>(Date.parse(a.dataset.createdAt||"")||0)-(Date.parse(b.dataset.createdAt||"")||0)); bubbles.forEach(el=>box.appendChild(el)); }
            target=document.querySelector('#btDmMessages [data-dm-message="' + CSS.escape(String(item.id)) + '"]');
          }
          if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.classList.add("bt-dm-quote-target");}
        } else if (scope?.kind === "room") {
          let target=document.querySelector('#onlineMessages [data-message-id="' + CSS.escape(String(item.id)) + '"]');
          if(!target) {
            const {data,error}=await client.from("messages").select("id,user_id,content,created_at,reply_to").eq("id",item.id).eq("room_id",scope.id).maybeSingle();
            if(error)throw error; if(data)await appendMessage(data,false,false);
            target=document.querySelector('#onlineMessages [data-message-id="' + CSS.escape(String(item.id)) + '"]');
          }
          if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.classList.add("bt-dm-quote-target");}
        }
      } catch(error) { console.warn("Could not jump to the original media message:",error); }
    };
  }
  async function openMediaAlbum(kind, id, title) {
    if (!client || !currentUser || !id) return;
    ensureMediaAlbumStyles();
    let modal=document.getElementById("btMediaAlbum");
    if(!modal) {
      modal=document.createElement("div"); modal.id="btMediaAlbum"; modal.hidden=true;
      modal.innerHTML='<section class="bt-ma-shell" role="dialog" aria-modal="true" aria-label="Shared media album"><header class="bt-ma-head"><div><strong>Media album</strong><small class="bt-ma-subtitle">Shared in this conversation</small></div><button type="button" class="bt-ma-close" aria-label="Close media album">×</button></header><nav class="bt-ma-tabs" aria-label="Media filters"><button type="button" class="bt-ma-tab" data-ma-filter="all" aria-pressed="true">All</button><button type="button" class="bt-ma-tab" data-ma-filter="photos" aria-pressed="false">Photos</button><button type="button" class="bt-ma-tab" data-ma-filter="videos" aria-pressed="false">Videos</button></nav><div class="bt-ma-grid" aria-live="polite"><div class="bt-ma-empty">Loading shared media…</div></div><div class="bt-ma-viewer" hidden><div class="bt-ma-viewer-stage"></div><div class="bt-ma-viewer-actions"><button type="button" data-ma-back>Back to album</button><button type="button" data-ma-jump>Jump to message</button></div><span class="bt-ma-viewer-caption" style="position:absolute;top:16px;left:16px;right:16px;text-align:center;color:#fff;font-size:12px"></span></div></section>';
      document.body.appendChild(modal);
      modal.querySelector(".bt-ma-close").onclick=closeMediaAlbum;
      modal.addEventListener("click",event=>{if(event.target===modal)closeMediaAlbum();});
      modal.querySelectorAll("[data-ma-filter]").forEach(button=>button.addEventListener("click",()=>{btMediaAlbumFilter=button.dataset.maFilter;modal.querySelectorAll("[data-ma-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));renderMediaAlbumGrid();}));
    }
    btMediaAlbumScope={kind,id:String(id)}; btMediaAlbumFilter="all"; btMediaAlbumItems=[];
    modal.querySelector(".bt-ma-subtitle").textContent=title+" · Photos and videos shared here";
    modal.querySelector(".bt-ma-grid").innerHTML='<div class="bt-ma-empty">Loading shared media…</div>';
    modal.querySelector(".bt-ma-viewer").hidden=true; modal.hidden=false;
    try {
      const table=kind==="dm"?"dm_messages":"messages",scopeCol=kind==="dm"?"conversation_id":"room_id",bucket=kind==="dm"?"dm-media":"chat-photos";
      const rows=[];
      for(const marker of ["[[PHOTO]]","[[VIDEO]]"]) {
        let offset=0;
        while(true) {
          let query=client.from(table).select(kind==="dm"?"id,conversation_id,sender_id,content,created_at":"id,room_id,user_id,content,created_at").eq(scopeCol,id).like("content",marker+"%").order("created_at",{ascending:false}).range(offset,offset+499);
          const {data,error}=await query;if(error)throw error;
          rows.push(...(data||[]));if(!data||data.length<500)break;offset+=500;
        }
      }
      rows.sort((a,b)=>(Date.parse(b.created_at||"")||0)-(Date.parse(a.created_at||"")||0));
      const paths=rows.map(row=>String(row.content).slice(row.content.indexOf("]]")+2));
      const {data:signed,error:signedError}=paths.length?await client.storage.from(bucket).createSignedUrls(paths,3600):{data:[],error:null};
      if(signedError)throw signedError;
      for(let i=0;i<rows.length;i++) {
        const row=rows[i],raw=String(row.content||""),path=raw.slice(raw.indexOf("]]")+2),signedUrl=(signed||[]).find(entry=>entry.path===path)?.signedUrl;
        if(!signedUrl)continue;
        let sender="You";
        if(kind==="dm") sender=row.sender_id===currentUser.id?"You":(dmActivePeer?.profile?.display_name||"Them");
        else {const p=await getMessageProfile(row.user_id);sender=row.user_id===currentUser.id?"You":(p.display_name||"Tambay");}
        btMediaAlbumItems.push({id:row.id,kind:raw.startsWith("[[VIDEO]]")?"videos":"photos",url:signedUrl,sender,created_at:row.created_at});
      }
      if(btMediaAlbumScope?.kind!==kind||btMediaAlbumScope?.id!==String(id))return;
      renderMediaAlbumGrid();
    } catch(error) {
      const grid=modal.querySelector(".bt-ma-grid");grid.replaceChildren();const msg=document.createElement("div");msg.className="bt-ma-empty";msg.textContent=error?.message||"Could not load the shared media album.";grid.appendChild(msg);
    }
  }
  document.addEventListener("click", event => {
    const button=event.target instanceof Element?event.target.closest("[data-open-media-album]"):null;
    if(!button)return;
    event.preventDefault();event.stopPropagation();
    const kind=button.dataset.openMediaAlbum;
    if(kind==="dm"&&dmActiveConversation)openMediaAlbum("dm",dmActiveConversation,dmActivePeer?.profile?.display_name||"Private chat");
    if(kind==="room"&&currentRoom)openMediaAlbum("room",currentRoom.id,currentRoom.name||"Chatroom");
  }, true);

  async function appendMessage(message, notify = false, markRead = true) {
    if (!message) return;
    message = { ...message, room_id: message.room_id || currentRoom?.id };
    const id = String(message.id);
    if (messageIds.has(id)) return;
    messageIds.add(id);

    const mine = message.user_id === currentUser.id;

    if (
      notify &&
      !mine &&
      document.hidden &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      backgroundNotificationCount++;

      const cachedSender = profileCache.get(message.user_id);
      const notificationName = cachedSender?.display_name || "New message";
      const rawMessagePreview = String(message.content || "");
      const messagePreview = rawMessagePreview.startsWith("[[VOICE]]") ? "🎙️ Voice message" :
        rawMessagePreview.startsWith("[[PHOTO]]") ? "📷 Photo" : rawMessagePreview.startsWith("[[STICKER]]") ? "✨ Sticker" : rawMessagePreview.startsWith("[[MEME]]") ? "😂 Meme" : rawMessagePreview.slice(0, 180);
      const count = backgroundNotificationCount;

      notificationQueue = notificationQueue
        .then(async () => {
          const registration = await navigator.serviceWorker.ready;

          await registration.showNotification(
            currentRoom?.name || "Online Tambayan",
            {
              body: count === 1
                ? `${notificationName}: ${messagePreview}`
                : `${count} new messages · Latest: ${notificationName}: ${messagePreview}`,
              tag: "tambayan-room-" + (currentRoom?.id || "chat"),
              renotify: true,
              timestamp: Date.now(),
              data: { roomId: currentRoom?.id || null, messageId: id, url: "./" }
            }
          );
        })
        .catch(error => {
          console.warn("Could not show notification:", error);
        });
    }

    const sender = await getMessageProfile(message.user_id);
    const who = mine ? profile.display_name : sender.display_name;
    const avatar = mine ? profile.avatar : sender.avatar;

    const item = document.createElement("div");
    item.className = "online-message bt-message-enter" + (mine ? " is-mine" : " is-other");
    item.dataset.messageId = id;
    item.dataset.createdAt = message.created_at || "";

    const time = message.created_at ? new Date(message.created_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    }) : "";

    item.innerHTML = `
      <small>
        <span aria-hidden="true">${safeText(avatar || "💜")}</span>
        <strong>${safeText(who || "Tambay")}</strong>
        · ${safeText(time)}
      </small>
      <div class="online-message-content">${safeText(message.content)}</div>
      <div class="online-message-actions">${mine && !String(message.content || "").startsWith("[[PHOTO]]") && !String(message.content || "").startsWith("[[VOICE]]") && !String(message.content || "").startsWith("[[STICKER]]") ? `<button type="button" class="online-edit-button">✎ Edit</button>` : ""}<button type="button" class="online-reply-button">↩ Reply</button><button type="button" class="online-react-button" aria-label="React to message">☺ React</button>${mine && String(message.content || "").startsWith("[[PHOTO]]") ? `<button type="button" class="online-delete-photo-button">Delete for everyone</button>` : ""}</div>
      ${mine ? `<span class="online-message-receipt">${receiptMessageIds.has(id) ? "✓✓ Seen" : "✓ Sent"}</span>` : ""}
    `;
    if (message.reply_to) {
      const quoted = await client.from("messages").select("id,user_id,content").eq("id", message.reply_to).maybeSingle();
      if (quoted.data) {
        const quotedProfile = await getMessageProfile(quoted.data.user_id);
        const quote = document.createElement("button");
        quote.type = "button";
        quote.className = "online-reply-preview";
        const quotedContent = String(quoted.data.content || "");
        const quotedPreview = quotedContent.startsWith("[[PHOTO]]") ? "📷 Photo" :
          quotedContent.startsWith("[[VOICE]]") ? "🎙️ Voice message" : quotedContent.startsWith("[[STICKER]]") ? "✨ Sticker" : quotedContent.startsWith("[[MEME]]") ? "😂 Meme" : quotedContent.slice(0, 100);
        quote.textContent = (quotedProfile.display_name || "Tambay") + ": " + quotedPreview;
        quote.style.cssText = "display:block;width:100%;text-align:left;margin:6px 0;padding:7px 10px;border-left:3px solid #c69aff;border-radius:8px;background:rgba(160,110,220,.12);color:inherit;font-size:12px;";
        quote.onclick = () => {
          const original = document.querySelector('.online-message[data-message-id="' + String(quoted.data.id) + '"]');
          if (original) original.scrollIntoView({ behavior: "smooth", block: "center" });
        };
        item.insertBefore(quote, item.querySelector(".online-message-content"));
      }
    }
    const contentEl = item.querySelector(".online-message-content");
    // Message colors are controlled by the active personal theme CSS.
    item.querySelector(".online-reply-button").onclick = () => { replyToMessage = { id: message.id, senderName: who || "Tambay", content: message.content || "" }; renderReplyComposer(); $("onlineMessageInput").focus(); };
    item.querySelector(".online-react-button").onclick = event => { event.preventDefault(); event.stopPropagation(); showBubbleReactionPicker(item,message,"room"); };
    const editButton = item.querySelector(".online-edit-button");
    if (editButton) editButton.onclick = () => beginInlineMessageEdit(message, item, "room", contentEl);
    const deleteButton = item.querySelector(".online-delete-photo-button");
    if (deleteButton) deleteButton.onclick = () => deleteOwnPhoto(message, item);

if (String(message.content || "").startsWith("[[VOICE]]")) {
  const path = message.content.slice(9);
  const { data, error } = await client.storage.from("chat-voice").createSignedUrl(path, 3600);
  contentEl.textContent = "";
  if (!error && data?.signedUrl) {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "metadata";
    audio.src = data.signedUrl;
    audio.className = "online-chat-voice";
    audio.setAttribute("aria-label", "Voice message");
    contentEl.appendChild(audio);
  } else {
    contentEl.textContent = "🎙️ Voice message unavailable";
  }
} else if (String(message.content || "").startsWith("[[MEME]]")) {
  const memeId = String(message.content || "").slice(8);
  const meme = window.BTMemeCatalog?.find(item => item.id === memeId);
  contentEl.textContent = "";
  if (meme) {
    const img = document.createElement("img");
    img.src = meme.src; img.alt = meme.label + " meme";
    img.className = "bt-meme-message"; img.loading = "lazy";
    contentEl.appendChild(img);
  } else contentEl.textContent = "😂 Meme";
} else if (String(message.content || "").startsWith("[[STICKER]]")) {
  const stickerId = String(message.content || "").slice(11);
  const sticker = window.BTStickerCatalog?.find(item => item.id === stickerId);
  contentEl.textContent = "";
  if (sticker) {
    const img = document.createElement("img");
    img.src = sticker.src; img.alt = sticker.label + " sticker";
    img.className = "bt-sticker-message"; img.loading = "lazy";
    contentEl.appendChild(img);
  } else contentEl.textContent = "✨ Sticker";
} else if (String(message.content || "").startsWith("[[VIDEO]]")) {
  const path = message.content.slice(9);
  const { data, error } = await client.storage.from("chat-photos").createSignedUrl(path, 3600);
  contentEl.textContent = "";
  if (!error && data?.signedUrl) {
    const video = document.createElement("video"); video.src = data.signedUrl; video.controls = true; video.playsInline = true; video.preload = "metadata"; video.className = "online-chat-photo"; contentEl.appendChild(video);
  } else contentEl.textContent = "🎬 Video unavailable";
} else if (String(message.content || "").startsWith("[[PHOTO]]")) {
  const path = message.content.slice(9);

  const { data, error } = await client.storage
    .from("chat-photos")
    .createSignedUrl(path, 3600);

  contentEl.textContent = "";

  if (!error && data?.signedUrl) {
    const img = document.createElement("img");
    img.src = data.signedUrl;
    img.alt = "Chat photo";
    img.className = "online-chat-photo";
    img.onclick = () => showPhotoPreview(data.signedUrl);
    contentEl.appendChild(img);
  } else {
    contentEl.textContent = "📷 Photo unavailable";
  }
}
        const messageList = $("onlineMessages");
    const wasNearBottom =
      messageList.scrollHeight - messageList.scrollTop - messageList.clientHeight < 80;

    const incomingTime = Date.parse(message.created_at || "");
    const existingItems = Array.from(messageList.querySelectorAll(".online-message"));
    const insertBefore = existingItems.find(existing => {
      const existingTime = Date.parse(existing.dataset.createdAt || "");
      if (Number.isFinite(incomingTime) && Number.isFinite(existingTime) && incomingTime !== existingTime) {
        return existingTime > incomingTime;
      }
      return String(existing.dataset.messageId || "").localeCompare(id) > 0;
    });

    if (insertBefore) messageList.insertBefore(item, insertBefore);
    else messageList.appendChild(item);

    attachBubbleReactionGesture(item,message,"room");
    refreshBubbleReactions(item,message,"room");
    if (wasNearBottom) {
      messageList.scrollTop = messageList.scrollHeight;
    }
    if (!mine && markRead) await markMessageRead(message);
  }
  
  function renderMembers() {
    if (!roomChannel) return;
    const state = roomChannel.presenceState();
    const people = Object.values(state).flat().filter((person, index, all) =>
      all.findIndex(other => other.user_id === person.user_id) === index
    );
    $("onlineMembers").innerHTML = people.length ? people.map(person => `
      <div class="online-member">
        ${safeText(person.avatar || "💜")}
        ${safeText(person.display_name || "Tambay")}
        ${person.user_id === currentUser.id ? "<small>(you)</small>" : ""}
      </div>
    `).join("") : '<span class="online-muted">You\'re the first one here. Invite a friend!</span>';
  }

  function normalizeTypingName(value) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (value && typeof value === "object") {
      const names = [
        value.display_name, value.name, value.nickname, value.username,
        value.user?.display_name, value.profile?.display_name
      ];
      for (const name of names) if (typeof name === "string" && name.trim()) return name.trim();
    }
    return "Someone";
  }

  function updateTypingDisplay() {
    const people = Array.from(typingUsers.values())
      .map(person => normalizeTypingName(person?.name)).filter(Boolean);
    const indicator = $("onlineTypingIndicator");
    if (!indicator) return;
    if (!people.length) indicator.textContent = "";
    else if (people.length === 1) indicator.textContent = "✨ " + people[0] + " is typing...";
    else if (people.length === 2) indicator.textContent = "✨ " + people[0] + " and " + people[1] + " are typing...";
    else indicator.textContent = "✨ Several people are typing...";
  }

  function handleTyping(payload) {
    const data = payload?.payload || payload;
    if (!data || typeof data !== "object" || !data.user_id) return;
    if (data.user_id === currentUser.id) return;
    const userId = data.user_id;
    if (typingUsers.has(userId)) {
      clearTimeout(typingUsers.get(userId).timer);
      typingUsers.delete(userId);
    }
    if (data.is_typing) {
      const timer = setTimeout(() => {
        typingUsers.delete(userId);
        updateTypingDisplay();
      }, 2500);
      typingUsers.set(userId, { name: normalizeTypingName(data.display_name), timer });
    }
    updateTypingDisplay();
  }

  async function broadcastTyping(typing) {
    if (!roomChannel || !currentRoom) return;
    try {
      const result = await roomChannel.send({
        type: "broadcast", event: "typing",
        payload: {
          user_id: currentUser.id,
          display_name: profile.display_name,
          is_typing: typing
        }
      });
      if (result !== "ok") console.warn("Typing broadcast result:", result);
    } catch (error) {
      console.error("Typing broadcast failed:", error);
    }
  }

  function handleMessageTyping() {
    const input = $("onlineMessageInput");
    if (!input.value.trim()) {
      clearTimeout(typingTimer);
      typingTimer = null;
      if (isTyping) {
        isTyping = false;
        broadcastTyping(false);
      }
      return;
    }
    // Send one "typing" signal per typing burst instead of a network
    // broadcast on every keystroke. Keep the expiry timer fresh locally.
    if (!isTyping) {
      isTyping = true;
      broadcastTyping(true);
    }
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      isTyping = false;
      broadcastTyping(false);
    }, 1800);
  }
  function clearVoicePreview() {
    const preview = $("onlineVoicePreview");
    const audio = $("onlineVoicePreviewAudio");
    if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    voicePreviewUrl = null;
    voicePreviewBlob = null;
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
    if (preview) preview.hidden = true;
  }

  function stopVoiceRecording() {
    if (voiceStopTimer) { clearTimeout(voiceStopTimer); voiceStopTimer = null; }
    if (voiceRecorder && voiceRecorder.state !== "inactive") voiceRecorder.stop();
  }

  async function startVoiceRecording() {
    if (!currentRoom || !currentUser) { status("Join a chatroom before recording.", true); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      status("Voice recording isn't supported in this browser. Try an updated Chrome or Safari.", true);
      return;
    }
    try {
      clearVoicePreview();
      voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeCandidates = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];
      const selectedMime = mimeCandidates.find(type => MediaRecorder.isTypeSupported?.(type));
      voiceRecorder = selectedMime ? new MediaRecorder(voiceStream, { mimeType: selectedMime }) : new MediaRecorder(voiceStream);
      voiceChunks = [];
      voiceRecorder.ondataavailable = event => { if (event.data?.size) voiceChunks.push(event.data); };
      voiceRecorder.onstop = () => {
        const mime = voiceRecorder?.mimeType || voiceChunks[0]?.type || "audio/webm";
        voicePreviewBlob = new Blob(voiceChunks, { type: mime });
        voiceChunks = [];
        if (voiceStream) voiceStream.getTracks().forEach(track => track.stop());
        voiceStream = null;
        voiceRecorder = null;
        if (voiceStopTimer) { clearTimeout(voiceStopTimer); voiceStopTimer = null; }
        $("onlineVoiceRecordingStatus").hidden = true;
        const recordButton = $("onlineVoiceRecordButton");
        if (recordButton) { recordButton.textContent = "🎙️"; recordButton.title = "Record a voice message"; recordButton.setAttribute("aria-label", "Start voice recording"); }
        if (!voicePreviewBlob.size) { status("No audio was recorded. Please try again.", true); return; }
        if (voicePreviewBlob.size > 10 * 1024 * 1024) { clearVoicePreview(); status("Voice message must be 10MB or smaller.", true); return; }
        voicePreviewUrl = URL.createObjectURL(voicePreviewBlob);
        $("onlineVoicePreviewAudio").src = voicePreviewUrl;
        $("onlineVoicePreview").hidden = false;
        status("Listen to your recording, then send it or discard it.");
      };
      voiceRecorder.start();
      $("onlineVoiceRecordingStatus").hidden = false;
      const recordButton = $("onlineVoiceRecordButton");
      recordButton.textContent = "■";
      recordButton.title = "Stop recording";
      recordButton.setAttribute("aria-label", "Stop voice recording");
      status("Recording voice message…");
      voiceStopTimer = setTimeout(() => stopVoiceRecording(), 120000);
    } catch (error) {
      if (voiceStream) voiceStream.getTracks().forEach(track => track.stop());
      voiceStream = null;
      voiceRecorder = null;
      $("onlineVoiceRecordingStatus").hidden = true;
      const recordButton = $("onlineVoiceRecordButton");
      if (recordButton) { recordButton.textContent = "🎙️"; recordButton.title = "Record a voice message"; }
      status(error.name === "NotAllowedError" ? "Please allow microphone access to record a voice message." : (error.message || "Couldn't start voice recording."), true);
    }
  }

  async function sendVoiceMessage(blob) {
    if (!client || !currentRoom || !currentUser || !blob) return;
    if (blob.size > 10 * 1024 * 1024) throw new Error("Voice message must be 10MB or smaller.");
    const mime = (blob.type || "audio/webm").split(";")[0].toLowerCase();
    const extension = mime === "audio/mp4" ? "m4a" :
      mime === "audio/ogg" ? "ogg" : mime === "audio/mpeg" ? "mp3" :
      mime === "audio/wav" ? "wav" : "webm";
    const path = `${currentRoom.id}/${currentUser.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await client.storage.from("chat-voice").upload(path, blob, {
      contentType: mime, upsert: false
    });
    if (uploadError) throw uploadError;
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: `[[VOICE]]${path}`,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id").single();
    if (error) {
      await client.storage.from("chat-voice").remove([path]);
      throw error;
    }
    replyToMessage = null;
    renderReplyComposer();
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  async function sendPhoto(file) {
  if (!client || !currentRoom || !currentUser) return;

  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Photo must be 5MB or smaller.");
  }

  const extension = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${currentRoom.id}/${currentUser.id}/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await client.storage
    .from("chat-photos")
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if (uploadError) throw uploadError;

  const { data: insertedPhoto, error } = await client.from("messages").insert({
    room_id: currentRoom.id,
    user_id: currentUser.id,
    content: `[[PHOTO]]${path}`
  }).select("id").single();

  if (error) throw error;
  notifyRoomMembers(currentRoom.id, insertedPhoto.id);
      }


  async function notifyRoomJoin(roomId) {
    if (!client || !roomId || !currentUser) return;
    try {
      let senderEndpoint = null;
      if ("serviceWorker" in navigator && "PushManager" in window) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        senderEndpoint = subscription?.endpoint || null;
      }
      const { data, error } = await client.functions.invoke("send-room-join-push", {
        body: { room_id: roomId, sender_endpoint: senderEndpoint }
      });
      if (error) console.warn("Room-join notification request failed:", error);
      else console.info("Room-join push diagnostics:", data);
    } catch (error) {
      console.warn("Room-join notification could not be requested:", error);
    }
  }

  async function notifyRoomMembers(roomId, messageId) {
    if (!client || !roomId || !messageId) return;
    try {
      let senderEndpoint = null;
      if ("serviceWorker" in navigator && "PushManager" in window) {
        try {
          const registration = await navigator.serviceWorker.ready;
          const subscription = await registration.pushManager.getSubscription();
          senderEndpoint = subscription?.endpoint || null;
        } catch (subscriptionError) {
          console.warn("Could not identify this device's push endpoint:", subscriptionError);
        }
      }
      const { data, error } = await client.functions.invoke("send-chat-push", {
        body: { room_id: roomId, message_id: messageId, sender_endpoint: senderEndpoint, sender_origin: location.origin }
      });
      if (error) {
        console.warn("Chat push delivery could not be requested:", error);
        status("Message sent, but the chatroom notification request failed. Please try again later.", true);
        return;
      }

      // Surface the server-side delivery counts so a successful message send
      // cannot hide a missing recipient subscription or a push-provider failure.
      console.info("Chatroom push diagnostics:", data);
      if (data && data.recipientMembers > 0 && data.registeredRecipientDevices === 0) {
        status("Message sent, but no other room members have registered chat notifications on this device/account yet.", true);
      } else if (data && data.attempted > 0 && data.sent === 0) {
        status("Message sent, but chatroom push delivery failed. We'll use the delivery diagnostics to investigate.", true);
      } else if (data && data.sent > 0) {
        status("Message sent! Chatroom notification sent to " + data.sent + " device(s).");
      }
    } catch (error) {
      console.warn("Chat push delivery could not be requested:", error);
    }
  }

  async function sendStickerToRoom(stickerId) {
    if (!client || !currentRoom || !currentUser) throw new Error("Open a chatroom first.");
    const sticker = window.BTStickerCatalog?.find(item => item.id === stickerId);
    if (!sticker) throw new Error("Sticker not found.");
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: "[[STICKER]]" + stickerId,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id").single();
    if (error) throw error;
    replyToMessage = null; renderReplyComposer();
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  async function sendMemeToRoom(memeId) {
    if (!client || !currentRoom || !currentUser) throw new Error("Open a chatroom first.");
    if (!window.BTMemeCatalog?.some(item => item.id === memeId)) throw new Error("Meme not found.");
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: "[[MEME]]" + memeId,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id").single();
    if (error) throw error;
    replyToMessage = null; renderReplyComposer();
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  async function sendMessage(content) {
    if (!client || !currentRoom) return;
    const text = String(content || "").trim().slice(0, 1000);
    if (!text) return;
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: text,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id").single();
    replyToMessage = null;
    renderReplyComposer();
    if (error) throw error;
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  function renderReplyComposer() {
    const banner = $("onlineReplyComposer"); if (!banner) return;
    if (!replyToMessage) { banner.hidden = true; banner.textContent = ""; return; }
    const replyContent = String(replyToMessage.content);
    const preview = replyContent.startsWith("[[PHOTO]]") ? "📷 Photo" :
      replyContent.startsWith("[[VOICE]]") ? "🎙️ Voice message" : replyContent.startsWith("[[MEME]]") ? "😂 Meme" : replyContent.startsWith("[[STICKER]]") ? "✨ Sticker" : replyContent.slice(0, 100);
    banner.hidden = false; banner.textContent = "Replying to " + replyToMessage.senderName + ": " + preview + "  ×";
    banner.onclick = () => { replyToMessage = null; renderReplyComposer(); };
  }
  async function deleteOwnPhoto(message, item) {
    if (!message || message.user_id !== currentUser.id || !String(message.content || "").startsWith("[[PHOTO]]")) return;
    if (!window.confirm("Delete this photo for everyone in the chatroom?")) return;
    const path = String(message.content).slice(9); const button = item.querySelector(".online-delete-photo-button"); if (button) button.disabled = true;
    try {
      const result = await client.from("messages").delete().eq("id", message.id).eq("user_id", currentUser.id); if (result.error) throw result.error;
      const storageResult = await client.storage.from("chat-photos").remove([path]); item.remove(); messageIds.delete(String(message.id));
      status(storageResult.error ? "Photo removed from chat; storage cleanup needs attention." : "Photo deleted for everyone.");
    } catch (error) { if (button) button.disabled = false; status(error.message || "Photo could not be deleted.", true); }
  }

(() => {
  "use strict";

  // Install the Inbox tap listener before any feature initialization runs.
  // The handler resolves its dependencies only when the user taps, after the
  // rest of this script has had a chance to finish initializing.
  window.addEventListener("click", function (event) {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    const launcher = target?.closest("#btDmLauncher");
    if (!launcher) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation?.();
    try {
      ensureDmDock();
      const panel = document.getElementById("btDmPanel");
      if (!panel) throw new Error("Inbox panel could not be created.");
      panel.hidden = !panel.hidden;
      launcher.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
      if (!panel.hidden) {
        if (currentUser && !currentUser.is_anonymous) {
          loadDmDirectory().catch(error => {
            console.error("[BT INBOX] Could not load inbox:", error);
            const list = document.getElementById("btDmList");
            if (list) list.textContent = error?.message || "Couldn't load your inbox. Please try again.";
          });
        } else {
          const list = document.getElementById("btDmList");
          if (list) list.innerHTML = '<p style="padding:12px;color:#c6b5d7">Please log in to view your private messages.</p>';
        }
      }
    } catch (error) {
      console.error("[BT INBOX] Launcher failed:", error);
      const list = document.getElementById("btDmList");
      if (list) list.textContent = error?.message || "The inbox could not open.";
    }
  }, true);

  const SUPABASE_URL = "https://lieisalrqexbqvgjwekv.supabase.co";
  const SUPABASE_KEY = "sb_publishable_sDPQI0S05ykOaMye6_CrzA_zMOskR0P";

  const style = document.createElement("style");
  style.textContent = `
    #onlineTambayan { margin: 28px 0 42px; }
    #onlineTambayan .online-panel {
      background: var(--panel, #21183b);
      border: 1px solid rgba(190,160,255,.22);
      border-radius: 22px;
      padding: 22px;
      color: var(--text, #fff);
    }
    #onlineTambayan h3 { margin: 0 0 8px; }
    #onlineTambayan p { line-height: 1.55; }
    #onlineTambayan .online-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit,minmax(220px,1fr));
      gap: 12px;
      margin: 16px 0;
    }
    #onlineTambayan input, #onlineTambayan button { font: inherit; }
    #onlineTambayan input {
      width: 100%; box-sizing: border-box; border-radius: 12px;
      border: 1px solid rgba(190,160,255,.3); padding: 12px;
      background: rgba(255,255,255,.07); color: inherit; margin: 5px 0;
    }
    #onlineTambayan button {
      cursor: pointer; border: 0; border-radius: 12px;
      padding: 11px 15px; margin: 5px 5px 5px 0;
      background: #a98bff; color: #1b1231; font-weight: 700;
    }
    #onlineTambayan button:disabled { opacity: .5; cursor: not-allowed; }
    #onlineTambayan .online-muted { opacity: .75; font-size: .92rem; }
    #onlineTambayan .online-status {
      min-height: 1.4em; color: #cbbaff; font-size: .92rem;
    }
    #onlineTambayan .online-room-list {
      display: grid; gap: 8px; margin: 12px 0 18px;
    }
    #onlineTambayan .online-room-card {
      display: flex; align-items: center; justify-content: space-between;
      gap: 10px; width: 100%; text-align: left; margin: 0;
      background: rgba(255,255,255,.06); color: inherit;
      border: 1px solid rgba(190,160,255,.2);
    }
    #onlineTambayan .online-room-card.active {
      border-color: #a98bff; background: rgba(169,139,255,.16);
    }
    #onlineTambayan .online-room-card span { display: block; }
    #onlineTambayan .online-room-card small { opacity: .7; font-weight: 400; }
    #onlineTambayan .online-room {
      display: none; margin-top: 18px;
      border-top: 1px solid rgba(190,160,255,.2); padding-top: 18px;
    }
    #onlineTambayan .online-room-top {
      display: flex; flex-wrap: wrap; align-items: center;
      justify-content: space-between; gap: 10px;
    }
    #onlineTambayan .online-room-actions {
      display: flex; flex-wrap: wrap; gap: 6px;
    }
    #onlineTambayan .online-danger-button {
      background: #7f354e; color: #fff;
      border: 1px solid rgba(255,180,200,.35);
    }
    #onlineTambayan .online-code {
      font-size: 1.2rem; letter-spacing: .18em;
      font-weight: 800; color: #d9c9ff;
    }
    #onlineTambayan .online-columns {
      display: grid; grid-template-columns: minmax(0,2fr) minmax(180px,1fr);
      gap: 14px; margin-top: 14px;
    }
    #onlineTambayan .online-box {
      border: 1px solid rgba(190,160,255,.2);
      border-radius: 16px; padding: 14px; min-width: 0;
    }
    #onlineTambayan .online-messages {
      height: 270px; overflow: auto; display: flex;
      flex-direction: column; gap: 9px; padding: 5px 0;
    }
    #onlineTambayan .online-message {
      background: rgba(255,255,255,.07); padding: 9px 11px;
      border-radius: 12px; overflow-wrap: anywhere;
    }
    #onlineTambayan .online-message small {
      display: block; opacity: .85; margin-bottom: 5px;
    }
    #onlineTambayan .online-message strong { color: #d9c9ff; }
    #onlineTambayan .online-message-receipt {
      display: block; text-align: right; margin-top: 5px;
      color: #cbbaff; font-size: .78rem; opacity: .9;
    }
    #onlineTambayan .online-members {
      display: flex; flex-direction: column; gap: 8px;
    }
    #onlineTambayan .online-member {
      padding: 8px; border-radius: 10px;
      background: rgba(255,255,255,.06);
    }
    #onlineTambayan .online-compose {
      display: flex; gap: 6px; align-items: center;
    }
    #onlineTambayan .online-compose input { flex: 1; }
    #onlineTambayan .online-reactions button { font-size: 1.15rem; padding: 7px 10px; }
    #onlineTambayan .online-typing {
      min-height: 22px; font-size: .86rem; color: #cbbaff;
      font-style: italic; margin: 3px 0 8px;
    }
    .online-photo-button {
  cursor: pointer;
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  box-sizing: border-box;
  padding: 8px;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 11px;
  background: #bd8cff;
  color: #241532;
  border: 1px solid rgba(255,255,255,.22);
}

.online-chat-photo {
  display: block;
  max-width: 220px;
  max-height: 220px;
  width: auto;
  height: auto;
  object-fit: cover;
  border-radius: 12px;
  margin-top: 6px;
  cursor: zoom-in;
}

    /* ONLINE TAMBAYAN — VISUAL REFRESH */

    #onlineTambayan {
      margin: 34px 0 48px;
    }

    #onlineTambayan .section-heading {
      margin-bottom: 16px;
    }

    #onlineTambayan .online-panel {
      background:
        radial-gradient(ellipse at top left, rgba(151,105,255,.16), transparent 48%),
        linear-gradient(145deg, #211735, #171126);
      border: 1px solid rgba(194,158,255,.28);
      border-radius: 25px;
      padding: 24px;
      box-shadow: 0 18px 45px rgba(0,0,0,.2);
    }

    #onlineTambayan .online-grid > div,
    #onlineTambayan .online-box {
      background: rgba(255,255,255,.035);
      border: 1px solid rgba(194,158,255,.17);
      border-radius: 19px;
      padding: 17px;
      min-width: 0;
    }

    #onlineTambayan h3 {
      color: #eadcff;
      letter-spacing: .01em;
    }

    #onlineTambayan label {
      display: block;
      margin-top: 10px;
      color: #cbb9e9;
      font-size: .88rem;
      font-weight: 700;
    }

    #onlineTambayan input {
      min-height: 46px;
      border-radius: 13px;
      border: 1px solid rgba(194,158,255,.25);
      background: rgba(12,8,25,.55);
      color: #fff;
      padding: 12px 14px;
      outline: none;
    }

    #onlineTambayan input:focus {
      border-color: #c6a5ff;
      box-shadow: 0 0 0 3px rgba(169,139,255,.13);
    }

    #onlineTambayan input::placeholder {
      color: #9385aa;
    }

    #onlineTambayan button {
      min-height: 42px;
      border-radius: 13px;
      background: linear-gradient(135deg, #c3a2ff, #9872ed);
      color: #211432;
      box-shadow: 0 5px 16px rgba(137,96,220,.18);
      transition: transform .18s ease, filter .18s ease;
    }

    #onlineTambayan button:hover {
      filter: brightness(1.09);
      transform: translateY(-1px);
    }

    #onlineTambayan button:active {
      transform: scale(.97);
    }

    #onlineTambayan .online-status {
      padding: 11px 14px;
      border-radius: 12px;
      background: rgba(169,139,255,.09);
      border: 1px solid rgba(194,158,255,.15);
    }

    #onlineTambayan .online-room-card {
      min-height: 62px;
      padding: 13px 15px;
      border-radius: 14px;
      background: rgba(255,255,255,.045);
      border: 1px solid rgba(194,158,255,.17);
    }

    #onlineTambayan .online-room-card.active {
      background: rgba(169,139,255,.16);
      border-color: #b99aff;
      box-shadow: 0 0 18px rgba(169,139,255,.12);
    }

    #onlineTambayan .online-room {
      border-top: 1px solid rgba(194,158,255,.2);
      margin-top: 22px;
      padding-top: 22px;
    }

    #onlineTambayan .online-code {
      display: inline-block;
      margin-top: 5px;
      padding: 8px 13px;
      border-radius: 10px;
      background: rgba(169,139,255,.13);
      border: 1px dashed rgba(194,158,255,.4);
      letter-spacing: .22em;
    }

    #onlineTambayan .online-columns {
      gap: 16px;
    }

    #onlineTambayan .online-messages {
      height: 320px;
      padding: 12px;
      border-radius: 14px;
      background: rgba(9,6,19,.35);
      border: 1px solid rgba(194,158,255,.12);
    }

    #onlineTambayan .online-message {
      max-width: 90%;
      padding: 12px 14px;
      border-radius: 15px;
      background: rgba(169,139,255,.12);
      border: 1px solid rgba(194,158,255,.12);
      line-height: 1.5;
    }

    #onlineTambayan .online-message strong {
      color: #e0caff;
    }

    #onlineTambayan .online-message-receipt {
      color: #cbb2ff;
    }

    #onlineTambayan .online-member {
      padding: 11px 13px;
      border: 1px solid rgba(194,158,255,.12);
      border-radius: 12px;
      background: rgba(169,139,255,.08);
    }

    #onlineTambayan .online-compose {
      gap: 9px;
      margin-top: 10px;
    }

    #onlineTambayan .online-compose input {
      margin: 0;
      min-width: 0;
    }

    #onlineTambayan .online-compose button {
      flex-shrink: 0;
      margin: 0;
    }

    #onlineTambayan .online-reactions {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-top: 10px;
    }

    #onlineTambayan .online-reactions button {
      min-width: 43px;
      margin: 0;
      background: rgba(169,139,255,.13);
      color: #f0e5ff;
      border: 1px solid rgba(194,158,255,.2);
      box-shadow: none;
    }

    #onlineTambayan .online-danger-button {
      background: linear-gradient(135deg, #a94f70, #78334f);
      color: #fff;
    }

    @media(max-width:620px) {
      #onlineTambayan {
        margin: 24px 0 35px;
      }

      #onlineTambayan .online-panel {
        padding: 13px;
        border-radius: 19px;
      }

      #onlineTambayan .online-grid {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-grid > div,
      #onlineTambayan .online-box {
        padding: 13px;
      }

      #onlineTambayan .online-columns {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-messages {
        height: 280px;
      }

      #onlineTambayan .online-room-top {
        align-items: flex-start;
      }

      #onlineTambayan .online-room-actions {
        width: 100%;
      }

      #onlineTambayan .online-room-actions button {
        flex: 1;
      }

      #onlineTambayan .online-message {
        max-width: 96%;
      }
    }

    @media(prefers-reduced-motion: reduce) {
      #onlineTambayan button {
        transition: none;
      }
    }
  `;
  document.head.appendChild(style);
  
  // ONLINE TAMBAYAN — CHATROOM REDESIGN
  const layoutStyle = document.createElement("style");
  layoutStyle.textContent = `
    #onlineTambayan {
      margin: 30px 0 45px;
    }

    #onlineTambayan .section-heading {
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    #onlineTambayan .online-panel {
      padding: 20px;
      border-radius: 24px;
      background:
        radial-gradient(ellipse at 10% 0%, rgba(174,130,255,.15), transparent 42%),
        linear-gradient(145deg, #211735, #151020);
    }

    /* Compact setup area */
    #onlineTambayan .online-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      margin: 16px 0;
    }

    #onlineTambayan .online-grid > div {
      padding: 16px;
      border-radius: 17px;
      background: rgba(255,255,255,.045);
      border: 1px solid rgba(194,158,255,.16);
    }

    #onlineTambayan .online-grid h3 {
      font-size: 1rem;
      margin-bottom: 10px;
    }

    #onlineTambayan .online-grid button {
      width: 100%;
      margin: 7px 0 0;
    }

    /* Status and room list */
    #onlineTambayan .online-status {
      margin: 12px 0;
      font-size: .88rem;
    }

    #onlineTambayan #onlineMyRoomsBox {
      margin-top: 14px;
      padding: 17px;
      background: rgba(255,255,255,.035);
    }

    #onlineTambayan #onlineMyRoomsBox h3 {
      margin-bottom: 4px;
    }

    #onlineTambayan .online-room-list {
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 9px;
    }

    #onlineTambayan .online-room-card {
      min-width: 0;
      min-height: 64px;
      padding: 12px;
      overflow-wrap: anywhere;
    }

    #onlineTambayan .online-room-card span {
      min-width: 0;
    }

    /* Active room */
    #onlineTambayan .online-room {
      margin-top: 18px;
      padding-top: 18px;
    }

    #onlineTambayan .online-room-top {
      padding: 15px;
      border: 1px solid rgba(194,158,255,.18);
      border-radius: 17px;
      background: rgba(169,139,255,.07);
    }

    #onlineTambayan .online-room-top h3 {
      font-size: 1.2rem;
      margin: 3px 0 8px;
    }

    #onlineTambayan .online-columns {
      grid-template-columns: minmax(0, 1fr) 220px;
      align-items: start;
      gap: 13px;
    }

    #onlineTambayan .online-columns > .online-box {
      padding: 15px;
      border-radius: 18px;
      background: rgba(255,255,255,.035);
    }

    #onlineTambayan .online-columns > .online-box:first-child {
      min-width: 0;
    }

    #onlineTambayan .online-messages {
      height: 360px;
      padding: 13px;
      gap: 11px;
      border-radius: 15px;
      background: rgba(8,5,18,.42);
    }

    #onlineTambayan .online-message {
      width: fit-content;
      max-width: 88%;
      border-radius: 15px 15px 15px 5px;
    }

    #onlineTambayan .online-compose {
      margin-top: 12px;
    }

    #onlineTambayan .online-compose input {
      min-height: 48px;
    }

    #onlineTambayan .online-compose button {
      min-width: 70px;
      min-height: 48px;
    }

    #onlineTambayan .online-members {
      gap: 9px;
    }

    #onlineTambayan .online-member {
      overflow-wrap: anywhere;
    }

    #onlineTambayan .online-reactions {
      padding-top: 3px;
    }

    /* Phone layout */
    @media (max-width: 620px) {
      #onlineTambayan {
        margin: 22px 0 32px;
      }

      #onlineTambayan .online-panel {
        padding: 12px;
        border-radius: 19px;
      }

      #onlineTambayan .online-grid {
        grid-template-columns: 1fr;
        gap: 10px;
      }

      #onlineTambayan .online-grid > div {
        padding: 14px;
      }

      #onlineTambayan #onlineMyRoomsBox {
        padding: 13px;
      }

      #onlineTambayan .online-room-list {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-room-top {
        padding: 13px;
      }

      #onlineTambayan .online-room-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 7px;
      }

      #onlineTambayan .online-room-actions button {
        min-width: 0;
        margin: 0;
        padding: 10px 7px;
        font-size: .82rem;
      }

      #onlineTambayan .online-columns {
        grid-template-columns: 1fr;
        gap: 10px;
      }

      #onlineTambayan .online-columns > .online-box {
        padding: 12px;
      }

      #onlineTambayan .online-messages {
        height: 310px;
      }

      #onlineTambayan .online-message {
        max-width: 94%;
      }

      #onlineTambayan .online-compose {
        gap: 6px;
      }

      #onlineTambayan .online-compose button {
        min-width: 62px;
        padding: 9px;
      }

      #onlineTambayan .online-reactions {
        gap: 6px;
      }
    }

    @media (max-width: 360px) {
      #onlineTambayan .online-room-actions {
        grid-template-columns: 1fr;
      }
    }
  `;
  document.head.appendChild(layoutStyle);
  
  // ONLINE TAMBAYAN — SEPARATE SECTION CARDS
  const sectionStyle = document.createElement("style");
  sectionStyle.textContent = `
    #onlineTambayan .online-panel {
      padding: 0;
      background: transparent;
      border: 0;
      box-shadow: none;
    }

    #onlineTambayan .online-panel > .online-muted:first-child {
      padding: 15px 18px;
      margin-bottom: 16px;
      border-radius: 16px;
      background: rgba(169,139,255,.09);
      border: 1px solid rgba(194,158,255,.17);
    }

    #onlineTambayan .online-grid {
      margin: 0 0 16px;
      padding: 16px;
      border-radius: 21px;
      background: linear-gradient(145deg, #211735, #171122);
      border: 1px solid rgba(194,158,255,.2);
    }

    #onlineTambayan .online-status {
      padding: 12px 15px;
      border-radius: 13px;
      background: rgba(169,139,255,.08);
      border: 1px solid rgba(194,158,255,.14);
    }

    #onlineTambayan #onlineMyRoomsBox {
      margin: 16px 0;
      padding: 18px;
      border-radius: 21px;
      background: linear-gradient(145deg, #211735, #171122);
      border: 1px solid rgba(194,158,255,.2);
    }

    #onlineTambayan .online-room {
      margin-top: 18px;
      padding: 18px;
      border-radius: 22px;
      background: linear-gradient(145deg, #211735, #171122);
      border: 1px solid rgba(194,158,255,.22);
    }

    #onlineTambayan .online-room-top {
      margin-bottom: 14px;
    }

    #onlineTambayan .online-columns > .online-box {
      background: rgba(10,7,20,.45);
      border: 1px solid rgba(194,158,255,.14);
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-grid {
        padding: 12px;
      }

      #onlineTambayan #onlineMyRoomsBox {
        padding: 14px;
      }

      #onlineTambayan .online-room {
        padding: 12px;
      }
    }
  `;
  document.head.appendChild(sectionStyle);
  
  // ONLINE TAMBAYAN — CHAT BUBBLE POLISH
  const chatStyle = document.createElement("style");
  chatStyle.textContent = `
    #onlineTambayan .online-messages {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 13px;
      scroll-behavior: smooth;
    }

    #onlineTambayan .online-message {
      width: fit-content;
      max-width: 82%;
      padding: 12px 15px;
      border-radius: 17px 17px 17px 5px;
      background: rgba(169,139,255,.13);
      border: 1px solid rgba(194,158,255,.2);
      box-shadow: 0 3px 12px rgba(0,0,0,.12);
    }

    #onlineTambayan .online-message.is-mine {
      align-self: flex-end;
      border-radius: 17px 17px 5px 17px;
      background: linear-gradient(135deg, #7655ae, #594080);
      border-color: rgba(220,195,255,.28);
    }

    #onlineTambayan .online-message.is-other {
      align-self: flex-start;
    }

    #onlineTambayan .online-message small {
      font-size: .78rem;
      opacity: .85;
    }

    #onlineTambayan .online-message-receipt {
      font-size: .72rem;
      opacity: .85;
    }

    #onlineTambayan .online-members {
      gap: 10px;
    }

    #onlineTambayan .online-member {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 11px 13px;
      border-radius: 13px;
      background: rgba(169,139,255,.1);
      border: 1px solid rgba(194,158,255,.16);
    }

    #onlineTambayan .online-member small {
      margin-left: auto;
      opacity: .7;
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-message {
        max-width: 91%;
      }
    }
  `;
  document.head.appendChild(chatStyle);
  
  // ONLINE TAMBAYAN — MESSAGE COMPOSER POLISH
  const composerStyle = document.createElement("style");
  composerStyle.textContent = `
    #onlineTambayan .online-compose {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 14px;
      padding: 7px;
      border-radius: 17px;
      background: rgba(169,139,255,.09);
      border: 1px solid rgba(194,158,255,.2);
    }

    #onlineTambayan .online-compose input {
      flex: 1;
      min-width: 0;
      min-height: 46px;
      margin: 0;
      padding: 11px 14px;
      border: 0;
      border-radius: 12px;
      background: transparent;
      box-shadow: none;
    }

    #onlineTambayan .online-compose input:focus {
      border: 0;
      box-shadow: none;
      outline: 2px solid rgba(194,158,255,.3);
    }

    #onlineTambayan .online-compose button {
      flex-shrink: 0;
      min-width: 76px;
      min-height: 44px;
      margin: 0;
      border-radius: 12px;
      background: linear-gradient(135deg, #d2b5ff, #a17bea);
      color: #211432;
      font-weight: 800;
    }

    #onlineTambayan .online-reactions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 13px;
    }

    #onlineTambayan .online-reactions button {
      min-width: 43px;
      min-height: 40px;
      margin: 0;
      padding: 7px 11px;
      border-radius: 13px;
      background: rgba(169,139,255,.1);
      border: 1px solid rgba(194,158,255,.2);
      box-shadow: none;
      font-size: 1.15rem;
      transition: background .18s ease, transform .18s ease;
    }

    #onlineTambayan .online-reactions button:hover {
      background: rgba(169,139,255,.25);
      transform: translateY(-2px);
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-compose {
        gap: 6px;
        padding: 5px;
      }

      #onlineTambayan .online-compose button {
        min-width: 62px;
        padding: 9px;
      }

      #onlineTambayan .online-reactions {
        gap: 6px;
      }
    }
  `;
  document.head.appendChild(composerStyle);
  
  // ONLINE TAMBAYAN — STRONGER COMPOSER DESIGN
  const composerHighlightStyle = document.createElement("style");
  composerHighlightStyle.textContent = `
    #onlineTambayan .online-compose {
      margin-top: 18px;
      padding: 10px;
      border-radius: 19px;
      background: rgba(169,139,255,.19);
      border: 1px solid rgba(205,177,255,.42);
      box-shadow: 0 0 18px rgba(169,139,255,.09);
    }

    #onlineTambayan .online-compose input {
      min-height: 48px;
      background: rgba(255,255,255,.09);
      border: 1px solid rgba(220,200,255,.25);
      border-radius: 13px;
      color: #fff;
    }

    #onlineTambayan .online-compose input:focus {
      border: 1px solid #d7baff;
      box-shadow: 0 0 0 3px rgba(190,150,255,.18);
    }

    #onlineTambayan .online-compose button {
      min-width: 82px;
      background: linear-gradient(135deg, #e0caff, #b18aff);
      color: #24143d;
      box-shadow: 0 4px 14px rgba(177,138,255,.3);
      font-weight: 800;
    }

    #onlineTambayan .online-compose button:hover {
      filter: brightness(1.12);
      box-shadow: 0 5px 18px rgba(177,138,255,.4);
    }

    #onlineTambayan .online-reactions {
      padding-top: 14px;
      border-top: 1px solid rgba(194,158,255,.2);
    }

    #onlineTambayan .online-reactions button {
      min-width: 46px;
      min-height: 43px;
      background: rgba(169,139,255,.17);
      border: 1px solid rgba(205,177,255,.3);
      box-shadow: 0 3px 9px rgba(0,0,0,.12);
    }

    #onlineTambayan .online-reactions button:active {
      transform: scale(.92);
      background: rgba(190,150,255,.35);
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-compose {
        padding: 7px;
      }

      #onlineTambayan .online-compose button {
        min-width: 68px;
      }
    }
  `;
  document.head.appendChild(composerHighlightStyle);
  
  // ONLINE TAMBAYAN — ROOM LIST & HEADER POLISH
  const roomPolishStyle = document.createElement("style");
  roomPolishStyle.textContent = `
    /* My Chatrooms */
    #onlineTambayan #onlineMyRoomsBox h3 {
      color: #eadcff;
      font-size: 1.12rem;
      margin-bottom: 6px;
    }

    #onlineTambayan #onlineMyRoomsBox > .online-muted {
      display: block;
      line-height: 1.5;
      margin-bottom: 14px;
    }

    #onlineTambayan .online-room-list {
      gap: 10px;
    }

    #onlineTambayan .online-room-card {
      min-height: 72px;
      padding: 14px 16px;
      border-radius: 16px;
      background: linear-gradient(135deg, rgba(169,139,255,.12), rgba(255,255,255,.035));
      border: 1px solid rgba(194,158,255,.2);
      transition: background .2s ease, border-color .2s ease, transform .2s ease;
    }

    #onlineTambayan .online-room-card span:first-child {
      line-height: 1.5;
    }

    #onlineTambayan .online-room-card strong {
      color: #f0e5ff;
      font-size: .98rem;
    }

    #onlineTambayan .online-room-card small {
      display: block;
      margin-top: 4px;
      color: #cbbaff;
      font-size: .78rem;
      letter-spacing: .04em;
    }

    #onlineTambayan .online-room-card.active {
      background: linear-gradient(135deg, rgba(169,139,255,.27), rgba(116,83,170,.18));
      border-color: #c5a7ff;
      box-shadow: 0 0 16px rgba(169,139,255,.13);
    }

    #onlineTambayan .online-room-card:hover {
      transform: translateY(-2px);
      border-color: rgba(205,177,255,.55);
    }

    /* Active room header */
    #onlineTambayan .online-room-top {
      padding: 18px;
      border-radius: 19px;
      background:
        radial-gradient(ellipse at top left, rgba(190,150,255,.2), transparent 65%),
        linear-gradient(135deg, rgba(169,139,255,.13), rgba(255,255,255,.035));
      border: 1px solid rgba(205,177,255,.28);
      gap: 14px;
    }

    #onlineTambayan .online-room-top .online-muted {
      margin: 0 0 5px;
      color: #cbbaff;
      font-size: .76rem;
      font-weight: 800;
      letter-spacing: .12em;
    }

    #onlineTambayan .online-room-top h3 {
      color: #f1e5ff;
      font-size: 1.3rem;
      overflow-wrap: anywhere;
    }

    #onlineTambayan .online-code {
      margin-top: 8px;
      padding: 8px 13px;
      border-radius: 11px;
      background: rgba(10,7,20,.4);
      border: 1px dashed rgba(205,177,255,.4);
      color: #e0caff;
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-room-card {
        min-height: 68px;
        padding: 12px 13px;
      }

      #onlineTambayan .online-room-top {
        padding: 14px;
      }

      #onlineTambayan .online-room-top h3 {
        font-size: 1.15rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      #onlineTambayan .online-room-card {
        transition: none;
      }
    }
  `;
  document.head.appendChild(roomPolishStyle);
  
  // ONLINE TAMBAYAN — FINAL RESPONSIVE POLISH
  const responsiveStyle = document.createElement("style");
  responsiveStyle.textContent = `
    #onlineTambayan,
    #onlineTambayan * {
      box-sizing: border-box;
    }

    #onlineTambayan .online-columns,
    #onlineTambayan .online-box {
      min-width: 0;
    }

    /* Tablet layout */
    @media (max-width: 820px) {
      #onlineTambayan .online-columns {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-members {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      }
    }

    /* Phone layout */
    @media (max-width: 620px) {
      #onlineTambayan .online-messages {
        height: 300px;
        padding: 10px;
      }

      #onlineTambayan .online-compose {
        width: 100%;
        gap: 7px;
      }

      #onlineTambayan .online-compose input {
        font-size: 16px;
        min-width: 0;
      }

      #onlineTambayan .online-compose button {
        min-width: 65px;
        padding-left: 10px;
        padding-right: 10px;
      }

      #onlineTambayan .online-members {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      #onlineTambayan .online-member {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      #onlineTambayan .online-reactions button {
        min-width: 42px;
      }
    }

    /* Very narrow phones */
    @media (max-width: 380px) {
      #onlineTambayan .online-members {
        grid-template-columns: 1fr;
      }

      #onlineTambayan .online-compose {
        gap: 5px;
        padding: 6px;
      }

      #onlineTambayan .online-compose button {
        min-width: 58px;
        font-size: .82rem;
      }
    }
  `;
  document.head.appendChild(responsiveStyle);
    // ONLINE TAMBAYAN — NOTIFICATION CONTROL
  const notificationStyle = document.createElement("style");
  notificationStyle.textContent = `
    #onlineTambayan .online-notification-settings {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin: 10px 0 18px;
      padding: 12px 15px;
      border-radius: 14px;
      background: rgba(169,139,255,.08);
      border: 1px solid rgba(194,158,255,.18);
    }

    #onlineTambayan .online-notification-settings button {
      margin: 0;
    }

    #onlineTambayan #onlineNotificationStatus {
      color: #cbbaff;
      font-size: .85rem;
    }

    @media (max-width: 480px) {
      #onlineTambayan .online-notification-settings {
        align-items: flex-start;
        flex-direction: column;
      }
    }
  `;
  document.head.appendChild(notificationStyle);


  // ONLINE TAMBAYAN — WIDE DESKTOP LAYOUT
  const desktopChatStyle = document.createElement("style");
  desktopChatStyle.textContent = `
    @media (min-width: 1000px) {
      #onlineTambayan {
        width: 100%;
        max-width: none;
        margin: 30px auto 44px;
      }

      #onlineTambayan .online-panel {
        width: 100%;
        max-width: none;
      }

      #onlineTambayan .online-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 18px;
      }

      #onlineTambayan .online-room {
        width: 100%;
        padding: 26px;
      }

      #onlineTambayan .online-room-top {
        padding: 24px;
      }

      #onlineTambayan .online-columns {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(280px, 340px);
        gap: 22px;
        align-items: stretch;
      }

      #onlineTambayan .online-columns > .online-box {
        min-width: 0;
        padding: 24px;
      }

      #onlineTambayan .online-messages {
        height: clamp(480px, 62vh, 760px);
        padding: 20px;
        gap: 16px;
      }

      #onlineTambayan .online-message {
        max-width: min(76%, 780px);
        padding: 15px 19px;
        font-size: 1rem;
        line-height: 1.6;
      }

      #onlineTambayan .online-message small {
        font-size: .82rem;
      }

      #onlineTambayan .online-compose {
        gap: 12px;
        padding: 12px;
      }

      #onlineTambayan .online-compose input {
        min-height: 56px;
        font-size: 1rem;
      }

      #onlineTambayan .online-compose button {
        min-width: 100px;
        min-height: 52px;
        font-size: 1rem;
      }

      #onlineTambayan .online-reactions button {
        min-width: 48px;
        min-height: 46px;
      }
    }

    @media (min-width: 1500px) {
      #onlineTambayan .online-columns {
        grid-template-columns: minmax(0, 1fr) 380px;
        gap: 26px;
      }

      #onlineTambayan .online-messages {
        height: min(68vh, 820px);
      }
    }
  `;
  document.head.appendChild(desktopChatStyle);

  const section = document.createElement("section");
  section.id = "onlineTambayan";
  section.innerHTML = `
    <div class="section-heading">
      <div>
        <p class="eyebrow">WORLD 06 · REAL-TIME ONLINE</p>
        <h2>Online Tambayan</h2>
      </div>
      <span class="section-note">Meet your fellow tambays</span>
    </div>
    <div class="online-panel">
      <p class="online-muted">Create a private room, share its six-character code, and chat live with friends.</p>
      <div class="online-grid">
        <div>
          <h3>🪩 Your online profile</h3>
          <label for="onlineName">Nickname</label>
          <input id="onlineName" maxlength="24" placeholder="Your tambayan nickname">
          <label for="onlineAvatar">Avatar (emoji)</label>
          <input id="onlineAvatar" maxlength="8" value="💜">
          <button id="onlineSaveProfile">Save profile</button>
        </div>
        <div>
          <h3>✨ Create a room</h3>
          <input id="onlineRoomName" maxlength="40" placeholder="Give your room a name">
          <button id="onlineCreateRoom">Create private room</button>
          <h3 style="margin-top:14px">🔑 Join with a code</h3>
          <input id="onlineJoinCode" maxlength="6" placeholder="Six-character code">
          <button id="onlineJoinRoom">Join room</button>
        </div>
      </div>
            <div class="online-box" id="onlineAccountBox">
  <h3>💜 My Tambayan Account</h3>
  <p class="online-muted">Your account is connected to Bading Tambayan.</p>

  <p class="online-muted">Signed in as:</p>
  <strong id="onlineAccountEmailDisplay">Loading account...</strong>

  <button type="button" id="onlineManageAccount">
    Manage account & security
  </button>

  <p class="online-muted">
    Manage your login details or log out securely.
  </p>
</div>
      <p class="online-status" id="onlineStatus" role="status" aria-live="polite">Connecting to the online tambayan…</p>
      <div class="online-notification-settings">
  <button type="button" id="onlineNotificationButton">
    🔔 Enable notifications
  </button>
  <span id="onlineNotificationStatus" role="status">
    Get alerts when new messages arrive
  </span>
</div>
      <div class="online-box" id="onlineMyRoomsBox">
        <h3>🗂️ My Chatrooms</h3>
        <p class="online-muted">Your joined rooms are saved here. Choose one to switch conversations.</p>
        <div class="online-room-list" id="onlineRoomList"><span class="online-muted">Loading your rooms…</span></div>
      </div>
      <div class="online-room" id="onlineRoom">
        <div class="online-room-top">
          <div>
            <p class="online-muted">YOU'RE IN</p>
            <h3 id="onlineRoomTitle">Room</h3>
            <div class="online-code" id="onlineRoomCode"></div>
          </div>
          <div class="online-room-actions">
            <button type="button" id="onlineRoomMaximize" aria-label="Maximize chatroom" title="Maximize chatroom">⛶ Maximize</button><button type="button" data-open-media-album="room" title="Open shared media album">▦ Media</button><button type="button" id="onlineLeaveRoom">Back to room list</button>
            <button type="button" id="onlineLeaveMembership" class="online-danger-button">Leave chatroom</button>
          </div>
        </div>
        <div class="online-columns">
          <div class="online-box">
            <h3>💬 Live chat</h3>
            <p id="onlineOlderMessagesStatus" class="online-muted" style="display:none;text-align:center;margin:8px 0;">
  Loading older messages...
</p>
<div class="online-messages" id="onlineMessages" aria-live="polite"></div>
            <p class="online-typing" id="onlineTypingIndicator" aria-live="polite"></p>
            <div id="onlineReplyComposer" class="online-reply-composer" hidden></div>
            <form class="online-compose" id="onlineMessageForm">
  <label for="onlinePhotoInput" class="online-photo-button" title="Send a photo">
    📷
  </label>
  <input
    id="onlinePhotoInput"
    type="file"
    accept="image/jpeg,image/png,image/webp,image/gif"
    hidden
  >
  <input id="onlineMessageInput" maxlength="1000" placeholder="Say something...">
  <button type="button" id="onlineVoiceRecordButton" class="online-voice-record-button" aria-label="Start voice recording" title="Record a voice message">🎙️</button>
  <button type="submit">Send</button>
</form>
<div id="onlineVoiceRecordingStatus" class="online-voice-recording-status" hidden>Recording… tap Stop when you're done.</div>
<div id="onlineVoicePreview" class="online-voice-preview" hidden>
  <audio id="onlineVoicePreviewAudio" controls></audio>
  <div class="online-voice-preview-actions">
    <button type="button" id="onlineVoiceDiscardButton" class="online-voice-discard-button">Discard</button>
    <button type="button" id="onlineVoiceSendButton">Send voice</button>
  </div>
</div>
      
              
            <div class="online-reactions" aria-label="Insert an emoji into your message">
              <button type="button" data-reaction="💜" aria-label="Insert 💜" title="Insert 💜">💜</button>
              <button type="button" data-reaction="❤️" aria-label="Insert ❤️" title="Insert ❤️">❤️</button>
              <button type="button" data-reaction="🩷" aria-label="Insert 🩷" title="Insert 🩷">🩷</button>
              <button type="button" data-reaction="🧡" aria-label="Insert 🧡" title="Insert 🧡">🧡</button>
              <button type="button" data-reaction="💛" aria-label="Insert 💛" title="Insert 💛">💛</button>
              <button type="button" data-reaction="💚" aria-label="Insert 💚" title="Insert 💚">💚</button>
              <button type="button" data-reaction="💙" aria-label="Insert 💙" title="Insert 💙">💙</button>
              <button type="button" data-reaction="🤍" aria-label="Insert 🤍" title="Insert 🤍">🤍</button>
              <button type="button" data-reaction="😂" aria-label="Insert 😂" title="Insert 😂">😂</button>
              <button type="button" data-reaction="😭" aria-label="Insert 😭" title="Insert 😭">😭</button>
              <button type="button" data-reaction="🥹" aria-label="Insert 🥹" title="Insert 🥹">🥹</button>
              <button type="button" data-reaction="😍" aria-label="Insert 😍" title="Insert 😍">😍</button>
              <button type="button" data-reaction="😘" aria-label="Insert 😘" title="Insert 😘">😘</button>
              <button type="button" data-reaction="🫶" aria-label="Insert 🫶" title="Insert 🫶">🫶</button>
              <button type="button" data-reaction="👏" aria-label="Insert 👏" title="Insert 👏">👏</button>
              <button type="button" data-reaction="🙌" aria-label="Insert 🙌" title="Insert 🙌">🙌</button>
              <button type="button" data-reaction="🔥" aria-label="Insert 🔥" title="Insert 🔥">🔥</button>
              <button type="button" data-reaction="💀" aria-label="Insert 💀" title="Insert 💀">💀</button>
              <button type="button" data-reaction="🤡" aria-label="Insert 🤡" title="Insert 🤡">🤡</button>
              <button type="button" data-reaction="🙄" aria-label="Insert 🙄" title="Insert 🙄">🙄</button>
              <button type="button" data-reaction="👀" aria-label="Insert 👀" title="Insert 👀">👀</button>
              <button type="button" data-reaction="😎" aria-label="Insert 😎" title="Insert 😎">😎</button>
              <button type="button" data-reaction="🤔" aria-label="Insert 🤔" title="Insert 🤔">🤔</button>
              <button type="button" data-reaction="😤" aria-label="Insert 😤" title="Insert 😤">😤</button>
              <button type="button" data-reaction="🙏" aria-label="Insert 🙏" title="Insert 🙏">🙏</button>
              <button type="button" data-reaction="💯" aria-label="Insert 💯" title="Insert 💯">💯</button>
              <button type="button" data-reaction="🎉" aria-label="Insert 🎉" title="Insert 🎉">🎉</button>
              <button type="button" data-reaction="🥳" aria-label="Insert 🥳" title="Insert 🥳">🥳</button>
              <button type="button" data-reaction="✨" aria-label="Insert ✨" title="Insert ✨">✨</button>
              <button type="button" data-reaction="🌈" aria-label="Insert 🌈" title="Insert 🌈">🌈</button>
              <button type="button" data-reaction="☕" aria-label="Insert ☕" title="Insert ☕">☕</button>
              <button type="button" data-reaction="🍿" aria-label="Insert 🍿" title="Insert 🍿">🍿</button>
            </div>
          </div>
          <div class="online-box">
            <h3>🟢 Online members</h3>
            <div class="online-members" id="onlineMembers"><span class="online-muted">Waiting for members…</span></div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Place Online Tambayan inside the Lounge instead of after it.
  const anchor = document.querySelector(".hangout-layout");
  if (anchor) {
    anchor.appendChild(section);
  } else {
    document.querySelector("main")?.appendChild(section);
  }

  const $ = id => document.getElementById(id);

  // Tambayan Lounge: turn the account/profile/room areas into four simple views.
  const onlinePanel = section.querySelector(".online-panel");
  const originalGrid = onlinePanel?.querySelector(".online-grid");
  const profileCard = originalGrid?.children[0];
  const createRoomCard = originalGrid?.children[1];
  const accountCard = section.querySelector("#onlineAccountBox");
  const statusLine = section.querySelector("#onlineStatus");
  const notificationArea = section.querySelector(".online-notification-settings");
  const roomsCard = section.querySelector("#onlineMyRoomsBox");
  const activeRoom = section.querySelector("#onlineRoom");

  if (onlinePanel && originalGrid && profileCard && createRoomCard && accountCard && roomsCard && activeRoom) {
    const nav = document.createElement("div");
    nav.className = "online-section-nav";
    nav.setAttribute("aria-label", "Tambayan account and chat sections");
    nav.innerHTML = `
      <button type="button" data-online-view="account">💜 Tambayan Account</button>
      <button type="button" data-online-view="profile">🪩 Your Online Profile</button>
      <button type="button" data-online-view="create">✨ Create a Room</button>
      <button type="button" data-online-view="chat" class="active" aria-pressed="true">💬 Chat Room</button>
    `;

    const views = {};
    for (const [key, label] of [["account","Tambayan Account"],["profile","Your Online Profile"],["create","Create a Room"],["chat","Chat Room"]]) {
      const view = document.createElement("div");
      view.className = "online-section-view";
      view.dataset.onlinePanel = key;
      view.setAttribute("aria-label", label);
      views[key] = view;
    }

    profileCard.classList.add("online-box");
    createRoomCard.classList.add("online-box");
    views.account.appendChild(accountCard);
    views.profile.appendChild(profileCard);
    views.create.appendChild(createRoomCard);
    if (statusLine) views.chat.appendChild(statusLine);
    if (notificationArea) views.chat.appendChild(notificationArea);
    views.chat.appendChild(roomsCard);
    views.chat.appendChild(activeRoom);

    originalGrid.remove();
    onlinePanel.insertBefore(nav, onlinePanel.children[1] || null);
    Object.values(views).forEach(view => onlinePanel.appendChild(view));

    const showOnlineView = key => {
      Object.entries(views).forEach(([name, view]) => {
        view.hidden = name !== key;
      });
      nav.querySelectorAll("button[data-online-view]").forEach(button => {
        const selected = button.dataset.onlineView === key;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", selected ? "true" : "false");
      });
    };
    // Expose the view switcher to the room-opening flow. Calling it directly
    // is more reliable than synthesizing a tap on a navigation button.
    section.__btShowOnlineView = showOnlineView;
    nav.addEventListener("click", event => {
      const button = event.target.closest("button[data-online-view]");
      if (button) showOnlineView(button.dataset.onlineView);
    });
    showOnlineView("chat");

    const sectionNavStyle = document.createElement("style");
    sectionNavStyle.textContent = `
      /* These are direct children of the 12-column online panel.
         Make each view span the full panel so it cannot collapse to one grid track. */
      #onlineTambayan .online-section-nav,
      #onlineTambayan .online-section-view {
        grid-column: 1 / -1 !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
      }
      #onlineTambayan .online-section-nav {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 10px !important;
        margin: 16px 0 !important;
        align-items: stretch;
      }
      #onlineTambayan .online-section-nav button {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        width: 100% !important;
        min-width: 0 !important;
        min-height: 58px !important;
        margin: 0 !important;
        padding: 13px 14px !important;
        white-space: normal !important;
        overflow-wrap: anywhere;
        line-height: 1.3 !important;
        border:1px solid rgba(194,158,255,.22);
        background:rgba(169,139,255,.09); color:inherit;
        box-shadow:none; text-align:left;
      }
      #onlineTambayan .online-section-nav button.active {
        background:linear-gradient(135deg,#c3a2ff,#9872ed);
        color:#211432; border-color:#c7a8ff;
      }
      #onlineTambayan .online-section-view { display: block; }
      #onlineTambayan .online-section-view[hidden] { display:none !important; }
      #onlineTambayan .online-section-view > .online-box,
      #onlineTambayan .online-section-view > .online-grid > div {
        margin:0; width:100%; box-sizing:border-box;
      }
      #onlineTambayan .online-section-view > .online-status,
      #onlineTambayan .online-section-view > .online-notification-settings {
        margin-bottom:12px;
      }
      @media(max-width:380px) {
        #onlineTambayan .online-section-nav { grid-template-columns:1fr !important; }
      }
    `;
    document.head.appendChild(sectionNavStyle);
  }


  // Personal chat appearance and a collapsible emoji picker.
  const chatThemeChoices = [
    ["lavender", "Lavender Dreams", "#f2eafa", "#493657", "#e7d8f4", "#765b91"],
    ["peach", "Peachy Cozy", "#fff0e7", "#684536", "#f6dfd2", "#9a6754"],
    ["matcha", "Matcha Garden", "#e9f2e8", "#34533b", "#d8e8d5", "#55745a"],
    ["midnight", "Midnight Glow", "#242238", "#f7f0ff", "#37324f", "#cfc2e8"],
    ["rose", "Rose Garden", "#f8e7ee", "#633b4d", "#f1d5e0", "#956276"],
    ["ocean", "Ocean Breeze", "#e4f0f5", "#294b5c", "#d3e6ee", "#527b8c"],
    ["midnight-blue", "Midnight Blue", "#101d35", "#eaf3ff", "#1d3558", "#75a9e8"],
    ["amoled", "AMOLED Black", "#050608", "#f4f6ff", "#171a22", "#9ca8bd"],
    ["neon", "Neon Pulse", "#100d20", "#f7f1ff", "#211638", "#00f5d4"],
    ["neon-pink", "Neon Dream", "#180b1c", "#fff0fb", "#32132f", "#ff4fd8"]
  ];
  const themeButton = document.createElement("button");
  themeButton.type = "button";
  themeButton.id = "onlineChatThemeToggle";
  themeButton.className = "online-chat-theme-toggle";
  themeButton.textContent = "🎨 Chat theme";
  themeButton.setAttribute("aria-expanded", "false");
  const roomActions = section.querySelector(".online-room-actions");
  if (roomActions) {
    roomActions.appendChild(themeButton);
  } else {
    section.querySelector(".online-room-top")?.appendChild(themeButton);
  }

  const themePanel = document.createElement("div");
  themePanel.id = "onlineChatThemePanel";
  themePanel.className = "online-chat-theme-panel";
  themePanel.hidden = true;
  themePanel.innerHTML = '<div class="online-chat-theme-panel-head"><strong>Chat appearance</strong><button type="button" class="online-chat-theme-close" aria-label="Close themes">×</button></div><p>Only you will see your selected theme.</p><div class="online-chat-theme-options"></div>';
  const themeRoom = section.querySelector(".online-room");
  const themeRoomTop = themeRoom?.querySelector(".online-room-top");
  if (themeRoom && themeRoomTop) {
    themeRoomTop.insertAdjacentElement("afterend", themePanel);
  } else {
    themeRoom?.prepend(themePanel);
  }
  const themeOptions = themePanel.querySelector(".online-chat-theme-options");
  chatThemeChoices.forEach(([id, name, bg, fg, bubble, muted]) => {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "online-chat-theme-choice";
    choice.dataset.chatTheme = id;
    choice.innerHTML = '<span class="online-chat-theme-swatch"></span><span></span>';
    choice.querySelector(".online-chat-theme-swatch").style.background = `linear-gradient(135deg,${bg} 0 50%,${bubble} 50% 100%)`;
    choice.querySelector("span:last-child").textContent = name;
    choice.setAttribute("aria-label", name);
    themeOptions.appendChild(choice);
  });
  function chatThemeStorageKey() {
    return "bt_online_chat_theme_" + (currentUser?.id || "guest");
  }
  function applyChatTheme(themeId) {
    const choice = chatThemeChoices.find(item => item[0] === themeId) || chatThemeChoices[0];
    const [, , bg, fg, bubble, muted] = choice;
    section.dataset.chatTheme = choice[0];
    section.style.setProperty("--chat-personal-bg", bg);
    section.style.setProperty("--chat-personal-fg", fg);
    section.style.setProperty("--chat-personal-bubble", bubble);
    section.style.setProperty("--chat-personal-muted", muted);
    themeOptions?.querySelectorAll("[data-chat-theme]").forEach(button => {
      button.classList.toggle("active", button.dataset.chatTheme === choice[0]);
      button.setAttribute("aria-pressed", button.dataset.chatTheme === choice[0] ? "true" : "false");
    });
    try { localStorage.setItem(chatThemeStorageKey(), choice[0]); } catch (_) {}
  }
  themeButton.addEventListener("click", () => {
    themePanel.hidden = !themePanel.hidden;
    themeButton.setAttribute("aria-expanded", themePanel.hidden ? "false" : "true");
  });
  themePanel.querySelector(".online-chat-theme-close").addEventListener("click", () => {
    themePanel.hidden = true;
    themeButton.setAttribute("aria-expanded", "false");
  });
  themeOptions.addEventListener("click", event => {
    const button = event.target.closest("[data-chat-theme]");
    if (button) applyChatTheme(button.dataset.chatTheme);
  });

  const emojiPanel = section.querySelector(".online-reactions");
  const composer = section.querySelector(".online-compose");
  if (emojiPanel && composer) {
    emojiPanel.hidden = true;
    const emojiToggle = document.createElement("button");
    emojiToggle.type = "button";
    emojiToggle.id = "onlineEmojiToggle";
    emojiToggle.className = "online-emoji-toggle";
    emojiToggle.textContent = "😊";
    emojiToggle.setAttribute("aria-label", "Show emojis");
    emojiToggle.setAttribute("aria-expanded", "false");
    const voiceButton = $("onlineVoiceRecordButton");
    composer.insertBefore(emojiToggle, voiceButton || composer.lastElementChild);
    emojiToggle.addEventListener("click", () => {
      emojiPanel.hidden = !emojiPanel.hidden;
      emojiToggle.setAttribute("aria-expanded", emojiPanel.hidden ? "false" : "true");
    });
    emojiPanel.addEventListener("click", event => {
      if (event.target.closest("[data-reaction]")) {
        emojiPanel.hidden = true;
        emojiToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  function showWelcomeUniverse() {
    const screen = $("welcomeUniverse");
    if (!screen) return;
    // Remember that the welcome screen was shown across app/browser restarts.
    // localStorage persists when the app is closed and reopened; sessionStorage does not.
    try {
      if (localStorage.getItem("tambayanWelcomeShown") === "yes") return;
      localStorage.setItem("tambayanWelcomeShown", "yes");
    } catch (_) {
      try {
        if (sessionStorage.getItem("tambayanWelcomeShown") === "yes") return;
        sessionStorage.setItem("tambayanWelcomeShown", "yes");
      } catch (_) {}
    }
    screen.hidden = false;
    document.documentElement.classList.add("welcome-open");
    const enter = $("enterUniverseButton");
    if (enter) enter.onclick = () => {
      screen.classList.add("is-entering");
      window.setTimeout(() => {
        screen.hidden = true;
        screen.classList.remove("is-entering");
        document.documentElement.classList.remove("welcome-open");
        window.scrollTo(0, 0);
      }, 560);
    };
  }
  let client = null;
  let currentUser = null;
  if (window.tambayanProgress) window.tambayanProgress.accountProgressReady = false;
  let currentRoom = null;
  let replyToMessage = null;
  let voiceRecorder = null;
  let voiceStream = null;
  let voiceChunks = [];
  let voicePreviewBlob = null;
  let voicePreviewUrl = null;
  let voiceStopTimer = null;
  let roomChannel = null;
  let profile = { display_name: "Tambay", avatar: "💜" };
  let messageIds = new Set();
  let oldestMessageCursor = null;
let hasMoreMessages = true;
let loadingOlderMessages = false;
  const profileCache = new Map();
  const typingUsers = new Map();
  const seenMessageIds = new Set();
  const receiptMessageIds = new Set();
  let typingTimer = null;
  let isTyping = false;
  let joinedRooms = [];
  const backgroundRoomChannels = new Map();
  let roomReadStateChannel = null;
  const roomUnreadCounts = new Map();
  const roomLatestMessages = new Map();
const backgroundNotificationCounts = new Map();
let pushSubscriptionActive = false;
  let backgroundNotificationCount = 0;
let notificationQueue = Promise.resolve();

async function refreshRoomChatheadUnreadCounts() {
  if (!client || !currentUser) return;
  try {
    await refreshUnreadCounts();
    renderRoomList();
    if (typeof renderDmHeads === "function") renderDmHeads();
  } catch (error) {
    console.warn("Could not refresh room chathead unread counts:", error);
  }
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    backgroundNotificationCount = 0;
    backgroundNotificationCounts.clear();
    refreshRoomChatheadUnreadCounts();
  }
});
window.addEventListener("focus", refreshRoomChatheadUnreadCounts);
window.addEventListener("pageshow", refreshRoomChatheadUnreadCounts);

  // Keep the last active room per anonymous Supabase account on this device.
  const ACTIVE_ROOM_KEY = () => "tambayan_active_room_" + (currentUser?.id || "guest");

  function saveActiveRoom(room) {
    try {
      if (room) localStorage.setItem(ACTIVE_ROOM_KEY(), JSON.stringify({ id: room.id }));
      else localStorage.removeItem(ACTIVE_ROOM_KEY());
    } catch (error) {
      console.warn("Could not save active room:", error);
    }
  }

  function getSavedActiveRoom() {
    try {
      return JSON.parse(localStorage.getItem(ACTIVE_ROOM_KEY()) || "null");
    } catch (_) {
      return null;
    }
  }

  function status(message, error = false) {
    const statusElement = $("onlineStatus");
    // Some app views do not render the optional online-status label.
    // A missing label must never interrupt inbox actions or chat opening.
    if (!statusElement) {
      console.info("[BT STATUS]", message);
      return;
    }
    statusElement.textContent = message;
    statusElement.style.color = error ? "#ffaaaa" : "#cbbaff";
  }

  function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function loadSupabase() {
    return new Promise((resolve, reject) => {
      if (window.supabase?.createClient) return resolve();
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load Supabase."));
      document.head.appendChild(script);
    });
  }
  let progressSyncTimer = null;
let progressSyncReady = false;

async function savePlayerProgress(progress) {
  if (!client || !currentUser || !progress || typeof progress !== "object") return;

  const { error } = await client.from("player_progress").upsert({
    user_id: currentUser.id,
    progress,
    updated_at: new Date().toISOString()
  }, { onConflict: "user_id" });

  if (error) throw error;
}

let progressWriteQueue = Promise.resolve();

function queuePlayerProgressSave(progress) {
  progressWriteQueue = progressWriteQueue.catch(() => {}).then(() => savePlayerProgress(progress));
  return progressWriteQueue;
}

async function flushPlayerProgressSync() {
  if (!progressSyncReady || !client || !currentUser || !window.tambayanProgress) return;
  clearTimeout(progressSyncTimer);
  await queuePlayerProgressSave(window.tambayanProgress.getState());
}

async function restoreMainProfilePhotoFromCloudProgress(progress) {
  if (!client || !currentUser || !progress || typeof progress !== "object") return false;

  // Older Avatar Studio saves kept the JPEG data URL inside player_progress.
  // Restore only the signed-in user's own photo, and never replace an existing URL.
  const photoData = String(progress.profile?.photo || "");
  if (!photoData.startsWith("data:image/jpeg;base64,")) return false;

  const { data: existingProfile, error: profileReadError } = await client
    .from("profiles")
    .select("photo_url")
    .eq("user_id", currentUser.id)
    .maybeSingle();
  if (profileReadError) throw profileReadError;
  if (existingProfile?.photo_url) return false;

  const response = await fetch(photoData);
  if (!response.ok) throw new Error("Could not read the saved profile photo.");
  const photoBlob = await response.blob();
  if (photoBlob.type !== "image/jpeg" || !photoBlob.size || photoBlob.size > 8 * 1024 * 1024) {
    throw new Error("The saved profile photo is not a valid JPEG within the 8 MB limit.");
  }

  const photoPath = currentUser.id + "/main-profile.jpg";
  const { error: uploadError } = await client.storage.from("profile-photos")
    .upload(photoPath, photoBlob, {
      contentType: "image/jpeg",
      upsert: true,
      cacheControl: "3600"
    });
  if (uploadError) throw uploadError;

  const publicUrl = client.storage.from("profile-photos").getPublicUrl(photoPath).data?.publicUrl || "";
  if (!publicUrl) throw new Error("The restored profile photo URL could not be created.");

  const { error: profileUpdateError } = await client.from("profiles")
    .update({ photo_url: publicUrl + "?v=" + Date.now() })
    .eq("user_id", currentUser.id);
  if (profileUpdateError) throw profileUpdateError;

  console.info("[BT PROFILE] Restored main profile photo from cloud progress.");
  return true;
}

async function syncPlayerProgress() {
  if (!client || !currentUser || !window.tambayanProgress) return;

  // Switch the game to this user's private local save before reading cloud data.
  window.tambayanProgress.useAccount(currentUser.id);

  const { data: cloudRow, error } = await client
    .from("player_progress")
    .select("progress,updated_at")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) throw error;

  if (cloudRow?.progress) {
    await restoreMainProfilePhotoFromCloudProgress(cloudRow.progress);
  }

  let mergedProgress = window.tambayanProgress.getState();

  if (
    cloudRow?.progress &&
    typeof cloudRow.progress === "object" &&
    !Array.isArray(cloudRow.progress)
  ) {
    mergedProgress = window.tambayanProgress.applyCloudProgress(cloudRow.progress);
  }

  // Persist even a new account's initial state to its own cloud row.
  await savePlayerProgress(mergedProgress);

  window.removeEventListener("tambayan:progress-saved", handleProgressSaved);
  window.addEventListener("tambayan:progress-saved", handleProgressSaved);
  progressSyncReady = true;
  window.tambayanProgress.accountProgressReady = true;
  window.dispatchEvent(new CustomEvent("tambayan:account-progress-ready"));
}

function handleProgressSaved(event) {
  if (!progressSyncReady || !client || !currentUser) return;

  const progress = event.detail?.progress;
  if (!progress || typeof progress !== "object") return;

  clearTimeout(progressSyncTimer);

  progressSyncTimer = setTimeout(async () => {
    try {
      await queuePlayerProgressSave(progress);
    } catch (error) {
      console.error("Could not sync player progress:", error);
      status("Your progress is saved on this device, but cloud sync failed. 💜", true);
    }
  }, 800);
}

  async function initialize() {
    try {
      await loadSupabase();
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      window.tambayanSupabaseClient = client;
      const { data: sessionData, error: sessionError } = await client.auth.getSession();

if (sessionError) throw sessionError;

currentUser = sessionData.session?.user || null;

// Maintenance stays active for everyone except the verified site owner.
// The query parameter only reveals the login form; it never grants access by itself.
const previewRequested = new URLSearchParams(window.location.search).get("bt-preview") === "1";
const previewOwnerEmail = "glydelarat@gmail.com";
if (previewRequested && currentUser && !currentUser.is_anonymous &&
    String(currentUser.email || "").toLowerCase() === previewOwnerEmail) {
  document.documentElement.classList.remove("bt-maintenance-active", "bt-maintenance-preview-requested");
  document.documentElement.classList.add("bt-maintenance-preview");
  if (!document.getElementById("bt-owner-preview-banner")) {
    const previewBanner = document.createElement("div");
    previewBanner.id = "bt-owner-preview-banner";
    previewBanner.innerHTML = '👑 OWNER PREVIEW · PUBLIC SITE IS STILL IN MAINTENANCE <button type="button" id="bt-owner-preview-exit">Exit preview</button>';
    document.body.appendChild(previewBanner);
    document.getElementById("bt-owner-preview-exit").addEventListener("click", () => {
      window.location.href = window.location.pathname;
    });
  }
} else if (previewRequested && currentUser && !currentUser.is_anonymous) {
  document.documentElement.classList.remove("bt-maintenance-preview-requested");
  document.documentElement.classList.add("bt-maintenance-active");
}


// Link an existing device subscription to this signed-in account automatically.
// This is safe to repeat and prevents the app asking for manual sync each launch.
if (currentUser && !currentUser.is_anonymous) {
  await restoreChatPushSubscription();
} else {
  pushSubscriptionActive = false;
}

try {
  const savedChatTheme = localStorage.getItem(chatThemeStorageKey()) || "lavender";
  applyChatTheme(savedChatTheme);
} catch (_) {
  applyChatTheme("lavender");
}

if (!currentUser || currentUser.is_anonymous) {
  document.documentElement.classList.remove("auth-checking");
  document.documentElement.classList.add("auth-locked");

  // Visitors go straight to the actual email/password form.
  const gate = $("authGate");
  if (gate) gate.style.display = "none";
  const dialog = $("accountDialog");
  if (dialog && !dialog.open) {
    $("accountTitle").textContent = "Welcome back! 💜";
    $("accountDescription").textContent = "Log in to continue your Bading Tambayan journey.";
    $("accountEmail").style.display = "";
    $("accountPassword").style.display = "";
    $("accountLogin").style.display = "";
    $("accountSignup").style.display = "";
    $("accountForgot").style.display = "";
    $("accountNewPasswordLabel").style.display = "none";
    $("accountNewPassword").style.display = "none";
    $("accountChangePassword").style.display = "none";
    $("accountStatus").textContent = "";
    dialog.showModal();
  }
  return;
}

// A valid session is enough to reveal the site. Do not keep the login gate
// visible while the slower profile/progress synchronization runs.
document.documentElement.classList.remove("auth-checking", "auth-locked");

try {
  await syncPlayerProgress();
} catch (progressError) {
  console.error("Player progress sync failed:", progressError);
  status("Cloud sync couldn't load. Your local progress is safe. 💜", true);
}
document.documentElement.classList.remove("auth-checking");
document.documentElement.classList.remove("auth-locked");

      const accountEmailDisplay = $("onlineAccountEmailDisplay");
if (accountEmailDisplay) {
  accountEmailDisplay.textContent =
    currentUser.email || "Email not available";
}

      const savedProgress = window.tambayanProgress?.getState?.();
      const localName = savedProgress?.profile?.name ||
        document.getElementById("welcomeName")?.textContent ||
        "Tambay";
      const localAvatar = savedProgress?.profile?.avatar || "💜";

      // Ensure the overall Bading Tambayan identity exists independently
      // of the Online Tambayan/chatroom profile. Older accounts may predate
      // the public profiles sync, so seed it from the main saved game profile
      // only when no main profile row exists yet.
      const {data: mainProfile, error: mainProfileError} = await client
        .from("profiles").select("user_id,display_name,avatar")
        .eq("user_id", currentUser.id).maybeSingle();
      if (mainProfileError) throw mainProfileError;
      // Never overwrite an existing main profile during login. The saved
      // progress cache may be stale or belong to a previous profile state;
      // Avatar Studio's explicit Save action is the authoritative updater.
      // Only seed legacy accounts that do not yet have a main profile row.
      if (!mainProfile) {
        const {error: seedMainProfileError} = await client.from("profiles").upsert({
          user_id:currentUser.id,
          display_name:localName.trim().slice(0,24)||"Tambay",
          avatar:localAvatar
        }, {onConflict:"user_id"});
        if (seedMainProfileError) throw seedMainProfileError;
      }

      // This profile is exclusively for the Online Tambayan/chatroom.
      const { data: savedProfile, error: profileError } = await client
        .from("chat_profiles").select("display_name,avatar")
        .eq("user_id", currentUser.id).maybeSingle();
      if (profileError) throw profileError;

      // Keep the chatroom identity independent from the main site profile.
      profile = savedProfile
        ? {
            display_name: (savedProfile.display_name || localName).trim().slice(0, 24) || "Tambay",
            avatar: savedProfile.avatar || localAvatar
          }
        : {
            display_name: localName.trim().slice(0, 24) || "Tambay",
            avatar: localAvatar
          };

      $("onlineName").value = profile.display_name;
      $("onlineAvatar").value = profile.avatar;

      // Only create a profile when this account does not already have one.
      if (!savedProfile) await saveProfile(false);

      const notificationParams = new URLSearchParams(window.location.search);
      const notificationDmId = notificationParams.get("openDm");
      const notificationRoomId = notificationParams.get("openRoom");
      const notificationMessageId = notificationParams.get("openMessage");
      // Hydrate both inbox sources in a deterministic order on first load.
      // Rooms must be ready before the DM directory's first render; then load
      // conversations and member profiles so private chats are visible immediately.
      await refreshRoomList();
      await initializeDirectMessages();
      if (!notificationDmId) await loadDmDirectory(true);

      if (notificationDmId) {
        // Remove the one-time deep link so refreshes do not reopen the same chat.
        window.history.replaceState({}, "", window.location.pathname + window.location.hash);
        // initializeDirectMessages already loads the inbox; open directly from its warm cache.
        const dmPeer = dmConversations.get(notificationDmId);
        if (dmPeer) {
          const welcomeScreen = $("welcomeUniverse");
          if (welcomeScreen) welcomeScreen.hidden = true;
          document.documentElement.classList.remove("welcome-open");
          await openDmConversation(notificationDmId);
          if (notificationMessageId) {
            const targetMessage = $("btDmMessages")?.querySelector('[data-dm-message="' + CSS.escape(notificationMessageId) + '"]');
            if (targetMessage) {
              targetMessage.scrollIntoView({ behavior: "smooth", block: "center" });
              targetMessage.style.outline = "2px solid #c69aff";
              targetMessage.style.outlineOffset = "4px";
              window.setTimeout(() => { targetMessage.style.outline = ""; targetMessage.style.outlineOffset = ""; }, 3500);
            }
          }
          status("Opened your private conversation. 💜");
        } else {
          // A notification should never strand the user on the welcome screen.
          const welcomeScreen = $("welcomeUniverse");
          if (welcomeScreen) welcomeScreen.hidden = true;
          document.documentElement.classList.remove("welcome-open");
          $("btDmPanel").hidden = false;
          await loadDmDirectory();
          status("Your inbox is open, but that conversation couldn't be matched. Please choose it from the inbox.", true);
        }
      } else if (notificationRoomId) {
        // Only open rooms this signed-in account is already a member of.
        const notificationRoom = joinedRooms.find(room => String(room.id) === String(notificationRoomId));
        window.history.replaceState({}, "", window.location.pathname + window.location.hash);

        if (notificationRoom) {
          const welcomeScreen = $("welcomeUniverse");
          if (welcomeScreen) welcomeScreen.hidden = true;
          document.documentElement.classList.remove("welcome-open");
          // Reveal the destination and its loading state immediately; let
          // the room history hydrate into the visible conversation.
          showChatroomView(notificationRoom.id);
          await enterRoom(notificationRoom.id, notificationRoom.room_code, notificationRoom.room_name);
          if (notificationMessageId) {
            const targetMessage = $("onlineMessages")?.querySelector('[data-message-id="' + CSS.escape(notificationMessageId) + '"]');
            if (targetMessage) {
              targetMessage.scrollIntoView({ behavior: "smooth", block: "center" });
              targetMessage.style.outline = "2px solid #c69aff";
              targetMessage.style.outlineOffset = "4px";
              targetMessage.style.borderRadius = "12px";
              window.setTimeout(() => {
                targetMessage.style.outline = "";
                targetMessage.style.outlineOffset = "";
              }, 3500);
            }
          }
        } else {
          saveActiveRoom(null);
          $("onlineRoom").style.display = "none";
          renderRoomList();
          showWelcomeUniverse();
          status("That chatroom isn't available on this account.", true);
        }
      } else {
        status("You're connected! Create a room or join with a code. 💜");
        // Normal visits continue to show the chatroom list.
        saveActiveRoom(null);
        $("onlineRoom").style.display = "none";
        renderRoomList();
        showWelcomeUniverse();
      }
    } catch (error) {
      console.error("Online Tambayan initialization failed:", error);
      const message = error.message || "Could not connect to Online Tambayan. Please refresh.";
      status(message, true);
      // Never leave the visitor on an endless session-restoration screen.
      document.documentElement.classList.remove("auth-checking");
      if (document.documentElement.classList.contains("auth-locked")) {
        const gateMessage = $("authGate")?.querySelector(".auth-gate-description");
        if (gateMessage) gateMessage.textContent = "We couldn't connect just yet. Check your internet connection and try logging in again.";
      }
    }
  }

  async function saveProfile(showNotice = true) {
    if (!client || !currentUser) return;
    const name = $("onlineName").value.trim().slice(0, 24) || "Tambay";
    const avatar = $("onlineAvatar").value.trim().slice(0, 8) || "💜";
    const { error } = await client.from("chat_profiles").upsert({
      user_id: currentUser.id, display_name: name, avatar
    }, { onConflict: "user_id" });
    if (error) throw error;
    profile = { display_name: name, avatar };
    profileCache.clear();
    if (roomChannel && currentRoom) {
      await roomChannel.track({
        user_id: currentUser.id, display_name: profile.display_name,
        avatar: profile.avatar, online_at: new Date().toISOString()
      });
      renderMembers();
    }
    if (showNotice) status("Online profile saved! ✨");
  }

  // Avatar Studio updates the main Tambayan identity only.
  // The chatroom nickname/avatar remain independently stored in chat_profiles.
  window.tambayanSyncPublicProfile = async function (details) {
    if (!client || !currentUser) throw new Error("Account connection is not ready.");
    const name = String(details?.name || "Tambay").trim().slice(0, 24) || "Tambay";
    const avatar = String(details?.avatar || "💜").slice(0, 8) || "💜";
    const photoData = String(details?.photo || "");
    let photoUrl = "";
    if (photoData.startsWith("data:image/")) {
      const response = await fetch(photoData);
      const photoBlob = await response.blob();
      const photoPath = currentUser.id + "/main-profile.jpg";
      const { error: uploadError } = await client.storage.from("profile-photos")
        .upload(photoPath, photoBlob, { contentType: "image/jpeg", upsert: true, cacheControl: "3600" });
      if (uploadError) throw uploadError;
      const publicUrl = client.storage.from("profile-photos").getPublicUrl(photoPath).data?.publicUrl || "";
      photoUrl = publicUrl + "?v=" + Date.now();
    }
    const { data: oldProfile, error: oldProfileError } = await client.from("profiles")
      .select("photo_url").eq("user_id", currentUser.id).maybeSingle();
    if (oldProfileError) throw oldProfileError;
    if (!photoData && oldProfile?.photo_url) {
      await client.storage.from("profile-photos").remove([currentUser.id + "/main-profile.jpg"]);
    }
    const { error } = await client.from("profiles").upsert({
      user_id: currentUser.id,
      display_name: name,
      avatar,
      photo_url: photoUrl || null
    }, { onConflict: "user_id" });
    if (error) throw error;
    return true;
  };

  async function refreshRoomList() {
    if (!client || !currentUser) return;

    const list = $("onlineRoomList");
    list.innerHTML = '<span class="online-muted">Loading your rooms…</span>';

    const { data: memberships, error: memberError } = await client
      .from("room_members")
      .select("room_id")
      .eq("user_id", currentUser.id);

    if (memberError) {
      console.warn("Could not load joined rooms:", memberError);
      list.innerHTML = '<span class="online-muted">Could not load your rooms. You can still join with a code.</span>';
      return;
    }

    const ids = [...new Set((memberships || []).map(row => row.room_id).filter(Boolean))];
    if (!ids.length) {
      roomUnreadCounts.clear();
      roomLatestMessages.clear();
      joinedRooms = [];
      syncBackgroundRoomListeners();
      renderRoomList();
      if (typeof renderDmHeads === "function") renderDmHeads();
      if (typeof renderDmDirectory === "function") await renderDmDirectory();
      return;
    }

    const { data: rooms, error: roomsError } = await client
      .from("rooms")
      .select("id,room_code,room_name")
      .in("id", ids);

    if (roomsError) {
      console.warn("Could not load room details:", roomsError);
      list.innerHTML = '<span class="online-muted">Could not load room details. Please refresh.</span>';
      return;
    }

    joinedRooms = rooms || [];
    await refreshUnreadCounts();
    await refreshRoomInboxLatestMessages();
    syncBackgroundRoomListeners();
    renderRoomList();
    if (typeof renderDmDirectory === "function") await renderDmDirectory();
  }

  async function refreshRoomInboxLatestMessages() {
    roomLatestMessages.clear();
    const ids = joinedRooms.map(room => String(room.id));
    if (!ids.length) return;
    const { data, error } = await client.from("messages")
      .select("id,room_id,user_id,content,created_at")
      .in("room_id", ids)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) {
      console.warn("Could not load latest chatroom inbox messages:", error);
      return;
    }
    for (const message of data || []) {
      const id = String(message.room_id);
      if (!roomLatestMessages.has(id)) roomLatestMessages.set(id, message);
    }
  }

  async function refreshUnreadCounts() {
    const { data, error } = await client.rpc("get_my_room_unread_counts");

    if (error) {
      console.warn("Could not load unread counts:", error);
      return;
    }

    roomUnreadCounts.clear();

    // Supabase RPCs may return either a JSON object keyed by room ID or
    // a table-shaped array such as [{ room_id, unread_count }].
    if (Array.isArray(data)) {
      for (const row of data) {
        if (!row) continue;
        const roomId = row.room_id ?? row.roomId ?? row.id;
        const count = row.unread_count ?? row.unreadCount ?? row.unread ?? row.count;
        const unread = Number(count);
        if (roomId != null && Number.isFinite(unread) && unread > 0) {
          roomUnreadCounts.set(String(roomId), unread);
        }
      }
    } else if (data && typeof data === "object") {
      for (const [roomId, value] of Object.entries(data)) {
        const count = value && typeof value === "object"
          ? (value.unread_count ?? value.unreadCount ?? value.unread ?? value.count)
          : value;
        const unread = Number(count);
        if (Number.isFinite(unread) && unread > 0) {
          roomUnreadCounts.set(String(roomId), unread);
        }
      }
    }
    if (typeof renderDmHeads === "function") renderDmHeads();
  }

  function renderRoomList() {
    const list = $("onlineRoomList");
    if (!list) return;

    if (!joinedRooms.length) {
      list.innerHTML = '<span class="online-muted">No chatrooms yet. Create one or join using a code!</span>';
      return;
    }

    list.innerHTML = joinedRooms.map(room => `
      <button type="button"
        class="online-room-card ${currentRoom?.id === room.id ? "active" : ""}"
        data-open-room="${safeText(room.id)}">
                <span>💬 <strong>${safeText(room.room_name || "Tambayan Room")}</strong>
          ${(roomUnreadCounts.get(String(room.id)) || 0) > 0
            ? '<span style="display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;margin-left:6px;border-radius:20px;background:#e85d91;color:white;font-size:11px;font-weight:800;">' +
              Math.min(roomUnreadCounts.get(String(room.id)), 99) +
              (roomUnreadCounts.get(String(room.id)) > 99 ? "+" : "") +
              '</span>'
            : ""}
          <small>Code: ${safeText(room.room_code || "")}</small>
        </span>
        <span aria-hidden="true">›</span>
      </button>
    `).join("");

    list.querySelectorAll("[data-open-room]").forEach(button => {
      button.onclick = async () => {
        const room = joinedRooms.find(item => item.id === button.dataset.openRoom);
        if (!room) return;
        try {
          showChatroomView(room.id);
          await enterRoom(room.id, room.room_code, room.room_name);
        } catch (error) {
          console.error(error);
          status(error.message || "Couldn't open room.", true);
        }
      };
    });
  }
    function syncBackgroundRoomListeners() {
    if (!client || !currentUser) return;

    // Refresh room unread totals when this user marks messages read on another device.
    if (!roomReadStateChannel) {
      roomReadStateChannel = client.channel("room-read-state-" + currentUser.id)
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "message_reads",
          filter: "user_id=eq." + currentUser.id
        }, async () => {
          try {
            await refreshUnreadCounts();
            renderRoomList();
            if (typeof renderDmHeads === "function") renderDmHeads();
          } catch (error) {
            console.warn("Could not refresh room chathead read state:", error);
          }
        })
        .subscribe();
    }

    const joinedIds = new Set(joinedRooms.map(room => String(room.id)));

    for (const [roomId, channel] of backgroundRoomChannels) {
      if (!joinedIds.has(roomId)) {
        client.removeChannel(channel);
        backgroundRoomChannels.delete(roomId);
        backgroundNotificationCounts.delete(roomId);
      }
    }

    for (const room of joinedRooms) {
      const roomId = String(room.id);
      if (backgroundRoomChannels.has(roomId)) continue;

      const channel = client.channel("background-room-" + roomId);

      channel
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: "room_id=eq." + room.id
        }, async payload => {
          const message = payload.new;
if (!message) return;

roomLatestMessages.set(roomId, message);
if (typeof renderDmDirectory === "function" && !$("btDmPanel")?.hidden) renderDmDirectory();
if (message.user_id === currentUser.id) return;

if (currentRoom?.id !== roomId) {
  const unread = (roomUnreadCounts.get(roomId) || 0) + 1;
  roomUnreadCounts.set(roomId, unread);
  renderRoomList();
  if (typeof renderDmHeads === "function") renderDmHeads();
}

if (!document.hidden && currentRoom?.id === roomId) return;
if (!document.hidden) {
  document.dispatchEvent(new Event("tambayan:notification"));
}
if (pushSubscriptionActive) return;
if (!("Notification" in window) || Notification.permission !== "granted") return;

          const count = (backgroundNotificationCounts.get(roomId) || 0) + 1;
          backgroundNotificationCounts.set(roomId, count);

          let senderName = "Someone";
          try {
            const { data } = await client.from("chat_profiles")
              .select("display_name")
              .eq("user_id", message.user_id)
              .maybeSingle();
            if (data?.display_name) senderName = data.display_name;
          } catch (error) {
            console.warn("Could not load notification sender:", error);
          }

          const preview = String(message.content || "").slice(0, 160);
          const roomName = room.room_name || "Online Tambayan";

          notificationQueue = notificationQueue.then(async () => {
            const registration = await navigator.serviceWorker.ready;
            await registration.showNotification(roomName, {
              body: count === 1
                ? senderName + ": " + preview
                : count + " new messages · Latest: " + senderName + ": " + preview,
              tag: "tambayan-room-" + roomId,
              renotify: true,
              timestamp: Date.now(),
              data: { roomId }
            });
          }).catch(error => {
            console.warn("Could not show background room notification:", error);
          });
        })
        .subscribe(state => {
          if (state === "CHANNEL_ERROR") {
            console.warn("Background listener connection error for room:", roomId);
          }
        });

      backgroundRoomChannels.set(roomId, channel);
    }
            }

  function showChatroomView(roomId = currentRoom?.id || "") {
    // Open the dedicated conversation destination without activating the Lounge.
    if (typeof window.__btOpenChatroomPage === "function") {
      window.__btOpenChatroomPage(roomId, Boolean(roomId));
    }
    if (typeof section.__btShowOnlineView === "function") {
      section.__btShowOnlineView("chat");
      return;
    }
    const chatTab = section.querySelector('.online-section-nav button[data-online-view="chat"]');
    if (chatTab) chatTab.click();
  }

  async function createRoom() {
    if (!client) return status("Still connecting. Please wait.", true);
    const name = $("onlineRoomName").value.trim() || "Tambayan Room";
    try {
      await saveProfile(false);
      const { data, error } = await client.rpc("create_room", { p_name: name });
      if (error) throw error;
      const result = Array.isArray(data) ? data[0] : data;
      if (!result?.room_id || !result?.room_code) throw new Error("Unexpected room response.");
      await enterRoom(result.room_id, result.room_code, name, "🎉 Your room, " + name + ", was created successfully! To find it later, open Online Tambayan → Chat → My Chatrooms.");
      $("onlineRoomName").value = "";
      showChatroomView();
    } catch (error) {
      console.error(error);
      status(error.message || "Couldn't create room.", true);
    }
  }

  async function joinRoom() {
    if (!client) return status("Still connecting. Please wait.", true);
    const code = $("onlineJoinCode").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return status("Enter the six-character room code.", true);
    try {
      await saveProfile(false);
      const { data, error } = await client.rpc("join_room", { p_code: code });
      if (error) throw error;
      const roomId = typeof data === "string" ? data :
        Array.isArray(data) ? data[0] : data?.room_id;
      if (!roomId) throw new Error("Couldn't read room ID.");
      const { data: room, error: roomError } = await client
        .from("rooms").select("id,room_code,room_name").eq("id", roomId).single();
      if (roomError) throw roomError;
      await enterRoom(room.id, room.room_code, room.room_name, "🎉 Successfully joined " + room.room_name + "! To find it later, open Online Tambayan → Chat → My Chatrooms.");
      notifyRoomJoin(room.id);
      showChatroomView();
    } catch (error) {
      console.error(error);
      status(error.message || "Couldn't join room.", true);
    }
  }

  async function enterRoom(roomId, code, roomName, connectedNotice = "") {
    await leaveRoom(false);
    currentRoom = { id: roomId, code, name: roomName };
saveActiveRoom(currentRoom);
roomUnreadCounts.delete(String(roomId));
if (typeof renderDmHeads === "function") renderDmHeads();
$("onlineRoom").style.display = "block";
renderRoomList();
    $("onlineRoomTitle").textContent = roomName;
    $("onlineRoomCode").textContent = code;
    $("onlineTypingIndicator").textContent = "";
    messageIds = new Set();
    oldestMessageCursor = null;
    hasMoreMessages = true;
    loadingOlderMessages = false;
    seenMessageIds.clear();
    receiptMessageIds.clear();
    profileCache.clear();
    typingUsers.clear();

    await loadMessages();
    // Only the latest 50 messages are rendered; mark the full room history
    // read so older unread messages cannot leave a chathead badge stuck.
    await markRoomHistoryRead(roomId);
    await refreshRoomList();
    renderRoomList();

    roomChannel = client.channel("online-room-" + roomId, {
      config: { presence: { key: currentUser.id }, broadcast: { self: false, ack: true } }
    });

        roomChannel
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "messages",
        filter: "room_id=eq." + roomId
      }, async payload => {
        if (payload.new?.user_id !== currentUser.id && !document.hidden) {
          document.dispatchEvent(new Event("tambayan:notification"));
        }
        await appendMessage(payload.new);
      })
      .on("postgres_changes", {
        event: "UPDATE", schema: "public", table: "messages", filter: "room_id=eq." + roomId
      }, payload => { updateEditedMessageBubble(payload.new, "room"); })
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "chat_message_reactions",
        filter: "room_id=eq." + roomId
      }, payload => {
        const row=payload.new;
        const item=document.querySelector('.online-message[data-message-id="'+String(row?.message_id||"")+'"]');
        if(item&&row)refreshBubbleReactions(item,{id:row.message_id,room_id:roomId},"room");
      })
      .on("postgres_changes", {
        event: "DELETE", schema: "public", table: "chat_message_reactions",
        filter: "room_id=eq." + roomId
      }, payload => {
        const row=payload.old;
        if(row?.message_id){const item=document.querySelector('.online-message[data-message-id="'+String(row.message_id)+'"]');if(item)refreshBubbleReactions(item,{id:row.message_id,room_id:roomId},"room");}
        else document.querySelectorAll("#onlineMessages .online-message").forEach(item=>refreshBubbleReactions(item,{id:item.dataset.messageId,room_id:roomId},"room"));
      })
      .on("postgres_changes", {
        event: "DELETE", schema: "public", table: "messages", filter: "room_id=eq." + roomId
      }, payload => { const deletedId = String(payload.old?.id || ""); document.querySelector(`.online-message[data-message-id="${deletedId}"]`)?.remove(); messageIds.delete(deletedId); })
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "message_reads"
      }, payload => { handleReadReceipt(payload.new); })
      .on("presence", { event: "sync" }, renderMembers)
      .on("broadcast", { event: "typing" }, event => { handleTyping(event?.payload); })
      .subscribe(async state => {
        if (state === "SUBSCRIBED") {
                    await roomChannel.track({
            user_id: currentUser.id, display_name: profile.display_name,
            avatar: profile.avatar, online_at: new Date().toISOString()
          });

          await catchUpRoomMessages();

          status(connectedNotice || ("You're in " + roomName + ". Share code " + code + " with friends!"));
        } else if (state === "CHANNEL_ERROR") {
          status("Room connection error. Please rejoin.", true);
        }
      });
  }
  async function prepareMessageReceipts(messages) {
    const ownMessageIds = messages
      .filter(message => message.user_id === currentUser.id)
      .map(message => message.id);
    const incomingMessages = messages.filter(message => message.user_id !== currentUser.id);
    const senderIds = [...new Set(incomingMessages.map(message => message.user_id).filter(Boolean))]
      .filter(userId => !profileCache.has(userId));

    const tasks = [];

    if (senderIds.length) {
      tasks.push((async () => {
        const { data, error } = await client.from("chat_profiles")
          .select("user_id,display_name,avatar")
          .in("user_id", senderIds);
        if (error) {
          console.warn("Could not preload chat profiles:", error);
          return;
        }
        for (const senderId of senderIds) {
          const found = (data || []).find(row => row.user_id === senderId);
          profileCache.set(senderId, found
            ? { display_name: found.display_name || "Tambay", avatar: found.avatar || "💜" }
            : { display_name: "Tambay", avatar: "💜" });
        }
      })());
    }

    if (ownMessageIds.length) {
      tasks.push((async () => {
        const { data, error } = await client.from("message_reads")
          .select("message_id,user_id")
          .in("message_id", ownMessageIds);
        if (error) {
          console.warn("Could not load read receipts:", error);
          return;
        }
        for (const read of data || []) {
          if (read.user_id !== currentUser.id) {
            receiptMessageIds.add(String(read.message_id));
          }
        }
      })());
    }

    if (incomingMessages.length) {
      const rows = incomingMessages.map(message => ({
        message_id: message.id,
        user_id: currentUser.id
      }));
      for (const message of incomingMessages) seenMessageIds.add(String(message.id));
      tasks.push((async () => {
        const { error } = await client.from("message_reads")
          .upsert(rows, { onConflict: "message_id,user_id", ignoreDuplicates: true });
        if (error) {
          for (const message of incomingMessages) seenMessageIds.delete(String(message.id));
          console.warn("Could not mark loaded messages as seen:", error);
        }
      })());
    }

    await Promise.all(tasks);
  }

  // Opening a chatroom marks the entire room history as read, not only
  // the latest 50 messages rendered in the chat window. Otherwise older
  // unread messages can leave a chathead badge stuck at a small number.
  async function markRoomHistoryRead(roomId) {
    if (!client || !currentUser || !roomId) return;
    const pageSize = 500;
    let offset = 0;

    try {
      while (true) {
        const { data, error } = await client.from("messages")
          .select("id")
          .eq("room_id", roomId)
          .neq("user_id", currentUser.id)
          .order("created_at", { ascending: true })
          .range(offset, offset + pageSize - 1);

        if (error) throw error;
        const rows = (data || []).map(message => ({
          message_id: message.id,
          user_id: currentUser.id
        }));

        if (rows.length) {
          const { error: receiptError } = await client.from("message_reads")
            .upsert(rows, { onConflict: "message_id,user_id", ignoreDuplicates: true });
          if (receiptError) throw receiptError;
        }

        if (!data || data.length < pageSize) break;
        offset += pageSize;
      }

      await refreshUnreadCounts();
      renderRoomList();
      if (typeof renderDmHeads === "function") renderDmHeads();
    } catch (error) {
      console.warn("Could not mark the full chatroom history as read:", error);
    }
  }

  async function loadMessages() {
    const messagesBox = $("onlineMessages");
    const roomId = currentRoom.id;

    messagesBox.innerHTML = '<span class="online-muted">Loading chat…</span>';
    oldestMessageCursor = null;
    hasMoreMessages = true;
    loadingOlderMessages = false;
    messageIds = new Set();

    const olderStatus = $("onlineOlderMessagesStatus");
    if (olderStatus) olderStatus.style.display = "none";

    const { data, error } = await client.from("messages")
      .select("id,user_id,content,created_at,reply_to")
      .eq("room_id", roomId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(50);

    if (error) throw error;
    if (!currentRoom || currentRoom.id !== roomId) return;

    const messages = (data || []).reverse();
    messagesBox.innerHTML = "";
    hasMoreMessages = messages.length === 50;

    if (messages.length) {
      const oldest = messages[0];
      oldestMessageCursor = { created_at: oldest.created_at, id: oldest.id };
    }

    await prepareMessageReceipts(messages);
    for (const message of messages) {
      await appendMessage(message, false, false);
    }

    // Always open a room at its newest message.
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }
  async function catchUpRoomMessages() {
    if (!currentRoom) return;

    const roomId = currentRoom.id;
    try {
      const { data, error } = await client.from("messages")
        .select("id,user_id,content,created_at,reply_to")
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(100);

      if (error) throw error;
      if (!currentRoom || currentRoom.id !== roomId) return;

      const messages = (data || []).reverse();
      await prepareMessageReceipts(messages);

      for (const message of messages) {
        await appendMessage(message, false, false);
      }

      // Catch-up can add messages received during connection; stay at the bottom.
      $("onlineMessages").scrollTop = $("onlineMessages").scrollHeight;
    } catch (error) {
      console.warn("Could not catch up on room messages:", error);
    }
  }
      async function loadOlderMessages() {
  if (
    !currentRoom ||
    !oldestMessageCursor ||
    !hasMoreMessages ||
    loadingOlderMessages
  ) return;

  loadingOlderMessages = true;

  const messagesBox = $("onlineMessages");
  const olderStatus = $("onlineOlderMessagesStatus");

  const roomId = currentRoom.id;
  const oldScrollHeight = messagesBox.scrollHeight;
  const oldScrollTop = messagesBox.scrollTop;

  if (olderStatus) {
    olderStatus.textContent = "Loading older messages...";
    olderStatus.style.display = "block";
  }

  try {
    const cursor = oldestMessageCursor;

    const { data, error } = await client.from("messages")
      .select("id,user_id,content,created_at,reply_to")
      .eq("room_id", roomId)
      .or(
        `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(50);

    if (error) throw error;

    if (!currentRoom || currentRoom.id !== roomId) return;

    const messages = (data || []).reverse();

    if (!messages.length) {
      hasMoreMessages = false;
      return;
    }

    hasMoreMessages = messages.length === 50;

    const oldest = messages[0];

    oldestMessageCursor = {
      created_at: oldest.created_at,
      id: oldest.id
    };

    await prepareMessageReceipts(messages);
    for (const message of messages) {
      await appendMessage(message, false, false);
    }

    const newScrollHeight = messagesBox.scrollHeight;

    messagesBox.scrollTop =
      oldScrollTop + (newScrollHeight - oldScrollHeight);

  } catch (error) {
    console.warn("Could not load older messages:", error);
  } finally {
    loadingOlderMessages = false;

    if (olderStatus) {
      olderStatus.style.display = "none";
    }
  }
    }

  async function getMessageProfile(userId) {
    if (!userId) return { display_name: "Tambay", avatar: "💜" };
    if (userId === currentUser.id) return profile;
    if (profileCache.has(userId)) return profileCache.get(userId);
    const fallback = { display_name: "Tambay", avatar: "💜" };
    const { data, error } = await client.from("chat_profiles")
      .select("display_name,avatar").eq("user_id", userId).maybeSingle();
    const result = !error && data ? data : fallback;
    profileCache.set(userId, result);
    return result;
  }

  function updateReceiptDisplay(messageId) {
    const item = $("onlineMessages").querySelector(
      '[data-message-id="' + CSS.escape(String(messageId)) + '"]'
    );
    if (!item) return;
    const receipt = item.querySelector(".online-message-receipt");
    if (!receipt) return;
    receipt.textContent = receiptMessageIds.has(String(messageId)) ? "✓✓ Seen" : "✓ Sent";
  }

  function handleReadReceipt(read) {
    if (!read || !read.message_id || read.user_id === currentUser.id) return;
    const id = String(read.message_id);
    receiptMessageIds.add(id);
    updateReceiptDisplay(id);
  }

  async function markMessageRead(message) {
    if (!message || message.user_id === currentUser.id) return;
    const id = String(message.id);
    if (seenMessageIds.has(id)) return;
    seenMessageIds.add(id);
    const { error } = await client.from("message_reads").upsert({
      message_id: message.id,
      user_id: currentUser.id
    }, { onConflict: "message_id,user_id", ignoreDuplicates: true });
    if (error) {
      seenMessageIds.delete(id);
      console.warn("Could not mark message as seen:", error);
    }
  }
  function showPhotoPreview(url) {
  let preview = document.getElementById("onlinePhotoPreview");

  if (!preview) {
    preview = document.createElement("div");
    preview.id = "onlinePhotoPreview";
    preview.style.cssText = `
      position:fixed;
      inset:0;
      background:rgba(0,0,0,.9);
      display:flex;
      align-items:center;
      justify-content:center;
      z-index:99999;
      padding:20px;
      cursor:pointer;
    `;

    preview.innerHTML = `
      <img style="max-width:100%;max-height:90vh;object-fit:contain;border-radius:12px;">
      <span style="position:absolute;top:20px;right:24px;color:white;font-size:32px;">×</span>
    `;

    preview.addEventListener("click", () => {
      preview.style.display = "none";
    });

    document.body.appendChild(preview);
  }

  preview.querySelector("img").src = url;
  preview.style.display = "flex";
      }

  // Reactions are stored separately from message text and composer emoji controls.
  // The picker uses standard Unicode emoji graphemes supported by modern Android/iOS browsers.
  const btQuickReactionEmojis = ["❤️","😂","😭","🥹","😍","🔥","💀","👀","👍","🫶","👏","🙌","🥰","✨","💜"];
  const btPublicQuickReactionEmojis = ["❤️","😂","😭","🥹","😍","🔥","💀","👀","👍","🫶"];
  const btMoreReactionEmojis = [
    "👍","👎","🫶","👏","🙌","🤝","🙏","💪","🫡","🤗","🤔","🤨","😐","😑","🙄","😏",
    "😳","🥺","🥰","😘","😚","😋","😜","🤪","😝","🤣","🥲","😊","😁","😆","😅","😉",
    "😎","🤓","🤩","🥳","😮","😲","😱","😤","😡","🤬","😢","☹️","🙁","😞","😔","😟",
    "😣","😖","😫","😭","😴","🤤","🤧","🤒","🤕","🤢","🤮","🥴","😵","🤯","🥶","🥵",
    "💜","💙","💚","💛","🧡","🩷","🩵","🤍","🖤","🤎","💔","❤️‍🔥","❤️‍🩹","💕","💞","💓",
    "💗","💖","💘","💝","💟","❣️","💯","💢","💥","💫","💦","💨","💤","✨","⭐","🌟",
    "🎉","🎊","🎈","🎁","🏆","🥇","🗣️","👑","💅","🤡","👻","💀","☠️","👽","🤖",
    "🐱","🐶","🐸","🐼","🐻","🦋","🌈","🌸","🌷","🌹","🌻","🍀","🌙","☀️","⚡","🔥",
    "🍓","🍒","🍑","🍉","🍇","🍰","🧋","☕","🍿","🎧","🎵","🎶","📸","💌","💬","🫧"
  ];
  let btActiveReactionPicker = null;
  function closeBubbleReactionPicker() {
    if (btActiveReactionPicker) btActiveReactionPicker.remove();
    btActiveReactionPicker = null;
  }
  const btReactionRefreshVersions = new WeakMap();
  async function refreshBubbleReactions(item, message, kind) {
    if (!item || !message || !client) return;
    // Local updates and Supabase realtime can request the same refresh together.
    // Only the newest request for this message bubble may render its result.
    const refreshVersion = (btReactionRefreshVersions.get(item) || 0) + 1;
    btReactionRefreshVersions.set(item, refreshVersion);
    const isLatestRefresh = () => btReactionRefreshVersions.get(item) === refreshVersion;
    const dm = kind === "dm";
    const table = dm ? "dm_message_reactions" : "chat_message_reactions";
    const {data,error} = await client.from(table).select("emoji,user_id").eq("message_id",message.id);
    if (error) { console.warn("Could not load message reactions:",error); return {error}; }
    if (!isLatestRefresh()) return;
    let list=item.querySelector(".bt-message-reaction-list");
    if(!list){list=document.createElement("div");list.className="bt-message-reaction-list";list.style.cssText="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px";const actions=item.querySelector(dm?".bt-dm-message-actions":".online-message-actions");if(actions)actions.before(list);else item.appendChild(list);}
    list.replaceChildren();
    const grouped=new Map();
    for(const row of data||[]){if(!grouped.has(row.emoji))grouped.set(row.emoji,[]);grouped.get(row.emoji).push(row.user_id);}
    const reactingIds=[...new Set([...grouped.values()].flat())];
    let reactingNames=new Map();
    if(reactingIds.length){
      const {data:names}=await client.from("chat_profiles").select("user_id,display_name").in("user_id",reactingIds);
      if (!isLatestRefresh()) return;
      for(const person of names||[])reactingNames.set(person.user_id,person.display_name||"Tambay");
    }
    for(const [emoji,users] of grouped){
      const pill=document.createElement("button");pill.type="button";pill.textContent=emoji+" "+users.length;
      pill.className="bt-message-reaction-pill"+(users.includes(currentUser.id)?" is-mine":"");
      pill.title=users.map(id=>reactingNames.get(id)||"Member").join(", ")+" · tap to toggle yours";
      pill.style.cssText="border:1px solid rgba(190,150,230,.3);border-radius:999px;padding:3px 8px;background:"+(users.includes(currentUser.id)?"rgba(190,140,255,.32)":"rgba(160,120,220,.16)")+";color:inherit;font:inherit;font-size:12px;cursor:pointer";
      pill.onclick=async event=>{event.stopPropagation();try{if(users.includes(currentUser.id)){const {error:e}=await client.from(table).delete().eq("message_id",message.id).eq("user_id",currentUser.id).eq("emoji",emoji);if(e)throw e;}else{const row=dm?{message_id:message.id,conversation_id:message.conversation_id,user_id:currentUser.id,emoji}:{message_id:message.id,room_id:message.room_id||currentRoom?.id,user_id:currentUser.id,emoji};const {error:e}=await client.from(table).insert(row);if(e&&e.code!=="23505")throw e;if(!e)window.btPushActivityNotification?.(dm?"dm_reaction":"chat_reaction",dm?"dm_message":"chat_message",message.id);}const refreshed=await refreshBubbleReactions(item,message,kind);if(refreshed?.error)throw refreshed.error;}catch(e){console.warn("Reaction update failed:",e);alert("Could not update this reaction: "+(e?.message||"Please try again."));}};
      list.appendChild(pill);
    }
    list.hidden=!grouped.size;
  }
  function showBubbleReactionPicker(item,message,kind){
    if(!item||!message||!currentUser)return;
    closeBubbleReactionPicker();
    const picker=document.createElement("div");
    picker.className="bt-bubble-reaction-picker";
    picker.setAttribute("role","group");
    picker.setAttribute("aria-label","React to message");
    picker.style.cssText="position:fixed;z-index:2147483647;display:flex;flex-wrap:wrap;align-content:flex-start;gap:5px;width:max-content;max-width:min(330px,calc(100vw - 24px));max-height:min(48vh,360px);overflow-y:auto;overscroll-behavior:contain;padding:8px;border:1px solid rgba(205,170,245,.35);border-radius:18px;background:#211a2b;box-shadow:0 10px 35px rgba(0,0,0,.38)";
    const add=async emoji=>{
      try{
        const dm=kind==="dm",table=dm?"dm_message_reactions":"chat_message_reactions";
        if(dm&&(!message.conversation_id||String(message.conversation_id)!==String(dmActiveConversation)))throw new Error("This message is not linked to the active DM conversation. Reopen the conversation and try again.");
        const {data:existing,error:readError}=await client.from(table).select("emoji").eq("message_id",message.id).eq("user_id",currentUser.id).eq("emoji",emoji).maybeSingle();
        if(readError)throw readError;
        if(existing){
          const {error}=await client.from(table).delete().eq("message_id",message.id).eq("user_id",currentUser.id).eq("emoji",emoji);
          if(error)throw error;
        }else{
          const row=dm?{message_id:message.id,conversation_id:message.conversation_id,user_id:currentUser.id,emoji}:{message_id:message.id,room_id:message.room_id||currentRoom?.id,user_id:currentUser.id,emoji};
          const {error}=await client.from(table).insert(row);
          if(error&&error.code!=="23505")throw error;
          if(!error)window.btPushActivityNotification?.(dm?"dm_reaction":"chat_reaction",dm?"dm_message":"chat_message",message.id);
        }
        const refreshed=await refreshBubbleReactions(item,message,kind);
        if(refreshed?.error)throw refreshed.error;
        closeBubbleReactionPicker();
      }catch(e){console.warn("Could not toggle reaction:",e);alert("Could not add your reaction: "+(e?.message||"Please try again."));}
    };
    const render=emoji=>{
      const b=document.createElement("button");b.type="button";b.textContent=emoji;
      b.setAttribute("aria-label","React with "+emoji);b.title="React with "+emoji;
      b.style.cssText="flex:0 0 36px;width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:10px;background:rgba(255,255,255,.08);font-size:21px;line-height:1;cursor:pointer;touch-action:manipulation";
      b.onclick=e=>{e.preventDefault();e.stopPropagation();add(emoji);};
      picker.appendChild(b);
    };
    (kind === "dm" ? btQuickReactionEmojis : btPublicQuickReactionEmojis).forEach(render);
    // DM uses a fixed set of 15 quick reactions; no expansion control.
    function positionPicker(){
      const anchor=item.getBoundingClientRect(),bounds=picker.getBoundingClientRect();
      picker.style.left=Math.max(12,Math.min(innerWidth-bounds.width-12,anchor.left))+"px";
      picker.style.top=Math.max(12,Math.min(innerHeight-bounds.height-12,anchor.top-bounds.height-8))+"px";
    }
    document.body.appendChild(picker);
    positionPicker();
    btActiveReactionPicker=picker;
    // Dismiss on completed outside clicks, not pointerdown. On mobile,
    // removing the picker during pointerdown can prevent the emoji button's
    // synthesized click event from firing.
    const dismiss=e=>{
      if(!picker.contains(e.target)){
        closeBubbleReactionPicker();
        document.removeEventListener("click",dismiss,true);
        document.removeEventListener("keydown",onKey,true);
      }
    };
    const onKey=e=>{
      if(e.key==="Escape"){
        closeBubbleReactionPicker();
        document.removeEventListener("click",dismiss,true);
        document.removeEventListener("keydown",onKey,true);
      }
    };
    picker.addEventListener("click",e=>e.stopPropagation());
    setTimeout(()=>{
      document.addEventListener("click",dismiss,true);
      document.addEventListener("keydown",onKey,true);
    },0);
  }
  function attachBubbleReactionGesture(item,message,kind){
    let timer=null,longPressed=false,startX=0,startY=0;
    const cancel=()=>{if(timer)clearTimeout(timer);timer=null;};
    const ignored=target=>!!target?.closest?.("button,a,input,audio,video,textarea,select,.bt-message-reaction-list");
    item.addEventListener("contextmenu",e=>{if(ignored(e.target))return;e.preventDefault();showBubbleReactionPicker(item,message,kind);});
    item.addEventListener("pointerdown",e=>{
      if(ignored(e.target)||e.button===2||e.pointerType==="touch")return;
      longPressed=false;cancel();startX=e.clientX;startY=e.clientY;
      timer=setTimeout(()=>{timer=null;longPressed=true;showBubbleReactionPicker(item,message,kind);},400);
    });
    item.addEventListener("pointermove",e=>{
      if(e.pointerType!=="touch"&&timer&&(Math.abs(e.clientX-startX)>12||Math.abs(e.clientY-startY)>12))cancel();
    });
    // Android/iOS: use native touch events for a reliable long press.
    item.addEventListener("touchstart",e=>{
      if(ignored(e.target)||!e.touches?.length)return;
      const t=e.touches[0];longPressed=false;cancel();startX=t.clientX;startY=t.clientY;
      timer=setTimeout(()=>{timer=null;longPressed=true;showBubbleReactionPicker(item,message,kind);},450);
    },{passive:true});
    item.addEventListener("touchmove",e=>{
      if(!timer||!e.touches?.length)return;
      const t=e.touches[0];
      if(Math.abs(t.clientX-startX)>14||Math.abs(t.clientY-startY)>14)cancel();
    },{passive:true});
    ["touchend","touchcancel","pointerup","pointercancel","pointerleave"].forEach(name=>item.addEventListener(name,cancel));
    item.addEventListener("click",e=>{
      if(longPressed){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation?.();longPressed=false;}
    },true);
  }


  function updateEditedMessageBubble(row, kind) {
    if (!row || !row.id) return;
    const selector = kind === "dm"
      ? '[data-dm-message="' + CSS.escape(String(row.id)) + '"]'
      : '.online-message[data-message-id="' + CSS.escape(String(row.id)) + '"]';
    const item = document.querySelector(selector);
    if (!item) return;
    const content = item.querySelector(kind === "dm" ? ".bt-dm-message-content" : ".online-message-content");
    if (!content) return;
    content.textContent = String(row.content || "");
    let marker = item.querySelector(".bt-message-edited");
    if (!marker) {
      marker = document.createElement("small");
      marker.className = "bt-message-edited";
      marker.textContent = "Edited";
      marker.style.cssText = "display:inline-block;margin:4px 0 0 5px;font-size:10px;opacity:.68;font-style:italic";
      content.after(marker);
    }
  }

  async function beginInlineMessageEdit(message, item, kind, contentNode) {
    if (!message || !item || !contentNode || !currentUser) return;
    const ownerId = kind === "dm" ? message.sender_id : message.user_id;
    const raw = String(message.content || "");
    if (ownerId !== currentUser.id || raw.startsWith("[[PHOTO]]") || raw.startsWith("[[VOICE]]")) return;
    if (item.querySelector(".bt-inline-message-editor")) return;

    const editor = document.createElement("div");
    editor.className = "bt-inline-message-editor";
    editor.style.cssText = "display:grid;gap:7px;margin-top:7px;width:100%";
    const field = document.createElement("textarea");
    field.value = raw;
    field.rows = Math.max(2, Math.min(5, raw.split("\n").length));
    field.setAttribute("aria-label", "Edit your message");
    field.style.cssText = "box-sizing:border-box;width:100%;min-width:0;resize:vertical;padding:9px 10px;border:1px solid rgba(198,154,255,.55);border-radius:10px;background:rgba(12,8,25,.55);color:inherit;font:inherit";
    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;gap:7px;flex-wrap:wrap";
    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "Save edit";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    [save, cancel].forEach(button => {
      button.style.cssText = "min-height:30px;padding:5px 10px;border:1px solid rgba(198,154,255,.28);border-radius:8px;background:rgba(169,139,255,.16);color:inherit;font:inherit;font-size:12px;cursor:pointer";
    });
    controls.append(save, cancel);
    editor.append(field, controls);
    contentNode.hidden = true;
    contentNode.after(editor);
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);

    const close = () => {
      editor.remove();
      contentNode.hidden = false;
    };
    cancel.onclick = close;
    save.onclick = async () => {
      const next = field.value.trim();
      if (!next) {
        field.focus();
        return;
      }
      if (next === raw) {
        close();
        return;
      }
      save.disabled = cancel.disabled = true;
      save.textContent = "Saving…";
      try {
        let query = kind === "dm"
          ? client.from("dm_messages").update({ content: next }).eq("id", message.id)
              .eq("conversation_id", message.conversation_id).eq("sender_id", currentUser.id)
          : client.from("messages").update({ content: next }).eq("id", message.id)
              .eq("user_id", currentUser.id);
        const { data, error } = await query.select("id,content").maybeSingle();
        if (error) throw error;
        if (!data) throw new Error("The message was not updated. Check your connection or message permissions, then try again.");
        message.content = data.content;
        close();
        contentNode.textContent = String(data.content || "");
        updateEditedMessageBubble({ id: message.id, content: data.content }, kind);
        let note = item.querySelector(".bt-message-edit-status");
        if (!note) {
          note = document.createElement("small");
          note.className = "bt-message-edit-status";
          note.style.cssText = "display:block;margin-top:4px;color:#cdb6f4;font-size:11px";
          item.appendChild(note);
        }
        note.textContent = "Message updated";
      } catch (error) {
        save.disabled = cancel.disabled = false;
        save.textContent = "Save edit";
        let note = item.querySelector(".bt-message-edit-status");
        if (!note) {
          note = document.createElement("small");
          note.className = "bt-message-edit-status";
          note.style.cssText = "display:block;margin-top:4px;color:#ffb6c5;font-size:11px";
          editor.after(note);
        }
        note.textContent = error?.message || "Could not update this message.";
      }
    };
  }


  // Shared media album: reads existing chat messages and signs their existing storage paths.
  let btMediaAlbumItems = [];
  let btMediaAlbumScope = null;
  let btMediaAlbumFilter = "all";
  function ensureMediaAlbumStyles() {
    if (document.getElementById("btMediaAlbumStyles")) return;
    const style = document.createElement("style");
    style.id = "btMediaAlbumStyles";
    style.textContent = `
      #btMediaAlbum { position:fixed; inset:0; z-index:2147483647; display:flex; align-items:center; justify-content:center; padding:12px; background:rgba(8,7,17,.82); backdrop-filter:blur(12px); }
      #btMediaAlbum[hidden] { display:none!important; }
      #btMediaAlbum .bt-ma-shell { width:min(920px,100%); max-height:min(88vh,900px); display:flex; flex-direction:column; overflow:hidden; border:1px solid rgba(210,183,255,.22); border-radius:22px; background:linear-gradient(145deg,#211a32,#111827); color:#fff; box-shadow:0 24px 80px rgba(0,0,0,.48); }
      #btMediaAlbum .bt-ma-head { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:16px 18px; border-bottom:1px solid rgba(255,255,255,.1); }
      #btMediaAlbum .bt-ma-head strong { display:block; font:600 19px Georgia,serif; }
      #btMediaAlbum .bt-ma-head small { display:block; margin-top:4px; color:#c5b8d6; font-size:11px; }
      #btMediaAlbum button { font:inherit; cursor:pointer; }
      #btMediaAlbum .bt-ma-close { width:38px; height:38px; border:1px solid rgba(255,255,255,.18); border-radius:12px; background:rgba(255,255,255,.08); color:#fff; font-size:23px; }
      #btMediaAlbum .bt-ma-tabs { display:flex; gap:8px; padding:12px 16px; border-bottom:1px solid rgba(255,255,255,.08); }
      #btMediaAlbum .bt-ma-tab { padding:8px 13px; border:1px solid rgba(255,255,255,.14); border-radius:99px; background:rgba(255,255,255,.05); color:#e9def7; font-size:12px; font-weight:800; }
      #btMediaAlbum .bt-ma-tab[aria-pressed="true"] { background:#d9c2ff; border-color:#d9c2ff; color:#281b3a; }
      #btMediaAlbum .bt-ma-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(132px,1fr)); gap:10px; padding:14px; overflow:auto; overscroll-behavior:contain; }
      #btMediaAlbum .bt-ma-card { min-width:0; overflow:hidden; padding:0; border:1px solid rgba(255,255,255,.12); border-radius:13px; background:rgba(255,255,255,.055); color:#fff; text-align:left; }
      #btMediaAlbum .bt-ma-thumb { display:block; width:100%; aspect-ratio:1; object-fit:cover; background:#151521; }
      #btMediaAlbum .bt-ma-meta { display:block; padding:8px; }
      #btMediaAlbum .bt-ma-meta b { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:11px; }
      #btMediaAlbum .bt-ma-meta small { display:block; margin-top:4px; color:#bfb3d1; font-size:10px; }
      #btMediaAlbum .bt-ma-empty { grid-column:1/-1; padding:36px 14px; color:#c7bad9; text-align:center; font-size:13px; line-height:1.6; }
      #btMediaAlbum .bt-ma-viewer { position:fixed; inset:0; z-index:1; display:flex; align-items:center; justify-content:center; padding:20px; background:rgba(0,0,0,.94); }
      #btMediaAlbum .bt-ma-viewer[hidden] { display:none!important; }
      #btMediaAlbum .bt-ma-viewer-media { max-width:100%; max-height:72vh; object-fit:contain; }
      #btMediaAlbum .bt-ma-viewer-actions { position:absolute; left:12px; right:12px; bottom:max(14px,env(safe-area-inset-bottom)); display:flex; justify-content:center; gap:9px; }
      #btMediaAlbum .bt-ma-viewer-actions button { padding:10px 14px; border:1px solid rgba(255,255,255,.22); border-radius:12px; background:rgba(255,255,255,.12); color:#fff; font-weight:800; }
      #btMediaAlbum .bt-ma-viewer-actions button:last-child { background:#d9c2ff; color:#281b3a; }
      @media(max-width:520px) { #btMediaAlbum { padding:0; align-items:stretch; } #btMediaAlbum .bt-ma-shell { max-height:100%; border-radius:0; padding-bottom:env(safe-area-inset-bottom); } #btMediaAlbum .bt-ma-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:7px; padding:10px; } #btMediaAlbum .bt-ma-meta { padding:6px; } #btMediaAlbum .bt-ma-meta b { font-size:10px; } }
    `;
    document.head.appendChild(style);
  }
  function closeMediaAlbum() {
    const modal = document.getElementById("btMediaAlbum");
    if (modal) modal.hidden = true;
    btMediaAlbumScope = null;
  }
  function renderMediaAlbumGrid() {
    const modal = document.getElementById("btMediaAlbum");
    if (!modal) return;
    const grid = modal.querySelector(".bt-ma-grid");
    grid.replaceChildren();
    const items = btMediaAlbumItems.filter(item => btMediaAlbumFilter === "all" || item.kind === btMediaAlbumFilter);
    if (!items.length) {
      const empty = document.createElement("div"); empty.className = "bt-ma-empty";
      empty.textContent = btMediaAlbumFilter === "videos" ? "No videos have been shared in this conversation yet." : "No shared media here yet. Photos and videos sent in this chat will appear here.";
      grid.appendChild(empty); return;
    }
    for (const item of items) {
      const card = document.createElement("button"); card.type = "button"; card.className = "bt-ma-card";
      const media = item.kind === "videos" ? document.createElement("video") : document.createElement("img");
      media.className = "bt-ma-thumb"; media.src = item.url; media.alt = item.kind === "videos" ? "Shared video" : "Shared photo";
      if (item.kind === "videos") { media.muted = true; media.playsInline = true; media.preload = "metadata"; }
      else media.loading = "lazy";
      const meta = document.createElement("span"); meta.className = "bt-ma-meta";
      const sender = document.createElement("b"); sender.textContent = item.sender || "Tambay";
      const date = document.createElement("small"); date.textContent = item.created_at ? new Date(item.created_at).toLocaleString([], {month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"}) : "";
      meta.append(sender,date); card.append(media,meta);
      card.addEventListener("click", () => showMediaAlbumViewer(item));
      grid.appendChild(card);
    }
  }
  function showMediaAlbumViewer(item) {
    const modal = document.getElementById("btMediaAlbum"); if (!modal) return;
    const viewer = modal.querySelector(".bt-ma-viewer"); const stage = viewer.querySelector(".bt-ma-viewer-stage"); stage.replaceChildren();
    const media = item.kind === "videos" ? document.createElement("video") : document.createElement("img");
    media.className = "bt-ma-viewer-media"; media.src = item.url; media.alt = "Shared " + (item.kind === "videos" ? "video" : "photo");
    if (item.kind === "videos") { media.controls = true; media.autoplay = true; media.playsInline = true; }
    stage.appendChild(media);
    viewer.querySelector(".bt-ma-viewer-caption").textContent = (item.sender || "Tambay") + " · " + (item.created_at ? new Date(item.created_at).toLocaleString() : "");
    viewer.hidden = false;
    viewer.querySelector("[data-ma-back]").onclick = () => { const v=stage.querySelector("video"); if(v)v.pause(); viewer.hidden=true; modal.hidden=false; };
    viewer.querySelector("[data-ma-jump]").onclick = async () => {
      const scope = btMediaAlbumScope;
      const v=stage.querySelector("video"); if(v)v.pause();
      viewer.hidden=true; modal.hidden=true;
      try {
        if (scope?.kind === "dm") {
          let target = document.querySelector('#btDmMessages [data-dm-message="' + CSS.escape(String(item.id)) + '"]');
          if (!target) {
            const {data,error}=await client.from("dm_messages").select("id,conversation_id,sender_id,content,created_at,reply_to").eq("id",item.id).eq("conversation_id",scope.id).maybeSingle();
            if(error)throw error; if(data) { await appendDmMessage(data); const box=$("btDmMessages"); const bubbles=[...box.querySelectorAll(".bt-dm-bubble")].sort((a,b)=>(Date.parse(a.dataset.createdAt||"")||0)-(Date.parse(b.dataset.createdAt||"")||0)); bubbles.forEach(el=>box.appendChild(el)); }
            target=document.querySelector('#btDmMessages [data-dm-message="' + CSS.escape(String(item.id)) + '"]');
          }
          if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.classList.add("bt-dm-quote-target");}
        } else if (scope?.kind === "room") {
          let target=document.querySelector('#onlineMessages [data-message-id="' + CSS.escape(String(item.id)) + '"]');
          if(!target) {
            const {data,error}=await client.from("messages").select("id,user_id,content,created_at,reply_to").eq("id",item.id).eq("room_id",scope.id).maybeSingle();
            if(error)throw error; if(data)await appendMessage(data,false,false);
            target=document.querySelector('#onlineMessages [data-message-id="' + CSS.escape(String(item.id)) + '"]');
          }
          if(target){target.scrollIntoView({behavior:"smooth",block:"center"});target.classList.add("bt-dm-quote-target");}
        }
      } catch(error) { console.warn("Could not jump to the original media message:",error); }
    };
  }
  async function openMediaAlbum(kind, id, title) {
    if (!client || !currentUser || !id) return;
    ensureMediaAlbumStyles();
    let modal=document.getElementById("btMediaAlbum");
    if(!modal) {
      modal=document.createElement("div"); modal.id="btMediaAlbum"; modal.hidden=true;
      modal.innerHTML='<section class="bt-ma-shell" role="dialog" aria-modal="true" aria-label="Shared media album"><header class="bt-ma-head"><div><strong>Media album</strong><small class="bt-ma-subtitle">Shared in this conversation</small></div><button type="button" class="bt-ma-close" aria-label="Close media album">×</button></header><nav class="bt-ma-tabs" aria-label="Media filters"><button type="button" class="bt-ma-tab" data-ma-filter="all" aria-pressed="true">All</button><button type="button" class="bt-ma-tab" data-ma-filter="photos" aria-pressed="false">Photos</button><button type="button" class="bt-ma-tab" data-ma-filter="videos" aria-pressed="false">Videos</button></nav><div class="bt-ma-grid" aria-live="polite"><div class="bt-ma-empty">Loading shared media…</div></div><div class="bt-ma-viewer" hidden><div class="bt-ma-viewer-stage"></div><div class="bt-ma-viewer-actions"><button type="button" data-ma-back>Back to album</button><button type="button" data-ma-jump>Jump to message</button></div><span class="bt-ma-viewer-caption" style="position:absolute;top:16px;left:16px;right:16px;text-align:center;color:#fff;font-size:12px"></span></div></section>';
      document.body.appendChild(modal);
      modal.querySelector(".bt-ma-close").onclick=closeMediaAlbum;
      modal.addEventListener("click",event=>{if(event.target===modal)closeMediaAlbum();});
      modal.querySelectorAll("[data-ma-filter]").forEach(button=>button.addEventListener("click",()=>{btMediaAlbumFilter=button.dataset.maFilter;modal.querySelectorAll("[data-ma-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));renderMediaAlbumGrid();}));
    }
    btMediaAlbumScope={kind,id:String(id)}; btMediaAlbumFilter="all"; btMediaAlbumItems=[];
    modal.querySelector(".bt-ma-subtitle").textContent=title+" · Photos and videos shared here";
    modal.querySelector(".bt-ma-grid").innerHTML='<div class="bt-ma-empty">Loading shared media…</div>';
    modal.querySelector(".bt-ma-viewer").hidden=true; modal.hidden=false;
    try {
      const table=kind==="dm"?"dm_messages":"messages",scopeCol=kind==="dm"?"conversation_id":"room_id",bucket=kind==="dm"?"dm-media":"chat-photos";
      const rows=[];
      for(const marker of ["[[PHOTO]]","[[VIDEO]]"]) {
        let offset=0;
        while(true) {
          let query=client.from(table).select(kind==="dm"?"id,conversation_id,sender_id,content,created_at":"id,room_id,user_id,content,created_at").eq(scopeCol,id).like("content",marker+"%").order("created_at",{ascending:false}).range(offset,offset+499);
          const {data,error}=await query;if(error)throw error;
          rows.push(...(data||[]));if(!data||data.length<500)break;offset+=500;
        }
      }
      rows.sort((a,b)=>(Date.parse(b.created_at||"")||0)-(Date.parse(a.created_at||"")||0));
      const paths=rows.map(row=>String(row.content).slice(row.content.indexOf("]]")+2));
      const {data:signed,error:signedError}=paths.length?await client.storage.from(bucket).createSignedUrls(paths,3600):{data:[],error:null};
      if(signedError)throw signedError;
      for(let i=0;i<rows.length;i++) {
        const row=rows[i],raw=String(row.content||""),path=raw.slice(raw.indexOf("]]")+2),signedUrl=(signed||[]).find(entry=>entry.path===path)?.signedUrl;
        if(!signedUrl)continue;
        let sender="You";
        if(kind==="dm") sender=row.sender_id===currentUser.id?"You":(dmActivePeer?.profile?.display_name||"Them");
        else {const p=await getMessageProfile(row.user_id);sender=row.user_id===currentUser.id?"You":(p.display_name||"Tambay");}
        btMediaAlbumItems.push({id:row.id,kind:raw.startsWith("[[VIDEO]]")?"videos":"photos",url:signedUrl,sender,created_at:row.created_at});
      }
      if(btMediaAlbumScope?.kind!==kind||btMediaAlbumScope?.id!==String(id))return;
      renderMediaAlbumGrid();
    } catch(error) {
      const grid=modal.querySelector(".bt-ma-grid");grid.replaceChildren();const msg=document.createElement("div");msg.className="bt-ma-empty";msg.textContent=error?.message||"Could not load the shared media album.";grid.appendChild(msg);
    }
  }
  document.addEventListener("click", event => {
    const button=event.target instanceof Element?event.target.closest("[data-open-media-album]"):null;
    if(!button)return;
    event.preventDefault();event.stopPropagation();
    const kind=button.dataset.openMediaAlbum;
    if(kind==="dm"&&dmActiveConversation)openMediaAlbum("dm",dmActiveConversation,dmActivePeer?.profile?.display_name||"Private chat");
    if(kind==="room"&&currentRoom)openMediaAlbum("room",currentRoom.id,currentRoom.name||"Chatroom");
  }, true);

  async function appendMessage(message, notify = false, markRead = true) {
    if (!message) return;
    message = { ...message, room_id: message.room_id || currentRoom?.id };
    const id = String(message.id);
    if (messageIds.has(id)) return;
    messageIds.add(id);

    const mine = message.user_id === currentUser.id;

    if (
      notify &&
      !mine &&
      document.hidden &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      backgroundNotificationCount++;

      const cachedSender = profileCache.get(message.user_id);
      const notificationName = cachedSender?.display_name || "New message";
      const rawMessagePreview = String(message.content || "");
      const messagePreview = rawMessagePreview.startsWith("[[VOICE]]") ? "🎙️ Voice message" :
        rawMessagePreview.startsWith("[[PHOTO]]") ? "📷 Photo" : rawMessagePreview.startsWith("[[STICKER]]") ? "✨ Sticker" : rawMessagePreview.startsWith("[[MEME]]") ? "😂 Meme" : rawMessagePreview.slice(0, 180);
      const count = backgroundNotificationCount;

      notificationQueue = notificationQueue
        .then(async () => {
          const registration = await navigator.serviceWorker.ready;

          await registration.showNotification(
            currentRoom?.name || "Online Tambayan",
            {
              body: count === 1
                ? `${notificationName}: ${messagePreview}`
                : `${count} new messages · Latest: ${notificationName}: ${messagePreview}`,
              tag: "tambayan-room-" + (currentRoom?.id || "chat"),
              renotify: true,
              timestamp: Date.now(),
              data: { roomId: currentRoom?.id || null, messageId: id, url: "./" }
            }
          );
        })
        .catch(error => {
          console.warn("Could not show notification:", error);
        });
    }

    const sender = await getMessageProfile(message.user_id);
    const who = mine ? profile.display_name : sender.display_name;
    const avatar = mine ? profile.avatar : sender.avatar;

    const item = document.createElement("div");
    item.className = "online-message bt-message-enter" + (mine ? " is-mine" : " is-other");
    item.dataset.messageId = id;
    item.dataset.createdAt = message.created_at || "";

    const time = message.created_at ? new Date(message.created_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    }) : "";

    item.innerHTML = `
      <small>
        <span aria-hidden="true">${safeText(avatar || "💜")}</span>
        <strong>${safeText(who || "Tambay")}</strong>
        · ${safeText(time)}
      </small>
      <div class="online-message-content">${safeText(message.content)}</div>
      <div class="online-message-actions">${mine && !String(message.content || "").startsWith("[[PHOTO]]") && !String(message.content || "").startsWith("[[VOICE]]") && !String(message.content || "").startsWith("[[STICKER]]") ? `<button type="button" class="online-edit-button">✎ Edit</button>` : ""}<button type="button" class="online-reply-button">↩ Reply</button><button type="button" class="online-react-button" aria-label="React to message">☺ React</button>${mine && String(message.content || "").startsWith("[[PHOTO]]") ? `<button type="button" class="online-delete-photo-button">Delete for everyone</button>` : ""}</div>
      ${mine ? `<span class="online-message-receipt">${receiptMessageIds.has(id) ? "✓✓ Seen" : "✓ Sent"}</span>` : ""}
    `;
    if (message.reply_to) {
      const quoted = await client.from("messages").select("id,user_id,content").eq("id", message.reply_to).maybeSingle();
      if (quoted.data) {
        const quotedProfile = await getMessageProfile(quoted.data.user_id);
        const quote = document.createElement("button");
        quote.type = "button";
        quote.className = "online-reply-preview";
        const quotedContent = String(quoted.data.content || "");
        const quotedPreview = quotedContent.startsWith("[[PHOTO]]") ? "📷 Photo" :
          quotedContent.startsWith("[[VOICE]]") ? "🎙️ Voice message" : quotedContent.startsWith("[[STICKER]]") ? "✨ Sticker" : quotedContent.startsWith("[[MEME]]") ? "😂 Meme" : quotedContent.slice(0, 100);
        quote.textContent = (quotedProfile.display_name || "Tambay") + ": " + quotedPreview;
        quote.style.cssText = "display:block;width:100%;text-align:left;margin:6px 0;padding:7px 10px;border-left:3px solid #c69aff;border-radius:8px;background:rgba(160,110,220,.12);color:inherit;font-size:12px;";
        quote.onclick = () => {
          const original = document.querySelector('.online-message[data-message-id="' + String(quoted.data.id) + '"]');
          if (original) original.scrollIntoView({ behavior: "smooth", block: "center" });
        };
        item.insertBefore(quote, item.querySelector(".online-message-content"));
      }
    }
    const contentEl = item.querySelector(".online-message-content");
    // Message colors are controlled by the active personal theme CSS.
    item.querySelector(".online-reply-button").onclick = () => { replyToMessage = { id: message.id, senderName: who || "Tambay", content: message.content || "" }; renderReplyComposer(); $("onlineMessageInput").focus(); };
    item.querySelector(".online-react-button").onclick = event => { event.preventDefault(); event.stopPropagation(); showBubbleReactionPicker(item,message,"room"); };
    const editButton = item.querySelector(".online-edit-button");
    if (editButton) editButton.onclick = () => beginInlineMessageEdit(message, item, "room", contentEl);
    const deleteButton = item.querySelector(".online-delete-photo-button");
    if (deleteButton) deleteButton.onclick = () => deleteOwnPhoto(message, item);

if (String(message.content || "").startsWith("[[VOICE]]")) {
  const path = message.content.slice(9);
  const { data, error } = await client.storage.from("chat-voice").createSignedUrl(path, 3600);
  contentEl.textContent = "";
  if (!error && data?.signedUrl) {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "metadata";
    audio.src = data.signedUrl;
    audio.className = "online-chat-voice";
    audio.setAttribute("aria-label", "Voice message");
    contentEl.appendChild(audio);
  } else {
    contentEl.textContent = "🎙️ Voice message unavailable";
  }
} else if (String(message.content || "").startsWith("[[MEME]]")) {
  const memeId = String(message.content || "").slice(8);
  const meme = window.BTMemeCatalog?.find(item => item.id === memeId);
  contentEl.textContent = "";
  if (meme) {
    const img = document.createElement("img");
    img.src = meme.src; img.alt = meme.label + " meme";
    img.className = "bt-meme-message"; img.loading = "lazy";
    contentEl.appendChild(img);
  } else contentEl.textContent = "😂 Meme";
} else if (String(message.content || "").startsWith("[[STICKER]]")) {
  const stickerId = String(message.content || "").slice(11);
  const sticker = window.BTStickerCatalog?.find(item => item.id === stickerId);
  contentEl.textContent = "";
  if (sticker) {
    const img = document.createElement("img");
    img.src = sticker.src; img.alt = sticker.label + " sticker";
    img.className = "bt-sticker-message"; img.loading = "lazy";
    contentEl.appendChild(img);
  } else contentEl.textContent = "✨ Sticker";
} else if (String(message.content || "").startsWith("[[VIDEO]]")) {
  const path = message.content.slice(9);
  const { data, error } = await client.storage.from("chat-photos").createSignedUrl(path, 3600);
  contentEl.textContent = "";
  if (!error && data?.signedUrl) {
    const video = document.createElement("video"); video.src = data.signedUrl; video.controls = true; video.playsInline = true; video.preload = "metadata"; video.className = "online-chat-photo"; contentEl.appendChild(video);
  } else contentEl.textContent = "🎬 Video unavailable";
} else if (String(message.content || "").startsWith("[[PHOTO]]")) {
  const path = message.content.slice(9);

  const { data, error } = await client.storage
    .from("chat-photos")
    .createSignedUrl(path, 3600);

  contentEl.textContent = "";

  if (!error && data?.signedUrl) {
    const img = document.createElement("img");
    img.src = data.signedUrl;
    img.alt = "Chat photo";
    img.className = "online-chat-photo";
    img.onclick = () => showPhotoPreview(data.signedUrl);
    contentEl.appendChild(img);
  } else {
    contentEl.textContent = "📷 Photo unavailable";
  }
}
        const messageList = $("onlineMessages");
    const wasNearBottom =
      messageList.scrollHeight - messageList.scrollTop - messageList.clientHeight < 80;

    const incomingTime = Date.parse(message.created_at || "");
    const existingItems = Array.from(messageList.querySelectorAll(".online-message"));
    const insertBefore = existingItems.find(existing => {
      const existingTime = Date.parse(existing.dataset.createdAt || "");
      if (Number.isFinite(incomingTime) && Number.isFinite(existingTime) && incomingTime !== existingTime) {
        return existingTime > incomingTime;
      }
      return String(existing.dataset.messageId || "").localeCompare(id) > 0;
    });

    if (insertBefore) messageList.insertBefore(item, insertBefore);
    else messageList.appendChild(item);

    attachBubbleReactionGesture(item,message,"room");
    refreshBubbleReactions(item,message,"room");
    if (wasNearBottom) {
      messageList.scrollTop = messageList.scrollHeight;
    }
    if (!mine && markRead) await markMessageRead(message);
  }
  
  function renderMembers() {
    if (!roomChannel) return;
    const state = roomChannel.presenceState();
    const people = Object.values(state).flat().filter((person, index, all) =>
      all.findIndex(other => other.user_id === person.user_id) === index
    );
    $("onlineMembers").innerHTML = people.length ? people.map(person => `
      <div class="online-member">
        ${safeText(person.avatar || "💜")}
        ${safeText(person.display_name || "Tambay")}
        ${person.user_id === currentUser.id ? "<small>(you)</small>" : ""}
      </div>
    `).join("") : '<span class="online-muted">You\'re the first one here. Invite a friend!</span>';
  }

  function normalizeTypingName(value) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (value && typeof value === "object") {
      const names = [
        value.display_name, value.name, value.nickname, value.username,
        value.user?.display_name, value.profile?.display_name
      ];
      for (const name of names) if (typeof name === "string" && name.trim()) return name.trim();
    }
    return "Someone";
  }

  function updateTypingDisplay() {
    const people = Array.from(typingUsers.values())
      .map(person => normalizeTypingName(person?.name)).filter(Boolean);
    const indicator = $("onlineTypingIndicator");
    if (!indicator) return;
    if (!people.length) indicator.textContent = "";
    else if (people.length === 1) indicator.textContent = "✨ " + people[0] + " is typing...";
    else if (people.length === 2) indicator.textContent = "✨ " + people[0] + " and " + people[1] + " are typing...";
    else indicator.textContent = "✨ Several people are typing...";
  }

  function handleTyping(payload) {
    const data = payload?.payload || payload;
    if (!data || typeof data !== "object" || !data.user_id) return;
    if (data.user_id === currentUser.id) return;
    const userId = data.user_id;
    if (typingUsers.has(userId)) {
      clearTimeout(typingUsers.get(userId).timer);
      typingUsers.delete(userId);
    }
    if (data.is_typing) {
      const timer = setTimeout(() => {
        typingUsers.delete(userId);
        updateTypingDisplay();
      }, 2500);
      typingUsers.set(userId, { name: normalizeTypingName(data.display_name), timer });
    }
    updateTypingDisplay();
  }

  async function broadcastTyping(typing) {
    if (!roomChannel || !currentRoom) return;
    try {
      const result = await roomChannel.send({
        type: "broadcast", event: "typing",
        payload: {
          user_id: currentUser.id,
          display_name: profile.display_name,
          is_typing: typing
        }
      });
      if (result !== "ok") console.warn("Typing broadcast result:", result);
    } catch (error) {
      console.error("Typing broadcast failed:", error);
    }
  }

  function handleMessageTyping() {
    const input = $("onlineMessageInput");
    if (!input.value.trim()) {
      clearTimeout(typingTimer);
      typingTimer = null;
      if (isTyping) {
        isTyping = false;
        broadcastTyping(false);
      }
      return;
    }
    // Send one "typing" signal per typing burst instead of a network
    // broadcast on every keystroke. Keep the expiry timer fresh locally.
    if (!isTyping) {
      isTyping = true;
      broadcastTyping(true);
    }
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      isTyping = false;
      broadcastTyping(false);
    }, 1800);
  }
  function clearVoicePreview() {
    const preview = $("onlineVoicePreview");
    const audio = $("onlineVoicePreviewAudio");
    if (voicePreviewUrl) URL.revokeObjectURL(voicePreviewUrl);
    voicePreviewUrl = null;
    voicePreviewBlob = null;
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
    if (preview) preview.hidden = true;
  }

  function stopVoiceRecording() {
    if (voiceStopTimer) { clearTimeout(voiceStopTimer); voiceStopTimer = null; }
    if (voiceRecorder && voiceRecorder.state !== "inactive") voiceRecorder.stop();
  }

  async function startVoiceRecording() {
    if (!currentRoom || !currentUser) { status("Join a chatroom before recording.", true); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      status("Voice recording isn't supported in this browser. Try an updated Chrome or Safari.", true);
      return;
    }
    try {
      clearVoicePreview();
      voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeCandidates = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];
      const selectedMime = mimeCandidates.find(type => MediaRecorder.isTypeSupported?.(type));
      voiceRecorder = selectedMime ? new MediaRecorder(voiceStream, { mimeType: selectedMime }) : new MediaRecorder(voiceStream);
      voiceChunks = [];
      voiceRecorder.ondataavailable = event => { if (event.data?.size) voiceChunks.push(event.data); };
      voiceRecorder.onstop = () => {
        const mime = voiceRecorder?.mimeType || voiceChunks[0]?.type || "audio/webm";
        voicePreviewBlob = new Blob(voiceChunks, { type: mime });
        voiceChunks = [];
        if (voiceStream) voiceStream.getTracks().forEach(track => track.stop());
        voiceStream = null;
        voiceRecorder = null;
        if (voiceStopTimer) { clearTimeout(voiceStopTimer); voiceStopTimer = null; }
        $("onlineVoiceRecordingStatus").hidden = true;
        const recordButton = $("onlineVoiceRecordButton");
        if (recordButton) { recordButton.textContent = "🎙️"; recordButton.title = "Record a voice message"; recordButton.setAttribute("aria-label", "Start voice recording"); }
        if (!voicePreviewBlob.size) { status("No audio was recorded. Please try again.", true); return; }
        if (voicePreviewBlob.size > 10 * 1024 * 1024) { clearVoicePreview(); status("Voice message must be 10MB or smaller.", true); return; }
        voicePreviewUrl = URL.createObjectURL(voicePreviewBlob);
        $("onlineVoicePreviewAudio").src = voicePreviewUrl;
        $("onlineVoicePreview").hidden = false;
        status("Listen to your recording, then send it or discard it.");
      };
      voiceRecorder.start();
      $("onlineVoiceRecordingStatus").hidden = false;
      const recordButton = $("onlineVoiceRecordButton");
      recordButton.textContent = "■";
      recordButton.title = "Stop recording";
      recordButton.setAttribute("aria-label", "Stop voice recording");
      status("Recording voice message…");
      voiceStopTimer = setTimeout(() => stopVoiceRecording(), 120000);
    } catch (error) {
      if (voiceStream) voiceStream.getTracks().forEach(track => track.stop());
      voiceStream = null;
      voiceRecorder = null;
      $("onlineVoiceRecordingStatus").hidden = true;
      const recordButton = $("onlineVoiceRecordButton");
      if (recordButton) { recordButton.textContent = "🎙️"; recordButton.title = "Record a voice message"; }
      status(error.name === "NotAllowedError" ? "Please allow microphone access to record a voice message." : (error.message || "Couldn't start voice recording."), true);
    }
  }

  async function sendVoiceMessage(blob) {
    if (!client || !currentRoom || !currentUser || !blob) return;
    if (blob.size > 10 * 1024 * 1024) throw new Error("Voice message must be 10MB or smaller.");
    const mime = (blob.type || "audio/webm").split(";")[0].toLowerCase();
    const extension = mime === "audio/mp4" ? "m4a" :
      mime === "audio/ogg" ? "ogg" : mime === "audio/mpeg" ? "mp3" :
      mime === "audio/wav" ? "wav" : "webm";
    const path = `${currentRoom.id}/${currentUser.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await client.storage.from("chat-voice").upload(path, blob, {
      contentType: mime, upsert: false
    });
    if (uploadError) throw uploadError;
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: `[[VOICE]]${path}`,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id").single();
    if (error) {
      await client.storage.from("chat-voice").remove([path]);
      throw error;
    }
    replyToMessage = null;
    renderReplyComposer();
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  async function sendPhoto(file) {
  if (!client || !currentRoom || !currentUser) return;

  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Photo must be 5MB or smaller.");
  }

  const extension = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${currentRoom.id}/${currentUser.id}/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await client.storage
    .from("chat-photos")
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if (uploadError) throw uploadError;

  const { data: insertedPhoto, error } = await client.from("messages").insert({
    room_id: currentRoom.id,
    user_id: currentUser.id,
    content: `[[PHOTO]]${path}`
  }).select("id").single();

  if (error) throw error;
  notifyRoomMembers(currentRoom.id, insertedPhoto.id);
      }


  async function notifyRoomJoin(roomId) {
    if (!client || !roomId || !currentUser) return;
    try {
      let senderEndpoint = null;
      if ("serviceWorker" in navigator && "PushManager" in window) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        senderEndpoint = subscription?.endpoint || null;
      }
      const { data, error } = await client.functions.invoke("send-room-join-push", {
        body: { room_id: roomId, sender_endpoint: senderEndpoint }
      });
      if (error) console.warn("Room-join notification request failed:", error);
      else console.info("Room-join push diagnostics:", data);
    } catch (error) {
      console.warn("Room-join notification could not be requested:", error);
    }
  }

  async function notifyRoomMembers(roomId, messageId) {
    if (!client || !roomId || !messageId) return;
    try {
      let senderEndpoint = null;
      if ("serviceWorker" in navigator && "PushManager" in window) {
        try {
          const registration = await navigator.serviceWorker.ready;
          const subscription = await registration.pushManager.getSubscription();
          senderEndpoint = subscription?.endpoint || null;
        } catch (subscriptionError) {
          console.warn("Could not identify this device's push endpoint:", subscriptionError);
        }
      }
      const { data, error } = await client.functions.invoke("send-chat-push", {
        body: { room_id: roomId, message_id: messageId, sender_endpoint: senderEndpoint, sender_origin: location.origin }
      });
      if (error) {
        console.warn("Chat push delivery could not be requested:", error);
        status("Message sent, but the chatroom notification request failed. Please try again later.", true);
        return;
      }

      // Surface the server-side delivery counts so a successful message send
      // cannot hide a missing recipient subscription or a push-provider failure.
      console.info("Chatroom push diagnostics:", data);
      if (data && data.recipientMembers > 0 && data.registeredRecipientDevices === 0) {
        status("Message sent, but no other room members have registered chat notifications on this device/account yet.", true);
      } else if (data && data.attempted > 0 && data.sent === 0) {
        status("Message sent, but chatroom push delivery failed. We'll use the delivery diagnostics to investigate.", true);
      } else if (data && data.sent > 0) {
        status("Message sent! Chatroom notification sent to " + data.sent + " device(s).");
      }
    } catch (error) {
      console.warn("Chat push delivery could not be requested:", error);
    }
  }

  async function sendStickerToRoom(stickerId) {
    if (!client || !currentRoom || !currentUser) throw new Error("Open a chatroom first.");
    const sticker = window.BTStickerCatalog?.find(item => item.id === stickerId);
    if (!sticker) throw new Error("Sticker not found.");
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: "[[STICKER]]" + stickerId,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id").single();
    if (error) throw error;
    replyToMessage = null; renderReplyComposer();
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  async function sendMemeToRoom(memeId) {
    if (!client || !currentRoom || !currentUser) throw new Error("Open a chatroom first.");
    if (!window.BTMemeCatalog?.some(item => item.id === memeId)) throw new Error("Meme not found.");
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: "[[MEME]]" + memeId,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id").single();
    if (error) throw error;
    replyToMessage = null; renderReplyComposer();
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  async function sendMessage(content) {
    if (!client || !currentRoom) return;
    const text = String(content || "").trim().slice(0, 1000);
    if (!text) return;
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: text,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id").single();
    replyToMessage = null;
    renderReplyComposer();
    if (error) throw error;
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  function renderReplyComposer() {
    const banner = $("onlineReplyComposer"); if (!banner) return;
    if (!replyToMessage) { banner.hidden = true; banner.textContent = ""; return; }
    const replyContent = String(replyToMessage.content);
    const preview = replyContent.startsWith("[[PHOTO]]") ? "📷 Photo" :
      replyContent.startsWith("[[VOICE]]") ? "🎙️ Voice message" : replyContent.startsWith("[[MEME]]") ? "😂 Meme" : replyContent.startsWith("[[STICKER]]") ? "✨ Sticker" : replyContent.slice(0, 100);
    banner.hidden = false; banner.textContent = "Replying to " + replyToMessage.senderName + ": " + preview + "  ×";
    banner.onclick = () => { replyToMessage = null; renderReplyComposer(); };
  }
  async function deleteOwnPhoto(message, item) {
    if (!message || message.user_id !== currentUser.id || !String(message.content || "").startsWith("[[PHOTO]]")) return;
    if (!window.confirm("Delete this photo for everyone in the chatroom?")) return;
    const path = String(message.content).slice(9); const button = item.querySelector(".online-delete-photo-button"); if (button) button.disabled = true;
    try {
      const result = await client.from("messages").delete().eq("id", message.id).eq("user_id", currentUser.id); if (result.error) throw result.error;
      const storageResult = await client.storage.from("chat-photos").remove([path]); item.remove(); messageIds.delete(String(message.id));
      status(storageResult.error ? "Photo removed from chat; storage cleanup needs attention." : "Photo deleted for everyone.");
    } catch (error) { if (button) button.disabled = false; status(error.message || "Photo could not be deleted.", true); }
  }
  async function leaveRoom(updateStatus = true) {
    clearTimeout(typingTimer);
    typingTimer = null;
    if (isTyping) {
      isTyping = false;
      await broadcastTyping(false);
    }
    if (roomChannel && client) {
      await client.removeChannel(roomChannel);
      roomChannel = null;
    }
    typingUsers.forEach(person => clearTimeout(person.timer));
    typingUsers.clear();
    if ($("onlineTypingIndicator")) $("onlineTypingIndicator").textContent = "";
    currentRoom = null;
    if (updateStatus) saveActiveRoom(null);
    $("onlineRoom").style.display = "none";
    renderRoomList();
    if (updateStatus && client) status("Back to your chatroom list. Your room membership is saved.");
  }

  async function leaveChatroom() {
    if (!client || !currentUser || !currentRoom) return;
    const room = { ...currentRoom };
    const confirmed = window.confirm(
      "Leave '" + (room.name || "this chatroom") + "'? It will disappear from My Chatrooms. Your messages will remain in the room for its other members."
    );
    if (!confirmed) return;

    try {
      const { error } = await client.from("room_members")
        .delete()
        .eq("room_id", room.id)
        .eq("user_id", currentUser.id);
      if (error) throw error;

      await leaveRoom(true);
      await refreshRoomList();
      status("You left " + (room.name || "the chatroom") + ". It was removed from My Chatrooms.");
    } catch (error) {
      console.error("Could not leave chatroom:", error);
      status(error.message || "Couldn't leave this chatroom. Please try again.", true);
    }
  }

  $("onlineSaveProfile").onclick = async () => {
    try { await saveProfile(true); }
    catch (error) { status(error.message || "Profile couldn't be saved.", true); }
  };

$("onlineManageAccount").onclick = () => {
  $("accountOpen").click();
};
    
    // BADING TAMBAYAN — OPEN MAIN ACCOUNT WINDOW
  $("accountOpen").onclick = () => {
  const message = $("accountStatus");

  if (currentUser && !currentUser.is_anonymous) {
    const email = currentUser.email || "No email available";

    $("accountTitle").textContent = "My Account 💜";
    $("accountDescription").textContent = "You're logged in as " + email;

    $("accountEmail").style.display = "none";
    $("accountPassword").style.display = "none";
    $("accountLogin").style.display = "none";
    $("accountSignup").style.display = "none";
    $("accountForgot").style.display = "none";
    $("accountNewPasswordLabel").style.display = "";
    $("accountNewPassword").style.display = "";
    $("accountChangePassword").style.display = "";
    $("accountNewPassword").value = "";

    message.innerHTML = '<button class="danger-btn full-btn" id="accountLogout" type="button">Log out</button>';

    $("accountDialog").showModal();

    $("accountLogout").onclick = async () => {
      message.textContent = "Saving your latest progress and logging out...";
      try {
        await flushPlayerProgressSync();
      } catch (progressError) {
        console.error("Could not finish progress sync before logout:", progressError);
        message.textContent = "Cloud save failed. You're still logged in; please retry before logging out. Your device save is safe. 💜";
        return;
      }
      await disableCurrentDevicePushNotifications();
      const { error } = await client.auth.signOut();

      if (error) {
        message.textContent = error.message;
        return;
      }

      try { sessionStorage.removeItem("tambayanWelcomeShown"); } catch (_) {}
      window.location.reload();
    };

  } else {
    $("accountTitle").textContent = "Welcome back! 💜";
    $("accountDescription").textContent = "Log in to continue your Bading Tambayan journey.";

    $("accountEmail").style.display = "";
    $("accountPassword").style.display = "";
    $("accountLogin").style.display = "";
    $("accountSignup").style.display = "";
    $("accountForgot").style.display = "";
    $("accountNewPasswordLabel").style.display = "none";
    $("accountNewPassword").style.display = "none";
    $("accountChangePassword").style.display = "none";

    message.textContent = "";
    $("accountDialog").showModal();
  }
};
  $("accountChangePassword").onclick = async () => {
  const password = $("accountNewPassword").value;
  const message = $("accountStatus");

  if (!password || password.length < 8) {
    message.textContent = "Your new password must be at least 8 characters.";
    return;
  }

  try {
    message.textContent = "Updating password...";
    const { error } = await client.auth.updateUser({ password });
    if (error) throw error;

    $("accountNewPassword").value = "";
    message.textContent = "Password updated successfully! 💜";
  } catch (error) {
    message.textContent = error.message;
  }
};
  // LOGIN GATE BUTTONS
$("gateLogin").onclick = () => {
  $("accountOpen").click();
  $("accountTitle").textContent = "Welcome back! 💜";
  $("accountDescription").textContent = "Log in to continue your Bading Tambayan journey.";
};

$("gateSignup").onclick = () => {
  $("accountOpen").click();
  $("accountTitle").textContent = "Join Bading Tambayan! 💜";
  $("accountDescription").textContent = "Create your account and come on in.";
};
  
    // BADING TAMBAYAN — MAIN ACCOUNT LOGIN
  $("accountLogin").onclick = async () => {
  const email = $("accountEmail").value.trim();
  const password = $("accountPassword").value;
  const message = $("accountStatus");

  if (!email || !password) {
    message.textContent = "Please enter your email and password.";
    return;
  }

  try {
    message.textContent = "Logging in...";

    const { data: loginData, error } = await client.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    message.textContent = "Welcome back! Reconnecting... 💜";
    try { sessionStorage.removeItem("tambayanWelcomeShown"); } catch (_) {}

    // Preserve the preview route through authentication. A successful login
    // alone never grants preview access: the returned account must be the owner.
    const previewRequested = new URLSearchParams(window.location.search).get("bt-preview") === "1";
    const signedInEmail = String(loginData?.user?.email || "").toLowerCase();
    if (previewRequested && signedInEmail === "glydelarat@gmail.com") {
      window.location.replace(window.location.pathname + "?bt-preview=1");
    } else {
      window.location.reload();
    }
  } catch (error) {
    message.textContent = error.message;
  }
};
  $("accountSignup").onclick = async () => {
  const email = $("accountEmail").value.trim();
  const password = $("accountPassword").value;
  const message = $("accountStatus");

  if (!email || !password) {
    message.textContent = "Please enter your email and password.";
    return;
  }

  if (password.length < 8) {
    message.textContent = "Password must be at least 8 characters.";
    return;
  }

  try {
    message.textContent = "Creating your account...";

    // Flush the previous account's debounced save before changing identities.
    await flushPlayerProgressSync();

    // A signup must create a separate Supabase user.
    // Sign out any current guest/account first so its identity and progress
    // are never converted into, or carried into, the new email account.
    await disableCurrentDevicePushNotifications();
    const { error: signOutError } = await client.auth.signOut();
    if (signOutError) throw signOutError;
    currentUser = null;
    if (window.tambayanProgress) window.tambayanProgress.accountProgressReady = false;

    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: "https://badingglyy-den.github.io/bading-tambayan-4./"
      }
    });

    if (error) throw error;

    if (data.session) {
      message.textContent = "Account created! Welcome to Bading Tambayan! 💜";
      try { sessionStorage.removeItem("tambayanWelcomeShown"); } catch (_) {}
      window.location.reload();
    } else {
      message.textContent =
        "Verification email sent! Please confirm your email before logging in. 💜";
    }
  } catch (error) {
    message.textContent = error.message;
  }
};
    

    // BADING TAMBAYAN — PASSWORD RECOVERY
  $("accountForgot").onclick = async () => {
    const email = $("accountEmail").value.trim();
    const message = $("accountStatus");

    if (!email) {
      message.textContent = "Enter your email address first.";
      return;
    }

    try {
      message.textContent = "Sending password reset email...";

      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: "https://badingglyy-den.github.io/bading-tambayan-4./"
      });

      if (error) throw error;

      message.textContent =
        "Password reset instructions have been sent to your email. 💜";
    } catch (error) {
      message.textContent = error.message;
    }
  };
    // ONLINE TAMBAYAN — BROWSER NOTIFICATION PERMISSION
  const PUSH_VAPID_PUBLIC_KEY = "BLYoZPrXQiPTJClseK0NsuZItBrIRkDtwgcEBg_wRnyigV1eE7YWMP0GPy0NvLotC4Zj4c6aTDhi0RpOxPgR2_s";

  function base64UrlToBytes(value) {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    return Uint8Array.from(raw, char => char.charCodeAt(0));
  }

  function updateNotificationControl() {
    const button = $("onlineNotificationButton");
    const label = $("onlineNotificationStatus");
    if (!button || !label) return;

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;

    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      button.disabled = true;
      button.textContent = "Notifications unavailable";
      label.textContent = isIOS && !isStandalone
        ? "On iPhone, add Bading Tambayan to your Home Screen first, then open the app."
        : "This browser doesn't support web push notifications.";
      return;
    }

    if (Notification.permission === "denied") {
      button.disabled = true;
      button.textContent = "🔕 Notifications blocked";
      label.textContent = "Allow notifications in your browser or device settings.";
      return;
    }

    button.disabled = false;
    button.textContent = Notification.permission === "granted"
      ? "🔔 Finish enabling notifications"
      : "🔔 Enable all notifications";
    label.textContent = isIOS && !isStandalone
      ? "On iPhone, install the Home Screen app first to enable push notifications."
      : "Get chat, community, and feedback alerts even when Bading Tambayan is closed.";
  }

  // Remove this browser/device from push delivery before signing out.
  // Unsubscribing also invalidates pushes already queued by the push service.
  // The next signed-in session can safely create a fresh subscription.
  async function disableCurrentDevicePushNotifications() {
    pushSubscriptionActive = false;
    if (!client || !currentUser || !("serviceWorker" in navigator) || !("PushManager" in window)) return;

    let subscription = null;
    try {
      const registration = await navigator.serviceWorker.ready;
      subscription = await registration.pushManager.getSubscription();
    } catch (error) {
      console.warn("Could not inspect this device's push subscription during logout:", error);
      return;
    }
    if (!subscription) return;

    try {
      const { error } = await client.from("push_subscriptions")
        .delete()
        .eq("user_id", currentUser.id)
        .eq("endpoint", subscription.endpoint);
      if (error) throw error;
    } catch (error) {
      console.warn("Could not remove this device's push registration; unsubscribing locally instead:", error);
    }

    try {
      await subscription.unsubscribe();
    } catch (error) {
      console.warn("Could not unsubscribe this device from push delivery:", error);
    }
  }

  async function enableChatPushNotifications() {
    const button = $("onlineNotificationButton");
    const label = $("onlineNotificationStatus");
    if (!client || !currentUser) throw new Error("Please sign in to your Bading Tambayan account first.");

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
    if (isIOS && !isStandalone) {
      label.textContent = "First tap Share in Safari → Add to Home Screen. Then open the installed app and enable notifications here.";
      return;
    }

    if (!("Notification" in window) || !("PushManager" in window) || !("serviceWorker" in navigator)) {
      throw new Error("This browser does not support web push. On iPhone, use the installed Home Screen app.");
    }

    button.disabled = true;
    label.textContent = "Requesting notification permission…";
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      updateNotificationControl();
      if (permission === "default") label.textContent = "Permission wasn't granted. Tap Enable when you're ready.";
      return;
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(PUSH_VAPID_PUBLIC_KEY)
      });
    }

    const json = subscription.toJSON();
    const { error } = await client.from("push_subscriptions").upsert({
      user_id: currentUser.id,
      endpoint: subscription.endpoint,
      subscription: { ...json, app_origin: location.origin },
      updated_at: new Date().toISOString()
    }, { onConflict: "endpoint" });
    if (error) throw error;

    pushSubscriptionActive = true;
    button.textContent = "🔔 Notifications enabled";
    button.disabled = true;
    label.textContent = "You're all set! New messages, community activity, and feedback updates can reach this device when the app is closed. 💜";
  }

  $("onlineNotificationButton").onclick = async () => {
    try {
      await enableChatPushNotifications();
    } catch (error) {
      console.error("Could not enable chat push notifications:", error);
      $("onlineNotificationStatus").textContent = error.message || "Couldn't enable notifications. Please try again.";
      $("onlineNotificationButton").disabled = false;
    }
  };

  updateNotificationControl();

  // Restore the existing browser subscription automatically after account
  // restoration. A user should not need to tap Sync on every app launch.
  async function restoreChatPushSubscription() {
    const button = $("onlineNotificationButton");
    const label = $("onlineNotificationStatus");
    if (!client || !currentUser || !("serviceWorker" in navigator) ||
        !("PushManager" in window) || !("Notification" in window) ||
        Notification.permission !== "granted") {
      pushSubscriptionActive = false;
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      // A previous logout intentionally unsubscribes this device. If the
      // account signs back in and notification permission is still granted,
      // create a fresh endpoint and link it to the newly signed-in account.
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToBytes(PUSH_VAPID_PUBLIC_KEY)
        });
      }

      const { error } = await client.from("push_subscriptions").upsert({
        user_id: currentUser.id,
        endpoint: subscription.endpoint,
        subscription: { ...subscription.toJSON(), app_origin: location.origin },
        updated_at: new Date().toISOString()
      }, { onConflict: "endpoint" });
      if (error) throw error;

      pushSubscriptionActive = true;
      if (button && label) {
        button.textContent = "🔔 Notifications enabled";
        button.disabled = true;
        label.textContent = "Push notifications are linked to this account on this device. 💜";
      }
    } catch (error) {
      pushSubscriptionActive = false;
      console.warn("Could not restore chat push subscription:", error);
      if (button && label) {
        button.textContent = "🔔 Retry notification sync";
        button.disabled = false;
        label.textContent = "We couldn't verify this device's notification registration. Tap to retry.";
      }
    }
  }



  $("onlineCreateRoom").onclick = createRoom;
  $("onlineJoinRoom").onclick = joinRoom;

  $("onlineRoomMaximize").onclick = event => {
    event.preventDefault();
    const room = $("onlineRoom");
    if (!room) return;
    const maximized = room.classList.toggle("bt-room-maximized");
    const button = $("onlineRoomMaximize");
    button.textContent = maximized ? "❐ Restore" : "⛶ Maximize";
    button.title = maximized ? "Restore chatroom size" : "Maximize chatroom";
    button.setAttribute("aria-label", maximized ? "Restore chatroom size" : "Maximize chatroom");
    button.setAttribute("aria-pressed", maximized ? "true" : "false");
  };
  $("onlineLeaveRoom").onclick = () => leaveRoom();
  // This button removes membership; the adjacent button only returns to the room list.
  $("onlineLeaveMembership").onclick = leaveChatroom;

  $("onlineJoinCode").oninput = event => {
    event.target.value = event.target.value.toUpperCase()
      .replace(/[^A-Z0-9]/g, "").slice(0, 6);
  };
  $("onlineMessages").addEventListener("scroll", () => {
  if ($("onlineMessages").scrollTop <= 40) {
    loadOlderMessages();
  }
});
$("onlinePhotoInput").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    await sendPhoto(file);
    status("Photo sent!");
  } catch (error) {
    status(error.message || "Photo couldn't be sent.", true);
  }

  event.target.value = "";
});
  $("onlineVoiceRecordButton").addEventListener("click", () => {
    if (voiceRecorder && voiceRecorder.state === "recording") stopVoiceRecording();
    else startVoiceRecording();
  });
  $("onlineVoiceDiscardButton").addEventListener("click", () => {
    if (voiceRecorder && voiceRecorder.state === "recording") stopVoiceRecording();
    clearVoicePreview();
    status("Voice recording discarded.");
  });
  $("onlineVoiceSendButton").addEventListener("click", async () => {
    if (!voicePreviewBlob) return;
    const button = $("onlineVoiceSendButton");
    button.disabled = true;
    try {
      await sendVoiceMessage(voicePreviewBlob);
      clearVoicePreview();
      status("Voice message sent!");
    } catch (error) {
      button.disabled = false;
      status(error.message || "Voice message couldn't be sent.", true);
    }
  });
  $("onlineMessageInput").addEventListener("input", handleMessageTyping);
  $("onlineMessageForm").onsubmit = async event => {
    event.preventDefault();
    const input = $("onlineMessageInput");
    const value = input.value.trim();
    if (!value) return;
    clearTimeout(typingTimer);
    typingTimer = null;
    if (isTyping) {
      isTyping = false;
      await broadcastTyping(false);
    }
    input.value = "";
    try { await sendMessage(value); }
    catch (error) {
      input.value = value;
      status(error.message || "Message couldn't be sent.", true);
    }
  };

  section.querySelectorAll("[data-reaction]").forEach(button => {
    button.onclick = () => {
      const input = $("onlineMessageInput");
      if (!input) return;
      const emoji = button.dataset.reaction || "";
      const start = Number.isInteger(input.selectionStart) ? input.selectionStart : input.value.length;
      const end = Number.isInteger(input.selectionEnd) ? input.selectionEnd : input.value.length;
      const before = input.value.slice(0, start);
      const after = input.value.slice(end);
      input.value = before + emoji + after;
      const cursor = start + emoji.length;
      input.focus();
      input.setSelectionRange(cursor, cursor);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
  });


  // CHAT EXPERIENCE POLISH — responsive typing, gentle message entry and loading.
  const chatInteractionPolish = document.createElement("style");
  chatInteractionPolish.textContent = `
    #onlineTambayan .online-compose input,
    #btDmInput {
      transition: border-color .16s ease, box-shadow .16s ease, background-color .16s ease;
      -webkit-tap-highlight-color: transparent;
      caret-color: #d7b8ff;
    }
    #onlineTambayan .online-compose input:focus,
    #btDmInput:focus {
      border-color: #c6a5ff;
      box-shadow: 0 0 0 3px rgba(169,139,255,.15);
    }
    #onlineTambayan .online-compose button,
    #btDmForm button,
    #btDmWindow button {
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    #onlineTambayan .online-typing {
      transition: opacity .18s ease;
      overflow: hidden;
    }
    #onlineTambayan .online-message.bt-message-enter,
    #btDmMessages .bt-message-enter {
      animation: btMessageArrive .22s cubic-bezier(.2,.75,.25,1) both;
    }
    @keyframes btMessageArrive {
      from { opacity: 0; transform: translateY(7px) scale(.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    #btDmMessages .bt-dm-loading,
    #onlineTambayan #onlineMessages > .online-muted {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 12px 14px;
      border-radius: 13px;
      background: rgba(169,139,255,.09);
      color: #d9c9f2;
      animation: btLoadingPulse 1.15s ease-in-out infinite alternate;
    }
    @keyframes btLoadingPulse {
      from { opacity: .58; }
      to { opacity: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      #onlineTambayan .online-message.bt-message-enter,
      #btDmMessages .bt-message-enter,
      #btDmMessages .bt-dm-loading,
      #onlineTambayan #onlineMessages > .online-muted {
        animation: none !important;
      }
      #onlineTambayan .online-compose input,
      #btDmInput,
      #onlineTambayan .online-typing { transition: none !important; }
    }
  `;
  document.head.appendChild(chatInteractionPolish);

  initialize();
    // ONLINE TAMBAYAN — FINAL VISUAL UPGRADE
  const chatroomFinalStyle = document.createElement("style");
  chatroomFinalStyle.textContent = `
    #onlineTambayan {
      color: #f5edff;
    }

    #onlineTambayan .section-heading h2 {
      letter-spacing: -.5px;
      text-shadow: 0 3px 20px rgba(190,145,255,.2);
    }

    #onlineTambayan .section-note {
      color: #c8addf;
    }

    #onlineTambayan .online-panel {
      border: 1px solid rgba(203,169,255,.2);
      box-shadow: 0 18px 45px rgba(8,3,20,.28);
    }

    #onlineTambayan .online-muted {
      color: #b9a9ca;
      line-height: 1.55;
    }

    #onlineTambayan .online-grid > div,
    #onlineTambayan #onlineMyRoomsBox,
    #onlineTambayan .online-columns > .online-box {
      border: 1px solid rgba(204,174,255,.13);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.035);
    }

    #onlineTambayan .online-grid > div {
      background: linear-gradient(145deg, rgba(158,111,220,.12), rgba(255,255,255,.025));
    }

    #onlineTambayan h3 {
      color: #f1e4ff;
    }

    #onlineTambayan input {
      color: #fff;
      background: rgba(9,5,19,.55);
      border: 1px solid rgba(198,164,255,.24);
      border-radius: 11px;
      padding: 11px 12px;
      outline: none;
      transition: border-color .2s, box-shadow .2s;
    }

    #onlineTambayan input:focus {
      border-color: #bd91ff;
      box-shadow: 0 0 0 3px rgba(189,145,255,.13);
    }

    #onlineTambayan input::placeholder {
      color: #88799b;
    }

    #onlineTambayan button {
      border-radius: 11px;
      transition: transform .18s, filter .18s, box-shadow .18s;
    }

    #onlineTambayan button:hover {
      filter: brightness(1.12);
      box-shadow: 0 5px 18px rgba(170,112,255,.15);
    }

    #onlineTambayan button:active {
      transform: scale(.97);
    }

    #onlineTambayan .online-status {
      padding: 11px 13px;
      border-radius: 12px;
      background: rgba(173,130,255,.08);
      border: 1px solid rgba(190,155,255,.13);
    }

    #onlineTambayan .online-notification-settings {
      padding: 12px;
      border-radius: 13px;
      background: rgba(255,255,255,.035);
      border: 1px solid rgba(200,170,255,.12);
    }

    #onlineTambayan #onlineMyRoomsBox {
      background: linear-gradient(145deg, rgba(153,111,205,.09), rgba(255,255,255,.025));
    }

    #onlineTambayan .online-room-card {
      border: 1px solid rgba(194,158,255,.17);
      border-radius: 13px;
      background: rgba(158,119,211,.09);
      transition: background .2s, border-color .2s, transform .2s;
    }

    #onlineTambayan .online-room-card:hover {
      background: rgba(158,119,211,.17);
      border-color: rgba(207,174,255,.4);
      transform: translateY(-2px);
    }

    #onlineTambayan .online-room-top {
      background:
        radial-gradient(ellipse at top left, rgba(180,133,255,.15), transparent 65%),
        rgba(150,108,205,.07);
      border-color: rgba(205,170,255,.2);
    }

    #onlineTambayan .online-code {
      display: inline-block;
      padding: 5px 10px;
      border-radius: 8px;
      background: rgba(184,140,255,.14);
      border: 1px solid rgba(204,171,255,.22);
      letter-spacing: 2px;
    }

    #onlineTambayan .online-messages {
      background:
        radial-gradient(ellipse at top right, rgba(151,105,208,.09), transparent 55%),
        rgba(7,4,15,.58);
      border: 1px solid rgba(190,155,255,.12);
    }

    #onlineTambayan .online-message {
      padding: 10px 13px;
      border: 1px solid rgba(207,177,255,.12);
      box-shadow: 0 4px 12px rgba(0,0,0,.12);
      line-height: 1.5;
    }

    #onlineTambayan .online-compose {
      gap: 8px;
    }

    #onlineTambayan .online-compose input {
      min-width: 0;
      background: rgba(255,255,255,.055);
    }

    #onlineTambayan .online-members {
      padding-top: 5px;
    }

    #onlineTambayan .online-member {
      padding: 9px 10px;
      border-radius: 10px;
      background: rgba(174,133,226,.07);
      border: 1px solid rgba(194,158,255,.1);
    }

    #onlineTambayan .online-typing {
      color: #c7a6ee;
      font-size: .82rem;
    }

    @media (max-width: 620px) {
      #onlineTambayan .online-panel {
        padding: 13px;
      }

      #onlineTambayan .online-grid > div {
        border-radius: 15px;
      }

      #onlineTambayan .online-messages {
        min-height: 260px;
        border-radius: 13px;
      }

      #onlineTambayan .online-compose input {
        font-size: 16px;
      }

            #onlineTambayan .online-room-top {
        gap: 12px;
      }

      /* Bigger mobile chatroom */
      #onlineTambayan .online-panel {
        padding: 8px;
      }

      #onlineTambayan .online-room {
        padding-left: 0;
        padding-right: 0;
      }

      #onlineTambayan .online-columns > .online-box {
        padding: 10px;
      }

      #onlineTambayan .online-messages {
        height: min(48vh, 480px);
        min-height: 340px;
        max-height: 480px;
      }

      #onlineTambayan .online-compose input {
        flex: 1;
        width: 100%;
      }
    }
  `;
  document.head.appendChild(chatroomFinalStyle);
  


  // ONLINE TAMBAYAN — CONSOLIDATED LAYOUT POLISH
  const organizedChatStyle = document.createElement("style");
  organizedChatStyle.textContent = `
    #onlineTambayan { margin: 26px 0 42px; }
    #onlineTambayan .section-heading { margin-bottom: 13px; }
    #onlineTambayan .online-panel {
      display: grid;
      grid-template-columns: repeat(12,minmax(0,1fr));
      gap: 14px;
      padding: clamp(14px,2.5vw,24px);
      background: linear-gradient(155deg,#201832 0%,#171222 70%,#1c1729 100%);
      border: 1px solid rgba(203,177,235,.2);
      border-radius: 22px;
    }
    #onlineTambayan .online-panel > .online-muted { grid-column: 1/-1; margin: 0; }
    #onlineTambayan .online-grid {
      grid-column: span 7;
      grid-template-columns: repeat(2,minmax(0,1fr));
      gap: 12px;
      margin: 0;
    }
    #onlineTambayan .online-grid > div,
    #onlineTambayan #onlineAccountBox,
    #onlineTambayan #onlineMyRoomsBox,
    #onlineTambayan .online-columns > .online-box {
      min-width: 0;
      padding: 16px;
      border: 1px solid rgba(203,177,235,.15);
      border-radius: 15px;
      background: rgba(255,255,255,.035);
      box-shadow: none;
    }
    #onlineTambayan .online-grid h3,
    #onlineTambayan #onlineAccountBox h3,
    #onlineTambayan #onlineMyRoomsBox h3,
    #onlineTambayan .online-columns h3 {
      margin: 0 0 9px;
      font-size: 1rem;
      color: #f1e9fa;
    }
    #onlineTambayan #onlineAccountBox {
      grid-column: span 5;
      align-self: stretch;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 7px;
    }
    #onlineTambayan #onlineAccountEmailDisplay {
      max-width: 100%;
      overflow-wrap: anywhere;
      color: #eee0ff;
      font-size: .9rem;
    }
    #onlineTambayan .online-status { grid-column: 1/-1; margin: 0; }
    #onlineTambayan .online-notification-settings {
      grid-column: 1/-1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 12px;
      padding: 10px 13px;
      border: 1px solid rgba(203,177,235,.13);
      border-radius: 13px;
      background: rgba(255,255,255,.025);
    }
    #onlineTambayan .online-notification-settings button { margin: 0; }
    #onlineTambayan #onlineMyRoomsBox { grid-column: 1/-1; margin: 0; }
    #onlineTambayan .online-room-list {
      grid-template-columns: repeat(auto-fill,minmax(min(100%,205px),1fr));
      margin: 12px 0 0;
    }
    #onlineTambayan .online-room { grid-column: 1/-1; min-width: 0; margin-top: 0; padding-top: 16px; }
    #onlineTambayan .online-room-top { align-items: center; }
    #onlineTambayan .online-columns {
      grid-template-columns: minmax(0,1fr) 235px;
      align-items: stretch;
      gap: 13px;
    }
    #onlineTambayan .online-columns > .online-box { min-width: 0; }
    #onlineTambayan .online-messages {
      height: clamp(340px,52vh,570px);
      min-height: 340px;
      max-height: 570px;
      padding: 13px;
      overscroll-behavior: contain;
      scrollbar-gutter: stable;
    }
    #onlineTambayan .online-message { max-width: min(88%,560px); }
    #onlineTambayan .online-members { max-height: 440px; overflow-y: auto; }
    #onlineTambayan .online-compose {
      position: sticky;
      bottom: 0;
      z-index: 2;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      background: #282039;
      border: 1px solid rgba(203,177,235,.22);
      border-radius: 14px;
    }
    #onlineTambayan .online-compose input { flex: 1; min-width: 0; margin: 0; }
    #onlineTambayan .online-compose button { margin: 0; }
    #onlineTambayan .online-photo-button { flex: 0 0 42px; margin: 0; }
    #onlineTambayan .online-reactions { padding-top: 10px; }
    #onlineTambayan :is(input,button):focus-visible {
      outline: 2px solid #d6baff;
      outline-offset: 2px;
    }
    @media(max-width:760px) {
      #onlineTambayan .online-panel { gap: 11px; padding: 12px; }
      #onlineTambayan .online-grid { grid-column: 1/-1; grid-template-columns: 1fr; }
      #onlineTambayan #onlineAccountBox { grid-column: 1/-1; }
      #onlineTambayan .online-columns { grid-template-columns: 1fr; }
      #onlineTambayan .online-columns > .online-box { padding: 12px; }
      #onlineTambayan .online-messages {
        height: min(55vh,500px);
        min-height: 320px;
        max-height: 500px;
      }
      #onlineTambayan .online-members { max-height: 230px; }
      #onlineTambayan .online-room-top { align-items: flex-start; }
      #onlineTambayan .online-room-actions { width: 100%; }
      #onlineTambayan .online-room-actions button { flex: 1 1 auto; }
      #onlineTambayan .online-message { max-width: 96%; }
    }
    @media(max-width:390px) {
      #onlineTambayan .online-compose { gap: 5px; padding: 6px; }
      #onlineTambayan .online-photo-button { flex-basis: 34px; padding: 6px; }
      #onlineTambayan .online-compose button { min-width: 58px; padding: 9px; }
      #onlineTambayan .online-reactions button { min-width: 39px; }
    }
    @media(prefers-reduced-motion:reduce) {
      #onlineTambayan .online-room-card,
      #onlineTambayan button { transition: none!important; }
    }
  `;
  document.head.appendChild(organizedChatStyle);

  const replyControlStyle = document.createElement("style");
  replyControlStyle.textContent = `
    #onlineTambayan .online-message-actions {
      display: flex; align-items: center; gap: 8px; margin-top: 9px;
    }
    #onlineTambayan .online-reply-button,
    #onlineTambayan .online-delete-photo-button {
      min-height: 30px; min-width: 0; padding: 5px 9px;
      border: 1px solid rgba(194,158,255,.14); border-radius: 9px;
      background: transparent; color: rgba(224,207,255,.76);
      box-shadow: none; font-size: 11px; line-height: 1.2; font-weight: 600;
      opacity: .86; transition: background .18s ease, opacity .18s ease, border-color .18s ease;
    }
    #onlineTambayan .online-delete-photo-button {
      color: rgba(255,190,205,.82);
      border-color: rgba(255,160,185,.16);
    }
    #onlineTambayan .online-reply-button:hover,
    #onlineTambayan .online-reply-button:focus-visible {
      background: rgba(169,139,255,.10);
      border-color: rgba(194,158,255,.32); opacity: 1;
    }
    #onlineTambayan .online-delete-photo-button:hover,
    #onlineTambayan .online-delete-photo-button:focus-visible {
      background: rgba(210,75,110,.12);
      border-color: rgba(255,160,185,.34); opacity: 1;
    }
    #onlineTambayan .online-reply-button:active,
    #onlineTambayan .online-delete-photo-button:active { transform: scale(.97); }
    #onlineTambayan .online-message-actions {
      display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
      width: 100%; margin-top: 13px; padding-top: 9px;
      border-top: 1px solid rgba(220,195,255,.13);
    }
    #onlineTambayan .online-message-content { display: block; }
    #onlineTambayan .online-message,
    #onlineTambayan .online-message-content,
    #onlineTambayan .online-message small,
    #onlineTambayan .online-message p,
    #onlineTambayan .online-reply-preview {
      color: #fff !important;
    }
    #onlineTambayan .online-message strong { color: #fff !important; }
    #onlineTambayan .online-voice-record-button {
      flex: 0 0 44px; min-width: 44px; min-height: 44px;
      padding: 8px; border-radius: 13px; background: rgba(194,158,255,.16);
      color: #fff; border: 1px solid rgba(194,158,255,.28); font-size: 19px;
    }
    #onlineTambayan .online-voice-recording-status {
      margin: 8px 0; color: #ffd0df; font-size: .88rem;
    }
    #onlineTambayan .online-voice-preview {
      display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
      margin-top: 10px; padding: 10px; border-radius: 13px;
      background: rgba(194,158,255,.08); border: 1px solid rgba(194,158,255,.18);
    }
    #onlineTambayan .online-voice-preview[hidden],
    #onlineTambayan .online-voice-recording-status[hidden] { display: none; }
    #onlineTambayan .online-voice-preview audio,
    #onlineTambayan .online-chat-voice { width: min(100%, 280px); max-width: 100%; }
    #onlineTambayan .online-voice-preview-actions { display: flex; gap: 6px; }
    #onlineTambayan .online-voice-preview-actions button { margin: 0; }
    #onlineTambayan .online-voice-discard-button { background: rgba(255,255,255,.1); color: #fff; }
    #onlineTambayan .online-message-actions button { margin: 0; }
    #onlineTambayan .online-edit-button { color: #e8d8ff; border-color: rgba(198,154,255,.3); }
    #onlineTambayan .bt-inline-message-editor textarea { max-width: 100%; }
    .bt-dm-message-content { overflow-wrap: anywhere; }
    .bt-dm-message-actions .bt-dm-edit-button { border: 1px solid rgba(198,154,255,.3); }
  `;
  document.head.appendChild(replyControlStyle);

  // ONLINE TAMBAYAN — RESPONSIVE COMPOSER
  // Match the actual four visible controls: photo, text input, voice, and Send.
  // Apply tablet layout to portrait iPads as well as landscape/tablet widths.
  const tabletComposerStyle = document.createElement("style");
  tabletComposerStyle.textContent = `
    @media ((min-width: 700px) and (min-height: 600px)), (min-width: 1000px) {
      #onlineTambayan form#onlineMessageForm.online-compose {
        display: grid !important;
        grid-template-columns: 46px minmax(0, 1fr) 46px 78px !important;
        grid-template-rows: 48px 46px !important;
        grid-auto-flow: row !important;
        align-items: center !important;
        justify-items: stretch !important;
        gap: 8px !important;
        width: 100% !important;
        min-width: 0 !important;
        padding: 10px !important;
        box-sizing: border-box !important;
      }
      #onlineTambayan #onlineMessageForm > #onlineMessageInput {
        grid-column: 1 / -1 !important;
        grid-row: 1 !important;
        display: block !important;
        align-self: stretch !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: none !important;
        height: 48px !important;
        min-height: 48px !important;
        margin: 0 !important;
        padding: 10px 14px !important;
        box-sizing: border-box !important;
        background: rgba(20, 12, 34, .34) !important;
        border: 1px solid rgba(220, 200, 255, .42) !important;
        border-radius: 13px !important;
      }
      #onlineTambayan #onlineMessageForm > .online-photo-button {
        grid-column: 1 !important;
        grid-row: 2 !important;
        display: grid !important;
        place-items: center !important;
        width: 46px !important;
        min-width: 46px !important;
        max-width: 46px !important;
        height: 46px !important;
        min-height: 46px !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        border-radius: 12px !important;
      }
      #onlineTambayan #onlineMessageForm > #onlineVoiceRecordButton {
        grid-column: 3 !important;
        grid-row: 2 !important;
        display: grid !important;
        place-items: center !important;
        width: 46px !important;
        min-width: 46px !important;
        max-width: 46px !important;
        height: 46px !important;
        min-height: 46px !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
      }
      #onlineTambayan #onlineMessageForm > button[type="submit"] {
        grid-column: 4 !important;
        grid-row: 2 !important;
        display: grid !important;
        place-items: center !important;
        width: 78px !important;
        min-width: 78px !important;
        max-width: 78px !important;
        height: 46px !important;
        min-height: 46px !important;
        margin: 0 !important;
        padding: 0 8px !important;
        box-sizing: border-box !important;
        white-space: nowrap !important;
      }
      #onlineTambayan #onlineMessageForm > input[type="file"] { display: none !important; }
    }
    @media ((min-width: 700px) and (min-height: 600px) and (max-width: 900px)) {
      #onlineTambayan form#onlineMessageForm.online-compose {
        grid-template-columns: 42px minmax(0, 1fr) 42px 68px !important;
        gap: 6px !important;
      }
      #onlineTambayan #onlineMessageForm > .online-photo-button,
      #onlineTambayan #onlineMessageForm > #onlineVoiceRecordButton {
        width: 42px !important;
        min-width: 42px !important;
        max-width: 42px !important;
      }
      #onlineTambayan #onlineMessageForm > button[type="submit"] {
        width: 68px !important;
        min-width: 68px !important;
        max-width: 68px !important;
      }
    }
    #onlineTambayan .online-message-actions {
      display: flex !important;
      flex-wrap: wrap !important;
      align-items: center !important;
      gap: 6px !important;
      min-width: 0 !important;
    }
    #onlineTambayan .online-message-actions button {
      flex: 0 1 auto !important;
      min-width: 0 !important;
      white-space: nowrap !important;
    }
  `;
  document.head.appendChild(tabletComposerStyle);

  // Final tablet/desktop override: one stable row, equal-height controls,
  // and a flexible message field. This avoids grid auto-placement pile-ups.
  const composerEqualSizeStyle = document.createElement("style");
  composerEqualSizeStyle.textContent = `
    @media screen and (min-width: 700px) and (min-height: 600px) {
      #onlineTambayan form#onlineMessageForm.online-compose {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: stretch !important;
        justify-content: flex-start !important;
        gap: 8px !important;
        width: 100% !important;
        min-width: 0 !important;
        padding: 10px !important;
        box-sizing: border-box !important;
      }
      #onlineTambayan #onlineMessageForm > .online-photo-button,
      #onlineTambayan #onlineMessageForm > #onlineVoiceRecordButton,
      #onlineTambayan #onlineMessageForm > button[type="submit"] {
        display: inline-flex !important;
        flex: 0 0 48px !important;
        width: 48px !important;
        min-width: 48px !important;
        max-width: 48px !important;
        height: 48px !important;
        min-height: 48px !important;
        max-height: 48px !important;
        align-items: center !important;
        justify-content: center !important;
        align-self: stretch !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        border-radius: 12px !important;
        line-height: 1 !important;
        white-space: nowrap !important;
      }
      #onlineTambayan #onlineMessageForm > #onlineMessageInput {
        display: block !important;
        flex: 1 1 0% !important;
        width: 0 !important;
        min-width: 0 !important;
        max-width: none !important;
        height: 48px !important;
        min-height: 48px !important;
        max-height: 48px !important;
        align-self: stretch !important;
        margin: 0 !important;
        padding: 0 14px !important;
        box-sizing: border-box !important;
        border: 1px solid rgba(220,200,255,.42) !important;
        border-radius: 12px !important;
        line-height: normal !important;
      }
      #onlineTambayan #onlineMessageForm > input[type="file"] {
        display: none !important;
      }
    }
    @media screen and (min-width: 700px) and (max-height: 599px) {
      #onlineTambayan form#onlineMessageForm.online-compose {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 7px !important;
      }
      #onlineTambayan #onlineMessageForm > .online-photo-button,
      #onlineTambayan #onlineMessageForm > #onlineVoiceRecordButton,
      #onlineTambayan #onlineMessageForm > button[type="submit"] {
        flex: 0 0 44px !important;
        width: 44px !important;
        min-width: 44px !important;
        max-width: 44px !important;
        height: 44px !important;
        min-height: 44px !important;
        max-height: 44px !important;
        padding: 0 !important;
        box-sizing: border-box !important;
      }
      #onlineTambayan #onlineMessageForm > #onlineMessageInput {
        flex: 1 1 0% !important;
        width: 0 !important;
        min-width: 0 !important;
        height: 44px !important;
        min-height: 44px !important;
        max-height: 44px !important;
        box-sizing: border-box !important;
      }
    }
  `;
  document.head.appendChild(composerEqualSizeStyle);



  const cozyMobileChatStyle = document.createElement("style");
  cozyMobileChatStyle.textContent = `
    #onlineTambayan .online-chat-theme-toggle,
    #onlineTambayan .online-emoji-toggle { display:none; }
    #onlineTambayan .online-chat-theme-panel[hidden],
    #onlineTambayan .online-reactions[hidden] { display:none!important; }
    #onlineTambayan .online-chat-theme-panel {
      margin:12px 0 0;padding:15px;border-radius:18px;
      background:var(--chat-personal-bg,#f2eafa);
      color:var(--chat-personal-fg,#493657);
      border:1px solid rgba(110,80,130,.18);
    }
    #onlineTambayan .online-chat-theme-panel p {
      margin:5px 0 12px;color:var(--chat-personal-fg,#493657);font-size:.85rem;
    }
    #onlineTambayan .online-chat-theme-panel-head {
      display:flex;align-items:center;justify-content:space-between;gap:10px;
    }
    #onlineTambayan .online-chat-theme-panel-head strong {color:var(--chat-personal-fg,#493657)}
    #onlineTambayan .online-chat-theme-panel-head button {
      min-width:34px;min-height:34px;padding:4px;margin:0;
      background:rgba(100,70,120,.12);color:var(--chat-personal-fg,#493657);
    }
    #onlineTambayan .online-chat-theme-options {
      display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;
    }
    #onlineTambayan .online-chat-theme-choice {
      display:flex;align-items:center;gap:9px;min-width:0;margin:0;padding:9px;
      border:1px solid rgba(100,70,120,.2);border-radius:12px;
      background:rgba(255,255,255,.55);color:#352b3d;
      text-align:left;font-size:.82rem;
    }
    #onlineTambayan .online-chat-theme-choice.active {
      outline:2px solid #80629b;border-color:transparent;
    }
    #onlineTambayan .online-chat-theme-swatch {
      flex:0 0 28px;width:28px;height:28px;border-radius:50%;
      border:1px solid rgba(0,0,0,.12);
    }
    @media(max-width:760px) {
      #onlineTambayan .online-chat-theme-toggle,
      #onlineTambayan .online-emoji-toggle {
        display:inline-flex;align-items:center;justify-content:center;
        min-height:42px;min-width:42px;margin:0;padding:8px 10px;
        border-radius:12px;font-size:14px;
      }
      #onlineTambayan .online-chat-theme-toggle {
        flex:0 0 auto;background:rgba(255,255,255,.12);
        color:#fff;border:1px solid rgba(255,255,255,.2);
      }
      #onlineTambayan .online-emoji-toggle {
        flex:0 0 42px;background:rgba(255,255,255,.12);
        color:#fff;border:1px solid rgba(255,255,255,.2);font-size:20px;
      }
      #onlineTambayan .online-reactions {
        display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding:10px;
        border-radius:14px;background:var(--chat-personal-bg,#f2eafa);
        border:1px solid rgba(120,90,140,.18);
      }
      #onlineTambayan .online-reactions button {
        min-width:38px;min-height:38px;margin:0;padding:5px;
        background:rgba(255,255,255,.72);color:#382d42;border-radius:10px;
      }
      #onlineTambayan[data-chat-theme] .online-messages {
        background:var(--chat-personal-bg)!important;
        border-color:color-mix(in srgb,var(--chat-personal-fg) 18%,transparent)!important;
      }
      #onlineTambayan[data-chat-theme] .online-message:not(.is-mine) {
        background:var(--chat-personal-bubble)!important;
        border-color:color-mix(in srgb,var(--chat-personal-fg) 18%,transparent)!important;
        color:var(--chat-personal-fg)!important;
      }
      #onlineTambayan[data-chat-theme] .online-message:not(.is-mine) :is(.online-message-content,small,strong,p,.online-reply-preview) {
        color:var(--chat-personal-fg)!important;
        -webkit-text-fill-color:var(--chat-personal-fg)!important;
      }
      #onlineTambayan[data-chat-theme] .online-message.is-mine {
        filter:saturate(.9);
      }
      #onlineTambayan[data-chat-theme] .online-compose {
        background:var(--chat-personal-bg)!important;
        border-color:color-mix(in srgb,var(--chat-personal-fg) 20%,transparent)!important;
      }
      #onlineTambayan[data-chat-theme] .online-compose input,
      #onlineTambayan[data-chat-theme] #onlineMessageInput {
        background:rgba(255,255,255,.78)!important;
        color:#30283a!important;-webkit-text-fill-color:#30283a!important;
      }
      #onlineTambayan[data-chat-theme] .online-compose input::placeholder {
        color:#62566d!important;-webkit-text-fill-color:#62566d!important;
      }
      #onlineTambayan .online-room-top {gap:9px}
      #onlineTambayan .online-room-actions {
        display:flex;flex-wrap:wrap;align-items:center;gap:7px;
      }
      #onlineTambayan .online-room-actions .online-chat-theme-toggle {
        flex:1 1 100%;width:100%;min-height:44px;margin:0;
        justify-content:center;background:rgba(255,255,255,.16);
        border:1px solid rgba(255,255,255,.24);color:#fff;
      }
      #onlineTambayan .online-chat-theme-panel {
        display:block;width:auto;box-sizing:border-box;margin:10px 0 14px;
      }
      #onlineTambayan .online-chat-theme-panel[hidden] {display:none!important}
      #onlineTambayan .online-compose {
        display:grid !important;
        grid-template-columns:42px 42px 44px 52px !important;
        grid-template-rows:auto auto !important;
        justify-content:space-between !important;align-items:center !important;
        gap:6px !important;padding:8px !important;margin-top:14px;
        width:100% !important;max-width:100% !important;min-width:0 !important;
        box-sizing:border-box !important;overflow:hidden;
      }
      #onlineTambayan .online-compose > input#onlinePhotoInput {display:none !important;}
      #onlineTambayan .online-compose > input#onlineMessageInput {
        grid-column:1 / -1 !important;grid-row:1 !important;
        display:block !important;justify-self:stretch !important;
        width:100% !important;min-width:0 !important;max-width:none !important;
        min-height:54px !important;height:54px !important;max-height:54px !important;
        box-sizing:border-box !important;flex:none !important;
        padding:12px 16px !important;font-size:16px !important;line-height:1.4 !important;
        border-radius:14px !important;
      }
      #onlineTambayan .online-compose > .online-photo-button {
        grid-column:1;grid-row:2;width:42px;height:44px;padding:0;
        margin:0;justify-self:center;
      }
      #onlineTambayan .online-compose > #onlineEmojiToggle {
        grid-column:2;grid-row:2;width:42px;min-width:42px;max-width:42px;
        justify-self:center;margin:0;padding:0;
      }
      #onlineTambayan .online-compose > #onlineVoiceRecordButton {
        grid-column:3;grid-row:2;width:44px;min-width:44px;
      }
      #onlineTambayan .online-compose > button[type="submit"] {
        grid-column:4;grid-row:2;flex:0 0 52px;width:52px;min-width:52px;max-width:52px;
        min-height:44px;height:44px;padding:6px 4px;margin:0;font-size:12px;
        white-space:nowrap;box-sizing:border-box;
      }
    }
  `;
  document.head.appendChild(cozyMobileChatStyle);

  
  // MOBILE COMPOSER: keep the four action buttons together on the left.
  const composerAlignmentFix = document.createElement("style");
  composerAlignmentFix.textContent = `
    @media (max-width:760px) {
      #onlineTambayan .online-compose {
        display:grid !important;
        grid-template-columns:42px 42px 44px 52px !important;
        grid-template-rows:54px 44px !important;
        justify-content:start !important;
        justify-items:start !important;
        align-content:start !important;
        column-gap:8px !important;
        row-gap:8px !important;
      }
      #onlineTambayan .online-compose > .online-photo-button {
        grid-column:1 !important;grid-row:2 !important;
        width:42px !important;min-width:42px !important;max-width:42px !important;
        justify-self:start !important;
      }
      #onlineTambayan .online-compose > #onlineEmojiToggle {
        grid-column:2 !important;grid-row:2 !important;
        width:42px !important;min-width:42px !important;max-width:42px !important;
        justify-self:start !important;
      }
      #onlineTambayan .online-compose > #onlineVoiceRecordButton {
        grid-column:3 !important;grid-row:2 !important;
        width:44px !important;min-width:44px !important;max-width:44px !important;
        justify-self:start !important;
      }
      #onlineTambayan .online-compose > button[type="submit"] {
        grid-column:4 !important;grid-row:2 !important;
        width:52px !important;min-width:52px !important;max-width:52px !important;
        justify-self:start !important;
      }
    }
  `;
  document.head.appendChild(composerAlignmentFix);


  // MOBILE COMPOSER: put action controls in a dedicated, left-aligned toolbar.
  const mobileComposer = document.querySelector("#onlineTambayan #onlineMessageForm");
  if (mobileComposer && !mobileComposer.querySelector(".online-compose-actions")) {
    const photoLabel = mobileComposer.querySelector(".online-photo-button");
    const emojiButton = mobileComposer.querySelector("#onlineEmojiToggle");
    const micButton = mobileComposer.querySelector("#onlineVoiceRecordButton");
    const sendButton = mobileComposer.querySelector('button[type="submit"]');
    const actions = document.createElement("div");
    actions.className = "online-compose-actions";
    [photoLabel, emojiButton, micButton, sendButton].forEach(control => {
      if (control) actions.appendChild(control);
    });
    mobileComposer.appendChild(actions);
  }

  const mobileComposerStructureStyle = document.createElement("style");
  mobileComposerStructureStyle.textContent = `
    @media (max-width:760px) {
      #onlineTambayan #onlineMessageForm.online-compose {
        display:flex !important;
        flex-direction:column !important;
        align-items:stretch !important;
        justify-content:flex-start !important;
        gap:9px !important;
        width:100% !important;
        min-width:0 !important;
        box-sizing:border-box !important;
        overflow:visible !important;
      }
      #onlineTambayan #onlineMessageForm > #onlineMessageInput {
        display:block !important;
        order:0 !important;
        width:100% !important;
        min-width:0 !important;
        max-width:100% !important;
        height:54px !important;
        min-height:54px !important;
        max-height:54px !important;
        flex:0 0 54px !important;
        box-sizing:border-box !important;
      }
      #onlineTambayan #onlineMessageForm > .online-compose-actions {
        display:flex !important;
        flex-direction:row !important;
        align-items:center !important;
        justify-content:flex-start !important;
        flex-wrap:nowrap !important;
        gap:8px !important;
        width:100% !important;
        min-width:0 !important;
        margin:0 !important;
        padding:0 !important;
        box-sizing:border-box !important;
      }
      #onlineTambayan .online-compose-actions > .online-photo-button,
      #onlineTambayan .online-compose-actions > #onlineEmojiToggle,
      #onlineTambayan .online-compose-actions > #onlineVoiceRecordButton,
      #onlineTambayan .online-compose-actions > button[type="submit"] {
        display:inline-flex !important;
        flex:0 0 42px !important;
        width:42px !important;
        min-width:42px !important;
        max-width:42px !important;
        height:44px !important;
        min-height:44px !important;
        max-height:44px !important;
        align-items:center !important;
        justify-content:center !important;
        justify-self:auto !important;
        margin:0 !important;
        padding:4px !important;
        box-sizing:border-box !important;
      }
      #onlineTambayan .online-compose-actions > #onlineVoiceRecordButton {
        flex-basis:44px !important;
        width:44px !important;
        min-width:44px !important;
        max-width:44px !important;
      }
      #onlineTambayan .online-compose-actions > button[type="submit"] {
        flex-basis:58px !important;
        width:58px !important;
        min-width:58px !important;
        max-width:58px !important;
        font-size:12px !important;
        white-space:nowrap !important;
      }
    }
  `;
  document.head.appendChild(mobileComposerStructureStyle);

  // TABLET + DESKTOP FINAL OVERRIDE.
  // Controls are moved into .online-compose-actions above, so style that wrapper
  // (not the controls as direct form children) to prevent left-side pile-ups.
  const tabletDesktopComposerFinalStyle = document.createElement("style");
  tabletDesktopComposerFinalStyle.textContent = `
    @media screen and (min-width: 761px) {
      #onlineTambayan #onlineMessageForm.online-compose {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: stretch !important;
        gap: 10px !important;
        width: 100% !important;
        min-width: 0 !important;
        box-sizing: border-box !important;
      }
      #onlineTambayan #onlineMessageForm > #onlineMessageInput {
        display: block !important;
        order: 0 !important;
        flex: 1 1 0% !important;
        width: 0 !important;
        min-width: 0 !important;
        max-width: none !important;
        height: 48px !important;
        min-height: 48px !important;
        max-height: 48px !important;
        margin: 0 !important;
        box-sizing: border-box !important;
      }
      #onlineTambayan #onlineMessageForm > .online-compose-actions {
        display: flex !important;
        flex: 0 0 auto !important;
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: flex-end !important;
        gap: 8px !important;
        width: auto !important;
        min-width: max-content !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
      }
      #onlineTambayan #onlineMessageForm .online-compose-actions > .online-photo-button,
      #onlineTambayan #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
      #onlineTambayan #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton,
      #onlineTambayan #onlineMessageForm .online-compose-actions > button[type="submit"] {
        display: inline-flex !important;
        flex: 0 0 48px !important;
        width: 48px !important;
        min-width: 48px !important;
        max-width: 48px !important;
        height: 48px !important;
        min-height: 48px !important;
        max-height: 48px !important;
        align-items: center !important;
        justify-content: center !important;
        margin: 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        white-space: nowrap !important;
      }
      #onlineTambayan #onlineMessageForm > #onlinePhotoInput { display: none !important; }
    }
    @media screen and (min-width: 761px) and (max-width: 900px) {
      #onlineTambayan #onlineMessageForm.online-compose { gap: 7px !important; }
      #onlineTambayan #onlineMessageForm > .online-compose-actions { gap: 6px !important; }
      #onlineTambayan #onlineMessageForm .online-compose-actions > .online-photo-button,
      #onlineTambayan #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
      #onlineTambayan #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton,
      #onlineTambayan #onlineMessageForm .online-compose-actions > button[type="submit"] {
        flex-basis: 44px !important;
        width: 44px !important;
        min-width: 44px !important;
        max-width: 44px !important;
        height: 44px !important;
        min-height: 44px !important;
        max-height: 44px !important;
      }
    }
  `;
  document.head.appendChild(tabletDesktopComposerFinalStyle);



  // PERSONAL CHAT THEME: keep message text and reply controls readable on every palette.
  const chatThemeContrastStyle = document.createElement("style");
  chatThemeContrastStyle.textContent = `
    #onlineTambayan .online-message,
    #onlineTambayan .online-message-content,
    #onlineTambayan .online-message small,
    #onlineTambayan .online-message strong,
    #onlineTambayan .online-message p,
    #onlineTambayan .online-reply-preview {
      color: #fff !important;
      -webkit-text-fill-color: #fff !important;
    }
    #onlineTambayan .online-reply-button {
      color: #e9ddff !important;
      border-color: rgba(220,195,255,.28) !important;
      background: rgba(255,255,255,.08) !important;
    }
    @media(max-width:760px) {
      #onlineTambayan[data-chat-theme] .online-message,
      #onlineTambayan[data-chat-theme] .online-message-content,
      #onlineTambayan[data-chat-theme] .online-message small,
      #onlineTambayan[data-chat-theme] .online-message strong,
      #onlineTambayan[data-chat-theme] .online-message p,
      #onlineTambayan[data-chat-theme] .online-reply-preview {
        color: var(--chat-personal-fg) !important;
        -webkit-text-fill-color: var(--chat-personal-fg) !important;
      }
      #onlineTambayan[data-chat-theme] .online-reply-button {
        color: var(--chat-personal-fg) !important;
        -webkit-text-fill-color: var(--chat-personal-fg) !important;
        border-color: color-mix(in srgb,var(--chat-personal-fg) 32%,transparent) !important;
        background: color-mix(in srgb,var(--chat-personal-fg) 9%,transparent) !important;
        opacity: 1 !important;
        font-weight: 700 !important;
      }
    }
  `;
  document.head.appendChild(chatThemeContrastStyle);




  // MAXIMIZED CONVERSATION LAYOUTS — reversible, viewport-aware, and local to the open chat.
  const conversationMaximizeStyle = document.createElement("style");
  conversationMaximizeStyle.textContent = `
    #btDmWindow.bt-dm-maximized {
      inset: max(0px, env(safe-area-inset-top)) max(0px, env(safe-area-inset-right))
        max(0px, env(safe-area-inset-bottom)) max(0px, env(safe-area-inset-left)) !important;
      top: max(0px, env(safe-area-inset-top)) !important;
      right: max(0px, env(safe-area-inset-right)) !important;
      bottom: max(0px, env(safe-area-inset-bottom)) !important;
      left: max(0px, env(safe-area-inset-left)) !important;
      width: auto !important;
      height: auto !important;
      max-width: none !important;
      max-height: none !important;
      border-radius: 0 !important;
      z-index: 2147483647 !important;
      transform: none !important;
    }
    #btDmWindow.bt-dm-maximized #btDmMessages {
      min-height: 0 !important;
      flex: 1 1 auto !important;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
    }
    #btDmWindow.bt-dm-maximized #btDmForm { flex: 0 0 auto; }
    #btDmWindow .bt-dm-head-actions { display:flex; align-items:center; gap:5px; }
    #btDmWindow .bt-dm-head-actions button { min-width:34px; min-height:34px; }
    #onlineRoom.bt-room-maximized {
      position: fixed !important;
      inset: 0 !important;
      z-index: 2147483000 !important;
      width: 100vw !important;
      height: 100vh !important;
      height: 100dvh !important;
      max-height: 100dvh !important;
      margin: 0 !important;
      padding: max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right))
        max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left)) !important;
      box-sizing: border-box !important;
      border-radius: 0 !important;
      overflow: auto !important;
      overscroll-behavior: contain;
      background: #171122 !important;
    }
    #onlineRoom.bt-room-maximized .online-columns {
      grid-template-columns: minmax(0,1fr) minmax(190px,260px) !important;
      align-items: stretch !important;
      min-height: 0;
    }
    #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
      display:flex;
      flex-direction:column;
      min-height: min(72dvh,760px);
    }
    #onlineRoom.bt-room-maximized #onlineMessages {
      flex: 1 1 auto;
      min-height: 260px;
      height: auto !important;
      max-height: none !important;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
    }
    #onlineRoom.bt-room-maximized .online-room-top {
      position: sticky;
      top: 0;
      z-index: 3;
      background: linear-gradient(145deg,#211735,#171122);
    }
    @media(max-width:760px) {
      #onlineRoom.bt-room-maximized { overflow-y:auto !important; }
      #onlineRoom.bt-room-maximized .online-columns { grid-template-columns:minmax(0,1fr) !important; }
      #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child { min-height:72dvh; }
      #onlineRoom.bt-room-maximized #onlineMessages { min-height:48dvh; }
      #onlineRoom.bt-room-maximized .online-columns > .online-box:last-child { max-height:30dvh; overflow:auto; }
      #onlineRoom.bt-room-maximized .online-room-top { flex-wrap:wrap; }
      #onlineRoom.bt-room-maximized .online-room-actions { display:flex; flex-wrap:wrap; width:100%; }
      #onlineRoom.bt-room-maximized .online-room-actions button { flex:1 1 auto; min-width:0; }
    }
    @media(prefers-reduced-motion:reduce) {
      #btDmWindow.bt-dm-maximized, #onlineRoom.bt-room-maximized { scroll-behavior:auto; }
    }
  `;
  document.head.appendChild(conversationMaximizeStyle);

  // WEBSITE-WIDE PRIVATE MESSAGING / FLOATING CHAT HEADS
  const dmStyle = document.createElement("style");
  dmStyle.textContent = `
    #btDmDock{position:fixed;right:16px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:2147483646;font-family:inherit;color:#f7efff;pointer-events:auto;isolation:isolate;touch-action:manipulation}
    #btDmHeads,#btDmPanel{pointer-events:auto}
    #btDmPanel,#btDmPanel *{pointer-events:auto;touch-action:manipulation}
    #btDmPanel button{position:relative;z-index:1;pointer-events:auto;touch-action:manipulation;cursor:pointer}
    #btDmLauncher{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:38px;padding:0 12px;border:1px solid rgba(216,191,255,.55);border-radius:13px;background:linear-gradient(145deg,#bd8cff,#8055d8);color:#211331;font-family:inherit;font-size:13px;font-weight:800;box-shadow:0 5px 18px #12091e55;position:relative;z-index:100501;pointer-events:auto;touch-action:manipulation;cursor:pointer;white-space:nowrap}
    #btDmLauncher>span:first-child{font-size:16px}
    #btDmUnread{display:inline-grid;place-items:center;min-width:17px;height:17px;padding:0 4px;border-radius:20px;background:#ff557d;color:white;font:bold 10px/17px sans-serif}
    #btDmUnread[hidden]{display:none!important}
    @media(max-width:600px){#btDmLauncher{min-width:38px;padding:0 8px;gap:4px}.bt-dm-top-label{display:none!important}}
    .bt-dm-contact{position:relative}
    .bt-dm-preview{display:block!important;max-width:210px;color:#c6b5d7;font-size:12px;font-weight:400}
    .bt-dm-unread{margin-left:auto;flex:0 0 auto;display:inline-grid;place-items:center;min-width:21px;height:21px;padding:0 5px;border-radius:20px;background:#ff557d;color:#fff;font:bold 11px/21px sans-serif}
    .bt-dm-contact.is-unread{background:#ffffff12}

    #btDmPanel{position:fixed;right:16px;top:82px;width:min(340px,calc(100vw - 28px));max-height:min(68vh,560px);overflow:hidden;border:1px solid #b99ae2;border-radius:19px;background:#21182f;box-shadow:0 16px 55px #08040dbb;display:flex;flex-direction:column}
    #btDmPanel[hidden],#btDmWindow[hidden]{display:none!important}
    #btDmPanel:not([hidden]){animation:btDmPanelIn .16s ease-out both}
    #btDmWindow:not([hidden]){animation:btDmWindowIn .18s cubic-bezier(.2,.75,.25,1) both}
    .bt-dm-loading{margin:auto;padding:18px;color:#d8c8e8;text-align:center;font-size:13px}
    @keyframes btDmPanelIn{from{opacity:0;transform:translateY(-7px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes btDmWindowIn{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
    @media(prefers-reduced-motion:reduce){#btDmPanel:not([hidden]),#btDmWindow:not([hidden]){animation:none}}
    .bt-dm-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:13px 14px;background:linear-gradient(120deg,#493365,#302342);font-weight:800}
    .bt-dm-head button{border:0;background:#ffffff18;color:#fff;border-radius:9px;padding:5px 9px;font-size:18px}
    #btDmSearch{margin:10px 12px 6px;width:calc(100% - 24px);box-sizing:border-box;border:1px solid #755d8d;border-radius:11px;padding:11px;background:#171020;color:white;font:inherit}
    #btDmList{overflow:auto;padding:4px 10px 12px}
    .bt-dm-contact{display:flex;align-items:center;gap:10px;width:100%;padding:10px;border:0;border-radius:12px;background:transparent;color:#fff;text-align:left}
    .bt-dm-contact:hover{background:#ffffff12}
    .bt-dm-avatar{width:39px;height:39px;flex:0 0 39px;display:grid;place-items:center;border-radius:50%;background:#59436d;font-size:20px}
    .bt-dm-contact strong,.bt-dm-contact small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bt-dm-contact small{color:#c6b5d7;font-size:12px;margin-top:3px}
    #btDmWindow{position:fixed;right:88px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:100502;pointer-events:auto;width:min(350px,calc(100vw - 28px));height:min(470px,65vh);border:1px solid #b99ae2;border-radius:18px;background:#21182f;color:#f7efff;box-shadow:0 16px 55px #08040dbb;overflow:hidden;display:flex;flex-direction:column}
    #btDmMessages{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
    .bt-dm-bubble{max-width:85%;align-self:flex-start;padding:9px 11px;border-radius:13px 13px 13px 4px;background:#40334f;overflow-wrap:anywhere;white-space:pre-wrap;font-size:14px}
    .bt-dm-bubble.mine{align-self:flex-end;background:#9c79c9;color:#1d1428;border-radius:13px 13px 4px 13px}
    .bt-dm-time{display:block;margin-top:4px;font-size:10px;opacity:.7;text-align:right}
    .bt-dm-tools{display:flex;align-items:center;gap:12px;padding:7px 10px 0;color:#f7efff}
    .bt-dm-tools label,.bt-dm-tools button{border:0;background:#bd8cff;color:#241532;border-radius:10px;padding:8px 11px;font-size:18px;min-width:42px;min-height:42px;display:inline-flex;align-items:center;justify-content:center}
    .bt-dm-voice-preview{padding:9px 11px;background:#302342;border-top:1px solid #755d8d}
    .bt-dm-voice-preview[hidden]{display:none!important}
    .bt-dm-voice-preview audio{display:block;width:100%;max-width:100%;height:38px}
    .bt-dm-voice-preview>div{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}
    .bt-dm-voice-preview button{border:0;border-radius:9px;padding:8px 12px;font:600 13px inherit}
    #btDmVoiceDiscard{background:#51445f;color:#fff}
    #btDmVoiceSend{background:#bd8cff;color:#241532}
    .bt-dm-emoji{display:flex;gap:5px;overflow-x:auto;padding:6px 10px}
    .bt-dm-emoji[hidden]{display:none!important}
    .bt-dm-emoji button{border:0;background:#40334f;border-radius:8px;padding:5px;font-size:17px}
    #btDmReplyComposer{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#493365;color:#fff;font-size:12px;border-left:3px solid #c69aff}
    #btDmReplyComposer[hidden]{display:none!important}
    #btDmReplyComposer .bt-dm-reply-label{flex:0 0 auto;color:#e5d2ff}
    #btDmReplyComposer .bt-dm-reply-preview{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.9}
    #btDmReplyComposer .bt-dm-reply-cancel{flex:0 0 28px;width:28px;height:28px;margin:0;border:0;border-radius:50%;padding:0;background:#ffffff20;color:inherit;font-size:19px;line-height:1}
    .bt-dm-message-actions{display:flex;gap:5px;margin-top:5px}
    .bt-dm-message-actions button{border:0;border-radius:7px;padding:3px 7px;background:#ffffff22;color:inherit;font-size:11px}
    .bt-dm-quote{display:flex;flex-direction:column;gap:2px;width:100%;margin:0 0 7px;padding:6px 9px;border:0;border-left:3px solid #c69aff;border-radius:0 8px 8px 0;background:rgba(120,85,155,.13);color:inherit;text-align:left;font:inherit;cursor:pointer}
    .bt-dm-quote strong{font-size:10px;opacity:.8}
    .bt-dm-quote span{font-size:12px;opacity:.95;overflow-wrap:anywhere}
    .bt-dm-quote-target{outline:2px solid #c69aff;outline-offset:2px}
    .bt-dm-photo{display:block;max-width:100%;max-height:220px;border-radius:9px;object-fit:contain}
    .bt-dm-audio{display:block;max-width:230px;width:100%}
    #btDmForm{display:flex;gap:7px;padding:10px;border-top:1px solid #5a476b}
    #btDmInput{flex:1;min-width:0;border:1px solid #705a83;border-radius:12px;padding:10px;background:#171020;color:white;font:inherit;font-size:16px}
    #btDmForm button{border:0;border-radius:11px;background:#bd8cff;color:#211331;font-weight:800;padding:0 14px}
    #btDmHeads{display:flex;flex-direction:column;align-items:flex-end;justify-content:flex-end;gap:9px;margin-bottom:0;flex-wrap:nowrap;max-height:min(62vh,520px);max-width:58px;overflow-y:auto;overflow-x:visible;padding:4px 3px 4px 0;scrollbar-width:none}
    #btDmHeads::-webkit-scrollbar{display:none}
    .bt-dm-headitem{position:relative;width:48px;height:48px;flex:0 0 48px}
    .bt-dm-headbubble{position:relative;width:48px;height:48px;border-radius:50%;border:2px solid #d8bfff;background:#45315b;color:white;font-size:21px;box-shadow:0 5px 18px #0008}
    .bt-dm-headbubble small{position:absolute;right:-4px;top:-4px;background:#ff557d;color:white;border-radius:20px;font:bold 10px/16px sans-serif;min-width:16px;padding:0 3px}
    @media(max-width:600px){
      #btDmDock{right:12px;bottom:calc(12px + env(safe-area-inset-bottom))}
      #btDmWindow{right:10px;bottom:calc(78px + env(safe-area-inset-bottom));width:calc(100vw - 20px);height:min(62vh,480px)}
      #btDmPanel{right:10px;top:76px;width:calc(100vw - 20px);max-height:65vh}
      #btDmHeads{max-height:58vh}
    }
  `;
  // Android standalone PWAs can place the fixed chat dock beneath the
  // browser/app navigation area. Lift it above that area without changing iOS.
  if (/Android/i.test(navigator.userAgent) &&
      (window.matchMedia?.("(display-mode: standalone)").matches ||
       window.matchMedia?.("(display-mode: fullscreen)").matches)) {
    document.documentElement.classList.add("bt-android-standalone");
  }
  dmStyle.textContent += `
    html.bt-android-standalone #btDmDock {
      bottom: calc(76px + env(safe-area-inset-bottom)) !important;
      z-index: 2147483646 !important;
    }
    html.bt-android-standalone #btDmHeads {
      position: relative;
      z-index: 1;
    }
    /* Keep the inbox panel viewport-fixed; making it relative anchors it
       inside the bottom dock and makes it appear at the bottom of the screen. */
    html.bt-android-standalone #btDmPanel {
      position: fixed !important;
      top: 76px !important;
      right: 10px !important;
      bottom: auto !important;
      z-index: 2147483647 !important;
    }
    /* Keep the one-to-one chat above the floating dock in standalone apps. */
    html.bt-android-standalone #btDmWindow {
      z-index: 2147483647 !important;
      pointer-events: auto !important;
    }
  `;

  /* Tablet layout: keep floating chat heads in a spaced horizontal dock,
     safely inset from the iPad edges and clear of the content. */
  dmStyle.textContent += `
    @media (min-width: 601px) and (max-width: 1180px) and (pointer: coarse) {
      #btDmDock {
        right: max(24px, env(safe-area-inset-right)) !important;
        bottom: max(24px, env(safe-area-inset-bottom)) !important;
      }
      #btDmHeads {
        flex-direction: row !important;
        align-items: center !important;
        justify-content: flex-end !important;
        flex-wrap: nowrap !important;
        gap: 12px !important;
        max-width: min(72vw, 520px) !important;
        max-height: none !important;
        overflow-x: auto !important;
        overflow-y: visible !important;
        padding: 8px 10px 8px 8px !important;
      }
      .bt-dm-headitem,
      .bt-dm-headbubble {
        width: 52px !important;
        height: 52px !important;
        flex: 0 0 52px !important;
      }
      #btDmWindow {
        right: 24px !important;
        bottom: calc(92px + env(safe-area-inset-bottom)) !important;
        width: min(420px, calc(100vw - 48px)) !important;
        height: min(62vh, 620px) !important;
      }
      #btDmPanel {
        right: 24px !important;
        width: min(380px, calc(100vw - 48px)) !important;
      }
    }
  `;

  /* Desktop/laptop layout: retain a compact vertical chat-head rail,
     with generous edge clearance and a full-size conversation window. */
  dmStyle.textContent += `
    @media (min-width: 1181px) and (pointer: fine) {
      #btDmDock {
        right: 28px !important;
        bottom: 28px !important;
      }
      #btDmHeads {
        flex-direction: column !important;
        align-items: flex-end !important;
        justify-content: flex-end !important;
        gap: 12px !important;
        max-width: 68px !important;
        max-height: min(70vh, 680px) !important;
        overflow-x: visible !important;
        overflow-y: auto !important;
        padding: 8px !important;
      }
      .bt-dm-headitem,
      .bt-dm-headbubble {
        width: 54px !important;
        height: 54px !important;
        flex: 0 0 54px !important;
      }
      #btDmWindow {
        right: 104px !important;
        bottom: 28px !important;
        width: min(420px, calc(100vw - 160px)) !important;
        height: min(640px, 76vh) !important;
      }
      #btDmPanel {
        right: 28px !important;
        bottom: 96px !important;
        width: min(380px, calc(100vw - 56px)) !important;
        max-height: min(72vh, 680px) !important;
      }
    }
  `;

  /* Responsive chathead sizing and avatar containment.
     Reset global button/image rules so every platform renders the same circle. */
  dmStyle.textContent += `
    #btDmDock, #btDmHeads { box-sizing: border-box; }
    #btDmDock {
      width: max-content;
      max-width: calc(100vw - 16px);
      padding: 0;
    }
    #btDmHeads {
      box-sizing: border-box !important;
      width: 66px !important;
      max-width: 66px !important;
      min-width: 0 !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      overscroll-behavior: contain;
      scrollbar-width: none;
    }
    #btDmHeads::-webkit-scrollbar { display: none !important; }
    #btDmHeads .bt-dm-headbubble {
      touch-action: none !important;
      cursor: grab !important;
      -webkit-user-select: none !important;
      user-select: none !important;
      position: relative !important;
      display: grid !important;
      place-items: center !important;
      box-sizing: border-box !important;
      width: 54px !important;
      height: 54px !important;
      min-width: 54px !important;
      min-height: 54px !important;
      max-width: 54px !important;
      max-height: 54px !important;
      flex: 0 0 54px !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: visible !important;
      border: 2px solid #d8bfff !important;
      border-radius: 50% !important;
      line-height: 1 !important;
      appearance: none !important;
      -webkit-appearance: none !important;
      background: #45315b !important;
      isolation: isolate;
    }
    #btDmHeads .bt-dm-headbubble > img {
      position: absolute !important;
      inset: 0 !important;
      display: block !important;
      box-sizing: border-box !important;
      width: 100% !important;
      height: 100% !important;
      min-width: 0 !important;
      min-height: 0 !important;
      max-width: none !important;
      max-height: none !important;
      margin: 0 !important;
      padding: 0 !important;
      border: 0 !important;
      border-radius: 50% !important;
      object-fit: cover !important;
      object-position: center center !important;
    }
    #btDmHeads .bt-dm-headbubble > small {
      z-index: 2 !important;
      right: -5px !important;
      top: -5px !important;
      display: grid !important;
      place-items: center !important;
      box-sizing: border-box !important;
      min-width: 19px !important;
      height: 19px !important;
      padding: 0 4px !important;
      border: 2px solid #21182f !important;
      font: 800 10px/1 sans-serif !important;
      pointer-events: none !important;
    }
    @media (max-width: 600px) {
      #btDmDock {
        right: max(10px, env(safe-area-inset-right)) !important;
        bottom: calc(12px + env(safe-area-inset-bottom)) !important;
      }
      #btDmHeads {
        width: 62px !important;
        max-width: 62px !important;
        max-height: min(56vh, 420px) !important;
        padding: 4px 4px 4px 0 !important;
        gap: 8px !important;
      }
      #btDmHeads .bt-dm-headbubble {
        width: 50px !important;
        height: 50px !important;
        min-width: 50px !important;
        min-height: 50px !important;
        max-width: 50px !important;
        max-height: 50px !important;
        flex-basis: 50px !important;
      }
    }
    @media (min-width: 601px) and (max-width: 1180px) {
      #btDmHeads {
        width: auto !important;
        max-width: min(76vw, 520px) !important;
        max-height: none !important;
        overflow-x: auto !important;
        overflow-y: visible !important;
      }
    }
    @media (min-width: 1181px) {
      #btDmHeads {
        width: 70px !important;
        max-width: 70px !important;
      }
    }
  `;

  document.head.appendChild(dmStyle);

  // Keep the private conversation inside the actually visible mobile viewport.
  // visualViewport tracks the on-screen keyboard on Android Chrome and iOS Safari.
  // Keep the mobile DM window stable while the on-screen keyboard animates.
  // Android/iOS can fire many visualViewport resize/scroll events per frame;
  // coalesce them and avoid repositioning the window during viewport scrolling.
  const dmViewportStyle = document.createElement("style");
  dmViewportStyle.textContent = `
    @media (max-width: 600px) {
      #btDmWindow.bt-dm-viewport-aware {
        bottom: calc(var(--bt-dm-vv-bottom, 0px) + 8px + env(safe-area-inset-bottom)) !important;
        height: min(480px, max(220px, calc(var(--bt-dm-vv-height, 100dvh) - 16px - env(safe-area-inset-bottom)))) !important;
        max-height: calc(var(--bt-dm-vv-height, 100dvh) - 16px - env(safe-area-inset-bottom)) !important;
        transition: none !important;
        animation: none !important;
        will-change: auto !important;
      }
      #btDmWindow.bt-dm-keyboard-open {
        border-bottom-left-radius: 14px;
        border-bottom-right-radius: 14px;
      }
      #btDmWindow #btDmMessages {
        min-height: 0;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
      }
      #btDmWindow #btDmForm {
        flex: 0 0 auto;
        padding-bottom: max(10px, env(safe-area-inset-bottom));
      }
    }
  `;
  document.head.appendChild(dmViewportStyle);

  const dmVisualViewport = window.visualViewport;
  let dmViewportTimer = 0;
  let dmLastViewportHeight = 0;
  let dmLastViewportBottom = -1;
  function updateDmVisibleViewport(delay = 90) {
    if (window.innerWidth > 600) return;
    if (dmViewportTimer) clearTimeout(dmViewportTimer);
    dmViewportTimer = setTimeout(() => {
      dmViewportTimer = 0;
      const vv = window.visualViewport;
      const root = document.documentElement;
      const height = Math.round(vv?.height || window.innerHeight);
      const offsetTop = Math.max(0, Math.round(vv?.offsetTop || 0));
      const bottomInset = Math.max(0, Math.round(window.innerHeight - height - offsetTop));
      // Ignore tiny browser rounding changes; they cause visible one-pixel jumps.
      if (Math.abs(height - dmLastViewportHeight) > 2) {
        root.style.setProperty("--bt-dm-vv-height", height + "px");
        dmLastViewportHeight = height;
      }
      if (Math.abs(bottomInset - dmLastViewportBottom) > 2) {
        root.style.setProperty("--bt-dm-vv-bottom", bottomInset + "px");
        dmLastViewportBottom = bottomInset;
      }
      const input = document.getElementById("btDmInput");
      const keyboardLikelyOpen = !!input && document.activeElement === input &&
        height < window.innerHeight - 100;
      const win = document.getElementById("btDmWindow");
      if (win) {
        win.classList.toggle("bt-dm-viewport-aware", true);
        win.classList.toggle("bt-dm-keyboard-open", keyboardLikelyOpen);
      }
    }, delay);
  }
  if (dmVisualViewport) {
    // Resize is enough to follow the keyboard. A scroll listener makes the
    // entire conversation jump when the visual viewport pans while typing.
    dmVisualViewport.addEventListener("resize", () => updateDmVisibleViewport(110), { passive: true });
  }
  window.addEventListener("resize", () => updateDmVisibleViewport(120), { passive: true });
  document.addEventListener("focusin", event => {
    if (event.target?.id === "btDmInput") updateDmVisibleViewport(80);
  });
  document.addEventListener("focusout", event => {
    if (event.target?.id === "btDmInput") {
      // Wait for the keyboard's closing animation before restoring the window.
      updateDmVisibleViewport(260);
    }
  });
  updateDmVisibleViewport(0);

  let dmChannel = null;
  let dmConversations = new Map();
  let dmActiveConversation = null;
  let dmActivePeer = null;
  let dmHeads = new Map();
  let dmClosedHeads = new Set();
  let dmClosedHeadsLoadedFor = null;
  let dmLoadVersion = 0;
  let dmOpenVersion = 0;
  let dmUnreadConversations = new Set();
  let dmUnreadCounts = new Map();
  let dmLatestMessages = new Map();
  let dmReplyTo = null;
  let dmVoiceRecorder = null;
  let dmVoiceStream = null;
  let dmVoiceChunks = [];
  let dmVoicePreviewBlob = null;
  let dmVoicePreviewUrl = null;
  let dmPeerLastReadAt = null;
  let dmSeenPollTimer = null;
  let dmTypingChannel = null;
  let dmTypingConversation = null;
  let dmTypingIdleTimer = null;
  let dmTypingHideTimer = null;
  let dmTypingActive = false;
  let dmTypingLastSentAt = 0;

  function dmThemeStorageKey(peerId) { return "bt_dm_theme_" + currentUser.id + "_" + String(peerId); }
  function applyDmConversationTheme(peerId, themeId) {
    const choice=chatThemeChoices.find(item=>item[0]===themeId) || chatThemeChoices[0];
    const [, , bg, fg, bubble, muted]=choice;
    const win=$("btDmWindow");
    const dark=["midnight","midnight-blue","amoled","neon","neon-pink"].includes(choice[0]);
    const header=dark ? bubble : bubble;
    const panel=dark ? (choice[0]==="amoled" ? "#0d0f14" : bg) : bg;
    const input=dark ? (choice[0]==="amoled" ? "#090a0d" : "#0b1020") : "#ffffff";
    win.dataset.dmTheme=choice[0];
    win.style.setProperty("--bt-dm-bg",bg);
    win.style.setProperty("--bt-dm-fg",fg);
    win.style.setProperty("--bt-dm-bubble",bubble);
    win.style.setProperty("--bt-dm-mine",muted);
    win.style.setProperty("--bt-dm-mine-fg",dark ? "#242238" : "#30213a");
    win.style.setProperty("--bt-dm-header",header);
    win.style.setProperty("--bt-dm-panel",panel);
    win.style.setProperty("--bt-dm-input",input);
    win.style.setProperty("--bt-dm-muted",muted);
    win.style.setProperty("--bt-dm-border",muted);
    $("btDmThemeOptions")?.querySelectorAll("[data-dm-theme]").forEach(button=>{
      const active=button.dataset.dmTheme===choice[0];
      button.setAttribute("aria-pressed",active?"true":"false");
    });
    try { localStorage.setItem(dmThemeStorageKey(peerId),choice[0]); } catch (_) {}
  }
  function loadDmConversationTheme(peerId) {
    let saved="lavender";
    try { saved=localStorage.getItem(dmThemeStorageKey(peerId)) || saved; } catch (_) {}
    applyDmConversationTheme(peerId,saved);
    $("btDmThemePanel").hidden=true;
  }

  function dmEscape(value) { return safeText(value); }
  function dmReadKey(id) { return "bt_dm_read_" + currentUser.id + "_" + id; }
  function dmClosedHeadsKey() { return "bt_dm_closed_heads_" + currentUser.id; }
  function loadDmClosedHeads() {
    if (!currentUser || dmClosedHeadsLoadedFor === currentUser.id) return;
    dmClosedHeadsLoadedFor = currentUser.id;
    try {
      const saved = JSON.parse(localStorage.getItem(dmClosedHeadsKey()) || "[]");
      dmClosedHeads = new Set(Array.isArray(saved) ? saved : []);
    } catch (_) { dmClosedHeads = new Set(); }
  }
  function saveDmClosedHeads() {
    if (!currentUser) return;
    try { localStorage.setItem(dmClosedHeadsKey(), JSON.stringify([...dmClosedHeads])); } catch (_) {}
  }

  function ensureDmDock() {
    // Recover from a partially-created DM interface. The inbox dock and the
    // one-to-one chat window are separate nodes; never treat the dock alone
    // as proof that the full private-chat UI was initialized.
    const requiredDmNodes = [
      "btDmDock", "btDmPanel", "btDmList", "btDmWindow",
      "btDmTitle", "btDmMessages", "btDmInput", "btDmForm"
    ];
    if (requiredDmNodes.every(id => $(id))) return;
    // Rebuild the complete UI if any required child is missing, not merely
    // when the outer dock/window nodes are absent.
    $("btDmDock")?.remove();
    $("btDmWindow")?.remove();
    const dock = document.createElement("div");
    dock.id = "btDmDock";
    dock.innerHTML = `
      <div id="btDmHeads"></div>
      <section id="btDmPanel" hidden>
        <div class="bt-dm-head"><span>💌 Private messages</span><span><button type="button" id="btDmEnableNotifications" title="Enable message notifications">🔔</button> <button type="button" id="btDmClosePanel" aria-label="Close">×</button></span></div>
        <input id="btDmSearch" type="search" placeholder="Find a member…" autocomplete="off">
        <div id="btDmList"><p style="padding:8px;color:#c6b5d7">Loading your conversations…</p></div>
      </section>
    `;
    document.body.appendChild(dock);

    // Individual chatheads are positioned and dragged independently.
    // Each conversation/room keeps its own viewport position on this device.
    // Route the inbox's critical actions from one stable parent in capture
    // phase. This avoids relying on handlers attached to controls that may be
    // replaced or affected by other page-level delegated listeners.
    if (!dock.dataset.dmActionDelegate) {
      dock.dataset.dmActionDelegate = "1";
      dock.addEventListener("click", async event => {
        const target = event.target instanceof Element ? event.target : event.target?.parentElement;
        if (!target) return;
        const closeButton = target.closest("#btDmClosePanel");
        const notificationButton = target.closest("#btDmEnableNotifications");
        const conversationRow = target.closest("#btDmList [data-dm-conversation]");
        if (!closeButton && !notificationButton && !conversationRow) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        if (closeButton) {
          const panel = $("btDmPanel");
          if (panel) panel.hidden = true;
          return;
        }
        if (notificationButton) {
          try { await requestDmNotifications(); }
          catch (error) { alert(error?.message || "Could not enable notifications."); }
          return;
        }
        const conversationId = String(conversationRow.dataset.dmConversation || "");
        try {
          await openDmConversation(conversationId);
        } catch (error) {
          console.error("Could not open private conversation:", error);
          const messages = $("btDmMessages");
          if (messages) {
            messages.textContent = error?.message || "Could not open this conversation.";
            const win = $("btDmWindow");
            if (win) win.hidden = false;
          } else {
            alert(error?.message || "Could not open this conversation.");
          }
        }
      }, true);
    }

    const win = document.createElement("section");
    win.id = "btDmWindow";
    win.hidden = true;
    win.innerHTML = `
      <div class="bt-dm-head"><span id="btDmTitle">Private chat</span><span class="bt-dm-head-actions"><button type="button" data-open-media-album="dm" aria-label="Open shared media album" title="Shared media">▦</button> <button type="button" id="btDmMaximize" aria-label="Maximize chat" title="Maximize">⛶</button> <button type="button" id="btDmThemeToggle" aria-label="Change this conversation theme" title="Change chat theme">🎨</button> <button type="button" id="btDmMinimize" aria-label="Minimize">−</button> <button type="button" id="btDmClose" aria-label="Close chat">×</button></span></div>
      <div id="btDmThemePanel" class="bt-dm-theme-panel" hidden><div class="bt-dm-theme-panel-title"><strong>Conversation theme</strong><span>Only you see this change</span></div><div id="btDmThemeOptions" class="bt-dm-theme-options"></div></div>
      <div id="btDmMessages" aria-live="polite"></div>
      <div id="btDmTyping" class="bt-dm-typing" role="status" aria-live="polite" hidden></div>
      <div id="btDmReplyComposer" hidden></div>
      <div class="bt-dm-tools">
        <label for="btDmPhoto" title="Send photo">📷</label><input id="btDmPhoto" type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden>
        <button type="button" id="btDmVoice" title="Record voice message">🎙️</button>
        <button type="button" id="btDmEmojiToggle" aria-label="Show emojis" aria-expanded="false">😊</button>
        <span id="btDmVoiceStatus" hidden>Recording…</span>
      </div>
      <div id="btDmVoicePreview" class="bt-dm-voice-preview" hidden>
        <audio id="btDmVoicePreviewAudio" controls></audio>
        <div><button type="button" id="btDmVoiceDiscard">Discard</button><button type="button" id="btDmVoiceSend">Send voice</button></div>
      </div>
      <div id="btDmEmoji" class="bt-dm-emoji" aria-label="Insert emoji" hidden><button type="button" data-dm-emoji="💜">💜</button><button type="button" data-dm-emoji="❤️">❤️</button><button type="button" data-dm-emoji="🩷">🩷</button><button type="button" data-dm-emoji="😂">😂</button><button type="button" data-dm-emoji="😭">😭</button><button type="button" data-dm-emoji="🥹">🥹</button><button type="button" data-dm-emoji="😍">😍</button><button type="button" data-dm-emoji="😘">😘</button><button type="button" data-dm-emoji="🫶">🫶</button><button type="button" data-dm-emoji="👏">👏</button><button type="button" data-dm-emoji="🙌">🙌</button><button type="button" data-dm-emoji="✨">✨</button><button type="button" data-dm-emoji="🥰">🥰</button><button type="button" data-dm-emoji="🤣">🤣</button><button type="button" data-dm-emoji="😳">😳</button><button type="button" data-dm-emoji="🤍">🤍</button></div>
      <form id="btDmForm"><input id="btDmInput" maxlength="2000" placeholder="Message…" autocomplete="off"><button type="submit">Send</button></form>
    `;
    // Attach the window before querying its theme controls by document ID.
    // Otherwise the theme-options lookup returns null and aborts Inbox creation.
    document.body.appendChild(win);

    // Each one-to-one conversation keeps its own private, device-local theme.
    const dmThemeStyle = document.createElement("style");
    dmThemeStyle.textContent = `
      #btDmWindow { background:var(--bt-dm-bg,#21182f); color:var(--bt-dm-fg,#f7efff); border-color:var(--bt-dm-border,#b99ae2); transition:background-color .2s ease,color .2s ease,border-color .2s ease; }
      #btDmWindow .bt-dm-head { background:linear-gradient(120deg,var(--bt-dm-header,#493365),var(--bt-dm-bubble,#40334f)); color:var(--bt-dm-fg,#fff); }
      #btDmWindow #btDmMessages { background:var(--bt-dm-bg,#21182f); }
      #btDmWindow .bt-dm-typing { min-height:0; padding:0 14px; color:var(--bt-dm-muted,#c6b5d7); background:var(--bt-dm-bg,#21182f); font-size:12px; font-style:italic; }
      #btDmWindow .bt-dm-typing:not([hidden]) { padding-top:5px; padding-bottom:7px; }
      #btDmWindow .bt-dm-typing-dots { display:inline-flex; gap:3px; margin-left:4px; vertical-align:middle; }
      #btDmWindow .bt-dm-typing-dots i { width:4px;height:4px;border-radius:50%;background:currentColor;animation:btDmTypingPulse .9s infinite ease-in-out; }
      #btDmWindow .bt-dm-typing-dots i:nth-child(2) { animation-delay:.15s; }
      #btDmWindow .bt-dm-typing-dots i:nth-child(3) { animation-delay:.3s; }
      @keyframes btDmTypingPulse { 0%,60%,100% { opacity:.35; transform:translateY(0); } 30% { opacity:1; transform:translateY(-3px); } }
      @media (prefers-reduced-motion:reduce) { #btDmWindow .bt-dm-typing-dots i { animation:none; opacity:.75; } }
      #btDmWindow .bt-dm-bubble { background:var(--bt-dm-bubble,#40334f); color:var(--bt-dm-fg,#f7efff); }
      #btDmWindow .bt-dm-bubble.mine { background:var(--bt-dm-mine,#9c79c9); color:var(--bt-dm-mine-fg,#1d1428); }
      #btDmWindow #btDmForm, #btDmWindow .bt-dm-tools { background:var(--bt-dm-panel,#302342); border-color:var(--bt-dm-border,#5a476b); color:var(--bt-dm-fg,#f7efff); }
      #btDmWindow #btDmInput { background:var(--bt-dm-input,#171020); color:var(--bt-dm-fg,#fff); border-color:var(--bt-dm-border,#705d83); }
      #btDmWindow #btDmInput::placeholder { color:var(--bt-dm-muted,#c6b5d7); }
      #btDmWindow .bt-dm-emoji button, #btDmWindow .bt-dm-voice-preview, #btDmWindow #btDmReplyComposer { background:var(--bt-dm-panel,#302342); color:var(--bt-dm-fg,#fff); }
      #btDmWindow .bt-dm-head-actions { display:flex;align-items:center;gap:5px; }
      #btDmWindow #btDmThemeToggle { font-size:15px;padding:5px 8px; }
      #btDmWindow .bt-dm-theme-panel { padding:10px 12px;background:var(--bt-dm-panel,#302342);border-bottom:1px solid var(--bt-dm-border,#5a476b); }
      #btDmWindow .bt-dm-theme-panel[hidden] { display:none!important; }
      #btDmWindow .bt-dm-theme-panel-title { display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--bt-dm-fg);margin-bottom:8px; }
      #btDmWindow .bt-dm-theme-panel-title span { font-size:10px;opacity:.7; }
      #btDmWindow .bt-dm-theme-options { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px; }
      #btDmWindow .bt-dm-theme-choice { min-width:0;display:flex;align-items:center;gap:6px;padding:7px 6px;border:1px solid var(--bt-dm-border);border-radius:10px;background:transparent;color:var(--bt-dm-fg);font:600 10px inherit;text-align:left; }
      #btDmWindow .bt-dm-theme-choice[aria-pressed="true"] { outline:2px solid var(--bt-dm-mine);background:color-mix(in srgb,var(--bt-dm-mine) 15%,transparent); }
      #btDmWindow .bt-dm-theme-swatch { width:21px;height:21px;flex:0 0 21px;border-radius:7px;border:1px solid #8886; }
      #btDmWindow .bt-dm-bubble { position:relative;border-radius:17px 17px 17px 5px;box-shadow:0 3px 10px #0002; }
      #btDmWindow .bt-dm-bubble.mine { border-radius:17px 17px 5px 17px; }
      #btDmWindow[data-dm-theme="neon"] { box-shadow:0 0 0 1px #00f5d455,0 0 24px #00f5d433,0 16px 55px #08040dbb; }
      #btDmWindow[data-dm-theme="neon"] .bt-dm-head { text-shadow:0 0 10px #00f5d4aa; }
      #btDmWindow[data-dm-theme="neon"] .bt-dm-bubble { border:1px solid #00f5d455;box-shadow:0 0 12px #00f5d422; }
      #btDmWindow[data-dm-theme="neon"] .bt-dm-bubble.mine { border-color:#00f5d4aa;box-shadow:0 0 15px #00f5d455; }
      #btDmWindow[data-dm-theme="neon"] #btDmInput:focus { outline:2px solid #00f5d4;box-shadow:0 0 14px #00f5d466; }
      #btDmWindow[data-dm-theme="neon-pink"] { box-shadow:0 0 0 1px #ff4fd855,0 0 24px #ff4fd833,0 16px 55px #08040dbb; }
      #btDmWindow[data-dm-theme="neon-pink"] .bt-dm-head { text-shadow:0 0 10px #ff4fd8aa; }
      #btDmWindow[data-dm-theme="neon-pink"] .bt-dm-bubble { border:1px solid #ff4fd855;box-shadow:0 0 12px #ff4fd822; }
      #btDmWindow[data-dm-theme="neon-pink"] .bt-dm-bubble.mine { border-color:#ff4fd8aa;box-shadow:0 0 15px #ff4fd855; }
      #btDmWindow[data-dm-theme="neon-pink"] #btDmInput:focus { outline:2px solid #ff4fd8;box-shadow:0 0 14px #ff4fd866; }
      @media(max-width:380px){#btDmWindow .bt-dm-theme-options{grid-template-columns:repeat(2,minmax(0,1fr));}}
    `;
    document.head.appendChild(dmThemeStyle);
    const dmThemeOptions = $("btDmThemeOptions");
    chatThemeChoices.forEach(([id,name,bg,fg,bubble,muted]) => {
      const button=document.createElement("button");
      button.type="button"; button.className="bt-dm-theme-choice"; button.dataset.dmTheme=id;
      button.innerHTML='<span class="bt-dm-theme-swatch"></span><span></span>';
      button.querySelector(".bt-dm-theme-swatch").style.background=`linear-gradient(135deg,${bg} 0 50%,${bubble} 50% 100%)`;
      button.querySelector("span:last-child").textContent=name;
      button.setAttribute("aria-pressed","false");
      dmThemeOptions.appendChild(button);
    });
    $("btDmThemeToggle").onclick=()=>{
      const panel=$("btDmThemePanel");
      panel.hidden=!panel.hidden;
    };
    // Use direct handlers, matching the working theme control. Explicitly
    // reset mobile hit-testing so global site button styles cannot disable them.

    const dmMaximizeButton = $("btDmMaximize");
    if (dmMaximizeButton) {
      dmMaximizeButton.type = "button";
      dmMaximizeButton.style.cssText += ";position:relative;z-index:5;pointer-events:auto;touch-action:manipulation;min-width:36px;min-height:36px;cursor:pointer";
      dmMaximizeButton.onclick = event => {
        event.preventDefault();
        event.stopPropagation();
        const maximized = win.classList.toggle("bt-dm-maximized");
        dmMaximizeButton.textContent = maximized ? "❐" : "⛶";
        dmMaximizeButton.title = maximized ? "Restore chat size" : "Maximize chat";
        dmMaximizeButton.setAttribute("aria-label", maximized ? "Restore chat size" : "Maximize chat");
        dmMaximizeButton.setAttribute("aria-pressed", maximized ? "true" : "false");
      };
    }
    const dmMinimizeButton = $("btDmMinimize");
    const dmCloseButton = $("btDmClose");
    [dmMinimizeButton, dmCloseButton].forEach(button => {
      if (!button) return;
      button.type = "button";
      button.style.cssText += ";position:relative;z-index:5;pointer-events:auto;touch-action:manipulation;min-width:36px;min-height:36px;cursor:pointer";
    });
    dmMinimizeButton.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      minimizeDmWindow();
    };
    dmCloseButton.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      // Hide first so storage/render errors can never leave the window stuck open.
      win.hidden = true;
      stopDmSeenPolling();
      leaveDmTypingChannel();
      const closingConversation = dmActiveConversation;
      dmActiveConversation = null;
      dmActivePeer = null;
      try {
        if (closingConversation) {
          dmHeads.delete(closingConversation);
          dmClosedHeads.add(closingConversation);
          saveDmClosedHeads();
        }
        renderDmHeads();
      } catch (error) {
        console.warn("[BT DM] Chat closed, but head state could not be saved:", error);
      }
    };
    dmThemeOptions.addEventListener("click",event=>{
      const choice=event.target.closest("[data-dm-theme]");
      if(choice && dmActivePeer) applyDmConversationTheme(dmActivePeer.peerId,choice.dataset.dmTheme);
    });
    $("btDmClosePanel").onclick = () => $("btDmPanel").hidden = true;
    $("btDmEnableNotifications").onclick = requestDmNotifications;
    $("btDmSearch").addEventListener("input", renderDmDirectory);
    $("btDmForm").onsubmit = sendDirectMessage;
    $("btDmInput").addEventListener("input", () => {
      sendDmTypingState(Boolean($("btDmInput").value.trim()));
    });
    const dmEmojiPanel = $("btDmEmoji");
    const dmEmojiToggle = $("btDmEmojiToggle");
    dmEmojiToggle.onclick = () => {
      dmEmojiPanel.hidden = !dmEmojiPanel.hidden;
      dmEmojiToggle.setAttribute("aria-expanded", dmEmojiPanel.hidden ? "false" : "true");
    };
    dmEmojiPanel.querySelectorAll("[data-dm-emoji]").forEach(button => button.onclick = () => {
      const input = $("btDmInput"); input.value += button.dataset.dmEmoji; input.focus();
      dmEmojiPanel.hidden = true;
      dmEmojiToggle.setAttribute("aria-expanded", "false");
    });
    $("btDmPhoto").onchange = sendDmPhoto;
    $("btDmVoice").onclick = toggleDmVoiceRecording;
    $("btDmVoiceDiscard").onclick = clearDmVoicePreview;
    $("btDmVoiceSend").onclick = sendDmVoicePreview;
  }

  async function requestDmNotifications() {
    try {
      // Use the site's real Web Push subscription flow, not permission alone.
      await enableChatPushNotifications();
      const status = $("onlineNotificationStatus")?.textContent || "";
      if (status.includes("all set") || pushSubscriptionActive) {
        alert("Private-message push notifications are registered on this device. 💜");
      } else if (status) {
        alert(status);
      }
    } catch (error) {
      alert(error.message || "Could not enable private-message notifications.");
    }
  }

  function showDmBrowserNotification(message) {
    // The server push function already notifies registered devices. Avoid a
    // second local notification from the realtime channel for the same DM.
    if (pushSubscriptionActive) return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const conversationId = String(message.conversation_id || "");
    if (!conversationId) return;
    const peer = dmConversations.get(conversationId);
    const name = peer?.profile?.display_name || "Tambay";
    const title = "New private message from " + name;
    const raw = String(message.content || "");
    const preview = raw.startsWith("[[PHOTO]]") ? "📷 Photo" :
      raw.startsWith("[[VOICE]]") ? "🎙️ Voice message" : raw;
    const options = {
      body: preview || "You received a private message.",
      tag: "bt-dm-" + conversationId,
      renotify: true,
      timestamp: Date.now(),
      data: { conversationId, messageId: String(message.id || ""), url: "./" }
    };

    // Use the service worker notification path so Android PWA taps reach
    // the notificationclick handler even when the app is fully backgrounded.
    notificationQueue = notificationQueue.then(async () => {
      const registration = await navigator.serviceWorker.ready;
      if (registration?.showNotification) {
        await registration.showNotification(title, options);
        return;
      }
      // Browser fallback for environments without a usable service worker.
      const notice = new Notification(title, options);
      notice.onclick = () => {
        window.focus();
        openDmConversation(conversationId);
        notice.close();
      };
    }).catch(error => {
      console.warn("Could not show private-message notification:", error);
    });
  }


  async function initializeDirectMessages() {
    if (!client || !currentUser || currentUser.is_anonymous) return;
    ensureDmDock();
    await loadDmConversations();
    if (dmChannel) await client.removeChannel(dmChannel);
    dmChannel = client.channel("bt-direct-messages-" + currentUser.id)
      .on("postgres_changes", {event:"UPDATE",schema:"public",table:"dm_messages"}, payload => {
        const msg = payload.new;
        if (msg?.conversation_id === dmActiveConversation) updateEditedMessageBubble(msg, "dm");
      })
      .on("postgres_changes", {event:"INSERT",schema:"public",table:"dm_messages"}, payload => {
        const msg = payload.new;
        if (!msg || !dmConversations.has(msg.conversation_id)) return;
        if (msg.sender_id !== currentUser.id && !document.hidden) {
          document.dispatchEvent(new Event("tambayan:notification"));
        }
        if (msg.conversation_id === dmActiveConversation) {
          appendDmMessage(msg);
          markDmRead(msg.conversation_id);
        } else if (msg.sender_id !== currentUser.id) {
          const peer = dmConversations.get(msg.conversation_id);
          if (peer) {
            dmClosedHeads.delete(msg.conversation_id);
            saveDmClosedHeads();
            dmHeads.set(msg.conversation_id, peer);
          }
          dmUnreadConversations.add(msg.conversation_id);
          dmUnreadCounts.set(msg.conversation_id, (dmUnreadCounts.get(msg.conversation_id) || 0) + 1);
          renderDmHeads();
          showDmBrowserNotification(msg);
        }
        loadDmConversations();
      })
      .on("postgres_changes", {event:"INSERT",schema:"public",table:"dm_message_reactions"}, payload => {
        const reaction = payload.new;
        if (!reaction || !dmConversations.has(reaction.conversation_id)) return;
        if (reaction.conversation_id === dmActiveConversation) {
          refreshDmMessageReactions(reaction.message_id);
        }
      })
      .on("postgres_changes", {event:"DELETE",schema:"public",table:"dm_message_reactions"}, () => {
        // DELETE payloads may contain only the primary key unless replica
        // identity is FULL. Refresh visible messages instead of relying on
        // old.message_id being present.
        if (dmActiveConversation) {
          document.querySelectorAll("#btDmMessages [data-dm-message]").forEach(item => {
            refreshDmMessageReactions(item.dataset.dmMessage);
          });
        }
      }).subscribe();
  }

  async function loadDmConversations() {
    if (!client || !currentUser) return;
    loadDmClosedHeads();
    const loadVersion = ++dmLoadVersion;
    const {data: mine, error} = await client.from("dm_participants")
      .select("conversation_id").eq("user_id", currentUser.id);
    if (error) throw error;
    const ids = [...new Set((mine||[]).map(x=>x.conversation_id))];
    const next = new Map();
    if (ids.length) {
      const {data: participants, error: pError} = await client.from("dm_participants")
        .select("conversation_id,user_id").in("conversation_id",ids);
      if (pError) throw pError;
      const peers = [...new Set((participants||[]).map(x=>x.user_id).filter(id=>id!==currentUser.id))];
      // Resolve conversation participants from main site profiles only.
      // This also updates the identity shown for older conversations/messages.
      const {data: publicProfiles, error: profileError} = await client.from("profiles")
        .select("user_id,display_name,avatar,photo_url").in("user_id",peers);
      if (profileError) throw profileError;
      const byId = new Map((publicProfiles || []).map(x => [x.user_id, {
        user_id:x.user_id,
        display_name:x.display_name||"Tambay",
        avatar:x.avatar||"💜",
        photo_url:x.photo_url||""
      }]));
      for (const id of ids) {
        const peerId = (participants||[]).find(x=>x.conversation_id===id && x.user_id!==currentUser.id)?.user_id;
        if (peerId) next.set(id,{peerId,profile:byId.get(peerId)||{display_name:"Tambay",avatar:"💜"}});
      }
    }
    if (loadVersion !== dmLoadVersion) return;
    dmConversations = next;
    // Existing conversations stay in the inbox; heads appear only after a chat is selected or a new DM arrives.
    // Prefer server-side read state so unread counts remain consistent across devices.
    dmUnreadCounts.clear();
    dmUnreadConversations.clear();
    if (ids.length) {
      const {data: unreadRows, error: unreadError} = await client.rpc("get_my_dm_unread_counts");
      if (!unreadError && Array.isArray(unreadRows)) {
        for (const row of unreadRows) {
          const count = Number(row.unread_count || 0);
          if (count > 0 && row.conversation_id !== dmActiveConversation) {
            dmUnreadCounts.set(row.conversation_id, count);
            dmUnreadConversations.add(row.conversation_id);
          }
        }
      } else {
        // Backward-compatible fallback until the feature-parity SQL migration is applied.
        const {data: recentMessages, error: messageError} = await client.from("dm_messages")
          .select("conversation_id,sender_id,created_at")
          .in("conversation_id", ids).neq("sender_id", currentUser.id)
          .order("created_at", {ascending:true}).limit(2000);
        if (messageError) throw messageError;
        for (const id of ids) {
          let readAt = "";
          try { readAt = localStorage.getItem(dmReadKey(id)) || ""; } catch (_) {}
          const count = (recentMessages || []).filter(message =>
            message.conversation_id === id && message.created_at > readAt
          ).length;
          if (count > 0 && id !== dmActiveConversation) {
            dmUnreadCounts.set(id, count);
            dmUnreadConversations.add(id);
          }
        }
      }
      const {data: latestRows, error: latestError} = await client.from("dm_messages")
        .select("id,conversation_id,sender_id,content,created_at")
        .in("conversation_id", ids).order("created_at", {ascending:false}).limit(2000);
      if (latestError) throw latestError;
      dmLatestMessages.clear();
      for (const message of latestRows || []) {
        if (!dmLatestMessages.has(message.conversation_id)) dmLatestMessages.set(message.conversation_id, message);
      }
    } else {
      dmLatestMessages.clear();
    }
    if (loadVersion !== dmLoadVersion) return;
    await renderDmDirectory();
    renderDmHeads();
  }

  async function loadDmDirectory(skipRoomRefresh = false) {
    if (!client || !currentUser) return;
    try {
      // Refresh joined chatrooms whenever the inbox opens. This keeps the
      // unified inbox accurate even if Online Tambayan has not been visited
      // yet on this device (notably after installing on iOS).
      if (!skipRoomRefresh) {
        try { await refreshRoomList(); }
        catch (roomError) { console.warn("Could not refresh chatrooms for the inbox:", roomError); }
      }
      // Private Messages always use the main Bading Tambayan profile.
      // chat_profiles belongs to the separate Online Tambayan identity and must
      // never be used as a fallback for one-to-one private-message contacts.
      const {data: publicProfiles, error: profileError} = await client.from("profiles")
        .select("user_id,display_name,avatar,photo_url").neq("user_id",currentUser.id);
      if (profileError) throw profileError;
      window.__btDmDirectory = (publicProfiles || []).map(x => ({
        user_id:x.user_id,
        display_name:x.display_name||"Tambay",
        avatar:x.avatar||"💜",
        photo_url:x.photo_url||""
      })).sort((a,b)=>String(a.display_name).localeCompare(String(b.display_name))).slice(0,300);
      renderDmDirectory();
    } catch(error) {
      $("btDmList").innerHTML='<p style="padding:10px;color:#ffc1d0">Could not load members: '+dmEscape(error.message)+'</p>';
    }
  }

  async function renderDmDirectory() {
    const list=$("btDmList"); if(!list) return;
    const query=String($("btDmSearch")?.value||"").trim().toLowerCase();
    const contacts=window.__btDmDirectory||[];
    const existing=[...dmConversations.entries()].map(([id,item])=>({id,...item}));
    const matching=contacts.filter(x=>(x.display_name||"Tambay").toLowerCase().includes(query));
    const inbox=existing
      .filter(x=>(x.profile.display_name||"Tambay").toLowerCase().includes(query))
      .sort((a,b)=>{
        const aTime = Date.parse(dmLatestMessages.get(a.id)?.created_at || "") || 0;
        const bTime = Date.parse(dmLatestMessages.get(b.id)?.created_at || "") || 0;
        return bTime - aTime;
      });
    let html='';
    if(inbox.length) html+='<div style="padding:8px 8px 4px;color:#c6b5d7;font-size:12px;font-weight:800">INBOX · YOUR CHATS</div>'+inbox.map(x=>{
      const latest=dmLatestMessages.get(x.id);
      const raw=String(latest?.content||"No messages yet");
      const preview=raw.startsWith("[[PHOTO]]")?"📷 Photo":raw.startsWith("[[VOICE]]")?"🎙️ Voice message":raw;
      const unread=dmUnreadCounts.get(x.id)||0;
      const stamp=latest?.created_at?new Date(latest.created_at).toLocaleString([],{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"";
      return `
      <button class="bt-dm-contact ${unread?"is-unread":""}" type="button" data-dm-conversation="${dmEscape(x.id)}">
        <span class="bt-dm-avatar">${x.profile.photo_url?'<img src="'+dmEscape(x.profile.photo_url)+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">':dmEscape(x.profile.avatar||"💜")}</span>
        <span style="min-width:0;flex:1"><strong>${dmEscape(x.profile.display_name||"Tambay")}</strong><small class="bt-dm-preview">${dmEscape(preview.slice(0,72))}${preview.length>72?"…":""}</small><small>${dmEscape(stamp)}</small></span>
        ${unread?'<span class="bt-dm-unread">'+(unread>99?"99+":unread)+'</span>':""}
      </button>`;
    }).join("");
    const roomMatches=joinedRooms
      .filter(room=>String(room.room_name||"Tambayan Room").toLowerCase().includes(query))
      .map(room=>({room,latest:roomLatestMessages.get(String(room.id))}))
      .sort((a,b)=>(Date.parse(b.latest?.created_at||"")||0)-(Date.parse(a.latest?.created_at||"")||0));
    if(roomMatches.length) {
      html+='<div style="padding:10px 8px 4px;color:#c6b5d7;font-size:12px;font-weight:800">GROUP CHATS · YOUR CHATROOMS</div>';
      html+=roomMatches.map(({room,latest})=>{
        const raw=String(latest?.content||"No messages yet");
        const preview=raw.startsWith("[[PHOTO]]")?"📷 Photo":raw.startsWith("[[VOICE]]")?"🎙️ Voice message":raw;
        const unread=roomUnreadCounts.get(String(room.id))||0;
        const stamp=latest?.created_at?new Date(latest.created_at).toLocaleString([],{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"";
        return `
        <button class="bt-dm-contact ${unread?"is-unread":""}" type="button" data-dm-room="${dmEscape(room.id)}">
          <span class="bt-dm-avatar">👥</span>
          <span style="min-width:0;flex:1"><strong>${dmEscape(room.room_name||"Tambayan Room")}</strong><small class="bt-dm-preview">${dmEscape(preview.slice(0,72))}${preview.length>72?"…":""}</small><small>${dmEscape(stamp)} · Group chat</small></span>
          ${unread?'<span class="bt-dm-unread">'+(unread>99?"99+":unread)+'</span>':""}
        </button>`;
      }).join("");
    }
    html+='<div style="padding:10px 8px 4px;color:#c6b5d7;font-size:12px;font-weight:800">MEMBERS</div>';
    html+=matching.map(x=>`
      <button class="bt-dm-contact" type="button" data-dm-user="${dmEscape(x.user_id)}">
        <span class="bt-dm-avatar">${x.photo_url?'<img src="'+dmEscape(x.photo_url)+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">':dmEscape(x.avatar||"💜")}</span><span><strong>${dmEscape(x.display_name||"Tambay")}</strong><small>Start a private chat</small></span>
      </button>`).join("");
    if(!html) html='<p style="padding:10px;color:#c6b5d7">No members found yet.</p>';
    list.innerHTML=html;
    // Delegate from the persistent list container so row actions survive
    // every inbox re-render and do not depend on handlers on replaced buttons.
    list.onclick = async event => {
      const target = event.target instanceof Element ? event.target : event.target?.parentElement;
      const row = target?.closest("button.bt-dm-contact");
      if (!row || !list.contains(row)) return;
      if (row.dataset.dmConversation) {
        event.preventDefault();
        const conversationId = String(row.dataset.dmConversation);
        try { await openDmConversation(conversationId); }
        catch (error) {
          console.error("Could not open private conversation:", error);
          const messages = $("btDmMessages");
          if (messages) messages.textContent = error?.message || "Could not open this conversation.";
        }
        return;
      }
      if (row.dataset.dmUser) {
        event.preventDefault();
        await startDirectConversation(String(row.dataset.dmUser));
        return;
      }
      if (row.dataset.dmRoom) {
        event.preventDefault();
        const roomId = String(row.dataset.dmRoom);
        row.disabled = true;
        try { await openRoomChathead(roomId); }
        catch (error) {
          console.error("Could not open chatroom from Private Messages:", error);
          status(error.message || "Couldn't open chatroom.", true);
        } finally { row.disabled = false; }
      }
    };
  }

  async function startDirectConversation(userId) {
    try {
      const {data,error}=await client.rpc("open_direct_conversation",{target_user_id:userId});
      if(error) throw error;
      await loadDmConversations();
      $("btDmPanel").hidden=true;
      await openDmConversation(data);
    } catch(error) {
      alert(error.message||"Could not open private conversation.");
    }
  }

  function stopDmSeenPolling() {
    if (dmSeenPollTimer) clearInterval(dmSeenPollTimer);
    dmSeenPollTimer = null;
  }

  function clearDmTypingTimers() {
    if (dmTypingIdleTimer) clearTimeout(dmTypingIdleTimer);
    if (dmTypingHideTimer) clearTimeout(dmTypingHideTimer);
    dmTypingIdleTimer = null;
    dmTypingHideTimer = null;
  }

  async function stopDmTyping() {
    clearDmTypingTimers();
    const channel = dmTypingChannel;
    dmTypingActive = false;
    if (channel && dmTypingConversation) {
      try {
        await channel.send({ type:"broadcast", event:"typing", payload:{
          sender_id:currentUser?.id, is_typing:false
        }});
      } catch (_) {}
    }
    const indicator = $("btDmTyping");
    if (indicator) { indicator.hidden = true; indicator.textContent = ""; }
  }

  async function leaveDmTypingChannel() {
    clearDmTypingTimers();
    await stopDmTyping();
    const channel = dmTypingChannel;
    dmTypingChannel = null;
    dmTypingConversation = null;
    if (channel && client) {
      try { await client.removeChannel(channel); } catch (error) {
        console.warn("Could not close DM typing channel:", error);
      }
    }
  }

  async function joinDmTypingChannel(conversationId) {
    await leaveDmTypingChannel();
    if (!client || !currentUser || !conversationId) return;
    const channel = client.channel("bt-dm-typing-" + conversationId, {
      config:{ broadcast:{ self:false, ack:false } }
    });
    dmTypingChannel = channel;
    dmTypingConversation = conversationId;
    channel.on("broadcast", { event:"typing" }, payload => {
      const data = payload?.payload || {};
      if (data.sender_id === currentUser.id || dmActiveConversation !== conversationId) return;
      const indicator = $("btDmTyping");
      if (!indicator) return;
      if (dmTypingHideTimer) clearTimeout(dmTypingHideTimer);
      if (data.is_typing) {
        const peerName = dmActivePeer?.profile?.display_name || "They";
        indicator.innerHTML = dmEscape(peerName) + ' is typing<span class="bt-dm-typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
        indicator.hidden = false;
        dmTypingHideTimer = setTimeout(() => { indicator.hidden = true; }, 3200);
      } else {
        indicator.hidden = true;
      }
    });
    channel.subscribe(status => {
      if (status === "SUBSCRIBED" && dmTypingChannel === channel) {
        // Channel is ready; typing events are sent only while the user is active.
      }
    });
  }

  function sendDmTypingState(isTyping) {
    const channel = dmTypingChannel;
    if (!channel || !dmActiveConversation || dmTypingConversation !== dmActiveConversation) return;
    if (dmTypingIdleTimer) clearTimeout(dmTypingIdleTimer);
    if (isTyping) {
      const now = Date.now();
      if (!dmTypingActive || now - dmTypingLastSentAt >= 2000) {
        dmTypingActive = true;
        dmTypingLastSentAt = now;
        channel.send({ type:"broadcast", event:"typing", payload:{
          sender_id:currentUser.id, is_typing:true
        }}).catch(error => console.warn("Could not send DM typing status:", error));
      }
    }
    if (!isTyping) {
      if (dmTypingActive) {
        dmTypingActive = false;
        dmTypingLastSentAt = 0;
        channel.send({ type:"broadcast", event:"typing", payload:{
          sender_id:currentUser.id, is_typing:false
        }}).catch(() => {});
      }
      return;
    }
    dmTypingIdleTimer = setTimeout(() => sendDmTypingState(false), 1700);
  }

  function refreshDmSeenLabels() {
    const box = $("btDmMessages");
    if (!box) return;
    box.querySelectorAll(".bt-dm-time[data-created-at]").forEach(time => {
      if (time.dataset.mine !== "true") return;
      const createdAt = new Date(time.dataset.createdAt);
      const seenAt = dmPeerLastReadAt ? new Date(dmPeerLastReadAt) : null;
      const seen = seenAt && !Number.isNaN(seenAt.getTime()) &&
        !Number.isNaN(createdAt.getTime()) && seenAt >= createdAt;
      time.textContent = time.dataset.clockLabel + (seen ? " · Seen" : " · Sent");
    });
  }

  function startDmSeenPolling(conversationId, peerId) {
    stopDmSeenPolling();
    const poll = async () => {
      if (!client || !currentUser || document.hidden ||
          dmActiveConversation !== conversationId || !peerId) return;
      try {
        const { data, error } = await client.from("dm_participants")
          .select("last_read_at")
          .eq("conversation_id", conversationId)
          .eq("user_id", peerId)
          .maybeSingle();
        if (error) throw error;
        if (dmActiveConversation !== conversationId) return;
        dmPeerLastReadAt = data?.last_read_at || null;
        refreshDmSeenLabels();
      } catch (error) {
        console.warn("Could not refresh private-message Seen status:", error);
      }
    };
    poll();
    dmSeenPollTimer = setInterval(poll, 5000);
  }

  async function openDmConversation(conversationId) {
    stopDmSeenPolling();
    ensureDmDock();
    conversationId = String(conversationId || "");
    if (!conversationId) throw new Error("This conversation has no valid ID. Please refresh your inbox.");
    const panel = $("btDmPanel"), win = $("btDmWindow"), messages = $("btDmMessages"), title = $("btDmTitle");
    if (!panel || !win || !messages || !title) {
      const required = ["btDmDock","btDmPanel","btDmList","btDmWindow","btDmTitle","btDmMessages","btDmInput","btDmForm"];
      const missing = required.filter(id => !document.getElementById(id));
      const duplicates = required.filter(id => document.querySelectorAll('[id="' + id + '"]').length > 1);
      console.error("[BT DM INIT DIAGNOSTIC]", { missing, duplicates, readyState: document.readyState, bodyAvailable: !!document.body });
      throw new Error("Private chat UI diagnostic — missing: " + (missing.join(", ") || "none") + (duplicates.length ? "; duplicate IDs: " + duplicates.join(", ") : "") + ". Please send me this exact message.");
    }
    const openVersion=++dmOpenVersion;
    // Reveal the chat immediately; resolve missing peer details and history after it is visible.
    panel.hidden=true;
    win.hidden=false;
    // Let the [hidden] CSS rule control visibility; forcing display:flex!important
    // prevents close/minimize from hiding this window.
    win.style.setProperty("z-index", "2147483647", "important");
    messages.innerHTML='<p class="bt-dm-loading" role="status">Opening conversation…</p>';
    title.textContent="Private chat";
    const peer=dmConversations.get(conversationId);
    if(peer) {
      dmActiveConversation=conversationId;
      dmActivePeer=peer;
      $("btDmTitle").innerHTML='<span class="bt-dm-title-avatar">'+(peer.profile.photo_url?'<img src="'+dmEscape(peer.profile.photo_url)+'" alt="" style="width:28px;height:28px;object-fit:cover;border-radius:50%;vertical-align:middle">':dmEscape(peer.profile.avatar||"💜"))+'</span> '+dmEscape(peer.profile.display_name||"Tambay");
    }
    if(!peer) {
      try { await loadDmConversations(); } catch(error) {
        if(openVersion===dmOpenVersion) $("btDmMessages").textContent=error.message||"Could not load this conversation.";
        return;
      }
    }
    const resolvedPeer=dmConversations.get(conversationId);
    if(!resolvedPeer) {
      if(openVersion===dmOpenVersion) $("btDmMessages").textContent="This conversation is not available. Please reopen your inbox.";
      return;
    }
    dmActiveConversation=conversationId;
    dmActivePeer=resolvedPeer;
    await joinDmTypingChannel(conversationId);
    $("btDmTitle").innerHTML='<span class="bt-dm-title-avatar">'+(resolvedPeer.profile.photo_url?'<img src="'+dmEscape(resolvedPeer.profile.photo_url)+'" alt="" style="width:28px;height:28px;object-fit:cover;border-radius:50%;vertical-align:middle">':dmEscape(resolvedPeer.profile.avatar||"💜"))+'</span> '+dmEscape(resolvedPeer.profile.display_name||"Tambay");
    loadDmConversationTheme(resolvedPeer.peerId);
    $("btDmInput").focus({preventScroll:true});
    try {
      // Fetch history and read status together instead of waiting on two network round trips.
      const [messagesResult,readResult]=await Promise.all([
        client.from("dm_messages").select("id,conversation_id,sender_id,content,created_at,reply_to")
          .eq("conversation_id",conversationId)
          .order("created_at",{ascending:false}).order("id",{ascending:false}).limit(100),
        client.from("dm_participants").select("last_read_at")
          .eq("conversation_id",conversationId).eq("user_id",resolvedPeer.peerId).limit(1)
      ]);
      if(openVersion!==dmOpenVersion || dmActiveConversation!==conversationId) return;
      if(messagesResult.error) throw messagesResult.error;
      dmPeerLastReadAt=readResult.data?.[0]?.last_read_at||null;
      $("btDmMessages").innerHTML="";
      // The query returns newest-first; reverse it so the chat renders chronologically.
      for(const message of [...(messagesResult.data||[])].reverse()) await appendDmMessage(message);
      if(openVersion!==dmOpenVersion || dmActiveConversation!==conversationId) return;
      $("btDmMessages").scrollTop=$("btDmMessages").scrollHeight;
      markDmRead(conversationId);
      startDmSeenPolling(conversationId, resolvedPeer.peerId);
      dmUnreadConversations.delete(conversationId);
      dmUnreadCounts.delete(conversationId);
      dmHeads.delete(conversationId);
      dmClosedHeads.delete(conversationId);
      saveDmClosedHeads();
      renderDmHeads();
    } catch(error) {
      if(openVersion===dmOpenVersion) $("btDmMessages").textContent=error.message||"Could not load messages. Please try again.";
    }
  }

  function showDmPhotoPreview(src) {
    let viewer = document.getElementById("btDmPhotoViewer");
    if (!viewer) {
      viewer = document.createElement("div");
      viewer.id = "btDmPhotoViewer";
      viewer.setAttribute("role", "dialog");
      viewer.setAttribute("aria-modal", "true");
      viewer.setAttribute("aria-label", "Private photo viewer");
      viewer.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(8,5,14,.94);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;";
      viewer.innerHTML = '<button type="button" aria-label="Close photo" style="position:absolute;top:max(16px,env(safe-area-inset-top));right:16px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:28px;z-index:2">×</button><img alt="Private photo enlarged" style="max-width:100%;max-height:88vh;object-fit:contain;border-radius:10px;box-shadow:0 12px 48px rgba(0,0,0,.5)">';
      viewer.querySelector("button").onclick = () => { viewer.remove(); };
      viewer.addEventListener("click", event => { if (event.target === viewer) viewer.remove(); });
      document.addEventListener("keydown", event => { if (event.key === "Escape") viewer.remove(); });
      document.body.appendChild(viewer);
    }
    viewer.querySelector("img").src = src;
    viewer.style.display = "flex";
  }

  function dmReplyPreviewText(content) {
    const raw=String(content||"");
    if(raw.startsWith("[[PHOTO]]")) return "📷 Photo";
    if(raw.startsWith("[[VOICE]]")) return "🎙️ Voice message";
    if(raw.startsWith("[[STICKER]]")) return "✨ Sticker";
    if(raw.startsWith("[[MEME]]")) return "😂 Meme";
    return raw.trim().replace(/\\s+/g," ").slice(0,110) || "Message";
  }

  function dmSenderLabel(senderId) {
    if(senderId===currentUser?.id) return "You";
    return dmActivePeer?.profile?.display_name || "Them";
  }

  function clearDmReplyComposer() {
    dmReplyTo=null;
    const composer=$("btDmReplyComposer");
    if(composer) { composer.hidden=true; composer.replaceChildren(); }
  }

  function setDmReplyTarget(message) {
    if(!message?.id) return;
    dmReplyTo=message.id;
    const composer=$("btDmReplyComposer");
    if(!composer) return;
    composer.replaceChildren();
    const label=document.createElement("strong");
    label.className="bt-dm-reply-label";
    label.textContent="Replying to "+dmSenderLabel(message.sender_id);
    const preview=document.createElement("span");
    preview.className="bt-dm-reply-preview";
    preview.textContent=dmReplyPreviewText(message.content);
    const cancel=document.createElement("button");
    cancel.type="button";
    cancel.className="bt-dm-reply-cancel";
    cancel.textContent="×";
    cancel.setAttribute("aria-label","Cancel reply");
    cancel.onclick=clearDmReplyComposer;
    composer.append(label,preview,cancel);
    composer.hidden=false;
    $("btDmInput").focus();
  }

  async function appendDmMessage(message) {
    const box=$("btDmMessages");
    if(!box || message.conversation_id!==dmActiveConversation) return;
    if(box.querySelector('[data-dm-message="'+CSS.escape(String(message.id))+'"]')) return;
    const item=document.createElement("div");
    const mine=message.sender_id===currentUser.id;
    item.className="bt-dm-bubble bt-message-enter"+(mine?" mine":"");
    item.dataset.dmMessage=String(message.id); item.dataset.createdAt=message.created_at||"";
    const raw=String(message.content||"");
    if(raw.startsWith("[[MEME]]")) {
      const meme = window.BTMemeCatalog?.find(item => item.id === raw.slice(8));
      if (meme) {
        const img=document.createElement("img"); img.src=meme.src; img.alt=meme.label+" meme";
        img.className="bt-meme-message"; img.loading="lazy"; item.appendChild(img);
      } else { const body=document.createElement("span"); body.textContent="😂 Meme"; item.appendChild(body); }
    } else if(raw.startsWith("[[STICKER]]")) {
      const sticker = window.BTStickerCatalog?.find(item => item.id === raw.slice(11));
      if (sticker) {
        const img=document.createElement("img"); img.src=sticker.src; img.alt=sticker.label+" sticker";
        img.className="bt-sticker-message"; img.loading="lazy"; item.appendChild(img);
      } else { const body=document.createElement("span"); body.textContent="✨ Sticker"; item.appendChild(body); }
    } else if(raw.startsWith("[[VIDEO]]")) {
      const path=raw.slice(9);
      const {data,error}=await client.storage.from("dm-media").createSignedUrl(path,3600);
      if(!error && data?.signedUrl) { const video=document.createElement("video"); video.src=data.signedUrl; video.controls=true; video.playsInline=true; video.preload="metadata"; video.className="bt-dm-photo"; item.appendChild(video); }
      else { const failed=document.createElement("span"); failed.textContent="🎬 Video unavailable"; item.appendChild(failed); }
    } else if(raw.startsWith("[[PHOTO]]") || raw.startsWith("[[VOICE]]")) {
      const path=raw.slice(raw.indexOf("]]")+2);
      const {data,error}=await client.storage.from("dm-media").createSignedUrl(path,3600);
      if(!error && data?.signedUrl) {
        if(raw.startsWith("[[PHOTO]]")) {
          const img=document.createElement("img"); img.src=data.signedUrl; img.alt="Private photo — tap to enlarge"; img.loading="lazy"; img.className="bt-dm-photo"; img.tabIndex=0; img.setAttribute("role","button"); img.setAttribute("aria-label","View photo full size"); img.onclick=()=>showDmPhotoPreview(data.signedUrl); img.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();showDmPhotoPreview(data.signedUrl);}}; item.appendChild(img);
        } else {
          const audio=document.createElement("audio"); audio.controls=true; audio.src=data.signedUrl; audio.className="bt-dm-audio"; item.appendChild(audio);
        }
      } else { const failed=document.createElement("span"); failed.textContent=raw.startsWith("[[PHOTO]]")?"📷 Photo unavailable":"🎙️ Voice message unavailable"; item.appendChild(failed); }
    } else {
      const body=document.createElement("span"); body.className="bt-dm-message-content"; body.textContent=raw; item.appendChild(body);
    }
    if(message.reply_to) {
      const {data:original,error:quoteError}=await client.from("dm_messages")
        .select("id,sender_id,content")
        .eq("conversation_id",message.conversation_id)
        .eq("id",message.reply_to)
        .maybeSingle();
      const quote=document.createElement("button");
      quote.type="button";
      quote.className="bt-dm-quote";
      quote.title="Jump to the message being replied to";
      const quoteLabel=document.createElement("strong");
      quoteLabel.textContent=original ? dmSenderLabel(original.sender_id) : "Replied message";
      const quoteText=document.createElement("span");
      quoteText.textContent=original ? dmReplyPreviewText(original.content) : "Original message unavailable";
      quote.append(quoteLabel,quoteText);
      if(original) quote.onclick=()=>{
        const target=box.querySelector('[data-dm-message="'+CSS.escape(String(original.id))+'"]');
        if(target) { target.scrollIntoView({behavior:"smooth",block:"center"}); target.classList.add("bt-dm-quote-target"); window.setTimeout(()=>target.classList.remove("bt-dm-quote-target"),1400); }
      };
      if(quoteError) console.warn("Could not load the original DM reply target:",quoteError);
      item.prepend(quote);
    }
    const actions=document.createElement("div"); actions.className="bt-dm-message-actions";
    if(mine && !raw.startsWith("[[PHOTO]]") && !raw.startsWith("[[VOICE]]") && !raw.startsWith("[[STICKER]]")) {
      const edit=document.createElement("button"); edit.type="button"; edit.textContent="✎ Edit";
      edit.onclick=()=>beginInlineMessageEdit(message,item,"dm",item.querySelector(".bt-dm-message-content"));
      actions.append(edit);
    }
    const reply=document.createElement("button"); reply.type="button"; reply.textContent="↩ Reply";
    reply.onclick=()=>setDmReplyTarget(message);
    actions.append(reply); item.appendChild(actions);
    attachBubbleReactionGesture(item,message,"dm");
    const time=document.createElement("small"); time.className="bt-dm-time";
    time.dataset.createdAt = message.created_at || "";
    time.dataset.mine = mine ? "true" : "false";
    time.dataset.clockLabel = new Date(message.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
    time.textContent = time.dataset.clockLabel + (mine && dmPeerLastReadAt && new Date(dmPeerLastReadAt)>=new Date(message.created_at) ? " · Seen" : " · Sent");
    item.appendChild(time); box.appendChild(item); box.scrollTop=box.scrollHeight;
    refreshDmMessageReactions(message.id);
  }

  async function refreshDmMessageReactions(messageId) {
    const item=document.querySelector('[data-dm-message="'+CSS.escape(String(messageId))+'"]');
    if(!item||!client)return;
    await refreshBubbleReactions(item,{id:messageId,conversation_id:dmActiveConversation},"dm");
  }

  async function requestDmPushForMessage(messageId) {
    if (!client || !messageId) return;
    try {
      let senderEndpoint = null;
      if ("serviceWorker" in navigator && "PushManager" in window) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        senderEndpoint = subscription?.endpoint || null;
      }
      const { data, error } = await client.functions.invoke("send-dm-push", {
        body: { dm_message_id: messageId, sender_endpoint: senderEndpoint, sender_origin: location.origin }
      });
      if (error) {
        console.warn("Private-message push request failed:", error);
        return;
      }
      if (!data?.sent) console.warn("Private-message push had no registered recipient devices.", data);
    } catch (error) {
      console.warn("Private-message push could not be requested:", error);
    }
  }

  async function uploadDmMedia(file, kind) {
    if(!file || !dmActiveConversation) return;
    if(file.size>10*1024*1024) throw new Error("Media must be 10MB or smaller.");
    const ext=(file.name.split(".").pop()|| (kind==="photo"?"jpg":"webm")).replace(/[^a-z0-9]/gi,"").toLowerCase();
    const path=dmActiveConversation+"/"+currentUser.id+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;
    const {error:uploadError}=await client.storage.from("dm-media").upload(path,file,{contentType:file.type||undefined,upsert:false});
    if(uploadError) throw uploadError;
    const content=(kind==="photo"?"[[PHOTO]]":"[[VOICE]]")+path;
    const {data,error}=await client.from("dm_messages").insert({conversation_id:dmActiveConversation,sender_id:currentUser.id,content,reply_to:dmReplyTo}).select("id,conversation_id,sender_id,content,created_at,reply_to").single();
    if(error) { await client.storage.from("dm-media").remove([path]); throw error; }
    clearDmReplyComposer(); await appendDmMessage(data); requestDmPushForMessage(data.id); loadDmConversations();
  }

  async function sendDmPhoto(event) {
    const file=event.target.files?.[0]; event.target.value="";
    if(!file) return;
    try { await uploadDmMedia(file,"photo"); } catch(error) { alert(error.message||"Could not send photo."); }
  }

  async function clearDmVoicePreview() {
    const audio=$("btDmVoicePreviewAudio");
    if(dmVoicePreviewUrl) URL.revokeObjectURL(dmVoicePreviewUrl);
    dmVoicePreviewUrl=null; dmVoicePreviewBlob=null;
    if(audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
    const preview=$("btDmVoicePreview");
    if(preview) preview.hidden=true;
  }

  async function sendDmVoicePreview() {
    if(!dmVoicePreviewBlob) return;
    const sendButton=$("btDmVoiceSend");
    sendButton.disabled=true;
    try {
      const mime=dmVoicePreviewBlob.type||"audio/webm";
      const extension=mime.includes("mp4")?"m4a":mime.includes("ogg")?"ogg":"webm";
      await uploadDmMedia(new File([dmVoicePreviewBlob],"voice-message."+extension,{type:mime}),"voice");
      clearDmVoicePreview();
    } catch(error) {
      alert(error.message||"Could not send voice message.");
    } finally { sendButton.disabled=false; }
  }

  async function toggleDmVoiceRecording() {
    const button=$("btDmVoice");
    if(dmVoiceRecorder && dmVoiceRecorder.state!=="inactive") { dmVoiceRecorder.stop(); return; }
    if(!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==="undefined") { alert("Voice recording is not supported in this browser."); return; }
    clearDmVoicePreview();
    try {
      dmVoiceStream=await navigator.mediaDevices.getUserMedia({audio:true});
      const mime=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus","audio/webm"].find(t=>MediaRecorder.isTypeSupported?.(t));
      dmVoiceRecorder=mime?new MediaRecorder(dmVoiceStream,{mimeType:mime}):new MediaRecorder(dmVoiceStream);
      dmVoiceChunks=[];
      dmVoiceRecorder.ondataavailable=e=>{if(e.data?.size)dmVoiceChunks.push(e.data);};
      dmVoiceRecorder.onstop=()=>{
        const recordedMime=dmVoiceRecorder?.mimeType||dmVoiceChunks[0]?.type||"audio/webm";
        const blob=new Blob(dmVoiceChunks,{type:recordedMime});
        dmVoiceStream?.getTracks().forEach(t=>t.stop()); dmVoiceStream=null; dmVoiceRecorder=null; dmVoiceChunks=[];
        $("btDmVoiceStatus").hidden=true; button.textContent="🎙️"; button.title="Record voice message";
        if(!blob.size) { alert("No audio was recorded. Please try again."); return; }
        if(blob.size>10*1024*1024) { alert("Voice message must be 10MB or smaller."); return; }
        dmVoicePreviewBlob=blob;
        dmVoicePreviewUrl=URL.createObjectURL(blob);
        $("btDmVoicePreviewAudio").src=dmVoicePreviewUrl;
        $("btDmVoicePreview").hidden=false;
      };
      dmVoiceRecorder.start();
      button.textContent="⏹️"; button.title="Stop recording";
      $("btDmVoiceStatus").hidden=false;
    } catch(error) {
      dmVoiceStream?.getTracks().forEach(t=>t.stop()); dmVoiceStream=null; dmVoiceRecorder=null;
      $("btDmVoiceStatus").hidden=true; button.textContent="🎙️"; button.title="Record voice message";
      alert(error.message||"Microphone access was unavailable.");
    }
  }

  async function sendStickerToDm(stickerId) {
    if (!client || !currentUser || !dmActiveConversation) throw new Error("Open a private conversation first.");
    const sticker = window.BTStickerCatalog?.find(item => item.id === stickerId);
    if (!sticker) throw new Error("Sticker not found.");
    const { data, error } = await client.from("dm_messages").insert({
      conversation_id: dmActiveConversation, sender_id: currentUser.id,
      content: "[[STICKER]]" + stickerId, reply_to: dmReplyTo
    }).select("id,conversation_id,sender_id,content,created_at,reply_to").single();
    if (error) throw error;
    clearDmReplyComposer(); await appendDmMessage(data);
    requestDmPushForMessage(data.id); loadDmConversations();
  }

  async function sendMemeToDm(memeId) {
    if (!client || !currentUser || !dmActiveConversation) throw new Error("Open a private conversation first.");
    if (!window.BTMemeCatalog?.some(item => item.id === memeId)) throw new Error("Meme not found.");
    const { data, error } = await client.from("dm_messages").insert({
      conversation_id: dmActiveConversation, sender_id: currentUser.id,
      content: "[[MEME]]" + memeId, reply_to: dmReplyTo
    }).select("id,conversation_id,sender_id,content,created_at,reply_to").single();
    if (error) throw error;
    clearDmReplyComposer(); await appendDmMessage(data);
    requestDmPushForMessage(data.id); loadDmConversations();
  }

  async function sendDirectMessage(event) {
    event.preventDefault();
    const input=$("btDmInput"), content=input.value.trim();
    if(!content || !dmActiveConversation) return;
    sendDmTypingState(false);
    const button=$("btDmForm").querySelector("button");
    button.disabled=true;
    try {
      const {data,error}=await client.from("dm_messages").insert({
        conversation_id:dmActiveConversation,sender_id:currentUser.id,content,reply_to:dmReplyTo
      }).select("id,conversation_id,sender_id,content,created_at,reply_to").single();
      if(error) throw error;
      input.value=""; clearDmReplyComposer();
      await appendDmMessage(data);
      // Request a background push for the other participant's registered devices.
      requestDmPushForMessage(data.id);
      loadDmConversations();
    } catch(error) {
      alert(error.message||"Your message couldn't be sent.");
    } finally { button.disabled=false; input.focus(); }
  }

  function markDmRead(conversationId) {
    try { localStorage.setItem(dmReadKey(conversationId),new Date().toISOString()); } catch(_){}
    dmUnreadConversations.delete(conversationId);
    dmUnreadCounts.delete(conversationId);
    if (client) client.rpc("mark_dm_read", {p_conversation_id:conversationId})
      .then(({error}) => { if(error) console.warn("Could not sync DM read state:",error); });
    renderDmHeads();
    renderDmDirectory();
  }

  function minimizeDmWindow() {
    // The visual action must happen before persistence or rendering work.
    const win = $("btDmWindow");
    if (win) win.hidden = true;
    stopDmSeenPolling();
    leaveDmTypingChannel();
    const conversationId = dmActiveConversation;
    const peer = dmActivePeer;
    dmActiveConversation = null;
    dmActivePeer = null;
    try {
      if (conversationId && peer) {
        dmClosedHeads.delete(conversationId);
        dmHeads.set(conversationId, peer);
        saveDmClosedHeads();
      }
      renderDmHeads();
    } catch (error) {
      console.warn("[BT DM] Chat minimized, but head state could not be saved:", error);
    }
  }

  async function openRoomChathead(roomId) {
    const id = String(roomId || "");
    if (!id || !client || !currentUser) {
      status("Please wait for chat to finish connecting, then try again.", true);
      return;
    }
    try {
      let target = joinedRooms.find(item => String(item.id) === id);
      if (!target) {
        await refreshRoomList();
        target = joinedRooms.find(item => String(item.id) === id);
      }
      // Fetch the room directly as a fallback; refreshRoomList can finish
      // without updating the local array if a temporary membership query fails.
      if (!target) {
        const { data: membership, error: membershipError } = await client
          .from("room_members").select("room_id")
          .eq("room_id", id).eq("user_id", currentUser.id).maybeSingle();
        if (membershipError) throw membershipError;
        if (!membership) throw new Error("You are no longer a member of this chatroom.");
        const { data: room, error: roomError } = await client
          .from("rooms").select("id,room_code,room_name").eq("id", id).single();
        if (roomError) throw roomError;
        target = room;
        if (!joinedRooms.some(item => String(item.id) === id)) joinedRooms.push(room);
      }
      if (!target.room_code || !target.room_name) {
        const { data: room, error } = await client
          .from("rooms").select("id,room_code,room_name").eq("id", id).single();
        if (error) throw error;
        target = room;
      }
      const panel = $("btDmPanel");
      if (panel) panel.hidden = true;
      const welcomeScreen = $("welcomeUniverse");
      if (welcomeScreen) welcomeScreen.hidden = true;
      document.documentElement.classList.remove("welcome-open");
      // Switch to the Chat tab before loading the room so the conversation
      // is visible even when the launcher was tapped from the floating dock.
      showChatroomView();
      await enterRoom(target.id, target.room_code, target.room_name);
      showChatroomView();
    } catch (error) {
      console.error("Could not open chatroom from floating chathead:", error);
      status(error.message || "Couldn't open chatroom.", true);
    }
  }


  // Route one-to-one inbox taps at the document level before any nested
  // inbox/list handlers can swallow them. This also works after the list is
  // replaced by a fresh render.
  if (!document.documentElement.dataset.btDirectMessageTapDelegate) {
    document.documentElement.dataset.btDirectMessageTapDelegate = "1";
    document.addEventListener("click", async event => {
      const target = event.target instanceof Element ? event.target : event.target?.parentElement;
      const row = target?.closest('#btDmList button[data-dm-conversation]');
      if (!row || !document.getElementById("btDmList")?.contains(row)) return;
      const conversationId = String(row.dataset.dmConversation || "");
      if (!conversationId || row.dataset.btOpeningDm === "1") return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      row.dataset.btOpeningDm = "1";
      status("Opening private chat…");
      try {
        await openDmConversation(conversationId);
        status("Private chat opened.");
      } catch (error) {
        console.error("[BT DM TAP] Could not open private conversation:", error);
        const messages = $("btDmMessages");
        const win = $("btDmWindow");
        if (messages) messages.textContent = error?.message || "Could not open this conversation.";
        if (win) win.hidden = false;
        status(error?.message || "Could not open private chat.", true);
      } finally {
        delete row.dataset.btOpeningDm;
      }
    }, true);
  }

  // Capture room-opening taps at the document level. This survives inbox
  // rerenders and prevents Android touch/click bubbling quirks from silently
  // swallowing either the inbox row or its floating room bubble.
  if (!document.documentElement.dataset.btRoomTapDelegate) {
    document.documentElement.dataset.btRoomTapDelegate = "1";
    document.addEventListener("click", event => {
      const target = event.target instanceof Element ? event.target : event.target?.parentElement;
      const roomRow = target?.closest("[data-dm-room]");
      const roomHead = target?.closest("[data-dm-room-head]");
      const control = roomRow || roomHead;
      if (!control) return;
      if (Number(control.dataset.btSuppressClickUntil || 0) > Date.now()) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation?.();
        return;
      }
      const roomId = String(control.dataset.dmRoom || control.dataset.dmRoomHead || "");
      if (!roomId) return;
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
      if (control.dataset.btOpeningRoom === "1") return;
      control.dataset.btOpeningRoom = "1";
      status("Opening chatroom…");
      Promise.resolve(openRoomChathead(roomId))
        .catch(error => {
          console.error("Room tap could not open chatroom:", error);
          status(error?.message || "Couldn't open chatroom.", true);
        })
        .finally(() => { delete control.dataset.btOpeningRoom; });
    }, true);
  }

  const dmIndividualHeadPositionsKey = "bt_dm_individual_head_positions_v1";
  function readDmIndividualHeadPositions() {
    try {
      const value = JSON.parse(localStorage.getItem(dmIndividualHeadPositionsKey) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (_) { return {}; }
  }
  function saveDmIndividualHeadPosition(key, x, y) {
    try {
      const positions = readDmIndividualHeadPositions();
      positions[key] = { x, y };
      localStorage.setItem(dmIndividualHeadPositionsKey, JSON.stringify(positions));
    } catch (error) {
      console.warn("[BT DM] Could not save individual chathead position:", error);
    }
  }
  function placeIndividualDmHead(button, key, index) {
    const saved = readDmIndividualHeadPositions()[key];
    const size = window.innerWidth <= 600 ? 50 : 54;
    const tabletRow = window.matchMedia?.("(min-width: 601px) and (max-width: 1180px) and (pointer: coarse)").matches;
    const defaultX = tabletRow
      ? window.innerWidth - 76 - index * (size + 12)
      : window.innerWidth - size - 14;
    const defaultY = tabletRow
      ? window.innerHeight - size - 28
      : window.innerHeight - size - 28 - index * (size + 10);
    const maxX = Math.max(8, window.innerWidth - size - 8);
    const maxY = Math.max(8, window.innerHeight - size - 8);
    const x = Math.max(8, Math.min(Number.isFinite(saved?.x) ? saved.x : defaultX, maxX));
    const y = Math.max(8, Math.min(Number.isFinite(saved?.y) ? saved.y : defaultY, maxY));
    button.style.setProperty("position", "fixed", "important");
    button.style.setProperty("left", x + "px", "important");
    button.style.setProperty("top", y + "px", "important");
    button.style.setProperty("right", "auto", "important");
    button.style.setProperty("bottom", "auto", "important");
    button.style.setProperty("z-index", String(2147483645 + Math.min(index, 2)), "important");
    button.style.setProperty("touch-action", "none", "important");
    button.style.setProperty("cursor", "grab", "important");
    button.dataset.btHeadPositionKey = key;
    if (button.dataset.btIndividualDragReady) return;
    button.dataset.btIndividualDragReady = "1";
    let drag = null;
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0 || event.isPrimary === false) return;
      const rect = button.getBoundingClientRect();
      drag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
        left: rect.left, top: rect.top, moved: false };
      try { button.setPointerCapture(event.pointerId); } catch (_) {}
    });
    button.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 7) return;
      drag.moved = true;
      const rect = button.getBoundingClientRect();
      const maxX = Math.max(8, window.innerWidth - rect.width - 8);
      const maxY = Math.max(8, window.innerHeight - rect.height - 8);
      const x = Math.max(8, Math.min(drag.left + dx, maxX));
      const y = Math.max(8, Math.min(drag.top + dy, maxY));
      button.style.setProperty("left", x + "px", "important");
      button.style.setProperty("top", y + "px", "important");
      button.style.setProperty("cursor", "grabbing", "important");
      event.preventDefault();
    });
    const finishIndividualHeadDrag = event => {
      if (!drag || (event && event.pointerId !== drag.pointerId)) return;
      const moved = drag.moved;
      drag = null;
      button.style.setProperty("cursor", "grab", "important");
      if (moved) {
        const rect = button.getBoundingClientRect();
        saveDmIndividualHeadPosition(key, rect.left, rect.top);
        button.dataset.btSuppressClickUntil = String(Date.now() + 450);
        event?.preventDefault?.();
      }
    };
    button.addEventListener("pointerup", finishIndividualHeadDrag);
    button.addEventListener("pointercancel", finishIndividualHeadDrag);
  }

  function renderDmHeads(hasNew=false) {
    const box=$("btDmHeads"); if(!box) return;
    box.innerHTML="";
    let individualHeadIndex = 0;
    for(const [id,peer] of dmHeads) {
      const button=document.createElement("button");
      button.type="button"; button.className="bt-dm-headbubble";
      button.title=peer.profile.display_name||"Private chat";
      button.setAttribute("aria-label","Open chat with "+(peer.profile.display_name||"member"));
      if (peer.profile.photo_url) {
        const image = document.createElement("img");
        image.src = peer.profile.photo_url;
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        image.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:50%";
        button.appendChild(image);
      } else {
        button.textContent = peer.profile.avatar||"💜";
      }
      if (dmUnreadConversations.has(id)) {
        const dot=document.createElement("small");
        const unreadCount = dmUnreadCounts.get(id) || 1;
        dot.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
        button.appendChild(dot);
      }
      button.onclick=()=> {
        if (Number(button.dataset.btSuppressClickUntil || 0) > Date.now()) return;
        openDmConversation(id);
      };
      placeIndividualDmHead(button, "dm:" + id, individualHeadIndex++);
      box.appendChild(button);
    }
    // Room heads appear while joined chatrooms have unread messages.
    for (const room of joinedRooms) {
      const roomId = String(room.id);
      const unreadCount = roomUnreadCounts.get(roomId) || 0;
      if (!unreadCount) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bt-dm-headbubble";
      button.textContent = "👥";
      button.title = (room.room_name || "Chatroom") + " · " + unreadCount + " unread";
      button.setAttribute("aria-label", "Open chatroom " + (room.room_name || "Chatroom") + ", " + unreadCount + " unread messages");
      button.dataset.dmRoomHead = roomId;
      const dot = document.createElement("small");
      dot.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
      button.appendChild(dot);
      button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        if (Number(button.dataset.btSuppressClickUntil || 0) > Date.now()) return;
        openRoomChathead(roomId);
      });
      button.style.pointerEvents = "auto";
      placeIndividualDmHead(button, "room:" + roomId, individualHeadIndex++);
      box.appendChild(button);
    }
    const unread=$("btDmUnread");
    if(unread) {
      const count=[...dmUnreadCounts.values()].reduce((sum,value)=>sum+value,0);
      unread.hidden=!count; unread.textContent=count>99?"99+":String(count);
    }
  }

  document.addEventListener("bt:send-sticker", async event => {
    const stickerId = String(event.detail?.id || "");
    const target = String(event.detail?.target || "");
    try {
      if (target === "dm" && dmActiveConversation) await sendStickerToDm(stickerId);
      else if (target === "room" && currentRoom) await sendStickerToRoom(stickerId);
      else status("Magbukas muna ng DM o Chatroom para makapagpadala ng sticker.", true);
    } catch (error) {
      console.warn("Sticker could not be sent:", error);
      status(error.message || "Hindi naipadala ang sticker.", true);
    }
  });

  document.addEventListener("bt:send-meme", async event => {
    const memeId = String(event.detail?.id || "");
    const target = String(event.detail?.target || "");
    try {
      if (target === "dm" && dmActiveConversation) await sendMemeToDm(memeId);
      else if (target === "room" && currentRoom) await sendMemeToRoom(memeId);
      else status("Magbukas muna ng DM o Chatroom para makapagpadala ng meme.", true);
    } catch (error) {
      console.warn("Meme could not be sent:", error);
      status(error.message || "Hindi naipadala ang meme.", true);
    }
  });

  document.addEventListener("bt:send-meme-upload", async event => {
    const file = event.detail?.file;
    const target = String(event.detail?.target || "");
    try {
      if (!file || !file.type?.startsWith("image/")) throw new Error("Please choose a valid meme image.");
      if (file.size > 5 * 1024 * 1024) throw new Error("Meme images must be 5 MB or smaller.");
      if (target === "dm" && dmActiveConversation) await uploadDmMedia(file, "photo");
      else if (target === "room" && currentRoom) await sendPhoto(file);
      else throw new Error("Open a DM or Chatroom first.");
      status("Meme photo sent to the chat.");
    } catch (error) {
      console.warn("Meme photo could not be sent:", error);
      status(error.message || "Meme photo could not be sent.", true);
    }
  });

  // Make message action buttons distinct and readable in every personal theme.
  const chatActionContrastStyle = document.createElement("style");
  chatActionContrastStyle.textContent = `
    #onlineTambayan[data-chat-theme] .online-message-actions .online-reply-button {
      color: var(--chat-personal-fg) !important;
      -webkit-text-fill-color: var(--chat-personal-fg) !important;
      background: color-mix(in srgb,var(--chat-personal-fg) 10%,var(--chat-personal-bubble)) !important;
      border: 1px solid color-mix(in srgb,var(--chat-personal-fg) 38%,transparent) !important;
      opacity: 1 !important;
      font-weight: 800 !important;
      text-shadow: none !important;
    }
    #onlineTambayan[data-chat-theme] .online-message-actions .online-delete-photo-button {
      color: #87364d !important;
      -webkit-text-fill-color: #87364d !important;
      background: #ffe2e9 !important;
      border: 1px solid #d98da2 !important;
      opacity: 1 !important;
      font-weight: 800 !important;
      text-shadow: none !important;
    }
    #onlineTambayan[data-chat-theme="midnight"] .online-message-actions .online-delete-photo-button {
      color: #ffe5ed !important;
      -webkit-text-fill-color: #ffe5ed !important;
      background: #713b55 !important;
      border-color: #d99ab2 !important;
    }
    #onlineTambayan[data-chat-theme] .online-message-actions button:focus-visible {
      outline: 2px solid var(--chat-personal-fg) !important;
      outline-offset: 2px !important;
    }
  `;
  document.head.appendChild(chatActionContrastStyle);


  // CONSISTENT MESSAGE ACTION DESIGN — Edit, Reply, and React.
  // Keep the three actions visually aligned in chatroom messages on every screen.
  const messageActionConsistencyStyle = document.createElement("style");
  messageActionConsistencyStyle.textContent = `
    #onlineTambayan .online-message-actions .online-edit-button,
    #onlineTambayan .online-message-actions .online-reply-button,
    #onlineTambayan .online-message-actions .online-react-button {
      display: inline-flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 5px !important;
      min-width: 0 !important;
      min-height: 34px !important;
      height: 34px !important;
      margin: 0 !important;
      padding: 6px 11px !important;
      border: 1px solid rgba(205,181,255,.30) !important;
      border-radius: 10px !important;
      background: rgba(169,139,255,.13) !important;
      color: #eee4ff !important;
      -webkit-text-fill-color: #eee4ff !important;
      box-shadow: none !important;
      font-family: inherit !important;
      font-size: 12px !important;
      font-weight: 700 !important;
      line-height: 1.2 !important;
      letter-spacing: .01em !important;
      white-space: nowrap !important;
      opacity: 1 !important;
      text-shadow: none !important;
      transition: background .16s ease, border-color .16s ease, transform .16s ease !important;
    }
    #onlineTambayan .online-message-actions .online-edit-button:hover,
    #onlineTambayan .online-message-actions .online-reply-button:hover,
    #onlineTambayan .online-message-actions .online-react-button:hover,
    #onlineTambayan .online-message-actions .online-edit-button:focus-visible,
    #onlineTambayan .online-message-actions .online-reply-button:focus-visible,
    #onlineTambayan .online-message-actions .online-react-button:focus-visible {
      background: rgba(169,139,255,.25) !important;
      border-color: rgba(220,195,255,.58) !important;
      color: #fff !important;
      -webkit-text-fill-color: #fff !important;
      outline: none !important;
    }
    #onlineTambayan .online-message-actions .online-edit-button:active,
    #onlineTambayan .online-message-actions .online-reply-button:active,
    #onlineTambayan .online-message-actions .online-react-button:active {
      transform: scale(.97) !important;
    }
    @media (max-width: 420px) {
      #onlineTambayan .online-message-actions {
        gap: 6px !important;
      }
      #onlineTambayan .online-message-actions .online-edit-button,
      #onlineTambayan .online-message-actions .online-reply-button,
      #onlineTambayan .online-message-actions .online-react-button {
        min-height: 32px !important;
        height: 32px !important;
        padding: 5px 9px !important;
        font-size: 11px !important;
      }
    }
  `;
  document.head.appendChild(messageActionConsistencyStyle);

})();