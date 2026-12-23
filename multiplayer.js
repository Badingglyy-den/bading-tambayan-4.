
(() => {
  "use strict";

  // Shared DM state is initialized before startup/auth callbacks can reach it.
  // These are var declarations intentionally: startup functions are defined and
  // sometimes invoked above the DM UI section, so let/const would create TDZ errors.
  var dmLoadVersion = 0;
  var dmConversationsLoadPromise = null;
  var dmConversations = new Map();
  var dmChannel = null;
  var dmRealtimeState = "CLOSED";
  var roomRealtimeState = "CLOSED";
  var chatRecoveryTimer = null;
  var chatRecoveryBusy = false;
  var dmActiveConversation = null;
  var dmActivePeer = null;
  var dmSelfMainProfile = null;
  var dmSelfMainProfilePromise = null;
  var dmHeads = new Map();
  var dmClosedHeads = new Set();
  var dmOpenVersion = 0;
  var dmUnreadConversations = new Set();
  var dmUnreadCounts = new Map();
  var dmLatestMessages = new Map();
  var dmReplyTo = null;
  var dmVoiceRecorder = null;
  var dmVoiceStream = null;
  var dmVoiceChunks = [];
  var dmVoicePreviewBlob = null;
  var dmVoicePreviewUrl = null;
  var dmPeerLastReadAt = null;
  var dmSeenPollTimer = null;
  var dmTypingChannel = null;
  var dmTypingConversation = null;
  var dmTypingIdleTimer = null;
  var dmTypingHideTimer = null;
  var dmTypingActive = false;
  var dmTypingLastSentAt = 0;
  // Keep private signed media URLs stable within this tab so the browser can
  // reuse its HTTP cache when the same conversation is reopened.
  var signedMediaUrlCache = new Map();
  var signedMediaUrlCacheUserId = null;

  // iOS/iPadOS can offer Camera and Photo Library from one native photo picker.
  // Keep the dedicated Camera shortcut on Android and other platforms.
  const isAppleTouchDevice = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isAppleTouchDevice) document.documentElement.classList.add("bt-ios-camera-picker");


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
          Promise.resolve()
            .then(() => withRoomLoadTimeout(loadDmConversations(), "Private inbox conversations", 15000))
            .then(() => withRoomLoadTimeout(loadDmDirectory(), "Private inbox member directory", 15000))
            .catch(error => {
              console.error("[BT INBOX] Could not load inbox:", error);
              const list = document.getElementById("btDmList");
              if (list) {
                list.innerHTML = '<p class="bt-dm-load-error"></p><button type="button" class="bt-dm-retry">↻ Retry loading inbox</button>';
                list.querySelector(".bt-dm-load-error").textContent = error?.message || "Couldn't load your inbox.";
                list.querySelector(".bt-dm-retry").addEventListener("click", () => {
                  const launcher = document.getElementById("btDmLauncher");
                  launcher?.click();
                  const panel = document.getElementById("btDmPanel");
                  if (panel) panel.hidden = false;
                  loadDmConversations().then(() => loadDmDirectory()).catch(nextError => {
                    const note = list.querySelector(".bt-dm-load-error");
                    if (note) note.textContent = nextError?.message || "Couldn't load your inbox.";
                  });
                }, { once:true });
              }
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
    /* iOS uses the native Photo picker for both library selection and camera capture. */
    html.bt-ios-camera-picker #onlineTambayan label[for="onlineCameraInput"],
    html.bt-ios-camera-picker label[for="btDmCamera"] {
      display: none !important;
    }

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
    /* Room entry cards stay full-width stacked on narrow screens. */
    @media (max-width: 640px) {
      #onlineTambayan .online-panel { display:block!important; }
      #onlineTambayan .online-room-entry-grid {
        display:grid!important;
        grid-template-columns:minmax(0,1fr)!important;
        width:100%!important;
      }
      #onlineTambayan .online-room-entry-grid > .online-entry-card {
        width:100%!important; min-width:0!important; box-sizing:border-box!important;
      }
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

  // Joined rooms live only in Public Tambayan → Room Inbox.
  // The obsolete main-Chatroom directory is removed from the DOM at layout
  // setup; this renderer also removes it defensively if any legacy script
  // recreates it later. Room Inbox renders directly from joinedRooms.
  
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
        <p class="eyebrow">PUBLIC TAMBAYAN · LIVE CHATROOMS</p>
        <h2>Chatroom</h2>
      </div>
      <span class="section-note">Your shared space to connect</span>
    </div>
    <div class="online-panel">
      <p class="online-muted">Create a private room, share its six-character code, and chat live with friends.</p>
      <div class="online-grid online-room-entry-grid">
        <div class="online-entry-card">
          <h3>✨ Create a room</h3>
          <p class="online-muted">Start a private space and invite your friends.</p>
          <label for="onlineRoomName">Room name</label>
          <input id="onlineRoomName" maxlength="40" placeholder="Give your room a name">
          <button id="onlineCreateRoom">Create private room</button>
        </div>
        <div class="online-entry-card">
          <h3>🔑 Join with a code</h3>
          <p class="online-muted">Enter the six-character code shared by a friend.</p>
          <label for="onlineJoinCode">Room code</label>
          <input id="onlineJoinCode" maxlength="6" placeholder="Six-character code">
          <button id="onlineJoinRoom">Join room</button>
        </div>
      </div>
      <div class="online-box online-profile-box">
        <h3>🪩 Your social profile</h3>
        <p class="online-muted">Your Public Tambayan nickname and avatar appear here when you've joined the community. Changes are shared with chat and private messages.</p>
        <label for="onlineName">Social nickname</label>
        <input id="onlineName" maxlength="24" placeholder="Your social nickname">
        <label for="onlineAvatar">Social avatar (emoji)</label>
        <input id="onlineAvatar" maxlength="8" value="💜">
        <button id="onlineSaveProfile">Save profile</button>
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
      <p class="online-status" id="onlineStatus" role="status" aria-live="polite">Connecting to chatrooms…</p>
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
            <button type="button" data-open-media-album="room" title="Open shared media album">▦ Media</button><button type="button" id="onlineLeaveRoom" aria-label="Back to Chatroom" title="Back to Chatroom">Back to Chatroom</button>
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
  <label for="onlinePhotoInput" class="online-photo-button" title="Choose a photo from gallery">🖼️</label>
  <input id="onlinePhotoInput" type="file" accept="image/*" hidden>
  <label for="onlineCameraInput" class="online-photo-button online-camera-button" title="Take a photo">📷</label>
  <input id="onlineCameraInput" type="file" accept="image/*" capture="environment" hidden>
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

  // Public Tambayan is the only home for the chatroom system.
  // The two feature scripts may initialize in either order, so keep the
  // section parked temporarily and move it as soon as the Chatroom mount exists.
  const mountChatroomInsidePublicTambayan = () => {
    const mount = document.getElementById("communityChatroomMount");
    if (!mount) return false;
    if (section.parentElement !== mount) mount.appendChild(section);
    section.classList.add("bt-community-chatroom-embedded");
    return true;
  };
  const loungeAnchor = document.querySelector(".hangout-layout");
  if (!mountChatroomInsidePublicTambayan()) {
    if (loungeAnchor) loungeAnchor.appendChild(section);
    else document.querySelector("main")?.appendChild(section);
    const chatroomMountObserver = new MutationObserver(() => {
      if (mountChatroomInsidePublicTambayan()) chatroomMountObserver.disconnect();
    });
    chatroomMountObserver.observe(document.documentElement, {childList:true,subtree:true});
    // Catch a mount inserted between the first check and observer setup.
    mountChatroomInsidePublicTambayan();
  }

  const $ = id => document.getElementById(id);

  // Tambayan Lounge: turn the account/profile/room areas into four simple views.
  const onlinePanel = section.querySelector(".online-panel");
  const originalGrid = onlinePanel?.querySelector(".online-grid");
  // The profile editor is a separate panel after the room-entry grid.
  // Keep both Create Room and Join with a Code cards together in the Chat Room view.
  const profileCard = onlinePanel?.querySelector(".online-profile-box");
  const createRoomCard = originalGrid;
  const accountCard = section.querySelector("#onlineAccountBox");
  const statusLine = section.querySelector("#onlineStatus");
  const notificationArea = section.querySelector(".online-notification-settings");
  const roomsCard = section.querySelector("#onlineMyRoomsBox");
  const activeRoom = section.querySelector("#onlineRoom");

  if (onlinePanel && originalGrid && profileCard && createRoomCard && accountCard && roomsCard && activeRoom) {
    const nav = document.createElement("div");
    nav.className = "online-section-nav";
    nav.setAttribute("aria-label", "Chatroom tools");
    nav.innerHTML = `
      <button type="button" data-online-view="account">💜 Tambayan Account</button>
      <button type="button" data-online-view="chat" class="active" aria-pressed="true">💬 Chat Room</button>
    `;

    const views = {};
    for (const [key, label] of [["account","Tambayan Account"],["chat","Chat Room"]]) {
      const view = document.createElement("div");
      view.className = "online-section-view";
      view.dataset.onlinePanel = key;
      view.setAttribute("aria-label", label);
      views[key] = view;
    }

    profileCard.classList.add("online-box");
    createRoomCard.classList.add("online-box");
    views.account.appendChild(accountCard);
    // Keep legacy profile fields in the DOM for compatibility with old sessions,
    // but never expose a second profile editor inside Online Tambayan.
    const legacyProfileFields = document.createElement("div");
    legacyProfileFields.hidden = true;
    legacyProfileFields.setAttribute("aria-hidden", "true");
    legacyProfileFields.id = "onlineLegacyProfileFields";
    legacyProfileFields.appendChild(profileCard);
    onlinePanel.appendChild(legacyProfileFields);
    // Keep Create Room and Join Room visible on the main Chat Room screen.
    // They should not be hidden behind a secondary tab.
    createRoomCard.classList.add("online-chatroom-create-join");
    views.chat.appendChild(createRoomCard);
    if (statusLine) views.chat.appendChild(statusLine);
    if (notificationArea) views.chat.appendChild(notificationArea);
    // Joined rooms are rendered only by the dedicated Room Inbox.
    // Remove the obsolete legacy directory completely so no later layout rule,
    // view switch, or browser restoration can make a second copy visible.
    // renderRoomList() safely becomes a no-op when its legacy node is absent;
    // the Inbox reads joinedRooms directly and is unaffected.
    roomsCard.remove();
    views.chat.appendChild(activeRoom);

    // Keep the grid attached to views.chat. Removing it here detached the
    // Create/Join controls before the Public Tambayan mount helper could move them.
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

  // Always mount the original Create/Join grid in Public Tambayan, even if an
  // unrelated legacy account panel is missing and the optional view setup skips.
  const ensurePublicRoomEntryGrid = () => {
    const mount = document.getElementById("communityChatroomMount");
    const roomEntryGrid = section.querySelector(".online-room-entry-grid");
    if (!mount || !roomEntryGrid) return false;
    roomEntryGrid.classList.add("bt-public-room-tools");
    if (roomEntryGrid.parentElement !== mount) mount.appendChild(roomEntryGrid);
    return true;
  };
  if (!ensurePublicRoomEntryGrid()) {
    const publicRoomEntryObserver = new MutationObserver(() => {
      if (ensurePublicRoomEntryGrid()) publicRoomEntryObserver.disconnect();
    });
    publicRoomEntryObserver.observe(document.documentElement, {childList:true,subtree:true});
    if (ensurePublicRoomEntryGrid()) publicRoomEntryObserver.disconnect();
  }

  if (!document.getElementById("bt-public-room-tools-style")) {
    const publicRoomToolsStyle = document.createElement("style");
    publicRoomToolsStyle.id = "bt-public-room-tools-style";
    publicRoomToolsStyle.textContent = `
      #publicCommunity #communityChatroomMount .bt-public-room-tools {
        display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));
        gap:12px;width:100%;margin:12px 0 18px;padding:0;
      }
      #publicCommunity #communityChatroomMount .bt-public-room-tools>.online-entry-card {
        display:flex;flex-direction:column;align-items:stretch;min-width:0;
        box-sizing:border-box;padding:17px;border:1px solid rgba(190,155,235,.22);
        border-radius:16px;background:var(--panel,rgba(255,255,255,.045));
      }
      #publicCommunity #communityChatroomMount .bt-public-room-tools h3 {
        margin:0 0 8px;color:var(--text,#fff);font-size:15px;
      }
      #publicCommunity #communityChatroomMount .bt-public-room-tools p {
        color:var(--muted,#b9aecb);font-size:12px;line-height:1.5;
      }
      #publicCommunity #communityChatroomMount .bt-public-room-tools label {
        display:block;margin:10px 0 5px;color:var(--text,#fff);font-size:12px;font-weight:700;
      }
      #publicCommunity #communityChatroomMount .bt-public-room-tools input {
        width:100%;min-width:0;box-sizing:border-box;padding:12px;border-radius:11px;
        border:1px solid var(--line,rgba(190,160,255,.3));
        background:var(--bg,rgba(255,255,255,.07));color:var(--text,#fff);
      }
      #publicCommunity #communityChatroomMount .bt-public-room-tools button {
        width:100%;min-height:42px;margin-top:10px;padding:10px 12px;border:0;
        border-radius:11px;background:var(--accent,#9b78d0);color:#fff;
        font:inherit;font-size:12px;font-weight:800;cursor:pointer;
      }
      @media(max-width:640px) {
        #publicCommunity #communityChatroomMount .bt-public-room-tools {
          grid-template-columns:minmax(0,1fr);
        }
      }
    `;
    document.head.appendChild(publicRoomToolsStyle);
  }


  // Focused chatroom window: move secondary room actions into one compact menu.
  const btFocusedRoomActions = section.querySelector(".online-room-actions");
  const btFocusedMembersBox = section.querySelector("#onlineMembers")?.closest(".online-box");
  if (btFocusedRoomActions && !btFocusedRoomActions.querySelector(".bt-room-options")) {
    const btFocusedLeave = btFocusedRoomActions.querySelector("#onlineLeaveMembership");
    const btFocusedMenu = document.createElement("details");
    btFocusedMenu.className = "bt-room-options";
    btFocusedMenu.innerHTML = '<summary aria-label="More room tools" title="More room tools">⋯</summary><div class="bt-room-options-panel"><p class="bt-room-options-label">ROOM TOOLS</p></div>';
    const btFocusedMenuPanel = btFocusedMenu.querySelector(".bt-room-options-panel");
    // Keep the shared social-profile editor out of Room Inbox and place it
    // inside the room's settings menu, where profile settings belong.
    const btSocialProfileBox = section.querySelector(".online-profile-box");
    if (btSocialProfileBox) {
      const btProfileSettings = document.createElement("details");
      btProfileSettings.className = "bt-room-profile-settings";
      btProfileSettings.innerHTML = "<summary>🪩 Your social profile</summary>";
      btProfileSettings.appendChild(btSocialProfileBox);
      btFocusedMenuPanel.appendChild(btProfileSettings);
    }
    if (btFocusedMembersBox) {
      const btFocusedMembersDetails = document.createElement("details");
      btFocusedMembersDetails.className = "bt-room-members-options";
      btFocusedMembersDetails.innerHTML = "<summary>🟢 Online members</summary>";
      btFocusedMembersDetails.appendChild(btFocusedMembersBox);
      btFocusedMenuPanel.appendChild(btFocusedMembersDetails);
    }
    if (btFocusedLeave) btFocusedMenuPanel.appendChild(btFocusedLeave);
    btFocusedRoomActions.appendChild(btFocusedMenu);
  }

  const btFocusedRoomStyle = document.createElement("style");
  btFocusedRoomStyle.textContent = `
    #onlineTambayan.bt-room-open {
      position:fixed!important; inset:0!important; z-index:99990!important;
      width:100vw!important; height:100dvh!important; max-width:none!important;
      margin:0!important; padding:env(safe-area-inset-top) 12px env(safe-area-inset-bottom)!important;
      box-sizing:border-box!important; overflow:hidden!important; background:#171126!important;
    }
    #onlineTambayan.bt-room-open .online-panel {
      display:flex!important; flex-direction:column!important; gap:0!important;
      width:100%!important; height:100%!important; min-height:0!important;
      max-height:100%!important; margin:0!important; padding:0!important;
      border:0!important; border-radius:0!important; box-shadow:none!important;
      overflow:hidden!important; background:linear-gradient(145deg,#211735,#171126)!important;
    }
    #onlineTambayan.bt-room-open .section-heading,
    #onlineTambayan.bt-room-open .online-section-nav,
    #onlineTambayan.bt-room-open .online-chatroom-create-join,
    #onlineTambayan.bt-room-open .online-section-view:not([data-online-panel="chat"]) { display:none!important; }
    #onlineTambayan.bt-room-open .online-section-view[data-online-panel="chat"] {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      min-height:0!important; width:100%!important; margin:0!important; overflow:hidden!important;
    }
    #onlineTambayan.bt-room-open #onlineStatus,
    #onlineTambayan.bt-room-open .online-notification-settings,
    #onlineTambayan.bt-room-open #onlineMyRoomsBox { display:none!important; }
    #onlineTambayan.bt-room-open #onlineRoom {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      min-height:0!important; height:100%!important; margin:0!important; padding:0!important;
      border:0!important; overflow:hidden!important;
    }
    #onlineTambayan.bt-room-open .online-room-top {
      flex:0 0 auto!important; min-height:64px!important; align-items:center!important;
      gap:10px!important; padding:10px 2px 13px!important;
      border-bottom:1px solid rgba(194,158,255,.2)!important;
    }
    #onlineTambayan.bt-room-open .online-room-top > div:first-child { min-width:0; flex:1 1 auto; }
    #onlineTambayan.bt-room-open .online-room-top > div:first-child > p,
    #onlineTambayan.bt-room-open #onlineRoomCode { display:none!important; }
    #onlineTambayan.bt-room-open #onlineRoomTitle {
      margin:0!important; font-size:18px!important; line-height:1.25!important; overflow-wrap:anywhere;
    }
    #onlineTambayan.bt-room-open .online-room-actions {
      display:flex!important; flex:0 0 auto!important; align-items:center!important;
      flex-wrap:nowrap!important; gap:7px!important; position:relative!important;
    }
    #onlineTambayan.bt-room-open #onlineLeaveRoom {
      min-height:40px!important; width:42px!important; padding:7px!important;
      margin:0!important; font-size:0!important; border-radius:12px!important;
    }
    #onlineTambayan.bt-room-open #onlineLeaveRoom {
      display:grid!important; place-items:center!important; min-width:42px!important;
      width:42px!important; height:42px!important; min-height:42px!important;
      padding:0!important; border:1px solid rgba(194,158,255,.28)!important;
      border-radius:12px!important; background:rgba(255,255,255,.08)!important;
      color:#fff!important; font-size:26px!important; line-height:1!important;
    }
    #onlineTambayan.bt-room-open #onlineLeaveRoom::after { content:none!important; }
    #onlineTambayan.bt-room-open .bt-room-options { position:relative!important; }
    #onlineTambayan.bt-room-open .bt-room-options > summary {
      list-style:none!important; display:grid!important; place-items:center!important;
      width:42px!important; height:42px!important; padding:0!important; margin:0!important;
      border:1px solid rgba(194,158,255,.28)!important; border-radius:12px!important;
      background:rgba(169,139,255,.13)!important; color:#f3eaff!important;
      font-size:25px!important; line-height:1!important; cursor:pointer!important;
    }
    #onlineTambayan.bt-room-open .bt-room-options > summary::-webkit-details-marker { display:none; }
    #onlineTambayan.bt-room-open .bt-room-options-panel {
      position:absolute!important; z-index:20!important; top:calc(100% + 9px)!important; right:0!important;
      width:min(270px,calc(100vw - 34px))!important; max-height:min(65dvh,460px)!important;
      overflow:auto!important; padding:12px!important; border:1px solid rgba(194,158,255,.3)!important;
      border-radius:16px!important; background:#211735!important; box-shadow:0 16px 42px #0009!important;
    }
    #onlineTambayan.bt-room-open .bt-room-options-label {
      margin:2px 5px 8px!important; color:#cbb9e9!important;
      font-size:10px!important; font-weight:800!important; letter-spacing:1.2px!important;
    }
    #onlineTambayan.bt-room-open .bt-room-options-panel > button {
      display:flex!important; width:100%!important; justify-content:flex-start!important;
      margin:5px 0!important; text-align:left!important;
    }
    #onlineTambayan.bt-room-open .bt-room-members-options > summary {
      padding:11px 9px!important; border-radius:10px!important; color:#f1eaff!important;
      cursor:pointer!important; font-size:13px!important;
    }
    #onlineTambayan.bt-room-open .bt-room-members-options .online-box {
      display:block!important; margin:5px 0!important; padding:8px!important;
      border:0!important; background:transparent!important;
    }
    #onlineTambayan.bt-room-open .bt-room-members-options .online-box h3 { display:none!important; }
    #onlineTambayan.bt-room-open .online-columns {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      min-height:0!important; margin:10px 0 0!important; gap:0!important; overflow:hidden!important;
    }
    #onlineTambayan.bt-room-open .online-columns > .online-box:first-child {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      min-height:0!important; width:100%!important; margin:0!important; padding:10px!important;
      border:1px solid rgba(194,158,255,.13)!important; border-radius:16px!important;
      overflow:hidden!important; background:rgba(9,6,19,.28)!important;
    }
    #onlineTambayan.bt-room-open .online-columns > .online-box:first-child > h3 { display:none!important; }
    #onlineTambayan.bt-room-open .online-messages {
      display:flex!important; flex:1 1 auto!important; min-height:0!important;
      height:auto!important; max-height:none!important; overflow-y:auto!important; overscroll-behavior:contain!important;
      padding:12px 4px!important;
    }
    #onlineTambayan.bt-room-open .online-compose {
      flex:0 0 auto!important; margin:9px 0 0!important; padding-top:9px!important;
      border-top:1px solid rgba(194,158,255,.14)!important;
    }
    #onlineTambayan.bt-room-open .online-reactions {
      flex:0 0 auto!important; max-height:48px!important; overflow-x:auto!important;
      overflow-y:hidden!important; white-space:nowrap!important; padding:4px 0 0!important;
    }
    #onlineTambayan.bt-room-open .online-reactions button { min-width:38px!important; }
    #onlineTambayan.bt-room-open .online-typing { flex:0 0 auto!important; }
    #onlineTambayan.bt-room-open .online-compose {
      position:relative!important; display:flex!important; align-items:center!important;
      gap:7px!important; padding:8px!important; border:1px solid rgba(194,158,255,.2)!important;
      border-radius:17px!important; background:rgba(255,255,255,.045)!important;
    }
    #onlineTambayan.bt-room-open .online-compose input#onlineMessageInput {
      flex:1 1 auto!important; min-width:0!important; min-height:44px!important;
      padding:10px 12px!important; border:0!important; background:transparent!important;
      box-shadow:none!important;
    }
    #onlineTambayan.bt-room-open .online-room-tools-toggle,
    #onlineTambayan.bt-room-open .online-room-emoji-toggle {
      flex:0 0 40px!important; width:40px!important; min-width:40px!important;
      height:40px!important; min-height:40px!important; margin:0!important; padding:0!important;
      border:1px solid rgba(194,158,255,.22)!important; border-radius:12px!important;
      background:rgba(169,139,255,.13)!important; color:#f3eaff!important; font-size:20px!important;
    }
    #onlineTambayan.bt-room-open .online-room-tools-menu {
      position:absolute!important; z-index:25!important; left:7px!important;
      bottom:calc(100% + 9px)!important; display:flex!important; gap:8px!important;
      padding:9px!important; border:1px solid rgba(194,158,255,.28)!important;
      border-radius:14px!important; background:#211735!important; box-shadow:0 12px 32px #0008!important;
    }
    #onlineTambayan.bt-room-open .online-room-tools-menu[hidden] { display:none!important; }
    #onlineTambayan.bt-room-open .online-room-tools-menu label {
      display:grid!important; place-items:center!important; width:42px!important; height:42px!important;
      margin:0!important; padding:0!important; border-radius:11px!important;
    }
    #onlineTambayan.bt-room-open .online-reactions[hidden] { display:none!important; }
    #onlineTambayan.bt-room-open .online-reactions:not([hidden]) {
      flex:0 0 auto!important; max-height:100px!important; overflow:auto!important;
      display:flex!important; flex-wrap:wrap!important; padding:8px!important;
      border:1px solid rgba(194,158,255,.16)!important; border-radius:13px!important;
      background:rgba(9,6,19,.4)!important;
    }
    #onlineTambayan.bt-room-open .online-room-actions #onlineChatThemeToggle {
      display:flex!important; width:100%!important; justify-content:flex-start!important;
      margin:5px 0!important; text-align:left!important;
    }
    /* Match the maximized DM: the conversation owns the entire viewport. */
    #onlineTambayan.bt-room-open {
      display:flex!important; align-items:stretch!important; justify-content:stretch!important;
      padding:0!important; margin:0!important;
    }
    #onlineTambayan.bt-room-open .online-panel {
      width:100%!important; max-width:none!important; height:100%!important;
      min-height:0!important; margin:0!important; padding:0!important;
    }
    #onlineTambayan.bt-room-open .online-section-view[data-online-panel="chat"] {
      flex:1 1 0!important; min-height:0!important;
    }
    #onlineTambayan.bt-room-open #onlineRoom {
      flex:1 1 0!important; min-height:0!important; height:100%!important;
    }
    #onlineTambayan.bt-room-open .online-columns {
      display:flex!important; flex:1 1 0!important; flex-direction:column!important;
      min-height:0!important; height:auto!important; margin:0!important;
      overflow:hidden!important;
    }
    #onlineTambayan.bt-room-open .online-columns > .online-box:first-child {
      display:flex!important; flex:1 1 0!important; flex-direction:column!important;
      min-height:0!important; height:auto!important; overflow:hidden!important;
    }
    #onlineTambayan.bt-room-open .online-columns > .online-box:last-child {
      display:none!important;
    }
    #onlineTambayan.bt-room-open #onlineMessages {
      display:flex!important; flex:1 1 0!important; min-height:0!important;
      height:auto!important; max-height:none!important; overflow-y:auto!important;
    }
    #onlineTambayan.bt-room-open .online-compose .online-photo-button,
    #onlineTambayan.bt-room-open .online-compose #onlineEmojiToggle,
    #onlineTambayan.bt-room-open .online-compose #onlineVoiceRecordButton,
    #onlineTambayan.bt-room-open .online-compose button[type="submit"] {
      display:inline-flex!important; flex:0 0 auto!important; visibility:visible!important;
    }
    #onlineTambayan.bt-room-open .online-compose .online-photo-button {
      width:40px!important; min-width:40px!important; height:40px!important;
      min-height:40px!important; padding:0!important;
    }
    #onlineTambayan.bt-room-open .online-compose #onlineMessageInput {
      flex:1 1 0!important; min-width:0!important;
    }
    #onlineTambayan.bt-room-open .online-room-actions [data-open-media-album="room"] {
      display:inline-flex!important; flex:0 0 auto!important; min-width:74px!important;
      align-items:center!important; justify-content:center!important;
    }
    @media(min-width:760px) {
      #onlineTambayan.bt-room-open .online-room-top { padding:12px 16px 15px!important; }
    }
  `;
  btFocusedRoomStyle.textContent += `
    /* Explicitly size every conversation ancestor inside the app-level overlay. */
    #btRoomConversationLayer #onlineTambayan {
      display:flex!important; flex-direction:column!important; align-items:stretch!important;
      justify-content:flex-start!important; min-height:0!important;
    }
    #btRoomConversationLayer #onlineTambayan > .online-panel {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      width:100%!important; height:100%!important; min-height:0!important; max-height:none!important;
      overflow:hidden!important;
    }
    #btRoomConversationLayer #onlineTambayan > .online-panel > .online-muted:first-child {
      display:none!important;
    }
    #btRoomConversationLayer #onlineTambayan .online-section-view[data-online-panel="chat"]:not([hidden]) {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      width:100%!important; height:100%!important; min-height:0!important; overflow:hidden!important;
    }
    #btRoomConversationLayer #onlineTambayan #onlineRoom {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      width:100%!important; height:100%!important; min-height:0!important; overflow:hidden!important;
    }
    #btRoomConversationLayer #onlineTambayan .online-columns {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      width:100%!important; min-height:0!important; overflow:hidden!important;
    }
    #btRoomConversationLayer #onlineTambayan .online-columns > .online-box:first-child {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      width:100%!important; min-height:0!important; overflow:hidden!important;
    }
    #btRoomConversationLayer #onlineTambayan #onlineMessages {
      display:flex!important; flex:1 1 auto!important; min-height:0!important;
      height:auto!important; max-height:none!important; overflow-y:auto!important;
    }
    #btRoomConversationLayer #onlineTambayan #onlineMessageForm {
      display:flex!important; flex:0 0 auto!important; width:100%!important;
      visibility:visible!important;
    }
  `;
  document.head.appendChild(btFocusedRoomStyle);

  // Build one explicit header stack: navigation row first, room title/tools second.
  // This avoids relying on flex rules across the older, overlapping chatroom styles.
  const roomConversationRoot = section.querySelector("#onlineRoom");
  const roomBackControl = section.querySelector("#onlineLeaveRoom");
  const roomConversationHeader = roomConversationRoot?.querySelector(".online-room-top");
  const roomConversationColumns = roomConversationRoot?.querySelector(".online-columns");
  if (roomConversationRoot && roomBackControl && roomConversationHeader) {
    let roomHeading = roomConversationRoot.querySelector(".bt-room-conversation-heading");
    if (!roomHeading) {
      roomHeading = document.createElement("div");
      roomHeading.className = "bt-room-conversation-heading";
      roomConversationRoot.insertBefore(roomHeading, roomConversationColumns || roomConversationHeader);
    }

    // One authoritative header placement: Back is row one; the room title
    // and its right-side Media/menu actions remain together in row two.
    let navRow = roomHeading.querySelector(".bt-room-nav-row");
    if (!navRow) {
      navRow = document.createElement("div");
      navRow.className = "bt-room-nav-row";
      roomHeading.prepend(navRow);
    }
    if (roomBackControl.parentElement !== navRow) navRow.appendChild(roomBackControl);
    if (roomConversationHeader.parentElement !== roomHeading) roomHeading.appendChild(roomConversationHeader);
    if (roomHeading.parentElement !== roomConversationRoot) {
      roomConversationRoot.insertBefore(roomHeading, roomConversationColumns || roomConversationHeader);
    }

    roomBackControl.textContent = "← Back to Room Inbox";
    roomBackControl.setAttribute("aria-label", "Back to Room Inbox");
    roomBackControl.title = "Back to Room Inbox";
  }

  const roomInboxHeaderStyle = document.createElement("style");
  roomInboxHeaderStyle.textContent = `
    /* Two independent header rows with breathing room between navigation and room identity. */
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom {
      display:flex!important; flex-direction:column!important; min-height:0!important;
      height:100%!important; overflow:hidden!important; gap:0!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom > .bt-room-conversation-heading {
      display:flex!important; flex:0 0 auto!important; flex-direction:column!important;
      width:100%!important; min-width:0!important; margin:0!important; padding:0!important;
      border:0!important; background:transparent!important; gap:0!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-nav-row {
      display:flex!important; flex:0 0 auto!important; align-items:center!important;
      justify-content:flex-start!important; width:100%!important; min-height:58px!important;
      box-sizing:border-box!important; margin:0!important; padding:8px 14px 11px!important;
      border:0!important; border-bottom:1px solid rgba(194,158,255,.24)!important;
      background:transparent!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-nav-row #onlineLeaveRoom {
      display:inline-flex!important; flex:0 0 auto!important; align-items:center!important;
      justify-content:flex-start!important; width:auto!important; min-width:0!important;
      max-width:100%!important; height:38px!important; min-height:38px!important;
      margin:0!important; padding:0 12px!important; border:1px solid rgba(194,158,255,.24)!important;
      border-radius:11px!important; background:rgba(169,139,255,.10)!important;
      color:#eadfff!important; box-shadow:none!important; font-size:13px!important;
      font-weight:700!important; line-height:1!important; white-space:nowrap!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .online-room-top {
      display:flex!important; flex:0 0 auto!important; flex-direction:row!important;
      flex-wrap:nowrap!important; align-items:center!important; justify-content:space-between!important;
      width:100%!important; min-width:0!important; min-height:70px!important;
      box-sizing:border-box!important; margin:0!important; padding:12px 14px!important;
      border:0!important; border-bottom:1px solid rgba(194,158,255,.24)!important;
      border-radius:0!important; background:transparent!important; gap:12px!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .online-room-top > div:first-child {
      display:flex!important; flex:1 1 auto!important; flex-direction:column!important;
      align-items:flex-start!important; justify-content:center!important;
      min-width:0!important; width:auto!important; gap:3px!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom #onlineRoomTitle {
      margin:0!important; max-width:100%!important; font-size:19px!important;
      font-weight:800!important; line-height:1.25!important; overflow-wrap:anywhere!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .online-room-actions {
      display:flex!important; flex:0 0 auto!important; align-items:center!important;
      justify-content:flex-end!important; flex-wrap:nowrap!important; width:auto!important;
      max-width:max-content!important; margin:0 0 0 auto!important; gap:8px!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .online-columns {
      display:flex!important; flex:1 1 0!important; min-height:0!important;
      height:auto!important; margin:0!important; overflow:hidden!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .online-columns > .online-box:first-child {
      flex:1 1 0!important; min-height:0!important; height:100%!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom #onlineMessages {
      flex:1 1 0!important; min-height:0!important; height:auto!important;
      max-height:none!important; overflow-y:auto!important;
    }
    @media(max-width:480px) {
      #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-nav-row {
        min-height:56px!important; padding:7px 12px 10px!important;
      }
      #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .online-room-top {
        min-height:68px!important; padding:10px 12px!important; gap:8px!important;
      }
      #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom #onlineRoomTitle {
        font-size:17px!important;
      }
      #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .online-room-actions {
        gap:6px!important;
      }
    }

    /* Give every action in the room-tools popover one consistent button size. */
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel {
      display:flex!important; flex-direction:column!important; align-items:stretch!important;
      gap:8px!important; box-sizing:border-box!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > button,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > .online-chat-theme-toggle,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > .bt-room-members-options > summary {
      display:flex!important; align-items:center!important; justify-content:flex-start!important;
      box-sizing:border-box!important; width:100%!important; min-width:0!important;
      min-height:46px!important; height:46px!important; margin:0!important;
      padding:0 14px!important; border:1px solid rgba(194,158,255,.22)!important;
      border-radius:11px!important; background:rgba(169,139,255,.10)!important;
      color:#f3eaff!important; font:inherit!important; font-size:13px!important;
      font-weight:700!important; line-height:1.2!important; text-align:left!important;
      white-space:normal!important; cursor:pointer!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > .bt-room-members-options {
      display:flex!important; flex-direction:column!important; width:100%!important;
      min-width:0!important; margin:0!important; padding:0!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > .bt-room-members-options[open] > summary {
      border-color:rgba(194,158,255,.48)!important;
      background:rgba(169,139,255,.18)!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > button:hover,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > .online-chat-theme-toggle:hover,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > .bt-room-members-options > summary:hover {
      background:rgba(169,139,255,.20)!important;
      border-color:rgba(194,158,255,.45)!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineRoom .bt-room-options-panel > .bt-room-options-label {
      flex:0 0 auto!important; min-height:0!important; height:auto!important;
      margin:2px 5px 4px!important; padding:0!important; border:0!important;
      background:transparent!important;
    }
  `;
  document.head.appendChild(roomInboxHeaderStyle);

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
    const roomOptionsPanel = roomActions.querySelector(".bt-room-options-panel");
    (roomOptionsPanel || roomActions).appendChild(themeButton);
  } else {
    section.querySelector(".online-room-top")?.appendChild(themeButton);
  }

  const themePanel = document.createElement("div");
  themePanel.id = "onlineChatThemePanel";
  themePanel.className = "online-chat-theme-panel";
  themePanel.hidden = true;
  themePanel.classList.add("bt-dm-theme-panel");
  themePanel.innerHTML = '<div class="bt-dm-theme-panel-title"><strong>Conversation theme</strong><span>Only you see this change</span></div><div id="onlineChatThemeOptions" class="bt-dm-theme-options online-chat-theme-options" aria-label="Available chat themes"></div>';
  const themeRoom = section.querySelector(".online-room");
  const themeRoomTop = themeRoom?.querySelector(".online-room-top");
  if (themeRoom && themeRoomTop) {
    themeRoomTop.insertAdjacentElement("afterend", themePanel);
  } else {
    themeRoom?.prepend(themePanel);
  }

  // The unified Tools control below owns photo and camera access.
  // Remove the older duplicate plus shortcut so the composer has one tools entry point.
  const duplicateRoomToolsToggle = section.querySelector("#onlineRoomToolsToggle");
  duplicateRoomToolsToggle?.remove();
  section.querySelector("#onlineRoomToolsMenu")?.remove();

  const themeOptions = themePanel.querySelector(".online-chat-theme-options");
  chatThemeChoices.forEach(([id, name, bg, fg, bubble, muted]) => {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "bt-dm-theme-choice online-chat-theme-choice";
    choice.dataset.chatTheme = id;
    choice.innerHTML = '<span class="bt-dm-theme-swatch"></span><span></span>';
    choice.querySelector(".bt-dm-theme-swatch").style.background = `linear-gradient(135deg,${bg} 0 50%,${bubble} 50% 100%)`;
    choice.querySelector("span:last-child").textContent = name;
    choice.setAttribute("aria-label", name + " theme");
    choice.setAttribute("aria-pressed", "false");
    themeOptions.appendChild(choice);
  });
  function chatThemeStorageKey() {
    return "bt_online_chat_theme_" + (currentUser?.id || "guest");
  }
  let activeRoomThemeChoice = chatThemeChoices[0];
  function paintRoomThemeElements() {
    const room = $("onlineRoom") || section.querySelector(".online-room");
    if (!room) return;
    const choice = activeRoomThemeChoice || chatThemeChoices[0];
    const [, , bg, fg, bubble, muted] = choice;
    const dark = ["midnight","midnight-blue","amoled","neon","neon-pink"].includes(choice[0]);
    const panel = dark ? (choice[0] === "amoled" ? "#0d0f14" : bg) : bg;
    const input = dark ? (choice[0] === "amoled" ? "#090a0d" : "#0b1020") : "#ffffff";
    const set = (node, values) => {
      if (!node) return;
      const apply = target => {
        if (!target?.style || typeof target.style.setProperty !== "function") return;
        Object.entries(values).forEach(([key,value]) => target.style.setProperty(key,value,"important"));
      };
      // querySelectorAll() returns a NodeList, not an element. Apply the
      // palette to each matching element instead of reading NodeList.style.
      if (!node.style && typeof node.forEach === "function") {
        node.forEach(apply);
        return;
      }
      apply(node);
    };
    room.dataset.roomTheme = choice[0];
    set(room, {"--bt-room-bg":bg,"--bt-room-fg":fg,"--bt-room-bubble":bubble,
      "--bt-room-mine":muted,"--bt-room-mine-fg":dark?"#242238":"#30213a",
      "--bt-room-header":bubble,"--bt-room-panel":panel,"--bt-room-input":input,
      "--bt-room-muted":muted,"--bt-room-border":muted,"background":bg,"color":fg});
    set(themePanel,{background:panel,color:fg,borderColor:muted});
    set(themePanel?.querySelector(".bt-dm-theme-panel-title"),{color:fg});
    set(themePanel?.querySelectorAll(".bt-dm-theme-panel-title span"),{color:fg});
    set(themePanel?.querySelectorAll(".online-chat-theme-choice"),{color:fg,borderColor:muted});
    set(room.querySelector(".online-room-top"),{background:panel,color:fg,borderColor:muted});
    set(room.querySelector(".bt-room-chat-header"),{background:panel,color:fg,borderColor:muted});
    room.querySelectorAll(".online-columns > .online-box, .online-columns, #onlineMessages, .online-messages").forEach(node =>
      set(node,{background:panel,color:fg,borderColor:muted}));
    room.querySelectorAll(".online-message").forEach(node => {
      const mine=node.classList.contains("is-mine");
      const bubbleBg=mine?muted:bubble;
      const bubbleFg=mine?(dark?"#242238":"#30213a"):fg;
      set(node,{background:bubbleBg,color:bubbleFg,borderColor:muted});
      node.querySelectorAll(".online-message-content,small,strong,p,.online-reply-preview,.online-message-receipt").forEach(child =>
        set(child,{color:bubbleFg,"-webkit-text-fill-color":bubbleFg}));
      node.querySelectorAll(".online-message-actions button").forEach(button =>
        set(button,{background:panel,color:fg,borderColor:muted}));
    });
    set(room.querySelector("#onlineMessageForm"),{background:panel,color:fg,borderColor:muted});
    set(room.querySelector(".online-compose"),{background:panel,color:fg,borderColor:muted});
    set(room.querySelector("#onlineMessageInput"),{background:input,color:fg,"-webkit-text-fill-color":fg,borderColor:muted});
    set(room.querySelector("#onlineReplyComposer"),{background:panel,color:fg,borderColor:muted});
    room.querySelectorAll(".online-reactions, .online-reply-composer").forEach(node =>
      set(node,{background:panel,color:fg,borderColor:muted}));
  }
  function applyChatTheme(themeId) {
    const choice = chatThemeChoices.find(item => item[0] === themeId) || chatThemeChoices[0];
    activeRoomThemeChoice = choice;
    // The room section is created dynamically; never let a missing style target
    // interrupt authentication/startup or prevent the rest of the app from loading.
    if (!section || !section.style) {
      console.warn("[BT ROOM THEME] Theme target is not ready; deferring palette application.");
      return;
    }
    section.dataset.chatTheme = choice[0];
    section.style.setProperty("--chat-personal-bg", choice[2]);
    section.style.setProperty("--chat-personal-fg", choice[3]);
    section.style.setProperty("--chat-personal-bubble", choice[4]);
    section.style.setProperty("--chat-personal-muted", choice[5]);
    paintRoomThemeElements();
    themeOptions?.querySelectorAll("[data-chat-theme]").forEach(button => {
      const active = button.dataset.chatTheme === choice[0];
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    try { localStorage.setItem(chatThemeStorageKey(), choice[0]); } catch (_) {}
  }
  // Room messages are rendered asynchronously; repaint newly inserted bubbles
  // so the chosen palette remains active as messages arrive or history loads.
  const roomThemeObserver = new MutationObserver(() => paintRoomThemeElements());
  const observedRoom = $("onlineRoom") || section.querySelector(".online-room");
  if (observedRoom) roomThemeObserver.observe(observedRoom,{childList:true,subtree:true});
  themeButton.addEventListener("click", () => {
    themePanel.hidden = !themePanel.hidden;
    themeButton.setAttribute("aria-expanded", themePanel.hidden ? "false" : "true");
    if (!themePanel.hidden) themeButton.closest(".bt-room-options")?.removeAttribute("open");
  });
  const roomThemeClose = themePanel.querySelector(".online-chat-theme-close");
  roomThemeClose?.addEventListener("click", () => {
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

  function showWelcomeUniverse(options = {}) {
    const screen = $("welcomeUniverse");
    if (!screen) return;
    const force = options.force === true;
    // Signed-out visitors must always see the welcome screen before the
    // account form. Signed-in visitors retain the existing once-per-device flow.
    if (!force) {
      try {
        if (localStorage.getItem("tambayanWelcomeShown") === "yes") return;
        localStorage.setItem("tambayanWelcomeShown", "yes");
      } catch (_) {
        try {
          if (sessionStorage.getItem("tambayanWelcomeShown") === "yes") return;
          sessionStorage.setItem("tambayanWelcomeShown", "yes");
        } catch (_) {}
      }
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
        if (typeof options.onEnter === "function") options.onEnter();
      }, 560);
    };
  }
  let client = null;
  let currentUser = null;

  function syncSignedMediaUrlCacheUser() {
    const userId = currentUser?.id || "";
    if (signedMediaUrlCacheUserId !== userId) {
      signedMediaUrlCache.clear();
      signedMediaUrlCacheUserId = userId;
    }
  }

  function peekSignedMediaUrl(bucket, path) {
    syncSignedMediaUrlCacheUser();
    const key = bucket + ":" + path;
    const entry = signedMediaUrlCache.get(key);
    if (!entry) return "";
    // Signed URLs are issued for one hour; stop reusing them with a safety margin.
    if (entry.expiresAt <= Date.now() + 60_000) {
      signedMediaUrlCache.delete(key);
      return "";
    }
    return entry.url;
  }

  function rememberSignedMediaUrl(bucket, path, url) {
    if (!url) return;
    syncSignedMediaUrlCacheUser();
    signedMediaUrlCache.set(bucket + ":" + path, {
      url,
      expiresAt: Date.now() + 50 * 60 * 1000
    });
  }

  async function getCachedSignedMediaUrl(bucket, path) {
    const cached = peekSignedMediaUrl(bucket, path);
    if (cached) return { data: { signedUrl: cached }, error: null };
    const result = await client.storage.from(bucket).createSignedUrl(path, 3600);
    if (!result.error && result.data?.signedUrl) {
      rememberSignedMediaUrl(bucket, path, result.data.signedUrl);
    }
    return result;
  }

  // Private thumbnails are separate objects; originals remain untouched.
  const mediaThumbnailMissing = new Set();
  const mediaThumbnailGenerating = new Set();
  function mediaThumbnailPath(path) { return String(path || "") + ".thumb.webp"; }

  async function getMediaDisplayUrl(bucket, path, originalUrl) {
    if (!originalUrl || /\.gif$/i.test(String(path || ""))) return { url: originalUrl, isThumbnail: false };
    const thumbPath = mediaThumbnailPath(path), key = bucket + ":" + thumbPath;
    if (mediaThumbnailMissing.has(key)) return { url: originalUrl, isThumbnail: false };
    const result = await getCachedSignedMediaUrl(bucket, thumbPath);
    if (!result.error && result.data?.signedUrl) return { url: result.data.signedUrl, isThumbnail: true };
    mediaThumbnailMissing.add(key);
    return { url: originalUrl, isThumbnail: false };
  }

  async function createMediaThumbnailFromImage(image, bucket, path) {
    if (!client || !image?.naturalWidth || !image?.naturalHeight || /\.gif$/i.test(String(path || ""))) return;
    const thumbPath = mediaThumbnailPath(path), key = bucket + ":" + thumbPath;
    if (mediaThumbnailGenerating.has(key) || peekSignedMediaUrl(bucket, thumbPath)) return;
    mediaThumbnailGenerating.add(key);
    try {
      const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.64));
      if (!blob) return;
      const { error } = await client.storage.from(bucket).upload(thumbPath, blob, {
        contentType: "image/webp", cacheControl: "1800", upsert: false
      });
      if (!error) {
        mediaThumbnailMissing.delete(key);
        const signed = await client.storage.from(bucket).createSignedUrl(thumbPath, 3600);
        if (!signed.error && signed.data?.signedUrl) rememberSignedMediaUrl(bucket, thumbPath, signed.data.signedUrl);
      }
    } catch (error) {
      console.debug("Private media thumbnail was not generated:", error?.message || error);
    } finally { mediaThumbnailGenerating.delete(key); }
  }

  function generateMediaThumbnailAfterLoad(image, bucket, path, isThumbnail) {
    if (isThumbnail) return;
    const generate = () => { void createMediaThumbnailFromImage(image, bucket, path); };
    if (image.complete && image.naturalWidth) generate();
    else image.addEventListener("load", generate, { once: true });
  }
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

  // Public Tambayan is authoritative for social identity when a user has joined.
  // Existing chat/main profiles remain fallbacks for users who have not joined.
  async function getSocialProfiles(userIds) {
    const ids = [...new Set((userIds || []).filter(Boolean))];
    if (!ids.length) return new Map();
    const [mainResult, chatResult] = await Promise.all([
      client.from("profiles").select("user_id,display_name,avatar,photo_url").in("user_id", ids),
      client.from("chat_profiles").select("user_id,display_name,avatar").in("user_id", ids)
    ]);
    if (mainResult.error) throw mainResult.error;
    if (chatResult.error) throw chatResult.error;
    const result = new Map();
    // Main profile is only a fallback for accounts without an Online Tambayan profile.
    for (const row of mainResult.data || []) result.set(row.user_id, {
      user_id: row.user_id, display_name: row.display_name || "Tambay",
      avatar: row.avatar || "💜", photo_url: row.photo_url || ""
    });
    // Chatroom identity always wins here; Community profile data is intentionally
    // not queried or used by the Online Tambayan identity resolver.
    for (const row of chatResult.data || []) result.set(row.user_id, {
      ...(result.get(row.user_id) || {}), user_id: row.user_id,
      display_name: row.display_name || result.get(row.user_id)?.display_name || "Tambay",
      avatar: row.avatar || result.get(row.user_id)?.avatar || "💜", photo_url: ""
    });
    return result;
  }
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

  function showChatToast(message, kind = "info") {
    const text = String(message || "").trim();
    if (!text) return;
    let stack = document.getElementById("btChatToastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "btChatToastStack";
      stack.setAttribute("aria-live", "polite");
      stack.setAttribute("aria-relevant", "additions");
      stack.style.cssText = "position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483647;display:flex;flex-direction:column;gap:8px;width:min(420px,calc(100vw - 28px));pointer-events:none;font-family:inherit;font-size:13px;font-weight:600;line-height:1.45";
      document.body.appendChild(stack);
    }
    const toast = document.createElement("div");
    const palette = kind === "error" ? ["#4b1f36","#ffc4d8","#ff8db3"] : kind === "success" ? ["#263b35","#d1f7e7","#80dfb8"] : ["#302342","#f5edff","#bd9aff"];
    toast.setAttribute("role", kind === "error" ? "alert" : "status");
    toast.style.cssText = "display:flex;align-items:center;gap:10px;padding:12px 15px;border:1px solid "+palette[2]+"88;border-radius:14px;background:"+palette[0]+";color:"+palette[1]+";box-shadow:0 10px 30px #08040dcc;pointer-events:auto;overflow-wrap:anywhere;animation:btChatToastIn .18s ease-out both";
    toast.textContent = text;
    stack.appendChild(toast);
    window.setTimeout(() => {
      toast.style.transition = "opacity .2s ease,transform .2s ease";
      toast.style.opacity = "0";
      toast.style.transform = "translateY(6px)";
      window.setTimeout(() => toast.remove(), 220);
    }, kind === "error" ? 5600 : 3600);
    if (!document.getElementById("bt-chat-toast-style")) {
      const style = document.createElement("style");
      style.id = "bt-chat-toast-style";
      style.textContent = "@keyframes btChatToastIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}";
      document.head.appendChild(style);
    }
  }

  function chatAlert(message, kind = "error") { showChatToast(message, kind); }

  function status(message, error = false) {
    const statusElement = $("onlineStatus");
    if (statusElement) {
      statusElement.textContent = message;
      statusElement.style.color = error ? "#ffaaaa" : "#cbbaff";
    } else console.info("[BT STATUS]", message);
    if (error) showChatToast(message, "error");
  }

  function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function withStartupTimeout(promise, label, timeoutMs = 12000) {
    let timeoutId;
    const timeout = new Promise((_, reject) => {
      timeoutId = window.setTimeout(() => {
        reject(new Error(label + " timed out. Please check your connection and try again."));
      }, timeoutMs);
    });
    return Promise.race([promise, timeout]).finally(() => window.clearTimeout(timeoutId));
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

  // Authentication buttons can be reached by the startup recovery screen even
  // if the normal bootstrap is still pending. Always obtain a usable client
  // before touching client.auth.
  async function ensureSupabaseClient() {
    if (client?.auth) return client;
    await withStartupTimeout(loadSupabase(), "Supabase loading");
    if (!window.supabase?.createClient) {
      throw new Error("The account service is still loading. Please try again.");
    }
    client = window.tambayanSupabaseClient || window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, storageKey: "sb-lieisalrqexbqvgjwekv-auth-token" } });
    window.tambayanSupabaseClient = client;
    if (!client?.auth) throw new Error("The account service couldn't initialize. Please try again.");
    return client;
  }
  // Handle Supabase email callbacks explicitly. Supabase's automatic URL
  // detection remains enabled for PKCE codes and access-token fragments; this
  // adds support for token_hash links and makes callback failures visible.
  function setAuthCallbackNotice(message, error = false, pending = false) {
    window.btAuthCallbackNotice = { message, error, pending };
    const field = document.getElementById("accountStatus");
    if (field) field.textContent = message;
  }

  async function processAuthCallback(authClient) {
    const url = new URL(window.location.href);
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));
    const getParam = key => url.searchParams.get(key) || hashParams.get(key);
    const errorCode = getParam("error_code") || getParam("error");
    const errorDescription = getParam("error_description");
    const tokenHash = getParam("token_hash");
    const type = getParam("type");

    if (errorCode) {
      const detail = String(errorDescription || errorCode).replace(/\+/g, " ").slice(0, 220);
      setAuthCallbackNotice("The email link could not be completed: " + detail + ". Please use the newest confirmation email.", true);
      return;
    }

    if (tokenHash && ["signup", "email", "invite"].includes(type)) {
      try {
        const { error } = await authClient.auth.verifyOtp({ token_hash: tokenHash, type });
        if (error) throw error;
        setAuthCallbackNotice("Email confirmed successfully! You can now log in to Tambayan Universe. 💜");
        // Remove one-time verification material from the visible address bar.
        url.searchParams.delete("token_hash");
        url.searchParams.delete("type");
        hashParams.delete("token_hash");
        hashParams.delete("type");
        const remainingHash = hashParams.toString();
        const cleanUrl = url.pathname + (url.searchParams.toString() ? "?" + url.searchParams.toString() : "") + (remainingHash ? "#" + remainingHash : "");
        window.history.replaceState({}, document.title, cleanUrl);
      } catch (error) {
        setAuthCallbackNotice("We couldn't complete that email confirmation: " + String(error?.message || error).slice(0, 180) + ". Please use the newest confirmation email.", true);
      }
      return;
    }

    // PKCE code and legacy access-token callbacks are consumed by the
    // Supabase client because detectSessionInUrl is enabled at initialization.
    if (url.searchParams.has("code") ||
        (["signup", "email"].includes(type) && (hashParams.has("access_token") || hashParams.has("refresh_token")))) {
      setAuthCallbackNotice("Checking your email confirmation…", false, true);
    } else if (type === "signup" || type === "email") {
      setAuthCallbackNotice("This link opened Tambayan Universe but did not include confirmation details. Please use the newest confirmation email, or contact support if the issue continues.", true);
    }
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

async function compressMainProfilePhotoBlob(sourceBlob) {
  if (!sourceBlob || !String(sourceBlob.type || "").startsWith("image/")) {
    throw new Error("The profile photo is not a supported image.");
  }
  const bitmap = await createImageBitmap(sourceBlob);
  const scale = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close?.();
    throw new Error("Your browser couldn't prepare that profile photo.");
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const compressed = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.78));
  if (!compressed) throw new Error("Your browser couldn't compress that profile photo.");
  return compressed;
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

  const optimizedPhotoBlob = await compressMainProfilePhotoBlob(photoBlob);
  const photoPath = currentUser.id + "/main-profile.jpg";
  const { error: uploadError } = await client.storage.from("profile-photos")
    .upload(photoPath, optimizedPhotoBlob, {
      contentType: "image/jpeg",
      upsert: true,
      cacheControl: "31536000"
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

async function ensureTambayanProgressBridge() {
  if (window.tambayanProgress) return window.tambayanProgress;

  // The installed PWA can occasionally start multiplayer.js even when the
  // earlier deferred script.js request was missed by its cached app shell.
  // Retry the bridge with a fresh URL rather than silently skipping cloud sync.
  await new Promise((resolve, reject) => {
    const retry = document.createElement("script");
    retry.src = new URL(
      "script.js?v=20261207-progress-bridge-recovery4",
      document.baseURI
    ).href;
    retry.async = true;
    retry.onload = resolve;
    retry.onerror = () => reject(new Error("The progress module could not be loaded. Please keep this app open and try again."));
    document.head.appendChild(retry);
  });

  if (!window.tambayanProgress) {
    throw new Error("The progress module loaded but did not initialize.");
  }
  console.info("[BT PROGRESS] Progress bridge recovered before cloud sync.");
  return window.tambayanProgress;
}

async function syncPlayerProgress() {
  if (!client || !currentUser) return;

  let lastError = null;
  let progressBridge = null;
  let cloudRow = null;
  let lastStage = "starting the cloud restore";

  // Retry transient installed-PWA startup/network races. Never mark the
  // account ready, or queue a default-state save, until cloud data is read.
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      lastStage = "loading the progress module";
      progressBridge = await withStartupTimeout(
        ensureTambayanProgressBridge(),
        "Progress module loading",
        15000
      );

      if (
        !progressBridge ||
        typeof progressBridge.useAccount !== "function" ||
        typeof progressBridge.applyCloudProgress !== "function" ||
        typeof progressBridge.getState !== "function"
      ) {
        throw new Error("The progress module loaded incompletely. Please reopen the app and try again.");
      }

      lastStage = "selecting the active account's local progress";
      progressBridge.useAccount(currentUser.id);

      lastStage = "requesting the saved cloud progress record";
      const result = await withStartupTimeout(
        client
          .from("player_progress")
          .select("progress,updated_at")
          .eq("user_id", currentUser.id)
          .maybeSingle(),
        "Cloud progress download",
        15000
      );

      if (result.error) throw result.error;
      cloudRow = result.data;

      if (
        !cloudRow ||
        !cloudRow.progress ||
        typeof cloudRow.progress !== "object" ||
        Array.isArray(cloudRow.progress)
      ) {
        throw new Error("Your cloud progress record could not be read. No default progress was uploaded.");
      }

      lastStage = "applying the saved cloud progress to the account";
      // Only a valid cloud record may replace the temporary account view.
      progressBridge.applyCloudProgress(cloudRow.progress);

      // Restore the published Main Profile cosmetics into the hero view too.
      // This prevents one account's stale device-local equippedItems from
      // hiding cosmetics that are already saved on its main profile card.
      try {
        const cardResult = await withStartupTimeout(
          client.from("main_profile_cards").select("equipped_items")
            .eq("user_id", currentUser.id).maybeSingle(),
          "Main profile appearance download",
          10000
        );
        if (!cardResult.error && cardResult.data?.equipped_items &&
            typeof cardResult.data.equipped_items === "object" &&
            !Array.isArray(cardResult.data.equipped_items)) {
          progressBridge.applyCloudProgress({equippedItems:cardResult.data.equipped_items});
        } else if (cardResult.error) {
          console.warn("[BT PROFILE] Main profile appearance could not be restored:", cardResult.error);
        }
      } catch (appearanceError) {
        console.warn("[BT PROFILE] Main profile appearance restore deferred:", appearanceError);
      }

      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      console.error("[BT PROGRESS] Cloud restore attempt " + attempt + " failed:", error);
      if (attempt < 2) {
        await new Promise(resolve => window.setTimeout(resolve, 700));
      }
    }
  }

  if (lastError) {
    progressSyncReady = false;
    if (progressBridge) progressBridge.accountProgressReady = false;
    const detail = String(lastError?.message || lastError || "Unknown error").slice(0, 180);
    throw new Error("Failed while " + lastStage + ": " + detail);
  }

  // Legacy profile-photo migration is optional and must not delay restoration.
  Promise.resolve()
    .then(() => restoreMainProfilePhotoFromCloudProgress(cloudRow.progress))
    .catch(photoError => console.warn("[BT PROFILE] Background photo migration failed:", photoError));

  window.removeEventListener("tambayan:progress-saved", handleProgressSaved);
  window.addEventListener("tambayan:progress-saved", handleProgressSaved);
  progressSyncReady = true;
  progressBridge.accountProgressReady = true;
  window.dispatchEvent(new CustomEvent("tambayan:account-progress-ready"));

  window.setTimeout(() => {
    // Save only after a valid cloud restore. Read the latest state at write time.
    queuePlayerProgressSave(progressBridge.getState()).catch(saveError => {
      console.error("Background startup progress sync failed:", saveError);
      status("Your progress is restored on this device, but cloud saving is still catching up. 💜", true);
    });
  }, 900);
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
      // Create/reuse the shared client synchronously when the Supabase SDK is
      // already loaded by index.html. This lets community.js reuse the same
      // auth client instead of racing a second GoTrue client into existence.
      if (!window.supabase?.createClient) {
        await withStartupTimeout(loadSupabase(), "Supabase loading");
      }
      client = window.tambayanSupabaseClient || window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, storage: window.localStorage, storageKey: "sb-lieisalrqexbqvgjwekv-auth-token" } });
      window.tambayanSupabaseClient = client;
      await processAuthCallback(client);
      const { data: sessionData, error: sessionError } = await withStartupTimeout(
        client.auth.getSession(),
        "Account session restoration"
      );

if (sessionError) throw sessionError;

currentUser = sessionData.session?.user || null;
if (window.btAuthCallbackNotice?.pending) {
  const confirmed = Boolean(currentUser?.email_confirmed_at);
  setAuthCallbackNotice(
    confirmed
      ? "Email confirmed successfully! Your Tambayan Universe account is ready. 💜"
      : "We couldn't confirm the email from that link. Please use the newest confirmation email and try again.",
    !confirmed
  );
}
document.documentElement.dataset.btAuthState = currentUser && !currentUser.is_anonymous ? "signed-in" : "signed-out";
if (!currentUser || currentUser.is_anonymous) {
  const chipName = $("accountOpen")?.querySelector(".account-chip-name");
  if (chipName) chipName.textContent = "Log in";
}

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


// Restore push notifications in the background. Session recovery and the
// app shell must not wait for service-worker readiness or a push-provider call.
if (currentUser && !currentUser.is_anonymous) {
  restoreChatPushSubscription().catch(error => {
    pushSubscriptionActive = false;
    console.warn("Background chat notification restoration failed:", error);
  });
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
  document.documentElement.dataset.btAuthState = "signed-out";

  // Never expose the local default profile as if it were a real account.
  // The signed-out journey is: loading -> welcome -> login/create account.
  const gate = $("authGate");
  if (gate) gate.style.display = "none";
  const dialog = $("accountDialog");
  showWelcomeUniverse({
    force: true,
    onEnter: () => {
      if (!dialog || dialog.open) return;
      $("accountTitle").textContent = "Welcome to Tambayan Universe 💜";
      $("accountDescription").textContent = "Log in or create an account to enter your own Tambayan Universe.";
      $("accountEmail").style.display = "";
      $("accountPassword").style.display = "";
      $("accountLogin").style.display = "";
      $("accountSignup").style.display = "";
      $("accountForgot").style.display = "";
      $("accountNewPasswordLabel").style.display = "none";
      $("accountNewPassword").style.display = "none";
      $("accountChangePassword").style.display = "none";
      $("accountStatus").textContent = window.btAuthCallbackNotice?.message || "";
      dialog.showModal();
      window.setTimeout(() => $("accountEmail")?.focus(), 80);
    }
  });
  return;
}

// A valid session is enough to reveal the site. Do not keep the login gate
// visible while the slower profile/progress synchronization runs.
document.documentElement.classList.remove("auth-checking", "auth-locked");

try {
  await syncPlayerProgress();
} catch (progressError) {
  console.error("Player progress sync failed:", progressError);
  const diagnostic = String(progressError?.message || "Unknown startup error")
    .replace(/[\r\n]+/g, " ")
    .slice(0, 220);
  status("Cloud sync couldn't load: " + diagnostic + ". Your local progress is safe. 💜", true);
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
      const accountChipName = $("accountOpen")?.querySelector(".account-chip-name");
      if (accountChipName && currentUser && !currentUser.is_anonymous) {
        accountChipName.textContent = localName;
      }

      // Ensure the overall Bading Tambayan identity exists independently
      // of the Online Tambayan/chatroom profile. Older accounts may predate
      // the public profiles sync, so seed it from the main saved game profile
      // only when no main profile row exists yet.
      const {data: mainProfile, error: mainProfileError} = await client
        .from("profiles").select("user_id,display_name,avatar")
        .eq("user_id", currentUser.id).maybeSingle();
      if (mainProfileError) throw mainProfileError;
      // The main account profile is authoritative for the account chip.
      // Do not let an old device-local progress name override the saved profile.
      const resolvedMainName = String(mainProfile?.display_name || localName)
        .trim().slice(0, 24) || "Tambay";
      if (accountChipName && currentUser && !currentUser.is_anonymous) {
        accountChipName.textContent = resolvedMainName;
      }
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

      // Do not push device-local cosmetics to the public card during login.
      // The public card is the source of truth for equipped appearance; Avatar
      // Studio writes it only after an explicit user change.
      // Joined members use their Public Tambayan identity in chat.
      // chat_profiles remains a fallback for accounts that have not joined.
      const { data: communityProfile, error: communityProfileError } = await client
        .from("community_members").select("user_id,display_name,avatar")
        .eq("user_id", currentUser.id).maybeSingle();
      if (communityProfileError) throw communityProfileError;
      const { data: savedProfile, error: profileError } = await client
        .from("chat_profiles").select("display_name,avatar")
        .eq("user_id", currentUser.id).maybeSingle();
      if (profileError) throw profileError;

      const activeSocialProfile = communityProfile || savedProfile;
      const activeAvatar = String(activeSocialProfile?.avatar || localAvatar);
      const activePhoto = activeAvatar.startsWith("https://") ? activeAvatar : "";
      profile = activeSocialProfile
        ? {
            display_name: (activeSocialProfile.display_name || localName).trim().slice(0, 24) || "Tambay",
            avatar: activePhoto ? "💜" : activeAvatar.slice(0, 8) || "💜",
            photo_url: activePhoto
          }
        : {
            display_name: localName.trim().slice(0, 24) || "Tambay",
            avatar: localAvatar,
            photo_url: ""
          };
      $("onlineName").value = profile.display_name;
      $("onlineAvatar").value = profile.avatar;

      const notificationParams = new URLSearchParams(window.location.search);
      const notificationDmId = notificationParams.get("openDm");
      const notificationRoomId = notificationParams.get("openRoom");
      const notificationMessageId = notificationParams.get("openMessage");
      // Keep the homepage responsive: show it first, then hydrate room and
      // private-inbox data independently. Notification deep links still wait
      // for the room/conversation data they need before opening a destination.
      if (!notificationDmId && !notificationRoomId) {
        showWelcomeUniverse();
        refreshRoomList().catch(error => console.warn("Background room-list loading failed:", error));
        initializeDirectMessages().catch(error => console.warn("Background private-inbox loading failed:", error));
        loadDmDirectory(true).catch(error => console.warn("Background member directory loading failed:", error));
        return;
      }
      const [roomLoadResult, dmLoadResult] = await Promise.allSettled([
        refreshRoomList(),
        initializeDirectMessages()
      ]);
      if (roomLoadResult.status === "rejected") {
        console.warn("Room data could not be prepared for the notification route:", roomLoadResult.reason);
      }
      if (dmLoadResult.status === "rejected") {
        console.warn("Private-message data could not be prepared for the notification route:", dmLoadResult.reason);
      }
      // A failure in the unrelated chat system must not block opening the
      // destination the user actually tapped in their notification.
      if (notificationDmId && dmLoadResult.status === "rejected") throw dmLoadResult.reason;
      if (notificationRoomId && roomLoadResult.status === "rejected") throw roomLoadResult.reason;
      if (!notificationDmId) {
        try { await loadDmDirectory(true); }
        catch (directoryError) { console.warn("Private member directory could not load:", directoryError); }
      }

      if (notificationDmId) {
        // Remove the one-time deep link so refreshes do not reopen the same chat.
        window.history.replaceState({}, "", window.location.pathname + window.location.hash);
        // initializeDirectMessages already loads the inbox; open directly from its warm cache.
        const dmPeer = dmConversations.get(notificationDmId);
        if (dmPeer) {
          const welcomeScreen = $("welcomeUniverse");
          if (welcomeScreen) welcomeScreen.hidden = true;
          document.documentElement.classList.remove("welcome-open");
          await openDmConversation(notificationDmId, { fullscreen: true });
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
      console.error("Public Tambayan Chatroom initialization failed:", error);
      const message = error.message || "Could not connect to the Chatroom. Please refresh.";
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
    const { data: communityProfile, error: communityLookupError } = await client
      .from("community_members").select("user_id")
      .eq("user_id", currentUser.id).maybeSingle();
    if (communityLookupError) throw communityLookupError;
    const targetTable = communityProfile ? "community_members" : "chat_profiles";
    const { error } = await client.from(targetTable).upsert({
      user_id: currentUser.id, display_name: name, avatar
    }, { onConflict: "user_id" });
    if (error) throw error;
    profile = { display_name: name, avatar };
    $("onlineName").value = name;
    $("onlineAvatar").value = avatar;
    window.btReceiveSocialIdentity?.({
      user_id: currentUser.id, display_name: name, avatar
    });
    profileCache.clear();
    if (roomChannel && currentRoom) {
      await roomChannel.track({
        user_id: currentUser.id, display_name: profile.display_name,
        avatar: profile.avatar, photo_url: profile.photo_url || "", online_at: new Date().toISOString()
      });
      renderMembers();
    }
    if (showNotice) status("Social profile saved! ✨");
  }

  window.btUpdateSocialIdentity = async function (details) {
    if (!currentUser || !details || details.user_id !== currentUser.id) return;
    const socialAvatar = String(details.avatar || "💜");
    const socialPhoto = /^https:\/\//i.test(socialAvatar) ? socialAvatar : "";
    profile = {
      display_name: String(details.display_name || "Tambay").trim().slice(0, 24) || "Tambay",
      avatar: socialPhoto ? "💜" : socialAvatar.slice(0, 8) || "💜",
      photo_url: socialPhoto
    };
    $("onlineName").value = profile.display_name;
    $("onlineAvatar").value = profile.avatar;
    profileCache.clear();
    if (roomChannel && currentRoom) {
      await roomChannel.track({
        user_id: currentUser.id, display_name: profile.display_name,
        avatar: profile.avatar, photo_url: profile.photo_url || "", online_at: new Date().toISOString()
      });
      renderMembers();
    }
  };

  // Avatar Studio updates only the Universe Profile in public.profiles.
  // It never writes to the Public Tambayan/social identity.
  window.tambayanSyncPublicProfile = async function (details) {
    if (!client || !currentUser) throw new Error("Account connection is not ready.");
    const name = String(details?.name || "Tambay").trim().slice(0, 24) || "Tambay";
    const avatar = String(details?.avatar || "💜").slice(0, 8) || "💜";
    const photoData = String(details?.photo || "");
    let photoUrl = "";
    if (photoData.startsWith("data:image/")) {
      const response = await fetch(photoData);
      if (!response.ok) throw new Error("Could not read the selected profile photo.");
      const photoBlob = await response.blob();
      const optimizedPhotoBlob = await compressMainProfilePhotoBlob(photoBlob);
      const photoPath = currentUser.id + "/main-profile.jpg";
      const { error: uploadError } = await client.storage.from("profile-photos")
        .upload(photoPath, optimizedPhotoBlob, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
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

  // Publishes only safe Main Profile fields. Full player_progress remains private.
  window.tambayanSyncMainProfileCard = async function (details = {}) {
    if (!client || !currentUser || currentUser.is_anonymous) return false;
    const { data: existing, error: readError } = await client.from("main_profile_cards")
      .select("profile_visibility").eq("user_id", currentUser.id).maybeSingle();
    if (readError) throw readError;
    const styles = ["twilight","rose","ocean","meadow","royal","cyber","celestial","academia","kawaii","holographic","tropical","zen"];
    const equipped = details.equippedItems && typeof details.equippedItems === "object" && !Array.isArray(details.equippedItems) ? details.equippedItems : {};
    const featured = Array.isArray(details.featuredShowcase) ? details.featuredShowcase.slice(0,3) : [];
    const { error } = await client.from("main_profile_cards").upsert({
      user_id:currentUser.id, bio:String(details.bio || "").slice(0,180),
      mood:String(details.mood || "").slice(0,40), quote:String(details.quote || "").slice(0,100),
      profile_style:styles.includes(details.profileStyle) ? details.profileStyle : "twilight",
      equipped_items:equipped, featured_showcase:featured,
      profile_visibility:existing?.profile_visibility || "public", updated_at:new Date().toISOString()
    },{onConflict:"user_id"});
    if(error)throw error;return true;
  };

  function withRoomLoadTimeout(request, label, timeoutMs = 12000) {
    let timer;
    return Promise.race([
      Promise.resolve(request),
      new Promise((_, reject) => {
        timer = window.setTimeout(() => {
          reject(new Error(label + " are taking too long to load. Check your connection and tap Refresh to try again."));
        }, timeoutMs);
      })
    ]).finally(() => window.clearTimeout(timer));
  }

  function renderRoomListLoadError(list, error) {
    if (!list) return;
    const message = safeText(error?.message || "Your chatrooms could not be loaded.");
    list.innerHTML =
      '<span class="online-muted" role="alert">' + message + '</span>' +
      '<button type="button" data-refresh-room-list>↻ Refresh</button>';
    const refreshButton = list.querySelector("[data-refresh-room-list]");
    if (refreshButton) {
      refreshButton.addEventListener("click", () => {
        refreshButton.disabled = true;
        refreshRoomList().catch(refreshError => {
          console.warn("Room-list refresh failed:", refreshError);
        });
      });
    }
  }

  async function refreshRoomList() {
    if (!client || !currentUser) return;
    const loadVersion = (refreshRoomList._loadVersion = (refreshRoomList._loadVersion || 0) + 1);
    const list = $("onlineRoomList");
    if (list) list.innerHTML = '<span class="online-muted">Loading your rooms…</span>';

    const membershipsRequest = client
      .from("room_members")
      .select("room_id")
      .eq("user_id", currentUser.id);
    const { data: memberships } = await withRoomLoadTimeout(
      membershipsRequest,
      "Your chatroom memberships"
    ).then(result => {
      if (result.error) throw result.error;
      return result;
    }).catch(error => {
      if (loadVersion === refreshRoomList._loadVersion) renderRoomListLoadError(list, error);
      throw error;
    });

    if (loadVersion !== refreshRoomList._loadVersion) return;

    const ids = [...new Set((memberships || []).map(row => row.room_id).filter(Boolean))];
    if (!ids.length) {
      roomUnreadCounts.clear();
      roomLatestMessages.clear();
      joinedRooms = [];
      syncBackgroundRoomListeners();
      renderRoomList();
      if (typeof renderDmHeads === "function") renderDmHeads();
      if (typeof renderDmDirectory === "function") renderDmDirectory().catch(error => console.warn("Could not refresh inbox directory:", error));
      return;
    }

    const roomsRequest = client
      .from("rooms")
      .select("id,room_code,room_name")
      .in("id", ids);
    const { data: rooms } = await withRoomLoadTimeout(
      roomsRequest,
      "Your chatroom details"
    ).then(result => {
      if (result.error) throw result.error;
      return result;
    }).catch(error => {
      if (loadVersion === refreshRoomList._loadVersion) renderRoomListLoadError(list, error);
      throw error;
    });

    if (loadVersion !== refreshRoomList._loadVersion) return;

    // Show the actual room list as soon as room details arrive. Unread counts,
    // latest-message previews and the inbox directory hydrate independently.
    joinedRooms = rooms || [];
    syncBackgroundRoomListeners();
    renderRoomList();
    if (typeof renderDmHeads === "function") renderDmHeads();

    // Room membership/details are the critical path for Room Inbox.
    // Unread counts, latest-message previews and the private DM directory are
    // secondary: hydrate them in the background so a slow RPC cannot replace
    // a valid room list with a Retry screen.
    const hydration = Promise.allSettled([
      withRoomLoadTimeout(refreshUnreadCounts(), "Room unread counts", 7000),
      withRoomLoadTimeout(refreshRoomInboxLatestMessages(), "Latest room messages", 7000)
    ]).then(results => {
      results.forEach(result => {
        if (result.status === "rejected") {
          console.warn("Could not finish room-list hydration:", result.reason);
        }
      });
      if (loadVersion !== refreshRoomList._loadVersion) return;
      renderRoomList();
      if (typeof renderDmHeads === "function") renderDmHeads();
      window.__btRenderRoomInboxRows?.();
    });
    hydration.catch(error => console.warn("Room inbox background hydration failed:", error));

    // Updating the private-message directory must never hold the Room Inbox
    // open or delay loading joined chatrooms.
    if (typeof renderDmDirectory === "function") {
      Promise.resolve().then(() => renderDmDirectory()).catch(error => {
        console.warn("Could not refresh private inbox directory:", error);
      });
    }
  }

  window.__btRenderRoomInboxRows = () => {
    const fullScreenList = document.getElementById("btRoomInboxScreenList");
    const embeddedList = document.getElementById("communityRoomInboxList");
    if (fullScreenList && !document.getElementById("btRoomInboxScreen")?.hidden) renderRoomInboxRows(fullScreenList);
    if (embeddedList) renderRoomInboxRows(embeddedList);
  };

  window.btRenderRoomInbox = async function(container) {
    if (!container) return;
    container.innerHTML = '<p class="community-empty">Connecting to your chatrooms…</p>';
    try {
      // The community screen can open before Supabase has restored the shared
      // session in multiplayer.js. Wait briefly rather than falsely rendering
      // an empty inbox while currentUser is still being initialized.
      const readyUntil = Date.now() + 15000;
      while ((!client || !currentUser) && Date.now() < readyUntil) {
        await new Promise(resolve => window.setTimeout(resolve, 250));
      }
      if (!client || !currentUser) {
        throw new Error("Your account is still reconnecting. Please refresh the inbox in a moment.");
      }
      await withRoomLoadTimeout(refreshRoomList(), "Room Inbox", 20000);
      // Memberships and room names are enough to show every joined room.
      // Unread badges and last-message previews fill in asynchronously.
      renderRoomInboxRows(container);
    } catch(error) {
      container.innerHTML = '<div class="community-inbox-error"><p>Could not load chatroom inbox: '+safeText(error.message||"Please try again.")+'</p><button type="button" data-room-inbox-retry>↻ Try again</button></div>';
      container.querySelector("[data-room-inbox-retry]")?.addEventListener("click", () => window.btRenderRoomInbox(container), { once:true });
      return;
    }
  };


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
    window.dispatchEvent(new CustomEvent("bt-room-unread-change", { detail: { count: [...roomUnreadCounts.values()].reduce((sum, value) => sum + value, 0) } }));
  }

  function renderRoomList() {
    // Do not render joined-room cards in the main Chatroom section.
    // The Room Inbox is the single source of room navigation.
    const obsoleteBox = $("onlineMyRoomsBox");
    if (obsoleteBox) obsoleteBox.remove();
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
  dmClosedHeads.delete(roomId);
  saveDmClosedHeads();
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
            const senderProfile = await getMessageProfile(message.user_id);
            if (senderProfile?.display_name) senderName = senderProfile.display_name;
          } catch (error) {
            console.warn("Could not load notification sender:", error);
          }

          const preview = String(message.content || "").slice(0, 160);
          const roomName = room.room_name || "Chatroom";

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
      const { data, error } = await client.rpc("create_room", { p_name: name });
      if (error) throw error;
      const result = Array.isArray(data) ? data[0] : data;
      if (!result?.room_id || !result?.room_code) throw new Error("Unexpected room response.");
      await enterRoom(result.room_id, result.room_code, name, "🎉 Your room, " + name + ", was created successfully! You can find it in Public Tambayan → Room Inbox.");
      // Confirm the new membership is reflected in Room Inbox before returning.
      await refreshRoomList().catch(error => console.warn("Room Inbox refresh after room creation failed:", error));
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
      const { data, error } = await client.rpc("join_room", { p_code: code });
      if (error) throw error;
      const roomId = typeof data === "string" ? data :
        Array.isArray(data) ? data[0] : data?.room_id;
      if (!roomId) throw new Error("Couldn't read room ID.");
      const { data: room, error: roomError } = await client
        .from("rooms").select("id,room_code,room_name").eq("id", roomId).single();
      if (roomError) throw roomError;
      await enterRoom(room.id, room.room_code, room.room_name, "🎉 Successfully joined " + room.room_name + "! You can find it in Public Tambayan → Room Inbox.");
      // Confirm the new membership is reflected in Room Inbox before returning.
      await refreshRoomList().catch(error => console.warn("Room Inbox refresh after joining failed:", error));
      notifyRoomJoin(room.id);
      showChatroomView();
    } catch (error) {
      console.error(error);
      status(error.message || "Couldn't join room.", true);
    }
  }

  async function enterRoom(roomId, code, roomName, connectedNotice = "") {
    await leaveRoom(false);

    // Always normalize the Room Inbox composer. Do not assume an older
    // partial Tools wrapper is complete: collect the live controls every time.
    const roomComposer = $("onlineMessageForm");
    if (roomComposer) {
      let roomActions = roomComposer.querySelector(":scope > .online-compose-actions");
      if (!roomActions) {
        roomActions = document.createElement("div");
        roomActions.className = "online-compose-actions";
        roomComposer.appendChild(roomActions);
      }

      let roomToggle = roomActions.querySelector(".online-tools-toggle");
      let roomToggleWasCreated = false;
      if (!roomToggle) {
        roomToggleWasCreated = true;
        roomToggle = document.createElement("button");
        roomToggle.type = "button";
        roomToggle.className = "online-tools-toggle";
        roomToggle.id = "onlineToolsToggle";
        roomToggle.textContent = "＋ Tools";
        roomToggle.setAttribute("aria-expanded", "false");
        roomActions.appendChild(roomToggle);
      }

      let roomMenu = roomActions.querySelector(".online-tools-menu");
      if (!roomMenu) {
        roomMenu = document.createElement("div");
        roomMenu.className = "online-tools-menu";
        roomMenu.id = "onlineToolsMenu";
        roomActions.appendChild(roomMenu);
      }

      // Move, never clone: all existing click/change handlers stay attached.
      roomComposer.querySelectorAll(
        ".online-photo-button,#onlineEmojiToggle,.bt-meme-open,.bt-sticker-open,input[type='file']"
      ).forEach(control => {
        if (!roomMenu.contains(control)) roomMenu.appendChild(control);
      });

      // Give every tool a visible, readable label in the dropdown.
      const labelTool = (selector, text, aria) => {
        const control = roomMenu.querySelector(selector);
        if (!control) return;
        control.textContent = text;
        control.setAttribute("aria-label", aria || text.replace(/^\\S+\\s*/, ""));
        control.removeAttribute("title");
      };
      labelTool('label[for="onlinePhotoInput"]', "🖼️  Gallery", "Choose a photo from gallery");
      labelTool('label[for="onlineCameraInput"]', "📷  Camera", "Take a photo");
      labelTool("#onlineEmojiToggle", "😊  Emoji", "Open emoji picker");
      const roomVoice = roomComposer.querySelector("#onlineVoiceRecordButton");
      if (roomVoice) {
        roomVoice.textContent = "🎙️ Voice";
        roomVoice.title = "Record a voice message";
        roomVoice.setAttribute("aria-label", "Start voice recording");
      }
      labelTool(".bt-meme-open", "😂  Memes", "Open memes");
      labelTool(".bt-sticker-open", "✨  Stickers", "Open stickers");

      const roomSend = roomComposer.querySelector('button[type="submit"]');
      if (roomSend && roomSend.parentElement !== roomActions) roomActions.appendChild(roomSend);
      if (roomVoice && roomVoice.parentElement !== roomActions) roomActions.insertBefore(roomVoice, roomSend || null);
      if (roomToggle.parentElement !== roomActions) roomActions.insertBefore(roomToggle, roomMenu);
      if (roomMenu.parentElement !== roomActions) roomActions.insertBefore(roomMenu, roomVoice || roomSend || null);

      // Voice stays visible beside Tools; other utilities remain inside the menu.
      roomMenu.hidden = true;
      roomMenu.setAttribute("hidden", "");
      roomToggle.setAttribute("aria-expanded", "false");
      roomToggle.setAttribute("aria-controls", roomMenu.id || "onlineToolsMenu");

      if (roomToggleWasCreated && !roomToggle.dataset.btRoomToolsBound) {
        roomToggle.dataset.btRoomToolsBound = "1";
        roomToggle.addEventListener("click", event => {
          event.preventDefault();
          const open = roomMenu.hidden;
          roomMenu.hidden = !open;
          roomMenu.toggleAttribute("hidden", !open);
          roomToggle.setAttribute("aria-expanded", open ? "true" : "false");
        });
      }
      if (!roomMenu.dataset.btRoomToolsBound) {
        roomMenu.dataset.btRoomToolsBound = "1";
        roomMenu.addEventListener("click", event => {
          const action = event.target.closest("button,label");
          if (!action) return;
          if (action.id === "onlineEmojiToggle") {
            const panel = $("onlineEmojiPanel");
            if (panel) panel.hidden = false;
          }
          if (action.tagName === "LABEL" || action.id === "onlineEmojiToggle" ||
              action.id === "onlineVoiceRecordButton" ||
              action.matches(".bt-meme-open,.bt-sticker-open")) {
            roomMenu.hidden = true;
            roomMenu.setAttribute("hidden", "");
            roomToggle.setAttribute("aria-expanded", "false");
          }
        });
      }
    }

    // Final composer rules are installed after opening the room, so legacy
    // section styles cannot leave utility controls exposed beside the input.
    let roomComposerStyle = document.getElementById("bt-room-inbox-tools-final");
    if (!roomComposerStyle) {
      roomComposerStyle = document.createElement("style");
      roomComposerStyle.id = "bt-room-inbox-tools-final";
      document.head.appendChild(roomComposerStyle);
    }
    roomComposerStyle.textContent = `
      #onlineRoom #onlineMessageForm > .online-compose-actions {
        position:relative!important;display:flex!important;flex-direction:row!important;
        align-items:center!important;justify-content:space-between!important;
        flex-wrap:nowrap!important;gap:8px!important;width:100%!important;min-width:0!important;
        overflow:visible!important;box-sizing:border-box!important;
      }
      #onlineRoom #onlineMessageForm .online-tools-toggle {
        display:inline-flex!important;align-items:center!important;justify-content:center!important;
        flex:0 0 auto!important;min-width:84px!important;height:42px!important;min-height:42px!important;
        margin:0!important;padding:0 12px!important;border-radius:12px!important;
      }
      #onlineRoom #onlineMessageForm .online-tools-menu {
        position:fixed!important;left:12px!important;right:12px!important;top:auto!important;
        bottom:calc(env(safe-area-inset-bottom) + 112px)!important;z-index:10060!important;
        display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
        gap:8px!important;width:auto!important;max-width:520px!important;margin:0 auto!important;
        max-height:min(58dvh,480px)!important;overflow-y:auto!important;overflow-x:hidden!important;
        overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important;padding:12px!important;
        border:1px solid rgba(213,185,255,.32)!important;border-radius:14px!important;
        background:#21182f!important;color:#fff!important;box-shadow:0 12px 34px rgba(0,0,0,.4)!important;
        box-sizing:border-box!important;
      }
      #onlineRoom #onlineMessageForm .online-tools-menu[hidden] {display:none!important}
      #onlineRoom #onlineMessageForm .online-tools-menu > label,
      #onlineRoom #onlineMessageForm .online-tools-menu > button {
        display:flex!important;align-items:center!important;justify-content:flex-start!important;
        gap:8px!important;width:100%!important;min-width:0!important;min-height:42px!important;
        margin:0!important;padding:8px 10px!important;box-sizing:border-box!important;
        border:1px solid rgba(255,255,255,.14)!important;border-radius:10px!important;
        background:rgba(255,255,255,.1)!important;color:#fff!important;font-size:13px!important;
        line-height:1.25!important;white-space:normal!important;
      }
      #onlineRoom #onlineMessageForm .online-tools-menu > input[type=file] {display:none!important}
      #onlineRoom #onlineMessageForm .online-tools-menu > label,
      #onlineRoom #onlineMessageForm .online-tools-menu > button {
        min-height:48px!important;padding:11px 12px!important;font-size:13px!important;
        font-weight:750!important;text-align:left!important;
      }
      #onlineRoom #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
      #onlineRoom #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton,
      #onlineRoom #onlineMessageForm .online-compose-actions > .online-photo-button,
      #onlineRoom #onlineMessageForm .online-compose-actions > .bt-meme-open,
      #onlineRoom #onlineMessageForm .online-compose-actions > .bt-sticker-open {display:none!important}
      #onlineRoom #onlineMessageForm .online-compose-actions > button[type=submit] {
        display:inline-flex!important;align-items:center!important;justify-content:center!important;
        flex:0 0 66px!important;width:66px!important;min-width:66px!important;
        height:42px!important;min-height:42px!important;margin:0 0 0 auto!important;
      }
    `;

    currentRoom = { id: roomId, code, name: roomName };
saveActiveRoom(currentRoom);
roomUnreadCounts.delete(String(roomId));
if (typeof renderDmHeads === "function") renderDmHeads();
$("onlineRoom").style.display = "flex";
// Room Inbox conversations use the dedicated full-screen layer styling.
// The legacy maximized-card class adds a second, conflicting layout system.
if (window.__btRoomOpenedFromInbox) $("onlineRoom").classList.remove("bt-room-maximized");
else $("onlineRoom").classList.add("bt-room-maximized");
section.classList.add("bt-room-open");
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

    const messagesLoaded = await loadMessages();

    // Only mark history as read after the message history actually loads.
    // A failed query must not silently clear unread messages.
    if (messagesLoaded) {
      markRoomHistoryRead(roomId).catch(error => {
        console.warn("Could not mark room history as read in the background:", error);
      });
    }
    refreshRoomList().catch(error => {
      console.warn("Could not refresh the room list in the background:", error);
    });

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
        roomRealtimeState = state;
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
        try {
          const socialProfiles = await getSocialProfiles(senderIds);
          for (const senderId of senderIds) {
            const found = socialProfiles.get(senderId);
            profileCache.set(senderId, found
              ? { display_name: found.display_name || "Tambay", avatar: found.avatar || "💜" }
              : { display_name: "Tambay", avatar: "💜" });
          }
        } catch (error) {
          console.warn("Could not preload social profiles:", error);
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

    try {
      const { data, error } = await withRoomLoadTimeout(
        client.from("messages")
          .select("id,user_id,content,created_at,reply_to")
          .eq("room_id", roomId)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(50),
        "Chat messages",
        15000
      );

      if (error) throw error;
      if (!currentRoom || currentRoom.id !== roomId) return false;

      const messages = (data || []).reverse();
      messagesBox.innerHTML = "";
      hasMoreMessages = messages.length === 50;

      if (messages.length) {
        const oldest = messages[0];
        oldestMessageCursor = { created_at: oldest.created_at, id: oldest.id };
      }

      // Receipt/profile work can also involve network requests. Bound the
      // hydration phase so a slow secondary query cannot strand the chat.
      await withRoomLoadTimeout((async () => {
        await prepareMessageReceipts(messages);
        for (const message of messages) {
          await appendMessage(message, false, false);
        }
      })(), "Chat message details", 15000);

      if (!currentRoom || currentRoom.id !== roomId) return false;
      messagesBox.scrollTop = messagesBox.scrollHeight;
      return true;
    } catch (error) {
      if (!currentRoom || currentRoom.id !== roomId) return false;
      console.error("Could not load room messages:", error);
      messagesBox.innerHTML =
        '<div class="online-muted" role="alert">' +
          '<strong>Chat messages could not be loaded.</strong>' +
          '<p>' + safeText(error?.message || "Check your connection and try again.") + '</p>' +
          '<button type="button" data-retry-room-messages>↻ Try again</button>' +
        '</div>';
      const retryButton = messagesBox.querySelector("[data-retry-room-messages]");
      if (retryButton) {
        retryButton.addEventListener("click", async () => {
          retryButton.disabled = true;
          const loaded = await loadMessages();
          if (loaded) {
            markRoomHistoryRead(roomId).catch(readError => {
              console.warn("Could not mark room history as read after retry:", readError);
            });
          }
        });
      }
      status("The chatroom is open, but its messages could not be loaded. You can try again.", true);
      return false;
    }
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
    let result = fallback;
    try {
      const profiles = await getSocialProfiles([userId]);
      const found = profiles.get(userId);
      if (found) result = { display_name: found.display_name || "Tambay", avatar: found.avatar || "💜" };
    } catch (error) {
      console.warn("Could not resolve social identity:", error);
    }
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
      try {
        const names = await getSocialProfiles(reactingIds);
        if (!isLatestRefresh()) return;
        for(const [userId,person] of names)reactingNames.set(userId,person.display_name||"Tambay");
      } catch (error) {
        console.warn("Could not load reaction member names:", error);
      }
    }
    for(const [emoji,users] of grouped){
      const pill=document.createElement("button");pill.type="button";pill.textContent=emoji+" "+users.length;
      pill.className="bt-message-reaction-pill"+(users.includes(currentUser.id)?" is-mine":"");
      pill.title=users.map(id=>reactingNames.get(id)||"Member").join(", ")+" · tap to toggle yours";
      pill.style.cssText="border:1px solid rgba(190,150,230,.3);border-radius:999px;padding:3px 8px;background:"+(users.includes(currentUser.id)?"rgba(190,140,255,.32)":"rgba(160,120,220,.16)")+";color:inherit;font:inherit;font-size:12px;cursor:pointer";
      pill.onclick=async event=>{event.stopPropagation();try{if(users.includes(currentUser.id)){const {error:e}=await client.from(table).delete().eq("message_id",message.id).eq("user_id",currentUser.id).eq("emoji",emoji);if(e)throw e;}else{const row=dm?{message_id:message.id,conversation_id:message.conversation_id,user_id:currentUser.id,emoji}:{message_id:message.id,room_id:message.room_id||currentRoom?.id,user_id:currentUser.id,emoji};const {error:e}=await client.from(table).insert(row);if(e&&e.code!=="23505")throw e;if(!e)window.btPushActivityNotification?.(dm?"dm_reaction":"chat_reaction",dm?"dm_message":"chat_message",message.id);}const refreshed=await refreshBubbleReactions(item,message,kind);if(refreshed?.error)throw refreshed.error;}catch(e){console.warn("Reaction update failed:",e);chatAlert("Could not update this reaction: "+(e?.message||"Please try again."));}};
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
      }catch(e){console.warn("Could not toggle reaction:",e);chatAlert("Could not add your reaction: "+(e?.message||"Please try again."));}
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
    // Mount at document root so the picker is not trapped below the full-screen DM stacking context.
    picker.style.pointerEvents="auto";
    document.documentElement.appendChild(picker);
    positionPicker();
    requestAnimationFrame(positionPicker);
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
    const begin=(x,y)=>{
      cancel();longPressed=false;startX=x;startY=y;
      timer=setTimeout(()=>{
        timer=null;
        longPressed=true;
        showBubbleReactionPicker(item,message,kind);
      },480);
    };
    item.addEventListener("contextmenu",e=>{
      if(ignored(e.target))return;
      e.preventDefault();showBubbleReactionPicker(item,message,kind);
    });
    // Pointer Events cover touchscreens and desktop consistently. The old
    // handler excluded touch pointers and depended only on touchstart, which
    // can be cancelled by mobile browser gesture handling in DM overlays.
    item.addEventListener("pointerdown",e=>{
      if(ignored(e.target)||e.button===2)return;
      if(e.pointerType==="mouse"&&e.button!==0)return;
      // DM touch uses the dedicated touchstart path below. This avoids
      // Android/iOS pointer cancellation suppressing the long-press timer.
      if(kind==="dm"&&e.pointerType==="touch")return;
      begin(e.clientX,e.clientY);
    },{passive:true});
    item.addEventListener("pointermove",e=>{
      if(timer&&(Math.abs(e.clientX-startX)>14||Math.abs(e.clientY-startY)>14))cancel();
    },{passive:true});
    ["pointerup","pointercancel","pointerleave"].forEach(name=>item.addEventListener(name,cancel));
    // DM touch long-press is registered explicitly on modern browsers too:
    // mobile browsers can cancel Pointer Events during native gesture handling.
    if(!window.PointerEvent||kind==="dm"){
      item.addEventListener("touchstart",e=>{
        if(ignored(e.target)||!e.touches?.length)return;
        begin(e.touches[0].clientX,e.touches[0].clientY);
      },{passive:true});
      item.addEventListener("touchmove",e=>{
        if(!timer||!e.touches?.length)return;
        const t=e.touches[0];
        if(Math.abs(t.clientX-startX)>14||Math.abs(t.clientY-startY)>14)cancel();
      },{passive:true});
      ["touchend","touchcancel"].forEach(name=>item.addEventListener(name,cancel));
    }
    item.addEventListener("click",e=>{
      if(longPressed){
        e.preventDefault();e.stopPropagation();e.stopImmediatePropagation?.();
        longPressed=false;
      }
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
      media.className = "bt-ma-thumb"; media.alt = item.kind === "videos" ? "Shared video" : "Shared photo";
      if (item.kind === "videos") { media.src = item.url; media.muted = true; media.playsInline = true; media.preload = "none"; }
      else {
        media.crossOrigin = "anonymous";
        media.src = item.url;
        media.loading = "lazy"; media.decoding = "async";
        generateMediaThumbnailAfterLoad(media, item.bucket || "dm-media", item.path || "", item.isThumbnail);
      }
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
    media.className = "bt-ma-viewer-media"; media.src = item.kind === "videos" ? item.url : (item.fullUrl || item.url); media.alt = "Shared " + (item.kind === "videos" ? "video" : "photo");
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
      const signedByPath = new Map();
      const missingPaths = [];
      for (const path of paths) {
        const cached = peekSignedMediaUrl(bucket, path);
        if (cached) signedByPath.set(path, cached);
        else if (!missingPaths.includes(path)) missingPaths.push(path);
      }
      const {data:signed,error:signedError}=missingPaths.length?await client.storage.from(bucket).createSignedUrls(missingPaths,3600):{data:[],error:null};
      if(signedError)throw signedError;
      for (const entry of signed || []) {
        if (entry?.path && entry?.signedUrl) {
          signedByPath.set(entry.path, entry.signedUrl);
          rememberSignedMediaUrl(bucket, entry.path, entry.signedUrl);
        }
      }
      const photoPaths = rows.filter(row => String(row.content || "").startsWith("[[PHOTO]]"))
        .map(row => String(row.content).slice(9));
      const thumbnailByPath = new Map();
      if (photoPaths.length) {
        const { data: thumbEntries } = await client.storage.from(bucket)
          .createSignedUrls(photoPaths.map(mediaThumbnailPath), 3600);
        for (const entry of thumbEntries || []) {
          if (entry?.path && entry?.signedUrl) {
            thumbnailByPath.set(entry.path, entry.signedUrl);
            rememberSignedMediaUrl(bucket, entry.path, entry.signedUrl);
          }
        }
      }
      for(let i=0;i<rows.length;i++) {
        const row=rows[i],raw=String(row.content||""),path=raw.slice(raw.indexOf("]]")+2),signedUrl=signedByPath.get(path);
        if(!signedUrl)continue;
        let sender="You";
        if(kind==="dm") sender=row.sender_id===currentUser.id?"You":(dmActivePeer?.profile?.display_name||"Them");
        else {const p=await getMessageProfile(row.user_id);sender=row.user_id===currentUser.id?"You":(p.display_name||"Tambay");}
        const isPhoto = raw.startsWith("[[PHOTO]]");
        const thumbUrl = isPhoto ? thumbnailByPath.get(mediaThumbnailPath(path)) : "";
        btMediaAlbumItems.push({id:row.id,kind:raw.startsWith("[[VIDEO]]")?"videos":"photos",
          url:thumbUrl || signedUrl,fullUrl:signedUrl,isThumbnail:!!thumbUrl,bucket,path,sender,created_at:row.created_at});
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
      !pushSubscriptionActive &&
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
            currentRoom?.name || "Chatroom",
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

    // Compact room bubbles at creation time, independent of the many legacy
    // chat theme stylesheets that also target .online-message.
    const applyCompactRoomBubble = bubble => {
      if (!bubble) return;
      const set = (node, values) => {
        // Some legacy message fragments are not HTMLElement nodes and do not
        // expose a CSSStyleDeclaration. Skip them instead of aborting login.
        if (!node || !node.style || typeof node.style.setProperty !== "function") return;
        for (const [property, value] of Object.entries(values)) node.style.setProperty(property, value, "important");
      };
      set(bubble, {
        "box-sizing":"border-box","width":"fit-content","max-width":"min(88%, 520px)",
        "min-width":"min(0, 220px)","margin":"0 0 12px","padding":"12px 14px",
        "border-radius":"17px 17px 17px 6px","font-size":"14px",
        "line-height":"1.5","overflow-wrap":"anywhere","box-shadow":"0 3px 12px rgba(0,0,0,.12)"
      });
      if (bubble.classList.contains("is-mine")) {
        set(bubble, {"margin-left":"auto","margin-right":"0","border-radius":"17px 17px 6px 17px"});
      } else {
        set(bubble, {"margin-left":"0","margin-right":"auto"});
      }
      set(bubble.querySelector(".online-message-content"), {
        "margin":"0","padding":"0","font-size":"14px","line-height":"1.5",
        "overflow-wrap":"anywhere","white-space":"pre-wrap"
      });
      set(bubble.querySelector("small"), {
        "display":"flex","align-items":"center","flex-wrap":"wrap","gap":"5px",
        "margin":"0 0 9px","padding":"0","font-size":"11px","line-height":"1.3",
        "font-weight":"600","opacity":".9"
      });
      set(bubble.querySelector(".online-message-avatar"), {
        "display":"inline-grid","place-items":"center","flex":"0 0 28px",
        "width":"28px","height":"28px","border-radius":"50%",
        "background":"rgba(255,255,255,.13)","font-size":"17px","overflow":"hidden"
      });
      set(bubble.querySelector(".online-message-actions"), {
        "display":"flex","flex-wrap":"wrap","align-items":"center","gap":"7px",
        "margin-top":"10px","padding-top":"9px","border-top":"1px solid rgba(150,140,170,.22)"
      });
      bubble.querySelectorAll(".online-message-actions button").forEach(button => set(button, {
        "box-sizing":"border-box","min-width":"76px","min-height":"34px","height":"34px",
        "margin":"0","padding":"6px 11px","font-size":"12px","font-weight":"700",
        "line-height":"1.1","border-radius":"10px","flex":"0 1 auto",
        "white-space":"nowrap","cursor":"pointer"
      }));
      set(bubble.querySelector(".online-message-receipt"), {
        "display":"block","margin-top":"7px","font-size":"10px","line-height":"1.2","text-align":"right"
      });
      bubble.querySelectorAll(".online-message-content img, .online-message-content video").forEach(media => set(media, {
        "display":"block","width":"auto","max-width":"100%","max-height":"280px",
        "height":"auto","object-fit":"contain","border-radius":"12px","margin":"4px auto"
      }));
    };
    applyCompactRoomBubble(item);

    const time = message.created_at ? new Date(message.created_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    }) : "";

    item.innerHTML = `
      <small class="online-message-sender">
        <span class="online-message-avatar" aria-hidden="true">${safeText(avatar || "💜")}</span>
        <strong class="online-message-sender-name">${safeText(who || "Tambay")}</strong>
        <span class="online-message-time">· ${safeText(time)}</span>
      </small>
      <div class="online-message-content">${safeText(message.content)}</div>
      <div class="online-message-actions">${mine && !String(message.content || "").startsWith("[[PHOTO]]") && !String(message.content || "").startsWith("[[VOICE]]") && !String(message.content || "").startsWith("[[STICKER]]") ? `<button type="button" class="online-edit-button">✎ Edit</button>` : ""}<button type="button" class="online-reply-button">↩ Reply</button><button type="button" class="online-react-button" aria-label="React to message">☺ React</button>${mine && String(message.content || "").startsWith("[[PHOTO]]") ? `<button type="button" class="online-delete-photo-button">Delete for everyone</button>` : ""}</div>
      ${mine ? `<span class="online-message-receipt">${receiptMessageIds.has(id) ? "✓✓ Seen" : "✓ Sent"}</span>` : ""}
    `;
    // Apply action-button sizing only after Edit / Reply / React exist in the DOM.
    applyCompactRoomBubble(item);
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
  const { data, error } = await getCachedSignedMediaUrl("chat-voice", path);
  contentEl.textContent = "";
  if (!error && data?.signedUrl) {
    const voice = document.createElement("div");
    voice.className = "bt-dm-voice-card";
    const audio = document.createElement("audio");
    audio.preload = "none";
    audio.src = data.signedUrl;
    audio.className = "bt-dm-audio-engine";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "bt-dm-voice-play";
    play.textContent = "▶";
    play.setAttribute("aria-label", "Play voice message");
    const info = document.createElement("span");
    info.className = "bt-dm-voice-info";
    info.textContent = "Voice message · Tap to play";
    const download = document.createElement("a");
    download.className = "bt-dm-voice-download";
    download.href = data.signedUrl;
    download.download = "voice-message";
    download.textContent = "↓ Download";
    download.setAttribute("aria-label", "Download voice message");
    play.onclick = async () => {
      if (audio.paused) {
        try { await audio.play(); }
        catch (playError) { info.textContent = "Unable to play audio in this browser"; }
      } else audio.pause();
    };
    voice.onclick = event => {
      if (event.target.closest("a,button")) return;
      play.click();
    };
    audio.onplay = () => {
      play.textContent = "Ⅱ";
      play.setAttribute("aria-label", "Pause voice message");
      info.textContent = "Playing voice message…";
    };
    audio.onpause = () => {
      play.textContent = "▶";
      play.setAttribute("aria-label", "Play voice message");
      if (!audio.ended) info.textContent = "Voice message · Tap to play";
    };
    audio.onended = () => {
      play.textContent = "▶";
      play.setAttribute("aria-label", "Play voice message");
      info.textContent = "Voice message · Tap to replay";
    };
    audio.onerror = () => {
      info.textContent = "Voice message unavailable";
      play.disabled = true;
    };
    voice.append(audio, play, info, download);
    contentEl.appendChild(voice);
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
  const { data, error } = await getCachedSignedMediaUrl("chat-photos", path);
  contentEl.textContent = "";
  if (!error && data?.signedUrl) {
    const video = document.createElement("video"); video.src = data.signedUrl; video.controls = true; video.playsInline = true; video.preload = "none"; video.className = "online-chat-photo"; contentEl.appendChild(video);
  } else contentEl.textContent = "🎬 Video unavailable";
} else if (String(message.content || "").startsWith("[[PHOTO]]")) {
  const path = message.content.slice(9);

  const { data, error } = await getCachedSignedMediaUrl("chat-photos", path);

  contentEl.textContent = "";

  if (!error && data?.signedUrl) {
    const originalUrl = data.signedUrl;
    const display = await getMediaDisplayUrl("chat-photos", path, originalUrl);
    const img = document.createElement("img");
    img.crossOrigin = "anonymous";
    img.src = display.url;
    img.alt = "Chat photo";
    img.loading = "lazy";
    img.decoding = "async";
    img.className = "online-chat-photo";
    img.onclick = () => showPhotoPreview(originalUrl);
    generateMediaThumbnailAfterLoad(img, "chat-photos", path, display.isThumbnail);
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
    // Keep the newest message in view after every live or catch-up append.
    messageList.scrollTop = messageList.scrollHeight;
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
        ${person.photo_url ? '<img src="'+safeText(person.photo_url)+'" alt="" style="width:30px;height:30px;object-fit:cover;border-radius:50%;vertical-align:middle">' : safeText(person.avatar || "💜")}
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
    const roomId = currentRoom.id;
    const path = `${roomId}/${currentUser.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await client.storage.from("chat-voice").upload(path, blob, {
      contentType: mime, cacheControl: "1800", upsert: false
    });
    if (uploadError) throw uploadError;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: `[[VOICE]]${path}`,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id,room_id,user_id,content,created_at,reply_to").single();
    if (error) {
      await client.storage.from("chat-voice").remove([path]);
      throw error;
    }
    replyToMessage = null;
    renderReplyComposer();
    await appendMessage(insertedMessage, false, false);
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  let btPhotoDraft = null;
  let btPhotoDraftUrl = null;

  function closePhotoDraft() {
    const modal = document.getElementById("btPhotoSendPreview");
    if (modal) modal.remove();
    if (btPhotoDraftUrl) URL.revokeObjectURL(btPhotoDraftUrl);
    btPhotoDraftUrl = null;
    btPhotoDraft = null;
  }

  function openPhotoDraft(file, target, cameraInputId) {
    if (!file) return;
    if (!file.type?.startsWith("image/")) {
      status("Please choose an image.", true);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      status("Photo must be 5MB or smaller.", true);
      return;
    }
    closePhotoDraft();
    btPhotoDraft = { file, target, cameraInputId, conversationId: target === "dm" ? String(dmActiveConversation || "") : "" };
    btPhotoDraftUrl = URL.createObjectURL(file);
    const modal = document.createElement("div");
    modal.id = "btPhotoSendPreview";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Preview photo before sending");
    modal.innerHTML = `
      <div class="bt-photo-preview-card">
        <div class="bt-photo-preview-heading"><strong>Preview your photo</strong><button type="button" data-photo-cancel aria-label="Close preview">×</button></div>
        <img class="bt-photo-preview-image" alt="Photo ready to send">
        <p>Make sure this is the photo you want to share.</p>
        <div class="bt-photo-preview-actions">
          <button type="button" data-photo-retake>↻ Retake</button>
          <button type="button" data-photo-send>Send photo</button>
        </div>
      </div>`;
    const style = document.createElement("style");
    style.textContent = `
      #btPhotoSendPreview{position:fixed;inset:0;z-index:2147483647;background:rgba(8,5,18,.88);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box}
      #btPhotoSendPreview .bt-photo-preview-card{width:min(100%,460px);max-height:92dvh;overflow:auto;background:#211735;color:#fff;border:1px solid rgba(194,158,255,.35);border-radius:20px;padding:16px;box-shadow:0 20px 70px #0009}
      #btPhotoSendPreview .bt-photo-preview-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:1.05rem}
      #btPhotoSendPreview button{border:0;border-radius:12px;padding:11px 15px;font:inherit;font-weight:700;cursor:pointer;background:#bd9aff;color:#211432}
      #btPhotoSendPreview [data-photo-cancel]{font-size:24px;padding:3px 10px;background:rgba(255,255,255,.1);color:white}
      #btPhotoSendPreview .bt-photo-preview-image{display:block;width:100%;max-height:62dvh;object-fit:contain;margin:12px auto;border-radius:12px;background:#100b1c}
      #btPhotoSendPreview p{color:#d6c9e9;font-size:.9rem}
      #btPhotoSendPreview .bt-photo-preview-actions{display:flex;gap:10px}
      #btPhotoSendPreview .bt-photo-preview-actions button{flex:1}
      #btPhotoSendPreview [data-photo-retake]{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.2)}
      #btPhotoSendPreview button:disabled{opacity:.55;cursor:wait}
    `;
    modal.querySelector("img").src = btPhotoDraftUrl;
    modal.appendChild(style);
    modal.addEventListener("click", event => {
      if (event.target === modal || event.target.closest("[data-photo-cancel]")) closePhotoDraft();
      if (event.target.closest("[data-photo-retake]")) {
        const inputId = btPhotoDraft?.cameraInputId;
        closePhotoDraft();
        if (inputId) {
          const input = document.getElementById(inputId);
          if (input) { input.value = ""; input.click(); }
        }
      }
      if (event.target.closest("[data-photo-send]")) {
        const sendButton = modal.querySelector("[data-photo-send]");
        const draft = btPhotoDraft;
        if (!draft) return;
        sendButton.disabled = true;
        sendButton.textContent = "Sending…";
        Promise.resolve(draft.target === "dm"
          ? uploadDmMedia(draft.file, "photo", draft.conversationId)
          : sendPhoto(draft.file))
          .then(() => { closePhotoDraft(); status("Photo sent!"); })
          .catch(error => {
            sendButton.disabled = false;
            sendButton.textContent = "Send photo";
            let errorNote = modal.querySelector("[data-photo-error]");
            if (!errorNote) {
              errorNote = document.createElement("p");
              errorNote.dataset.photoError = "true";
              errorNote.setAttribute("role", "alert");
              errorNote.style.cssText = "color:#ffb4b4;font-weight:700;margin:8px 0";
              modal.querySelector(".bt-photo-preview-card").insertBefore(errorNote, modal.querySelector(".bt-photo-preview-actions"));
            }
            errorNote.textContent = error.message || "Photo couldn't be sent. Please try again.";
          });
      }
    });
    // Mount the photo draft beside the DM window at the document root.
    // The DM window is also mounted there with a maximum z-index; keeping the
    // preview as its later root-level sibling guarantees it paints above the
    // conversation instead of being trapped in the body stacking context.
    document.documentElement.appendChild(modal);
    modal.querySelector("[data-photo-send]").focus();
  }

  async function sendPhoto(file) {
  if (!client || !currentRoom || !currentUser) return;

  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Photo must be 5MB or smaller.");
  }

  const roomId = currentRoom.id;
  const prepared = await prepareChatPhotoForUpload(file);
  const path = `${roomId}/${currentUser.id}/${crypto.randomUUID()}.${prepared.extension}`;

  const { error: uploadError } = await client.storage
    .from("chat-photos")
    .upload(path, prepared.blob, {
      contentType: prepared.contentType,
      cacheControl: "1800",
      upsert: false
    });

  if (uploadError) throw uploadError;

  const { data: insertedPhoto, error } = await client.from("messages").insert({
    room_id: roomId,
    user_id: currentUser.id,
    content: `[[PHOTO]]${path}`
  }).select("id,room_id,user_id,content,created_at,reply_to").single();

  if (error) {
    await client.storage.from("chat-photos").remove([path]);
    throw error;
  }
  await appendMessage(insertedPhoto, false, false);
  notifyRoomMembers(roomId, insertedPhoto.id);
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
    }).select("id,room_id,user_id,content,created_at,reply_to").single();
    if (error) throw error;
    replyToMessage = null; renderReplyComposer();
    await appendMessage(insertedMessage, false, false);
    notifyRoomMembers(roomId, insertedMessage.id);
  }

  async function sendMemeToRoom(memeId) {
    if (!client || !currentRoom || !currentUser) throw new Error("Open a chatroom first.");
    if (!window.BTMemeCatalog?.some(item => item.id === memeId)) throw new Error("Meme not found.");
    const roomId = currentRoom.id;
    const { data: insertedMessage, error } = await client.from("messages").insert({
      room_id: roomId, user_id: currentUser.id, content: "[[MEME]]" + memeId,
      ...(replyToMessage ? { reply_to: replyToMessage.id } : {})
    }).select("id,room_id,user_id,content,created_at,reply_to").single();
    if (error) throw error;
    replyToMessage = null; renderReplyComposer();
    await appendMessage(insertedMessage, false, false);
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
    }).select("id,room_id,user_id,content,created_at,reply_to").single();
    if (error) throw error;
    replyToMessage = null;
    renderReplyComposer();
    await appendMessage(insertedMessage, false, false);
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
      const storageResult = await client.storage.from("chat-photos").remove([path, mediaThumbnailPath(path)]); item.remove(); messageIds.delete(String(message.id));
      status(storageResult.error ? "Photo removed from chat; storage cleanup needs attention." : "Photo deleted for everyone.");
    } catch (error) { if (button) button.disabled = false; status(error.message || "Photo could not be deleted.", true); }
  }
  async function leaveRoom(updateStatus = true) {
    // Return to the destination immediately. Realtime channel removal and
    // typing cleanup are best-effort background work; neither may block Back.
    clearTimeout(typingTimer);
    typingTimer = null;
    const channelToRemove = roomChannel;
    // Removing the old realtime channel also clears its presence state.
    // Do not await or schedule a typing broadcast against a channel being closed.
    isTyping = false;
    roomChannel = null;
    typingUsers.forEach(person => clearTimeout(person.timer));
    typingUsers.clear();
    if ($("onlineTypingIndicator")) $("onlineTypingIndicator").textContent = "";
    currentRoom = null;
    if (updateStatus) saveActiveRoom(null);
    $("onlineRoom").style.display = "none";
    $("onlineRoom").classList.remove("bt-room-maximized");
    section.classList.remove("bt-room-open");
    section.querySelector(".bt-room-options")?.removeAttribute("open");
    renderRoomList();
    const roomLayer = document.getElementById("btRoomConversationLayer");
    const returningToRoomInbox = !!(
      window.__btRoomInboxReturnActive ||
      window.__btRoomOpenedFromInbox ||
      document.body.classList.contains("bt-room-conversation-open") ||
      (roomLayer && !roomLayer.hidden)
    );
    if (updateStatus && returningToRoomInbox) {
      window.__btRoomOpenedFromInbox = false;
      window.__btRoomInboxReturnActive = false;
      window.__btCloseRoomConversationLayer?.();
      window.__btCloseChatroomPage?.();
      try { history.replaceState({ view: "community", lounge: "hub" }, "", "#community"); } catch (_) {}
      window.__btShowRoomInboxScreen?.();
      status("Back to Room Inbox. Your room membership is saved.");
    } else if (updateStatus && client) {
      status("Back to Chatroom. Your room membership is saved.");
    }
    if (channelToRemove && client) {
      Promise.resolve(client.removeChannel(channelToRemove)).catch(error =>
        console.warn("Could not cleanly remove the previous room channel:", error)
      );
    }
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
  $("accountOpen").onclick = async () => {
  const message = $("accountStatus");

  // Re-check the persisted Supabase session when the account chip is tapped.
  // This prevents a cached profile name from looking signed in after a stale
  // or expired session has already become invalid.
  try {
    const authClient = client || await ensureSupabaseClient();
    const { data: latestSession, error: sessionCheckError } = await authClient.auth.getSession();
    if (sessionCheckError) {
      const sessionMessage = String(sessionCheckError.message || "");
      if (/session not found|refresh token.*not found|invalid refresh token/i.test(sessionMessage)) {
        currentUser = null;
      } else {
        message.textContent = "I couldn't verify your account session. Please check your connection and try again.";
        $("accountDialog").showModal();
        return;
      }
    } else {
      currentUser = latestSession.session?.user || null;
    }
  } catch (sessionCheckError) {
    console.warn("Account session recheck failed:", sessionCheckError);
    message.textContent = "I couldn't verify your account session. Please check your connection and try again.";
    $("accountDialog").showModal();
    return;
  }

  const signedIn = !!currentUser && !currentUser.is_anonymous;
  document.documentElement.dataset.btAuthState = signedIn ? "signed-in" : "signed-out";
  if (!signedIn) {
    const chipName = $("accountOpen")?.querySelector(".account-chip-name");
    if (chipName) chipName.textContent = "Log in";
  }

  if (signedIn) {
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
    message.textContent = "Connecting to your account...";
    const authClient = await ensureSupabaseClient();
    message.textContent = "Logging in...";

    const { data: loginData, error } = await authClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (!loginData?.session || !loginData?.user) {
      throw new Error("Login was accepted but no active session was returned. Please check your email verification and try again.");
    }

    message.textContent = "Welcome back! Reconnecting your Tambayan... 💜";
    try { sessionStorage.removeItem("tambayanWelcomeShown"); } catch (_) {}

    // Continue in the existing page/client instead of immediately reloading.
    // This avoids a login loop when the browser's next page load races session
    // restoration, while initialize() still verifies the persisted auth session.
    await initialize();
    if (!currentUser || currentUser.id !== loginData.user.id) {
      throw new Error("Your login succeeded, but the app could not restore that session. Please try again once the connection is stable.");
    }

    // A startup-recovery screen may have set auth-locked before the user
    // successfully signed in. Explicitly release that temporary gate only
    // after the authenticated session has been verified.
    const authRoot = document.documentElement;
    authRoot.classList.remove("auth-checking", "auth-locked", "welcome-open");
    authRoot.dataset.btAuthState = "signed-in";
    const welcomeScreen = $("welcomeUniverse");
    if (welcomeScreen) {
      welcomeScreen.hidden = true;
      welcomeScreen.style.display = "none";
      welcomeScreen.setAttribute("aria-hidden", "true");
    }
    const accountDialog = $("accountDialog");
    if (accountDialog?.open) accountDialog.close();
  } catch (error) {
    if (error?.code === "email_not_confirmed" || /email not confirmed/i.test(String(error?.message || ""))) {
      message.textContent = "Your email is not confirmed yet. If tapping the confirmation email only opens the app, the link hasn't completed verification. Please don't create another account or keep requesting emails; use the newest confirmation link.";
    } else {
      message.textContent = error.message;
    }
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
    message.textContent = "Connecting to your account...";
    const authClient = await ensureSupabaseClient();
    message.textContent = "Creating your account...";

    // Flush the previous account's debounced save before changing identities.
    await flushPlayerProgressSync();

    // A signup must create a separate Supabase user.
    // Sign out any current guest/account first so its identity and progress
    // are never converted into, or carried into, the new email account.
    await disableCurrentDevicePushNotifications();
    const { error: signOutError } = await authClient.auth.signOut();
    if (signOutError) throw signOutError;
    currentUser = null;
    document.documentElement.dataset.btAuthState = "signed-out";
    if (window.tambayanProgress) window.tambayanProgress.accountProgressReady = false;

    const { data, error } = await authClient.auth.signUp({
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
      // A push provider can invalidate an endpoint (HTTP 404/410). The
      // server removes that stale row, but the browser may still temporarily
      // return the old PushSubscription. Do not blindly upsert that same
      // endpoint again: check whether this exact device endpoint is still
      // registered for this account, and renew it if the server removed it.
      let subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        const { data: existingRegistration, error: lookupError } = await client
          .from("push_subscriptions")
          .select("endpoint")
          .eq("user_id", currentUser.id)
          .eq("endpoint", subscription.endpoint)
          .maybeSingle();
        if (lookupError) throw lookupError;

        if (!existingRegistration) {
          console.info("Push endpoint is no longer registered on the server; renewing this device subscription.");
          await subscription.unsubscribe();
          subscription = null;
        }
      }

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

  function handleRoomInboxBack(event) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    // This control belongs to the opened conversation, not the Back button
    // on the Room Inbox list. Force the destination screen first; do not make
    // navigation depend on leaveRoom() or the legacy route stack.
    const inbox = document.getElementById("btRoomInboxScreen");
    const roomLayer = document.getElementById("btRoomConversationLayer");
    const chatroomPage = document.getElementById("btChatroomPage");
    const onlinePanel = document.getElementById("onlineTambayan");

    if (!inbox) {
      console.error("[BT ROOM] Room Inbox screen is missing; cannot navigate back.");
      return;
    }

    if (roomLayer && onlinePanel && chatroomPage && onlinePanel.parentElement === roomLayer) {
      chatroomPage.appendChild(onlinePanel);
    }
    if (roomLayer) roomLayer.hidden = true;
    if (chatroomPage) chatroomPage.hidden = true;
    document.body.classList.remove("bt-chatroom-page-open", "bt-room-conversation-open");
    document.body.classList.add("bt-room-inbox-screen-open");

    inbox.hidden = false;
    inbox.style.setProperty("position", "fixed", "important");
    inbox.style.setProperty("inset", "0", "important");
    inbox.style.setProperty("width", "100vw", "important");
    inbox.style.setProperty("height", "100dvh", "important");
    inbox.style.setProperty("z-index", "2147483647", "important");
    inbox.style.setProperty("display", "flex", "important");
    inbox.style.setProperty("pointer-events", "auto", "important");

    window.__btRoomInboxReturnActive = false;
    window.__btRoomOpenedFromInbox = false;
    try { saveActiveRoom(null); } catch (error) {
      console.warn("[BT ROOM] Could not clear active-room marker:", error);
    }

    // Clean up the live channel only after the list is visible. This call
    // deliberately uses leaveRoom(false), which does not remove membership
    // and cannot run its older navigation branch.
    try {
      const cleanup = leaveRoom(false);
      cleanup?.catch?.(error => console.warn("[BT ROOM] Room cleanup failed:", error));
    } catch (error) {
      console.warn("[BT ROOM] Room cleanup failed:", error);
    }

    // Refresh the list after the screen is already restored.
    try { window.__btShowRoomInboxScreen?.(); } catch (error) {
      console.warn("[BT ROOM] Inbox refresh failed:", error);
    }
    inbox.hidden = false;
    inbox.style.setProperty("display", "flex", "important");
    inbox.style.setProperty("pointer-events", "auto", "important");
  }

  // Capture at window level so this still works if the conversation header
  // re-parents or recreates its button. Match only #onlineLeaveRoom; the
  // separate #btRoomInboxBack list-screen button is never intercepted.
  window.addEventListener("click", event => {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    const backToInbox = target?.closest("#onlineLeaveRoom");
    if (!backToInbox) return;

    const roomLayer = document.getElementById("btRoomConversationLayer");
    const cameFromRoomInbox = !!(
      window.__btRoomOpenedFromInbox ||
      window.__btRoomInboxReturnActive ||
      document.body.classList.contains("bt-room-conversation-open") ||
      (roomLayer && !roomLayer.hidden)
    );
    if (!cameFromRoomInbox) return;

    handleRoomInboxBack(event);
  }, true);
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
function handleRoomPhotoSelection(event) {
  const file = event.target.files?.[0];
  const isCamera = event.target.id === "onlineCameraInput";
  event.target.value = "";
  if (file) openPhotoDraft(file, "room", isCamera ? "onlineCameraInput" : null);
}
$("onlinePhotoInput").addEventListener("change", handleRoomPhotoSelection);
$("onlineCameraInput").addEventListener("change", handleRoomPhotoSelection);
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


  // Room conversation: a stable Messenger-like shell with a clear header,
  // a genuinely scrollable message history, and an uncluttered composer.
  const roomConversationFinishStyle = document.createElement("style");
  roomConversationFinishStyle.textContent = `
    #onlineRoom.bt-room-maximized {
      background:linear-gradient(160deg,#211735 0%,#171126 72%,#211832 100%) !important;
      color:#f8f3ff !important;
    }
    #onlineRoom.bt-room-maximized .online-room-top {
      display:block !important;
      flex:0 0 auto !important;
      padding:calc(env(safe-area-inset-top) + 8px) max(12px,env(safe-area-inset-right)) 10px max(12px,env(safe-area-inset-left)) !important;
      border:0 !important;
      border-bottom:1px solid rgba(213,185,255,.16) !important;
      border-radius:0 !important;
      background:rgba(30,22,46,.98) !important;
      box-shadow:0 5px 20px rgba(0,0,0,.18) !important;
    }
    #onlineRoom.bt-room-maximized .bt-room-chat-header {
      display:flex !important;align-items:center !important;gap:12px !important;
      width:100% !important;min-width:0 !important;min-height:48px !important;
    }
    #onlineRoom.bt-room-maximized .bt-room-chat-header > #onlineLeaveRoom {
      display:inline-flex !important;align-items:center !important;justify-content:center !important;
      flex:0 0 42px !important;width:42px !important;min-width:42px !important;height:42px !important;
      margin:0 !important;padding:0 !important;border:1px solid rgba(255,255,255,.16) !important;
      border-radius:13px !important;background:rgba(255,255,255,.08) !important;
      color:#fff !important;font-size:23px !important;box-shadow:none !important;
    }
    #onlineRoom.bt-room-maximized .bt-room-title-block {
      display:block !important;flex:1 1 auto !important;min-width:0 !important;
      margin:0 !important;padding:0 !important;
    }
    #onlineRoom.bt-room-maximized .bt-room-title-block > .online-muted {
      display:none !important;
    }
    #onlineRoom.bt-room-maximized #onlineRoomTitle {
      display:block !important;min-width:0 !important;margin:0 !important;
      overflow:hidden !important;text-overflow:ellipsis !important;white-space:nowrap !important;
      color:#fff !important;font-size:16px !important;font-weight:800 !important;line-height:1.25 !important;
    }
    #onlineRoom.bt-room-maximized #onlineRoomCode {
      display:block !important;margin:3px 0 0 !important;padding:0 !important;
      border:0 !important;background:none !important;color:#c8b6e3 !important;
      font-size:10px !important;letter-spacing:.12em !important;
    }
    #onlineRoom.bt-room-maximized .bt-room-header-actions {
      position:relative !important;display:flex !important;align-items:center !important;
      justify-content:flex-end !important;gap:7px !important;flex:0 0 auto !important;
    }
    #onlineRoom.bt-room-maximized .bt-room-header-actions > [data-open-media-album="room"],
    #onlineRoom.bt-room-maximized .bt-room-more-button {
      display:inline-flex !important;align-items:center !important;justify-content:center !important;
      flex:0 0 42px !important;width:42px !important;min-width:42px !important;height:42px !important;
      margin:0 !important;padding:0 !important;border:1px solid rgba(255,255,255,.16) !important;
      border-radius:13px !important;background:rgba(169,139,255,.18) !important;
      color:#f8f3ff !important;font-size:19px !important;box-shadow:none !important;
    }
    #onlineRoom.bt-room-maximized .bt-room-more-button {font-size:25px !important;line-height:1 !important}
    #onlineRoom.bt-room-maximized .bt-room-more-menu {
      position:absolute !important;top:calc(100% + 8px) !important;right:0 !important;z-index:10030 !important;
      display:flex !important;flex-direction:column !important;gap:7px !important;
      width:min(250px,calc(100vw - 32px)) !important;max-height:min(65dvh,440px) !important;
      overflow:auto !important;padding:10px !important;box-sizing:border-box !important;
      border:1px solid rgba(211,188,246,.25) !important;border-radius:16px !important;
      background:#21182f !important;box-shadow:0 16px 40px rgba(0,0,0,.42) !important;
    }
    #onlineRoom.bt-room-maximized .bt-room-more-menu[hidden] {display:none !important}
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu {
      position:fixed!important;left:12px!important;right:12px!important;top:auto!important;
      bottom:calc(env(safe-area-inset-bottom) + 112px)!important;z-index:10060!important;
      width:auto!important;max-width:520px!important;margin:0 auto!important;
      max-height:min(58dvh,480px)!important;overflow-y:auto!important;overflow-x:hidden!important;
      overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important;
      box-sizing:border-box!important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu[hidden] {display:none!important}
    #onlineRoom.bt-room-maximized .bt-room-more-menu > button {
      display:flex !important;align-items:center !important;justify-content:flex-start !important;
      width:100% !important;min-width:0 !important;min-height:42px !important;
      margin:0 !important;padding:10px 12px !important;box-sizing:border-box !important;
      border:1px solid rgba(255,255,255,.12) !important;border-radius:11px !important;
      background:rgba(255,255,255,.07) !important;color:#fff !important;text-align:left !important;
      box-shadow:none !important;
    }
    #onlineRoom.bt-room-maximized .online-columns {
      flex:1 1 0 !important;min-height:0 !important;height:0 !important;
      display:flex !important;overflow:hidden !important;margin:0 !important;
      padding:0 !important;background:transparent !important;
    }
    #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
      display:flex !important;flex:1 1 auto !important;flex-direction:column !important;
      min-width:0 !important;min-height:0 !important;height:100% !important;
      margin:0 !important;padding:12px max(12px,env(safe-area-inset-right)) 10px max(12px,env(safe-area-inset-left)) !important;
      border:0 !important;border-radius:0 !important;background:transparent !important;
      overflow:hidden !important;box-sizing:border-box !important;
    }
    #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child > h3 {
      display:none !important;
    }
    #onlineRoom.bt-room-maximized #onlineOlderMessagesStatus {
      flex:0 0 auto !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessages {
      display:flex !important;flex:1 1 0 !important;min-height:0 !important;
      width:100% !important;height:auto !important;max-height:none !important;
      overflow-x:hidden !important;overflow-y:auto !important;
      padding:14px 4px !important;gap:12px !important;
      overscroll-behavior:contain !important;-webkit-overflow-scrolling:touch !important;
    }
    #onlineRoom.bt-room-maximized #onlineTypingIndicator {
      flex:0 0 auto !important;min-height:0 !important;margin:2px 2px 6px !important;
      padding:0 !important;color:#d7c2f5 !important;font-size:12px !important;
    }
    #onlineRoom.bt-room-maximized #onlineTypingIndicator:empty {display:none !important}
    #onlineRoom.bt-room-maximized #onlineReplyComposer {
      flex:0 0 auto !important;min-width:0 !important;margin:0 0 8px !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm {
      display:flex !important;flex:0 0 auto !important;flex-direction:column !important;
      align-items:stretch !important;gap:9px !important;width:100% !important;
      min-width:0 !important;margin:0 !important;padding:10px !important;
      border:1px solid rgba(207,179,255,.2) !important;border-radius:18px !important;
      background:rgba(38,29,56,.98) !important;box-shadow:0 8px 24px rgba(0,0,0,.18) !important;
      overflow:visible !important;box-sizing:border-box !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm > #onlineMessageInput {
      display:block !important;order:0 !important;flex:0 0 auto !important;
      width:100% !important;min-width:0 !important;max-width:100% !important;
      height:48px !important;min-height:48px !important;max-height:48px !important;
      margin:0 !important;padding:11px 14px !important;box-sizing:border-box !important;
      border:1px solid rgba(203,174,255,.28) !important;border-radius:13px !important;
      background:rgba(12,8,25,.68) !important;color:#fff !important;
      font-size:16px !important;line-height:1.35 !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm > #onlineMessageInput::placeholder {color:#a99ab9 !important}
    #onlineRoom.bt-room-maximized #onlineMessageForm > .online-compose-actions {
      display:flex !important;flex:0 0 auto !important;flex-direction:row !important;
      align-items:center !important;justify-content:flex-start !important;flex-wrap:nowrap !important;
      gap:8px !important;width:100% !important;min-width:0 !important;margin:0 !important;
      padding:0 !important;overflow:visible !important;box-sizing:border-box !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-toggle,
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton {
      display:inline-flex !important;flex:0 0 42px !important;align-items:center !important;
      justify-content:center !important;width:42px !important;min-width:42px !important;
      max-width:42px !important;height:42px !important;min-height:42px !important;
      margin:0 !important;padding:0 !important;border:1px solid rgba(213,185,255,.22) !important;
      border-radius:12px !important;background:rgba(169,139,255,.2) !important;
      color:#fff !important;box-shadow:none !important;font-size:18px !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-toggle {
      flex:0 0 auto !important;width:auto !important;min-width:76px !important;
      padding:0 12px !important;font-size:12px !important;font-weight:800 !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > button[type="submit"] {
      display:inline-flex !important;align-items:center !important;justify-content:center !important;
      flex:0 0 66px !important;width:66px !important;min-width:66px !important;
      height:42px !important;min-height:42px !important;margin:0 0 0 auto !important;
      padding:0 12px !important;border:0 !important;border-radius:12px !important;
      background:linear-gradient(135deg,#d0b2ff,#a47af0) !important;
      color:#241735 !important;font-size:13px !important;font-weight:800 !important;
      box-shadow:none !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu {
      bottom:calc(100% + 8px) !important;left:0 !important;right:auto !important;
    }
    #onlineRoom.bt-room-maximized .online-reactions {
      flex:0 0 auto !important;max-height:min(22dvh,180px) !important;
      overflow-y:auto !important;margin:7px 0 0 !important;
    }
    #onlineRoom.bt-room-maximized #onlineVoiceRecordingStatus,
    #onlineRoom.bt-room-maximized #onlineVoicePreview {
      flex:0 0 auto !important;margin:6px 0 !important;
    }
    #onlineRoom.bt-room-maximized .online-compose-actions > label {
      cursor:pointer !important;
    }
    @media(max-width:760px) {
      #onlineRoom.bt-room-maximized .bt-room-chat-header {gap:8px !important}
      #onlineRoom.bt-room-maximized .bt-room-header-actions {gap:6px !important}
      #onlineRoom.bt-room-maximized .bt-room-header-actions > [data-open-media-album="room"],
      #onlineRoom.bt-room-maximized .bt-room-more-button,
      #onlineRoom.bt-room-maximized .bt-room-chat-header > #onlineLeaveRoom {
        flex-basis:38px !important;width:38px !important;min-width:38px !important;height:38px !important;
      }
      #onlineRoom.bt-room-maximized .bt-room-title-block {flex:1 1 0 !important}
      #onlineRoom.bt-room-maximized #onlineRoomTitle {font-size:14px !important}
      #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
        padding:8px max(9px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(9px,env(safe-area-inset-left)) !important;
      }
      #onlineRoom.bt-room-maximized #onlineMessageForm {padding:8px !important;gap:8px !important}
      #onlineRoom.bt-room-maximized #onlineMessageForm > #onlineMessageInput {
        height:46px !important;min-height:46px !important;max-height:46px !important;
      }
      #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-toggle,
      #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
      #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton {
        flex-basis:40px !important;width:40px !important;min-width:40px !important;
        max-width:40px !important;height:40px !important;min-height:40px !important;
      }
      #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-toggle {
        flex-basis:auto !important;width:auto !important;min-width:72px !important;
      }
      #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > button[type="submit"] {
        flex-basis:60px !important;width:60px !important;min-width:60px !important;
        height:40px !important;min-height:40px !important;
      }
    }
    @media(prefers-reduced-motion:reduce) {
      #onlineRoom.bt-room-maximized * {scroll-behavior:auto !important;transition:none !important}
    }
  `;
  document.head.appendChild(roomConversationFinishStyle);

  initialize().catch(async (startupError) => {
    console.error("[BT AUTH] Startup/session restoration failed:", startupError);

    // A startup/network error is not proof that the user signed out.
    // Re-read the persisted session before showing the login flow.
    let restoredUser = currentUser && !currentUser.is_anonymous ? currentUser : null;
    let sessionCheckFailed = false;
    if (!restoredUser) {
      if (!client?.auth) {
        sessionCheckFailed = true;
      } else {
        try {
          const recovery = await withStartupTimeout(
            client.auth.getSession(),
            "Account session recovery",
            8000
          );
          if (recovery.error) throw recovery.error;
          restoredUser = recovery.data?.session?.user || null;
        } catch (recoveryError) {
          sessionCheckFailed = true;
          console.warn("[BT AUTH] Could not verify the saved session yet:", recoveryError);
        }
      }
    }

    const root = document.documentElement;
    root.classList.remove("auth-checking");
    const gate = $("authGate");
    if (gate) gate.style.display = "none";

    if (restoredUser && !restoredUser.is_anonymous) {
      // Preserve the signed-in state and never ask for another login just
      // because a secondary startup step failed.
      currentUser = restoredUser;
      root.classList.remove("auth-locked");
      root.dataset.btAuthState = "signed-in";
      showWelcomeUniverse({ force: true });
      status("Your account is still signed in. The app had a temporary startup problem; refresh when your connection is stable. Your saved progress is safe. 💜", true);
      return;
    }

    if (sessionCheckFailed) {
      // Keep account data locked, but do not label an unverified session as
      // signed out or prompt the user to log in repeatedly.
      root.classList.add("auth-locked");
      root.dataset.btAuthState = "session-recovery";
      showWelcomeUniverse({ force: true });
      status("We couldn't verify your saved login right now. This does not mean you were logged out. Check your connection and refresh to reconnect. 💜", true);
      return;
    }

    // Only a confirmed empty session should open the signed-out login flow.
    root.classList.add("auth-locked");
    root.dataset.btAuthState = "signed-out";
    const dialog = $("accountDialog");
    showWelcomeUniverse({
      force: true,
      onEnter: () => {
        if (!dialog || dialog.open) return;
        $("accountTitle").textContent = "Welcome to Tambayan Universe 💜";
        $("accountDescription").textContent = "Log in or create an account to enter your own Tambayan Universe.";
        $("accountEmail").style.display = "";
        $("accountPassword").style.display = "";
        $("accountLogin").style.display = "";
        $("accountSignup").style.display = "";
        $("accountForgot").style.display = "";
        $("accountNewPasswordLabel").style.display = "none";
        $("accountNewPassword").style.display = "none";
        $("accountChangePassword").style.display = "none";
        $("accountStatus").textContent = "Your session is no longer active. Please log in again.";
        dialog.showModal();
        window.setTimeout(() => $("accountEmail")?.focus(), 80);
      }
    });
  });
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
      grid-template-columns: minmax(0,1fr);
      gap: 14px;
      padding: clamp(14px,2.5vw,24px);
      background: linear-gradient(155deg,#201832 0%,#171222 70%,#1c1729 100%);
      border: 1px solid rgba(203,177,235,.2);
      border-radius: 22px;
    }
    #onlineTambayan .online-panel > .online-muted { grid-column: 1/-1; margin: 0; }
    #onlineTambayan .online-grid {
      grid-column: 1/-1;
      display: grid;
      grid-template-columns: repeat(2,minmax(0,1fr));
      gap: 12px;
      margin: 0;
    }
    #onlineTambayan .online-entry-card {
      min-width: 0;
      padding: 16px;
      border: 1px solid rgba(203,177,235,.15);
      border-radius: 15px;
      background: rgba(255,255,255,.035);
    }
    #onlineTambayan .online-profile-box { grid-column: 1/-1; }
    #onlineTambayan .online-grid > div,
    #onlineTambayan .online-profile-box,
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
    #onlineTambayan .online-profile-box h3,
    #onlineTambayan #onlineAccountBox h3,
    #onlineTambayan #onlineMyRoomsBox h3,
    #onlineTambayan .online-columns h3 {
      margin: 0 0 9px;
      font-size: 1rem;
      color: #f1e9fa;
    }
    #onlineTambayan #onlineAccountBox {
      grid-column: 1/-1;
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
    #onlineTambayan .online-camera-button { background:linear-gradient(135deg,#e1c7ff,#b58bff); }
    #onlineTambayan .online-reactions { padding-top: 10px; }
    #onlineTambayan :is(input,button):focus-visible {
      outline: 2px solid #d6baff;
      outline-offset: 2px;
    }
    @media(max-width:760px) {
      #onlineTambayan .online-panel { gap: 11px; padding: 12px; }
      #onlineTambayan .online-grid { grid-column: 1/-1; grid-template-columns: 1fr; }
      #onlineTambayan #onlineAccountBox,
      #onlineTambayan .online-profile-box { grid-column: 1/-1; }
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
    /* The Chatroom picker uses the same two-column tile structure as the DM picker. */
    #onlineChatThemePanel {
      display:block;box-sizing:border-box;width:100%;min-width:0;margin:12px 0 0;padding:12px;
      border:1px solid var(--bt-room-border,#c8b5dc);border-radius:14px;
      background:var(--bt-room-panel,#f2eafa);color:var(--bt-room-fg,#493657);
      box-shadow:0 8px 22px rgba(30,18,42,.12);
    }
    #onlineChatThemePanel[hidden] {display:none!important}
    #onlineChatThemePanel .bt-dm-theme-panel-title {
      display:flex;justify-content:space-between;align-items:center;gap:8px;
      margin:0 0 10px;padding:0;color:var(--bt-room-fg,#493657);
      font-size:12px;line-height:1.3;
    }
    #onlineChatThemePanel .bt-dm-theme-panel-title strong {font-weight:700;color:inherit}
    #onlineChatThemePanel .bt-dm-theme-panel-title span {font-size:10px;opacity:.72;color:inherit;text-align:right}
    #onlineChatThemePanel .bt-dm-theme-options {
      display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%;margin:0;padding:0;
    }
    #onlineChatThemePanel .bt-dm-theme-choice {
      display:flex;align-items:center;justify-content:flex-start;gap:8px;
      box-sizing:border-box;width:100%;min-width:0;min-height:42px;height:auto;
      margin:0;padding:8px 10px;border:1px solid color-mix(in srgb,var(--bt-room-fg,#493657) 22%,transparent);
      border-radius:11px;background:color-mix(in srgb,var(--bt-room-fg,#493657) 7%,var(--bt-room-panel,#f2eafa));
      color:var(--bt-room-fg,#493657);font:600 11px/1.2 system-ui,sans-serif;
      text-align:left;white-space:normal;box-shadow:none;
    }
    #onlineChatThemePanel .bt-dm-theme-choice.active,
    #onlineChatThemePanel .bt-dm-theme-choice[aria-pressed="true"] {
      outline:2px solid var(--bt-room-mine,#9c79c9);outline-offset:1px;
      border-color:transparent;background:color-mix(in srgb,var(--bt-room-mine,#9c79c9) 18%,var(--bt-room-panel,#f2eafa));
    }
    #onlineChatThemePanel .bt-dm-theme-swatch {
      display:block;flex:0 0 21px;width:21px;height:21px;
      border:1px solid #8888;border-radius:50%;box-shadow:inset 0 0 0 1px #ffffff22;
    }
    @media(max-width:380px) {
      #onlineTambayan .online-chat-theme-panel .online-chat-theme-options {
        grid-template-columns:repeat(2,minmax(0,1fr));
      }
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


  // Unified Tools dropdown for the Online Tambayan composer.
  const mobileComposer = document.querySelector("#onlineTambayan #onlineMessageForm");
  if (mobileComposer && !mobileComposer.querySelector(".online-compose-actions")) {
    const photoLabel = mobileComposer.querySelector(".online-photo-button:not(.online-camera-button)");
    const cameraLabel = mobileComposer.querySelector(".online-camera-button");
    const emojiButton = mobileComposer.querySelector("#onlineEmojiToggle");
    const micButton = mobileComposer.querySelector("#onlineVoiceRecordButton");
    const sendButton = mobileComposer.querySelector('button[type="submit"]');
    const tools = document.createElement("div");
    tools.className = "online-compose-actions";
    const toggle = document.createElement("button");
    toggle.type = "button"; toggle.className = "online-tools-toggle";
    toggle.id = "onlineToolsToggle"; toggle.textContent = "＋ Tools";
    toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-controls", "onlineToolsMenu");
    const menu = document.createElement("div");
    menu.className = "online-tools-menu"; menu.id = "onlineToolsMenu"; menu.hidden = true;
    // Give the two upload actions the same clear text-label treatment as Stickers and Meme.
    if (photoLabel) {
      photoLabel.textContent = "🖼️ Gallery";
      photoLabel.title = "Choose a photo from your gallery";
      photoLabel.setAttribute("aria-label", "Choose a photo from your gallery");
    }
    if (cameraLabel) {
      cameraLabel.textContent = "📷 Camera";
      cameraLabel.title = "Take a photo with your camera";
      cameraLabel.setAttribute("aria-label", "Take a photo with your camera");
    }
    [photoLabel, cameraLabel, emojiButton].forEach(control => {
      if (control) menu.appendChild(control);
    });
    if (micButton) tools.appendChild(micButton);
    // Sticker and Meme controls may be injected by their own modules after this
    // composer initializes, so collect them now and whenever the composer changes.
    const moveExtraToolsIntoMenu = () => {
      mobileComposer.querySelectorAll(".bt-meme-open,.bt-sticker-open").forEach(control => {
        if (!menu.contains(control)) menu.appendChild(control);
      });
    };
    moveExtraToolsIntoMenu();
    tools.append(toggle, menu);
    if (sendButton) tools.appendChild(sendButton);
    mobileComposer.appendChild(tools);
    const closeTools = () => { menu.hidden = true; toggle.setAttribute("aria-expanded", "false"); };
    toggle.addEventListener("click", () => {
      menu.hidden = !menu.hidden;
      toggle.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
    });
    menu.addEventListener("click", event => {
      const action = event.target.closest("label,button");
      if (!action) return;
      if (action === emojiButton) {
        if (emojiPanel) emojiPanel.hidden = false;
        emojiButton.setAttribute("aria-expanded", "true");
        closeTools();
      } else {
        closeTools();
      }
    });
    if (window.MutationObserver) {
      const toolsObserver = new MutationObserver(() => moveExtraToolsIntoMenu());
      toolsObserver.observe(mobileComposer, { childList: true, subtree: true });
    }
    document.addEventListener("click", event => { if (!tools.contains(event.target)) closeTools(); });
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeTools(); });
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

  const unifiedRoomToolsStyle = document.createElement("style");
  unifiedRoomToolsStyle.textContent = `
    #onlineTambayan #onlineMessageForm .online-compose-actions {position:relative !important;display:flex !important;align-items:center !important;justify-content:flex-end !important;gap:8px !important;width:100% !important;min-width:0 !important;flex:0 0 auto !important;overflow:visible !important}
    #onlineTambayan #onlineMessageForm .online-tools-toggle {display:inline-flex !important;align-items:center !important;justify-content:center !important;min-width:48px !important;min-height:44px !important;padding:8px 13px !important;border:1px solid rgba(255,255,255,.28) !important;border-radius:12px !important;background:rgba(119,80,160,.18) !important;color:inherit !important;font-size:14px !important;font-weight:700 !important;white-space:nowrap !important}
    #onlineTambayan #onlineMessageForm .online-tools-menu {position:absolute !important;left:0 !important;bottom:calc(100% + 8px) !important;z-index:10020 !important;display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:7px !important;width:min(240px,calc(100vw - 64px)) !important;padding:10px !important;border:1px solid rgba(190,160,225,.55) !important;border-radius:14px !important;background:#21182f !important;color:#fff !important;box-shadow:0 12px 34px rgba(0,0,0,.35) !important;box-sizing:border-box !important}
    #onlineTambayan #onlineMessageForm .online-tools-menu[hidden] {display:none !important}
    #onlineTambayan #onlineMessageForm .online-tools-menu > label,#onlineTambayan #onlineMessageForm .online-tools-menu > button {display:flex !important;align-items:center !important;justify-content:center !important;min-width:0 !important;min-height:42px !important;margin:0 !important;padding:8px !important;border:1px solid rgba(255,255,255,.14) !important;border-radius:10px !important;background:rgba(255,255,255,.10) !important;color:#fff !important;font-size:14px !important;white-space:nowrap !important}
    #onlineTambayan #onlineMessageForm .online-tools-menu > input[type=file] {display:none !important}
    #onlineTambayan #onlineMessageForm button[type=submit] {flex:0 0 auto !important;min-width:68px !important;min-height:44px !important;margin:0 !important;white-space:nowrap !important}
    #onlineTambayan .online-reactions {max-height:min(30vh,220px) !important;overflow:auto !important;margin-top:8px !important;border-radius:12px !important}
    #onlineTambayan .online-reactions[hidden] {display:none !important}
    @media(max-width:760px) {#onlineTambayan #onlineMessageForm .online-compose-actions {justify-content:flex-start !important}}
  `;

  document.head.appendChild(unifiedRoomToolsStyle);


  // ROOM COMPOSER — keep the writing field roomy and use the same compact
  // Tools / emoji / voice / Send action row as the Private Messages composer.
  const roomComposerDmLayoutStyle = document.createElement("style");
  roomComposerDmLayoutStyle.textContent = `
    #onlineTambayan #onlineMessageForm.online-compose {
      display:flex !important;
      flex-direction:column !important;
      align-items:stretch !important;
      justify-content:flex-start !important;
      gap:8px !important;
      width:100% !important;
      min-width:0 !important;
      box-sizing:border-box !important;
      overflow:visible !important;
    }
    #onlineTambayan #onlineMessageForm > #onlineMessageInput {
      display:block !important;
      order:0 !important;
      flex:0 0 auto !important;
      width:100% !important;
      min-width:0 !important;
      max-width:100% !important;
      min-height:52px !important;
      height:52px !important;
      max-height:120px !important;
      box-sizing:border-box !important;
    }
    #onlineTambayan #onlineMessageForm > .online-compose-actions {
      display:flex !important;
      flex:0 0 auto !important;
      flex-direction:row !important;
      align-items:center !important;
      justify-content:flex-start !important;
      flex-wrap:nowrap !important;
      gap:8px !important;
      width:100% !important;
      min-width:0 !important;
      margin:0 !important;
      padding:0 !important;
      overflow:visible !important;
      box-sizing:border-box !important;
    }
    #onlineTambayan #onlineMessageForm .online-tools-toggle,
    #onlineTambayan #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
    #onlineTambayan #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton {
      display:inline-flex !important;
      flex:0 0 auto !important;
      align-items:center !important;
      justify-content:center !important;
      min-width:42px !important;
      width:auto !important;
      height:42px !important;
      min-height:42px !important;
      margin:0 !important;
      padding:0 11px !important;
      box-sizing:border-box !important;
    }
    #onlineTambayan #onlineMessageForm .online-tools-toggle {
      min-width:78px !important;
      white-space:nowrap !important;
    }
    #onlineTambayan #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
    #onlineTambayan #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton {
      width:42px !important;
      padding:0 !important;
    }
    #onlineTambayan #onlineMessageForm .online-compose-actions > button[type="submit"] {
      display:inline-flex !important;
      flex:0 0 auto !important;
      align-items:center !important;
      justify-content:center !important;
      min-width:64px !important;
      width:auto !important;
      height:42px !important;
      min-height:42px !important;
      margin:0 0 0 auto !important;
      padding:0 15px !important;
      white-space:nowrap !important;
    }
    #onlineTambayan #onlineMessageForm .online-tools-menu {
      left:0 !important;
      right:auto !important;
      bottom:calc(100% + 8px) !important;
    }
    @media(max-width:760px) {
      #onlineTambayan #onlineMessageForm > #onlineMessageInput {
        min-height:50px !important;
        height:50px !important;
      }
      #onlineTambayan #onlineMessageForm > .online-compose-actions {
        gap:7px !important;
      }
      #onlineTambayan #onlineMessageForm .online-tools-toggle {
        min-width:74px !important;
      }
    }
  `;
  document.head.appendChild(roomComposerDmLayoutStyle);

  // Keep the Gallery and Camera labels fully inside their menu tiles.
  // The original controls were icon-sized; text labels need their own roomy layout.
  const roomToolsLabelFitStyle = document.createElement("style");
  roomToolsLabelFitStyle.textContent = `
    #onlineTambayan #onlineMessageForm .online-tools-menu {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      align-items: stretch !important;
      width: min(276px, calc(100vw - 40px)) !important;
      gap: 8px !important;
      padding: 10px !important;
    }
    #onlineTambayan #onlineMessageForm .online-tools-menu > label,
    #onlineTambayan #onlineMessageForm .online-tools-menu > button {
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: 7px !important;
      width: 100% !important;
      min-width: 0 !important;
      min-height: 46px !important;
      padding: 9px 10px !important;
      box-sizing: border-box !important;
      white-space: normal !important;
      overflow-wrap: anywhere !important;
      line-height: 1.2 !important;
      text-align: left !important;
      font-size: 13px !important;
    }
    #onlineTambayan #onlineMessageForm .online-tools-menu > label {
      cursor: pointer !important;
    }
    #onlineTambayan #onlineMessageForm .online-tools-menu > label > *,
    #onlineTambayan #onlineMessageForm .online-tools-menu > button > * {
      flex: 0 0 auto !important;
      min-width: 0 !important;
    }
  `;
  document.head.appendChild(roomToolsLabelFitStyle);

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



  // Give the normal (non-maximized) room conversation more usable space.
  const roomConversationSizingStyle = document.createElement("style");
  roomConversationSizingStyle.textContent = `
    #onlineTambayan .online-room {
      width: 100% !important;
      min-width: 0 !important;
    }
    #onlineTambayan .online-columns {
      grid-template-columns: minmax(0,1fr) minmax(210px,220px) !important;
      gap: 14px !important;
    }
    #onlineTambayan .online-columns > .online-box:first-child {
      min-width: 0 !important;
      padding: 18px !important;
    }
    #onlineTambayan .online-messages {
      height: clamp(420px,62vh,700px) !important;
      min-height: 420px !important;
      max-height: 700px !important;
    }
    @media(max-width:760px) {
      #onlineTambayan .online-columns {
        grid-template-columns: minmax(0,1fr) !important;
      }
      #onlineTambayan .online-columns > .online-box:first-child {
        padding: 14px !important;
      }
      #onlineTambayan .online-messages {
        height: min(68vh,620px) !important;
        min-height: 400px !important;
        max-height: 620px !important;
      }
    }
    @media(max-height:650px) and (max-width:760px) {
      #onlineTambayan .online-messages {
        height: 62vh !important;
        min-height: 320px !important;
      }
    }
  `;
  document.head.appendChild(roomConversationSizingStyle);

  // Keep the conversation, composer, and optional feature tray in normal flow.
  // The message list owns its scroll area; controls below it never cover messages.
  const conversationFlowFix = document.createElement("style");
  conversationFlowFix.textContent = `
    #onlineTambayan .online-columns > .online-box:first-child {
      display:flex !important;
      flex-direction:column !important;
      align-items:stretch !important;
      min-width:0 !important;
      min-height:0 !important;
      overflow:visible !important;
    }
    #onlineTambayan .online-messages {
      position:relative !important;
      flex:1 1 auto !important;
      min-width:0 !important;
      min-height:300px !important;
      height:clamp(360px,58vh,680px) !important;
      max-height:680px !important;
      overflow-x:hidden !important;
      overflow-y:auto !important;
      overscroll-behavior:contain;
      -webkit-overflow-scrolling:touch;
      scroll-padding-bottom:16px;
    }
    #onlineTambayan .online-typing,
    #onlineTambayan #onlineReplyComposer,
    #onlineTambayan #onlineMessageForm,
    #onlineTambayan #onlineVoiceRecordingStatus,
    #onlineTambayan #onlineVoicePreview,
    #onlineTambayan .online-reactions {
      position:relative !important;
      inset:auto !important;
      flex:0 0 auto !important;
      width:100% !important;
      max-width:100% !important;
      box-sizing:border-box !important;
    }
    #onlineTambayan #onlineMessageForm {
      position:relative !important;
      bottom:auto !important;
      z-index:1 !important;
      margin-top:10px !important;
    }
    #onlineTambayan .online-reactions {
      max-height:min(32vh,240px) !important;
      overflow-y:auto !important;
      overscroll-behavior:contain;
      -webkit-overflow-scrolling:touch;
      margin-top:8px !important;
    }
    #onlineTambayan .online-reactions[hidden] { display:none !important; }
    @media(max-width:760px) {
      #onlineTambayan .online-columns > .online-box:first-child {
        padding:12px !important;
      }
      #onlineTambayan .online-messages {
        min-height:280px !important;
        height:min(58vh,520px) !important;
        max-height:520px !important;
      }
      #onlineTambayan #onlineMessageForm {
        margin-top:10px !important;
      }
      #onlineTambayan .online-reactions {
        max-height:190px !important;
      }
    }
    @media(max-height:650px) and (max-width:760px) {
      #onlineTambayan .online-messages {
        min-height:240px !important;
        height:48vh !important;
      }
    }
  `;
  document.head.appendChild(conversationFlowFix);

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
      top: max(0px, env(safe-area-inset-top)) !important;
      right: max(0px, env(safe-area-inset-right)) !important;
      bottom: max(0px, env(safe-area-inset-bottom)) !important;
      left: max(0px, env(safe-area-inset-left)) !important;
      width: auto !important; height: auto !important;
      max-width: none !important; max-height: none !important;
      border-radius: 0 !important; z-index: 2147483647 !important;
      transform: none !important;
    }
    #btDmWindow.bt-dm-maximized #btDmMessages {
      min-height: 0 !important; flex: 1 1 auto !important;
      overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    }
    #btDmWindow.bt-dm-maximized #btDmForm { flex: 0 0 auto; }
    #btDmWindow .bt-dm-head-actions { display:flex; align-items:center; gap:5px; }
    #btDmWindow .bt-dm-head-actions button { min-width:34px; min-height:34px; }
    #onlineRoom.bt-room-maximized {
      position: fixed !important; inset: 0 !important; z-index: 2147483000 !important;
      width: 100vw !important; height: 100vh !important; height: 100dvh !important;
      max-height: 100dvh !important; margin: 0 !important;
      padding: max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right))
        max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left)) !important;
      box-sizing: border-box !important; border-radius: 0 !important;
      overflow: auto !important; overscroll-behavior: contain; background: #171122 !important;
    }
    #onlineRoom.bt-room-maximized .online-columns {
      grid-template-columns: minmax(0,1fr) minmax(190px,260px) !important;
      align-items: stretch !important; min-height: 0;
    }
    #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
      display:flex; flex-direction:column; min-height:min(72dvh,760px);
    }
    #onlineRoom.bt-room-maximized #onlineMessages {
      flex:1 1 auto; min-height:260px; height:auto !important; max-height:none !important;
      overscroll-behavior:contain; -webkit-overflow-scrolling:touch;
    }
    #onlineRoom.bt-room-maximized .online-room-top {
      position:sticky; top:0; z-index:3; background:linear-gradient(145deg,#211735,#171122);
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
  `;
  document.head.appendChild(conversationMaximizeStyle);

  // Hard viewport override: avoid inherited widget sizing, entrance transforms,
  // and mobile browser viewport quirks from keeping either chat inside a card.
  const trueFullscreenStyle = document.createElement("style");
  trueFullscreenStyle.textContent = `
    #btDmWindow.bt-dm-maximized {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      height: 100dvh !important;
      min-width: 0 !important; min-height: 0 !important;
      max-width: none !important; max-height: none !important;
      margin: 0 !important; padding: 0 !important;
      border: 0 !important; border-radius: 0 !important;
      box-sizing: border-box !important;
      transform: none !important; animation: none !important;
      overflow: hidden !important;
      display: flex !important; flex-direction: column !important;
    }
    #btDmWindow.bt-dm-maximized .bt-dm-head {
      flex: 0 0 auto !important;
      padding-top: max(12px, env(safe-area-inset-top)) !important;
      padding-left: max(12px, env(safe-area-inset-left)) !important;
      padding-right: max(12px, env(safe-area-inset-right)) !important;
    }
    #btDmWindow.bt-dm-maximized #btDmMessages {
      flex: 1 1 0 !important; height: auto !important;
      min-height: 0 !important; max-height: none !important;
      overflow-y: auto !important;
      padding-bottom: 12px !important;
    }
    #btDmWindow.bt-dm-maximized #btDmForm {
      flex: 0 0 auto !important;
      padding-bottom: max(10px, env(safe-area-inset-bottom)) !important;
    }
    #onlineRoom.bt-room-maximized {
      position: fixed !important; inset: 0 !important;
      width: 100vw !important; height: 100vh !important; height: 100dvh !important;
      min-width: 0 !important; min-height: 0 !important;
      max-width: none !important; max-height: none !important;
      margin: 0 !important; padding: 0 !important;
      border: 0 !important; border-radius: 0 !important;
      box-sizing: border-box !important;
      transform: none !important; filter: none !important;
      overflow: auto !important; z-index: 2147483647 !important;
    }
    #onlineRoom.bt-room-maximized .online-room-top {
      padding-top: max(12px, env(safe-area-inset-top)) !important;
      padding-left: max(12px, env(safe-area-inset-left)) !important;
      padding-right: max(12px, env(safe-area-inset-right)) !important;
    }
    @media(max-width:760px) {
      #onlineRoom.bt-room-maximized { overflow-y: auto !important; }
      #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
        min-height: calc(100dvh - 130px) !important;
      }
      #onlineRoom.bt-room-maximized #onlineMessages { min-height: 45dvh !important; }
    }
  `;
  document.head.appendChild(trueFullscreenStyle);
  
  // Keep the DM identity (avatar + name) and conversation controls aligned
  // in one compact header row on phones, including iPhone-sized screens.
  const dmHeaderTouchFitStyle = document.createElement("style");
  dmHeaderTouchFitStyle.textContent = `
    #btDmWindow .bt-dm-head { min-width:0 !important; }
    #btDmWindow #btDmTitle {
      display:flex !important; align-items:center !important; gap:7px !important;
      flex:1 1 auto !important; width:auto !important; min-width:0 !important;
      overflow:hidden !important; text-overflow:ellipsis !important;
      white-space:nowrap !important; line-height:1.25 !important;
    }
    #btDmWindow #btDmTitle .bt-dm-title-avatar {
      display:inline-flex !important; align-items:center !important; justify-content:center !important;
      flex:0 0 30px !important; width:30px !important; height:30px !important;
      overflow:hidden !important; border-radius:50% !important; line-height:1 !important;
    }
    #btDmWindow #btDmTitle .bt-dm-title-avatar img {
      display:block !important; width:30px !important; height:30px !important;
      max-width:30px !important; border-radius:50% !important; object-fit:cover !important;
    }
    @media (max-width: 600px), (pointer: coarse) and (max-device-width: 900px) {
      #btDmWindow .bt-dm-head {
        display:flex !important; flex-direction:row !important; flex-wrap:nowrap !important;
        align-items:center !important; justify-content:space-between !important;
        gap:6px !important; min-width:0 !important; padding:9px 10px !important;
      }
      #btDmWindow #btDmTitle {
        flex:1 1 auto !important; width:auto !important; min-width:0 !important;
        max-width:none !important; font-size:14px !important;
      }
      #btDmWindow .bt-dm-head-actions {
        display:flex !important; flex:0 0 auto !important; width:auto !important;
        min-width:0 !important; align-items:center !important; justify-content:flex-end !important;
        flex-wrap:nowrap !important; gap:4px !important; margin:0 !important;
      }
      #btDmWindow .bt-dm-head-actions button {
        display:inline-flex !important; flex:0 0 32px !important;
        width:32px !important; min-width:32px !important; max-width:32px !important;
        height:34px !important; min-height:34px !important; max-height:34px !important;
        padding:0 !important; margin:0 !important; align-items:center !important;
        justify-content:center !important; line-height:1 !important; font-size:16px !important;
        touch-action:manipulation !important; pointer-events:auto !important;
        position:relative !important; z-index:8 !important;
      }
      #btDmWindow .bt-dm-head-actions #btDmThemeToggle { font-size:14px !important; }
      #btDmWindow .bt-dm-head-actions #btDmClose { font-size:21px !important; }
    }
  `;
  document.head.appendChild(dmHeaderTouchFitStyle);


  // Messenger-style keyboard fitting for maximized DM and room views.
  // VisualViewport reports the actually visible area after the mobile keyboard opens.
  const keyboardFitStyle = document.createElement("style");
  keyboardFitStyle.textContent = `
    html.bt-chat-keyboard-open #btDmWindow.bt-dm-maximized {
      top: var(--bt-chat-vv-top, 0px) !important;
      height: var(--bt-chat-vv-height, 100dvh) !important;
      bottom: auto !important;
      max-height: var(--bt-chat-vv-height, 100dvh) !important;
    }
    html.bt-chat-keyboard-open #onlineRoom.bt-room-maximized {
      top: var(--bt-chat-vv-top, 0px) !important;
      height: var(--bt-chat-vv-height, 100dvh) !important;
      max-height: var(--bt-chat-vv-height, 100dvh) !important;
      bottom: auto !important;
      overflow: hidden !important;
    }
    html.bt-chat-keyboard-open #onlineRoom.bt-room-maximized .online-columns {
      height: calc(var(--bt-chat-vv-height, 100dvh) - 100px) !important;
      min-height: 0 !important;
      overflow: hidden !important;
    }
    html.bt-chat-keyboard-open #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
      min-height: 0 !important; height: 100% !important;
    }
    html.bt-chat-keyboard-open #onlineRoom.bt-room-maximized #onlineMessages {
      flex: 1 1 0 !important; min-height: 0 !important;
      height: auto !important; max-height: none !important;
      overflow-y: auto !important;
    }
    html.bt-chat-keyboard-open #onlineRoom.bt-room-maximized .online-compose {
      flex: 0 0 auto !important;
      padding-bottom: max(8px, env(safe-area-inset-bottom)) !important;
    }
  `;
  document.head.appendChild(keyboardFitStyle);


  // Full-screen baseline applies even while the keyboard is closed.
  // The keyboard class only substitutes the visible viewport height when needed.
  const fullscreenChatLayoutStyle = document.createElement("style");
  fullscreenChatLayoutStyle.textContent = `
    #btDmWindow.bt-dm-maximized {
      position: fixed !important; inset: 0 !important;
      width: 100vw !important; height: 100dvh !important;
      max-width: none !important; max-height: none !important;
      margin: 0 !important; padding: 0 !important;
      border: 0 !important; border-radius: 0 !important;
      display: flex !important; flex-direction: column !important;
      overflow: hidden !important; box-sizing: border-box !important;
    }
    #btDmWindow.bt-dm-maximized #btDmMessages {
      flex: 1 1 0 !important; min-height: 0 !important;
      height: auto !important; max-height: none !important;
      overflow-y: auto !important; overscroll-behavior: contain !important;
    }
    #btDmWindow.bt-dm-maximized #btDmForm {
      flex: 0 0 auto !important;
      padding-bottom: max(10px, env(safe-area-inset-bottom)) !important;
    }
    #onlineRoom.bt-room-maximized {
      position: fixed !important; inset: 0 !important;
      width: 100vw !important; height: 100dvh !important;
      max-width: none !important; max-height: none !important;
      min-width: 0 !important; min-height: 0 !important;
      margin: 0 !important; padding: 0 !important;
      border: 0 !important; border-radius: 0 !important;
      display: flex !important; flex-direction: column !important;
      overflow: hidden !important; box-sizing: border-box !important;
    }
    #onlineRoom.bt-room-maximized .online-room-top {
      position: relative !important; flex: 0 0 auto !important;
      margin: 0 !important;
      padding: max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 12px max(12px,env(safe-area-inset-left)) !important;
    }
    #onlineRoom.bt-room-maximized .online-columns {
      display: grid !important;
      grid-template-columns: minmax(0,1fr) !important;
      grid-template-rows: minmax(0,1fr) !important;
      flex: 1 1 0 !important; height: 0 !important;
      min-height: 0 !important; margin: 0 !important;
      overflow: hidden !important; align-items: stretch !important;
    }
    #onlineRoom.bt-room-maximized .online-columns > .online-box:last-child {
      display: none !important;
    }
    #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
      grid-column: 1 !important; grid-row: 1 !important;
      width: 100% !important; min-width: 0 !important;
    }
    #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
      display: flex !important; flex-direction: column !important;
      min-height: 0 !important; height: 100% !important;
      overflow: hidden !important; box-sizing: border-box !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessages {
      flex: 1 1 0 !important; min-height: 0 !important;
      height: auto !important; max-height: none !important;
      overflow-y: auto !important; overscroll-behavior: contain !important;
      -webkit-overflow-scrolling: touch !important;
    }
    #onlineRoom.bt-room-maximized .online-compose {
      flex: 0 0 auto !important;
      padding-bottom: max(8px,env(safe-area-inset-bottom)) !important;
    }
    @media(max-width:760px) {
      #onlineRoom.bt-room-maximized .online-columns {
        grid-template-columns: minmax(0,1fr) !important;
        grid-template-rows: minmax(0,1fr) !important;
      }
      #onlineRoom.bt-room-maximized .online-columns > .online-box:first-child {
        min-height: 0 !important; height: 100% !important;
      }
      #onlineRoom.bt-room-maximized #onlineMessages { min-height: 0 !important; }
    }
    html.bt-chat-keyboard-open #onlineRoom.bt-room-maximized .online-columns {
      height: auto !important; flex: 1 1 0 !important;
      min-height: 0 !important;
    }
  `;
  document.head.appendChild(fullscreenChatLayoutStyle);

  const chatVisualViewport = window.visualViewport;
  let chatViewportFrame = 0;
  function updateChatKeyboardViewport() {
    if (chatViewportFrame) cancelAnimationFrame(chatViewportFrame);
    chatViewportFrame = requestAnimationFrame(() => {
      chatViewportFrame = 0;
      const vv = window.visualViewport;
      const height = Math.max(180, Math.round(vv?.height || window.innerHeight));
      const top = Math.max(0, Math.round(vv?.offsetTop || 0));
      document.documentElement.style.setProperty("--bt-chat-vv-height", height + "px");
      document.documentElement.style.setProperty("--bt-chat-vv-top", top + "px");
      const active = document.activeElement;
      const isChatInput = active?.id === "btDmInput" || active?.id === "onlineMessageInput";
      const keyboardOpen = !!isChatInput && height < window.innerHeight - 100;
      document.documentElement.classList.toggle("bt-chat-keyboard-open", keyboardOpen);

      // Set the maximized chat roots to the measured viewport itself.
      // This avoids relying on percentage/dvh sizing inherited from app cards
      // or mobile browser viewport calculations that can leave a blank strip.
      const viewportHeight = Math.max(180, Math.round(keyboardOpen ? height : (window.innerHeight || height)));
      const viewportTop = keyboardOpen ? top : 0;
      const applyViewport = (element, enabled) => {
        if (!element) return;
        if (enabled) {
          element.style.setProperty("position", "fixed", "important");
          element.style.setProperty("top", viewportTop + "px", "important");
          element.style.setProperty("right", "0px", "important");
          element.style.setProperty("bottom", "auto", "important");
          element.style.setProperty("left", "0px", "important");
          element.style.setProperty("width", "100vw", "important");
          element.style.setProperty("height", viewportHeight + "px", "important");
          element.style.setProperty("min-height", "0px", "important");
          element.style.setProperty("max-height", "none", "important");
          element.style.setProperty("margin", "0px", "important");
          element.style.setProperty("transform", "none", "important");
          element.style.setProperty("box-sizing", "border-box", "important");
        } else {
          ["position","top","right","bottom","left","width","height","min-height","max-height","margin","transform","box-sizing"]
            .forEach(property => element.style.removeProperty(property));
        }
      };
      const dmWindow = document.getElementById("btDmWindow");
      const dmMaximized = !!dmWindow?.classList.contains("bt-dm-maximized");
      applyViewport(dmWindow, dmMaximized);

      if (keyboardOpen) {
        const messages = active.id === "btDmInput"
          ? document.getElementById("btDmMessages")
          : document.getElementById("onlineMessages");
        if (messages) messages.scrollTop = messages.scrollHeight;
      }
    });
  }
  if (chatVisualViewport) {
    chatVisualViewport.addEventListener("resize", updateChatKeyboardViewport, { passive: true });
    chatVisualViewport.addEventListener("scroll", updateChatKeyboardViewport, { passive: true });
  }
  window.addEventListener("resize", updateChatKeyboardViewport, { passive: true });
  document.addEventListener("focusin", event => {
    if (event.target?.id === "btDmInput" || event.target?.id === "onlineMessageInput") {
      updateChatKeyboardViewport();
    }
  });
  document.addEventListener("focusout", event => {
    if (event.target?.id === "btDmInput" || event.target?.id === "onlineMessageInput") {
      setTimeout(updateChatKeyboardViewport, 280);
    }
  });
  updateChatKeyboardViewport();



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

    #btDmPanel{position:fixed!important;right:12px!important;top:calc(env(safe-area-inset-top) + 76px)!important;bottom:auto!important;width:min(420px,calc(100vw - 24px))!important;height:min(620px,calc(100dvh - 96px - env(safe-area-inset-bottom)))!important;max-height:calc(100dvh - 96px - env(safe-area-inset-bottom))!important;min-height:260px;overflow:hidden;border:1px solid #b99ae2;border-radius:19px;background:#21182f;box-shadow:0 16px 55px #08040dbb;display:flex;flex-direction:column}
    #btDmPanel[hidden],#btDmWindow[hidden]{display:none!important}
    #btDmPanel:not([hidden]){animation:btDmPanelIn .16s ease-out both}
    #btDmWindow:not([hidden]){animation:btDmWindowIn .18s cubic-bezier(.2,.75,.25,1) both}
    .bt-dm-loading{display:flex;align-items:center;justify-content:center;gap:10px;min-height:120px;margin:auto;padding:22px;color:#d8c8e8;text-align:center;font-size:13px}
    @keyframes btDmPanelIn{from{opacity:0;transform:translateY(-7px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
    @keyframes btDmWindowIn{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
    @media(prefers-reduced-motion:reduce){#btDmPanel:not([hidden]),#btDmWindow:not([hidden]){animation:none}}
    .bt-dm-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:13px 14px;background:linear-gradient(120deg,#493365,#302342);font-weight:800}
    .bt-dm-head button{border:0;background:#ffffff18;color:#fff;border-radius:9px;padding:5px 9px;font-size:18px}
    #btDmSearch{margin:10px 12px 6px;width:calc(100% - 24px);box-sizing:border-box;border:1px solid #755d8d;border-radius:11px;padding:11px;background:#171020;color:white;font:inherit}
    #btDmList{flex:1 1 auto;min-height:0;max-height:none;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:8px 10px 14px}
    #btDmPanel .bt-dm-contact{min-height:66px;margin:5px 0;padding:11px 12px;border:1px solid #ffffff16;border-radius:14px;background:linear-gradient(135deg,#ffffff0b,#ffffff04);transition:background .16s ease,border-color .16s ease}
    #btDmPanel .bt-dm-contact:hover,#btDmPanel .bt-dm-contact:focus-visible{background:#bd8cff18;border-color:#c69aff88;outline:none}
    #btDmPanel .bt-dm-contact.is-unread{border-color:#d58aff88;background:linear-gradient(135deg,#bd8cff22,#ffffff08)}
    #btDmPanel .bt-dm-contact strong{font-size:13px;line-height:1.35}
    #btDmPanel .bt-dm-contact small{line-height:1.4}
    #btDmPanel .bt-dm-contact .bt-dm-preview{max-width:260px}
    #btDmWindow .bt-dm-loading-spinner{width:17px;height:17px;border:2px solid #d9c8ef55;border-top-color:#d7b8ff;border-radius:50%;animation:btDmSpin .75s linear infinite}
    #btDmWindow .bt-dm-load-error{margin:24px 12px 12px;padding:14px;border:1px solid #f29ab555;border-radius:13px;background:#f29ab510;color:#f4d5e2;font-size:13px;line-height:1.5;text-align:center}
    #btDmWindow .bt-dm-retry{display:block;margin:0 auto 18px;padding:10px 14px;border:1px solid #c69aff88;border-radius:11px;background:#bd8cff;color:#211331;font-weight:800;cursor:pointer}
    @keyframes btDmSpin{to{transform:rotate(360deg)}}
    .bt-dm-contact{display:flex;align-items:center;gap:10px;width:100%;padding:10px;border:0;border-radius:12px;background:transparent;color:#fff;text-align:left}
    .bt-dm-contact:hover{background:#ffffff12}
    .bt-dm-avatar{width:39px;height:39px;flex:0 0 39px;display:grid;place-items:center;border-radius:50%;background:#59436d;font-size:20px}
    .bt-dm-contact strong,.bt-dm-contact small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bt-dm-contact small{color:#c6b5d7;font-size:12px;margin-top:3px}
    #btDmWindow{position:fixed;right:88px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:100502;pointer-events:auto;width:min(350px,calc(100vw - 28px));height:min(470px,65vh);border:1px solid #b99ae2;border-radius:18px;background:#21182f;color:#f7efff;box-shadow:0 16px 55px #08040dbb;overflow:visible;display:flex;flex-direction:column}
    #btDmMessages{flex:1;overflow-y:auto;overflow-x:visible;padding:12px;display:flex;flex-direction:column;gap:8px}
    .bt-dm-bubble{max-width:85%;align-self:flex-start;padding:9px 11px;border-radius:13px 13px 13px 4px;background:#40334f;overflow-wrap:anywhere;white-space:pre-wrap;font-size:14px}
    .bt-dm-bubble.mine{align-self:flex-end;background:#9c79c9;color:#1d1428;border-radius:13px 13px 4px 13px}
    .bt-dm-time{display:block;margin-top:4px;font-size:10px;opacity:.7;text-align:right}
    .bt-dm-tools{position:relative;display:flex;align-items:center;gap:8px;padding:7px 10px 0;color:#f7efff}
    .bt-dm-tools > button{border:1px solid #8e70ae;background:#40334f;color:#fff;border-radius:10px;padding:8px 13px;font-size:13px;font-weight:700;min-height:42px;display:inline-flex;align-items:center;justify-content:center}
    .bt-dm-tools-menu{position:absolute;left:10px;bottom:calc(100% + 8px);z-index:20;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;width:min(240px,calc(100vw - 64px));padding:10px;border:1px solid #8e70ae;border-radius:14px;background:#21182f;box-shadow:0 12px 34px #08040dcc;box-sizing:border-box}
    .bt-dm-tools-menu[hidden]{display:none!important}
    .bt-dm-tools-menu label,.bt-dm-tools-menu button{border:1px solid #ffffff20;background:#40334f;color:#fff;border-radius:10px;padding:9px 8px;font-size:13px;font-weight:650;min-width:0;min-height:42px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
    .bt-dm-tools-menu input[type=file]{display:none!important}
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
    .bt-dm-audio-engine{display:none!important}
    .bt-dm-voice-card{display:flex;align-items:center;gap:9px;width:min(100%,300px);max-width:100%;min-height:54px;box-sizing:border-box;padding:8px 10px;border:1px solid #9878bd;border-radius:13px;background:linear-gradient(135deg,#4a3560,#302342);color:#fff;cursor:pointer;touch-action:manipulation}
    .bt-dm-voice-play{flex:0 0 36px;width:36px;height:36px;border:0;border-radius:50%;background:#c49aff;color:#241532;font-size:16px;font-weight:900;display:grid;place-items:center}
    .bt-dm-voice-play:disabled{opacity:.45}
    .bt-dm-voice-info{flex:1;min-width:0;font-size:12px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}
    .bt-dm-voice-download{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:0 8px;border-radius:9px;background:#ffffff1c;color:#fff;text-decoration:none;font-size:11px;font-weight:800;white-space:nowrap}
    .bt-dm-voice-download:focus-visible,.bt-dm-voice-play:focus-visible{outline:2px solid #fff;outline-offset:2px}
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
      #btDmWindow{right:10px;bottom:calc(78px + env(safe-area-inset-bottom));width:calc(100vw - 20px);height:min(74dvh,620px);max-height:calc(100dvh - 100px - env(safe-area-inset-bottom))}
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
        flex-direction: column !important; align-items:flex-end !important; justify-content:flex-end !important;
        flex-wrap:nowrap !important; gap:9px !important; width:66px !important; max-width:66px !important;
        max-height:min(58vh,480px) !important; overflow-x:hidden !important; overflow-y:auto !important; padding:5px 4px !important;
      }
      .bt-dm-headitem,.bt-dm-headbubble { width:50px !important;height:50px !important;flex:0 0 50px !important; }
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
    #btDmHeads .bt-dm-headitem { position:relative;width:54px;height:54px;flex:0 0 54px;pointer-events:auto; }
    #btDmHeads .bt-dm-head-close {
      position:absolute;right:-3px;top:-3px;left:auto;z-index:8;display:grid;place-items:center;
      width:20px;height:20px;min-width:20px;min-height:20px;padding:0;box-sizing:border-box;
      border:2px solid #21182f;border-radius:50%;background:#f3d5ff;color:#241532;
      font:900 15px/1 sans-serif;box-shadow:0 3px 10px #0008;cursor:pointer;touch-action:manipulation;
    }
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
      overflow: hidden !important;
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
    /* Main-profile collectibles on private-message chatheads. */
    #btDmHeads .bt-dm-headbubble[data-frame]:not([data-frame=""]) {
      border-width: 3px !important;
      outline: 2px solid #d8bfff !important;
      outline-offset: 1px !important;
    }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_classic"] { border-color:#e6e0f1 !important; box-shadow:0 0 0 2px #8d7aa8,0 5px 18px #0008 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_lavender"] { border-color:#d8bfff !important; box-shadow:0 0 0 2px #9165c8,0 0 13px #c69aff99 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_pearl"] { border-color:#fff7e8 !important; box-shadow:0 0 0 2px #cbbda8,0 0 10px #fff2 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_cloud"] { border-color:#b9e5ff !important; box-shadow:0 0 0 2px #6b9fc5,0 0 13px #a8ddff99 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_galaxy"] { border-color:#d6a8ff !important; box-shadow:0 0 0 2px #7042a7,0 0 15px #a56affaa !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_stardust"] { border-color:#ffe6a1 !important; box-shadow:0 0 0 2px #b78a35,0 0 13px #ffe08b99 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_roseglass"] { border-color:#ffc0d8 !important; box-shadow:0 0 0 2px #b85d88,0 0 13px #ff9fc599 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_royalcrest"] { border-color:#f5d27a !important; box-shadow:0 0 0 2px #9a6b1e,0 0 13px #f3ca6d99 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_moonlace"] { border-color:#c9e4ff !important; box-shadow:0 0 0 2px #6e8dad,0 0 13px #9acaff99 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_bloomcrown"] { border-color:#ffb5cf !important; box-shadow:0 0 0 2px #b75e80,0 0 13px #ff9dbf99 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_prism"] { border-color:#a8f5ef !important; box-shadow:0 0 0 2px #5b9fbb,0 0 14px #83e8e099 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_starlattice"] { border-color:#ffe9ad !important; box-shadow:0 0 0 2px #a98946,0 0 14px #ffdf8f99 !important; }
    #btDmHeads .bt-dm-headbubble[data-frame="frame_obsidian"] { border-color:#e1e1ee !important; box-shadow:0 0 0 2px #55515f,0 0 12px #c7c4d899 !important; }
    #btDmHeads .bt-dm-head-accessory {
      position:absolute;left:0;bottom:0;z-index:4;
      display:grid;place-items:center;width:19px;height:19px;
      border:1.5px solid #21182f;border-radius:50%;
      background:linear-gradient(145deg,#fff4ff,#d9b8ff);
      color:#30203e;font:12px/1 sans-serif;
      box-shadow:0 2px 7px #0009;pointer-events:none;
    }
    #btDmHeads .bt-dm-headbubble > small {
      z-index: 2 !important;
      right: 1px !important;
      top: 1px !important;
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
        width:66px !important;max-width:66px !important;max-height:min(58vh,480px) !important;
        overflow-x:hidden !important;overflow-y:auto !important;
      }
    }
    @media (min-width: 1181px) {
      #btDmHeads {
        width: 70px !important;
        max-width: 70px !important;
      }
    }
  `;

  dmStyle.textContent += `
    /* DM sender avatars show Main Profile frames and accessories in every message. */
    #btDmMessages .bt-dm-sender{display:flex;align-items:center;gap:7px;min-height:30px;margin:0 0 7px;white-space:nowrap}
    #btDmMessages .bt-dm-sender-name{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:11px;font-weight:800;line-height:1.2;opacity:.92}
    #btDmMessages .bt-dm-message-avatar{position:relative;display:grid;place-items:center;flex:0 0 28px;width:28px;height:28px;box-sizing:border-box;border:2px solid #d8bfff;border-radius:50%;background:#59436d;color:#fff;font-size:15px;overflow:visible;isolation:isolate}
    #btDmMessages .bt-dm-message-avatar img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;overflow:hidden}
    #btDmMessages .bt-dm-message-accessory{position:absolute;right:-5px;bottom:-4px;z-index:3;display:grid;place-items:center;width:14px;height:14px;border:1px solid #21182f;border-radius:50%;background:linear-gradient(145deg,#fff4ff,#d9b8ff);color:#30203e;font:10px/1 sans-serif;box-shadow:0 1px 4px #0009;pointer-events:none}
    #btDmMessages .bt-dm-message-decoration{position:absolute;left:50%;top:-11px;z-index:4;display:grid;place-items:center;min-width:16px;height:16px;transform:translateX(-50%);font:14px/1 sans-serif;filter:drop-shadow(0 1px 2px #0009);pointer-events:none}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_classic"]{border-color:#e6e0f1;box-shadow:0 0 0 1px #8d7aa8}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_lavender"]{border-color:#d8bfff;box-shadow:0 0 0 1px #9165c8,0 0 7px #c69aff99}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_pearl"]{border-color:#fff7e8;box-shadow:0 0 0 1px #cbbda8}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_cloud"]{border-color:#b9e5ff;box-shadow:0 0 0 1px #6b9fc5,0 0 7px #a8ddff99}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_galaxy"]{border-color:#d6a8ff;box-shadow:0 0 0 1px #7042a7,0 0 8px #a56affaa}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_stardust"]{border-color:#ffe6a1;box-shadow:0 0 0 1px #b78a35}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_roseglass"]{border-color:#ffc0d8;box-shadow:0 0 0 1px #b85d88,0 0 7px #ff9fc599}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_royalcrest"]{border-color:#f5d27a;box-shadow:0 0 0 1px #9a6b1e,0 0 7px #f3ca6d99}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_moonlace"]{border-color:#c9e4ff;box-shadow:0 0 0 1px #6e8dad}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_bloomcrown"]{border-color:#ffb5cf;box-shadow:0 0 0 1px #b75e80}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_prism"]{border-color:#a8f5ef;box-shadow:0 0 0 1px #5b9fbb,0 0 8px #83e8e099}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_starlattice"]{border-color:#ffe9ad;box-shadow:0 0 0 1px #a98946}
    #btDmMessages .bt-dm-message-avatar[data-frame="frame_obsidian"]{border-color:#e1e1ee;box-shadow:0 0 0 1px #55515f}
    #btDmHeads .bt-dm-head-close{right:-3px!important;top:-3px!important;left:auto!important;z-index:8!important}
    /* Keep the DM avatar unobstructed: no dismiss X over its frame or accessory. */
    #btDmHeads .bt-dm-headitem:not([data-dm-room-head]) .bt-dm-head-close{display:none!important}
    /* Let wearable cosmetics sit OUTSIDE the avatar circle instead of being
       clipped over the profile photo. The photo itself keeps its circular crop. */
    #btDmHeads .bt-dm-headbubble{
      overflow:visible!important;
    }
    #btDmHeads .bt-dm-headbubble > img{
      overflow:hidden!important;
      clip-path:circle(50% at 50% 50%)!important;
    }
    #btDmHeads .bt-dm-headbubble .bt-dm-head-accessory{
      position:absolute!important;
      left:auto!important;
      top:auto!important;
      right:-9px!important;
      top:-6px!important;
      bottom:auto!important;
      z-index:7!important;
      display:grid!important;
      place-items:center!important;
      width:23px!important;
      height:23px!important;
      padding:0!important;
      border:0!important;
      border-radius:50%!important;
      background:transparent!important;
      color:inherit!important;
      font:18px/1 sans-serif!important;
      box-shadow:none!important;
      filter:drop-shadow(0 2px 3px #20132f99);
      pointer-events:none!important;
    }
    @media(max-width:420px){#btDmMessages .bt-dm-sender{gap:6px;margin-bottom:6px}#btDmMessages .bt-dm-message-avatar{width:26px;height:26px;flex-basis:26px}}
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
        const maximized = win.classList.contains("bt-dm-maximized");
        // Full-screen conversations use the whole visual viewport. Compact
        // keyboard offsets must never override their top/inset/height rules.
        win.classList.toggle("bt-dm-viewport-aware", !maximized);
        win.classList.toggle("bt-dm-keyboard-open", !maximized && keyboardLikelyOpen);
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

  // The closed-head hydration marker is also initialized before any startup callback.
  window.__btDmClosedHeadsLoadedFor = null;

  function dmThemeStorageKey(peerId) { return "bt_dm_theme_" + currentUser.id + "_" + String(peerId); }
  function applyDmConversationTheme(peerId, themeId) {
    const choice=chatThemeChoices.find(item=>item[0]===themeId) || chatThemeChoices[0];
    const [, , bg, fg, bubble, muted]=choice;
    const win=$("btDmWindow");
    // The DM window is mounted lazily. A theme preference may be restored
    // before the window exists, so skip safely and apply again when it opens.
    if (!win || !win.style) {
      console.warn("[BT DM THEME] Conversation window is not ready; skipping early theme paint.");
      return;
    }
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
    if (!currentUser || window.__btDmClosedHeadsLoadedFor === currentUser.id) return;
    window.__btDmClosedHeadsLoadedFor = currentUser.id;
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
    if (!document.getElementById("bt-dm-inbox-visual-fix")) {
      const visualFix = document.createElement("style");
      visualFix.id = "bt-dm-inbox-visual-fix";
      visualFix.textContent = [
        "#btDmPanel{position:fixed!important;top:calc(env(safe-area-inset-top) + 72px)!important;right:12px!important;bottom:auto!important;left:auto!important;width:min(430px,calc(100vw - 24px))!important;height:min(620px,calc(100dvh - 92px - env(safe-area-inset-bottom)))!important;max-height:calc(100dvh - 92px - env(safe-area-inset-bottom))!important;min-height:280px!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;box-sizing:border-box!important;border:1px solid #b99ae2!important;border-radius:20px!important;background:linear-gradient(155deg,#2b2040,#171122)!important;color:#f8f2ff!important;box-shadow:0 20px 60px #05020dcc!important;z-index:2147483647!important}",
        "#btDmPanel[hidden]{display:none!important}",
        "#btDmPanel .bt-dm-head{flex:0 0 auto!important;min-height:54px!important;padding:13px 15px!important;background:linear-gradient(120deg,#493365,#302342)!important;color:#fff!important}",
        "#btDmPanel #btDmSearch{flex:0 0 auto!important;width:calc(100% - 24px)!important;margin:11px 12px 7px!important;padding:12px!important;border:1px solid #80679d!important;border-radius:12px!important;background:#171020!important;color:#fff!important;box-sizing:border-box!important;font-size:16px!important}",
        "#btDmPanel #btDmList{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important;overflow-x:hidden!important;padding:8px 11px 14px!important;overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important}",
        "#btDmPanel .bt-dm-contact{display:flex!important;align-items:center!important;gap:11px!important;width:100%!important;min-height:66px!important;margin:5px 0!important;padding:11px!important;border:1px solid #ffffff20!important;border-radius:14px!important;background:#ffffff0a!important;color:#fff!important;text-align:left!important;box-sizing:border-box!important}",
        "#btDmPanel .bt-dm-contact.is-unread{border-color:#d58aff88!important;background:#bd8cff20!important}",
        "#btDmPanel .bt-dm-avatar{display:grid!important;place-items:center!important;width:42px!important;height:42px!important;flex:0 0 42px!important;border-radius:50%!important;overflow:hidden!important;background:#59436d!important}",
        "#btDmPanel .bt-dm-avatar img{width:100%!important;height:100%!important;object-fit:cover!important}",
        "#btDmPanel .bt-dm-contact strong,#btDmPanel .bt-dm-contact small{display:block!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}",
        "#btDmPanel .bt-dm-contact small{margin-top:3px!important;color:#c6b5d7!important;font-size:12px!important}",
        "#btDmPanel .bt-dm-loading-spinner{display:inline-block!important;width:18px!important;height:18px!important;border:2px solid #d9c8ef55!important;border-top-color:#d7b8ff!important;border-radius:50%!important;animation:btDmSpin .75s linear infinite!important}",
        "#btDmPanel .bt-dm-load-error{margin:18px 12px 10px!important;padding:13px!important;border:1px solid #f29ab555!important;border-radius:13px!important;background:#f29ab510!important;color:#f4d5e2!important;text-align:center!important}",
        "#btDmPanel .bt-dm-retry{display:block!important;margin:0 auto 15px!important;padding:10px 14px!important;border:1px solid #c69aff88!important;border-radius:11px!important;background:#bd8cff!important;color:#211331!important;font-weight:800!important}",
        "@keyframes btDmSpin{to{transform:rotate(360deg)}}",
        "@media(max-width:600px){#btDmPanel{top:calc(env(safe-area-inset-top) + 64px)!important;right:10px!important;width:calc(100vw - 20px)!important;height:min(68dvh,620px)!important;max-height:calc(100dvh - 82px - env(safe-area-inset-bottom))!important}}"
      ].join("\n");
      document.head.appendChild(visualFix);
    }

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
          catch (error) { chatAlert(error?.message || "Could not enable notifications."); }
          return;
        }
        const conversationId = String(conversationRow.dataset.dmConversation || "");
        try {
          await openDmConversation(conversationId, { fullscreen: true });
        } catch (error) {
          console.error("Could not open private conversation:", error);
          const messages = $("btDmMessages");
          if (messages) {
            messages.textContent = error?.message || "Could not open this conversation.";
            const win = $("btDmWindow");
            if (win) win.hidden = false;
          } else {
            chatAlert(error?.message || "Could not open this conversation.");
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
        <button type="button" id="btDmToolsToggle" aria-label="Open message tools" aria-expanded="false" aria-controls="btDmToolsMenu">＋ Tools</button>
        <div class="bt-dm-tools-menu" id="btDmToolsMenu" hidden>
          <label for="btDmPhoto" title="Choose a photo from gallery">🖼️ Photo</label><input id="btDmPhoto" type="file" accept="image/*" hidden>
        </div>
        <label class="bt-dm-camera-shortcut" for="btDmCamera" title="Take a photo" aria-label="Take a photo">📷</label><input id="btDmCamera" type="file" accept="image/*" capture="environment" hidden>
        <button type="button" id="btDmEmojiToggle" aria-label="Show emojis" aria-expanded="false" title="Emojis">😊</button>
        <button type="button" id="btDmVoice" title="Record voice message" aria-label="Record voice message">🎙️ Voice</button>
        <span id="btDmVoiceStatus" hidden>Recording…</span>
      </div>
      <div id="btDmVoicePreview" class="bt-dm-voice-preview" hidden>
        <audio id="btDmVoicePreviewAudio" controls></audio>
        <div><button type="button" id="btDmVoiceDiscard">Discard</button><button type="button" id="btDmVoiceSend">Send voice</button></div>
      </div>
      <div id="btDmEmoji" class="bt-dm-emoji" aria-label="Insert emoji" hidden><button type="button" data-dm-emoji="💜">💜</button><button type="button" data-dm-emoji="❤️">❤️</button><button type="button" data-dm-emoji="🩷">🩷</button><button type="button" data-dm-emoji="😂">😂</button><button type="button" data-dm-emoji="😭">😭</button><button type="button" data-dm-emoji="🥹">🥹</button><button type="button" data-dm-emoji="😍">😍</button><button type="button" data-dm-emoji="😘">😘</button><button type="button" data-dm-emoji="🫶">🫶</button><button type="button" data-dm-emoji="👏">👏</button><button type="button" data-dm-emoji="🙌">🙌</button><button type="button" data-dm-emoji="✨">✨</button><button type="button" data-dm-emoji="🥰">🥰</button><button type="button" data-dm-emoji="🤣">🤣</button><button type="button" data-dm-emoji="😳">😳</button><button type="button" data-dm-emoji="🤍">🤍</button></div>
      <form id="btDmForm"><input id="btDmInput" maxlength="2000" placeholder="Message…" autocomplete="off"><button type="submit">Send</button></form>
    `;
    // Mount the conversation at the document root, outside transformed app/body
    // wrappers. A fixed child of a transformed ancestor is positioned against
    // that ancestor, which can pin the conversation near the bottom of the page.
    document.documentElement.appendChild(win);

    // Each one-to-one conversation keeps its own private, device-local theme.
    const dmThemeStyle = document.createElement("style");
    dmThemeStyle.textContent = `
      /* Theme tokens must win over the older sitewide DM layout rules, which
         intentionally use !important for their default dark surfaces. */
      #btDmWindow[data-dm-theme] {
        background:var(--bt-dm-bg)!important;color:var(--bt-dm-fg)!important;
        border-color:var(--bt-dm-border)!important;
        transition:background-color .2s ease,color .2s ease,border-color .2s ease;
      }
      #btDmWindow[data-dm-theme] .bt-dm-head {
        background:var(--bt-dm-header)!important;color:var(--bt-dm-fg)!important;
        border-color:var(--bt-dm-border)!important;
      }
      #btDmWindow[data-dm-theme] #btDmTitle,
      #btDmWindow[data-dm-theme] .bt-dm-head-actions button {
        color:var(--bt-dm-fg)!important;
      }
      #btDmWindow[data-dm-theme] #btDmMessages {
        background:var(--bt-dm-bg)!important;color:var(--bt-dm-fg)!important;
        border-color:var(--bt-dm-border)!important;
      }
      #btDmWindow[data-dm-theme] .bt-dm-bubble {
        background:var(--bt-dm-bubble)!important;color:var(--bt-dm-fg)!important;
        border-color:var(--bt-dm-border)!important;
      }
      #btDmWindow[data-dm-theme] .bt-dm-bubble.mine {
        background:var(--bt-dm-mine)!important;color:var(--bt-dm-mine-fg)!important;
      }
      #btDmWindow[data-dm-theme] .bt-dm-typing {
        min-height:0;padding:0 14px;color:var(--bt-dm-muted)!important;
        background:var(--bt-dm-bg)!important;font-size:12px;font-style:italic;
      }
      #btDmWindow[data-dm-theme] #btDmForm,
      #btDmWindow[data-dm-theme] .bt-dm-tools,
      #btDmWindow[data-dm-theme] .bt-dm-theme-panel,
      #btDmWindow[data-dm-theme] .bt-dm-emoji,
      #btDmWindow[data-dm-theme] .bt-dm-voice-preview,
      #btDmWindow[data-dm-theme] #btDmReplyComposer {
        background:var(--bt-dm-panel)!important;color:var(--bt-dm-fg)!important;
        border-color:var(--bt-dm-border)!important;
      }
      #btDmWindow[data-dm-theme] #btDmInput {
        background:var(--bt-dm-input)!important;color:var(--bt-dm-fg)!important;
        border-color:var(--bt-dm-border)!important;
        -webkit-text-fill-color:var(--bt-dm-fg)!important;
      }
      #btDmWindow[data-dm-theme] #btDmInput::placeholder {
        color:var(--bt-dm-muted)!important;-webkit-text-fill-color:var(--bt-dm-muted)!important;
      }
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
        event.preventDefault(); event.stopPropagation();
        const maximized = win.classList.toggle("bt-dm-maximized");
        updateChatKeyboardViewport();
        document.documentElement.classList.toggle("bt-chat-fullscreen-open", maximized);
        document.body.style.setProperty("overflow", maximized ? "hidden" : "");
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
      win.classList.remove("bt-dm-maximized");
      document.documentElement.classList.remove("bt-chat-fullscreen-open");
      document.body.style.removeProperty("overflow");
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
    const dmToolsMenu = $("btDmToolsMenu");
    const dmToolsToggle = $("btDmToolsToggle");
    const dmToolsWindow = $("btDmWindow");
    const dmToolsBar = dmToolsWindow?.querySelector(".bt-dm-tools");

    // Keep the four utility actions inside Tools. Camera and Emoji remain
    // direct toolbar shortcuts. Normalize the real nodes (never clone them),
    // so their existing event handlers and file-input associations survive.
    const normalizeDmTools = () => {
      if (!dmToolsMenu || !dmToolsWindow) return;

      const photoLabel = dmToolsMenu.querySelector('label[for="btDmPhoto"]');
      const photoInput = $("btDmPhoto");
      const voiceButton = $("btDmVoice");
      const voiceStatus = $("btDmVoiceStatus");
      const cameraLabel = dmToolsWindow.querySelector('label[for="btDmCamera"]');
      const emojiButton = $("btDmEmojiToggle");
      const memeButton = dmToolsWindow.querySelector(".bt-meme-open");
      const stickerButton = dmToolsWindow.querySelector(".bt-sticker-open");

      // Apply dimensions directly to the live controls. Several older theme
      // sheets style labels and buttons differently, so class-only CSS was not
      // sufficient to keep these four actions visually identical.
      const forceStyle = (node, values) => {
        if (!node) return;
        for (const [property, value] of Object.entries(values)) {
          node.style.setProperty(property, value, "important");
        }
      };
      const toolButtonStyle = {
        "appearance":"none","-webkit-appearance":"none","display":"flex",
        "align-items":"center","justify-content":"center","box-sizing":"border-box",
        "width":"100%","min-width":"0","max-width":"none","height":"46px",
        "min-height":"46px","max-height":"46px","flex":"0 0 auto","margin":"0",
        "padding":"0 10px","border":"1px solid rgba(255,255,255,.18)",
        "border-radius":"11px","background":"#40334f","color":"#fff",
        "box-shadow":"none","font-family":"inherit","font-size":"13px",
        "font-weight":"750","line-height":"1","text-align":"center",
        "text-decoration":"none","white-space":"nowrap","overflow":"hidden",
        "cursor":"pointer"
      };
      forceStyle(dmToolsMenu, {
        "grid-template-columns":"repeat(2,minmax(0,1fr))",
        "align-items":"stretch","gap":"9px","width":"min(300px,calc(100vw - 32px))",
        "box-sizing":"border-box","padding":"12px","border":"1px solid #b99ae2",
        "border-radius":"15px","background":"#21182f","box-shadow":"0 12px 34px #08040dcc",
        "z-index":"10070"
      });
      [photoLabel, memeButton, stickerButton].forEach(node => forceStyle(node, toolButtonStyle));
      if (photoInput) photoInput.hidden = true;

      const shortcutStyle = {
        "appearance":"none","-webkit-appearance":"none","display":"inline-flex",
        "align-items":"center","justify-content":"center","box-sizing":"border-box",
        "flex":"0 0 44px","width":"44px","min-width":"44px","max-width":"44px",
        "height":"44px","min-height":"44px","max-height":"44px","margin":"0","padding":"0",
        "border":"1px solid #9477b1","border-radius":"11px","background":"#49365f",
        "color":"#fff","box-shadow":"none","font-family":"inherit","font-size":"19px",
        "font-weight":"700","line-height":"1","text-align":"center","cursor":"pointer"
      };
      forceStyle(cameraLabel, shortcutStyle);
      forceStyle(emojiButton, shortcutStyle);
      forceStyle(voiceButton, shortcutStyle);
      forceStyle(dmToolsToggle, {
        "display":"inline-flex","align-items":"center","justify-content":"center",
        "height":"44px","min-height":"44px","max-height":"44px","padding":"0 12px",
        "border":"1px solid #9477b1","border-radius":"11px","background":"#5a4275",
        "color":"#fff","font-size":"12px","font-weight":"800","line-height":"1"
      });

      if (photoLabel) {
        photoLabel.classList.add("bt-dm-tool-button");
        if (photoLabel.textContent !== "🖼️ Photo") photoLabel.textContent = "🖼️ Photo";
        photoLabel.setAttribute("aria-label", "Choose a photo from gallery");
      }
      if (voiceButton) {
        voiceButton.classList.remove("bt-dm-tool-button");
        if (voiceButton.textContent !== "🎙️ Voice" && voiceButton.textContent !== "⏹ Stop") voiceButton.textContent = "🎙️ Voice";
        voiceButton.setAttribute("aria-label", voiceButton.textContent.includes("Stop") ? "Stop voice recording" : "Record voice message");
        voiceButton.title = voiceButton.textContent.includes("Stop") ? "Stop recording" : "Record voice message";
      }
      if (memeButton) {
        memeButton.classList.add("bt-dm-tool-button");
        if (memeButton.textContent !== "😂 Meme") memeButton.textContent = "😂 Meme";
        memeButton.setAttribute("aria-label", "Open Meme Library");
      }
      if (stickerButton) {
        stickerButton.classList.add("bt-dm-tool-button");
        if (stickerButton.textContent !== "✨ Sticker") stickerButton.textContent = "✨ Sticker";
        stickerButton.setAttribute("aria-label", "Open sticker collection");
      }

      // Camera, Emoji and Voice remain direct composer controls, never inside Tools.
      if (dmToolsBar && cameraLabel && cameraLabel.parentElement !== dmToolsBar) dmToolsBar.appendChild(cameraLabel);
      if (dmToolsBar && emojiButton && emojiButton.parentElement !== dmToolsBar) dmToolsBar.appendChild(emojiButton);
      if (dmToolsBar && voiceButton && voiceButton.parentElement !== dmToolsBar) dmToolsBar.appendChild(voiceButton);
      if (dmToolsBar && voiceStatus && voiceStatus.parentElement !== dmToolsBar) dmToolsBar.appendChild(voiceStatus);
      if (voiceStatus) voiceStatus.hidden = !(dmVoiceRecorder && dmVoiceRecorder.state === "recording");

      const ordered = [photoLabel, photoInput, memeButton, stickerButton].filter(Boolean);
      const current = Array.from(dmToolsMenu.children);
      if (ordered.some((node, index) => current[index] !== node) || current.length !== ordered.length) {
        ordered.forEach(node => dmToolsMenu.appendChild(node));
      }
    };

    normalizeDmTools();
    const dmToolsObserver = new MutationObserver(normalizeDmTools);
    if (dmToolsWindow) dmToolsObserver.observe(dmToolsWindow, { childList:true, subtree:true });

    const closeDmTools = () => {
      dmToolsMenu.hidden = true;
      dmToolsToggle.setAttribute("aria-expanded", "false");
    };
    dmToolsToggle.onclick = () => {
      dmToolsMenu.hidden = !dmToolsMenu.hidden;
      dmToolsToggle.setAttribute("aria-expanded", dmToolsMenu.hidden ? "false" : "true");
    };
    dmToolsMenu.addEventListener("click", event => {
      if (event.target.closest("label,button,.bt-meme-open,.bt-sticker-open")) closeDmTools();
    });
    win.addEventListener("click", event => {
      if (!event.target.closest(".bt-dm-tools")) closeDmTools();
    });
    win.addEventListener("keydown", event => {
      if (event.key === "Escape") closeDmTools();
    });
    const dmEmojiPanel = $("btDmEmoji");
    const dmEmojiToggle = $("btDmEmojiToggle");
    dmEmojiToggle.onclick = () => {
      dmEmojiPanel.hidden = !dmEmojiPanel.hidden;
      dmEmojiToggle.setAttribute("aria-expanded", dmEmojiPanel.hidden ? "false" : "true");
      if (!dmEmojiPanel.hidden) closeDmTools();
    };
    dmEmojiPanel.querySelectorAll("[data-dm-emoji]").forEach(button => button.onclick = () => {
      const input = $("btDmInput"); input.value += button.dataset.dmEmoji; input.focus();
      dmEmojiPanel.hidden = true;
      dmEmojiToggle.setAttribute("aria-expanded", "false");
    });
    $("btDmPhoto").onchange = event => handleDmPhotoSelection(event, false);
    $("btDmCamera").onchange = event => handleDmPhotoSelection(event, true);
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
        chatAlert("Private-message push notifications are registered on this device. 💜","success");
      } else if (status) {
        chatAlert(status);
      }
    } catch (error) {
      chatAlert(error.message || "Could not enable private-message notifications.");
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
            const raw = String(msg.content || "");
            const preview = raw.startsWith("[[PHOTO]]") ? "📷 sent a photo" :
              raw.startsWith("[[VOICE]]") ? "🎙️ sent a voice message" :
              raw.startsWith("[[STICKER]]") ? "✨ sent a sticker" :
              raw.startsWith("[[MEME]]") ? "😂 sent a meme" : raw.trim().replace(/\s+/g, " ").slice(0, 90);
            if (!document.hidden) {
              showChatToast((peer.profile.display_name || "A tambay friend") + " · " + (preview || "sent you a message"), "info");
            }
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
      }).subscribe(state => {
        dmRealtimeState = state;
        if (state === "SUBSCRIBED" && dmActiveConversation) {
          catchUpDmMessages(dmActiveConversation).catch(error => {
            console.warn("[BT DM] Could not catch up after reconnect:", error);
          });
        }
      });
    startChatRecoveryRefresh();
  }

  // Main Universe identity resolver for the homepage DM system only.
  // Public Tambayan continues using getSocialProfiles() in chatroom code.
  const dmFrameLabels = {
    frame_classic:"Classic Circle Frame",frame_lavender:"Lavender Glow Frame",frame_pearl:"Soft Pearl Frame",
    frame_cloud:"Cloud Nine Frame",frame_galaxy:"Galaxy Frame",frame_stardust:"Stardust Frame",
    frame_roseglass:"Roseglass Frame",frame_royalcrest:"Royal Crest Frame",frame_moonlace:"Moonlace Frame",
    frame_bloomcrown:"Bloom Crown Frame",frame_prism:"Prism Heirloom Frame",
    frame_starlattice:"Starlattice Frame",frame_obsidian:"Obsidian Luxe Frame"
  };
  const dmAccessoryItems = {
    accessory_lavender_clips:{icon:"💎",name:"Lavender Crystal Clips"},
    accessory_pearl_pins:{icon:"🤍",name:"Pearl Hair Pins"},
    accessory_floating_butterflies:{icon:"🦋",name:"Floating Butterflies"},
    accessory_sakura_bloom:{icon:"🌸",name:"Sakura Bloom"},
    accessory_moonlit_ornament:{icon:"🌙",name:"Moonlit Ornament"},
    accessory_starlight_sprinkles:{icon:"✨",name:"Starlight Sprinkles"},
    accessory_crystal_tiara:{icon:"👑",name:"Crystal Tiara"},
    accessory_fairy_ear_wings:{icon:"🧚",name:"Fairy Ear Wings"},
    accessory_celestial_crown:{icon:"👑",name:"Celestial Crown"},
    accessory_ethereal_prism_halo:{icon:"🔮",name:"Ethereal Prism Halo"}
  };
  const dmDecorationItems = {
    avatar_aurora:{icon:"🦋",name:"Aurora Butterfly"},
    avatar_moonhalo:{icon:"🌙",name:"Moon Halo"},
    avatar_crown:{icon:"👑",name:"Golden Crown"},
    avatar_comet:{icon:"☄️",name:"Comet Companion"},
    avatar_sunbeam:{icon:"🌞",name:"Pocket Sunbeam"}
  };

  async function getMainProfiles(userIds) {
    const ids = [...new Set((userIds || []).filter(Boolean))];
    if (!ids.length) return new Map();
    const [profileResult, cardResult] = await Promise.all([
      client.from("profiles").select("user_id,display_name,avatar,photo_url").in("user_id", ids),
      client.from("main_profile_cards").select("user_id,equipped_items").in("user_id", ids)
    ]);
    if (profileResult.error) throw profileResult.error;
    // Cosmetic card data is optional. Keep conversations available if its
    // read policy or network request is unavailable on a particular account.
    if (cardResult.error) console.warn("[BT DM] Main profile collectibles could not be loaded:", cardResult.error);
    const cards = new Map((cardResult.data || []).map(row => [row.user_id, row]));
    const result = new Map();
    for (const row of profileResult.data || []) {
      const equipped = cards.get(row.user_id)?.equipped_items;
      const items = equipped && typeof equipped === "object" && !Array.isArray(equipped) ? equipped : {};
      const frameId = dmFrameLabels[items.frame] ? items.frame : "";
      const accessory = dmAccessoryItems[items.accessory] || null;
      const decoration = dmDecorationItems[items.avatar] || null;
      result.set(row.user_id, {
        user_id: row.user_id,
        display_name: row.display_name || "Tambay",
        avatar: row.avatar || "💜",
        photo_url: row.photo_url || "",
        frame_id: frameId,
        frame_name: frameId ? dmFrameLabels[frameId] : "",
        accessory_id: accessory ? items.accessory : "",
        accessory_icon: accessory?.icon || "",
        accessory_name: accessory?.name || "",
        decoration_id: decoration ? items.avatar : "",
        decoration_icon: decoration?.icon || "",
        decoration_name: decoration?.name || ""
      });
    }
    return result;
  }

  async function getDmSelfMainProfile() {
    if (dmSelfMainProfile) return dmSelfMainProfile;
    if (!dmSelfMainProfilePromise) {
      dmSelfMainProfilePromise = getMainProfiles([currentUser.id])
        .then(map => {
          dmSelfMainProfile = map.get(currentUser.id) || {
            display_name: profile?.display_name || "You",
            avatar: profile?.avatar || "💜"
          };
          return dmSelfMainProfile;
        })
        .catch(error => {
          console.warn("[BT DM] Could not load your main profile cosmetics for message display:", error);
          return {
            display_name: profile?.display_name || "You",
            avatar: profile?.avatar || "💜"
          };
        })
        .finally(() => { dmSelfMainProfilePromise = null; });
    }
    return dmSelfMainProfilePromise;
  }

  function loadDmConversations() {
    if (!client || !currentUser) return Promise.resolve();
    if (dmConversationsLoadPromise) return dmConversationsLoadPromise;
    loadDmClosedHeads();
    const pending = (async () => {
    const {data: mine, error} = await withRoomLoadTimeout(client.from("dm_participants")
      .select("conversation_id").eq("user_id", currentUser.id), "Private inbox memberships", 15000);
    if (error) throw error;
    const ids = [...new Set((mine||[]).map(x=>x.conversation_id))];
    const next = new Map();
    if (ids.length) {
      const {data: participants, error: pError} = await withRoomLoadTimeout(client.from("dm_participants")
        .select("conversation_id,user_id").in("conversation_id",ids), "Private inbox participants", 15000);
      if (pError) throw pError;
      const peers = [...new Set((participants||[]).map(x=>x.user_id).filter(id=>id!==currentUser.id))];
      // Homepage DM conversations always display the Main Universe Profile.
      // Profile decoration is optional: a profile/RLS/network hiccup must
      // never make valid private conversations disappear from the inbox.
      let byId = new Map();
      try {
        byId = await withRoomLoadTimeout(getMainProfiles(peers), "Private inbox profiles", 15000);
      } catch (profileError) {
        console.warn("[BT DM] Could not hydrate private inbox profile details; using fallback names:", profileError);
      }
      for (const id of ids) {
        const peerId = (participants||[]).find(x=>x.conversation_id===id && x.user_id!==currentUser.id)?.user_id;
        if (peerId) next.set(id,{peerId,profile:byId.get(peerId)||{display_name:"Tambay",avatar:"💜"}});
      }
    }
    dmConversations = next;
    // Existing conversations stay in the inbox; heads appear only after a chat is selected or a new DM arrives.
    // Prefer server-side read state so unread counts remain consistent across devices.
    dmUnreadCounts.clear();
    dmUnreadConversations.clear();
    if (ids.length) {
      try {
        const {data: unreadRows, error: unreadError} = await withRoomLoadTimeout(client.rpc("get_my_dm_unread_counts"), "Private inbox unread counts", 15000);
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
          const {data: recentMessages, error: messageError} = await withRoomLoadTimeout(client.from("dm_messages")
            .select("conversation_id,sender_id,created_at")
            .in("conversation_id", ids).neq("sender_id", currentUser.id)
            .order("created_at", {ascending:true}).limit(2000), "Private inbox unread messages", 15000);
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
      } catch (unreadError) {
        console.warn("[BT DM] Unread counts unavailable; keeping conversations visible:", unreadError);
      }
      try {
        const {data: latestRows, error: latestError} = await withRoomLoadTimeout(client.from("dm_messages")
          .select("id,conversation_id,sender_id,content,created_at")
          .in("conversation_id", ids).order("created_at", {ascending:false}).limit(2000), "Private inbox latest messages", 15000);
        if (latestError) throw latestError;
        dmLatestMessages.clear();
        for (const message of latestRows || []) {
          if (!dmLatestMessages.has(message.conversation_id)) dmLatestMessages.set(message.conversation_id, message);
        }
      } catch (latestError) {
        console.warn("[BT DM] Batched latest-message lookup failed; retrying conversations individually:", latestError);
        dmLatestMessages.clear();
        const fallbackRows = await Promise.all(ids.map(async id => {
          try {
            const result = await withRoomLoadTimeout(client.from("dm_messages")
              .select("id,conversation_id,sender_id,content,created_at,reply_to")
              .eq("conversation_id", id).order("created_at", {ascending:false})
              .order("id", {ascending:false}).limit(1), "Private inbox message fallback", 10000);
            if (result.error) throw result.error;
            return result.data?.[0] || null;
          } catch (fallbackError) {
            console.warn("[BT DM] Could not load latest message for conversation:", id, fallbackError);
            return null;
          }
        }));
        for (const message of fallbackRows) {
          if (message) dmLatestMessages.set(message.conversation_id, message);
        }
      }
    } else {
      dmLatestMessages.clear();
    }
    await renderDmDirectory();
    renderDmHeads();
    window.dispatchEvent(new CustomEvent("bt-dm-unread-change", { detail: { count: [...dmUnreadCounts.values()].reduce((sum, value) => sum + value, 0) } }));    })();
    dmConversationsLoadPromise = pending;
    pending.then(
      () => { if (dmConversationsLoadPromise === pending) dmConversationsLoadPromise = null; },
      () => { if (dmConversationsLoadPromise === pending) dmConversationsLoadPromise = null; }
    );
    return pending;
  }

  async function loadDmDirectory(skipRoomRefresh = false) {
    if (!client || !currentUser) return;
    try {
      // Keep the unified inbox current with joined group rooms, but never
      // populate its private-contact list from the global main-account directory.
      if (!skipRoomRefresh) {
        try { await refreshRoomList(); }
        catch (roomError) { console.warn("Could not refresh chatrooms for the inbox:", roomError); }
      }
      await loadDmConversations();
      renderDmDirectory();
    } catch(error) {
      const list = $("btDmList");
      if (list) list.innerHTML='<p style="padding:10px;color:#ffc1d0">Could not load conversations: '+dmEscape(error.message)+'</p>';
    }
  }

  async function renderDmDirectory() {
    const list=$("btDmList"); if(!list) return;
    const query=String($("btDmSearch")?.value||"").trim().toLowerCase();
    const existing=[...dmConversations.entries()].map(([id,item])=>({id,...item}));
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
      const preview=dmReplyPreviewText(raw);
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
        const preview=dmReplyPreviewText(raw);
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
    if(!html) html='<p style="padding:18px 12px;color:#c6b5d7;text-align:center">No conversations yet. When you message someone, they will appear here.</p>';
    list.innerHTML=html;
    // Only existing one-to-one conversations and joined group rooms appear here.
    // Starting a new DM remains available from a member's main profile.
    list.onclick = async event => {
      const target = event.target instanceof Element ? event.target : event.target?.parentElement;
      const row = target?.closest("button.bt-dm-contact");
      if (!row || !list.contains(row)) return;
      if (row.dataset.dmConversation) {
        event.preventDefault();
        const conversationId = String(row.dataset.dmConversation);
        try { await openDmConversation(conversationId, { fullscreen: true }); }
        catch (error) {
          console.error("Could not open private conversation:", error);
          const messages = $("btDmMessages");
          if (messages) messages.textContent = error?.message || "Could not open this conversation.";
        }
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
      await openDmConversation(data, { fullscreen: true });
    } catch(error) {
      chatAlert(error.message||"Could not open private conversation.");
    }
  }
  window.btOpenDmWithUser = startDirectConversation;

  window.btRenderPrivateInbox = async function(container) {
    if (!container) return;
    const retry = () => {
      const button = container.querySelector("[data-private-inbox-retry]");
      if (button) button.addEventListener("click", () => window.btRenderPrivateInbox(container), { once:true });
    };
    container.innerHTML = '<div class="community-inbox-loading"><span class="bt-dm-loading-spinner" aria-hidden="true"></span><span>Loading your private conversations…</span></div>';
    if (!client || !currentUser || currentUser.is_anonymous) {
      container.innerHTML = '<p class="community-empty">Please sign in to view your private messages.</p>';
      return;
    }
    try {
      await withRoomLoadTimeout(loadDmConversations(), "Private inbox", 20000);
      const entries = [...dmConversations.entries()].map(([id, item]) => ({ id, ...item }));
      entries.sort((a,b) => {
        const at = Date.parse(dmLatestMessages.get(a.id)?.created_at || "") || 0;
        const bt = Date.parse(dmLatestMessages.get(b.id)?.created_at || "") || 0;
        return bt - at;
      });
      if (!entries.length) {
        container.innerHTML = '<div class="community-inbox-empty"><span aria-hidden="true">💌</span><strong>Your inbox is quiet</strong><p>Start a private conversation by visiting Members and choosing Message.</p></div>';
        return;
      }
      container.innerHTML = entries.map(item => {
        const latest = dmLatestMessages.get(item.id);
        const raw = String(latest?.content || "No messages yet");
        const preview = dmReplyPreviewText(raw);
        const unread = Number(dmUnreadCounts.get(item.id) || 0);
        const stamp = latest?.created_at ? new Date(latest.created_at).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) : "";
        const avatar = item.profile.photo_url
          ? '<img src="' + dmEscape(item.profile.photo_url) + '" alt="" loading="lazy">'
          : dmEscape(item.profile.avatar || "💜");
        return '<button type="button" class="bt-home-dm-row ' + (unread ? "is-unread" : "") + '" data-dm-conversation="' + dmEscape(item.id) + '">' +
          '<span class="bt-home-dm-avatar">' + avatar + '</span>' +
          '<span class="bt-home-dm-copy"><strong>' + dmEscape(item.profile.display_name || "Tambay") + '</strong><small>' + dmEscape(preview.slice(0,90)) + '</small></span>' +
          '<span class="bt-home-dm-meta">' + (unread ? '<b>' + (unread > 99 ? "99+" : unread) + '</b>' : '') + '<small>' + dmEscape(stamp) + '</small></span>' +
          '</button>';
      }).join("");
    } catch (error) {
      container.innerHTML = '<div class="community-inbox-error"><p>' + dmEscape(error.message || "Your conversations could not be loaded.") + '</p><button type="button" data-private-inbox-retry>↻ Try again</button></div>';
      retry();
      return;
    }
    container.onclick = async event => {
      const row = event.target.closest("button[data-dm-conversation]");
      if (!row || !container.contains(row) || row.dataset.opening === "1") return;
      const conversationId = String(row.dataset.dmConversation || "");
      if (!conversationId) return;
      row.dataset.opening = "1";
      row.disabled = true;
      try {
        const panel = $("btDmPanel");
        if (panel) panel.hidden = true;
        await openDmConversation(conversationId, { fullscreen: true });
        const win = $("btDmWindow");
        if (win) win.hidden = false;
      } catch (error) {
        console.error("Could not open private inbox conversation:", error);
        row.disabled = false;
        delete row.dataset.opening;
        status(error.message || "Could not open this conversation.", true);
      }
    };
  };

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
    channel.on("broadcast", { event:"typing" }, payload => {
      const data = payload?.payload || {};
      if (data.sender_id === currentUser.id || dmActiveConversation !== conversationId) return;
      const indicator = $("btDmTyping");
      if (!indicator) return;
      if (dmTypingHideTimer) clearTimeout(dmTypingHideTimer);
      if (data.is_typing) {
        const peerName = dmActivePeer?.profile?.display_name || "They";
        indicator.textContent = "";
        const label = document.createElement("span");
        label.textContent = peerName + " is typing";
        const dots = document.createElement("span");
        dots.className = "bt-dm-typing-dots";
        dots.setAttribute("aria-hidden", "true");
        dots.innerHTML = "<i></i><i></i><i></i>";
        indicator.append(label, dots);
        indicator.hidden = false;
        dmTypingHideTimer = setTimeout(() => { indicator.hidden = true; }, 3200);
      } else {
        indicator.hidden = true;
      }
    });

    // Do not expose the channel to the composer until Supabase confirms that
    // the broadcast subscription is live. Sending before SUBSCRIBED can drop
    // the first typing event on slower mobile connections.
    await new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => finish(new Error("Typing channel connection timed out.")), 8000);
      const finish = error => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) reject(error);
        else resolve();
      };
      channel.subscribe(status => {
        if (status === "SUBSCRIBED") finish();
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          finish(new Error("Typing channel could not connect (" + status + ")."));
        }
      });
    }).catch(async error => {
      try { await client.removeChannel(channel); } catch (_) {}
      throw error;
    });
    if (dmActiveConversation !== conversationId) {
      try { await client.removeChannel(channel); } catch (_) {}
      return;
    }
    dmTypingChannel = channel;
    dmTypingConversation = conversationId;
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

  async function catchUpDmMessages(conversationId) {
    const id = String(conversationId || "");
    if (!client || !currentUser || !id || dmActiveConversation !== id) return;
    const { data, error } = await client.from("dm_messages")
      .select("id,conversation_id,sender_id,content,created_at,reply_to")
      .eq("conversation_id", id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(50);
    if (error) throw error;
    if (dmActiveConversation !== id) return;
    let incoming = false;
    for (const message of (data || []).reverse()) {
      if (dmActiveConversation !== id) return;
      if (!document.querySelector('#btDmMessages [data-dm-message="' + CSS.escape(String(message.id)) + '"]')) {
        if (message.sender_id !== currentUser.id) incoming = true;
        await appendDmMessage(message);
      }
    }
    if (incoming && dmActiveConversation === id) await markDmRead(id);
  }

  // Realtime is the primary delivery path. Poll only the open conversation
  // while its channel is disconnected, so recovery stays quick without
  // adding routine database traffic when realtime is healthy.
  function startChatRecoveryRefresh() {
    if (chatRecoveryTimer) return;
    chatRecoveryTimer = window.setInterval(async () => {
      if (document.hidden || chatRecoveryBusy) return;
      const recoveries = [];
      if (currentRoom && roomChannel && roomRealtimeState !== "SUBSCRIBED") {
        recoveries.push(catchUpRoomMessages());
      }
      if (dmActiveConversation && dmChannel && dmRealtimeState !== "SUBSCRIBED") {
        recoveries.push(catchUpDmMessages(dmActiveConversation));
      }
      if (!recoveries.length) return;
      chatRecoveryBusy = true;
      try {
        const results = await Promise.allSettled(recoveries);
        results.forEach(result => {
          if (result.status === "rejected") console.warn("[BT CHAT] Recovery refresh failed:", result.reason);
        });
      } finally {
        chatRecoveryBusy = false;
      }
    }, 3000);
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

  async function openDmConversation(conversationId, options = {}) {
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
    // Inbox conversations open as a proper full-screen chat. Floating chatheads
    // keep their compact window unless the current conversation is already maximized.
    const fullscreen = options.fullscreen === true ||
      (options.fullscreen !== false && win.classList.contains("bt-dm-maximized"));
    win.classList.toggle("bt-dm-maximized", fullscreen);
    // The compact-window keyboard viewport class applies bottom/height offsets.
    // Clear those offsets and set viewport geometry inline so older media rules
    // cannot pull a maximized inbox conversation down the screen.
    win.classList.remove("bt-dm-viewport-aware", "bt-dm-keyboard-open");
    const viewportStyles = ["position","top","right","bottom","left","inset","width","height","min-width","min-height","max-width","max-height","margin","padding","border-radius","transform"];
    viewportStyles.forEach(property => win.style.removeProperty(property));
    if (fullscreen) {
      win.style.setProperty("position", "fixed", "important");
      win.style.setProperty("inset", "0", "important");
      win.style.setProperty("width", "100vw", "important");
      win.style.setProperty("height", "100dvh", "important");
      win.style.setProperty("min-width", "0", "important");
      win.style.setProperty("min-height", "0", "important");
      win.style.setProperty("max-width", "none", "important");
      win.style.setProperty("max-height", "none", "important");
      win.style.setProperty("margin", "0", "important");
      win.style.setProperty("padding", "0", "important");
      win.style.setProperty("border-radius", "0", "important");
      win.style.setProperty("transform", "none", "important");
    }
    document.documentElement.classList.toggle("bt-chat-fullscreen-open", fullscreen);
    if (fullscreen) document.body.style.setProperty("overflow", "hidden");
    else document.body.style.removeProperty("overflow");
    const maximizeControl = $("btDmMaximize");
    if (maximizeControl) {
      maximizeControl.textContent = fullscreen ? "❐" : "⛶";
      maximizeControl.title = fullscreen ? "Restore chat size" : "Maximize chat";
      maximizeControl.setAttribute("aria-label", fullscreen ? "Restore chat size" : "Maximize chat");
      maximizeControl.setAttribute("aria-pressed", fullscreen ? "true" : "false");
    }
    // Reveal the chat immediately; resolve missing peer details and history after it is visible.
    panel.hidden=true;
    win.hidden=false;
    // Let the [hidden] CSS rule control visibility; forcing display:flex!important
    // prevents close/minimize from hiding this window.
    win.style.setProperty("z-index", "2147483647", "important");
    messages.innerHTML='<div class="bt-dm-loading" role="status"><span class="bt-dm-loading-spinner" aria-hidden="true"></span><span>Loading your messages…</span></div>';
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
      if(openVersion===dmOpenVersion) {
        const box=$("btDmMessages");
        if(box) {
          box.replaceChildren();
          const note=document.createElement("p"); note.className="bt-dm-load-error";
          note.textContent="This conversation could not be matched to your account. Refresh the inbox and try again.";
          const retry=document.createElement("button"); retry.type="button"; retry.className="bt-dm-retry"; retry.textContent="↻ Refresh inbox";
          retry.addEventListener("click",async()=>{try{await loadDmConversations();await openDmConversation(conversationId, { fullscreen: true });}catch(error){chatAlert(error.message||"Inbox refresh failed.");}},{once:true});
          box.append(note,retry);
        }
      }
      return;
    }
    dmActiveConversation=conversationId;
    dmActivePeer=resolvedPeer;
    try { await joinDmTypingChannel(conversationId); }
    catch (typingError) { console.warn("DM typing presence could not connect:", typingError); }
    $("btDmTitle").innerHTML='<span class="bt-dm-title-avatar">'+(resolvedPeer.profile.photo_url?'<img src="'+dmEscape(resolvedPeer.profile.photo_url)+'" alt="" style="width:28px;height:28px;object-fit:cover;border-radius:50%;vertical-align:middle">':dmEscape(resolvedPeer.profile.avatar||"💜"))+'</span> '+dmEscape(resolvedPeer.profile.display_name||"Tambay");
    loadDmConversationTheme(resolvedPeer.peerId);
    $("btDmInput").focus({preventScroll:true});
    try {
      // Fetch history and read status together instead of waiting on two network round trips.
      const [messagesResult,readResult,myReadResult]=await withRoomLoadTimeout(Promise.all([
        client.from("dm_messages").select("id,conversation_id,sender_id,content,created_at,reply_to")
          .eq("conversation_id",conversationId)
          .order("created_at",{ascending:false}).order("id",{ascending:false}).limit(250),
        client.from("dm_participants").select("last_read_at")
          .eq("conversation_id",conversationId).eq("user_id",resolvedPeer.peerId).limit(1),
        client.from("dm_participants").select("last_read_at")
          .eq("conversation_id",conversationId).eq("user_id",currentUser.id).limit(1)
      ]), "Private messages", 15000);
      if(openVersion!==dmOpenVersion || dmActiveConversation!==conversationId) return;
      if(messagesResult.error) throw messagesResult.error;
      if(myReadResult.error) throw myReadResult.error;
      dmPeerLastReadAt=readResult.data?.[0]?.last_read_at||null;
      const myLastReadAt=myReadResult.data?.[0]?.last_read_at||null;
      const chronologicalMessages=[...(messagesResult.data||[])].reverse();
      const firstUnread=chronologicalMessages.find(message =>
        message.sender_id!==currentUser.id &&
        (!myLastReadAt || Date.parse(message.created_at||"") > Date.parse(myLastReadAt))
      );
      $("btDmMessages").innerHTML="";
      // Render in chronological order, then position the viewport at unread messages.
      await withRoomLoadTimeout((async () => {
        for(const message of chronologicalMessages) {
          if(openVersion!==dmOpenVersion || dmActiveConversation!==conversationId) return;
          await appendDmMessage(message);
        }
      })(), "Private message details", 15000);
      if(openVersion!==dmOpenVersion || dmActiveConversation!==conversationId) return;
      const messageViewport=$("btDmMessages");
      if(firstUnread) {
        const unreadBubble=messageViewport.querySelector('[data-dm-message="'+CSS.escape(String(firstUnread.id))+'"]');
        if(unreadBubble) {
          const divider=document.createElement("div");
          divider.className="bt-dm-unread-divider";
          divider.setAttribute("role","separator");
          divider.textContent="Unread messages";
          messageViewport.insertBefore(divider,unreadBubble);
          messageViewport.scrollTop=Math.max(0,messageViewport.scrollTop+unreadBubble.getBoundingClientRect().top-messageViewport.getBoundingClientRect().top-12);
        } else {
          messageViewport.scrollTop=messageViewport.scrollHeight;
        }
      } else {
        messageViewport.scrollTop=messageViewport.scrollHeight;
      }
      markDmRead(conversationId);
      startDmSeenPolling(conversationId, resolvedPeer.peerId);
      dmUnreadConversations.delete(conversationId);
      dmUnreadCounts.delete(conversationId);
      dmHeads.delete(conversationId);
      loadDmClosedHeads();
      dmClosedHeads.delete(conversationId);
      saveDmClosedHeads();
      renderDmHeads();
    } catch(error) {
      if(openVersion===dmOpenVersion) {
        const box = $("btDmMessages");
        if (box) {
          box.replaceChildren();
          const note = document.createElement("p");
          note.className = "bt-dm-load-error";
          note.textContent = error.message || "Could not load messages. Please try again.";
          const retry = document.createElement("button");
          retry.type = "button";
          retry.className = "bt-dm-retry";
          retry.textContent = "↻ Retry loading messages";
          retry.addEventListener("click", () => openDmConversation(conversationId), { once:true });
          box.append(note, retry);
        }
      }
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
      viewer.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(8,5,14,.94);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;";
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
    if(raw.startsWith("[[VIDEO]]")) return "🎬 Video";
    if(raw.startsWith("[[STICKER]]")) return "✨ Sticker";
    if(raw.startsWith("[[MEME]]")) return "😂 Meme";
    return raw.trim().replace(/\s+/g," ").slice(0,110) || "Message";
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
    // DM message cosmetics always come from the sender's Main Tambayanverse Profile.
    const senderProfile = mine
      ? await getDmSelfMainProfile()
      : (dmActivePeer?.profile || {display_name:"Tambay",avatar:"💜"});
    const senderBar = document.createElement("div");
    senderBar.className = "bt-dm-sender";
    const senderAvatar = document.createElement("span");
    senderAvatar.className = "bt-dm-message-avatar";
    senderAvatar.dataset.frame = senderProfile.frame_id || "";
    if (senderProfile.photo_url) {
      const senderImage = document.createElement("img");
      senderImage.src = senderProfile.photo_url;
      senderImage.alt = "";
      senderImage.loading = "lazy";
      senderAvatar.appendChild(senderImage);
    } else {
      senderAvatar.textContent = senderProfile.avatar || "💜";
    }
    if (senderProfile.decoration_icon) {
      const senderDecoration = document.createElement("span");
      senderDecoration.className = "bt-dm-message-decoration";
      senderDecoration.textContent = senderProfile.decoration_icon;
      senderDecoration.title = senderProfile.decoration_name || "Avatar decoration";
      senderDecoration.setAttribute("aria-hidden", "true");
      senderAvatar.appendChild(senderDecoration);
    }
    if (senderProfile.accessory_icon) {
      const senderAccessory = document.createElement("span");
      senderAccessory.className = "bt-dm-message-accessory";
      senderAccessory.textContent = senderProfile.accessory_icon;
      senderAccessory.title = senderProfile.accessory_name || "Avatar accessory";
      senderAccessory.setAttribute("aria-hidden", "true");
      senderAvatar.appendChild(senderAccessory);
    }
    const senderName = document.createElement("strong");
    senderName.className = "bt-dm-sender-name";
    senderName.textContent = mine ? "You" : (senderProfile.display_name || "Tambay");
    senderBar.append(senderAvatar, senderName);
    item.appendChild(senderBar);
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
      const {data,error}=await getCachedSignedMediaUrl("dm-media", path);
      if(!error && data?.signedUrl) { const video=document.createElement("video"); video.src=data.signedUrl; video.controls=true; video.playsInline=true; video.preload="none"; video.className="bt-dm-photo"; item.appendChild(video); }
      else { const failed=document.createElement("span"); failed.textContent="🎬 Video unavailable"; item.appendChild(failed); }
    } else if(raw.startsWith("[[PHOTO]]") || raw.startsWith("[[VOICE]]")) {
      const path=raw.slice(raw.indexOf("]]")+2);
      const {data,error}=await getCachedSignedMediaUrl("dm-media", path);
      if(!error && data?.signedUrl) {
        if(raw.startsWith("[[PHOTO]]")) {
          const originalUrl = data.signedUrl;
          const display = await getMediaDisplayUrl("dm-media", path, originalUrl);
          const img=document.createElement("img"); img.crossOrigin="anonymous"; img.src=display.url; img.alt="Private photo — tap to enlarge"; img.loading="lazy"; img.decoding="async"; img.className="bt-dm-photo"; img.tabIndex=0; img.setAttribute("role","button"); img.setAttribute("aria-label","View photo full size"); img.onclick=()=>showDmPhotoPreview(originalUrl); img.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();showDmPhotoPreview(originalUrl);}}; generateMediaThumbnailAfterLoad(img,"dm-media",path,display.isThumbnail); item.appendChild(img);
        } else {
          const voice=document.createElement("div"); voice.className="bt-dm-voice-card";
          const audio=document.createElement("audio"); audio.preload="none"; audio.src=data.signedUrl; audio.className="bt-dm-audio-engine";
          const play=document.createElement("button"); play.type="button"; play.className="bt-dm-voice-play"; play.textContent="▶";
          play.setAttribute("aria-label","Play voice message");
          const info=document.createElement("span"); info.className="bt-dm-voice-info"; info.textContent="Voice message · Tap to play";
          const download=document.createElement("a"); download.className="bt-dm-voice-download"; download.href=data.signedUrl; download.download="voice-message"; download.textContent="↓ Download"; download.setAttribute("aria-label","Download voice message");
          play.onclick=async()=>{ if(audio.paused){ try{await audio.play();}catch(error){info.textContent="Unable to play audio in this browser";} } else audio.pause(); };
          voice.onclick=event=>{ if(event.target.closest("a,button")) return; play.click(); };
          audio.onplay=()=>{play.textContent="Ⅱ";play.setAttribute("aria-label","Pause voice message");info.textContent="Playing voice message…";};
          audio.onpause=()=>{play.textContent="▶";play.setAttribute("aria-label","Play voice message");if(!audio.ended)info.textContent="Voice message · Tap to play";};
          audio.onended=()=>{play.textContent="▶";play.setAttribute("aria-label","Play voice message");info.textContent="Voice message · Tap to replay";};
          audio.onerror=()=>{info.textContent="Voice message unavailable";play.disabled=true;};
          voice.append(audio,play,info,download); item.appendChild(voice);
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
    const react=document.createElement("button"); react.type="button"; react.textContent="☺ React";
    react.setAttribute("aria-label","React to message");
    react.onclick=event=>{event.preventDefault();event.stopPropagation();event.stopImmediatePropagation?.();try{showBubbleReactionPicker(item,message,"dm");}catch(error){console.error("[BT DM] Reaction picker failed:",error);chatAlert("Reaction picker could not open. Please try again.");}};
    actions.append(reply,react); item.appendChild(actions);
    const time=document.createElement("small"); time.className="bt-dm-time";
    time.dataset.createdAt = message.created_at || "";
    time.dataset.mine = mine ? "true" : "false";
    time.dataset.clockLabel = new Date(message.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
    time.textContent = time.dataset.clockLabel + (mine && dmPeerLastReadAt && new Date(dmPeerLastReadAt)>=new Date(message.created_at) ? " · Seen" : " · Sent");
    item.appendChild(time); box.appendChild(item);
    // Enable the same long-press / right-click reaction picker used in chatrooms.
    // Attach after mounting so the gesture is active on the visible DM bubble.
    item.dataset.btLongPressReact = "enabled";
    item.style.setProperty("touch-action","pan-y");
    item.style.setProperty("-webkit-touch-callout","none");
    attachBubbleReactionGesture(item,message,"dm");
    // Scroll after insertion and again next frame so the latest bubble stays
    // visible even when its content changes the message height.
    box.scrollTop=box.scrollHeight;
    requestAnimationFrame(() => {
      if (box.isConnected && message.conversation_id === dmActiveConversation) box.scrollTop = box.scrollHeight;
    });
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
        showChatToast("Your message was sent, but its push notification could not be delivered.", "error");
        return;
      }
      if (!data?.sent) console.warn("Private-message push had no registered recipient devices.", data);
    } catch (error) {
      console.warn("Private-message push could not be requested:", error);
    }
  }

  async function prepareChatPhotoForUpload(file) {
  if (!file || !/^image\/(jpeg|png|webp|gif)$/i.test(file.type || "")) {
    throw new Error("Please choose a JPG, PNG, WebP, or GIF photo.");
  }
  // Keep animated GIFs intact rather than flattening them to a still image.
  if (file.type === "image/gif") {
    return { blob: file, contentType: "image/gif", extension: "gif" };
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close?.();
    throw new Error("Your browser couldn't prepare that photo.");
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.76));
  if (!blob) throw new Error("Your browser couldn't compress that photo.");
  return { blob, contentType: "image/webp", extension: "webp" };
}

async function uploadDmMedia(file, kind, conversationIdOverride = "") {
    if (!client || !currentUser) throw new Error("Please sign in again before sending media.");
    if (!file) throw new Error("No media file was selected.");
    const conversationId = String(conversationIdOverride || dmActiveConversation || "");
    if (!conversationId) throw new Error("Open a private conversation before sending a photo.");
    if(file.size>10*1024*1024) throw new Error("Media must be 10MB or smaller.");
    const replyTo=dmReplyTo;
    const prepared=kind==="photo"?await prepareChatPhotoForUpload(file):{blob:file,contentType:file.type||"audio/webm",extension:(file.name.split(".").pop()||"webm").replace(/[^a-z0-9]/gi,"").toLowerCase()};
    const path=conversationId+"/"+currentUser.id+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+prepared.extension;
    const {error:uploadError}=await client.storage.from("dm-media").upload(path,prepared.blob,{contentType:prepared.contentType,cacheControl:"1800",upsert:false});
    if(uploadError) throw uploadError;
    const content=(kind==="photo"?"[[PHOTO]]":"[[VOICE]]")+path;
    const {data,error}=await client.from("dm_messages").insert({conversation_id:conversationId,sender_id:currentUser.id,content,reply_to:replyTo}).select("id,conversation_id,sender_id,content,created_at,reply_to").single();
    if(error) { await client.storage.from("dm-media").remove([path]); throw error; }
    if (dmActiveConversation === conversationId) {
      clearDmReplyComposer();
      await appendDmMessage(data);
    }
    requestDmPushForMessage(data.id);
    loadDmConversations();
  }

  function handleDmPhotoSelection(event, fromCamera) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) openPhotoDraft(file, "dm", fromCamera ? "btDmCamera" : null);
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
      chatAlert(error.message||"Could not send voice message.");
    } finally { sendButton.disabled=false; }
  }

  async function toggleDmVoiceRecording() {
    const button=$("btDmVoice");
    if(dmVoiceRecorder && dmVoiceRecorder.state!=="inactive") { dmVoiceRecorder.stop(); return; }
    if(!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==="undefined") { chatAlert("Voice recording is not supported in this browser."); return; }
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
        $("btDmVoiceStatus").hidden=true; button.textContent="🎙️ Voice"; button.title="Record voice message";
        if(!blob.size) { chatAlert("No audio was recorded. Please try again."); return; }
        if(blob.size>10*1024*1024) { chatAlert("Voice message must be 10MB or smaller."); return; }
        dmVoicePreviewBlob=blob;
        dmVoicePreviewUrl=URL.createObjectURL(blob);
        $("btDmVoicePreviewAudio").src=dmVoicePreviewUrl;
        $("btDmVoicePreview").hidden=false;
      };
      dmVoiceRecorder.start();
      button.textContent="⏹ Stop"; button.title="Stop recording";
      $("btDmVoiceStatus").hidden=false;
    } catch(error) {
      dmVoiceStream?.getTracks().forEach(t=>t.stop()); dmVoiceStream=null; dmVoiceRecorder=null;
      $("btDmVoiceStatus").hidden=true; button.textContent="🎙️ Voice"; button.title="Record voice message";
      chatAlert(error.message||"Microphone access was unavailable.");
    }
  }

  async function sendStickerToDm(stickerId) {
    if (!client || !currentUser || !dmActiveConversation) throw new Error("Open a private conversation first.");
    const conversationId = String(dmActiveConversation), replyTo = dmReplyTo;
    const sticker = window.BTStickerCatalog?.find(item => item.id === stickerId);
    if (!sticker) throw new Error("Sticker not found.");
    const { data, error } = await client.from("dm_messages").insert({
      conversation_id: conversationId, sender_id: currentUser.id,
      content: "[[STICKER]]" + stickerId, reply_to: replyTo
    }).select("id,conversation_id,sender_id,content,created_at,reply_to").single();
    if (error) throw error;
    if (dmActiveConversation === conversationId) {
      clearDmReplyComposer();
      await appendDmMessage(data);
    }
    requestDmPushForMessage(data.id); loadDmConversations();
  }

  async function sendMemeToDm(memeId) {
    if (!client || !currentUser || !dmActiveConversation) throw new Error("Open a private conversation first.");
    const conversationId = String(dmActiveConversation), replyTo = dmReplyTo;
    if (!window.BTMemeCatalog?.some(item => item.id === memeId)) throw new Error("Meme not found.");
    const { data, error } = await client.from("dm_messages").insert({
      conversation_id: conversationId, sender_id: currentUser.id,
      content: "[[MEME]]" + memeId, reply_to: replyTo
    }).select("id,conversation_id,sender_id,content,created_at,reply_to").single();
    if (error) throw error;
    if (dmActiveConversation === conversationId) {
      clearDmReplyComposer();
      await appendDmMessage(data);
    }
    requestDmPushForMessage(data.id); loadDmConversations();
  }

  async function sendDirectMessage(event) {
    event.preventDefault();
    const input=$("btDmInput"), content=input.value.trim();
    const conversationId=String(dmActiveConversation||"");
    const replyTo=dmReplyTo;
    if(!content || !conversationId) return;
    sendDmTypingState(false);
    const button=$("btDmForm").querySelector("button");
    button.disabled=true;
    try {
      const {data,error}=await client.from("dm_messages").insert({
        conversation_id:conversationId,sender_id:currentUser.id,content,reply_to:replyTo
      }).select("id,conversation_id,sender_id,content,created_at,reply_to").single();
      if(error) throw error;
      if (dmActiveConversation === conversationId) {
        input.value="";
        clearDmReplyComposer();
        await appendDmMessage(data);
      }
      // Request a background push for the other participant's registered devices.
      requestDmPushForMessage(data.id);
      loadDmConversations();
    } catch(error) {
      chatAlert(error.message||"Your message couldn't be sent.");
    } finally {
      button.disabled=false;
      if (dmActiveConversation === conversationId) input.focus();
    }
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
    if (win) {
      win.hidden = true;
      win.classList.remove("bt-dm-maximized", "bt-dm-viewport-aware", "bt-dm-keyboard-open");
      ["position","top","right","bottom","left","inset","width","height","min-width","min-height","max-width","max-height","margin","padding","border-radius","transform"].forEach(property => win.style.removeProperty(property));
    }
    document.documentElement.classList.remove("bt-chat-fullscreen-open");
    document.body.style.removeProperty("overflow");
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


  // Build one consistent, full-screen room conversation toolbar without
  // replacing existing controls or their event handlers.
  function ensureRoomConversationChrome() {
    const room = $("onlineRoom");
    const top = room?.querySelector(".online-room-top");
    const actions = top?.querySelector(".online-room-actions");
    if (!room || !top || !actions) return;
    // Room Inbox already owns the preferred two-row header. Do not rebuild it
    // with the legacy chat-header wrapper after the room has been moved.
    if (room.querySelector(".bt-room-conversation-heading")) return;
    if (top.querySelector(".bt-room-chat-header")) return;

    const titleBlock = top.firstElementChild;
    const back = $("onlineLeaveRoom");
    const media = actions.querySelector('[data-open-media-album="room"]');
    const more = document.createElement("button");
    more.type = "button";
    more.className = "bt-room-more-button";
    more.textContent = "⋯";
    more.setAttribute("aria-label", "More chatroom options");
    more.setAttribute("aria-expanded", "false");
    more.title = "More options";

    const menu = document.createElement("div");
    menu.className = "bt-room-more-menu";
    menu.hidden = true;
    menu.setAttribute("role", "group");
    menu.setAttribute("aria-label", "Chatroom options");

    // Move existing actions so their original handlers remain attached.
    [...actions.children].forEach(control => {
      if (control === back || control === media) return;
      menu.appendChild(control);
    });
    const themePanel = room.querySelector(".online-chat-theme-panel");
    if (themePanel && themePanel.parentElement !== menu) menu.appendChild(themePanel);

    const right = document.createElement("div");
    right.className = "bt-room-header-actions";
    if (media) right.appendChild(media);
    right.append(more, menu);

    const header = document.createElement("div");
    header.className = "bt-room-chat-header";
    if (back) {
      back.textContent = "←";
      back.setAttribute("aria-label", "Back to Room Inbox");
      back.title = "Back";
      header.appendChild(back);
    }
    if (titleBlock) {
      titleBlock.classList.add("bt-room-title-block");
      header.appendChild(titleBlock);
    }
    header.appendChild(right);
    top.replaceChildren(header);

    more.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      menu.hidden = !menu.hidden;
      more.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
    });
    menu.addEventListener("click", event => {
      if (event.target.closest("button") && !event.target.closest(".online-chat-theme-toggle")) {
        menu.hidden = true;
        more.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("click", event => {
      if (!header.contains(event.target)) {
        menu.hidden = true;
        more.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        menu.hidden = true;
        more.setAttribute("aria-expanded", "false");
      }
    });
  }

  async function openRoomChathead(roomId) {
    const id = String(roomId || "");
    if (!id || !client || !currentUser) {
      status("Please wait for chat to finish connecting, then try again.", true);
      return;
    }
    loadDmClosedHeads();
    dmClosedHeads.delete(id);
    saveDmClosedHeads();
    const activeDmWindow = $("btDmWindow");
    if (activeDmWindow && !activeDmWindow.hidden && dmActiveConversation) minimizeDmWindow();
    // Detect the actual screen, not a body class that another navigation
    // handler may have cleared while the room lookup was awaiting Supabase.
    window.__btRoomOpenedFromInbox = !!(
      document.getElementById("btRoomInboxScreen") &&
      !document.getElementById("btRoomInboxScreen").hidden
    );
    window.__btRoomInboxReturnActive = window.__btRoomOpenedFromInbox;
    try {
      // Reveal the full-screen conversation immediately. Room lookup and
      // history loading now happen inside the visible destination.
      const openingRoomWindow = $("onlineRoom");
      if (openingRoomWindow) openingRoomWindow.style.display = "block";
      section.classList.add("bt-room-open");
      $("onlineRoomTitle").textContent = "Opening chatroom…";
      $("onlineMessages").innerHTML = '<span class="online-muted">Connecting to your chatroom…</span>';
      if (typeof section.__btShowOnlineView === "function") {
        section.__btShowOnlineView("chat");
      }
      if (window.__btRoomOpenedFromInbox) {
        // The Inbox screen sits above normal app layers; hide it before
        // revealing the conversation, then restore it when the user goes back.
        window.__btCloseRoomInboxScreen?.();
        if (typeof window.__btOpenRoomConversationLayer === "function") {
          // Close any stale Chatroom page/layer first, then move the single
          // live chat interface into the Inbox conversation layer.
          window.__btCloseChatroomPage?.();
          window.__btOpenRoomConversationLayer(id, true);
        } else {
          showChatroomView(id);
        }
      } else {
        // Room heads and the private-message inbox return through the normal
        // Chatroom page. Reserve the overlay layer for the Public Room Inbox.
        showChatroomView(id);
      }
      let target = joinedRooms.find(item => String(item.id) === id);
      if (!target) {
        await refreshRoomList();
        target = joinedRooms.find(item => String(item.id) === id);
      }
      // Fetch the room directly as a fallback; refreshRoomList can finish
      // without updating the local array if a temporary membership query fails.
      if (!target) {
        const { data: membership, error: membershipError } = await withRoomLoadTimeout(
          client.from("room_members").select("room_id")
            .eq("room_id", id).eq("user_id", currentUser.id).maybeSingle(),
          "Chatroom membership"
        );
        if (membershipError) throw membershipError;
        if (!membership) throw new Error("You are no longer a member of this chatroom.");
        const { data: room, error: roomError } = await withRoomLoadTimeout(
          client.from("rooms").select("id,room_code,room_name").eq("id", id).single(),
          "Chatroom details"
        );
        if (roomError) throw roomError;
        target = room;
        if (!joinedRooms.some(item => String(item.id) === id)) joinedRooms.push(room);
      }
      if (!target.room_code || !target.room_name) {
        const { data: room, error } = await withRoomLoadTimeout(
          client.from("rooms").select("id,room_code,room_name").eq("id", id).single(),
          "Chatroom details"
        );
        if (error) throw error;
        target = room;
      }
      const panel = $("btDmPanel");
      if (panel) panel.hidden = true;
      const welcomeScreen = $("welcomeUniverse");
      if (welcomeScreen) welcomeScreen.hidden = true;
      document.documentElement.classList.remove("welcome-open");
      // The conversation layer is already visible. Hydrate the selected
      // room inside it so a slow message query never leaves Inbox underneath.
      await enterRoom(target.id, target.room_code, target.room_name);
      ensureRoomConversationChrome();
      // Reassert the complete chat layout after the Online Tambayan panel has
      // been moved into the top-level layer. This prevents a hidden/collapsed
      // flex ancestor from leaving only the room header and Media action visible.
      const roomRoot = $("onlineTambayan");
      const chatView = roomRoot?.querySelector('.online-section-view[data-online-panel="chat"]');
      const roomWindow = $("onlineRoom");
      if (roomWindow) {
        if (window.__btRoomOpenedFromInbox) roomWindow.classList.remove("bt-room-maximized");
        else roomWindow.classList.add("bt-room-maximized");
      }
      const roomColumns = roomWindow?.querySelector(".online-columns");
      const messageBox = roomColumns?.querySelector(":scope > .online-box:first-child");
      const messages = $("onlineMessages");
      const composer = $("onlineMessageForm");
      [chatView, roomWindow, roomColumns, messageBox, messages, composer].forEach(node => {
        if (node) node.hidden = false;
      });
      if (chatView) chatView.style.setProperty("display", "flex", "important");
      if (roomWindow) roomWindow.style.setProperty("display", "flex", "important");
      if (roomColumns) roomColumns.style.setProperty("display", "flex", "important");
      if (messageBox) messageBox.style.setProperty("display", "flex", "important");
      if (messages) messages.style.setProperty("display", "flex", "important");
      if (composer) composer.style.setProperty("display", "flex", "important");
    } catch (error) {
      console.error("Could not open chatroom from floating chathead:", error);
      if (window.__btRoomOpenedFromInbox) {
        window.__btRoomOpenedFromInbox = false;
        try { await leaveRoom(false); } catch (_) {}
        window.__btCloseChatroomPage?.();
        try { history.replaceState({ view: "community", lounge: "hub" }, "", "#community"); } catch (_) {}
        window.__btShowRoomInboxScreen?.();
      }
      status(error.message || "Couldn't open chatroom.", true);
    }
  }

  function renderRoomInboxRows(container) {
    if (!container) return;
    const roomUnreadTotal = [...roomUnreadCounts.values()].reduce((sum, count) => sum + Number(count || 0), 0);
    const roomBadge = document.getElementById("communityRoomUnread");
    if (roomBadge) {
      roomBadge.textContent = roomUnreadTotal > 99 ? "99+" : String(roomUnreadTotal);
      roomBadge.hidden = roomUnreadTotal < 1;
    }
    // A room is represented once, even if a stale membership response
    // briefly repeats an ID while the inbox is refreshing.
    const rooms = [...new Map(joinedRooms.map(room => [String(room.id), room])).values()]
      .sort((a,b) => {
        const aTime = Date.parse(roomLatestMessages.get(String(a.id))?.created_at || "") || 0;
        const bTime = Date.parse(roomLatestMessages.get(String(b.id))?.created_at || "") || 0;
        return bTime - aTime;
      });
    if (!rooms.length) {
      container.innerHTML = '<p class="community-empty">You have not joined a chatroom yet. Open Public Tambayan → Chatroom to create or join one.</p>';
      return;
    }
    container.innerHTML = rooms.map(room => {
      const latest = roomLatestMessages.get(String(room.id));
      const unread = Number(roomUnreadCounts.get(String(room.id)) || 0);
      const preview = String(latest?.content || "No messages yet").replace(/\s+/g," ").slice(0,100);
      const stamp = latest?.created_at ? new Date(latest.created_at).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) : "";
      return '<button type="button" class="community-room-inbox-item" data-open-community-room="'+safeText(room.id)+'"><span class="community-room-inbox-icon">💬</span><span class="community-room-inbox-copy"><strong>'+safeText(room.room_name||"Tambayan Room")+'</strong><small>'+safeText(preview)+'</small></span><span class="community-room-inbox-meta">'+(unread?'<b>'+Math.min(unread,99)+(unread>99?"+":"")+'</b>':"")+'<small>'+safeText(stamp)+'</small></span></button>';
    }).join("");
    container.querySelectorAll("[data-open-community-room]").forEach(button => {
      button.addEventListener("click", async event => {
        event.preventDefault();
        event.stopPropagation();
        if (button.dataset.btOpeningRoom === "1") return;
        button.dataset.btOpeningRoom = "1";
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
        const original = button.innerHTML;
        button.querySelector(".community-room-inbox-copy small")?.replaceChildren("Opening conversation…");
        status("Opening chatroom…");
        try {
          await openRoomChathead(button.dataset.openCommunityRoom);
        } catch (error) {
          console.error("[BT ROOM INBOX] Could not open room:", error);
          status(error?.message || "Couldn't open chatroom.", true);
        } finally {
          button.disabled = false;
          button.removeAttribute("aria-busy");
          delete button.dataset.btOpeningRoom;
          if (button.isConnected) button.innerHTML = original;
        }
      }, { passive:false });
    });
  }




  // Route one-to-one inbox taps at the document level before any nested
  // inbox/list handlers can swallow them. This also works after the list is
  // replaced by a fresh render.
  if (!document.documentElement.dataset.btDirectMessageTapDelegate) {
    document.documentElement.dataset.btDirectMessageTapDelegate = "1";
    document.addEventListener("click", async event => {
      const target = event.target instanceof Element ? event.target : event.target?.parentElement;
      const row = target?.closest('#btDmList button[data-dm-conversation], #communityPrivateInboxList button[data-dm-conversation]');
      if (!row || !row.closest("#btDmList, #communityPrivateInboxList")?.contains(row)) return;
      const conversationId = String(row.dataset.dmConversation || "");
      if (!conversationId || row.dataset.btOpeningDm === "1") return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
      row.dataset.btOpeningDm = "1";
      row.disabled = true;
      status("Opening private chat…");
      try {
        if ($("btDmPanel")) $("btDmPanel").hidden = true;
        await openDmConversation(conversationId, { fullscreen: true });
        if ($("btDmWindow")) $("btDmWindow").hidden = false;
      } catch (error) {
        console.error("[BT DM TAP] Could not open private conversation:", error);
        const messages = $("btDmMessages"), win = $("btDmWindow");
        if (messages) messages.textContent = error?.message || "Could not open this conversation.";
        if (win) win.hidden = false;
        status(error?.message || "Could not open private chat.", true);
      } finally {
        row.disabled = false;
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
      if (target?.closest(".bt-dm-head-close")) return;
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
  function placeIndividualDmHead(item, key, index) {
    // Every conversation has its own movable viewport position. The dock is
    // only a mount point; it must never force all heads into one bottom stack.
    item.dataset.btHeadPositionKey = key;
    const positions = readDmIndividualHeadPositions();
    const saved = positions[key];
    const width = Math.max(0, window.innerWidth - 54);
    const height = Math.max(0, window.innerHeight - 54);
    const defaultX = Math.max(8, width - 14);
    const defaultY = Math.max(92, Math.min(height - 8, Math.round(window.innerHeight * 0.36) + index * 58));
    let x = Number.isFinite(Number(saved?.x)) ? Number(saved.x) : defaultX;
    let y = Number.isFinite(Number(saved?.y)) ? Number(saved.y) : defaultY;
    x = Math.max(6, Math.min(width, x));
    y = Math.max(76, Math.min(height, y));
    item.style.setProperty("position", "fixed", "important");
    item.style.setProperty("left", x + "px", "important");
    item.style.setProperty("top", y + "px", "important");
    item.style.setProperty("right", "auto", "important");
    item.style.setProperty("bottom", "auto", "important");
    item.style.setProperty("z-index", "2147483646", "important");
    item.style.setProperty("width", "48px", "important");
    item.style.setProperty("height", "48px", "important");
    item.style.setProperty("touch-action", "none", "important");
    item.style.setProperty("cursor", "grab", "important");

    if (item.dataset.btDragReady === "1") return;
    item.dataset.btDragReady = "1";
    let drag = null;
    item.addEventListener("pointerdown", event => {
      if (event.target?.closest?.(".bt-dm-head-close") || event.button > 0) return;
      const rect = item.getBoundingClientRect();
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        left: rect.left,
        top: rect.top,
        moved: false
      };
      item.style.cursor = "grabbing";
      try { item.setPointerCapture(event.pointerId); } catch (_) {}
    });
    item.addEventListener("pointermove", event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      event.preventDefault();
      const nextX = Math.max(6, Math.min(window.innerWidth - 54, drag.left + dx));
      const nextY = Math.max(76, Math.min(window.innerHeight - 54, drag.top + dy));
      item.style.setProperty("left", nextX + "px", "important");
      item.style.setProperty("top", nextY + "px", "important");
    }, { passive: false });
    const finishDrag = event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const finished = drag;
      drag = null;
      item.style.cursor = "grab";
      if (finished.moved) {
        const rect = item.getBoundingClientRect();
        saveDmIndividualHeadPosition(key, Math.round(rect.left), Math.round(rect.top));
        item.dataset.btSuppressClickUntil = String(Date.now() + 500);
      }
      try { if (item.hasPointerCapture(event.pointerId)) item.releasePointerCapture(event.pointerId); } catch (_) {}
    };
    item.addEventListener("pointerup", finishDrag);
    item.addEventListener("pointercancel", finishDrag);
  }

  function renderDmHeads(hasNew=false) {
    const box=$("btDmHeads"); if(!box) return;
    box.innerHTML="";
    let individualHeadIndex = 0;
    for(const [id,peer] of dmHeads) {
      const item=document.createElement("div");
      item.className="bt-dm-headitem";
      const button=document.createElement("button");
      button.type="button"; button.className="bt-dm-headbubble";
      const profile = peer.profile || {};
      const displayName = profile.display_name || "Private chat";
      const frameLabel = profile.frame_name || "";
      const accessoryLabel = profile.accessory_name || "";
      button.title = [displayName, frameLabel, accessoryLabel].filter(Boolean).join(" · ");
      button.dataset.frame = profile.frame_id || "";
      button.setAttribute("aria-label","Open chat with "+(profile.display_name||"member")+
        (frameLabel ? ", wearing "+frameLabel : "")+(accessoryLabel ? ", wearing "+accessoryLabel : ""));
      if (profile.photo_url) {
        const image = document.createElement("img");
        image.src = profile.photo_url;
        image.alt = "";
        image.loading = "eager";
        image.decoding = "async";
        image.draggable = false;
        image.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;border-radius:50%;pointer-events:none";
        image.addEventListener("error", () => {
          image.remove();
          if (!button.querySelector("img")) {
            const fallback = document.createElement("span");
            fallback.className = "bt-dm-head-avatar-fallback";
            fallback.textContent = profile.avatar || "💜";
            button.prepend(fallback);
          }
        }, { once:true });
        button.appendChild(image);
      } else {
        const fallback = document.createElement("span");
        fallback.className = "bt-dm-head-avatar-fallback";
        fallback.textContent = profile.avatar || "💜";
        button.appendChild(fallback);
      }
      if (profile.accessory_icon) {
        const accessory = document.createElement("span");
        accessory.className = "bt-dm-head-accessory";
        accessory.textContent = profile.accessory_icon;
        accessory.title = profile.accessory_name || "Avatar accessory";
        accessory.setAttribute("aria-hidden", "true");
        button.appendChild(accessory);
      }
      if (dmUnreadConversations.has(id)) {
        const dot=document.createElement("small");
        const unreadCount = dmUnreadCounts.get(id) || 1;
        dot.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
        button.appendChild(dot);
      }
      item.addEventListener("click",event=>{
        if (event.target?.closest?.(".bt-dm-head-close")) return;
        if (Number(item.dataset.btSuppressClickUntil || 0) > Date.now()) return;
        openDmConversation(id).catch(error=>{console.error("Could not open chathead conversation:",error);chatAlert(error?.message||"Private chat could not be opened.");});
      });
      const dismiss=document.createElement("button");
      dismiss.type="button"; dismiss.className="bt-dm-head-close"; dismiss.textContent="×";
      dismiss.setAttribute("aria-label","Dismiss chathead for "+(peer.profile.display_name||"this conversation"));
      dismiss.title="Dismiss chathead";
      dismiss.addEventListener("click",event=>{
        event.preventDefault();event.stopPropagation();
        dmHeads.delete(id);dmClosedHeads.add(id);saveDmClosedHeads();item.remove();renderDmHeads();
      });
      item.append(button,dismiss);
      placeIndividualDmHead(item, "dm:" + id, individualHeadIndex++);
      box.appendChild(item);
    }
    // Room heads appear while joined chatrooms have unread messages.
    for (const room of joinedRooms) {
      const roomId = String(room.id);
      const unreadCount = roomUnreadCounts.get(roomId) || 0;
      if (!unreadCount || dmClosedHeads.has(roomId)) continue;
      const item = document.createElement("div");
      item.className = "bt-dm-headitem";
      item.dataset.dmRoomHead = roomId;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bt-dm-headbubble";
      button.textContent = "👥";
      button.title = (room.room_name || "Chatroom") + " · " + unreadCount + " unread";
      button.setAttribute("aria-label", "Open chatroom " + (room.room_name || "Chatroom") + ", " + unreadCount + " unread messages");
      const dot = document.createElement("small");
      dot.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
      button.appendChild(dot);
      const dismiss = document.createElement("button");
      dismiss.type = "button";
      dismiss.className = "bt-dm-head-close";
      dismiss.textContent = "×";
      dismiss.setAttribute("aria-label", "Dismiss chathead for " + (room.room_name || "this chatroom"));
      dismiss.title = "Dismiss chathead";
      dismiss.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        dmClosedHeads.add(roomId);
        saveDmClosedHeads();
        item.remove();
        renderDmHeads();
      });
      item.append(button, dismiss);
      placeIndividualDmHead(item, "room:" + roomId, individualHeadIndex++);
      box.appendChild(item);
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

  // Final DM polish: clearer hierarchy, calmer spacing, and a stable
  // full-height message/composer layout on phones and desktop.
  const dmPolishStyle = document.createElement("style");
  dmPolishStyle.textContent = `
    #btDmWindow{color:#fbf7ff;background:linear-gradient(180deg,#21172f 0%,#17111f 100%);border:1px solid rgba(207,178,244,.42);box-shadow:0 22px 70px rgba(7,3,15,.52)}
    #btDmWindow .bt-dm-head{min-height:58px;box-sizing:border-box;padding:12px 15px;background:linear-gradient(115deg,#49315f,#30223f);border-bottom:1px solid rgba(226,204,255,.16)}
    #btDmWindow .bt-dm-head button{min-width:36px;min-height:36px;border:1px solid rgba(238,222,255,.2);background:rgba(255,255,255,.1);transition:background .16s ease,transform .16s ease}
    #btDmWindow .bt-dm-head button:active{transform:scale(.95);background:rgba(255,255,255,.2)}
    #btDmWindow #btDmMessages{gap:11px;padding:16px 14px;background:linear-gradient(180deg,rgba(12,8,19,.18),rgba(12,8,19,.04))}
    #btDmWindow .bt-dm-bubble{padding:10px 13px;line-height:1.5;border:1px solid rgba(255,255,255,.055);box-shadow:0 3px 12px rgba(0,0,0,.12)}
    #btDmWindow .bt-dm-bubble.mine{background:linear-gradient(145deg,#c5a2f2,#a982d8);border-color:rgba(245,229,255,.25);color:#241630}
    #btDmWindow #btDmForm{align-items:center;gap:8px;padding:10px 12px max(10px,env(safe-area-inset-bottom));background:#21172f;border-top:1px solid rgba(210,181,244,.2)}
    #btDmWindow #btDmInput{min-height:42px;border-radius:14px;border-color:#79618f;background:#130e1b}
    #btDmWindow #btDmForm button{min-width:44px;min-height:42px;border-radius:13px;box-shadow:0 4px 12px rgba(8,3,15,.2)}
    #btDmDock{position:static!important;inset:auto!important;width:0!important;height:0!important;max-width:none!important;pointer-events:none!important}
    #btDmHeads{position:static!important;display:contents!important;pointer-events:none!important;overflow:visible!important;max-width:none!important;max-height:none!important;padding:0!important}
    #btDmHeads .bt-dm-headitem{position:fixed!important;display:block!important;width:48px!important;height:48px!important;min-width:48px!important;min-height:48px!important;margin:0!important;padding:0!important;pointer-events:auto!important;overflow:visible!important;will-change:left,top}
    #btDmHeads .bt-dm-headbubble{width:48px!important;height:48px!important;min-width:48px!important;min-height:48px!important;max-width:48px!important;max-height:48px!important;border:2px solid #e1caff!important;background:linear-gradient(145deg,#6a4c85,#352442)!important;box-shadow:0 6px 16px rgba(0,0,0,.28),0 0 0 2px rgba(197,162,242,.10)!important;transition:box-shadow .16s ease!important}
    #btDmHeads .bt-dm-headbubble:active{transform:scale(.96)}
    #btDmHeads .bt-dm-head-close{top:-5px!important;right:-5px!important;left:auto!important}
    #btDmHeads .bt-dm-head-close{position:absolute!important;top:-5px!important;right:-5px!important;z-index:3!important;width:20px!important;height:20px!important;min-width:20px!important;min-height:20px!important;padding:0!important;border:1px solid #f4eaff!important;border-radius:50%!important;background:#a84b72!important;color:#fff!important;font-size:14px!important;line-height:18px!important;box-shadow:0 2px 8px #0008!important}
    @media(max-width:600px){
      #btDmDock{right:auto!important;bottom:auto!important}
      #btDmHeads{max-height:none!important}
      #btDmWindow.bt-dm-maximized{border-radius:0!important}
      #btDmWindow.bt-dm-maximized .bt-dm-head{min-height:60px!important;padding-top:max(12px,env(safe-area-inset-top))!important}
      #btDmWindow.bt-dm-maximized #btDmMessages{padding:14px 12px!important}
    }
  `;

  document.head.appendChild(dmPolishStyle);

  // Final layout authority for the DM inbox, conversation surface and launcher.
  // Keep this after legacy responsive rules so old dock/window declarations
  // cannot pull controls out of alignment on touch devices.
  const dmFinalLayoutStyle = document.createElement("style");
  dmFinalLayoutStyle.id = "bt-dm-final-layout-consolidation";
  dmFinalLayoutStyle.textContent = `
    /* Branded, properly sized top-bar inbox launcher. */
    #btDmLauncher.bt-dm-top-launcher {
      display:inline-flex!important; position:relative!important; isolation:isolate!important;
      align-items:center!important; justify-content:center!important; gap:8px!important;
      min-width:88px!important; min-height:42px!important; padding:0 13px!important;
      margin:0!important; border:1px solid rgba(226,204,255,.62)!important;
      border-radius:14px!important;
      background:linear-gradient(135deg,#d7b5ff 0%,#a77be3 52%,#7953bd 100%)!important;
      color:#241532!important; font-size:13px!important; font-weight:900!important;
      line-height:1!important; box-shadow:0 5px 18px rgba(71,39,104,.3),inset 0 1px 0 #ffffff80!important;
      cursor:pointer!important; white-space:nowrap!important; flex:0 0 auto!important;
    }
    #btDmLauncher.bt-dm-top-launcher > span:first-child {
      display:grid!important; place-items:center!important; width:25px!important;height:25px!important;
      border-radius:9px!important;background:rgba(255,255,255,.42)!important;font-size:16px!important;
    }
    #btDmLauncher .bt-dm-top-label {display:inline!important;font-size:12px!important;letter-spacing:.02em!important}
    #btDmLauncher #btDmUnread {
      position:absolute!important;top:-7px!important;right:-7px!important;z-index:2!important;
      display:inline-grid!important;place-items:center!important;min-width:19px!important;height:19px!important;
      padding:0 5px!important;border:2px solid #17112f!important;border-radius:20px!important;
      background:#ff5b87!important;color:#fff!important;font:900 10px/1 sans-serif!important;
    }
    #btDmLauncher #btDmUnread[hidden] {display:none!important}
    #btDmLauncher:focus-visible {outline:3px solid #e7ceff!important;outline-offset:3px!important}
    #btDmLauncher:active {transform:translateY(1px)!important;filter:brightness(.97)!important}
    @media(max-width:600px) {
      #btDmLauncher.bt-dm-top-launcher {min-width:42px!important;width:42px!important;height:42px!important;padding:0!important;border-radius:13px!important}
      #btDmLauncher .bt-dm-top-label {display:none!important}
    }

    /* Inbox panel header: bell and close stay aligned as two distinct controls. */
    #btDmPanel .bt-dm-head {
      display:flex!important;align-items:center!important;justify-content:space-between!important;
      gap:12px!important;width:100%!important;min-height:60px!important;box-sizing:border-box!important;
      padding:10px 13px 10px 17px!important;flex:0 0 auto!important;
    }
    #btDmPanel .bt-dm-head > span:first-child {
      display:flex!important;align-items:center!important;min-width:0!important;
      font-size:15px!important;font-weight:900!important;letter-spacing:.01em!important;
    }
    #btDmPanel .bt-dm-head > span:last-child {
      display:flex!important;align-items:center!important;justify-content:flex-end!important;
      gap:8px!important;flex:0 0 auto!important;margin:0!important;white-space:nowrap!important;
    }
    #btDmPanel #btDmEnableNotifications,
    #btDmPanel #btDmClosePanel {
      position:relative!important;display:grid!important;place-items:center!important;
      width:38px!important;height:38px!important;min-width:38px!important;min-height:38px!important;
      max-width:38px!important;max-height:38px!important;margin:0!important;padding:0!important;
      border:1px solid rgba(239,222,255,.28)!important;border-radius:12px!important;
      background:rgba(255,255,255,.12)!important;color:#fff!important;
      font-size:18px!important;font-weight:800!important;line-height:1!important;
      box-shadow:0 3px 10px rgba(5,2,12,.18)!important;flex:0 0 38px!important;
    }
    #btDmPanel #btDmClosePanel {background:rgba(255,255,255,.08)!important;font-size:23px!important}
    #btDmPanel #btDmEnableNotifications:active,
    #btDmPanel #btDmClosePanel:active {transform:scale(.94)!important;background:rgba(255,255,255,.22)!important}

    /* Inbox list remains a real, scrollable panel beneath its fixed header. */
    #btDmPanel {
      display:flex!important;flex-direction:column!important;box-sizing:border-box!important;
      overflow:hidden!important;min-height:280px!important;
      height:min(660px,calc(100dvh - 92px - env(safe-area-inset-bottom)))!important;
      max-height:calc(100dvh - 92px - env(safe-area-inset-bottom))!important;
    }
    #btDmPanel #btDmSearch {flex:0 0 auto!important;min-height:44px!important}
    #btDmPanel #btDmList {
      display:block!important;flex:1 1 0!important;min-height:0!important;height:auto!important;
      overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain!important;
      -webkit-overflow-scrolling:touch!important;
    }

    /* Compact chathead-opened conversation: a complete floating chat window. */
    #btDmWindow:not([hidden]) {
      display:flex!important;flex-direction:column!important;box-sizing:border-box!important;
      position:fixed!important;right:max(14px,env(safe-area-inset-right))!important;
      bottom:max(14px,env(safe-area-inset-bottom))!important;left:auto!important;top:auto!important;
      width:min(440px,calc(100vw - 28px))!important;
      height:min(690px,calc(100dvh - 28px - env(safe-area-inset-top) - env(safe-area-inset-bottom)))!important;
      min-width:0!important;min-height:300px!important;max-width:calc(100vw - 28px)!important;
      max-height:calc(100dvh - 28px)!important;margin:0!important;padding:0!important;
      border:1px solid rgba(219,190,255,.58)!important;border-radius:21px!important;
      overflow:hidden!important;background:var(--bt-dm-bg,#21172f)!important;
      box-shadow:0 22px 70px rgba(5,2,13,.58),0 0 0 1px rgba(255,255,255,.04)!important;
      z-index:2147483647!important;
    }
    #btDmWindow[hidden] {display:none!important}
    #btDmWindow:not([hidden]) .bt-dm-head {
      display:flex!important;align-items:center!important;justify-content:space-between!important;
      gap:10px!important;flex:0 0 auto!important;min-height:62px!important;
      padding:10px 12px!important;box-sizing:border-box!important;
    }
    #btDmWindow #btDmTitle {
      display:block!important;min-width:0!important;overflow:hidden!important;
      text-overflow:ellipsis!important;white-space:nowrap!important;font-weight:900!important;
    }
    #btDmWindow .bt-dm-head-actions {
      display:flex!important;align-items:center!important;justify-content:flex-end!important;
      gap:6px!important;flex:0 0 auto!important;margin:0!important;
    }
    #btDmWindow .bt-dm-head-actions button {
      display:grid!important;place-items:center!important;flex:0 0 36px!important;
      width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;
      max-width:36px!important;max-height:36px!important;margin:0!important;padding:0!important;
      border:1px solid rgba(245,231,255,.25)!important;border-radius:11px!important;
      background:rgba(255,255,255,.11)!important;color:inherit!important;font-size:17px!important;
      line-height:1!important;box-shadow:none!important;
    }
    #btDmWindow .bt-dm-head-actions #btDmClose {
      background:rgba(255,105,139,.19)!important;border-color:rgba(255,160,183,.48)!important;
      color:#ffeaf0!important;font-size:23px!important;
    }
    #btDmWindow .bt-dm-head-actions button:active {transform:scale(.94)!important}
    #btDmWindow #btDmMessages {
      display:flex!important;flex:1 1 0!important;min-height:0!important;height:auto!important;
      max-height:none!important;overflow-x:hidden!important;overflow-y:auto!important;
      box-sizing:border-box!important;margin:0 10px!important;padding:14px 12px!important;
      border:1px solid rgba(211,180,245,.17)!important;border-radius:15px!important;
      background:linear-gradient(180deg,rgba(9,5,17,.23),rgba(9,5,17,.08))!important;
      overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important;
    }
    #btDmWindow #btDmTyping {flex:0 0 auto!important}
    #btDmWindow #btDmReplyComposer {flex:0 0 auto!important;margin:0 10px!important}
    #btDmWindow .bt-dm-tools {
      display:flex!important;align-items:center!important;gap:8px!important;flex:0 0 auto!important;
      min-height:54px!important;padding:7px 12px 3px!important;box-sizing:border-box!important;
    }
    #btDmWindow #btDmForm {
      display:flex!important;align-items:center!important;gap:8px!important;flex:0 0 auto!important;
      width:100%!important;min-width:0!important;margin:0!important;padding:8px 12px max(12px,env(safe-area-inset-bottom))!important;
      box-sizing:border-box!important;
    }
    #btDmWindow #btDmInput {flex:1 1 auto!important;width:0!important;min-width:0!important;margin:0!important}
    #btDmWindow #btDmForm button {flex:0 0 auto!important;min-width:66px!important}

    /* Inbox conversations open as a tall, contained full-screen messenger view. */
    #btDmWindow.bt-dm-maximized {
      position:fixed!important;inset:0!important;left:0!important;right:0!important;top:0!important;bottom:0!important;
      display:flex!important;flex-direction:column!important;width:100vw!important;height:100dvh!important;
      min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;
      margin:0!important;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)!important;
      border:0!important;border-radius:0!important;overflow:hidden!important;transform:none!important;
      background:linear-gradient(180deg,#21172f 0%,#17111f 100%)!important;
    }
    #btDmWindow.bt-dm-maximized .bt-dm-head {
      min-height:64px!important;padding:8px 14px!important;
      padding-left:max(14px,env(safe-area-inset-left))!important;
      padding-right:max(14px,env(safe-area-inset-right))!important;
      border-bottom:1px solid rgba(224,201,255,.18)!important;
    }
    #btDmWindow.bt-dm-maximized #btDmMessages {
      flex:1 1 0!important;min-height:0!important;height:auto!important;max-height:none!important;
      margin:10px max(10px,env(safe-area-inset-left))!important;
      padding:16px 14px!important;border-radius:17px!important;
      border:1px solid rgba(211,180,245,.2)!important;
      background:linear-gradient(180deg,rgba(12,8,19,.25),rgba(12,8,19,.08))!important;
    }
    #btDmWindow.bt-dm-maximized #btDmForm {
      padding-bottom:max(12px,env(safe-area-inset-bottom))!important;
      padding-left:max(12px,env(safe-area-inset-left))!important;
      padding-right:max(12px,env(safe-area-inset-right))!important;
    }
    @media(max-width:600px) {
      #btDmPanel {top:calc(env(safe-area-inset-top) + 62px)!important;right:10px!important;left:10px!important;width:auto!important}
      #btDmWindow:not(.bt-dm-maximized):not([hidden]) {
        right:8px!important;bottom:max(8px,env(safe-area-inset-bottom))!important;
        width:calc(100vw - 16px)!important;height:min(76dvh,680px)!important;
        max-width:calc(100vw - 16px)!important;max-height:calc(100dvh - 16px)!important;
        border-radius:19px!important;
      }
      #btDmWindow:not(.bt-dm-maximized):not([hidden]) .bt-dm-head {min-height:58px!important;padding:8px 10px!important}
      #btDmWindow:not(.bt-dm-maximized):not([hidden]) .bt-dm-head-actions {gap:4px!important}
      #btDmWindow:not(.bt-dm-maximized):not([hidden]) .bt-dm-head-actions button {
        width:33px!important;height:33px!important;min-width:33px!important;min-height:33px!important;
        max-width:33px!important;max-height:33px!important;flex-basis:33px!important;
      }
      #btDmWindow:not(.bt-dm-maximized):not([hidden]) #btDmMessages {margin:0 7px!important;padding:11px 9px!important}
      #btDmWindow:not(.bt-dm-maximized):not([hidden]) #btDmForm {padding:7px 9px max(9px,env(safe-area-inset-bottom))!important}
      #btDmWindow.bt-dm-maximized {height:100dvh!important;padding-top:env(safe-area-inset-top)!important;padding-bottom:env(safe-area-inset-bottom)!important}
    }

    /* Conversation identity: a slightly larger avatar beside the recipient name. */
    #btDmWindow #btDmTitle {
      display:flex!important;align-items:center!important;gap:10px!important;
      flex:1 1 auto!important;min-width:0!important;white-space:nowrap!important;
      font-size:15px!important;line-height:1.25!important;
    }
    #btDmWindow #btDmTitle .bt-dm-title-avatar {
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 40px!important;width:40px!important;height:40px!important;
      border-radius:50%!important;overflow:hidden!important;
      background:rgba(255,255,255,.16)!important;font-size:25px!important;
      line-height:1!important;vertical-align:middle!important;
    }
    #btDmWindow #btDmTitle .bt-dm-title-avatar img {
      display:block!important;width:100%!important;height:100%!important;
      max-width:none!important;object-fit:cover!important;border-radius:50%!important;
    }
    @media(max-width:600px) {
      #btDmWindow:not([hidden]) #btDmTitle {gap:8px!important;font-size:14px!important}
      #btDmWindow:not([hidden]) #btDmTitle .bt-dm-title-avatar {
        flex-basis:38px!important;width:38px!important;height:38px!important;font-size:23px!important;
      }
    }

    /* Keep the complete DM header visibly below the phone's top edge.
       The extra breathing room is inside the window, so the message area
       simply gets shorter instead of being covered or pushed off-screen. */
    @media(max-width:900px), (pointer:coarse) {
      #btDmWindow:not([hidden]) .bt-dm-head {
        padding-top:max(26px, calc(env(safe-area-inset-top) + 18px))!important;
        min-height:76px!important;
      }
      #btDmWindow.bt-dm-maximized:not([hidden]) .bt-dm-head {
        padding-top:max(30px, calc(env(safe-area-inset-top) + 20px))!important;
        min-height:82px!important;
      }
    }

    /* Final header layout: identity left, controls right, in the same row. */
    #btDmWindow:not([hidden]) .bt-dm-head {
      display:grid!important;
      grid-template-columns:minmax(0,1fr) auto!important;
      align-items:center!important;
      justify-content:initial!important;
      column-gap:8px!important;
      min-width:0!important;
    }
    #btDmWindow:not([hidden]) #btDmTitle {
      grid-column:1!important;grid-row:1!important;
      display:flex!important;align-items:center!important;
      min-width:0!important;max-width:100%!important;
      overflow:hidden!important;text-overflow:ellipsis!important;
    }
    #btDmWindow:not([hidden]) .bt-dm-head-actions {
      grid-column:2!important;grid-row:1!important;
      display:flex!important;align-items:center!important;justify-content:flex-end!important;
      flex-wrap:nowrap!important;gap:4px!important;
      min-width:max-content!important;width:auto!important;margin:0!important;
    }
    #btDmWindow:not([hidden]) .bt-dm-head-actions button {
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 32px!important;width:32px!important;min-width:32px!important;
      max-width:32px!important;height:34px!important;min-height:34px!important;
      max-height:34px!important;margin:0!important;padding:0!important;
      box-sizing:border-box!important;touch-action:manipulation!important;
    }
    @media(max-width:600px) {
      #btDmWindow:not([hidden]) .bt-dm-head {
        grid-template-columns:minmax(0,1fr) auto!important;
        column-gap:5px!important;padding:8px 9px!important;
      }
      #btDmWindow:not([hidden]) #btDmTitle {font-size:13px!important;gap:6px!important}
      #btDmWindow:not([hidden]) #btDmTitle .bt-dm-title-avatar {
        flex:0 0 34px!important;width:34px!important;height:34px!important;
        font-size:21px!important;
      }
      #btDmWindow:not([hidden]) .bt-dm-head-actions {gap:3px!important}
      #btDmWindow:not([hidden]) .bt-dm-head-actions button {
        flex-basis:29px!important;width:29px!important;min-width:29px!important;
        max-width:29px!important;height:32px!important;min-height:32px!important;
        max-height:32px!important;font-size:15px!important;
      }
      #btDmWindow:not([hidden]) .bt-dm-head-actions #btDmThemeToggle {font-size:13px!important}
      #btDmWindow:not([hidden]) .bt-dm-head-actions #btDmClose {font-size:20px!important}
    }
  `;
  document.head.appendChild(dmFinalLayoutStyle);


  // ROOM MESSAGE BUBBLES — mirror the Private DM conversation treatment.
  // Keep room sender identity visible, but use the same bubble width, alignment,
  // padding, colors, corner shape, typography and message spacing as DM.
  const roomMessagesMatchDmStyle = document.createElement("style");
  roomMessagesMatchDmStyle.textContent = `
    #onlineRoom #onlineMessages {
      display:flex !important;
      flex-direction:column !important;
      align-items:stretch !important;
      gap:8px !important;
      padding:12px !important;
      box-sizing:border-box !important;
    }
    #onlineRoom #onlineMessages > .online-message {
      display:flex !important;
      flex:0 0 auto !important;
      flex-direction:column !important;
      align-self:flex-start !important;
      width:fit-content !important;
      max-width:85% !important;
      min-width:0 !important;
      margin:0 !important;
      padding:9px 11px !important;
      box-sizing:border-box !important;
      border:0 !important;
      border-radius:13px 13px 13px 4px !important;
      background:#40334f !important;
      color:#f7efff !important;
      overflow-wrap:anywhere !important;
      white-space:pre-wrap !important;
      font-size:14px !important;
      line-height:1.45 !important;
      box-shadow:none !important;
    }
    #onlineRoom #onlineMessages > .online-message.is-mine {
      align-self:flex-end !important;
      background:#9c79c9 !important;
      color:#1d1428 !important;
      border-radius:13px 13px 4px 13px !important;
    }
    #onlineRoom #onlineMessages > .online-message > small:first-child {
      display:block !important;
      margin:0 0 4px !important;
      padding:0 !important;
      color:inherit !important;
      font-size:10px !important;
      line-height:1.3 !important;
      opacity:.72 !important;
      overflow-wrap:anywhere !important;
    }
    #onlineRoom #onlineMessages > .online-message > small:first-child strong {
      color:inherit !important;
      font-weight:800 !important;
    }
    #onlineRoom #onlineMessages > .online-message .online-message-content {
      display:block !important;
      min-width:0 !important;
      color:inherit !important;
      font-size:14px !important;
      line-height:1.45 !important;
      white-space:pre-wrap !important;
      overflow-wrap:anywhere !important;
    }
    #onlineRoom #onlineMessages > .online-message .online-message-actions {
      display:flex !important;
      flex-wrap:wrap !important;
      gap:5px !important;
      margin-top:5px !important;
    }
    #onlineRoom #onlineMessages > .online-message .online-message-actions button {
      min-height:24px !important;
      margin:0 !important;
      padding:3px 7px !important;
      border:0 !important;
      border-radius:7px !important;
      background:rgba(255,255,255,.13) !important;
      color:inherit !important;
      box-shadow:none !important;
      font-size:11px !important;
      line-height:1.2 !important;
    }
    #onlineRoom #onlineMessages > .online-message .online-message-receipt {
      display:block !important;
      margin-top:4px !important;
      color:inherit !important;
      font-size:10px !important;
      line-height:1.2 !important;
      text-align:right !important;
      opacity:.7 !important;
    }
    #onlineRoom #onlineMessages > .online-message.is-mine .online-message-receipt {
      color:#1d1428 !important;
    }
    #onlineRoom #onlineMessages > .online-message .online-reply-preview {
      max-width:100% !important;
      box-sizing:border-box !important;
      color:inherit !important;
    }
    #onlineRoom #onlineMessages > .online-message .bt-dm-photo,
    #onlineRoom #onlineMessages > .online-message .bt-dm-voice-card,
    #onlineRoom #onlineMessages > .online-message video {
      max-width:100% !important;
    }
    @media(max-width:600px) {
      #onlineRoom #onlineMessages {gap:8px !important;padding:11px 9px !important}
      #onlineRoom #onlineMessages > .online-message {max-width:88% !important}
    }
  `;
  document.head.appendChild(roomMessagesMatchDmStyle);


  // ROOM CONVERSATION FINAL OVERRIDES.
  // The Inbox moves #onlineRoom out of #onlineTambayan, so these rules must
  // target the mounted conversation itself. The hidden attribute must win over
  // the menu's grid display rule or the dropdown leaks all controls onto screen.
  const roomConversationControlsFinalStyle = document.createElement("style");
  roomConversationControlsFinalStyle.textContent = `
    #onlineRoom.bt-room-maximized #onlineMessages,
    #onlineRoom.bt-room-maximized .online-messages {
      display:flex !important;
      flex-direction:column !important;
      align-items:stretch !important;
      gap:8px !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm > .online-compose-actions {
      position:relative !important;
      display:flex !important;
      flex:0 0 auto !important;
      flex-direction:row !important;
      align-items:center !important;
      justify-content:flex-start !important;
      gap:8px !important;
      width:100% !important;
      min-width:0 !important;
      overflow:visible !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu {
      position:absolute !important;
      display:grid !important;
      grid-template-columns:repeat(2,minmax(0,1fr)) !important;
      gap:8px !important;
      left:0 !important;
      right:auto !important;
      bottom:calc(100% + 8px) !important;
      width:min(280px,calc(100vw - 36px)) !important;
      padding:10px !important;
      border:1px solid rgba(213,185,255,.32) !important;
      border-radius:14px !important;
      background:#21182f !important;
      color:#fff !important;
      box-shadow:0 12px 34px rgba(0,0,0,.4) !important;
      z-index:10050 !important;
      box-sizing:border-box !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu[hidden] {
      display:none !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu > label,
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu > button {
      display:flex !important;
      align-items:center !important;
      justify-content:flex-start !important;
      gap:8px !important;
      width:100% !important;
      min-width:0 !important;
      min-height:42px !important;
      margin:0 !important;
      padding:8px 10px !important;
      border:1px solid rgba(255,255,255,.14) !important;
      border-radius:10px !important;
      background:rgba(255,255,255,.1) !important;
      color:#fff !important;
      font-size:13px !important;
      line-height:1.25 !important;
      white-space:normal !important;
      box-sizing:border-box !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu > input[type=file] {
      display:none !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > #onlineToolsToggle {
      display:inline-flex !important;
      flex:0 0 auto !important;
      align-items:center !important;
      justify-content:center !important;
      min-width:76px !important;
      width:auto !important;
      height:42px !important;
      min-height:42px !important;
      margin:0 !important;
      padding:0 12px !important;
      border:1px solid rgba(213,185,255,.22) !important;
      border-radius:12px !important;
      background:rgba(169,139,255,.2) !important;
      color:#fff !important;
      font-size:12px !important;
      font-weight:800 !important;
      white-space:nowrap !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton {
      display:none !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu #onlineEmojiToggle,
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu #onlineVoiceRecordButton {
      display:inline-flex !important;
      width:100% !important;
      min-width:0 !important;
      max-width:none !important;
      height:auto !important;
      min-height:42px !important;
      flex:0 0 auto !important;
      padding:8px 10px !important;
    }
    #onlineRoom.bt-room-maximized #onlineMessageForm .online-compose-actions > button[type="submit"] {
      margin-left:auto !important;
    }
    @media(max-width:760px) {
      #onlineRoom.bt-room-maximized #onlineMessageForm .online-tools-menu {
        width:min(276px,calc(100vw - 28px)) !important;
      }
    }
  `;
  document.head.appendChild(roomConversationControlsFinalStyle);

  // The preferred Room Inbox layout intentionally does not use
  // .bt-room-maximized. Apply the same single-Tools-button behavior directly
  // to its dedicated conversation layer so legacy styles cannot expose every
  // composer control beside the input.
  const roomInboxComposerStyle = document.createElement("style");
  roomInboxComposerStyle.textContent = `
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm > .online-compose-actions {
      display:flex!important;align-items:center!important;gap:8px!important;width:100%!important;
      min-width:0!important;position:relative!important;overflow:visible!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-tools-menu {
      position:absolute!important;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
      gap:8px!important;left:0!important;right:auto!important;bottom:calc(100% + 8px)!important;
      width:min(280px,calc(100vw - 36px))!important;padding:10px!important;
      border:1px solid rgba(213,185,255,.32)!important;border-radius:14px!important;
      background:#21182f!important;color:#fff!important;box-shadow:0 12px 34px rgba(0,0,0,.4)!important;
      z-index:10050!important;box-sizing:border-box!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-tools-menu[hidden] {
      display:none!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-tools-menu > label,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-tools-menu > button {
      display:flex!important;align-items:center!important;justify-content:flex-start!important;
      gap:8px!important;width:100%!important;min-width:0!important;min-height:42px!important;
      margin:0!important;padding:8px 10px!important;border:1px solid rgba(255,255,255,.14)!important;
      border-radius:10px!important;background:rgba(255,255,255,.1)!important;color:#fff!important;
      font-size:13px!important;line-height:1.25!important;white-space:normal!important;box-sizing:border-box!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-tools-menu > input[type=file] {display:none!important}
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-compose-actions > #onlineEmojiToggle,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-compose-actions > .online-photo-button,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-compose-actions > .bt-meme-open,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-compose-actions > .bt-sticker-open {display:none!important}
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-compose-actions > #onlineToolsToggle {
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 auto!important;min-width:76px!important;width:auto!important;height:42px!important;min-height:42px!important;
      margin:0!important;padding:0 12px!important;border:1px solid rgba(213,185,255,.22)!important;
      border-radius:12px!important;background:rgba(169,139,255,.16)!important;color:#fff!important;
      font-size:12px!important;font-weight:800!important;white-space:nowrap!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-compose-actions > #onlineVoiceRecordButton {
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 auto!important;min-width:76px!important;width:auto!important;height:42px!important;min-height:42px!important;
      margin:0!important;padding:0 12px!important;border:1px solid #9477b1!important;
      border-radius:11px!important;background:#49365f!important;color:#fff!important;
      font-family:inherit!important;font-size:12px!important;font-weight:800!important;
      line-height:1!important;white-space:nowrap!important;cursor:pointer!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-tools-menu #onlineEmojiToggle,
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-tools-menu #onlineVoiceRecordButton {
      display:inline-flex!important;width:100%!important;min-width:0!important;max-width:none!important;
      height:auto!important;min-height:42px!important;flex:0 0 auto!important;padding:8px 10px!important;
    }
    #btRoomConversationLayer #onlineTambayan.bt-room-open #onlineMessageForm .online-compose-actions > button[type="submit"] {
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 66px!important;width:66px!important;min-width:66px!important;margin-left:auto!important;
    }
  `;
  document.head.appendChild(roomInboxComposerStyle);

  // One authoritative style layer for the DM toolbar and compact room bubbles.
  // It is appended after legacy styles so older rules cannot enlarge controls.
  const dmToolbarFinalStyle = document.createElement("style");
  dmToolbarFinalStyle.id = "bt-dm-room-visual-final";
  dmToolbarFinalStyle.textContent = `
    #btDmWindow .bt-dm-tools {
      position:relative!important;display:flex!important;flex-wrap:nowrap!important;
      align-items:center!important;gap:8px!important;width:100%!important;
      min-height:52px!important;box-sizing:border-box!important;
    }
    #btDmWindow .bt-dm-tools > #btDmToolsToggle {
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 auto!important;width:auto!important;min-width:82px!important;height:42px!important;
      min-height:42px!important;max-height:42px!important;margin:0!important;padding:0 12px!important;
      box-sizing:border-box!important;border:1px solid #9477b1!important;border-radius:11px!important;
      background:#5a4275!important;color:#fff!important;font-size:12px!important;font-weight:800!important;
      line-height:1!important;box-shadow:none!important;
    }
    #btDmWindow .bt-dm-tools-menu {
      position:absolute!important;left:0!important;right:auto!important;bottom:calc(100% + 8px)!important;
      display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
      align-items:stretch!important;gap:8px!important;width:min(300px,calc(100vw - 32px))!important;
      max-width:calc(100vw - 32px)!important;max-height:min(55dvh,420px)!important;
      overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box!important;
      padding:10px!important;border:1px solid #b99ae2!important;border-radius:14px!important;
      background:#21182f!important;color:#fff!important;box-shadow:0 12px 34px #08040dcc!important;
      z-index:10070!important;
    }
    #btDmWindow .bt-dm-tools-menu[hidden] {display:none!important}
    #btDmWindow .bt-dm-tools-menu > label[for="btDmPhoto"],
    #btDmWindow .bt-dm-tools-menu > #btDmVoice,
    #btDmWindow .bt-dm-tools-menu > .bt-meme-open,
    #btDmWindow .bt-dm-tools-menu > .bt-sticker-open,
    #btDmWindow .bt-dm-tools-menu > .bt-dm-tool-button {
      appearance:none!important;-webkit-appearance:none!important;
      display:flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 auto!important;width:100%!important;min-width:0!important;max-width:none!important;
      height:44px!important;min-height:44px!important;max-height:44px!important;
      margin:0!important;padding:0 8px!important;box-sizing:border-box!important;
      border:1px solid #ffffff2b!important;border-radius:10px!important;
      background:#40334f!important;color:#fff!important;box-shadow:none!important;
      font-family:inherit!important;font-size:12px!important;font-weight:750!important;
      line-height:1.1!important;text-align:center!important;text-decoration:none!important;
      white-space:nowrap!important;overflow:hidden!important;cursor:pointer!important;
    }
    #btDmWindow .bt-dm-tools-menu > input[type="file"] {display:none!important}
    #btDmWindow .bt-dm-tools-menu #btDmVoiceStatus {
      grid-column:1 / -1!important;display:block!important;min-height:0!important;height:auto!important;
      padding:4px 6px!important;color:#e5d5fa!important;font-size:11px!important;
    }
    #btDmWindow .bt-dm-tools > .bt-dm-camera-shortcut,
    #btDmWindow .bt-dm-tools > #btDmEmojiToggle {
      appearance:none!important;-webkit-appearance:none!important;
      display:inline-flex!important;align-items:center!important;justify-content:center!important;
      flex:0 0 42px!important;width:42px!important;min-width:42px!important;max-width:42px!important;
      height:42px!important;min-height:42px!important;max-height:42px!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
      border:1px solid #9477b1!important;border-radius:11px!important;
      background:#49365f!important;color:#fff!important;box-shadow:none!important;
      font-family:inherit!important;font-size:18px!important;font-weight:700!important;
      line-height:1!important;text-align:center!important;text-decoration:none!important;cursor:pointer!important;
    }
    #btDmWindow .bt-dm-tools > input[type="file"] {display:none!important}

    /* Match the DM conversation's compact message rhythm in every room view. */
    #onlineTambayan .online-messages,
    #onlineRoom .online-messages,
    #btRoomConversationLayer .online-messages,
    #onlineMessages {
      gap:7px!important;padding:8px 10px!important;
    }
    body #onlineTambayan .online-message,
    body #onlineRoom .online-message,
    body #btRoomConversationLayer .online-message,
    body #onlineMessages .online-message {
      display:block!important;box-sizing:border-box!important;
      width:fit-content!important;max-width:88%!important;min-width:0!important;
      margin:0!important;padding:10px 11px 8px!important;
      border-radius:13px 13px 13px 4px!important;
      font-size:13px!important;line-height:1.4!important;
      overflow-wrap:anywhere!important;
    }
    body #onlineTambayan .online-message > small,
    body #onlineRoom .online-message > small,
    body #btRoomConversationLayer .online-message > small,
    body #onlineMessages .online-message > small {
      display:block!important;margin:0 0 4px!important;padding:0!important;
      font-size:10px!important;line-height:1.25!important;
    }
    body #onlineTambayan .online-message .online-message-content,
    body #onlineRoom .online-message .online-message-content,
    body #btRoomConversationLayer .online-message .online-message-content,
    body #onlineMessages .online-message .online-message-content {
      margin:0!important;padding:0!important;font-size:13px!important;line-height:1.4!important;
      overflow-wrap:anywhere!important;
    }
    body #onlineTambayan .online-message-actions,
    body #onlineRoom .online-message-actions,
    body #btRoomConversationLayer .online-message-actions,
    body #onlineMessages .online-message-actions {
      display:flex!important;flex-wrap:wrap!important;gap:4px!important;margin-top:5px!important;
    }
    body #onlineTambayan .online-message-actions button,
    body #onlineRoom .online-message-actions button,
    body #btRoomConversationLayer .online-message-actions button,
    body #onlineMessages .online-message-actions button {
      min-height:26px!important;height:26px!important;margin:0!important;padding:3px 7px!important;
      border-radius:8px!important;font-size:10px!important;line-height:1!important;
    }
    body #onlineTambayan .online-message .online-message-receipt,
    body #onlineRoom .online-message .online-message-receipt,
    body #btRoomConversationLayer .online-message .online-message-receipt,
    body #onlineMessages .online-message .online-message-receipt {
      margin-top:4px!important;font-size:9px!important;line-height:1.2!important;
    }
    @media(max-width:620px) {
      #btDmWindow .bt-dm-tools {gap:7px!important}
      #btDmWindow .bt-dm-tools-menu {left:0!important;width:min(280px,calc(100vw - 28px))!important}
      body #onlineTambayan .online-message,
      body #onlineRoom .online-message,
      body #btRoomConversationLayer .online-message,
      body #onlineMessages .online-message {max-width:90%!important}
    }
  `;
  document.head.appendChild(dmToolbarFinalStyle);

  // Re-apply the compact sizing to older messages and to messages inserted by
  // realtime updates, history pagination, or another room render path.
  const compactRoomMessageRoot = document.getElementById("onlineMessages");
  if (compactRoomMessageRoot) {
    compactRoomMessageRoot.querySelectorAll(".online-message").forEach(bubble => {
      bubble.style.setProperty("max-width","78%","important");
      bubble.style.setProperty("padding","8px 10px","important");
      bubble.style.setProperty("font-size","12px","important");
      bubble.style.setProperty("line-height","1.35","important");
      bubble.style.setProperty("margin","0","important");
      const content = bubble.querySelector(".online-message-content");
      if (content) {
        content.style.setProperty("font-size","12px","important");
        content.style.setProperty("line-height","1.35","important");
        content.style.setProperty("padding","0","important");
        content.style.setProperty("margin","0","important");
      }
    });
    const roomMessageObserver = new MutationObserver(records => {
      for (const record of records) {
        record.addedNodes.forEach(node => {
          if (node.nodeType !== 1) return;
          if (node.matches?.(".online-message")) {
            node.style.setProperty("max-width","78%","important");
            node.style.setProperty("padding","8px 10px","important");
            node.style.setProperty("font-size","12px","important");
            node.style.setProperty("line-height","1.35","important");
            node.style.setProperty("margin","0","important");
            const content = node.querySelector(".online-message-content");
            if (content) {
              content.style.setProperty("font-size","12px","important");
              content.style.setProperty("line-height","1.35","important");
              content.style.setProperty("padding","0","important");
              content.style.setProperty("margin","0","important");
            }
          }
          node.querySelectorAll?.(".online-message").forEach(bubble => {
            bubble.style.setProperty("max-width","78%","important");
            bubble.style.setProperty("padding","8px 10px","important");
            bubble.style.setProperty("font-size","12px","important");
            bubble.style.setProperty("line-height","1.35","important");
            bubble.style.setProperty("margin","0","important");
            const content = bubble.querySelector(".online-message-content");
            if (content) {
              content.style.setProperty("font-size","12px","important");
              content.style.setProperty("line-height","1.35","important");
              content.style.setProperty("padding","0","important");
              content.style.setProperty("margin","0","important");
            }
          });
        });
      }
    });
    roomMessageObserver.observe(compactRoomMessageRoot,{childList:true,subtree:true});
  }


  // Keep the room theme picker as a real panel/grid inside More Options.
  // It must not inherit the single-row button styling used by sibling menu actions.
  const roomThemeFinalStyle = document.createElement("style");
  roomThemeFinalStyle.id = "bt-room-theme-picker-layout-fix";
  roomThemeFinalStyle.textContent = `
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel[hidden] {
      display:none!important;
    }
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel:not([hidden]) {
      display:block!important;flex:0 0 auto!important;
      width:100%!important;min-width:0!important;max-width:100%!important;
      min-height:0!important;height:auto!important;max-height:min(52dvh,390px)!important;
      overflow:auto!important;overscroll-behavior:contain!important;
      box-sizing:border-box!important;margin:2px 0 0!important;padding:12px!important;
      border:1px solid rgba(211,188,246,.32)!important;border-radius:14px!important;
      background:var(--bt-room-panel,var(--chat-personal-bg,#f2eafa))!important;
      color:var(--bt-room-fg,var(--chat-personal-fg,#493657))!important;
      align-items:stretch!important;justify-content:initial!important;
      text-align:left!important;box-shadow:0 8px 22px rgba(10,5,20,.16)!important;
    }
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .bt-dm-theme-panel-title {
      display:flex!important;flex-direction:row!important;align-items:center!important;
      justify-content:space-between!important;gap:8px!important;width:100%!important;
      min-height:0!important;margin:0 0 10px!important;padding:0!important;
      background:transparent!important;border:0!important;
      color:var(--bt-room-fg,var(--chat-personal-fg,#493657))!important;
      font-size:12px!important;line-height:1.3!important;text-align:left!important;
    }
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .bt-dm-theme-panel-title strong {
      color:inherit!important;font-size:12px!important;font-weight:800!important;
    }
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .bt-dm-theme-panel-title span {
      color:inherit!important;font-size:10px!important;opacity:.72!important;text-align:right!important;
    }
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .online-chat-theme-options {
      display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
      align-items:stretch!important;justify-items:stretch!important;
      gap:8px!important;width:100%!important;min-width:0!important;
      margin:0!important;padding:0!important;
    }
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .online-chat-theme-choice {
      display:flex!important;flex-direction:row!important;align-items:center!important;
      justify-content:flex-start!important;gap:8px!important;
      box-sizing:border-box!important;width:100%!important;min-width:0!important;
      min-height:44px!important;height:auto!important;max-height:none!important;
      margin:0!important;padding:8px 9px!important;
      border:1px solid color-mix(in srgb,var(--bt-room-fg,#493657) 25%,transparent)!important;
      border-radius:11px!important;
      background:color-mix(in srgb,var(--bt-room-fg,#493657) 7%,var(--bt-room-panel,#f2eafa))!important;
      color:var(--bt-room-fg,#493657)!important;
      -webkit-text-fill-color:var(--bt-room-fg,#493657)!important;
      font:700 11px/1.2 system-ui,sans-serif!important;
      text-align:left!important;white-space:normal!important;
      box-shadow:none!important;transform:none!important;
    }
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .online-chat-theme-choice.active,
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .online-chat-theme-choice[aria-pressed="true"] {
      outline:2px solid var(--bt-room-mine,#9c79c9)!important;outline-offset:1px!important;
      border-color:transparent!important;
      background:color-mix(in srgb,var(--bt-room-mine,#9c79c9) 18%,var(--bt-room-panel,#f2eafa))!important;
    }
    #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .bt-dm-theme-swatch {
      display:block!important;flex:0 0 21px!important;width:21px!important;
      min-width:21px!important;height:21px!important;min-height:21px!important;
      margin:0!important;padding:0!important;border:1px solid #8888!important;
      border-radius:50%!important;box-shadow:inset 0 0 0 1px #ffffff22!important;
    }
    @media(max-width:380px) {
      #onlineRoom .bt-room-more-menu > .online-chat-theme-panel {padding:10px!important}
      #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .online-chat-theme-options {gap:6px!important}
      #onlineRoom .bt-room-more-menu > .online-chat-theme-panel .online-chat-theme-choice {
        min-height:42px!important;padding:7px 6px!important;font-size:10px!important;gap:6px!important;
      }
    }

    /* Apply every selected palette on mobile AND desktop, including when the
       live panel has been moved into #btRoomConversationLayer. */
    #onlineTambayan[data-chat-theme] #onlineMessages,
    #onlineTambayan[data-chat-theme] .online-messages {
      background:var(--chat-personal-bg)!important;
      color:var(--chat-personal-fg)!important;
      border-color:color-mix(in srgb,var(--chat-personal-fg) 24%,transparent)!important;
    }
    #onlineTambayan[data-chat-theme] #onlineMessages .online-message,
    #onlineTambayan[data-chat-theme] .online-messages .online-message {
      color:var(--chat-personal-fg)!important;
      -webkit-text-fill-color:var(--chat-personal-fg)!important;
    }
    #onlineTambayan[data-chat-theme] #onlineMessages .online-message:not(.is-mine),
    #onlineTambayan[data-chat-theme] .online-messages .online-message:not(.is-mine) {
      background:var(--chat-personal-bubble)!important;
      border:1px solid color-mix(in srgb,var(--chat-personal-fg) 20%,transparent)!important;
    }
    #onlineTambayan[data-chat-theme] #onlineMessages .online-message.is-mine,
    #onlineTambayan[data-chat-theme] .online-messages .online-message.is-mine {
      background:color-mix(in srgb,var(--chat-personal-fg) 16%,var(--chat-personal-bg))!important;
      border:1px solid color-mix(in srgb,var(--chat-personal-fg) 24%,transparent)!important;
    }
    #onlineTambayan[data-chat-theme] #onlineMessages .online-message :is(.online-message-content,small,strong,p,.online-reply-preview),
    #onlineTambayan[data-chat-theme] .online-messages .online-message :is(.online-message-content,small,strong,p,.online-reply-preview) {
      color:var(--chat-personal-fg)!important;
      -webkit-text-fill-color:var(--chat-personal-fg)!important;
    }
    #onlineTambayan[data-chat-theme] #onlineMessages .online-message-actions button,
    #onlineTambayan[data-chat-theme] .online-messages .online-message-actions button {
      color:var(--chat-personal-fg)!important;
      -webkit-text-fill-color:var(--chat-personal-fg)!important;
      border-color:color-mix(in srgb,var(--chat-personal-fg) 32%,transparent)!important;
    }
    #onlineTambayan[data-chat-theme] #onlineMessageForm,
    #onlineTambayan[data-chat-theme] .online-compose {
      background:var(--chat-personal-bg)!important;
      border-color:color-mix(in srgb,var(--chat-personal-fg) 22%,transparent)!important;
    }
    #onlineTambayan[data-chat-theme] #onlineMessageInput {
      background:rgba(255,255,255,.82)!important;
      color:#30263a!important;-webkit-text-fill-color:#30263a!important;
    }
    #onlineTambayan[data-chat-theme] #onlineMessageInput::placeholder {
      color:#62566d!important;-webkit-text-fill-color:#62566d!important;
    }
    @media(max-width:480px) {
      #onlineTambayan .online-chat-theme-panel .online-chat-theme-options {
        grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important;
      }
      #onlineTambayan .online-chat-theme-panel .online-chat-theme-choice {
        min-height:40px!important;padding:6px 7px!important;font-size:10px!important;
      }
    }
  `;
  document.head.appendChild(roomThemeFinalStyle);

  // Room conversation palette parity with the working private-DM theme picker.
  // These selectors are rooted at #onlineRoom so they still apply when the
  // room conversation is moved into the full-screen conversation layer.
  const roomThemeParityStyle = document.createElement("style");
  roomThemeParityStyle.id = "bt-room-theme-parity-style";
  roomThemeParityStyle.textContent = `
    #onlineRoom[data-room-theme] {
      background:var(--bt-room-bg)!important;
      color:var(--bt-room-fg)!important;
      border-color:var(--bt-room-border)!important;
      transition:background-color .2s ease,color .2s ease,border-color .2s ease;
    }
    #onlineRoom[data-room-theme] .online-room-top,
    #onlineRoom[data-room-theme] .bt-room-chat-header {
      background:var(--bt-room-header)!important;
      color:var(--bt-room-fg)!important;
      border-color:var(--bt-room-border)!important;
    }
    #onlineRoom[data-room-theme] .online-room-top :is(h1,h2,h3,strong,p,small),
    #onlineRoom[data-room-theme] .bt-room-chat-header :is(h1,h2,h3,strong,p,small) {
      color:var(--bt-room-fg)!important;
      -webkit-text-fill-color:var(--bt-room-fg)!important;
    }
    #onlineRoom[data-room-theme] .online-columns > .online-box:first-child,
    #onlineRoom[data-room-theme] .online-messages,
    #onlineRoom[data-room-theme] #onlineMessages {
      background:var(--bt-room-panel)!important;
      color:var(--bt-room-fg)!important;
      border-color:var(--bt-room-border)!important;
    }
    #onlineRoom[data-room-theme] .online-message {
      background:var(--bt-room-bubble)!important;
      color:var(--bt-room-fg)!important;
      border:1px solid color-mix(in srgb,var(--bt-room-fg) 22%,transparent)!important;
      box-shadow:0 3px 10px #0002;
    }
    #onlineRoom[data-room-theme] .online-message :is(.online-message-content,small,strong,p,.online-reply-preview,.online-message-receipt) {
      color:var(--bt-room-fg)!important;
      -webkit-text-fill-color:var(--bt-room-fg)!important;
    }
    #onlineRoom[data-room-theme] .online-message.is-mine {
      background:var(--bt-room-mine)!important;
      color:var(--bt-room-mine-fg)!important;
      border-color:color-mix(in srgb,var(--bt-room-fg) 30%,transparent)!important;
    }
    #onlineRoom[data-room-theme] .online-message.is-mine :is(.online-message-content,small,strong,p,.online-reply-preview,.online-message-receipt) {
      color:var(--bt-room-mine-fg)!important;
      -webkit-text-fill-color:var(--bt-room-mine-fg)!important;
    }
    #onlineRoom[data-room-theme] .online-message-actions button,
    #onlineRoom[data-room-theme] .online-reply-composer,
    #onlineRoom[data-room-theme] .online-reactions {
      background:var(--bt-room-panel)!important;
      color:var(--bt-room-fg)!important;
      border-color:var(--bt-room-border)!important;
    }
    #onlineRoom[data-room-theme] #onlineMessageForm,
    #onlineRoom[data-room-theme] .online-compose {
      background:var(--bt-room-panel)!important;
      color:var(--bt-room-fg)!important;
      border:1px solid var(--bt-room-border)!important;
    }
    #onlineRoom[data-room-theme] #onlineMessageInput,
    #onlineRoom[data-room-theme] .online-compose input:not([type=file]) {
      background:var(--bt-room-input)!important;
      color:var(--bt-room-fg)!important;
      -webkit-text-fill-color:var(--bt-room-fg)!important;
      border:1px solid var(--bt-room-border)!important;
    }
    #onlineRoom[data-room-theme] #onlineMessageInput::placeholder {
      color:var(--bt-room-muted)!important;
      -webkit-text-fill-color:var(--bt-room-muted)!important;
    }
    #onlineRoom[data-room-theme] .online-chat-theme-panel {
      background:var(--bt-room-panel)!important;
      color:var(--bt-room-fg)!important;
      border-color:var(--bt-room-border)!important;
    }
    #onlineRoom[data-room-theme] .online-chat-theme-panel :is(strong,p) {
      color:var(--bt-room-fg)!important;
      -webkit-text-fill-color:var(--bt-room-fg)!important;
    }
    #onlineRoom[data-room-theme] .online-chat-theme-choice {
      background:var(--bt-room-panel)!important;
      color:var(--bt-room-fg)!important;
      -webkit-text-fill-color:var(--bt-room-fg)!important;
      border-color:var(--bt-room-border)!important;
    }
    #onlineRoom[data-room-theme] .online-chat-theme-choice.active,
    #onlineRoom[data-room-theme] .online-chat-theme-choice[aria-pressed="true"] {
      outline:2px solid var(--bt-room-mine)!important;
      background:color-mix(in srgb,var(--bt-room-mine) 18%,var(--bt-room-panel))!important;
    }
    #onlineRoom[data-room-theme="neon"] { box-shadow:0 0 0 1px #00f5d455,0 0 24px #00f5d433,0 16px 55px #08040d88; }
    #onlineRoom[data-room-theme="neon"] .online-message { border-color:#00f5d455!important;box-shadow:0 0 12px #00f5d422; }
    #onlineRoom[data-room-theme="neon-pink"] { box-shadow:0 0 0 1px #ff4fd855,0 0 24px #ff4fd833,0 16px 55px #08040d88; }
    #onlineRoom[data-room-theme="neon-pink"] .online-message { border-color:#ff4fd855!important;box-shadow:0 0 12px #ff4fd822; }
  `;
  document.head.appendChild(roomThemeParityStyle);

})();