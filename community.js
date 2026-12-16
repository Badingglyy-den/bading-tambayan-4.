
(() => {
  "use strict";

  const SUPABASE_URL = "https://lieisalrqexbqvgjwekv.supabase.co";
  const SUPABASE_KEY = "sb_publishable_sDPQI0S05ykOaMye6_CrzA_zMOskR0P";

  if (!window.supabase || document.getElementById("publicCommunity")) return;

  // Share the main app's Supabase client so auth/session state is consistent.
  // Create exactly one Supabase client for the whole app. If Community loads
  // before multiplayer.js, publish the client globally immediately so the
  // auth bootstrap reuses it instead of opening a second refresh-token client.
  const client = window.tambayanSupabaseClient || (window.tambayanSupabaseClient =
    window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        storage: window.localStorage,
        storageKey: "sb-lieisalrqexbqvgjwekv-auth-token"
      }
    })
  );

  const EMOJIS = [
    "💜", "💗", "💖", "💕", "🌸", "🌷", "🌻", "🌼", "🦋", "🐱",
    "🐰", "🐻", "🐼", "🐸", "🐥", "⭐", "🌙", "☁️", "🍓", "🍀"
  ];

  const REACTIONS = ["❤️","😂","😭","🥹","😍","🔥","💀","👀","👍","🫶","👏","✨","🥰","😘","🤩","🥳","😎","🤔","🙄","😱","😢","😡","🤡","💅","👑","💯","🙏","🤝","🙌","💪","🫡","🤗","💜","💙","💚","💛","🧡","🩷","🤍","🖤","💔","💕","💞","💖","💘","💝","❤️‍🔥","❤️‍🩹","🎉","🎊","🏆","⭐","🌟","🌈","🦋","🌸","🌹","🍓","🍑","🍒","🧋","☕","🐱","🐸","🐼","👻","🤖","🫧"];

  const style = document.createElement("style");
  style.textContent = `
    #publicCommunity { margin: 28px 0 42px; }

    #publicCommunity .community-panel {
      background: var(--panel, #21183b);
      border: 1px solid var(--line, #ffffff18);
      border-radius: 22px;
      padding: 22px;
      color: var(--text, #fff);
      margin-bottom: 14px;
      min-width: 0;
    }

    #publicCommunity [hidden] { display: none !important; }
    #publicCommunity .community-header-tools { display:flex; align-items:center; gap:10px; }
    #publicCommunity h2, #publicCommunity h3 { margin-top: 0; }
    #publicCommunity p { line-height: 1.55; }
    #publicCommunity .community-muted {
      color: var(--muted, #b9aecb);
      font-size: 12px;
    }

    #publicCommunity input,
    #publicCommunity textarea,
    #publicCommunity button { font: inherit; }

    #publicCommunity input,
    #publicCommunity textarea {
      width: 100%;
      box-sizing: border-box;
      border-radius: 11px;
      border: 1px solid var(--line, #ffffff25);
      padding: 11px;
      background: rgba(8,6,18,.45);
      color: inherit;
      margin: 5px 0;
    }

    #publicCommunity textarea { min-height: 90px; resize: vertical; }

    #publicCommunity button {
      cursor: pointer;
      border: 0;
      border-radius: 11px;
      padding: 10px 14px;
      margin: 5px 5px 5px 0;
      background: var(--accent, #c6a5ff);
      color: #1b1231;
      font-weight: 800;
      font-size: 12px;
    }

    #publicCommunity button.secondary {
      background: rgba(255,255,255,.09);
      color: inherit;
      border: 1px solid var(--line, #ffffff25);
    }

    #publicCommunity button:disabled { opacity: .5; cursor: not-allowed; }

    #publicCommunity .community-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
    }

    #publicCommunity .community-columns {
      display: grid;
      grid-template-columns: minmax(0,1.5fr) minmax(220px,.7fr);
      gap: 14px;
      align-items: start;
    }

    #publicCommunity .community-post {
      border: 1px solid var(--line, #ffffff20);
      border-radius: 15px;
      padding: 15px;
      margin: 12px 0;
      background: rgba(255,255,255,.035);
      overflow-wrap: anywhere;
    }

    #publicCommunity .community-author {
      display: flex;
      align-items: center;
      gap: 9px;
      margin-bottom: 9px;
    }

    #publicCommunity .community-avatar {
      width: 36px;
      height: 36px;
      flex: 0 0 36px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: rgba(255,255,255,.1);
      font-size: 20px;
    }

    #publicCommunity .community-author small {
      display: block;
      color: var(--muted, #b9aecb);
      font-size: 10px;
      margin-top: 2px;
    }

    #publicCommunity .community-post-content {
      white-space: pre-wrap;
      font-size: 13px;
      line-height: 1.6;
    }

    #publicCommunity .community-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      margin-top: 9px;
    }

    #publicCommunity .community-actions button { margin: 0; }

    /* Multiple post reactions */
    #publicCommunity .community-reaction-picker {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 9px;
      margin-top: 9px;
      width: fit-content;
      max-width: 100%;
      border: 1px solid #c6a5ff55;
      border-radius: 14px;
      background: rgba(10,7,22,.75);
      box-shadow: 0 5px 18px #00000030;
    }

    #publicCommunity .community-reaction-picker[hidden] {
      display: none;
    }

    #publicCommunity .community-reaction-picker button {
      width: 39px;
      height: 39px;
      padding: 0;
      margin: 0;
      display: grid;
      place-items: center;
      font-size: 20px;
      background: rgba(255,255,255,.08);
      color: inherit;
      border: 1px solid var(--line, #ffffff25);
      border-radius: 11px;
      transition: transform .2s ease, background .2s ease,
        box-shadow .2s ease;
    }

    #publicCommunity .community-reaction-picker button:hover {
      transform: translateY(-3px) scale(1.08);
      background: #bd91ff30;
      box-shadow: 0 0 12px #bd91ff45;
    }

    #publicCommunity .community-reaction-picker button.selected {
      background: #bd91ff35;
      border-color: #d6aaff;
      box-shadow: 0 0 13px #bd91ff65;
      transform: scale(1.08);
    }

    #publicCommunity .community-comment {
      border-top: 1px solid var(--line, #ffffff18);
      padding: 9px 0;
      font-size: 11px;
      overflow-wrap: anywhere;
    }

    #publicCommunity .community-comment-reply{margin:8px 0 0 22px;padding-left:12px;border-left:2px solid rgba(198,165,255,.38)}
    #publicCommunity .community-reply-form{margin:8px 0 8px 22px}
    #publicCommunity .community-comment small {
      color: var(--muted, #b9aecb);
      display: block;
      margin-top: 3px;
    }

    #publicCommunity .community-member {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 9px 0;
      border-bottom: 1px solid var(--line, #ffffff18);
      font-size: 12px;
    }

    #publicCommunity .community-member:last-child { border-bottom: 0; }

    #publicCommunity .community-status {
      min-height: 18px;
      color: var(--accent, #c6a5ff);
      font-size: 11px;
    }

    #publicCommunity .community-empty {
      color: var(--muted, #b9aecb);
      font-size: 12px;
      padding: 14px 0;
    }

    #publicCommunity .community-join-box {
      display:none;
      border: 1px dashed var(--line, #ffffff35);
      border-radius: 14px;
      padding: 15px;
      margin-top: 12px;
    }
    /* Show the profile/join panel only when the UI explicitly opens it. */
    #publicCommunity .community-join-box:not([hidden]) {
      display:block !important;
    }

    #publicCommunity .community-picker {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 5px 0 12px;
    }

    #publicCommunity .community-picker button {
      width: 39px;
      height: 39px;
      padding: 0;
      margin: 0;
      display: inline-grid;
      place-items: center;
      background: rgba(255,255,255,.09);
      color: inherit;
      border: 1px solid var(--line, #ffffff25);
      font-size: 20px;
    }

    #publicCommunity .community-picker button.selected {
      background: var(--accent, #c6a5ff);
      color: #1b1231;
      outline: 2px solid var(--accent, #c6a5ff);
    }

    #publicCommunity .community-field-label {
      display: block;
      margin: 10px 0 3px;
      font-size: 11px;
      color: var(--muted, #b9aecb);
      font-weight: 700;
    }

    #publicCommunity .community-edit-note {
      margin: 3px 0 8px;
      font-size: 11px;
      color: var(--muted, #b9aecb);
    }

    #publicCommunity .community-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0}
    #publicCommunity .community-tabs button[aria-pressed="true"]{background:var(--accent,#c6a5ff);color:#1b1231}
    #publicCommunity .community-compose-tools{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:8px 0}
    #publicCommunity .community-compose-tools label{font-size:11px;color:var(--muted,#b9aecb);display:flex;gap:6px;align-items:center}
    #publicCommunity .community-compose-tools input[type=checkbox]{width:auto;margin:0;accent-color:#c6a5ff}
    #publicCommunity .community-poll-builder{display:grid;gap:5px;margin:8px 0}
    #publicCommunity .community-poll-builder input{margin:2px 0}
    #publicCommunity .community-poll-option{display:block;width:100%;text-align:left;background:rgba(255,255,255,.07);color:inherit;border:1px solid var(--line,#ffffff25);margin:7px 0}
    #publicCommunity .community-poll-option:disabled{opacity:.8}
    #publicCommunity .community-poll-option b{float:right}
    #publicCommunity .community-kind{display:inline-block;padding:4px 8px;border-radius:99px;background:#bd91ff20;color:#d9c4ff;font-size:10px;font-weight:800;margin-bottom:8px}
    #publicCommunity .community-prompt{padding:12px;border:1px dashed #c6a5ff55;border-radius:13px;margin:10px 0;background:#bd91ff0c}
    #publicCommunity .community-prompt button{margin-top:6px}
    #publicCommunity .community-save[aria-pressed=true]{background:#bd91ff30;border-color:#d6aaff}
    #publicCommunity .community-comment-form{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
    #publicCommunity .community-comment-form input[name=comment]{flex:1;min-width:140px}
    #publicCommunity .community-photo-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0}
    #publicCommunity .community-photo-button{display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border:1px solid #c6a5ff66;border-radius:12px;background:#bd91ff18;font-weight:800;cursor:pointer}
    #publicCommunity .community-photo-button span,#publicCommunity .community-photo-hint{font-size:11px;color:var(--muted,#b9aecb)}
    #publicCommunity .community-photo-preview{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:8px 0}
    #publicCommunity .community-photo-preview:empty{display:none}
    #publicCommunity .community-photo-preview img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px}
    #publicCommunity .community-post-images{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:14px 0}
    #publicCommunity .community-post-images.single{grid-template-columns:minmax(0,1fr)}
    #publicCommunity .community-image-open{padding:0!important;margin:0!important;background:transparent!important;border:0!important;overflow:hidden;border-radius:14px}
    #publicCommunity .community-post-images img{display:block;width:100%;max-height:520px;aspect-ratio:4/3;object-fit:cover;border-radius:14px}
    #publicCommunity .community-post-images.single img{aspect-ratio:auto;max-height:650px;object-fit:contain;background:#080612}
    #publicCommunity .community-image-viewer{width:min(96vw,1100px);max-width:96vw;max-height:94dvh;padding:12px;border:1px solid #c6a5ff55;border-radius:18px;background:#100b20;color:white}
    #publicCommunity .community-image-viewer::backdrop{background:#05030bdc}
    #publicCommunity .community-image-viewer img{display:block;max-width:100%;max-height:82dvh;object-fit:contain;margin:auto}
    #publicCommunity .community-image-close{display:block;margin:0 0 8px auto}
    #publicCommunity .community-columns{grid-template-columns:minmax(0,1fr) 250px;gap:20px}
    #publicCommunity .community-panel{padding:clamp(16px,2.5vw,30px)}
    /* Give each post a clean outline and consistent inner spacing. */
    #publicCommunity #communityFeed{
      display:flex;
      flex-direction:column;
      gap:24px;
      padding:10px 0 20px;
    }
    #publicCommunity .community-post{
      position:relative;
      width:100%;
      box-sizing:border-box;
      display:block;
      padding:24px 22px !important;
      margin:0 !important;
      border:1.5px solid rgba(143,205,235,.62) !important;
      border-radius:22px !important;
      background:linear-gradient(145deg,#263e4c 0%,#1c303d 58%,#192b37 100%) !important;
      box-shadow:0 12px 28px rgba(0,0,0,.30),inset 0 1px rgba(255,255,255,.07) !important;
      overflow:hidden;
    }
    /* No decorative stripe: keep the card outline uninterrupted. */
    #publicCommunity .community-post::before,
    #publicCommunity .community-post::after{
      content:none !important;
      display:none !important;
    }
    #publicCommunity .community-post .community-author,
    #publicCommunity .community-post .community-kind,
    #publicCommunity .community-post .community-post-content,
    #publicCommunity .community-post .community-post-images,
    #publicCommunity .community-post .community-actions,
    #publicCommunity .community-post .community-comments,
    #publicCommunity .community-post .community-comment-form,
    #publicCommunity .community-post .community-poll{
      margin-left:0 !important;
      margin-right:0 !important;
      max-width:100%;
      box-sizing:border-box;
    }
    #publicCommunity .community-post .community-post-content{
      padding:10px 0 14px !important;
      font-size:15px;
      line-height:1.75;
      overflow-wrap:anywhere;
    }
    #publicCommunity .community-post .community-author{margin-bottom:12px !important}
    #publicCommunity .community-post .community-kind{display:inline-block;margin-bottom:10px !important}
    #publicCommunity .community-post .community-actions{margin-top:12px !important}
    #publicCommunity .community-post .community-comments{margin-top:12px !important}
    #publicCommunity .community-post .community-comment-form{margin-top:12px !important}
    /* Remove the large frame around the page content, not the individual cards. */
    main.shell{
      border:0 !important;
      outline:0 !important;
      box-shadow:none !important;
      border-radius:0 !important;
    }
    main.shell::before,main.shell::after{
      content:none !important;
      display:none !important;
    }
    #publicCommunity .community-top h2{font-size:clamp(25px,4vw,36px)}
    #publicCommunity .community-member{font-size:13px;padding:12px 0}
    @media(max-width:700px){
      #publicCommunity .community-columns{grid-template-columns:minmax(0,1fr)}
      #publicCommunity .community-photo-preview{grid-template-columns:repeat(2,minmax(0,1fr))}
      #publicCommunity .community-post-images img{max-height:420px}
    }
    @media(max-width:700px) {
      #publicCommunity .community-columns { grid-template-columns: 1fr; }
      #publicCommunity .community-panel { padding: 16px; }
    }

    @media(prefers-reduced-motion: reduce) {
      #publicCommunity .community-reaction-picker button {
        transition: none;
      }
    }
  `;

  style.textContent += `
    /* Public Tambayan: roomy social-lounge navigation and views */
    #publicCommunity .community-private-inbox-list{display:grid;gap:10px}
    #publicCommunity #communityPrivateInboxList{display:grid;gap:10px}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-row{display:flex;align-items:center;gap:12px;width:100%;min-width:0;margin:0 0 9px;padding:13px;border:1px solid rgba(211,188,246,.2);border-radius:15px;background:linear-gradient(135deg,#ffffff10,#ffffff05);color:#f8f3ff;text-align:left;cursor:pointer}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-row.is-unread{border-color:#d58aff88;background:#bd8cff20}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-avatar{display:grid;place-items:center;width:46px;height:46px;flex:0 0 46px;overflow:hidden;border-radius:50%;background:#59436d;font-size:21px}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-avatar img{width:100%;height:100%;object-fit:cover}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-copy{display:grid;gap:4px;min-width:0;flex:1}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-copy strong{font-size:13px}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-copy small{overflow:hidden;color:#c6b5d7;font-size:11px;text-overflow:ellipsis;white-space:nowrap}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-meta{display:grid;justify-items:end;gap:5px;flex:0 0 auto}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-meta b{display:grid;place-items:center;min-width:21px;height:21px;padding:0 5px;border-radius:20px;background:#ed5c8b;color:#fff;font-size:11px}
    #publicCommunity #communityPrivateInboxList .bt-home-dm-meta small{color:#c6b5d7;font-size:10px}
    #publicCommunity #communityPrivateInboxList .community-inbox-loading{display:flex;align-items:center;justify-content:center;gap:10px;min-height:110px;padding:20px;color:#d8c8e8}
    #publicCommunity #communityPrivateInboxList .community-inbox-empty,#publicCommunity #communityPrivateInboxList .community-inbox-error{padding:24px;border:1px solid #ffffff20;border-radius:16px;background:#ffffff08;color:#d8c8e8;text-align:center}
    #publicCommunity #communityPrivateInboxList .community-inbox-empty>span{display:block;margin-bottom:8px;font-size:28px}
    #publicCommunity #communityPrivateInboxList .community-inbox-empty strong{display:block;color:#fff;font-size:15px}
    #publicCommunity #communityPrivateInboxList .community-inbox-empty p{margin:7px 0 0;font-size:12px;line-height:1.5}
    #publicCommunity #communityPrivateInboxList .community-inbox-error button{margin-top:8px;padding:10px 14px;border:1px solid #c69aff88;border-radius:11px;background:#bd8cff;color:#211331;font-weight:800}
    #publicCommunity #communityPrivateInboxList .bt-dm-contact{display:flex;align-items:center;gap:13px;width:100%;min-width:0;margin:0;padding:14px 15px;border:1px solid var(--line,#ffffff22);border-radius:16px;background:rgba(255,255,255,.055);color:inherit;text-align:left}
    #publicCommunity #communityPrivateInboxList .bt-dm-contact:hover{background:rgba(198,165,255,.12);border-color:#c6a5ff77}
    #publicCommunity #communityPrivateInboxList .bt-dm-avatar{display:grid;place-items:center;width:44px;height:44px;flex:0 0 44px;border-radius:50%;overflow:hidden;background:#c6a5ff20;font-size:21px}
    #publicCommunity #communityPrivateInboxList .bt-dm-contact>span:nth-child(2){display:grid;gap:4px;min-width:0;flex:1}
    #publicCommunity #communityPrivateInboxList .bt-dm-contact strong{font-size:13px}
    #publicCommunity #communityPrivateInboxList .bt-dm-contact small{font-size:11px;color:var(--muted,#b9aecb)}
    #publicCommunity .community-room-inbox-item{display:flex;align-items:center;gap:13px;width:100%;padding:15px;margin:0 0 12px;text-align:left;background:#ffffff08;color:inherit;border:1px solid var(--line,#ffffff20);border-radius:16px}
    #publicCommunity .community-room-inbox-icon{display:grid;place-items:center;width:44px;height:44px;flex:0 0 44px;border-radius:14px;background:#b68aff20;font-size:21px}
    #publicCommunity .community-room-inbox-copy{display:block;min-width:0;flex:1}
    #publicCommunity .community-room-inbox-copy strong,#publicCommunity .community-room-inbox-copy small{display:block;overflow-wrap:anywhere}
    #publicCommunity .community-room-inbox-copy small{margin-top:4px;color:var(--muted,#b9aecb);font-size:11px;font-weight:500}
    #publicCommunity .community-room-inbox-meta{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex:0 0 auto}
    #publicCommunity .community-room-inbox-meta b{display:grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:20px;background:#ed5c8b;color:white;font-size:11px}
    #publicCommunity .community-room-inbox-meta small{color:var(--muted,#b9aecb);font-size:10px}

    #publicCommunity{max-width:1180px;margin:30px auto 54px;padding:0 2px;box-sizing:border-box}
    #publicCommunity .community-shell-head{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin-bottom:18px}
    #publicCommunity .community-shell-head h2{margin:0 0 7px}
    #publicCommunity .community-shell-head p{max-width:620px;margin:0}
    #publicCommunity .community-main-nav{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;padding:12px;margin:0 0 20px;border:1px solid var(--line,#ffffff20);border-radius:20px;background:linear-gradient(135deg,#2b2040,#211a32);box-shadow:0 12px 28px #09051235}
    #publicCommunity .community-main-nav button{display:flex;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:48px;margin:0;padding:10px 9px;border:1px solid #ffffff14;border-radius:13px;background:#ffffff09;color:#f5edff;font-size:12px;font-weight:750;white-space:normal;line-height:1.25}
    #publicCommunity .community-main-nav button[aria-current="page"]{background:linear-gradient(135deg,#c6a5ff,#a47be6);border-color:#e1ceff;color:#211331;box-shadow:0 5px 15px #9a6bdc30}
    #publicCommunity .community-main-nav .community-nav-count{display:inline-grid;place-items:center;min-width:19px;height:19px;padding:0 5px;border-radius:20px;background:#ed5c8b;color:#fff;font-size:10px}
    #publicCommunity .community-view-panel{min-width:0}
    #publicCommunity .community-columns{display:grid;grid-template-columns:minmax(0,1fr) 285px;gap:22px;align-items:start}
    #publicCommunity .community-panel{padding:clamp(18px,2.5vw,30px);margin:0 0 22px;border-radius:22px;min-width:0}
    #publicCommunity .community-top{gap:18px;margin-bottom:14px}
    #publicCommunity .community-post{margin:0 0 22px!important;padding:clamp(18px,2.4vw,25px)!important}
    #publicCommunity #communityFeed{gap:22px;padding:10px 0 22px}
    #publicCommunity .community-main-nav button:focus-visible,
    #publicCommunity .community-member-open:focus-visible{outline:2px solid #e0c9ff;outline-offset:3px}
    #publicCommunity .community-member{gap:13px;padding:14px 4px;font-size:13px}
    #publicCommunity .community-member-open{display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-align:left;background:transparent!important;color:inherit!important;border:0!important;padding:5px!important;margin:0!important}
    #publicCommunity .community-author-open{display:inline-flex;align-items:center;gap:9px;min-width:0;padding:0;margin:0;border:0;background:transparent;color:inherit;text-align:left;cursor:pointer}
    #publicCommunity .community-post-author-open{width:100%}
    #publicCommunity .community-author-open:hover b{text-decoration:underline;text-decoration-color:#d9baff;text-underline-offset:3px}
    #publicCommunity .community-comment-author{font-size:11px;font-weight:800}

    #publicCommunity .community-member-open .community-member-name{overflow-wrap:anywhere}
    #publicCommunity .community-member-open .community-avatar{width:46px;height:46px;flex-basis:46px;font-size:22px}
    #publicCommunity .community-member-open .community-member-sub{display:block;color:var(--muted,#b9aecb);font-size:10px;font-weight:500;margin-top:3px}
    #publicCommunity .community-member-visit{margin:0!important;flex:0 0 auto}
    #publicCommunity .community-profile-dialog{width:min(640px,calc(100vw - 28px));max-width:640px;max-height:min(86dvh,850px);overflow:auto;padding:0;border:1px solid #bda0e9;border-radius:23px;background:#21182f;color:#f8f1ff;box-shadow:0 22px 70px #08040dcc}
    #publicCommunity .community-profile-dialog::backdrop{background:#080511c9;backdrop-filter:blur(5px)}
    #publicCommunity .community-profile-cover{padding:24px 22px 20px;background:radial-gradient(circle at 85% 10%,#b58bff44,transparent 38%),linear-gradient(130deg,#392a55,#241a38)}
    #publicCommunity .community-profile-head{display:flex;align-items:center;gap:16px;min-width:0}
    #publicCommunity .community-profile-avatar{box-sizing:border-box;display:grid;place-items:center;width:82px;height:82px;flex:0 0 82px;min-width:82px;min-height:82px;overflow:hidden;padding:0;border-radius:50%;background:#ffffff18;border:3px solid #d5baff;font-size:35px;line-height:1}
    #publicCommunity .community-avatar img,#publicCommunity .community-profile-avatar-inner img,#publicCommunity .community-avatar-photo img{width:100%;height:100%;display:block;object-fit:cover;border-radius:50%}
    #publicCommunity .community-avatar-photo{display:block;width:64px;height:64px;border:2px solid #d5baff;border-radius:50%;overflow:hidden}
    #publicCommunity .community-profile-avatar-inner{box-sizing:border-box;display:block;width:100%;height:100%;min-width:0;min-height:0;max-width:100%;max-height:100%;border-radius:50%;overflow:hidden;line-height:0}
    #publicCommunity .community-profile-avatar-inner img{width:100%;height:100%;max-width:100%;max-height:100%;object-fit:cover;object-position:center;display:block;border-radius:50%}
    #publicCommunity .community-avatar{box-sizing:border-box;overflow:hidden}
    #publicCommunity .community-member-open .community-avatar{width:46px;height:46px;flex:0 0 46px;overflow:hidden;border-radius:50%}
    #publicCommunity .community-member-open .community-avatar img{width:100%;height:100%;object-fit:cover;object-position:center;display:block;border-radius:50%}
    #publicCommunity .community-avatar-photo-preview{margin:8px 0}
    #publicCommunity .community-comment-avatar{display:inline-grid;vertical-align:middle;place-items:center;width:22px;height:22px;overflow:hidden;border-radius:50%;font-size:14px}
    #publicCommunity .community-comment-avatar img{width:100%;height:100%;object-fit:cover}

    #publicCommunity .community-profile-meta{min-width:0;flex:1}
    #publicCommunity .community-profile-meta h3{margin:0 0 5px;overflow-wrap:anywhere}
    #publicCommunity .community-profile-body{padding:20px 22px 24px}
    #publicCommunity .community-profile-post{padding:15px;margin:0 0 12px;border:1px solid #ffffff18;border-radius:15px;background:#ffffff08}
    #publicCommunity .community-profile-close{float:right;margin:0 0 12px 12px;background:#ffffff17;color:#fff;border:1px solid #ffffff25}
    #publicCommunity .community-profile-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
    #publicCommunity .community-profile-actions button{margin:0}
    #publicCommunity .community-section-intro{margin:0 0 18px;color:var(--muted,#b9aecb);font-size:12px;line-height:1.6}
    #publicCommunity .community-join-box{margin-top:18px}
    #publicCommunity .community-join-box:not([hidden]){display:block!important}
    #publicCommunity .community-chatroom-shell{padding:18px;margin:0 0 18px}
    #publicCommunity #communityChatroomMount{min-width:0;width:100%}
    #publicCommunity #onlineTambayan.bt-community-chatroom-embedded{width:100%!important;max-width:none!important;margin:0!important;padding:0!important}
    #publicCommunity #onlineTambayan.bt-community-chatroom-embedded>.section-heading{display:none!important}
    #publicCommunity #onlineTambayan.bt-community-chatroom-embedded>.online-panel{width:100%!important;max-width:none!important;margin:0!important}
    @media(max-width:900px){
      #publicCommunity .community-main-nav{grid-template-columns:repeat(3,minmax(0,1fr))}
      #publicCommunity .community-columns{grid-template-columns:minmax(0,1fr) 250px;gap:16px}
    }
    @media(max-width:700px){
      #publicCommunity{margin:20px auto 40px;padding:0 1px}
      #publicCommunity .community-main-nav{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:9px;border-radius:17px}
      #publicCommunity .community-main-nav button{min-height:54px;flex-direction:column;gap:4px;padding:8px 4px;font-size:11px}
      #publicCommunity .community-columns{grid-template-columns:minmax(0,1fr);gap:0}
      #publicCommunity .community-panel{padding:18px;margin-bottom:16px}
      #publicCommunity .community-top{align-items:flex-start}
      #publicCommunity .community-post{padding:18px!important;margin-bottom:18px!important}
      #publicCommunity #communityFeed{gap:18px}
      #publicCommunity .community-profile-body{padding:17px}
    }
    @media(max-width:360px){
      #publicCommunity .community-main-nav{grid-template-columns:repeat(2,minmax(0,1fr))}
      #publicCommunity .community-main-nav button{min-height:44px;flex-direction:row}
    }
  `;

  document.head.appendChild(style);
  const redesignStyle = document.createElement("style");
  redesignStyle.textContent = String.raw`\n/* PUBLIC TAMBAYAN — complete social lounge visual system */\n#publicCommunity{width:min(1240px,calc(100% - 32px));max-width:1240px;margin:26px auto 64px;padding:0;color:#f8f3ff}\n#publicCommunity .community-panel{background:linear-gradient(155deg,rgba(43,32,62,.97),rgba(27,22,42,.98));border:1px solid rgba(211,188,246,.15);border-radius:24px;box-shadow:0 16px 44px rgba(7,4,18,.18)}\n#publicCommunity .community-hero{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:space-between;min-height:208px;overflow:hidden;padding:clamp(24px,4vw,42px);margin:0 0 16px;background:radial-gradient(ellipse at 82% 15%,rgba(199,157,255,.26),transparent 36%),radial-gradient(ellipse at 70% 100%,rgba(255,174,198,.12),transparent 38%),linear-gradient(120deg,#302344 0%,#211a35 56%,#342346 100%);border-color:rgba(210,181,255,.25)}\n#publicCommunity .community-hero-copy{position:relative;z-index:2;max-width:690px}\n#publicCommunity .community-hero-kicker{display:flex;align-items:center;gap:9px;margin:0 0 13px;color:#d9c4f5;font-size:10px;font-weight:900;letter-spacing:.16em}\n#publicCommunity .community-hero-kicker span{width:7px;height:7px;border-radius:50%;background:#a9e6d2;box-shadow:0 0 0 5px #a9e6d21c}\n#publicCommunity .community-hero h2{margin:0;color:#fff;font-size:clamp(30px,4.4vw,48px);font-weight:900;letter-spacing:-.045em;line-height:1.05}\n#publicCommunity .community-hero-subtitle{max-width:560px;margin:12px 0 17px;color:#d7cde5;font-size:14px;line-height:1.65}\n#publicCommunity .community-hero-tags{display:flex;flex-wrap:wrap;gap:8px}\n#publicCommunity .community-hero-tags span{padding:7px 11px;border:1px solid #ffffff20;border-radius:99px;background:#ffffff0b;color:#f0e7fa;font-size:10px;font-weight:750}\n#publicCommunity .community-header-tools{position:relative;z-index:2;display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n#publicCommunity .community-member-stat{display:grid;gap:4px;min-width:125px;padding:14px 17px;border:1px solid #ffffff24;border-radius:17px;background:#ffffff0d;backdrop-filter:blur(10px)}\n#publicCommunity .community-member-stat strong{color:#fff;font-size:27px;line-height:1;font-weight:900}\n#publicCommunity .community-member-stat span{color:#d9cce9;font-size:10px;line-height:1.4}\n#publicCommunity .community-hero-orbit{position:absolute;z-index:0;border:1px solid #e0c8ff20;border-radius:50%;pointer-events:none}\n#publicCommunity .community-hero-orbit-one{width:280px;height:280px;right:6%;top:-110px}\n#publicCommunity .community-hero-orbit-two{width:390px;height:390px;right:-1%;top:-165px}\n#publicCommunity .community-hero-spark{position:absolute;color:#ead8ff;opacity:.8}\n#publicCommunity .community-hero-spark-one{right:24%;top:28%;font-size:24px}\n#publicCommunity .community-hero-spark-two{right:12%;bottom:20%;font-size:18px}\n#publicCommunity .community-main-nav{position:sticky;top:8px;z-index:20;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;padding:9px;margin:0 0 18px;border:1px solid rgba(218,194,246,.18);border-radius:19px;background:rgba(31,24,47,.94);box-shadow:0 12px 28px #09051235;backdrop-filter:blur(18px)}\n#publicCommunity .community-main-nav button{display:flex;align-items:center;justify-content:center;gap:7px;min-width:0;min-height:48px;margin:0;padding:9px 7px;border:1px solid transparent;border-radius:13px;background:transparent;color:#cfc2df;font-size:11px;font-weight:800;line-height:1.25;white-space:normal;transition:background .18s ease,color .18s ease,border-color .18s ease}\n#publicCommunity .community-main-nav button>span:first-child{font-size:17px}\n#publicCommunity .community-main-nav button:hover{background:#ffffff0b;color:#fff}\n#publicCommunity .community-main-nav button[aria-current=\"page\"]{background:linear-gradient(135deg,#dfcaff,#bda0ee);border-color:#eadcff;color:#281b3a;box-shadow:0 5px 16px #b18be944}\n#publicCommunity .community-main-nav .community-nav-count{display:inline-grid;place-items:center;min-width:19px;height:19px;padding:0 5px;border-radius:20px;background:#f07a9f;color:#fff;font-size:10px}\n#publicCommunity .community-columns{display:grid;grid-template-columns:minmax(0,1fr);gap:0}\n#publicCommunity .community-view-panel{min-width:0;scroll-margin-top:82px}\n#publicCommunity .community-panel:not(.community-hero){padding:clamp(18px,2.5vw,30px);margin:0 0 18px}\n#publicCommunity .community-top{align-items:center;gap:16px;margin-bottom:18px}\n#publicCommunity .community-top h3,#publicCommunity .community-profile-settings-heading h3{margin:3px 0 6px;color:#fff;font-size:clamp(19px,2.2vw,24px);letter-spacing:-.025em}\n#publicCommunity .community-top .eyebrow,#publicCommunity .community-profile-settings-heading .eyebrow{margin:0;color:#c5a8ef;font-size:9px;font-weight:900;letter-spacing:.15em}\n#publicCommunity .community-muted{color:#bfb2d0}\n#publicCommunity .community-post{padding:clamp(17px,2.2vw,24px)!important;margin:0 0 15px!important;border:1px solid rgba(215,195,241,.15);border-radius:19px;background:linear-gradient(145deg,rgba(255,255,255,.055),rgba(255,255,255,.025));box-shadow:0 8px 22px #09051218}\n#publicCommunity .community-author{gap:11px;margin-bottom:13px}\n#publicCommunity .community-avatar{width:42px;height:42px;flex-basis:42px;border:1px solid #ffffff24;background:linear-gradient(145deg,#674b84,#3d2d56);box-shadow:0 4px 12px #08041040}\n#publicCommunity .community-tabs{display:flex;gap:7px;overflow-x:auto;padding:3px 1px 12px;scrollbar-width:thin}\n#publicCommunity .community-tabs button{flex:0 0 auto;margin:0;padding:9px 13px;border:1px solid #ffffff18;border-radius:99px;background:#ffffff08;color:#d9cde8;font-size:11px}\n#publicCommunity .community-tabs button[aria-pressed=\"true\"]{background:#d7c0f7;color:#2b1d3c;border-color:#eadcff}\n#publicCommunity .community-prompt{padding:16px 18px;margin:0 0 14px;border:1px solid #d7b8f333;border-radius:17px;background:linear-gradient(120deg,#684d8040,#d59dbd12)}\n#publicCommunity .community-prompt strong{color:#f5eaff}\n#publicCommunity .community-prompt p{margin:5px 0 9px}\n#publicCommunity .community-compose-tools{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:8px 0}\n#publicCommunity .community-compose-tools label{font-size:11px;color:#d8cce7}\n#publicCommunity input,#publicCommunity textarea,#publicCommunity select{border:1px solid #ffffff24;border-radius:13px;background:#171326;color:#fff}\n#publicCommunity input:focus,#publicCommunity textarea:focus,#publicCommunity select:focus{outline:2px solid #c9a9f5;outline-offset:2px}\n#publicCommunity textarea{min-height:116px;padding:14px}\n#publicCommunity button{border-radius:12px;transition:transform .16s ease,filter .16s ease}\n#publicCommunity button:not(:disabled):active{transform:scale(.985)}\n#publicCommunity button.secondary{background:#ffffff0a;border:1px solid #ffffff20;color:#e8def3}\n#publicCommunity #communityPostButton{min-height:43px;padding:11px 18px;background:linear-gradient(135deg,#e2cfff,#b99ae9);color:#281a39}\n#publicCommunity .community-member{padding:13px 6px;border-bottom:1px solid #ffffff12}\n#publicCommunity .community-member:last-child{border-bottom:0}\n#publicCommunity .community-member-open{gap:13px}\n#publicCommunity .community-members-panel{min-height:240px}\n#publicCommunity .community-profile-settings{background:linear-gradient(145deg,#302443,#211a32)}\n#publicCommunity .community-profile-settings-heading{padding-bottom:16px;margin-bottom:18px;border-bottom:1px solid #ffffff16}\n#publicCommunity .community-join-box{max-width:760px;margin:0 auto;padding:clamp(16px,3vw,26px);border:1px solid #ffffff18;border-radius:18px;background:#ffffff06}\n#publicCommunity .community-join-box h3{color:#fff}\n#publicCommunity .community-join-box .community-field-label{display:block;margin:12px 0 5px;color:#e5d9f2;font-size:11px;font-weight:800}\n#publicCommunity .community-picker{display:flex;flex-wrap:wrap;gap:7px}\n#publicCommunity .community-picker button{min-width:38px;min-height:38px;margin:0;padding:6px;background:#ffffff0b;border:1px solid #ffffff19;color:#fff}\n#publicCommunity .community-photo-tools{display:flex;align-items:center;flex-wrap:wrap;gap:9px;margin:12px 0}\n#publicCommunity .community-photo-button{display:inline-flex;align-items:center;min-height:39px;padding:9px 13px;border:1px solid #d7b9f055;border-radius:11px;background:#d7b9f018;color:#f1e5ff;font-size:11px;font-weight:800}\n#publicCommunity .community-photo-hint{color:#bcaecc;font-size:10px}\n#publicCommunity .community-profile-dialog{border:1px solid #c7a5eb;background:#241b35;color:#f9f3ff}\n#publicCommunity .community-profile-cover{background:radial-gradient(circle at 88% 10%,#d5b0ff45,transparent 42%),linear-gradient(130deg,#4a365e,#251c39)}\n#publicCommunity .community-profile-post{border-color:#ffffff18;background:#ffffff07}\n#publicCommunity .community-chatroom-shell{padding:clamp(12px,2vw,22px)!important}\n#publicCommunity #communityChatroomMount,#publicCommunity #onlineTambayan.bt-community-chatroom-embedded{min-width:0;width:100%;max-width:100%;overflow:visible}\n#publicCommunity .community-room-inbox-item{min-height:76px;padding:16px;border-radius:17px;background:linear-gradient(120deg,#ffffff0a,#ffffff04);transition:border-color .18s ease,background .18s ease}\n#publicCommunity .community-room-inbox-item:hover{border-color:#c7a5eb88;background:#c7a5eb12}\n#publicCommunity #communityPrivateInboxList .bt-dm-contact{min-height:72px;border-radius:17px;background:#ffffff08}\n#publicCommunity .community-empty{padding:22px;border:1px dashed #ffffff24;border-radius:16px;color:#c8bad8;text-align:center}\n#publicCommunity button:focus-visible{outline:2px solid #e4ceff;outline-offset:3px}\n@media(max-width:900px){\n #publicCommunity{width:min(calc(100% - 24px),760px)}\n #publicCommunity .community-hero{min-height:190px}\n #publicCommunity .community-main-nav{grid-template-columns:repeat(3,minmax(0,1fr))}\n}\n@media(max-width:600px){\n #publicCommunity{width:calc(100% - 20px);margin:16px auto 38px}\n #publicCommunity .community-hero{display:block;min-height:0;padding:23px 19px;margin-bottom:12px;border-radius:21px}\n #publicCommunity .community-hero h2{font-size:32px}\n #publicCommunity .community-hero-subtitle{font-size:12px;max-width:100%;margin:10px 0 13px}\n #publicCommunity .community-hero-tags{gap:6px}\n #publicCommunity .community-hero-tags span{font-size:9px;padding:6px 8px}\n #publicCommunity .community-header-tools{margin-top:16px}\n #publicCommunity .community-member-stat{display:flex;align-items:center;gap:10px;min-width:0;padding:9px 12px}\n #publicCommunity .community-member-stat strong{font-size:20px}\n #publicCommunity .community-member-stat span{font-size:10px}\n #publicCommunity .community-hero-orbit-one{right:-100px;top:-90px}\n #publicCommunity .community-hero-orbit-two{right:-155px;top:-120px}\n #publicCommunity .community-main-nav{position:relative;top:auto;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:7px;margin-bottom:12px;border-radius:16px}\n #publicCommunity .community-main-nav button{min-height:56px;flex-direction:column;gap:3px;padding:6px 3px;font-size:10px}\n #publicCommunity .community-main-nav button>span:first-child{font-size:17px}\n #publicCommunity .community-main-nav .community-nav-count{min-width:16px;height:16px;font-size:9px}\n #publicCommunity .community-panel:not(.community-hero){padding:15px;margin-bottom:13px;border-radius:18px}\n #publicCommunity .community-top{align-items:flex-start}\n #publicCommunity .community-post{padding:16px!important;margin-bottom:12px!important;border-radius:16px}\n #publicCommunity .community-compose-tools{align-items:flex-start}\n #publicCommunity .community-compose-tools select{max-width:100%}\n #publicCommunity .community-profile-settings-heading{padding-bottom:12px}\n #publicCommunity .community-join-box{padding:14px}\n #publicCommunity .community-room-inbox-item{gap:10px;padding:12px}\n #publicCommunity .community-room-inbox-meta small{max-width:70px;text-align:right}\n}\n@media(max-width:360px){\n #publicCommunity{width:calc(100% - 14px)}\n #publicCommunity .community-main-nav button{font-size:9px}\n #publicCommunity .community-hero h2{font-size:29px}\n}\n
/* Six-section navigation: illustrated destination tiles */
#publicCommunity .community-main-nav{
  padding:12px;
  gap:9px;
  border:1px solid rgba(220,198,250,.24);
  border-radius:22px;
  background:
    radial-gradient(ellipse at 8% 0%,rgba(199,157,255,.13),transparent 38%),
    radial-gradient(ellipse at 92% 100%,rgba(255,174,198,.10),transparent 36%),
    linear-gradient(145deg,rgba(48,36,67,.98),rgba(27,22,43,.98));
  box-shadow:0 14px 32px rgba(8,4,18,.28),inset 0 1px rgba(255,255,255,.07);
}
#publicCommunity .community-main-nav button{
  position:relative;
  isolation:isolate;
  overflow:hidden;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:7px;
  min-height:78px;
  padding:9px 6px;
  border:1px solid rgba(255,255,255,.10);
  border-radius:16px;
  background:linear-gradient(160deg,rgba(255,255,255,.075),rgba(255,255,255,.025));
  color:#e6dcef;
  font-size:11px;
  letter-spacing:.01em;
  box-shadow:inset 0 1px rgba(255,255,255,.045);
  transition:transform .18s ease,background .18s ease,border-color .18s ease,box-shadow .18s ease;
}
#publicCommunity .community-main-nav button::after{
  content:"";
  position:absolute;
  z-index:-1;
  inset:auto 18% 0;
  height:3px;
  border-radius:5px 5px 0 0;
  background:var(--nav-accent,#d7c0f7);
  opacity:.0;
  transform:scaleX(.45);
  transition:opacity .18s ease,transform .18s ease;
}
#publicCommunity .community-main-nav button>span:first-child{
  display:grid;
  place-items:center;
  width:34px;
  height:34px;
  border:1px solid color-mix(in srgb,var(--nav-accent,#d7c0f7) 38%,transparent);
  border-radius:12px;
  background:color-mix(in srgb,var(--nav-accent,#d7c0f7) 16%,transparent);
  color:var(--nav-accent,#e2cfff);
  font-size:18px;
  line-height:1;
}
#publicCommunity .community-main-nav button:nth-child(1){--nav-accent:#d7b6ff}
#publicCommunity .community-main-nav button:nth-child(2){--nav-accent:#9fe0c8}
#publicCommunity .community-main-nav button:nth-child(3){--nav-accent:#9ed8f2}
#publicCommunity .community-main-nav button:nth-child(4){--nav-accent:#ffd28f}
#publicCommunity .community-main-nav button:nth-child(5){--nav-accent:#f4a8c7}
#publicCommunity .community-main-nav button:nth-child(6){--nav-accent:#c5b5ff}
#publicCommunity .community-main-nav button:hover{
  transform:translateY(-2px);
  border-color:color-mix(in srgb,var(--nav-accent,#d7c0f7) 55%,transparent);
  background:linear-gradient(160deg,color-mix(in srgb,var(--nav-accent,#d7c0f7) 14%,#302640),rgba(255,255,255,.045));
  box-shadow:0 8px 18px rgba(8,4,18,.2);
  color:#fff;
}
#publicCommunity .community-main-nav button[aria-current="page"]{
  transform:translateY(-2px);
  border-color:color-mix(in srgb,var(--nav-accent,#d7c0f7) 72%,white);
  background:linear-gradient(155deg,color-mix(in srgb,var(--nav-accent,#d7c0f7) 29%,#3b2b50),#30243f);
  color:#fff;
  box-shadow:0 8px 20px color-mix(in srgb,var(--nav-accent,#d7c0f7) 18%,transparent),inset 0 1px rgba(255,255,255,.13);
}
#publicCommunity .community-main-nav button[aria-current="page"]::after{opacity:1;transform:scaleX(1)}
#publicCommunity .community-main-nav button[aria-current="page"]>span:first-child{
  background:var(--nav-accent,#d7c0f7);
  border-color:transparent;
  color:#241a32;
  box-shadow:0 4px 12px color-mix(in srgb,var(--nav-accent,#d7c0f7) 28%,transparent);
}
#publicCommunity .community-main-nav .community-nav-count{
  position:absolute;
  top:6px;
  right:7px;
  min-width:18px;
  height:18px;
  box-shadow:0 2px 8px #09051255;
}
@media(max-width:600px){
  #publicCommunity .community-main-nav{gap:7px;padding:9px;border-radius:19px}
  #publicCommunity .community-main-nav button{min-height:72px;gap:5px;padding:7px 3px;font-size:10px;border-radius:14px}
  #publicCommunity .community-main-nav button>span:first-child{width:31px;height:31px;border-radius:11px;font-size:17px}
}
@media(max-width:360px){
  #publicCommunity .community-main-nav button{min-height:66px;font-size:9px}
}
@media(prefers-reduced-motion:reduce){
  #publicCommunity .community-main-nav button,
  #publicCommunity .community-main-nav button::after{transition:none}
}
\n@media(prefers-reduced-motion:reduce){#publicCommunity *{scroll-behavior:auto!important;transition:none!important}}\n`;


  /* Repair the Public Tambayan hero and section navigation layout. */
  const communityHeaderFix = document.createElement("style");
  communityHeaderFix.textContent = `
    #publicCommunity .community-main-nav {order:0!important}
    #publicCommunity .community-shell-head.community-hero {
      display:grid!important;grid-template-columns:minmax(230px,.72fr) minmax(0,1.55fr)!important;
      align-items:center!important;gap:clamp(18px,3vw,34px)!important;
      min-height:0!important;padding:clamp(20px,3vw,34px)!important;
    }
    #publicCommunity .community-hero-main{position:relative!important;z-index:2!important;display:grid!important;gap:18px!important;min-width:0!important}
    #publicCommunity .community-identity-card {
      position:relative!important;z-index:2!important;display:flex!important;flex-direction:column!important;
      align-items:center!important;justify-content:center!important;gap:12px!important;min-width:0!important;
      padding:22px 18px!important;border:1px solid rgba(229,207,255,.24)!important;border-radius:21px!important;
      background:linear-gradient(155deg,rgba(255,255,255,.13),rgba(255,255,255,.055))!important;
      box-shadow:inset 0 1px rgba(255,255,255,.12),0 12px 26px rgba(8,4,18,.16)!important;text-align:center!important;
      backdrop-filter:blur(12px)!important;
    }
    #publicCommunity .community-identity-avatar {
      display:grid!important;place-items:center!important;width:104px!important;height:104px!important;flex:0 0 104px!important;
      overflow:hidden!important;border:3px solid rgba(224,196,255,.85)!important;border-radius:50%!important;
      background:linear-gradient(145deg,#594276,#302344)!important;color:#fff!important;font-size:40px!important;
      box-shadow:0 0 0 6px rgba(210,174,255,.10),0 10px 24px rgba(8,4,18,.25)!important;
    }
    #publicCommunity .community-identity-avatar img{width:100%!important;height:100%!important;object-fit:cover!important;display:block!important}
    #publicCommunity .community-identity-avatar>.community-avatar{display:grid!important;place-items:center!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;overflow:hidden!important;box-sizing:border-box!important}
    #publicCommunity .community-identity-avatar>.community-avatar img{display:block!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;object-fit:cover!important;border:0!important;border-radius:50%!important}
    #publicCommunity .community-identity-copy{display:grid!important;gap:5px!important;min-width:0!important}
    #publicCommunity .community-identity-label{color:#d9c4f5!important;font-size:9px!important;font-weight:900!important;letter-spacing:.13em!important}
    #publicCommunity .community-identity-copy strong{color:#fff!important;font-size:19px!important;line-height:1.25!important;overflow-wrap:anywhere!important}
    #publicCommunity .community-identity-copy small{color:#d8cce7!important;font-size:10px!important;line-height:1.45!important}
    #publicCommunity #communityHeroProfileAction{margin:2px 0 0!important;padding:9px 14px!important;border:1px solid #ffffff28!important;border-radius:99px!important;background:#ffffff12!important;color:#fff!important;font-size:10px!important;font-weight:850!important}
    #publicCommunity .community-shell-head.community-hero {
      position:relative!important; display:grid!important;
      grid-template-columns:minmax(230px,.72fr) minmax(0,1.55fr)!important;
      align-items:center!important; gap:clamp(18px,3vw,34px)!important;
      min-height:0!important; padding:clamp(20px,3vw,34px)!important;
      overflow:hidden!important; border-radius:24px!important;
      background:radial-gradient(ellipse at 82% 15%,rgba(199,157,255,.22),transparent 36%),
        linear-gradient(120deg,#302344 0%,#211a35 58%,#342346 100%)!important;
    }
    #publicCommunity .community-hero-copy {position:relative!important;z-index:2!important;flex:1 1 520px!important;min-width:0!important}
    #publicCommunity .community-hero-kicker {display:flex!important;align-items:center!important;gap:10px!important;margin:0 0 12px!important;line-height:1.5!important;letter-spacing:.13em!important}
    #publicCommunity .community-hero-kicker span {display:inline-block!important;flex:0 0 7px!important;width:7px!important;height:7px!important;border-radius:50%!important}
    #publicCommunity .community-hero h2 {margin:0!important;font-size:clamp(30px,4.4vw,46px)!important;line-height:1.08!important}
    #publicCommunity .community-hero-subtitle {max-width:560px!important;margin:12px 0 17px!important;line-height:1.65!important}
    #publicCommunity .community-hero-tags {display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px!important}
    #publicCommunity .community-hero-tags span {display:inline-flex!important;align-items:center!important;gap:5px!important;padding:7px 11px!important;border:1px solid #ffffff20!important;border-radius:99px!important;background:#ffffff0b!important;line-height:1.35!important;white-space:nowrap!important}
    #publicCommunity .community-header-tools {position:relative!important;z-index:2!important;display:flex!important;align-items:center!important;justify-content:flex-end!important;flex:0 0 auto!important}
    #publicCommunity .community-member-stat {display:flex!important;align-items:center!important;justify-content:center!important;gap:9px!important;min-width:0!important;padding:13px 16px!important;border:1px solid #ffffff24!important;border-radius:16px!important;background:#ffffff0d!important}
    #publicCommunity .community-member-stat strong {display:inline-block!important;flex:0 0 auto!important;font-size:25px!important;line-height:1!important}
    #publicCommunity .community-member-stat span {display:inline-block!important;max-width:130px!important;font-size:11px!important;line-height:1.4!important}
    #publicCommunity .community-hero-orbit {pointer-events:none!important}
    #publicCommunity .community-hero-spark {z-index:1!important;pointer-events:none!important}
    #publicCommunity .community-main-nav {position:relative!important;display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:9px!important;padding:10px!important;margin:0 0 18px!important;border:1px solid rgba(218,194,246,.18)!important;border-radius:19px!important;background:rgba(31,24,47,.96)!important;box-shadow:0 12px 28px #09051235!important}
    #publicCommunity .community-main-nav button {position:relative!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:7px!important;min-width:0!important;min-height:78px!important;margin:0!important;padding:9px 5px!important;border:1px solid #ffffff18!important;border-radius:15px!important;background:#ffffff08!important;color:#eee5f8!important;font-size:11px!important;font-weight:800!important;line-height:1.25!important;text-align:center!important;white-space:normal!important}
    #publicCommunity .community-main-nav button>span:first-child {display:grid!important;place-items:center!important;width:34px!important;height:34px!important;margin:0!important;border-radius:11px!important;background:#ffffff12!important;font-size:19px!important;line-height:1!important}
    #publicCommunity .community-main-nav button[aria-current="page"] {background:linear-gradient(145deg,#49365f,#342544)!important;border-color:#c6a5ff88!important;color:#fff!important;box-shadow:0 5px 16px #09051245!important}
    #publicCommunity .community-main-nav button[aria-current="page"]>span:first-child {background:#c6a5ff!important;color:#241a32!important}
    #publicCommunity .community-main-nav .community-nav-count {position:absolute!important;top:5px!important;right:6px!important;display:inline-grid!important;place-items:center!important;min-width:18px!important;height:18px!important;padding:0 5px!important;border-radius:20px!important;background:#ed5c8b!important;color:#fff!important;font-size:10px!important}
    @media(max-width:900px) {
      #publicCommunity .community-shell-head.community-hero{grid-template-columns:minmax(190px,.72fr) minmax(0,1.4fr)!important}
      #publicCommunity .community-main-nav {grid-template-columns:repeat(3,minmax(0,1fr))!important}
      #publicCommunity .community-shell-head.community-hero {gap:16px!important}
    }
    @media(max-width:600px) {
      #publicCommunity .community-shell-head.community-hero {display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:13px!important}
      #publicCommunity .community-hero-main{gap:12px!important}
      #publicCommunity .community-identity-card{display:grid!important;grid-template-columns:68px minmax(0,1fr)!important;grid-template-rows:auto auto;justify-items:start!important;align-items:center!important;gap:5px 12px!important;padding:13px!important;text-align:left!important}
      #publicCommunity .community-identity-avatar{grid-row:1/3;width:72px!important;height:72px!important;flex-basis:72px!important;font-size:32px!important}
      #publicCommunity .community-identity-copy{align-self:end!important}
      #publicCommunity .community-identity-copy strong{font-size:15px!important}
      #publicCommunity .community-identity-copy small{font-size:9px!important}
      #publicCommunity #communityHeroProfileAction{grid-column:2!important;justify-self:start!important;margin:2px 0 0!important;padding:6px 10px!important;font-size:9px!important}
      #publicCommunity .community-shell-head.community-hero {display:grid!important;grid-template-columns:minmax(0,1fr)!important;align-items:stretch!important;gap:14px!important;min-height:0!important;padding:22px 18px!important;margin-bottom:13px!important}
      #publicCommunity .community-hero-copy {flex:1 1 auto!important;width:100%!important}
      #publicCommunity .community-hero-kicker {font-size:9px!important;letter-spacing:.11em!important}
      #publicCommunity .community-hero h2 {font-size:31px!important}
      #publicCommunity .community-hero-subtitle {font-size:12px!important;margin:9px 0 13px!important}
      #publicCommunity .community-hero-tags {gap:6px!important}
      #publicCommunity .community-hero-tags span {font-size:9px!important;padding:6px 8px!important}
      #publicCommunity .community-header-tools {justify-content:flex-start!important;margin:0!important}
      #publicCommunity .community-member-stat {justify-content:flex-start!important;gap:9px!important;padding:9px 12px!important}
      #publicCommunity .community-member-stat strong {font-size:20px!important}
      #publicCommunity .community-member-stat span {max-width:none!important;font-size:10px!important}
      #publicCommunity .community-hero-spark {display:none!important}
      #publicCommunity .community-main-nav {grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:7px!important;padding:8px!important;margin-bottom:13px!important}
      #publicCommunity .community-main-nav button {min-height:68px!important;gap:5px!important;padding:7px 3px!important;font-size:10px!important}
      #publicCommunity .community-main-nav button>span:first-child {width:30px!important;height:30px!important;font-size:17px!important}
    }
    @media(max-width:360px) {
      #publicCommunity .community-main-nav {gap:5px!important;padding:6px!important}
      #publicCommunity .community-main-nav button {min-height:64px!important;font-size:9px!important}
    }
  `;
  document.head.appendChild(communityHeaderFix);

  document.head.appendChild(redesignStyle);

  const communityHighlightsStyle = document.createElement("style");
  communityHighlightsStyle.textContent = String.raw`
    #publicCommunity .community-highlights{margin:0 0 22px;padding:18px;border:1px solid rgba(208,180,244,.2);border-radius:20px;background:linear-gradient(145deg,#282039,#211a31);box-shadow:0 12px 28px #09051224}
    #publicCommunity .community-highlights-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 13px}
    #publicCommunity .community-highlights-heading h3{margin:3px 0 0;color:#fff;font-size:clamp(18px,2.5vw,23px)}
    #publicCommunity .community-highlights-heading>span{color:#bfa8d9;font-size:9px;font-weight:850;letter-spacing:.08em}
    #publicCommunity .community-highlight-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
    #publicCommunity .community-highlight-card{display:flex;flex-direction:column;align-items:flex-start;min-width:0;min-height:184px;padding:15px;border:1px solid #ffffff18;border-radius:16px;background:#ffffff08}
    #publicCommunity .community-highlight-icon{display:grid;place-items:center;width:36px;height:36px;margin-bottom:10px;border-radius:12px;background:#ffffff12;font-size:19px}
    #publicCommunity .community-highlight-label{margin:0 0 7px;color:#cdb8e8;font-size:9px;font-weight:900;letter-spacing:.09em}
    #publicCommunity .community-highlight-card>strong{display:block;color:#fff;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
    #publicCommunity .community-highlight-card>p:not(.community-highlight-label){margin:6px 0 0;color:#cbbfda;font-size:11px;line-height:1.5}
    #publicCommunity .community-highlight-card button{margin:auto 0 0;padding:9px 11px;border:1px solid #d3b4ff55;border-radius:11px;background:#c6a5ff18;color:#f5eaff;font-size:10px;font-weight:850}
    #publicCommunity .community-highlight-card button:disabled{opacity:.45;cursor:not-allowed}
    #publicCommunity .community-highlight-topic{background:linear-gradient(145deg,#453253,#2d243d)}
    #publicCommunity .community-highlight-spotlight{background:linear-gradient(145deg,#283d48,#202d3a)}
    #publicCommunity .community-highlight-meme{background:linear-gradient(145deg,#473044,#302239)}
    #publicCommunity .community-post.bt-community-spotlight{outline:2px solid #d6b4ff;outline-offset:4px;animation:btCommunitySpotlight 1.8s ease}
    @keyframes btCommunitySpotlight{0%,100%{box-shadow:0 0 0 0 #d6b4ff00}35%{box-shadow:0 0 0 8px #d6b4ff35}}
    @media(max-width:700px){#publicCommunity .community-highlights{padding:14px;margin-bottom:17px}#publicCommunity .community-highlight-grid{grid-template-columns:1fr;gap:9px}#publicCommunity .community-highlight-card{min-height:0;padding:13px}#publicCommunity .community-highlight-card button{margin-top:12px}#publicCommunity .community-highlights-heading>span{font-size:8px}}
  `;

  communityHighlightsStyle.textContent += String.raw`
    /* Compact highlight tiles, sized like the Public Tambayan section shortcuts. */
    #publicCommunity .community-highlights{padding:14px;margin:0 0 16px;border-radius:18px}
    #publicCommunity .community-highlights-heading{margin-bottom:10px}
    #publicCommunity .community-highlights-heading h3{font-size:18px}
    #publicCommunity .community-highlight-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
    #publicCommunity .community-highlight-card{min-height:145px;padding:11px;border-radius:14px}
    #publicCommunity .community-highlight-icon{width:29px;height:29px;margin-bottom:7px;border-radius:9px;font-size:16px}
    #publicCommunity .community-highlight-label{font-size:8px;margin-bottom:5px;letter-spacing:.06em}
    #publicCommunity .community-highlight-card>strong{font-size:11px;line-height:1.4}
    #publicCommunity .community-highlight-card>p:not(.community-highlight-label){font-size:10px;line-height:1.4;margin-top:5px}
    #publicCommunity .community-highlight-card button{padding:7px 8px;margin-top:9px;font-size:9px;border-radius:9px}
    @media(max-width:700px){
      #publicCommunity .community-highlights{padding:12px;margin-bottom:14px}
      #publicCommunity .community-highlight-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      #publicCommunity .community-highlight-card{min-height:132px;padding:10px}
      #publicCommunity .community-highlight-card button{margin-top:auto}
    }
    #publicCommunity .community-highlight-goodvibes{background:linear-gradient(145deg,#35433f,#25352f)}
    #publicCommunity .bt-goodvibes-panel{margin:0 0 16px;padding:16px;border:1px solid #a9d8bd38;border-radius:17px;background:linear-gradient(145deg,#1e302b,#202637);color:#f4fff8}
    #publicCommunity .bt-goodvibes-panel{position:relative;overflow:hidden}
    #publicCommunity .bt-goodvibes-panel:before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 82% 12%,#b8eac31c,transparent 30%),radial-gradient(circle at 10% 90%,#b6d8ff0d,transparent 35%)}
    #publicCommunity .bt-goodvibes-head{position:relative;min-height:132px;align-items:center}
    #publicCommunity .bt-goodvibes-intro{position:relative;z-index:2;max-width:390px}
    #publicCommunity .bt-goodvibes-head h3{font-size:22px;letter-spacing:-.03em}
    #publicCommunity .bt-goodvibes-scene{position:relative;flex:0 0 142px;height:132px;margin:-4px 4px -2px auto}
    #publicCommunity .bt-goodvibes-jar-art{position:absolute;left:43px;top:28px;width:61px;height:76px;border:2px solid #c8ead4b8;border-radius:15px 15px 19px 19px;background:linear-gradient(110deg,#ffffff35 0 16%,#bce8c82b 17% 76%,#ffffff18 77%);box-shadow:inset -7px 0 12px #d6ffe326,0 8px 20px #08150f66;transform-origin:50% 88%;animation:btJarFloat 3.8s ease-in-out infinite}
    #publicCommunity .bt-goodvibes-jar-art:before{content:"";position:absolute;left:10px;right:10px;top:-9px;height:10px;border:2px solid #c8ead4b8;border-radius:5px;background:#9bc9aa}
    #publicCommunity .bt-goodvibes-jar-art:after{content:"";position:absolute;left:8px;right:8px;bottom:10px;height:22px;border-radius:8px;background:repeating-linear-gradient(135deg,#f9f0b7 0 7px,#e4c9a0 7px 14px);opacity:.88}
    #publicCommunity .bt-goodvibes-jar-art i{position:absolute;z-index:2;left:14px;top:15px;width:8px;height:39px;border-radius:8px;background:#ffffff48;transform:rotate(8deg)}
    #publicCommunity .bt-goodvibes-jar-art b{position:absolute;z-index:3;left:23px;top:22px;color:#effff3;font-size:21px;text-shadow:0 2px 5px #163b2a}
    #publicCommunity .bt-goodvibes-slip{position:absolute;z-index:3;display:grid;place-items:center;width:23px;height:19px;border-radius:4px;background:#f4e9b8;color:#526c55;font-size:14px;box-shadow:0 3px 8px #09140f55}
    #publicCommunity .bt-goodvibes-slip.slip-one{left:25px;top:61px;transform:rotate(-17deg);animation:btSlipFloat 3.2s ease-in-out infinite}
    #publicCommunity .bt-goodvibes-slip.slip-two{right:12px;top:46px;background:#f1cbd0;transform:rotate(15deg);animation:btSlipFloat 3.7s ease-in-out infinite reverse}
    #publicCommunity .bt-goodvibes-spark{position:absolute;color:#e5f7c5;text-shadow:0 0 10px #d9ffc5a0;animation:btSparkle 2.2s ease-in-out infinite}
    #publicCommunity .bt-goodvibes-spark.spark-one{left:21px;top:22px;font-size:20px}
    #publicCommunity .bt-goodvibes-spark.spark-two{right:13px;top:15px;font-size:17px;animation-delay:.8s}
    #publicCommunity .bt-goodvibes-scene-caption{position:absolute;bottom:0;left:0;right:0;text-align:center;color:#b8d9c3;font-size:8px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}
    #publicCommunity .bt-goodvibes-panel.bt-jar-opening .bt-goodvibes-jar-art{animation:btJarOpen .85s cubic-bezier(.2,.8,.2,1) both}
    #publicCommunity .bt-goodvibes-note{animation:btNoteArrive .45s both;animation-delay:calc(var(--note-index,0)*55ms)}
    #publicCommunity .bt-goodvibes-note:before{content:"✦";float:right;margin:-3px -2px 0 6px;color:#c6e8b6;font-size:12px;opacity:.8}
    #publicCommunity .bt-goodvibes-form{position:relative;z-index:1}
    #publicCommunity .bt-goodvibes-wall{position:relative;z-index:1}
    @keyframes btJarFloat{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-5px) rotate(1deg)}}
    @keyframes btJarOpen{0%{transform:rotate(0) scale(1)}28%{transform:rotate(-8deg) scale(1.04)}55%{transform:rotate(7deg) scale(1.06)}100%{transform:rotate(0) scale(1)}}
    @keyframes btSlipFloat{0%,100%{translate:0 0}50%{translate:0 -6px}}
    @keyframes btSparkle{0%,100%{opacity:.35;scale:.8}50%{opacity:1;scale:1.18}}
    @keyframes btNoteArrive{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
    @media(max-width:520px){#publicCommunity .bt-goodvibes-head{min-height:112px}#publicCommunity .bt-goodvibes-scene{flex-basis:104px;height:112px;margin-right:-2px}#publicCommunity .bt-goodvibes-jar-art{left:28px;top:25px;scale:.88}#publicCommunity .bt-goodvibes-slip.slip-one{left:9px}#publicCommunity .bt-goodvibes-slip.slip-two{right:0}#publicCommunity .bt-goodvibes-intro{max-width:calc(100% - 100px)}#publicCommunity .bt-goodvibes-head h3{font-size:18px}}
    @media(max-width:380px){#publicCommunity .bt-goodvibes-head{align-items:flex-start}#publicCommunity .bt-goodvibes-scene{flex-basis:88px;height:100px}#publicCommunity .bt-goodvibes-jar-art{left:20px;scale:.78}}
    @media(prefers-reduced-motion:reduce){#publicCommunity .bt-goodvibes-jar-art,#publicCommunity .bt-goodvibes-slip,#publicCommunity .bt-goodvibes-spark,#publicCommunity .bt-goodvibes-note{animation:none!important}}
    #publicCommunity .bt-goodvibes-panel[hidden]{display:none!important}
    #publicCommunity .bt-goodvibes-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
    #publicCommunity .bt-goodvibes-head h3{margin:2px 0 5px;color:#fff;font-size:19px}
    #publicCommunity .bt-goodvibes-head p:not(.eyebrow){max-width:560px;margin:0;color:#c7d8cf;font-size:11px;line-height:1.5}
    #publicCommunity .bt-goodvibes-head .eyebrow{margin:0;color:#a8d7b9;font-size:8px;font-weight:900;letter-spacing:.1em}
    #publicCommunity .bt-goodvibes-form{margin:13px 0;padding:12px;border:1px solid #b7dfc52b;border-radius:13px;background:#ffffff08}
    #publicCommunity .bt-goodvibes-form>label{display:block;margin-bottom:6px;color:#e9fff0;font-size:11px;font-weight:850}
    #publicCommunity .bt-goodvibes-form textarea{display:block;width:100%;min-height:72px;box-sizing:border-box;padding:10px;border:1px solid #ffffff24;border-radius:10px;background:#121d1a;color:#fff;font:inherit;font-size:12px;resize:vertical}
    #publicCommunity .bt-goodvibes-form-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:9px}
    #publicCommunity .bt-goodvibes-form-foot label{display:flex;align-items:center;gap:6px;color:#c9d9cf;font-size:10px}
    #publicCommunity .bt-goodvibes-form-foot button{margin:0;padding:8px 11px;border:0;border-radius:9px;background:#bce8c8;color:#173023;font-size:10px;font-weight:900}
    #publicCommunity .bt-goodvibes-status{min-height:14px;margin:7px 0 0;color:#c8f1d2;font-size:10px}
    #publicCommunity .bt-goodvibes-wall-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:10px 0;color:#effff3;font-size:11px}
    #publicCommunity .bt-goodvibes-wall-head button{margin:0;padding:6px 8px;font-size:9px}
    #publicCommunity .bt-goodvibes-wall{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    #publicCommunity .bt-goodvibes-note{min-width:0;padding:11px;border:1px solid #c1e6ce25;border-radius:12px;background:linear-gradient(145deg,#30483d,#28382f)}
    #publicCommunity .bt-goodvibes-note p{margin:0 0 9px;color:#f1fff4;font-size:12px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
    #publicCommunity .bt-goodvibes-note small{color:#bdd4c4;font-size:9px}
    #publicCommunity .bt-goodvibes-empty{grid-column:1/-1;padding:14px;border:1px dashed #c1e6ce35;border-radius:11px;color:#c9d9cf;text-align:center;font-size:11px;line-height:1.5}
    @media(max-width:520px){#publicCommunity .bt-goodvibes-panel{padding:12px}#publicCommunity .bt-goodvibes-wall{grid-template-columns:1fr}#publicCommunity .bt-goodvibes-head h3{font-size:17px}}
    @media(max-width:380px){
      #publicCommunity .community-highlight-grid{gap:7px}
      #publicCommunity .community-highlight-card{min-height:138px;padding:9px}
      #publicCommunity .community-highlight-card>strong{font-size:10px}
      #publicCommunity .community-highlight-card>p:not(.community-highlight-label){font-size:9px}
    }
  `;
  document.head.appendChild(communityHighlightsStyle);
  const campfireStyle=document.createElement("style");
  campfireStyle.textContent="#publicCommunity .community-campfire{position:relative;isolation:isolate;overflow:hidden;margin:0 0 18px;padding:clamp(16px,3vw,28px);border:1px solid #e8b77b77;border-radius:24px;background:radial-gradient(ellipse at 50% 90%,#ef8b3933,transparent 40%),linear-gradient(160deg,#1c2635,#202637 55%,#352535);box-shadow:0 18px 42px #08081255,inset 0 1px #fff2;color:#fff4e7}#publicCommunity .community-campfire[hidden]{display:none!important}#publicCommunity .campfire-kicker{margin:0 0 7px;color:#f2bd83;font-size:10px;font-weight:900;letter-spacing:.2em}#publicCommunity .campfire-heading h3{margin:0;color:#fff1d8;font-family:Georgia,serif;font-size:clamp(27px,5vw,42px)}#publicCommunity .campfire-heading p{max-width:560px;color:#dfd2c6;font-size:13px;line-height:1.65}#publicCommunity .campfire-scene{position:relative;height:clamp(180px,28vw,250px);margin:14px -4px 8px;overflow:hidden;border-radius:18px;background:linear-gradient(180deg,#e5a575,#9a6c68 45%,#333449);box-shadow:inset 0 -45px 55px #151b2caa}#publicCommunity .campfire-hill{position:absolute;bottom:22%;width:70%;height:55%;border-radius:50% 50% 0 0;background:linear-gradient(145deg,#66505a,#303449)}#publicCommunity .campfire-hill.one{left:-14%;transform:rotate(7deg)}#publicCommunity .campfire-hill.two{right:-18%;height:65%;background:linear-gradient(145deg,#87605c,#3b3b50);transform:rotate(-9deg)}#publicCommunity .campfire-stars{position:absolute;inset:0;background-image:radial-gradient(#ffe4bd 1px,transparent 2px),radial-gradient(#fff1d8 1px,transparent 2px);background-size:83px 69px,127px 91px;opacity:.6;animation:campfire-sparkle 5s ease-in-out infinite alternate}#publicCommunity .campfire-ground{position:absolute;bottom:0;left:0;right:0;height:32%;background:linear-gradient(#3d3540,#171e2c);clip-path:polygon(0 25%,18% 8%,38% 28%,58% 10%,78% 24%,100% 6%,100% 100%,0 100%)}#publicCommunity .campfire-log{position:absolute;z-index:3;left:50%;bottom:17%;width:104px;height:13px;border-radius:99px;background:linear-gradient(#80523a,#3b2828);transform:translateX(-50%) rotate(13deg)}#publicCommunity .campfire-log.two{transform:translateX(-50%) rotate(-13deg);background:linear-gradient(#9b6743,#4b302b)}#publicCommunity .campfire-flame-wrap{position:absolute;z-index:4;left:50%;bottom:21%;width:88px;height:105px;transform:translateX(-50%);filter:drop-shadow(0 0 18px #ff8c37aa)}#publicCommunity .campfire-flame{position:absolute;bottom:0;left:50%;width:54px;height:84px;border-radius:55% 45% 48% 52%/70% 68% 32% 30%;background:linear-gradient(#fff2b2,#ffc15d 35%,#f16b32 78%,#a93331);transform:translateX(-50%) rotate(4deg);transform-origin:50% 100%;animation:campfire-dance 1.15s ease-in-out infinite alternate}#publicCommunity .campfire-flame:before{content:\"\";position:absolute;left:11px;bottom:0;width:31px;height:54px;border-radius:55% 45% 48% 52%;background:linear-gradient(#fff9d4,#ffd36d 55%,#ff8b3d)}#publicCommunity .campfire-embers{position:absolute;z-index:5;left:50%;bottom:37%;width:130px;height:120px;transform:translateX(-50%);background:radial-gradient(circle at 20% 75%,#ffd58b 1px,transparent 3px),radial-gradient(circle at 72% 62%,#ffb76b 1px,transparent 3px),radial-gradient(circle at 46% 22%,#fff0bd 1px,transparent 3px);animation:campfire-embers 3s linear infinite}#publicCommunity .campfire-person{position:absolute;z-index:2;bottom:15%;width:42px;height:80px;animation:campfire-sway 3.8s ease-in-out infinite;transform-origin:50% 100%}#publicCommunity .campfire-person:before{content:\"\";position:absolute;top:0;left:10px;width:24px;height:27px;border-radius:48% 52% 46% 50%;background:linear-gradient(145deg,#f8d3ae,#b77d67)}#publicCommunity .campfire-person:after{content:\"\";position:absolute;top:25px;left:4px;width:36px;height:49px;border-radius:17px 17px 8px 8px;background:linear-gradient(110deg,#6c9a91,#315b5a)}#publicCommunity .campfire-person.p1{left:18%;animation-delay:-.8s;transform:scale(.9)}#publicCommunity .campfire-person.p2{left:32%;bottom:12%;animation-delay:-1.7s;transform:scale(1.06)}#publicCommunity .campfire-person.p3{right:30%;bottom:12%;animation-delay:-2.4s;transform:scale(1.02)}#publicCommunity .campfire-person.p4{right:15%;animation-delay:-.4s;transform:scale(.86)}#publicCommunity .campfire-person.p2:after{background:linear-gradient(110deg,#b88c9e,#75516f)}#publicCommunity .campfire-person.p3:after{background:linear-gradient(110deg,#d6a16d,#8d594b)}#publicCommunity .campfire-person.p4:after{background:linear-gradient(110deg,#8b9ab5,#46536e)}#publicCommunity .campfire-support-line{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}#publicCommunity .campfire-support-line span{padding:7px 10px;border:1px solid #f2c58b40;border-radius:99px;background:#1a172455;color:#f5d7b3;font-size:10px}#publicCommunity .campfire-invite{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:12px;padding:13px 15px;border:1px solid #f4c58a45;border-radius:15px;background:#17192588}#publicCommunity .campfire-invite strong{color:#ffe6c6;font-size:13px}#publicCommunity .campfire-invite small{display:block;margin-top:4px;color:#cbbcb5;font-size:10px}#publicCommunity .campfire-invite button{background:linear-gradient(135deg,#f5c27f,#e99757);color:#39251e}#publicCommunity .campfire-safety{margin:12px 0 0;color:#c8b9b5;font-size:10px;line-height:1.6}#publicCommunity .campfire-post{border-color:#c58a5b!important;background:linear-gradient(145deg,#3a302f,#282b38 70%,#242c38)!important}#publicCommunity .campfire-post .community-kind{background:#e9a86b22;color:#ffd5a0}#publicCommunity .campfire-post-type{display:inline-block;margin:0 0 8px;padding:5px 9px;border:1px solid #efbd8155;border-radius:99px;color:#ffd6aa;font-size:10px}#publicCommunity .campfire-quick-reactions{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}#publicCommunity .campfire-quick-reactions button{padding:7px 10px;border:1px solid #efbd8144;border-radius:99px;background:#efbd8114;color:#ffe4c4;font-size:10px}#publicCommunity .campfire-quick-reactions button.selected{background:#efbd8140;border-color:#ffd19a}@keyframes campfire-dance{from{transform:translateX(-50%) scale(.94) rotate(-4deg)}to{transform:translateX(-50%) scale(1.06) rotate(5deg)}}@keyframes campfire-embers{0%{opacity:.2;transform:translate(-50%,10px)}50%{opacity:.9}100%{opacity:0;transform:translate(-50%,-38px)}}@keyframes campfire-sway{0%,100%{margin-bottom:0}50%{margin-bottom:3px}}@keyframes campfire-sparkle{from{opacity:.3}to{opacity:.7}}@media(prefers-reduced-motion:reduce){#publicCommunity .campfire-flame,#publicCommunity .campfire-embers,#publicCommunity .campfire-person,#publicCommunity .campfire-stars{animation:none!important}}@media(max-width:520px){#publicCommunity .community-campfire{padding:14px;border-radius:18px}#publicCommunity .campfire-scene{height:190px}#publicCommunity .campfire-person{transform:scale(.72)}#publicCommunity .campfire-support-line span{font-size:9px}}";
  document.head.appendChild(campfireStyle);

  campfireStyle.textContent += "#publicCommunity .community-members-panel #communityDirectory{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:12px;margin-top:16px}#publicCommunity .community-member-card{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:12px;min-width:0;padding:15px;border:1px solid #c5a7e533;border-radius:19px;background:radial-gradient(ellipse at 12% 0%,#c8a5f51c,transparent 55%),linear-gradient(145deg,#29243a,#202638 72%,#28293a);box-shadow:0 9px 24px #0b0a1740;overflow:hidden;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}#publicCommunity .community-member-card:before{content:'';position:absolute;top:0;left:16px;right:16px;height:1px;background:linear-gradient(90deg,transparent,#f1d7ff88,transparent)}#publicCommunity .community-member-card:hover{transform:translateY(-2px);border-color:#d7b7ff77;box-shadow:0 14px 28px #0b0a1755}#publicCommunity .community-member-card .community-member-open{display:flex;align-items:center;gap:12px;width:100%;min-width:0;padding:2px 0;background:transparent;border:0;color:#fff;text-align:left}#publicCommunity .community-member-avatar-wrap{display:grid;place-items:center;flex:0 0 54px;width:54px;height:54px;border-radius:18px;background:linear-gradient(145deg,#f3d8ff33,#a98de933);border:1px solid #e2c7ff66;box-shadow:inset 0 1px #fff3,0 5px 14px #0b0a1733;overflow:hidden}#publicCommunity .community-member-avatar-wrap>*{max-width:100%;max-height:100%}#publicCommunity .community-member-card .community-member-name{display:block;min-width:0;color:#fff1ff;font-size:14px;font-weight:850;overflow-wrap:anywhere}#publicCommunity .community-member-card .community-member-sub{display:block;margin-top:4px;color:#c7bdd8;font-size:10px;font-weight:500}#publicCommunity .community-member-card .community-member-visit{display:flex;align-items:center;justify-content:space-between;width:100%;padding:9px 11px;border:1px solid #d4b2f044;border-radius:11px;background:#b993e51a;color:#ead8ff;font-size:11px;font-weight:800}#publicCommunity .community-member-card .community-member-visit:hover{background:#b993e533;border-color:#d4b2f088}@media(prefers-reduced-motion:reduce){#publicCommunity .community-member-card{transition:none}}@media(max-width:520px){#publicCommunity .community-members-panel #communityDirectory{grid-template-columns:1fr;gap:9px}#publicCommunity .community-member-card{padding:12px;border-radius:16px}}";


  campfireStyle.textContent += "#publicCommunity #communityFeed{gap:22px;padding:12px 0 24px}#publicCommunity .community-post:not(.campfire-post){position:relative;border:1px solid #cbb1ed55!important;border-radius:22px!important;background:radial-gradient(ellipse at 8% 0%,#c8a5f51c,transparent 42%),radial-gradient(ellipse at 100% 100%,#8ab4d20d,transparent 42%),linear-gradient(145deg,#29263b 0%,#222638 58%,#25283a 100%)!important;box-shadow:0 12px 28px #09091455,inset 0 1px #ffffff12!important;transition:transform .22s ease,border-color .22s ease,box-shadow .22s ease}#publicCommunity .community-post:not(.campfire-post):hover{transform:translateY(-2px);border-color:#d8b9ff88!important;box-shadow:0 16px 34px #09091466,inset 0 1px #ffffff18!important}#publicCommunity .community-post-author-open{display:flex;align-items:center;gap:11px;width:100%;min-width:0;padding:0!important;margin:0!important;border:0!important;border-radius:14px!important;background:transparent!important;color:#fff!important;text-align:left}#publicCommunity .community-post-author-open>span:last-child{display:grid;gap:4px;min-width:0}#publicCommunity .community-post-author-open b{color:#fff2ff;font-size:13px;font-weight:850;overflow-wrap:anywhere}#publicCommunity .community-post-author-open small{color:#c7bfd8!important;font-size:10px!important;letter-spacing:.01em}#publicCommunity .community-post .community-author>.community-avatar{width:44px;height:44px;flex:0 0 44px;border:1px solid #e4caff77;background:linear-gradient(145deg,#d8b5ff35,#8b7bc233);box-shadow:0 5px 14px #08081255,inset 0 1px #fff3;font-size:23px}#publicCommunity .community-post .community-author>.community-avatar img{width:100%;height:100%;object-fit:cover}#publicCommunity .community-post:not(.campfire-post) .community-kind{padding:5px 10px;border:1px solid #c8a8ef44;border-radius:99px;background:#b994e51c;color:#e4d2ff;font-size:9px;font-weight:900;letter-spacing:.09em}#publicCommunity .community-post:not(.campfire-post) .community-post-content{padding:13px 0 16px!important;color:#f4effb;font-size:14px;line-height:1.8;letter-spacing:.005em}#publicCommunity .community-post:not(.campfire-post) .community-post-images{gap:9px;margin:8px 0 14px}#publicCommunity .community-post:not(.campfire-post) .community-post-images img{border:1px solid #ffffff20;box-shadow:0 8px 20px #08081255}#publicCommunity .community-post:not(.campfire-post) .community-actions{gap:8px;padding-top:12px;border-top:1px solid #ffffff17}#publicCommunity .community-post:not(.campfire-post) .community-actions button{min-height:36px;padding:8px 11px;border:1px solid #d3b5f044;border-radius:11px;background:#b993e51a;color:#f0e4ff;font-size:11px}#publicCommunity .community-post:not(.campfire-post) .community-actions button:hover{background:#b993e533;border-color:#d3b5f088}#publicCommunity .community-post .community-actions .community-muted{color:#d0c5df;font-size:11px;line-height:1.8}#publicCommunity .community-post:not(.campfire-post) .community-reaction-picker{background:#171626;border-color:#b994e566}#publicCommunity .community-post .community-comments{margin-top:14px!important;padding:10px 13px;border:1px solid #ffffff16;border-radius:15px;background:#11142155}#publicCommunity .community-post .community-comments>.community-muted{margin:0;color:#bcb4ca;font-size:11px}#publicCommunity .community-post .community-comment{border-top:1px solid #ffffff12;padding:11px 0;color:#eee8f6;font-size:12px;line-height:1.6}#publicCommunity .community-post .community-comment:first-child{border-top:0}#publicCommunity .community-post .community-comment small{color:#aaa2bc;font-size:10px}#publicCommunity .community-post .community-comment-author{padding:0;margin:0 5px 0 0;background:transparent;color:#e5d1ff;font-size:11px;font-weight:850}#publicCommunity .community-post .community-comment-form{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px!important;padding:10px;border:1px solid #c8a8ef33;border-radius:14px;background:#17182788}#publicCommunity .community-post .community-comment-form input[name=comment]{flex:1;min-width:150px;margin:0;border:1px solid #ffffff22;background:#0f1220;color:#fff}#publicCommunity .community-post .community-comment-form label{color:#d0c5df;font-size:10px}#publicCommunity .community-post .community-comment-form button{margin:0}#publicCommunity .community-post .community-poll{padding:12px;border:1px solid #c8a8ef33;border-radius:15px;background:#17182788}#publicCommunity .community-post .community-poll-option{padding:12px;border:1px solid #ffffff1c;border-radius:11px;background:#ffffff0b;color:#f5efff}#publicCommunity .community-post .community-poll-option:disabled{opacity:1}#publicCommunity .community-post .community-poll-option b{color:#e4caff}@media(max-width:520px){#publicCommunity #communityFeed{gap:15px;padding-top:8px}#publicCommunity .community-post{padding:17px 15px!important;border-radius:18px!important}#publicCommunity .community-post:not(.campfire-post) .community-post-content{font-size:13px;line-height:1.75}#publicCommunity .community-post .community-comments{padding:9px 10px}#publicCommunity .community-post .community-comment-form{align-items:stretch}#publicCommunity .community-post .community-comment-form input[name=comment]{min-width:100%}}@media(hover:none){#publicCommunity .community-post:not(.campfire-post):hover{transform:none}}@media(prefers-reduced-motion:reduce){#publicCommunity .community-post:not(.campfire-post){transition:none}}";

  campfireStyle.textContent += "#publicCommunity #communityComposer{position:relative;box-sizing:border-box;margin:16px 0 22px;padding:clamp(16px,2.5vw,24px);border:1px solid #cbb1ed66;border-radius:23px;background:radial-gradient(ellipse at 8% 0%,#c8a5f523,transparent 42%),radial-gradient(ellipse at 100% 100%,#8ab4d215,transparent 45%),linear-gradient(145deg,#29263b 0%,#222638 58%,#25283a 100%);box-shadow:0 14px 30px #09091455,inset 0 1px #ffffff16;overflow:hidden}#publicCommunity #communityComposer[hidden]{display:none!important}#publicCommunity #communityComposer:before{content:'✦  SHARE A LITTLE SOMETHING';display:block;margin:0 0 13px;color:#e6d3ff;font-size:10px;font-weight:900;letter-spacing:.17em}#publicCommunity #communityComposer .community-prompt{margin:0 0 14px;padding:13px 15px;border:1px solid #e2c3a544;border-radius:16px;background:linear-gradient(120deg,#d6a76d18,#ffffff05);color:#fff0dc}#publicCommunity #communityComposer .community-prompt strong{display:block;color:#ffe0b4;font-size:12px;font-weight:850}#publicCommunity #communityComposer .community-prompt p{margin:6px 0 8px;color:#e1d3c8;font-size:12px;line-height:1.6}#publicCommunity #communityComposer .community-prompt button{min-height:32px;margin-top:2px;padding:7px 11px;border:1px solid #e8c18a55;border-radius:10px;background:#e8c18a18;color:#ffe4bf;font-size:10px;font-weight:800}#publicCommunity #communityComposer .community-compose-tools{display:flex;align-items:center;gap:10px 14px;margin:0 0 12px;padding:11px 12px;border:1px solid #ffffff17;border-radius:14px;background:#11142166}#publicCommunity #communityComposer .community-compose-tools>label:first-child{color:#cfc3e0;font-size:10px;font-weight:850;letter-spacing:.04em}#publicCommunity #communityComposer #communityPostKind{flex:1;min-width:170px;min-height:40px;margin:0;padding:9px 34px 9px 11px;border:1px solid #cbb1ed55;border-radius:11px;background:#19182a;color:#f4eaff;font-size:12px}#publicCommunity #communityComposer .community-compose-tools label:has(#communityAnonymous){display:flex;align-items:center;gap:7px;min-height:34px;padding:6px 10px;border:1px solid #cbb1ed33;border-radius:10px;background:#b993e510;color:#e6d9f2;font-size:11px;font-weight:750}#publicCommunity #communityComposer #communityAnonymous{width:16px;height:16px;margin:0;accent-color:#c7a5f5}#publicCommunity #communityComposer #communityPostText{display:block;box-sizing:border-box;width:100%;min-height:145px;margin:0;padding:16px;border:1px solid #cbb1ed55;border-radius:16px;background:linear-gradient(145deg,#111421,#171729);color:#fff7ff;font-size:14px;line-height:1.75;resize:vertical;box-shadow:inset 0 2px 8px #0003}#publicCommunity #communityComposer #communityPostText::placeholder{color:#a99db8}#publicCommunity #communityComposer #communityPostText:focus{outline:2px solid #c9a9f5;outline-offset:2px;border-color:#e1c8ff}#publicCommunity #communityComposer .community-poll-builder{gap:8px;margin:12px 0;padding:13px;border:1px solid #cbb1ed44;border-radius:15px;background:#151626}#publicCommunity #communityComposer .community-poll-builder[hidden]{display:none!important}#publicCommunity #communityComposer .community-poll-builder input{box-sizing:border-box;width:100%;min-height:40px;margin:0;padding:10px 12px;border:1px solid #ffffff20;border-radius:10px;background:#0e1220;color:#fff;font-size:12px}#publicCommunity #communityComposer .community-photo-tools{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:13px 0 8px}#publicCommunity #communityComposer .community-photo-button{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:9px 13px;border:1px solid #cbb1ed66;border-radius:12px;background:linear-gradient(135deg,#b993e528,#8ab4d218);color:#f1e5ff;font-size:11px;font-weight:850;cursor:pointer;transition:background .2s ease,border-color .2s ease}#publicCommunity #communityComposer .community-photo-button:hover{background:#b993e544;border-color:#dfc4ff99}#publicCommunity #communityComposer .community-photo-button span{padding-left:7px;border-left:1px solid #ffffff2a;color:#c9bdd9;font-size:10px}#publicCommunity #communityComposer .community-photo-hint{color:#bdb3cb;font-size:10px}#publicCommunity #communityComposer .community-photo-preview{grid-template-columns:repeat(auto-fit,minmax(78px,112px));gap:9px;margin:10px 0 13px}#publicCommunity #communityComposer .community-photo-preview img{aspect-ratio:1;border:1px solid #ffffff25;border-radius:13px;box-shadow:0 6px 15px #08081255}#publicCommunity #communityComposer #communityPostButton{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin:13px 0 0;padding:12px 18px;border:1px solid #e1caff88;border-radius:13px;background:linear-gradient(110deg,#e7d5ff,#c5a8f1 55%,#b7c9e7);color:#261a37;font-size:12px;font-weight:900;letter-spacing:.015em;box-shadow:0 7px 18px #08081244;transition:transform .18s ease,filter .18s ease,box-shadow .18s ease}#publicCommunity #communityComposer #communityPostButton:hover{filter:brightness(1.07);box-shadow:0 10px 22px #08081255;transform:translateY(-1px)}#publicCommunity #communityComposer #communityPostButton:disabled{opacity:.55;filter:saturate(.5);transform:none}#publicCommunity #communityComposer>*:last-child{margin-bottom:0}@media(max-width:520px){#publicCommunity #communityComposer{margin:12px 0 18px;padding:15px;border-radius:19px}#publicCommunity #communityComposer .community-compose-tools{align-items:stretch;gap:8px}#publicCommunity #communityComposer .community-compose-tools>label:first-child{align-self:center}#publicCommunity #communityComposer #communityPostKind{min-width:0;width:100%;flex-basis:100%}#publicCommunity #communityComposer .community-compose-tools label:has(#communityAnonymous){width:fit-content}#publicCommunity #communityComposer #communityPostText{min-height:132px;padding:13px;font-size:13px}#publicCommunity #communityComposer .community-photo-tools{align-items:flex-start}#publicCommunity #communityComposer .community-photo-hint{align-self:center}}@media(prefers-reduced-motion:reduce){#publicCommunity #communityComposer .community-photo-button,#publicCommunity #communityComposer #communityPostButton{transition:none}}";

  campfireStyle.textContent += "#publicCommunity .campfire-scene{background:radial-gradient(ellipse at 50% 82%,#ffb45a55,transparent 30%),linear-gradient(180deg,#9a91a6 0%,#d49a83 34%,#6e596b 67%,#252d3d 100%)}#publicCommunity .campfire-scene:before{content:'';position:absolute;z-index:1;top:13%;right:13%;width:42px;height:42px;border-radius:50%;background:linear-gradient(145deg,#fff2d0,#f5c98e);box-shadow:0 0 32px 12px #ffe0b255,0 0 80px 28px #f8d5a322}#publicCommunity .campfire-hill{filter:drop-shadow(0 -5px 10px #1c203344)}#publicCommunity .campfire-ground:before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% 0%,#f6a35c44,transparent 50%)}#publicCommunity .campfire-person{filter:drop-shadow(0 5px 4px #11182788)}#publicCommunity .campfire-person:before{left:8px;width:27px;height:29px;border-radius:46% 48% 45% 49%;background:radial-gradient(ellipse at 65% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 35% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 50% 68%,#bd7566 0 2px,transparent 3px),radial-gradient(ellipse at 50% 25%,#f7d2ad 0 56%,transparent 58%),radial-gradient(ellipse at 50% 0%,#392d38 0 63%,transparent 65%);box-shadow:inset -4px -2px 0 #b7776877}#publicCommunity .campfire-person:after{top:26px;left:1px;width:40px;height:51px;border-radius:18px 18px 9px 9px;background:linear-gradient(100deg,#9fc4b4 0%,#5c938c 42%,#315b5a 100%);box-shadow:inset 5px 0 0 #ffffff22,8px 10px 0 -5px #e0b28d,-8px 10px 0 -5px #e0b28d}#publicCommunity .campfire-person.p1:before{background:radial-gradient(ellipse at 65% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 35% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 50% 68%,#bd7566 0 2px,transparent 3px),radial-gradient(ellipse at 50% 25%,#f4c7a5 0 56%,transparent 58%),radial-gradient(ellipse at 50% 0%,#493044 0 67%,transparent 69%)}#publicCommunity .campfire-person.p2:before{background:radial-gradient(ellipse at 65% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 35% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 50% 68%,#bd7566 0 2px,transparent 3px),radial-gradient(ellipse at 50% 25%,#f7d9bd 0 56%,transparent 58%),radial-gradient(ellipse at 50% 0%,#302a3d 0 66%,transparent 68%)}#publicCommunity .campfire-person.p3:before{background:radial-gradient(ellipse at 65% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 35% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 50% 68%,#bd7566 0 2px,transparent 3px),radial-gradient(ellipse at 50% 25%,#dba985 0 56%,transparent 58%),radial-gradient(ellipse at 50% 0%,#684338 0 66%,transparent 68%)}#publicCommunity .campfire-person.p4:before{background:radial-gradient(ellipse at 65% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 35% 48%,#4a2d2a 1px,transparent 2px),radial-gradient(ellipse at 50% 68%,#bd7566 0 2px,transparent 3px),radial-gradient(ellipse at 50% 25%,#e8c3a8 0 56%,transparent 58%),radial-gradient(ellipse at 50% 0%,#3b4057 0 66%,transparent 68%)}#publicCommunity .campfire-person.p2:after{background:linear-gradient(100deg,#d2a9bd,#a8789a 45%,#694d77);box-shadow:inset 5px 0 0 #ffffff22,8px 10px 0 -5px #d2a58c,-8px 10px 0 -5px #d2a58c}#publicCommunity .campfire-person.p3:after{background:linear-gradient(100deg,#edc18d,#c58a63 45%,#875847);box-shadow:inset 5px 0 0 #ffffff22,8px 10px 0 -5px #d8a27e,-8px 10px 0 -5px #d8a27e}#publicCommunity .campfire-person.p4:after{background:linear-gradient(100deg,#b9c5df,#7d8db0 45%,#46536e);box-shadow:inset 5px 0 0 #ffffff22,8px 10px 0 -5px #d4ad91,-8px 10px 0 -5px #d4ad91}#publicCommunity .campfire-flame-wrap{filter:drop-shadow(0 0 12px #ff9a45cc) drop-shadow(0 0 28px #f06a3b77)}#publicCommunity .campfire-flame{width:59px;height:91px}#publicCommunity .campfire-embers{mix-blend-mode:screen}#publicCommunity .campfire-log{box-shadow:inset 0 2px 2px #ffd09b55,0 4px 8px #11182788}#publicCommunity .campfire-stars{background-size:67px 59px,109px 87px;opacity:.72}@media(max-width:520px){#publicCommunity .campfire-scene:before{width:31px;height:31px;right:11%;top:12%}}";


  campfireStyle.textContent += "#publicCommunity .community-profile-avatar-inner{display:grid;place-items:center;line-height:1;font-size:44px;text-align:center}#publicCommunity .community-profile-avatar-inner img{width:100%;height:100%;object-fit:cover;object-position:center;border-radius:50%}";

  const section = document.createElement("section");
  section.id = "publicCommunity";
  section.dataset.communityActiveView = "feed";
  section.innerHTML = `
    <nav class="community-main-nav" aria-label="Public Tambayan navigation">
      <button type="button" data-community-view="feed" aria-current="page"><span aria-hidden="true">⌂</span> Feed</button>
      <button type="button" data-community-view="campfire"><span aria-hidden="true">🔥</span> Campfire</button>
      <button type="button" data-community-view="members"><span aria-hidden="true">♧</span> Members</button>
      <button type="button" data-community-view="chatroom"><span aria-hidden="true">☏</span> Chatroom</button>
      <button type="button" data-community-view="room-inbox"><span aria-hidden="true">▤</span> Room Inbox <span class="community-nav-count" id="communityRoomUnread" hidden>0</span></button>
      <button type="button" data-community-view="private-inbox"><span aria-hidden="true">✉</span> Private Inbox <span class="community-nav-count" id="communityDmUnread" hidden>0</span></button>
      <button type="button" data-community-view="profile"><span aria-hidden="true">♙</span> My Profile</button>
    </nav>
    <header class="community-panel community-shell-head community-hero">
      <aside class="community-identity-card" aria-label="Your Public Tambayan profile">
        <div class="community-identity-avatar" id="communityHeroAvatar"><span>💜</span></div>
        <div class="community-identity-copy">
          <span class="community-identity-label">YOUR PUBLIC PROFILE</span>
          <strong id="communityHeroName">Not a member yet</strong>
          <small id="communityHeroMeta">Join the community to create your profile</small>
        </div>
        <button id="communityHeroProfileAction" type="button" data-community-view="profile">Set up profile ↗</button>
      </aside>
      <div class="community-hero-main">
      <div class="community-hero-copy">
        <p class="community-hero-kicker"><span></span> YOUR LITTLE CORNER OF THE UNIVERSE</p>
        <h2>Public Tambayan</h2>
        <p class="community-hero-subtitle">A place to catch up, share little moments, meet your people, and feel at home.</p>
        <div class="community-hero-tags"><span>✦ Share moments</span><span>♡ Find your people</span><span>☁ Stay connected</span></div>
      </div>
      <div class="community-header-tools">
        <div class="community-member-stat"><strong id="communityMemberCount">—</strong><span>members in the tambayan</span></div>
        <button id="communityProfileToggle" class="secondary" type="button" hidden>My profile ↗</button>
      </div>
      </div>
      <div class="community-hero-orbit community-hero-orbit-one" aria-hidden="true"></div>
      <div class="community-hero-orbit community-hero-orbit-two" aria-hidden="true"></div>
      <span class="community-hero-spark community-hero-spark-one" aria-hidden="true">✦</span>
      <span class="community-hero-spark community-hero-spark-two" aria-hidden="true">✧</span>
    </header>
    <section id="communityChatroomPanel" class="community-view-panel" data-community-panel="chatroom" hidden>
      <div class="community-panel community-chatroom-shell">
        <div class="community-top">
          <div>
            <p class="eyebrow">YOUR SHARED SPACES</p>
            <h3>Chatroom</h3>
            <p class="community-muted">Your room conversations live in Room Inbox. Open a room there to read and send messages without duplicate chat screens.</p>
          </div>
        </div>
        <div id="communityChatroomMount" class="community-chatroom-tools-mount" aria-label="Create or join a chatroom"></div>
        <div class="community-empty">
          <p>💬 Your joined rooms are saved automatically in Room Inbox.</p>
          <button type="button" id="communityOpenRoomInbox">Open Room Inbox →</button>
        </div>
      </div>
    </section>
    <section id="communityProfilePanel" class="community-panel community-view-panel community-profile-settings" data-community-panel="profile">
      <div class="community-profile-settings-heading"><p class="eyebrow">YOUR SOCIAL IDENTITY</p><h3>My Public Tambayan Profile</h3><p class="community-muted">This is how other members see you around the community, in chatrooms, and in private messages.</p></div>
      <div id="communityJoinArea" class="community-join-box">
        <h3 id="communityJoinTitle">Join the Community 💜</h3>
        <p id="communityJoinDescription" class="community-muted">Joining is optional. Choose the nickname and avatar that other members will see.</p>

        <div id="communityJoinFields">
          <label class="community-field-label" for="communityName">Public nickname</label>
          <input id="communityName" maxlength="24" placeholder="Your public nickname">

          <span class="community-field-label">Add an emoji to your nickname (optional)</span>
          <div id="communityNicknamePicker" class="community-picker" aria-label="Nickname emoji choices"></div>

          <span class="community-field-label">Choose your avatar</span>
          <div id="communityAvatarPicker" class="community-picker" aria-label="Avatar emoji choices"></div>

          <input id="communityAvatar" type="hidden" value="💜" aria-label="Selected public avatar"><div class="community-photo-tools"><label class="community-photo-button" for="communityAvatarPhotoInput">📷 Upload profile photo</label><input id="communityAvatarPhotoInput" type="file" accept="image/jpeg,image/png,image/webp" hidden><span id="communityAvatarPhotoStatus" class="community-photo-hint">Or choose an emoji above</span></div><div id="communityAvatarPhotoPreview" class="community-avatar-photo-preview" aria-live="polite"></div>

          <p class="community-edit-note">Tap an emoji to add it to your nickname or choose it as your avatar.</p>
          <button id="communityJoinButton" type="button">Join the Community</button>
          <button id="communityCancelEdit" class="secondary" type="button" hidden>Cancel</button>
        </div>

        <div id="communityMemberActions" hidden>
          <span class="community-muted">You're a member! You can now post, comment, and react.</span>
          <div>
            <button id="communityEditProfileButton" class="secondary" type="button">✏️ Edit Profile</button>
            <button id="communityLeaveButton" class="secondary" type="button">Leave community</button>
          </div>
        </div>

        <p id="communityStatus" class="community-status" role="status"></p>
      </div>
    </section>

    <div class="community-columns community-view-panel" data-community-panel="feed">
      <div class="community-panel">
        <div class="community-top">
          <div><p class="eyebrow">THE COMMUNITY FEED</p><h3>Latest tambay thoughts</h3></div>
          <button id="communityRefresh" class="secondary" type="button">↻ Refresh</button>
        </div>

        <section id="communityCampfireScene" class="community-campfire" hidden aria-label="Campfire gathering">
          <div class="campfire-heading"><p class="campfire-kicker">A SOFTER PLACE TO LAND</p><h3>Come sit by the fire.</h3><p>Some days are heavy. Some thoughts are hard to say out loud. You can let it out here, ask for a little perspective, or simply sit with people who understand.</p></div>
          <div class="campfire-scene" aria-hidden="true"><div class="campfire-stars"></div><div class="campfire-hill one"></div><div class="campfire-hill two"></div><div class="campfire-ground"></div><span class="campfire-person p1"></span><span class="campfire-person p2"></span><span class="campfire-person p3"></span><span class="campfire-person p4"></span><span class="campfire-log"></span><span class="campfire-log two"></span><span class="campfire-flame-wrap"><i class="campfire-flame"></i></span><span class="campfire-embers"></span></div>
          <div class="campfire-support-line"><span>♡ No judgment</span><span>☾ Share at your own pace</span><span>✦ Listening comes first</span></div>
          <div class="campfire-invite"><div><strong>Whatever you're carrying, you don't have to phrase it perfectly.</strong><small>Choose what kind of support you need, then share only what feels comfortable.</small></div><button type="button" data-campfire-compose>Share by the fire ↗</button></div>
          <label class="community-field-label" for="campfireSupportType">What would help you most right now?</label>
          <select id="campfireSupportType"><option value="listen">I just need someone to listen</option><option value="vent">I need to let it out</option><option value="advice">I'd appreciate advice</option><option value="win">I want to share a small win</option></select>
          <p class="campfire-safety">A gentle reminder: this is a shared public space. Avoid sharing addresses, contact details, or anything you wouldn't want strangers to know. Be kind, don't pressure anyone to explain more, and respect each other's boundaries.</p>
        </section>
        <section class="community-highlights" id="communityHighlights" aria-label="Community highlights">
          <div class="community-highlights-heading"><div><p class="eyebrow">A LITTLE SOMETHING FOR THE BARKADA</p><h3>Community Highlights</h3></div><span>✦ UPDATED WITH THE FEED</span></div>
          <div class="community-highlight-grid">
            <article class="community-highlight-card community-highlight-topic"><span class="community-highlight-icon">🇵🇭</span><p class="community-highlight-label">TODAY'S USAPANG TAMBAY</p><strong id="communityHighlightPrompt"></strong><button type="button" data-community-highlight="prompt">Join the usapan ↗</button></article>
            <article class="community-highlight-card community-highlight-spotlight"><span class="community-highlight-icon">🌟</span><p class="community-highlight-label">TAMBAYAN SPOTLIGHT</p><strong id="communityHighlightSpotlight">The latest community moments will show up here.</strong><button type="button" data-community-highlight="spotlight" disabled>See featured post ↗</button></article>
            <article class="community-highlight-card community-highlight-meme"><span class="community-highlight-icon">😂</span><p class="community-highlight-label">MEME TAMBAYAN</p><strong>May kalokohan ka bang gustong i-share?</strong><p>Funny posts, relatable moments, and Pinoy humor live here.</p><button type="button" data-community-highlight="memes">Tambay sa memes ↗</button></article>
            <article class="community-highlight-card community-highlight-goodvibes"><span class="community-highlight-icon">🫙</span><p class="community-highlight-label">GOOD VIBES JAR</p><strong>Leave a little kindness for someone.</strong><p>Drop a note, compliment, or tiny reminder.</p><button type="button" data-community-highlight="good-vibes">Open the jar ↗</button></article>
          </div>
        </section>

        <section id="btGoodVibesJar" class="bt-goodvibes-panel" hidden aria-label="Good Vibes Jar">
          <div class="bt-goodvibes-head">
            <div class="bt-goodvibes-intro"><p class="eyebrow">A LITTLE KINDNESS GOES A LONG WAY</p><h3>Good Vibes Jar</h3><p>Leave a little note for the barkada. Kind words, tiny wins, and reminders that someone might need today.</p></div>
            <div class="bt-goodvibes-scene" aria-hidden="true"><span class="bt-goodvibes-spark spark-one">✦</span><span class="bt-goodvibes-spark spark-two">✧</span><span class="bt-goodvibes-slip slip-one">♡</span><span class="bt-goodvibes-slip slip-two">✿</span><span class="bt-goodvibes-jar-art"><i></i><b>♡</b></span><span class="bt-goodvibes-scene-caption">a note for you</span></div>
            <button type="button" id="btGoodVibesClose" class="secondary">Close</button>
          </div>
          <form id="btGoodVibesForm" class="bt-goodvibes-form">
            <label for="btGoodVibesText">Drop a little good vibe</label><textarea id="btGoodVibesText" maxlength="280" required placeholder="You made it through today. That's already something. 💜"></textarea>
            <div class="bt-goodvibes-form-foot"><label><input id="btGoodVibesAnonymous" type="checkbox"> Leave anonymously</label><button id="btGoodVibesSend" type="submit">Add to the jar ✨</button></div>
            <p class="bt-goodvibes-status" id="btGoodVibesStatus" role="status" aria-live="polite"></p>
          </form>
          <div class="bt-goodvibes-wall-head"><strong>Little notes from the community</strong><button type="button" id="btGoodVibesRefresh" class="secondary">↻ Refresh</button></div>
          <div id="btGoodVibesWall" class="bt-goodvibes-wall"><p class="community-empty">Opening the jar…</p></div>
        </section>

        <div id="communityComposer" hidden>
          <div class="community-prompt"><strong>☀️ Today's tambay prompt</strong><p id="communityDailyPrompt" class="community-muted"></p><button class="secondary" id="communityUsePrompt" type="button">Use this prompt</button></div>
          <div class="community-compose-tools">
            <label for="communityPostKind">Post type</label>
            <select id="communityPostKind">
              <option value="general">💬 General post</option>
              <option value="campfire">🔥 Campfire / Open up</option>
              <option value="question">❔ Question / discussion</option>
              <option value="activity">🎯 Community activity</option>
              <option value="meme">😂 Meme / funny post</option>
              <option value="poll">📊 Poll</option>
            </select>
            <label><input id="communityAnonymous" type="checkbox"> Post anonymously</label>
          </div>
          <div id="communityPollBuilder" class="community-poll-builder" hidden>
            <input id="communityPollQuestion" maxlength="180" placeholder="Poll question">
            <input class="community-poll-choice" maxlength="70" placeholder="Option 1">
            <input class="community-poll-choice" maxlength="70" placeholder="Option 2">
            <input class="community-poll-choice" maxlength="70" placeholder="Option 3 (optional)">
            <input class="community-poll-choice" maxlength="70" placeholder="Option 4 (optional)">
          </div>
          <textarea id="communityPostText" maxlength="850" placeholder="What's on your mind, sis?"></textarea>
          <div class="community-photo-tools">
            <label class="community-photo-button" for="communityPhotoInput">📷 Add photos <span>Up to 4</span></label>
            <input id="communityPhotoInput" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>
            <span class="community-photo-hint">JPG, PNG or WebP · max 5 MB each</span>
          </div>
          <div id="communityPhotoPreview" class="community-photo-preview" aria-live="polite"></div>
          <button id="communityPostButton" type="button">Share with the community ✦</button>
        </div>

        <nav class="community-tabs" aria-label="Community feed filters">
          <button class="secondary" type="button" data-community-filter="all" aria-pressed="true">All posts</button>
          <button class="secondary" type="button" data-community-filter="campfire" aria-pressed="false">🔥 Campfire stories</button>
          <button class="secondary" type="button" data-community-filter="anonymous" aria-pressed="false">🕶️ Anonymous Corner</button>
          <button class="secondary" type="button" data-community-filter="polls" aria-pressed="false">📊 Polls & Questions</button>
          <button class="secondary" type="button" data-community-filter="activities" aria-pressed="false">🎯 Activities</button>
          <button class="secondary" type="button" data-community-filter="memes" aria-pressed="false">😂 Meme Tambayan</button>
          <button class="secondary" type="button" data-community-filter="saved" aria-pressed="false">🔖 Saved</button>
        </nav>
        <p id="communityFeedStatus" class="community-status" role="status" aria-live="polite" hidden></p>
        <div id="communityFeed"><p class="community-empty">Loading public posts...</p></div>
      </div>

    </div>
    <section class="community-panel community-view-panel community-members-panel" data-community-panel="members" hidden>
      <div class="community-top"><div><p class="eyebrow">THE PEOPLE OF TAMBAYAN</p><h3>Meet the community</h3><p class="community-muted">Get to know the people sharing this little corner with you. Open a profile to see their public posts or send a message.</p></div></div>
      <div id="communityDirectory"><p class="community-empty">Loading members...</p></div>
    </section>
    <section id="communityRoomInboxPanel" class="community-panel community-view-panel" data-community-panel="room-inbox" hidden>
      <div class="community-top"><div><p class="eyebrow">YOUR CHATROOM ACTIVITY</p><h3>Public Tambayan · Chatroom Inbox</h3><p class="community-muted">Messages and unread alerts from your shared chatrooms. These are separate from one-to-one private messages.</p></div><button type="button" class="secondary" id="communityRoomInboxRefresh">↻ Refresh</button></div>
      <div id="communityRoomInboxList"><p class="community-empty">Loading your chatrooms…</p></div>
    </section>
    <section id="communityPrivateInboxPanel" class="community-panel community-view-panel" data-community-panel="private-inbox" hidden>
      <div class="community-top"><div><p class="eyebrow">ONE-TO-ONE CONVERSATIONS</p><h3>Private Messages</h3><p class="community-muted">Your one-to-one direct messages with individual members. Chatroom conversations and room alerts do not appear here.</p></div><button type="button" class="secondary" id="communityPrivateInboxRefresh">↻ Refresh</button></div>
      <p class="community-section-intro">Only one-to-one DMs appear here. Public Tambayan chatroom messages stay in Chatroom Inbox.</p>
      <div id="communityPrivateInboxList"><p class="community-empty">Loading private conversations…</p></div>
    </section>
    <dialog id="communityMemberDialog" class="community-profile-dialog" aria-label="Community member profile">
      <div class="community-profile-cover">
        <button type="button" class="community-profile-close" data-close-community-profile>Close ✕</button>
        <div class="community-profile-head">
          <div class="community-profile-avatar" id="communityProfileAvatar">💜</div>
          <div class="community-profile-meta"><h3 id="communityProfileName">Member profile</h3><p id="communityProfileJoined" class="community-muted"></p></div>
        </div>
        <div class="community-profile-actions"><button type="button" id="communityProfileMessage">Message member</button></div>
      </div>
      <div class="community-profile-body">
        <h4>Recent public posts</h4>
        <div id="communityProfilePosts"><p class="community-empty">Loading posts…</p></div>
      </div>
    </dialog>
  `;

  // Public Tambayan is placed after the Lounge; the chatroom system itself
  // is mounted inside its Chatroom tab by multiplayer.js.
  const anchor = document.querySelector(".hangout-layout");

  if (anchor) anchor.insertAdjacentElement("afterend", section);
  else document.querySelector("main.shell")?.appendChild(section);

  // Keep the live #onlineTambayan node out of Public Tambayan's six-tab
  // layout. layout.js owns that single node and moves it only between the
  // dedicated Chatroom page and the Room Inbox conversation layer.

  const $ = id => document.getElementById(id);

  // Room Inbox is a true app-level screen, separate from the Public Tambayan
  // profile/feed layout. Keep it just below the live room layer so opening a
  // room or chathead naturally takes priority; leaving that room reveals Inbox.
  const roomInboxScreenStyle = document.createElement("style");
  roomInboxScreenStyle.id = "bt-room-inbox-screen-style";
  roomInboxScreenStyle.textContent = `
    #btRoomInboxScreen[hidden]{display:none!important}
    #btRoomInboxScreen{
      position:fixed!important;inset:0!important;z-index:10010!important;
      display:flex;flex-direction:column;min-width:0;width:100vw;height:100vh;height:100dvh;
      box-sizing:border-box;overflow:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);
      background:linear-gradient(155deg,#211735 0%,#171126 72%,#211832 100%);color:#f8f3ff;
      overscroll-behavior:contain;
    }
    #btRoomInboxScreen[hidden]{display:none!important}
    #btRoomInboxScreen .bt-room-inbox-screen-head{
      display:flex;align-items:center;gap:12px;flex:0 0 auto;min-height:68px;
      padding:10px clamp(14px,3vw,30px);border-bottom:1px solid rgba(210,181,255,.18);
      background:rgba(31,24,47,.96);box-shadow:0 8px 24px #08051135;
    }
    #btRoomInboxScreen .bt-room-inbox-screen-back,
    #btRoomInboxScreen .bt-room-inbox-screen-refresh{
      display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;
      min-height:42px;padding:9px 13px;border:1px solid #ffffff24;border-radius:13px;
      background:#ffffff0c;color:#f8f3ff;font:inherit;font-size:12px;font-weight:800;
      cursor:pointer;touch-action:manipulation;
    }
    #btRoomInboxScreen .bt-room-inbox-screen-title{display:grid;gap:3px;min-width:0;flex:1}
    #btRoomInboxScreen .bt-room-inbox-screen-title strong{font-size:16px;line-height:1.2}
    #btRoomInboxScreen .bt-room-inbox-screen-title small{font-size:10px;color:#c7b8dc}
    #btRoomInboxScreen .bt-room-inbox-screen-body{
      flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;
      -webkit-overflow-scrolling:touch;padding:clamp(14px,2.5vw,26px);
    }
    #btRoomInboxScreen .bt-room-inbox-screen-content{width:min(920px,100%);margin:0 auto}
    #btRoomInboxScreen .community-room-inbox-item{
      display:flex;align-items:center;gap:13px;width:100%;min-height:78px;padding:15px;margin:0 0 12px;
      text-align:left;background:#ffffff08;color:inherit;border:1px solid rgba(211,188,246,.17);border-radius:16px;
      cursor:pointer;touch-action:manipulation;
    }
    #btRoomInboxScreen .community-room-inbox-item:hover{background:#c6a5ff12;border-color:#c6a5ff66}
    #btRoomInboxScreen .community-room-inbox-icon{display:grid;place-items:center;width:46px;height:46px;flex:0 0 46px;border-radius:14px;background:#b68aff20;font-size:21px}
    #btRoomInboxScreen .community-room-inbox-copy{display:block;min-width:0;flex:1}
    #btRoomInboxScreen .community-room-inbox-copy strong,#btRoomInboxScreen .community-room-inbox-copy small{display:block;overflow-wrap:anywhere}
    #btRoomInboxScreen .community-room-inbox-copy strong{font-size:14px;color:#fff}
    #btRoomInboxScreen .community-room-inbox-copy small{margin-top:5px;color:#c4b6d5;font-size:11px;font-weight:500;line-height:1.45}
    #btRoomInboxScreen .community-room-inbox-meta{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex:0 0 auto}
    #btRoomInboxScreen .community-room-inbox-meta b{display:grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:20px;background:#ed5c8b;color:white;font-size:11px}
    #btRoomInboxScreen .community-room-inbox-meta small{color:#b9aecb;font-size:10px}
    #btRoomInboxScreen .community-empty{padding:22px;border:1px dashed #ffffff25;border-radius:16px;color:#c9bbd9;text-align:center;line-height:1.6}
    body.bt-room-inbox-screen-open{overflow:hidden!important}
    @media(max-width:480px){
      #btRoomInboxScreen .bt-room-inbox-screen-head{gap:8px;padding-left:10px;padding-right:10px}
      #btRoomInboxScreen .bt-room-inbox-screen-back{padding:9px 10px}
      #btRoomInboxScreen .bt-room-inbox-screen-title strong{font-size:14px}
      #btRoomInboxScreen .bt-room-inbox-screen-body{padding:14px 12px}
    }
  `;
  document.head.appendChild(roomInboxScreenStyle);
  const roomInboxScreen = document.createElement("section");
  roomInboxScreen.id = "btRoomInboxScreen";
  roomInboxScreen.hidden = true;
  roomInboxScreen.setAttribute("aria-label", "Room Inbox");
  roomInboxScreen.innerHTML = `
    <header class="bt-room-inbox-screen-head">
      <button type="button" class="bt-room-inbox-screen-back" id="btRoomInboxBack">← Back</button>
      <div class="bt-room-inbox-screen-title"><strong>Room Inbox</strong><small>Your chatrooms, messages and unread updates</small></div>
      <button type="button" class="bt-room-inbox-screen-refresh" id="btRoomInboxScreenRefresh" aria-label="Refresh Room Inbox" title="Refresh">↻</button>
    </header>
    <div class="bt-room-inbox-screen-body"><div class="bt-room-inbox-screen-content" id="btRoomInboxScreenList"><p class="community-empty">Loading your chatrooms…</p></div></div>
  `;
  // Mount the Inbox outside transformed homepage sections so fixed positioning
  // remains viewport-relative on Android Chrome and installed PWA windows.
  document.documentElement.appendChild(roomInboxScreen);
  let roomInboxReturnView = "feed";
  function renderRoomInboxScreen(attempt = 0) {
    const list = $("btRoomInboxScreenList");
    if (!list || roomInboxScreen.hidden) return;
    const renderer = window.btRenderRoomInbox;
    if (typeof renderer === "function") {
      list.innerHTML = '<p class="community-empty" role="status">Loading your chatrooms…</p>';
      Promise.resolve().then(() => renderer(list)).catch(error => {
        console.error("[BT ROOM INBOX] Renderer failed:", error);
        const detail = String(error?.message || "Please check your connection and try again.").slice(0, 240);
        const message = document.createElement("p");
        message.textContent = "Your chatrooms could not be loaded: " + detail;
        const retry = document.createElement("button");
        retry.type = "button";
        retry.dataset.roomInboxScreenRetry = "";
        retry.textContent = "↻ Try again";
        list.replaceChildren(message, retry);
      });
      return;
    }
    // multiplayer.js can finish restoring the shared Supabase session after
    // community.js has mounted. Wait for the room renderer instead of showing
    // a premature Retry state after only 1.25 seconds.
    if (attempt < 60) {
      window.setTimeout(() => renderRoomInboxScreen(attempt + 1), 250);
      return;
    }
    list.innerHTML = '<div class="community-inbox-error" role="alert"><p>The chatroom service did not finish starting. Your rooms and messages have not been changed.</p><button type="button" data-room-inbox-screen-retry>↻ Try again</button></div>';
  }
  function closeRoomInboxScreen(restoreView = true) {
    roomInboxScreen.hidden = true;
    // openRoomInboxScreen applies an inline !important display value; remove it
    // so the native hidden state can actually take the screen off the viewport.
    roomInboxScreen.style.removeProperty("display");
    roomInboxScreen.style.removeProperty("pointer-events");
    document.body.classList.remove("bt-room-inbox-screen-open");
    document.body.style.removeProperty("overflow");
    if (restoreView) setCommunityView(roomInboxReturnView);
  }
  function openRoomInboxScreen() {
    const active = $("publicCommunity").dataset.communityActiveView || "feed";
    if (active !== "room-inbox") roomInboxReturnView = ["feed","members","chatroom","profile","private-inbox"].includes(active) ? active : "feed";
    $("publicCommunity").dataset.communityActiveView = "room-inbox";
    document.querySelectorAll("#publicCommunity [data-community-panel]").forEach(panel => { panel.hidden = true; });
    document.querySelectorAll("#publicCommunity [data-community-view]").forEach(button => {
      button.setAttribute("aria-current", String(button.dataset.communityView === "room-inbox" ? "page" : "false"));
    });
    if (roomInboxScreen.parentElement !== document.documentElement) document.documentElement.appendChild(roomInboxScreen);
    roomInboxScreen.hidden = false;
    roomInboxScreen.style.setProperty("position", "fixed", "important");
    roomInboxScreen.style.setProperty("inset", "0", "important");
    roomInboxScreen.style.setProperty("width", "100vw", "important");
    roomInboxScreen.style.setProperty("height", "100dvh", "important");
    roomInboxScreen.style.setProperty("z-index", "2147483647", "important");
    roomInboxScreen.style.setProperty("display", "flex", "important");
    roomInboxScreen.style.setProperty("pointer-events", "auto", "important");
    document.body.classList.add("bt-room-inbox-screen-open");
    renderRoomInboxScreen();
  }
  // Used by the room conversation controller to restore the exact Inbox
  // destination after the user closes a conversation.
  window.__btShowRoomInboxScreen = openRoomInboxScreen;
  window.__btCloseRoomInboxScreen = () => closeRoomInboxScreen(false);
  const roomInboxBackButton = $("btRoomInboxBack");
  if (roomInboxBackButton?.style) {
    roomInboxBackButton.style.setProperty("position", "relative", "important");
    roomInboxBackButton.style.setProperty("z-index", "3", "important");
    roomInboxBackButton.style.setProperty("pointer-events", "auto", "important");
  }
  roomInboxBackButton?.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    closeRoomInboxScreen(true);
  });
  $("btRoomInboxScreenList")?.addEventListener("click", event => {
    if (event.target.closest("[data-room-inbox-screen-retry]")) renderRoomInboxScreen();
  });
  $("btRoomInboxScreenRefresh")?.addEventListener("click", () => renderRoomInboxScreen());


  let currentUser = null;
  let membership = null;
  let busy = false;
  let reactionBusy = false;
  let editingProfile = false;
  let allCommunityPosts = [];
  let allCommunityComments = [];
  let allCommunityReactions = [];
  let myCommunityPostIds = new Set();
  let myCommunityCommentIds = new Set();
  let myCommunityVotes = [];
  let myCommunityReactions = [];
  let activeCommunityFilter = "all";
  const SAVED_POSTS_KEY = "bt_public_tambayan_saved_v1";
  const readSavedPosts = () => { try { return JSON.parse(localStorage.getItem(SAVED_POSTS_KEY) || "[]"); } catch (_) { return []; } };
  let savedPostIds = readSavedPosts();
  const dailyPrompts = [
    "Anong ulam ang kaya mong kainin kahit ilang araw sunod-sunod?",
    "What's the most Pinoy thing you did this week?",
    "Anong childhood merienda ang namimiss mo?",
    "Anong linyahan ng nanay mo ang hindi mo makakalimutan?",
    "Jeepney, tricycle, o MRT — anong pinaka-memorable mong commute moment?",
    "Anong OPM song ang automatic karaoke mode ka?",
    "Anong simpleng bagay ang instant good vibes sa'yo?"
  ];
  const dailyPrompt = dailyPrompts[Math.floor(Date.now()/86400000)%dailyPrompts.length];

  function status(message, isError = false) {
    const text = message || "";
    const topStatus = $("communityStatus");
    if (topStatus) {
      topStatus.textContent = text;
      topStatus.style.color = isError ? "#ff9eae" : "";
    }
    const feedStatus = $("communityFeedStatus");
    if (feedStatus) {
      feedStatus.textContent = text;
      feedStatus.style.color = isError ? "#ff9eae" : "";
      feedStatus.hidden = !text;
    }
  }

  function escapeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  }

  function encodePost(meta, body) {
    return "BTMETA1:" + JSON.stringify(meta) + "\n" + body;
  }
  function decodePost(raw) {
    const value = String(raw || "");
    if (!value.startsWith("BTMETA1:")) return { meta: { kind: "general", anonymous: false }, body: value };
    const split = value.indexOf("\n");
    if (split < 0) return { meta: { kind: "general", anonymous: false }, body: value };
    try { return { meta: JSON.parse(value.slice(8, split)), body: value.slice(split + 1) }; }
    catch (_) { return { meta: { kind: "general", anonymous: false }, body: value }; }
  }
  const isPollVote = comment => String(comment.content || "").startsWith("__BT_POLL_VOTE__:");
  const isEventRSVP = comment => String(comment.content || "").startsWith("__BT_EVENT_RSVP__:");
  const pollVoteIndex = comment => Number(String(comment.content).split(":")[1]);
  function persistSavedPosts() { try { localStorage.setItem(SAVED_POSTS_KEY, JSON.stringify(savedPostIds)); } catch (_) {} }
  function postMatchesFilter(post, meta) {
    if (activeCommunityFilter === "campfire") return meta.kind === "campfire";
    if (activeCommunityFilter === "anonymous") return !!meta.anonymous && meta.kind !== "goodvibes";
    if (activeCommunityFilter === "polls") return meta.kind === "poll" || meta.kind === "question";
    if (activeCommunityFilter === "activities") return meta.kind === "activity";
    if (activeCommunityFilter === "memes") return meta.kind === "meme";
    if (activeCommunityFilter === "saved") return savedPostIds.includes(String(post.id)) && meta.kind !== "goodvibes";
    return meta.kind !== "goodvibes";
  }

  function renderEmojiPickers() {
    $("communityNicknamePicker").innerHTML = EMOJIS.map(emoji =>
      `<button type="button" class="secondary" data-nickname-emoji="${escapeText(emoji)}" aria-label="Add ${escapeText(emoji)} to nickname">${emoji}</button>`
    ).join("");

    $("communityAvatarPicker").innerHTML = EMOJIS.map(emoji =>
      `<button type="button" class="secondary" data-avatar-emoji="${escapeText(emoji)}" aria-label="Choose ${escapeText(emoji)} as avatar">${emoji}</button>`
    ).join("");

    updateAvatarPickerSelection();
  }

  function updateAvatarPickerSelection() {
    $("communityAvatarPicker").querySelectorAll("[data-avatar-emoji]").forEach(button => {
      button.classList.toggle(
        "selected",
        button.dataset.avatarEmoji === $("communityAvatar").value
      );
    });
  }

  window.btReceiveSocialIdentity = function (details) {
    if (!currentUser || !membership || !details || details.user_id !== currentUser.id) return;
    membership = Object.assign({}, membership, {
      display_name: String(details.display_name || membership.display_name).slice(0, 24),
      avatar: String(details.avatar || membership.avatar || "💜").slice(0, 2048)
    });
    setMemberUI();
  };

  function setMemberUI() {
    const joined = !!membership;

    $("communityJoinArea").hidden = joined && !editingProfile;
    $("communityProfileToggle").hidden = !joined || editingProfile;
    $("communityJoinFields").hidden = joined && !editingProfile;
    $("communityMemberActions").hidden = !joined || editingProfile;

    $("communityJoinTitle").textContent = editingProfile
      ? "Edit Your Public Profile ✨"
      : joined ? "You're part of the tambayan! 💜" : "Join the Community 💜";

    $("communityJoinDescription").textContent = editingProfile
      ? "Update the nickname and avatar shown on your community posts and member profile."
      : joined
        ? "Your public nickname and avatar are visible in the member directory."
        : "Joining is optional. Choose the nickname and avatar that other members will see.";

    $("communityComposer").hidden = !joined;
    $("communityName").value = membership?.display_name || "";
    $("communityAvatar").value = membership?.avatar || "💜";
    const currentAvatar = membership?.avatar || "💜";
    $("communityAvatarPhotoPreview").innerHTML = currentAvatar.startsWith("https://") ? communityAvatarMarkup(currentAvatar,"community-avatar-photo") : "";
    $("communityAvatarPhotoStatus").textContent = currentAvatar.startsWith("https://") ? "Current profile photo" : "Or choose an emoji above";
    $("communityJoinButton").textContent = editingProfile ? "Save Profile" : "Join the Community";
    $("communityCancelEdit").hidden = !editingProfile;

    const heroAvatar = $("communityHeroAvatar");
    const heroName = $("communityHeroName");
    const heroMeta = $("communityHeroMeta");
    const heroAction = $("communityHeroProfileAction");
    if (heroAvatar && heroName && heroMeta && heroAction) {
      heroAvatar.innerHTML = joined ? communityAvatarMarkup(currentAvatar) : "<span>💜</span>";
      heroName.textContent = joined ? (membership.display_name || "Tambayan member") : "Not a member yet";
      heroMeta.textContent = joined
        ? "Member since " + formatDate(membership.joined_at)
        : "Join the community to create your profile";
      heroAction.textContent = editingProfile ? "Editing profile…" : joined ? "Edit profile ↗" : "Set up profile ↗";
      heroAction.disabled = editingProfile;
    }

    updateAvatarPickerSelection();
  }

  async function loadMembership() {
    if (!currentUser) return;

    const { data, error } = await client
      .from("community_members")
      .select("user_id,display_name,avatar,joined_at")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) throw error;

    membership = data || null;
    editingProfile = false;
    setMemberUI();
  }

  async function loadDirectory() {
    const { data, error } = await client
      .from("community_members")
      .select("user_id,display_name,avatar,joined_at")
      .order("joined_at", { ascending: false })
      .limit(60);

    if (error) throw error;

    $("communityMemberCount").textContent = data.length;

    $("communityDirectory").innerHTML = data.length
      ? data.map(member => `
        <article class="community-member community-member-card">
          <button type="button" class="community-member-open" data-open-community-member="${escapeText(member.user_id)}" aria-label="View ${escapeText(member.display_name)}'s profile">
            <span class="community-member-avatar-wrap">${communityAvatarMarkup(member.avatar || "💜")}</span>
            <span class="community-member-name">${escapeText(member.display_name)}<small class="community-member-sub">A face in our little community</small></span>
          </button>
          <button type="button" class="community-member-visit" data-open-community-member="${escapeText(member.user_id)}">Visit profile <span aria-hidden="true">↗</span></button>
        </article>
      `).join("")
      : '<p class="community-empty">No members yet. Be the first to join!</p>';
  }

  async function openCommunityMemberProfile(userId) {
    if (!userId) return;
    const { data: member, error } = await client.from("community_members")
      .select("user_id,display_name,avatar,joined_at").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    if (!member) return status("That community profile is no longer available.", true);
    $("communityProfileName").textContent = member.display_name || "Tambayan member";
    $("communityProfileAvatar").innerHTML = communityAvatarMarkup(member.avatar || "💜", "community-profile-avatar-inner");
    $("communityProfileJoined").textContent = "Member since " + formatDate(member.joined_at);
    $("communityProfilePosts").innerHTML = '<p class="community-empty">Loading public posts…</p>';
    $("communityProfileMessage").hidden = !currentUser || currentUser.id === userId;
    $("communityProfileMessage").dataset.memberId = userId;
    const dialog = $("communityMemberDialog");
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    const { data: posts, error: postError } = await client.from("community_posts")
      .select("id,author_name,author_avatar,content,created_at")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(12);
    if (postError) throw postError;
    const publicPosts = (posts || []).map(post => ({post,decoded:decodePost(post.content)}))
      .filter(item => !item.decoded.meta.anonymous);
    $("communityProfilePosts").innerHTML = publicPosts.length ? publicPosts.map(({post,decoded}) => `
      <article class="community-profile-post">
        <div class="community-muted">${escapeText(formatDate(post.created_at))}</div>
        <p class="community-post-content">${escapeText(decoded.body || (decoded.meta.kind === "poll" ? "Community poll" : ""))}</p>
        ${renderPostImages(decoded.meta.images)}
      </article>`).join("") : '<p class="community-empty">No public posts to show yet.</p>';
  }


  function updateCommunityUnreadBadge(id, count) {
    const badge = document.getElementById(id);
    if (!badge) return;
    const value = Math.max(0, Number(count) || 0);
    badge.textContent = value > 99 ? "99+" : String(value);
    badge.hidden = value < 1;
  }
  window.addEventListener("bt-room-unread-change", event => updateCommunityUnreadBadge("communityRoomUnread", event.detail?.count));
  window.addEventListener("bt-dm-unread-change", event => updateCommunityUnreadBadge("communityDmUnread", event.detail?.count));
  window.addEventListener("bt-room-unread-change", event => {
    const badge = document.getElementById("communityRoomUnread");
    const nav = document.querySelector('#publicCommunity [data-community-view="room-inbox"]');
    if (nav) nav.setAttribute("aria-label", "Room Inbox, " + (Number(event.detail?.count)||0) + " unread messages");
  });
  window.addEventListener("bt-dm-unread-change", event => {
    const nav = document.querySelector('#publicCommunity [data-community-view="private-inbox"]');
    if (nav) nav.setAttribute("aria-label", "Private Inbox, " + (Number(event.detail?.count)||0) + " unread messages");
  });

  function setCommunityView(view) {
    if (view === "room-inbox") { openRoomInboxScreen(); return; }
    if (!roomInboxScreen.hidden) closeRoomInboxScreen(false);
    const target = view === "campfire" ? "feed" : (["feed","members","chatroom","profile","private-inbox"].includes(view) ? view : null);
    $("publicCommunity").dataset.communityActiveView = view;
    if(view==="campfire"){
      activeCommunityFilter="campfire";
      $("communityPostKind").value="campfire";
      $("communityPostText").placeholder="Take your time. What’s been weighing on you?";
      $("communityPostButton").textContent="Share by the fire 🔥";
      $("publicCommunity").querySelectorAll("[data-community-filter]").forEach(item=>item.setAttribute("aria-pressed",String(item.dataset.communityFilter==="campfire")));
      renderCommunityFeed();
    } else if(view==="feed" && activeCommunityFilter==="campfire"){
      activeCommunityFilter="all";
      if($("communityPostKind").value==="campfire")$("communityPostKind").value="general";
      $("communityPostButton").textContent="Share with the community ✦";
      $("publicCommunity").querySelectorAll("[data-community-filter]").forEach(item=>item.setAttribute("aria-pressed",String(item.dataset.communityFilter==="all")));
      renderCommunityFeed();
    }
    document.querySelectorAll("#publicCommunity [data-community-panel]").forEach(panel => {
      panel.hidden = panel.dataset.communityPanel !== target;
    });
    document.querySelectorAll("#publicCommunity [data-community-view]").forEach(button => {
      button.setAttribute("aria-current", String(button.dataset.communityView === view ? "page" : "false"));
    });
    if (view === "profile") {
      if (!membership) {
        $("communityJoinArea").hidden = false;
        $("communityJoinTitle").textContent = "Join the Community 💜";
        $("communityJoinDescription").textContent = "Create your public nickname and avatar to join the conversation.";
      } else {
        $("communityJoinArea").hidden = false;
        openCommunityProfileEditor();
      }
      $("communityJoinArea").scrollIntoView({behavior:"smooth",block:"start"});
    } else if (view === "members") {
      $("communityDirectory").scrollIntoView({behavior:"smooth",block:"nearest"});
    } else if (view === "private-inbox") {
      window.btRenderPrivateInbox?.($("communityPrivateInboxList"));
      $("communityPrivateInboxPanel").scrollIntoView({behavior:"smooth",block:"start"});
    } else if (view === "chatroom") {
      // This tab is an informational landing panel only. The single live
      // chatroom interface belongs to the dedicated page / Room Inbox layer.
      $("communityChatroomPanel").scrollIntoView({behavior:"smooth",block:"start"});
    } else if (view === "campfire") {
      $("communityCampfireScene").scrollIntoView({behavior:"smooth",block:"start"});
    } else if (view === "feed") {
      $("publicCommunity").scrollIntoView({behavior:"smooth",block:"start"});
    }
  }

  $("communityCampfireScene").addEventListener("click",event=>{
    const button=event.target.closest("[data-campfire-compose]");
    if(!button)return;
    if(!currentUser||!membership){status("Join Public Tambayan to share by the fire.",true);setCommunityView("profile");return;}
    $("communityPostKind").value="campfire";
    $("communityPostText").placeholder="Take your time. What’s been weighing on you?";
    $("communityPostButton").textContent="Share by the fire 🔥";
    $("communityComposer").hidden=false;
    $("communityComposer").scrollIntoView({behavior:"smooth",block:"center"});
    $("communityPostText").focus();
  });

  $("publicCommunity").querySelector(".community-main-nav").addEventListener("click", event => {
    const button = event.target.closest("[data-community-view]");
    if (button) setCommunityView(button.dataset.communityView);
  });
  $("communityOpenRoomInbox")?.addEventListener("click", openRoomInboxScreen);
  $("communityFeed").addEventListener("click", async event => {
    const button = event.target.closest("[data-open-community-member]");
    if (!button) return;
    try { await openCommunityMemberProfile(button.dataset.openCommunityMember); }
    catch (error) { status(error.message || "Couldn't open that profile.", true); }
  });
  $("communityDirectory").addEventListener("click", async event => {
    const button = event.target.closest("[data-open-community-member]");
    if (!button) return;
    try { await openCommunityMemberProfile(button.dataset.openCommunityMember); }
    catch (error) { status(error.message || "Couldn't open that profile.", true); }
  });
  $("communityMemberDialog").addEventListener("click", event => {
    if (event.target.closest("[data-close-community-profile]")) $("communityMemberDialog").close?.();
    if (event.target === $("communityMemberDialog")) $("communityMemberDialog").close?.();
  });
  $("communityPrivateInboxRefresh").addEventListener("click", () => {
    window.btRenderPrivateInbox?.($("communityPrivateInboxList"));
  });
  $("communityRoomInboxRefresh").addEventListener("click", () => window.btRenderRoomInbox?.($("communityRoomInboxList")));

  $("communityProfileMessage").addEventListener("click", () => {
    const userId = $("communityProfileMessage").dataset.memberId;
    $("communityMemberDialog").close?.();
    if (userId) window.btOpenDmWithUser?.(userId);
  });

  async function loadFeed() {
    const { data: posts, error } = await client.from("community_posts")
      .select("id,user_id,author_name,author_avatar,content,created_at")
      .order("created_at", { ascending: false }).limit(60);
    if (error) throw error;
    if (!posts.length) {
      allCommunityPosts=[]; allCommunityComments=[]; allCommunityReactions=[];
      $("communityFeed").innerHTML='<p class="community-empty">No posts yet. Start the first conversation.</p>';
      return;
    }
    const ids=posts.map(post=>post.id);
    const [cr,rr]=await Promise.all([
      client.from("community_comments").select("id,post_id,parent_comment_id,user_id,author_name,author_avatar,content,created_at").in("post_id",ids).order("created_at",{ascending:true}),
      client.from("community_reactions").select("id,post_id,reaction").in("post_id",ids)
    ]);
    if(cr.error)throw cr.error;if(rr.error)throw rr.error;
    const [ownPosts,ownVotes,ownReactions]=currentUser?await Promise.all([
      client.from("community_posts").select("id").eq("user_id",currentUser.id).in("id",ids),
      client.from("community_comments").select("id,post_id,content").eq("user_id",currentUser.id).in("post_id",ids),
      client.from("community_reactions").select("post_id,reaction").eq("user_id",currentUser.id).in("post_id",ids)
    ]):[{data:[]},{data:[]},{data:[]}];
    if(ownPosts.error)throw ownPosts.error;if(ownVotes.error)throw ownVotes.error;if(ownReactions.error)throw ownReactions.error;
    myCommunityPostIds=new Set((ownPosts.data||[]).map(item=>String(item.id)));
    myCommunityCommentIds=new Set((ownVotes.data||[]).filter(item=>!isPollVote(item)).map(item=>String(item.id)));
    myCommunityVotes=ownVotes.data||[];
    myCommunityReactions=ownReactions.data||[];
    allCommunityPosts=posts;allCommunityComments=cr.data||[];allCommunityReactions=rr.data||[];
    renderCommunityFeed();
  }

  function renderPostImages(images) {
    if (!Array.isArray(images) || !images.length) return "";
    const safe = images.slice(0, 4).filter(url => typeof url === "string" && /^https:\/\//i.test(url));
    if (!safe.length) return "";
    return '<div class="community-post-images '+(safe.length===1?'single':'')+'">'+safe.map((url,index)=>
      '<button type="button" class="community-image-open" data-community-image="'+escapeText(url)+'" aria-label="View photo '+(index+1)+'"><img src="'+escapeText(url)+'" alt="Photo shared in the Public Tambayan" loading="lazy" decoding="async"></button>'
    ).join("")+'</div>';
  }

  function communityAvatarMarkup(value, className="community-avatar") {
    const raw = String(value || "💜");
    if (/^https:\/\//i.test(raw)) return '<span class="'+className+'"><img src="'+escapeText(raw)+'" alt="" loading="lazy" decoding="async"></span>';
    return '<span class="'+className+'">'+escapeText(raw)+'</span>';
  }

  async function uploadCommunityAvatar(file) {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Choose a JPG, PNG or WebP photo.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Your profile photo must be 5 MB or smaller.");
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = Math.round((bitmap.width-side)/2), sy = Math.round((bitmap.height-side)/2);
    const canvas = document.createElement("canvas");
    canvas.width = 384; canvas.height = 384;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser couldn't prepare that photo.");
    ctx.drawImage(bitmap,sx,sy,side,side,0,0,384,384); bitmap.close?.();
    const blob = await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.76));
    if (!blob) throw new Error("That photo couldn't be compressed.");
    const path = currentUser.id + "/community-avatar.jpg";
    const {error} = await client.storage.from("profile-photos").upload(path,blob,{contentType:"image/jpeg",cacheControl:"31536000",upsert:true});
    if(error) throw error;
    const {data} = client.storage.from("profile-photos").getPublicUrl(path);
    return data.publicUrl + "?v=" + Date.now();
  }

  async function compressCommunityImage(file) {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please choose a JPG, PNG, or WebP image.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Each photo must be 5 MB or smaller.");
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser couldn't prepare that photo.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.74));
    if (!blob) throw new Error("That photo couldn't be compressed. Please try another.");
    return blob;
  }

  async function uploadCommunityPhotos(files) {
    const urls = [];
    for (const file of files) {
      const blob = await compressCommunityImage(file);
      const path = currentUser.id + "/" + Date.now() + "-" + Math.random().toString(36).slice(2) + ".webp";
      const { error } = await client.storage.from("community-post-images").upload(path, blob, {
        contentType: "image/webp", cacheControl: "31536000", upsert: false
      });
      if (error) throw error;
      const { data } = client.storage.from("community-post-images").getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    return urls;
  }

  function renderCommunityHighlights() {
    const prompt = $("communityHighlightPrompt");
    if (prompt) prompt.textContent = dailyPrompt;
    const featured = allCommunityPosts.find(post => {
      const decoded = decodePost(post.content);
      return decoded.meta?.kind !== "goodvibes" && !decoded.meta?.anonymous && String(decoded.body || "").trim();
    });
    const title = $("communityHighlightSpotlight");
    const button = $("communityHighlights")?.querySelector('[data-community-highlight="spotlight"]');
    if (!title || !button) return;
    if (!featured) {
      title.textContent = "The latest community moments will show up here.";
      button.disabled = true;
      button.removeAttribute("data-post-id");
      return;
    }
    const decoded = decodePost(featured.content);
    const excerpt = String(decoded.body || "").replace(/\\s+/g, " ").trim();
    title.textContent = excerpt.length > 118 ? excerpt.slice(0, 115) + "…" : excerpt;
    button.disabled = false;
    button.dataset.postId = String(featured.id);
  }

  async function loadGoodVibesJar() {
    const wall = $("btGoodVibesWall");
    if (!wall) return;
    wall.innerHTML = '<p class="bt-goodvibes-empty">Gathering the good vibes…</p>';
    try {
      const { data, error } = await client.from("community_posts").select("id,user_id,author_name,author_avatar,content,created_at").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      const notes = (data || []).map(post => ({ post, decoded: decodePost(post.content) })).filter(item => item.decoded.meta?.kind === "goodvibes").slice(0, 16);
      if (!notes.length) { wall.innerHTML = '<p class="bt-goodvibes-empty">The jar is still waiting for its first little note. Be the one to start the kindness. 💚</p>'; return; }
      wall.innerHTML = notes.map(({ post, decoded }) => {
        const anonymous = !!decoded.meta?.anonymous;
        const author = anonymous ? "A kind stranger" : (post.author_name || "Tambayan member");
        const stamp = new Date(post.created_at).toLocaleDateString([], { month: "short", day: "numeric" });
        return '<article class="bt-goodvibes-note" style="--note-index:' + notes.indexOf(notes.find(item => item.post.id === post.id)) + '"><p>' + escapeText(decoded.body) + '</p><small>💚 ' + escapeText(author) + ' · ' + escapeText(stamp) + '</small></article>';
      }).join("");
    } catch (error) { console.error("Good Vibes Jar could not load:", error); wall.innerHTML = '<p class="bt-goodvibes-empty">Could not open the jar right now. Please try refreshing.</p>'; }
  }
  $("btGoodVibesClose").addEventListener("click", () => { $("btGoodVibesJar").hidden = true; });
  $("btGoodVibesRefresh").addEventListener("click", loadGoodVibesJar);
  $("btGoodVibesForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (!currentUser || !membership) { status("Join the community first to leave a note.", true); setCommunityView("profile"); return; }
    const input = $("btGoodVibesText"), body = input.value.trim();
    if (!body || body.length > 280 || busy) return;
    const anonymous = $("btGoodVibesAnonymous").checked, send = $("btGoodVibesSend"), message = $("btGoodVibesStatus");
    busy = true; send.disabled = true; message.textContent = "Adding your little note…";
    try {
      const meta = { kind: "goodvibes", anonymous };
      const { error } = await client.from("community_posts").insert({
        user_id: currentUser.id, author_name: anonymous ? "Anonymous" : membership.display_name,
        author_avatar: anonymous ? "🌱" : (membership.avatar || "💜"), content: encodePost(meta, body)
      });
      if (error) throw error;
      input.value = ""; $("btGoodVibesAnonymous").checked = false;
      message.textContent = "Your good vibe is in the jar. Someone might need it today. 💚";
      await loadGoodVibesJar();
    } catch (error) { message.textContent = error.message || "Couldn't add your note. Please try again."; }
    finally { busy = false; send.disabled = false; }
  });

  function renderCommunityFeed() {
    renderCommunityHighlights();
    const inCampfire=activeCommunityFilter==="campfire";
    $("communityCampfireScene").hidden=!inCampfire;
    $("communityHighlights").hidden=inCampfire;
    if(inCampfire)$("btGoodVibesJar").hidden=true;
    const posts=allCommunityPosts.filter(post=>postMatchesFilter(post,decodePost(post.content).meta));
    if(!posts.length){
      const empty=activeCommunityFilter==="saved"?"You haven't saved any posts yet.":"Nothing here yet. Be the first to start this corner.";
      $("communityFeed").innerHTML='<p class="community-empty">'+empty+'</p>';return;
    }
    $("communityFeed").innerHTML=posts.map(post=>{
      const decoded=decodePost(post.content),meta=decoded.meta||{},body=decoded.body;
      const postComments=allCommunityComments.filter(item=>item.post_id===post.id&&!isPollVote(item)&&!isEventRSVP(item));
      const votes=allCommunityComments.filter(item=>item.post_id===post.id&&isPollVote(item));
      const postReactions=allCommunityReactions.filter(item=>item.post_id===post.id);
      const reactionCounts=REACTIONS.map(emoji=>{const count=postReactions.filter(item=>item.reaction===emoji).length;return count?'<span>'+emoji+' '+count+'</span>':"";}).filter(Boolean).join(" ");
      const myReaction=myCommunityReactions.find(item=>item.post_id===post.id);
      const myVote=myCommunityVotes.find(item=>item.post_id===post.id&&isPollVote(item));
      const author=meta.anonymous?"Anonymous":(post.author_name||"Tambayan member");
      const avatar=meta.anonymous?"🕶️":(post.author_avatar||"💜");
      const kindLabels={campfire:"🔥 CAMPFIRE",question:"QUESTION / DISCUSSION",activity:"COMMUNITY ACTIVITY",meme:"😂 MEME TAMBAYAN",poll:"COMMUNITY POLL",event:"📅 TAMBAYAN EVENT",prompt:"DAILY PROMPT",general:"COMMUNITY POST"};
      const campfireTypeLabels={listen:"NEED SOMEONE TO LISTEN",vent:"LET ME LET IT OUT",advice:"OPEN TO ADVICE",win:"SHARING A SMALL WIN"};
      const deleteButton=myCommunityPostIds.has(String(post.id))?'<button class="secondary" data-delete-post="'+post.id+'" type="button">Delete</button>':"";
      const saved=savedPostIds.includes(String(post.id));
      const renderComment=(comment,isReply=false)=>{
        const anon=comment.author_name==="Anonymous";
        const canDelete=myCommunityCommentIds.has(String(comment.id))||myCommunityPostIds.has(String(post.id));
        const replies=postComments.filter(item=>String(item.parent_comment_id||"")===String(comment.id));
        const replyMarkup=!isReply?replies.map(reply=>renderComment(reply,true)).join(""):"";
        const replyForm=membership&&!isReply?'<form class="community-comment-form community-reply-form" data-reply-form="'+comment.id+'" data-post-id="'+post.id+'" hidden><input maxlength="500" name="comment" placeholder="Write a reply..." required><label><input type="checkbox" name="anonymous" style="width:auto"> Reply anonymously</label><button type="submit">Reply</button><button class="secondary" type="button" data-cancel-reply>Cancel</button></form>':"";
        const commenter = anon ? "🕶️ Anonymous" : escapeText((comment.author_avatar||"💜")+" "+comment.author_name);
        const commenterLabel = !anon && comment.user_id ? '<button type="button" class="community-author-open community-comment-author" data-open-community-member="'+escapeText(comment.user_id)+'">'+commenter+'</button>' : '<b>'+commenter+'</b>';
        return '<div class="community-comment'+(isReply?' community-comment-reply':'')+'" data-comment-id="'+comment.id+'">'+commenterLabel+' '+escapeText(comment.content)+(canDelete?' <button type="button" class="secondary community-delete-comment" data-delete-comment="'+comment.id+'" aria-label="Delete comment">Delete</button>':"")+(membership&&!isReply?' <button type="button" class="secondary" data-show-reply="'+comment.id+'">↳ Reply</button>':"")+'<small>'+escapeText(formatDate(comment.created_at))+'</small>'+replyForm+replyMarkup+'</div>';
      };
      const commentsMarkup=postComments.filter(comment=>!comment.parent_comment_id).map(comment=>renderComment(comment)).join("");
      let pollMarkup="";
      if(meta.kind==="poll"&&Array.isArray(meta.options)){
        const total=votes.length;
        pollMarkup='<div class="community-poll">'+meta.options.map((option,index)=>{
          const count=votes.filter(v=>pollVoteIndex(v)===index).length;
          const pct=total?Math.round(count/total*100):0;
          return '<button class="community-poll-option" type="button" data-poll-vote="'+post.id+'" data-poll-option="'+index+'" '+(myVote?'disabled':'')+'><span>'+escapeText(option)+'</span><b>'+count+' · '+pct+'%</b></button>';
        }).join("")+'<p class="community-muted">'+total+' vote'+(total===1?"":"s")+(myVote?" · You voted":"")+'</p></div>';
      }
      const authorMarkup = meta.anonymous || !post.user_id
        ? communityAvatarMarkup(avatar)+'<span><b>'+escapeText(author)+'</b><small>'+escapeText(formatDate(post.created_at))+'</small></span>'
        : '<button type="button" class="community-author-open community-post-author-open" data-open-community-member="'+escapeText(post.user_id)+'">'+communityAvatarMarkup(avatar)+'<span><b>'+escapeText(author)+'</b><small>'+escapeText(formatDate(post.created_at))+' · View profile</small></span></button>';
      const campfirePost=meta.kind==="campfire";
      const campfireQuick=campfirePost?'<div class="campfire-quick-reactions"><button type="button" data-react-post="'+post.id+'" data-reaction="🫶" class="'+(myReaction?.reaction==="🫶"?"selected":"")+'">🫶 I’m here</button><button type="button" data-react-post="'+post.id+'" data-reaction="💜" class="'+(myReaction?.reaction==="💜"?"selected":"")+'">💜 Sending warmth</button><button type="button" data-react-post="'+post.id+'" data-reaction="🤍" class="'+(myReaction?.reaction==="🤍"?"selected":"")+'">🤍 Listening</button></div>':"";
      const campfireType=campfirePost?'<span class="campfire-post-type">'+escapeText(campfireTypeLabels[meta.supportType]||"SHARED BY THE FIRE")+'</span>':"";
      return '<article class="community-post'+(campfirePost?' campfire-post':'')+'" data-post-id="'+post.id+'"><div class="community-author">'+authorMarkup+'</div><span class="community-kind">'+escapeText(kindLabels[meta.kind]||"COMMUNITY POST")+'</span>'+campfireType+'<div class="community-post-content">'+escapeText(body)+'</div>'+renderPostImages(meta.images)+pollMarkup+campfireQuick+'<div class="community-actions"><button class="secondary" data-react-picker="'+post.id+'" type="button" aria-expanded="false">'+(myReaction?escapeText(myReaction.reaction)+" React":"❤️ React")+'</button><span class="community-muted">'+reactionCounts+'</span><button class="secondary community-save" data-save-post="'+post.id+'" type="button" aria-pressed="'+saved+'">'+(saved?"🔖 Saved":"🔖 Save")+'</button>'+deleteButton+'</div><div class="community-reaction-picker" data-reaction-picker="'+post.id+'" hidden>'+REACTIONS.map(emoji=>'<button type="button" data-react-post="'+post.id+'" data-reaction="'+emoji+'" class="'+(myReaction?.reaction===emoji?"selected":"")+'" aria-label="React with '+emoji+'" aria-pressed="'+(myReaction?.reaction===emoji)+'">'+emoji+'</button>').join("")+'</div><div class="community-comments">'+(commentsMarkup||'<p class="community-muted">No comments yet.</p>')+'</div>'+(membership?'<form class="community-comment-form" data-comment-form="'+post.id+'"><input maxlength="500" name="comment" placeholder="Write a comment..." required><label><input type="checkbox" name="anonymous" style="width:auto"> Comment anonymously</label><button type="submit">Comment</button></form>':"")+'</article>';
    }).join("");
  }

  async function refreshAll() {
    $("communityRefresh").disabled = true;

    try {
      await Promise.all([loadFeed(), loadDirectory()]);
    } catch (error) {
      console.error("Community refresh failed:", error);
      $("communityFeed").innerHTML =
        `<p class="community-empty">Couldn't load the community feed: ${escapeText(error.message)}</p>`;
      status(error.message || "Couldn't refresh community.", true);
    } finally {
      $("communityRefresh").disabled = false;
    }
  }

  if ($("communityNicknamePicker")) $("communityNicknamePicker").addEventListener("click", event => {
    const button = event.target.closest("[data-nickname-emoji]");
    if (!button) return;

    const input = $("communityName");
    const emoji = button.dataset.nicknameEmoji;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;

    const nextValue =
      input.value.slice(0, start) + emoji + input.value.slice(end);

    if (nextValue.length > 24) {
      status("Nickname must be 24 characters or fewer.", true);
      return;
    }

    input.value = nextValue;
    const cursor = start + emoji.length;
    input.focus();
    input.setSelectionRange(cursor, cursor);
  });

  $("communityAvatarPhotoInput").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file || !currentUser) return;
    $("communityAvatarPhotoStatus").textContent = "Uploading photo…";
    try {
      const url = await uploadCommunityAvatar(file);
      $("communityAvatar").value = url;
      $("communityAvatarPhotoPreview").innerHTML = communityAvatarMarkup(url,"community-avatar-photo");
      $("communityAvatarPhotoStatus").textContent = "Photo ready · Save your profile to apply it";
    } catch(error) {
      $("communityAvatarPhotoStatus").textContent = error.message || "Photo upload failed.";
    }
  });

  if ($("communityAvatarPicker")) $("communityAvatarPicker").addEventListener("click", event => {
    const button = event.target.closest("[data-avatar-emoji]");
    if (!button) return;

    $("communityAvatar").value = button.dataset.avatarEmoji;
    updateAvatarPickerSelection();
  });

  $("communityJoinButton").addEventListener("click", async () => {
    if (!currentUser || busy) return;

    const name = $("communityName").value.trim();
    const avatar = $("communityAvatar").value.trim() || "💜";

    if (!name) return status("Please choose a public nickname first.", true);
    if (name.length > 24) return status("Nickname must be 24 characters or fewer.", true);

    busy = true;
    $("communityJoinButton").disabled = true;

    try {
      const { data, error } = await client.from("community_members").upsert({
        user_id: currentUser.id,
        display_name: name,
        avatar: avatar.startsWith("https://") ? avatar.slice(0, 2048) : avatar.slice(0, 8)
      }, { onConflict: "user_id" }).select().single();

      if (error) throw error;

      const wasEditing = editingProfile;
      membership = data;
      editingProfile = false;
      setMemberUI();
      window.btUpdateSocialIdentity?.(data);

      status(wasEditing
        ? "Profile updated and synced with chat! 💜"
        : "Welcome to the community! Your profile is now used in chat too. 💜");

      await refreshAll();
    } catch (error) {
      status(error.message || "Couldn't save your community profile.", true);
    } finally {
      busy = false;
      $("communityJoinButton").disabled = false;
    }
  });

  function openCommunityProfileEditor() {
    if (!membership) return;
    editingProfile = true;
    setMemberUI();
    status("Make your changes, then tap Save Profile.");
    $("communityName").focus();
  }

  $("communityEditProfileButton").addEventListener("click", openCommunityProfileEditor);
  $("communityProfileToggle").addEventListener("click", openCommunityProfileEditor);

  $("communityCancelEdit").addEventListener("click", () => {
    editingProfile = false;
    setMemberUI();
    status("Profile editing cancelled.");
  });

  $("communityLeaveButton").addEventListener("click", async () => {
    if (!currentUser || !membership || busy) return;

    if (!window.confirm("Leave the public community? Your existing posts and comments will remain visible.")) return;

    busy = true;

    try {
      const { error } = await client.from("community_members")
        .delete()
        .eq("user_id", currentUser.id);

      if (error) throw error;

      membership = null;
      editingProfile = false;
      setMemberUI();

      status("You left the community. Your existing posts remain visible.");
      await refreshAll();
    } catch (error) {
      status(error.message || "Couldn't leave the community.", true);
    } finally {
      busy = false;
    }
  });

  $("communityDailyPrompt").textContent=dailyPrompt;
  $("communityUsePrompt").addEventListener("click",()=>{
    $("communityPostKind").value="prompt";
    $("communityPostText").value=dailyPrompt+"\n\n";
    $("communityPostText").focus();
  });
  $("communityPostKind").addEventListener("change",()=>{
    const kind=$("communityPostKind").value;
    $("communityPollBuilder").hidden=kind!=="poll";
    if(kind==="poll")$("communityPostText").placeholder="Add a little context (optional)...";
    else if(kind==="campfire"){$("communityPostText").placeholder="Take your time. What’s been weighing on you?";$("communityPostButton").textContent="Share by the fire 🔥";}
    else $("communityPostText").placeholder="What's on your mind, sis?";
  });
  $("publicCommunity").querySelector(".community-tabs").addEventListener("click",event=>{
    const button=event.target.closest("[data-community-filter]");if(!button)return;
    activeCommunityFilter=button.dataset.communityFilter;
    $("publicCommunity").querySelectorAll("[data-community-filter]").forEach(item=>item.setAttribute("aria-pressed",String(item===button)));
    if(activeCommunityFilter==="campfire"){$("communityPostKind").value="campfire";$("communityPostText").placeholder="Take your time. What’s been weighing on you?";$("communityPostButton").textContent="Share by the fire 🔥";}
    else if($("communityPostKind").value==="campfire")$("communityPostKind").value="general";
    renderCommunityFeed();
  });
  $("communityHighlights").addEventListener("click", event => {
    const button = event.target.closest("[data-community-highlight]");
    if (!button) return;
    const action = button.dataset.communityHighlight;
    if (action === "good-vibes") {
      if (!currentUser || !membership) { status("Join the community first to leave a note in the Good Vibes Jar.", true); setCommunityView("profile"); return; }
      $("btGoodVibesJar").hidden = false;
      $("btGoodVibesJar").classList.remove("bt-jar-opening");
      void $("btGoodVibesJar").offsetWidth;
      $("btGoodVibesJar").classList.add("bt-jar-opening");
      $("btGoodVibesJar").scrollIntoView({ behavior: "smooth", block: "start" });
      loadGoodVibesJar();
      return;
    }
    if (action === "prompt") {
      if (!currentUser || !membership) {
        status("Join the community to start a post with today's prompt.", true);
        setCommunityView("profile");
        return;
      }
      $("communityPostKind").value = "prompt";
      $("communityPostText").value = dailyPrompt + "\\n\\n";
      $("communityPostText").focus();
      $("communityComposer").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (action === "memes") {
      activeCommunityFilter = "memes";
      $("publicCommunity").querySelectorAll("[data-community-filter]").forEach(item => item.setAttribute("aria-pressed", String(item.dataset.communityFilter === "memes")));
      renderCommunityFeed();
      $("communityFeed").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (action === "spotlight" && button.dataset.postId) {
      if (activeCommunityFilter !== "all") {
        activeCommunityFilter = "all";
        $("publicCommunity").querySelectorAll("[data-community-filter]").forEach(item => item.setAttribute("aria-pressed", String(item.dataset.communityFilter === "all")));
        renderCommunityFeed();
      }
      const target = $("communityFeed").querySelector('[data-post-id="' + CSS.escape(button.dataset.postId) + '"]');
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.classList.add("bt-community-spotlight");
        setTimeout(() => target.classList.remove("bt-community-spotlight"), 2200);
      }
    }
  });
  const communityPhotoInput = $("communityPhotoInput");
  const communityPhotoPreview = $("communityPhotoPreview");
  if (communityPhotoInput) {
    communityPhotoInput.addEventListener("change", () => {
      const files = [...(communityPhotoInput.files || [])];
      communityPhotoPreview.replaceChildren();
      if (files.length > 4) {
        communityPhotoInput.value = "";
        return status("You can add up to 4 photos per post.", true);
      }
      for (const file of files) {
        if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
          communityPhotoInput.value = "";
          communityPhotoPreview.replaceChildren();
          return status("Use JPG, PNG or WebP photos up to 5 MB each.", true);
        }
        const image = document.createElement("img");
        image.alt = "Photo preview";
        image.src = URL.createObjectURL(file);
        image.onload = () => URL.revokeObjectURL(image.src);
        communityPhotoPreview.appendChild(image);
      }
      status(files.length ? files.length + " photo" + (files.length === 1 ? "" : "s") + " ready to share." : "");
    });
  }

  $("communityPostButton").addEventListener("click", async () => {
    if (!membership || !currentUser || busy) return;
    const kind=$("communityPostKind").value;
    let body=$("communityPostText").value.trim();
    let meta={kind,anonymous:$("communityAnonymous").checked};
    if(kind==="campfire")meta.supportType=$("campfireSupportType").value||"listen";
    if(kind==="poll"){
      const question=$("communityPollQuestion").value.trim();
      const options=[...$("communityPollBuilder").querySelectorAll(".community-poll-choice")].map(input=>input.value.trim()).filter(Boolean);
      if(!question||options.length<2)return status("Add a poll question and at least two options.",true);
      if(new Set(options.map(x=>x.toLowerCase())).size!==options.length)return status("Poll options must be different.",true);
      meta.options=options.slice(0,4);body=question+(body?"\n\n"+body:"");
    }
    const selectedPhotos = [...(communityPhotoInput?.files || [])];
    if(!body && !selectedPhotos.length && kind !== "poll")return status("Write something or add a photo before sharing.",true);
    if(selectedPhotos.length > 4)return status("You can add up to 4 photos per post.",true);
    if(body.length>850)return status("Please keep the post under 850 characters.",true);
    busy=true;$("communityPostButton").disabled=true;
    try{
      const anonymous=meta.anonymous;
      if (selectedPhotos.length) {
        status("Preparing and uploading your photos…");
        meta.images = await uploadCommunityPhotos(selectedPhotos);
      }
      status(anonymous ? "Publishing your post anonymously…" : "Publishing your post…");
      const {error}=await client.from("community_posts").insert({
        user_id:currentUser.id,
        author_name:anonymous?"Anonymous":membership.display_name,
        author_avatar:anonymous?"🕶️":(membership.avatar||"💜"),
        content:encodePost(meta,body)
      });
      if(error)throw error;
      $("communityPostText").value="";$("communityPollQuestion").value="";
      if (communityPhotoInput) communityPhotoInput.value = "";
      if (communityPhotoPreview) communityPhotoPreview.replaceChildren();
      $("communityPollBuilder").querySelectorAll("input").forEach(input=>input.value="");
      $("communityAnonymous").checked=false;$("communityPostKind").value="general";$("communityPollBuilder").hidden=true;$("communityPostButton").textContent="Share with the community ✦";
      status("Your post is live! ✨");activeCommunityFilter="all";
      $("publicCommunity").querySelectorAll("[data-community-filter]").forEach(item=>item.setAttribute("aria-pressed",String(item.dataset.communityFilter==="all")));
      await refreshAll();
    }catch(error){status(error.message||"Couldn't publish your post.",true);}
    finally{busy=false;$("communityPostButton").disabled=false;}
  });

  // Community post reactions and deletion
  $("communityFeed").addEventListener("click", async event => {
    const pickerToggle = event.target.closest("[data-react-picker]");
    const reactionButton = event.target.closest("[data-react-post]");
    const deleteButton = event.target.closest("[data-delete-post]");
    const deleteCommentButton = event.target.closest("[data-delete-comment]");
    const replyToggle = event.target.closest("[data-show-reply]");
    const cancelReply = event.target.closest("[data-cancel-reply]");
    const saveButton = event.target.closest("[data-save-post]");
    const voteButton = event.target.closest("[data-poll-vote]");
    const imageButton = event.target.closest("[data-community-image]");

    if (replyToggle) {
      if (!currentUser || !membership) { status("Join the community to reply.", true); return; }
      const form=replyToggle.closest(".community-comment")?.querySelector(".community-reply-form");
      if(form){form.hidden=!form.hidden;if(!form.hidden)form.elements.comment.focus();}
      return;
    }
    if (cancelReply) {
      const form=cancelReply.closest(".community-reply-form");
      if(form){form.reset();form.hidden=true;}
      return;
    }

    if (imageButton) {
      const url = imageButton.dataset.communityImage;
      let viewer = document.getElementById("communityImageViewer");
      if (!viewer) {
        viewer = document.createElement("dialog");
        viewer.id = "communityImageViewer";
        viewer.className = "community-image-viewer";
        viewer.innerHTML = '<button type="button" class="community-image-close" aria-label="Close photo">✕</button><img alt="Expanded community photo">';
        document.body.appendChild(viewer);
        viewer.querySelector("button").addEventListener("click", () => viewer.close());
        viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close(); });
      }
      viewer.querySelector("img").src = url;
      viewer.showModal();
      return;
    }

    // Open or close the reaction picker
    if (pickerToggle) {
      if (!currentUser || !membership) {
        status("Join the community to react.", true);
        return;
      }

      const post = pickerToggle.closest(".community-post");
      const picker = post?.querySelector(".community-reaction-picker");

      if (picker) {
        picker.hidden = !picker.hidden;
        pickerToggle.setAttribute("aria-expanded", String(!picker.hidden));
      }

      return;
    }

    if(saveButton){
      const id=String(saveButton.dataset.savePost);
      savedPostIds=savedPostIds.includes(id)?savedPostIds.filter(item=>item!==id):[...savedPostIds,id];
      persistSavedPosts();renderCommunityFeed();return;
    }
    if(voteButton){
      if(!currentUser||!membership||busy)return;
      const postId=Number(voteButton.dataset.pollVote),option=Number(voteButton.dataset.pollOption);
      const already=myCommunityVotes.some(item=>item.post_id===postId&&isPollVote(item));
      if(already)return status("You've already voted in this poll.",true);
      busy=true;
      try{
        const {error}=await client.from("community_comments").insert({post_id:postId,user_id:currentUser.id,author_name:"Anonymous",author_avatar:"🕶️",content:"__BT_POLL_VOTE__:"+option});
        if(error)throw error;
        status("Vote counted! 💜");await refreshAll();
      }catch(error){status(error.message||"Couldn't save your vote.",true);}
      finally{busy=false;}
      return;
    }
    if (deleteCommentButton) {
      if (!currentUser || !membership || busy) return;
      if (!window.confirm("Delete this comment?")) return;
      busy = true;
      try {
        const { error } = await client.from("community_comments").delete().eq("id", Number(deleteCommentButton.dataset.deleteComment));
        if (error) throw error;
        status("Comment deleted.");
        await refreshAll();
      } catch (error) { status(error.message || "Could not delete that comment.", true); }
      finally { busy = false; }
      return;
    }
    if (!reactionButton && !deleteButton) return;
    if (!currentUser || !membership) return;
    if (reactionButton ? reactionBusy : busy) return;

    // Confirm deletion before starting the action
    if (deleteButton && !window.confirm(
      "Delete this post? Its comments and reactions will also be removed."
    )) return;

    if (reactionButton) {
      reactionBusy = true;
      const post = reactionButton.closest(".community-post");
      const picker = post?.querySelector(".community-reaction-picker");
      if (picker) picker.hidden = true;
      const toggle = post?.querySelector("[data-react-picker]");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    } else busy = true;

    try {
      if (reactionButton) {
        const postId = Number(reactionButton.dataset.reactPost);
        const emoji = reactionButton.dataset.reaction;

        if (!REACTIONS.includes(emoji)) {
          throw new Error("That reaction is not supported.");
        }

        const { data: existing, error: findError } = await client
          .from("community_reactions")
          .select("id,reaction")
          .eq("post_id", postId)
          .eq("user_id", currentUser.id)
          .maybeSingle();

        if (findError) throw findError;

        if (existing && existing.reaction === emoji) {
          const { error } = await client.from("community_reactions").delete().eq("id", existing.id);
          if (error) throw error;
          allCommunityReactions = allCommunityReactions.filter(item => !(item.post_id === postId && item.reaction === emoji));
          myCommunityReactions = myCommunityReactions.filter(item => item.post_id !== postId);
        } else if (existing) {
          const { error } = await client.from("community_reactions").update({ reaction: emoji }).eq("id", existing.id);
          if (error) throw error;
          allCommunityReactions = allCommunityReactions.map(item => item.post_id === postId && item.reaction === existing.reaction ? {...item, reaction: emoji} : item);
          myCommunityReactions = myCommunityReactions.map(item => item.post_id === postId ? {...item, reaction: emoji} : item);
        } else {
          const { error } = await client.from("community_reactions").insert({ post_id: postId, user_id: currentUser.id, reaction: emoji });
          if (error) throw error;
          window.btPushActivityNotification?.("community_reaction", "community_post", postId);
          allCommunityReactions = [...allCommunityReactions, {post_id: postId, reaction: emoji}];
          myCommunityReactions = [...myCommunityReactions, {post_id: postId, reaction: emoji}];
        }
        renderCommunityFeed();
        status("Reaction saved 💜");

      } else if (deleteButton) {
        const { error } = await client
          .from("community_posts")
          .delete()
          .eq("id", Number(deleteButton.dataset.deletePost))
          .eq("user_id", currentUser.id);

        if (error) throw error;

        status("Post deleted.");
        await refreshAll();
      }

    } catch (error) {
      status(error.message || "That action couldn't be completed.", true);
    } finally {
      if (reactionButton) reactionBusy = false;
      else busy = false;
    }
  });

  $("communityFeed").addEventListener("submit", async event => {
    const form = event.target.closest("[data-comment-form], [data-reply-form]");

    if (!form) return;
    event.preventDefault();
    if (!membership || !currentUser) { status("Please sign in and join the community to comment.", true); return; }
    if (busy) { status("Please wait for the current action to finish.", true); return; }

    const input = form.elements.comment;
    const content = input.value.trim();

    if (!content) return;

    busy = true;

    try {
      const anonymous=!!form.elements.anonymous?.checked;
      const isReply=!!form.dataset.replyForm;
      const postId=Number(isReply?form.dataset.postId:form.dataset.commentForm);
      const payload={
        post_id: postId,
        user_id: currentUser.id,
        author_name: anonymous ? "Anonymous" : membership.display_name,
        author_avatar: anonymous ? "🕶️" : (membership.avatar || "💜"),
        content
      };
      if(isReply)payload.parent_comment_id=Number(form.dataset.replyForm);
      const { error } = await client.from("community_comments").insert(payload);

      if (error) throw error;
      if(isReply)window.btPushActivityNotification?.("community_reply", "community_post", postId);
      else window.btPushActivityNotification?.("community_comment", "community_post", postId);

      status(isReply?"Reply added.":"Comment added.");
      await refreshAll();
    } catch (error) {
      status(error.message || "Couldn't add your comment.", true);
    } finally {
      busy = false;
    }
  });

  $("communityRefresh").addEventListener("click", refreshAll);

  function focusRequestedCommunityPost() {
    const params = new URLSearchParams(location.search);
    const postId = params.get("openPost");
    if (!postId) return;
    const focus = () => {
      const target = document.querySelector('#publicCommunity .community-post[data-post-id="' + CSS.escape(postId) + '"]');
      if (!target) return false;
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.classList.add("bt-notification-focus");
      const url = new URL(location.href);
      url.searchParams.delete("openPost");
      history.replaceState(history.state, "", url.href);
      return true;
    };
    setTimeout(() => { if (!focus()) setTimeout(focus, 700); }, 350);
  }

  let communityInitializedUserId = null;
  let communityPendingSession = null;
  let communityVisibilityObserver = null;
  let communityScrollFallbackAttached = false;

  function isCommunitySectionInView() {
    if (!section || section.hidden || !section.getClientRects().length) return false;
    const rect = section.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  }

  async function startWithSession(session) {
    currentUser = session?.user || null;

    if (!currentUser) {
      status("Connecting to the tambayan account…");
      return;
    }

    communityPendingSession = session;
    if (communityInitializedUserId === currentUser.id) return;

    // Public Tambayan is below the main Lounge. Do not fetch its feed or
    // directory during ordinary app startup; initialize when the section is
    // actually brought into view.
    if (!isCommunitySectionInView()) {
      if ("IntersectionObserver" in window) {
        if (!communityVisibilityObserver) {
          communityVisibilityObserver = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting) && communityPendingSession) {
              startWithSession(communityPendingSession);
            }
          }, { rootMargin: "80px" });
          communityVisibilityObserver.observe(section);
        }
      } else if (!communityScrollFallbackAttached) {
        communityScrollFallbackAttached = true;
        window.addEventListener("scroll", () => {
          if (isCommunitySectionInView() && communityPendingSession) {
            startWithSession(communityPendingSession);
          }
        }, { passive: true });
      }
      return;
    }

    communityInitializedUserId = currentUser.id;
    try {
      await loadMembership();
      await refreshAll();
      focusRequestedCommunityPost();

      if (!membership) {
        status("You're browsing as a visitor. Join if you'd like to participate.");
      }
    } catch (error) {
      communityInitializedUserId = null;
      console.error("Community initialization failed:", error);
      status(error.message || "Community couldn't initialize.", true);
    }
  }

  // The old public-profile emoji picker and large join panel stay tucked away.
  // Existing memberships remain valid; signed-in members retain posting access.


  // Member profiles feel like a small personal corner of the community.
  // Presentation-only: keep the existing profile data, post query and DM action intact.
  const profileCornerStyle = document.createElement("style");
  profileCornerStyle.textContent = String.raw`
    #publicCommunity .community-profile-dialog{
      width:min(680px,calc(100vw - 24px));
      max-width:680px;
      max-height:min(88dvh,860px);
      border:1px solid rgba(218,190,255,.52);
      border-radius:26px;
      background:linear-gradient(155deg,#211a32 0%,#181526 100%);
      box-shadow:0 28px 90px rgba(4,2,12,.72),0 0 0 1px rgba(255,255,255,.035) inset;
      scrollbar-width:thin;
      scrollbar-color:#9f7bc5 #211a32;
    }
    #publicCommunity .community-profile-dialog::backdrop{
      background:rgba(7,4,16,.78);
      backdrop-filter:blur(9px);
    }
    #publicCommunity .community-profile-cover{
      position:relative;
      isolation:isolate;
      overflow:hidden;
      padding:28px 26px 23px;
      min-height:190px;
      background:
        radial-gradient(ellipse at 15% 115%,rgba(255,190,204,.22),transparent 42%),
        radial-gradient(ellipse at 83% 8%,rgba(205,170,255,.32),transparent 40%),
        linear-gradient(132deg,#403052 0%,#29223e 54%,#263848 100%);
    }
    #publicCommunity .community-profile-cover:before{
      content:"";
      position:absolute;
      z-index:-1;
      inset:0;
      opacity:.52;
      pointer-events:none;
      background-image:
        radial-gradient(circle at 12% 23%,#fff 0 1px,transparent 1.8px),
        radial-gradient(circle at 29% 68%,#f6d9ff 0 1px,transparent 2px),
        radial-gradient(circle at 57% 17%,#fff 0 1px,transparent 2px),
        radial-gradient(circle at 76% 55%,#fff 0 1px,transparent 2px),
        radial-gradient(circle at 92% 31%,#f5d5ff 0 1px,transparent 2px);
      background-size:113px 91px,151px 123px,173px 137px,127px 109px,191px 149px;
      animation:community-profile-stars 16s linear infinite;
    }
    #publicCommunity .community-profile-cover:after{
      content:"";
      position:absolute;
      z-index:-1;
      width:116px;height:116px;
      right:8%;top:12px;
      border-radius:50%;
      background:radial-gradient(circle at 38% 35%,#fff8 0 2%,#e7d4ff 4%,#bda3e9 48%,#9d83c7 70%,transparent 72%);
      opacity:.24;
      filter:blur(.2px);
      box-shadow:0 0 48px #d4b3ff55;
      pointer-events:none;
    }
    #publicCommunity .community-profile-close{
      position:relative;
      z-index:2;
      float:right;
      margin:0 0 12px 12px;
      border:1px solid #ffffff38;
      border-radius:999px;
      padding:8px 12px;
      background:#171226aa;
      color:#fff;
      backdrop-filter:blur(8px);
    }
    #publicCommunity .community-profile-head,
    #publicCommunity .community-profile-actions{position:relative;z-index:1}
    #publicCommunity .community-profile-head{gap:18px;padding-top:30px}
    #publicCommunity .community-profile-avatar{
      position:relative;
      width:94px;height:94px;flex:0 0 94px;
      border:3px solid #f2ddff;
      background:linear-gradient(145deg,#a88acb,#59466f);
      box-shadow:0 0 0 6px rgba(228,196,255,.12),0 12px 30px #09051288,0 0 30px #d5b2ff55;
      font-size:42px;
    }
    #publicCommunity .community-profile-avatar:after{
      content:"";
      position:absolute;inset:-9px;
      border:1px solid rgba(238,213,255,.38);
      border-radius:50%;
      pointer-events:none;
    }
    #publicCommunity .community-profile-meta h3{
      color:#fff8ff;
      font-family:Georgia,serif;
      font-size:clamp(22px,4vw,30px);
      letter-spacing:.01em;
      text-shadow:0 2px 15px #10091d99;
    }
    #publicCommunity .community-profile-meta h3:before{
      content:"A LITTLE CORNER OF THE TAMBAYAN";
      display:block;
      margin-bottom:7px;
      color:#e6c9ff;
      font-family:inherit;
      font-size:9px;
      font-weight:800;
      letter-spacing:.2em;
    }
    #publicCommunity #communityProfileJoined{
      color:#e0d2ef;
      font-size:11px;
    }
    #publicCommunity .community-profile-actions{margin-top:20px}
    #publicCommunity .community-profile-actions button{
      min-height:42px;
      padding:10px 17px;
      border:1px solid #f1d9ff66;
      border-radius:13px;
      background:linear-gradient(115deg,#e2c4ff,#bd9be9 55%,#e9b9d0);
      color:#241632;
      box-shadow:0 7px 18px #10091d66;
    }
    #publicCommunity .community-profile-body{padding:22px 26px 28px}
    #publicCommunity .community-profile-body h4{
      display:flex;
      align-items:center;
      gap:9px;
      margin:0 0 15px;
      color:#f4eaff;
      font-family:Georgia,serif;
      font-size:19px;
    }
    #publicCommunity .community-profile-body h4:before{
      content:"✦";
      color:#d9b5ff;
      font-family:Arial,sans-serif;
      font-size:15px;
    }
    #publicCommunity .community-profile-post{
      position:relative;
      padding:17px 18px;
      margin:0 0 12px;
      overflow:hidden;
      border:1px solid rgba(213,185,244,.2);
      border-radius:17px;
      background:linear-gradient(135deg,rgba(255,255,255,.075),rgba(255,255,255,.025));
      box-shadow:0 8px 22px rgba(5,3,14,.16),inset 0 1px rgba(255,255,255,.035);
    }
    #publicCommunity .community-profile-post .community-muted{
      color:#c6addd;
      font-size:10px;
      letter-spacing:.04em;
    }
    #publicCommunity .community-profile-post .community-post-content{
      margin:8px 0 0;
      color:#f5effb;
      font-size:13px;
      line-height:1.75;
      overflow-wrap:anywhere;
    }
    #publicCommunity .community-profile-post .community-post-images{margin-top:13px}
    #publicCommunity .community-profile-post .community-post-images img{
      border:1px solid #ffffff20;
      border-radius:13px;
    }
    #publicCommunity #communityProfilePosts>.community-empty{
      border:1px dashed #c7a5eb55;
      background:rgba(198,165,255,.055);
    }
    @keyframes community-profile-stars{
      from{transform:translate3d(0,0,0)}
      to{transform:translate3d(-22px,12px,0)}
    }
    @media(max-width:520px){
      #publicCommunity .community-profile-dialog{
        width:calc(100vw - 18px);
        max-height:90dvh;
        border-radius:21px;
      }
      #publicCommunity .community-profile-cover{padding:20px 17px 18px;min-height:172px}
      #publicCommunity .community-profile-head{gap:13px;padding-top:27px}
      #publicCommunity .community-profile-avatar{width:76px;height:76px;flex-basis:76px;font-size:34px}
      #publicCommunity .community-profile-meta h3{font-size:22px}
      #publicCommunity .community-profile-meta h3:before{font-size:8px;letter-spacing:.14em}
      #publicCommunity .community-profile-body{padding:18px 16px 22px}
      #publicCommunity .community-profile-post{padding:14px}
    }
    @media(prefers-reduced-motion:reduce){
      #publicCommunity .community-profile-cover:before{animation:none}
    }
  `;
  document.head.appendChild(profileCornerStyle);

  client.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      currentUser = session.user;
      setTimeout(() => startWithSession(session), 0);
    }
  });

  client.auth.getSession().then(({ data, error }) => {
    if (error) {
      status(error.message, true);
    } else if (data.session) {
      startWithSession(data.session);
    } else {
      status("Connecting to the tambayan account…");
    }
  });
})();
