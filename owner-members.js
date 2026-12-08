(() => {
  "use strict";
  const OWNER = "glydelarat@gmail.com";
  const FUNCTION_URL = "https://lieisalrqexbqvgjwekv.supabase.co/functions/v1/owner-members-directory";
  const $ = (id) => document.getElementById(id);
  let members = [];

  function addStyles() {
    if ($("ownerMembersStyles")) return;
    const style = document.createElement("style");
    style.id = "ownerMembersStyles";
    style.textContent = `
      #ownerMembersLaunch{display:none;box-sizing:border-box;flex:0 0 34px;width:34px;height:34px;min-width:34px;min-height:34px;margin:0 2px;padding:0;border:1px solid rgba(188,163,237,.58);border-radius:10px;background:linear-gradient(135deg,#30204f,#674b91);color:#fff;font-family:Arial,sans-serif;font-size:19px;font-weight:700;line-height:1;box-shadow:0 2px 8px #24153c44;cursor:pointer;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;-webkit-tap-highlight-color:transparent}
      .top-actions #ownerMembersLaunch{display:inline-flex!important;flex:0 0 34px!important;width:34px!important;min-width:34px!important}
      .top-actions #ownerMembersLaunch:hover{filter:brightness(1.14);border-color:#d7c4ff}
      .top-actions #ownerMembersLaunch:focus-visible{outline:2px solid #e1c5ff;outline-offset:3px}
      @media(max-width:600px){.top-actions #ownerMembersLaunch{flex:0 0 30px!important;width:30px!important;height:30px!important;min-width:30px!important;min-height:30px!important;margin:0;padding:0;font-size:17px;border-radius:9px}}
      .owner-settings-modal{position:fixed;inset:0;z-index:10000;background:#100b1dcc;backdrop-filter:blur(9px);display:none;align-items:center;justify-content:center;padding:14px}
      .owner-settings-modal.open{display:flex}
      .owner-settings-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
      .owner-settings-tile{display:grid;grid-template-columns:42px 1fr;gap:5px 12px;align-items:center;text-align:left;padding:16px;border:1px solid #9277b8;border-radius:15px;background:#ffffff10;color:#fff;cursor:pointer}
      .owner-settings-tile>span{grid-row:span 2;font-size:28px}
      .owner-settings-tile strong{font-size:14px}
      .owner-settings-tile small{color:#c8b9dc;line-height:1.45}
      #ownerMembersModal{position:fixed;inset:0;z-index:10000;background:#100b1dcc;backdrop-filter:blur(9px);display:none;align-items:center;justify-content:center;padding:14px}
      #ownerMembersModal.open{display:flex}
      .owner-members-card{width:min(960px,100%);max-height:88dvh;overflow:auto;background:linear-gradient(150deg,#211833,#302247);color:#f8f2ff;border:1px solid #9277b8;border-radius:22px;padding:20px;box-shadow:0 24px 90px #0009}
      .owner-members-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .owner-members-head h2{margin:0;font-size:1.35rem}.owner-members-sub{color:#c8b9dc;margin:6px 0 16px}
      .owner-members-tools{display:flex;gap:9px;flex-wrap:wrap;margin:12px 0}
      .owner-members-tools input{flex:1;min-width:180px;background:#171125;color:white;border:1px solid #78628f;border-radius:12px;padding:11px}
      .owner-members-tools button,.owner-members-close{border:1px solid #9a83ba;background:#4a3565;color:#fff;border-radius:12px;padding:10px 13px;font-weight:700}
      .owner-members-stats{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}
      .owner-members-stat{background:#ffffff12;border:1px solid #ffffff20;border-radius:14px;padding:10px 14px;min-width:110px}
      .owner-members-stat strong{display:block;font-size:1.35rem}
      .owner-members-table-wrap{overflow:auto;border:1px solid #ffffff22;border-radius:14px}
      .owner-members-table{border-collapse:collapse;width:100%;min-width:620px;font-size:.9rem}
      .owner-members-table th,.owner-members-table td{padding:11px;text-align:left;border-bottom:1px solid #ffffff18}
      .owner-members-table th{background:#ffffff12;color:#ddcafa;position:sticky;top:0}
      .owner-members-table tr:last-child td{border-bottom:0}
      .owner-members-status{font-size:.78rem;border-radius:99px;padding:4px 8px;background:#254c3e;color:#b9f6d5}
      .owner-members-status.pending{background:#59451e;color:#ffe2a0}
      .owner-profile-view{border:1px solid #a88bce;background:#493363;color:#fff;border-radius:9px;padding:7px 10px;font-weight:750;white-space:nowrap}
      #ownerProfilePreview{position:fixed;inset:0;z-index:10002;background:#100b1dcc;backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:18px}
      #ownerProfilePreview.open{display:flex}
      .owner-profile-card{width:min(420px,100%);background:linear-gradient(150deg,#241a35,#39284f);border:1px solid #a88bce;border-radius:22px;padding:22px;color:#fff;text-align:center;box-shadow:0 22px 70px #0009}
      .owner-profile-avatar{width:86px;height:86px;margin:8px auto 14px;border-radius:24px;display:grid;place-items:center;background:#ffffff16;border:1px solid #ffffff30;font-size:46px;overflow:hidden}
      .owner-profile-avatar img{width:100%;height:100%;object-fit:cover}
      .owner-profile-card h3{margin:4px 0;font-size:1.3rem}
      .owner-profile-details{margin:18px 0;text-align:left;background:#ffffff0d;border:1px solid #ffffff18;border-radius:14px;padding:12px;overflow-wrap:anywhere}
      .owner-profile-details p{margin:7px 0;color:#e4d9f2;font-size:.88rem}
      .owner-profile-details small{color:#bba9d2}
      #ownerMembersMessage{color:#d8c9e8;padding:12px 2px}
      #ownerVisitorModal{position:fixed;inset:0;z-index:10001;background:#100b1dcc;backdrop-filter:blur(9px);display:none;align-items:center;justify-content:center;padding:14px}
      #ownerVisitorModal.open{display:flex}
      .owner-visitor-card{width:min(1000px,100%);max-height:88dvh;overflow:auto;background:linear-gradient(150deg,#211833,#302247);color:#f8f2ff;border:1px solid #9277b8;border-radius:22px;padding:20px;box-shadow:0 24px 90px #0009}
      .owner-visitor-table{border-collapse:collapse;width:100%;min-width:720px;font-size:.86rem}
      .owner-visitor-table th,.owner-visitor-table td{padding:10px;text-align:left;border-bottom:1px solid #ffffff18;vertical-align:top}
      .owner-visitor-table th{background:#ffffff12;color:#ddcafa;position:sticky;top:0}
      .owner-visitor-table code{overflow-wrap:anywhere;color:#f4dcff}
      #ownerVisitorMessage{color:#d8c9e8;padding:12px 2px}
      @media(max-width:600px){.owner-visitor-card{padding:15px;border-radius:17px}}
      @media(max-width:600px){#ownerMembersLaunch{bottom:78px;right:10px}.owner-members-card{padding:15px;border-radius:17px}.owner-members-head h2{font-size:1.15rem}}
    `;
    document.head.appendChild(style);
  }

  function ensureUI() {
    addStyles();
    let launch = $("ownerMembersLaunch");
    if (!launch) {
      launch = document.createElement("button");
      launch.id = "ownerMembersLaunch";
      launch.type = "button";
      launch.textContent = "⚙";
      launch.title = "Owner Settings";
      launch.setAttribute("aria-label", "Open owner settings");
      launch.addEventListener("click", openOwnerSettings);
      document.body.appendChild(launch);
    }
    mountOwnerLauncher(launch);
    if ($("ownerMembersModal")) return;

    const settings = document.createElement("div");
    settings.id = "ownerSettingsModal";
    settings.innerHTML = `
      <section class="owner-members-card owner-settings-card" role="dialog" aria-modal="true" aria-labelledby="ownerSettingsTitle">
        <div class="owner-members-head"><h2 id="ownerSettingsTitle">⚙️ Owner Settings</h2><button class="owner-members-close" id="ownerSettingsClose" type="button">Close ✕</button></div>
        <p class="owner-members-sub">Private controls for the site owner only.</p>
        <div class="owner-settings-grid">
          <button class="owner-settings-tile" id="ownerOpenMembers" type="button"><span>👑</span><strong>Overall Members</strong><small>View registered accounts, edited profiles, email addresses and login details.</small></button>
          <button class="owner-settings-tile" id="ownerOpenVisitors" type="button"><span>🛡️</span><strong>Visitor IP Logs</strong><small>Review recent visitor IP addresses and visit details · 30-day retention.</small></button>
        </div>
      </section>`;
    settings.className = "owner-settings-modal";
    document.body.appendChild(settings);
    settings.addEventListener("click", e => { if (e.target === settings) closeOwnerSettings(); });

    const visitorModal = document.createElement("div");
    visitorModal.id = "ownerVisitorModal";
    visitorModal.innerHTML = `
      <section class="owner-visitor-card" role="dialog" aria-modal="true" aria-labelledby="ownerVisitorTitle">
        <div class="owner-members-head"><h2 id="ownerVisitorTitle">🛡️ Visitor IP Logs</h2><button class="owner-members-close" id="ownerVisitorClose" type="button">Close ✕</button></div>
        <p class="owner-members-sub">Private owner-only records · Automatically removed after 30 days · Up to 250 most recent visits shown.</p>
        <div class="owner-members-stats">
          <div class="owner-members-stat"><strong id="ownerVisitorTotal">—</strong><span>Visits in retention window</span></div>
          <div class="owner-members-stat"><strong>30 days</strong><span>Automatic retention</span></div>
        </div>
        <div class="owner-members-tools"><button id="ownerVisitorRefresh" type="button">↻ Refresh</button></div>
        <div id="ownerVisitorMessage" role="status">Loading visitor records…</div>
        <div class="owner-members-table-wrap"><table class="owner-visitor-table"><thead><tr><th>IP address</th><th>Date / time</th><th>Page</th><th>Referrer</th><th>Browser</th></tr></thead><tbody id="ownerVisitorRows"></tbody></table></div>
      </section>`;
    document.body.appendChild(visitorModal);
    visitorModal.addEventListener("click", e => { if (e.target === visitorModal) closeVisitors(); });
    $("ownerVisitorClose").addEventListener("click", closeVisitors);
    $("ownerVisitorRefresh").addEventListener("click", loadVisitors);
    $("ownerSettingsClose").addEventListener("click", closeOwnerSettings);
    $("ownerOpenMembers").addEventListener("click", () => { closeOwnerSettings(); openDirectory(); });
    $("ownerOpenVisitors").addEventListener("click", () => { closeOwnerSettings(); openVisitors(); });

    const modal = document.createElement("div");
    modal.id = "ownerMembersModal";
    modal.innerHTML = `
      <section class="owner-members-card" role="dialog" aria-modal="true" aria-labelledby="ownerMembersTitle">
        <div class="owner-members-head"><h2 id="ownerMembersTitle">👑 Overall Members</h2><button class="owner-members-close" id="ownerMembersClose" type="button">Close ✕</button></div>
        <p class="owner-members-sub">Private owner directory · All registered Bading Tambayan accounts</p>
        <div class="owner-members-stats">
          <div class="owner-members-stat"><strong id="ownerMembersTotal">—</strong><span>Total accounts</span></div>
          <div class="owner-members-stat"><strong id="ownerMembersConfirmed">—</strong><span>Email confirmed</span></div>
        </div>
        <div class="owner-members-tools"><input id="ownerMembersSearch" type="search" placeholder="Search name, email or account ID…"><button id="ownerMembersRefresh" type="button">↻ Refresh</button></div>
        <div id="ownerMembersMessage" role="status">Loading member records…</div>
        <div class="owner-members-table-wrap"><table class="owner-members-table"><thead><tr><th>Member</th><th>Email</th><th>Registered</th><th>Last login</th><th>Verification</th><th>Profile</th></tr></thead><tbody id="ownerMembersRows"></tbody></table></div>
      </section>`;
    modal.addEventListener("click", e => { if (e.target === modal) closeDirectory(); });
    document.body.appendChild(modal);
    const preview = document.createElement("div");
    preview.id = "ownerProfilePreview";
    preview.innerHTML = '<section class="owner-profile-card" role="dialog" aria-modal="true"><div class="owner-members-head"><span>MEMBER PROFILE</span><button class="owner-members-close" id="ownerProfileClose" type="button">Close ✕</button></div><div class="owner-profile-avatar" id="ownerProfileAvatar">💜</div><h3 id="ownerProfileName">Member</h3><div class="owner-profile-details"><p><small>ACCOUNT EMAIL</small><br><strong id="ownerProfileEmail"></strong></p><p><small>ACCOUNT ID</small><br><span id="ownerProfileId"></span></p><p><small>REGISTERED</small><br><span id="ownerProfileCreated"></span></p><p><small>LAST LOGIN</small><br><span id="ownerProfileLogin"></span></p></div><p class="owner-members-sub">Edited public profile information saved on the website.</p></section>';
    document.body.appendChild(preview);
    preview.addEventListener("click", e => { if (e.target === preview) closeProfilePreview(); });
    $("ownerProfileClose").addEventListener("click", closeProfilePreview);
    $("ownerMembersClose").addEventListener("click", closeDirectory);
    $("ownerMembersRefresh").addEventListener("click", loadMembers);
    $("ownerMembersSearch").addEventListener("input", renderMembers);
  }

  function date(value) {
    if (!value) return "Never";
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
  }

  function renderMembers() {
    const q = ($("ownerMembersSearch")?.value || "").trim().toLowerCase();
    const rows = $("ownerMembersRows");
    if (!rows) return;
    const filtered = members.filter(m => (m.display_name + " " + m.email + " " + m.id).toLowerCase().includes(q));
    rows.innerHTML = filtered.map(m => `<tr><td>${escapeHtml((m.avatar || "💜") + " " + (m.display_name || "Unnamed member"))}</td><td>${escapeHtml(m.email || "No email")}</td><td>${date(m.created_at)}</td><td>${date(m.last_login_at)}</td><td><span class="owner-members-status ${m.email_confirmed_at ? "" : "pending"}">${m.email_confirmed_at ? "Confirmed" : "Pending"}</span></td><td><button class="owner-profile-view" type="button" data-member-profile="${escapeHtml(m.id)}">View Profile</button></td></tr>`).join("");
    if (!filtered.length) rows.innerHTML = '<tr><td colspan="6">No matching accounts.</td></tr>';
    rows.querySelectorAll("[data-member-profile]").forEach(button => button.addEventListener("click", () => showProfilePreview(button.dataset.memberProfile)));
    $("ownerMembersMessage").textContent = filtered.length + " account(s) shown.";
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }

  async function loadMembers() {
    const msg = $("ownerMembersMessage");
    const client = window.tambayanSupabaseClient;
    if (!client) { msg.textContent = "Account connection is not ready. Please reload and try again."; return; }
    msg.textContent = "Loading all registered accounts…";
    $("ownerMembersRows").innerHTML = "";
    try {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Please sign in again.");
      const response = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: { "Authorization": "Bearer " + token, "apikey": "sb_publishable_sDPQI0S05ykOaMye6_CrzA_zMOskR0P", "Content-Type": "application/json" },
        body: "{}"
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load member records.");
      members = Array.isArray(result.members) ? result.members : [];
      $("ownerMembersTotal").textContent = result.total ?? members.length;
      $("ownerMembersConfirmed").textContent = members.filter(m => m.email_confirmed_at).length;
      renderMembers();
    } catch (error) {
      msg.textContent = error.message || "Could not load member records.";
    }
  }

  function mountOwnerLauncher(launch) {
    const mount = () => {
      const actions = document.querySelector(".topbar .top-actions");
      if (!actions) return false;
      if (launch.parentElement === actions) return true;
      const inbox = $("btDmLauncher");
      if (inbox && inbox.parentElement === actions) inbox.insertAdjacentElement("afterend", launch);
      else actions.appendChild(launch);
      return true;
    };
    mount();
    // The app rebuilds its top bar during some preview/navigation flows.
    // Keep the owner launcher attached when that happens instead of disconnecting
    // the observer after its first successful mount.
    if (!window.__btOwnerHeaderObserver && window.MutationObserver) {
      window.__btOwnerHeaderObserver = new MutationObserver(records => {
        const containsTopbar = node => node?.nodeType === 1 && (node.matches(".topbar, .top-actions") || !!node.querySelector(".topbar, .top-actions"));
        for (const record of records) {
          const target = record.target;
          if (target?.nodeType === 1 && target.closest(".topbar")) { mount(); return; }
          if ([...record.addedNodes, ...record.removedNodes].some(containsTopbar)) { mount(); return; }
        }
      });
      window.__btOwnerHeaderObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  async function loadVisitors() {
    const message = $("ownerVisitorMessage");
    const rows = $("ownerVisitorRows");
    const client = window.tambayanSupabaseClient;
    if (!client) { message.textContent = "Account connection is not ready. Please reload and try again."; return; }
    message.textContent = "Loading visitor IP records…";
    rows.innerHTML = "";
    try {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Please sign in again.");
      const response = await fetch("https://lieisalrqexbqvgjwekv.supabase.co/functions/v1/visitor-ip-logs", {
        method: "GET",
        headers: { "Authorization": "Bearer " + token, "apikey": "sb_publishable_sDPQI0S05ykOaMye6_CrzA_zMOskR0P" },
        cache: "no-store"
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load visitor records.");
      const logs = Array.isArray(result.logs) ? result.logs : [];
      $("ownerVisitorTotal").textContent = Number(result.total || 0).toLocaleString();
      rows.innerHTML = logs.map(log => `<tr><td><code>${escapeHtml(log.ip_address || "IP unavailable")}</code></td><td>${date(log.visited_at)}</td><td>${escapeHtml(log.path || "/")}</td><td>${escapeHtml(log.referrer || "Direct visit")}</td><td>${escapeHtml(log.user_agent || "Unknown")}</td></tr>`).join("");
      if (!logs.length) rows.innerHTML = '<tr><td colspan="5">No visitor records yet. New visits will appear here.</td></tr>';
      message.textContent = logs.length + " recent visit(s) loaded. Records older than 30 days are automatically deleted.";
    } catch (error) {
      message.textContent = error.message || "Could not load visitor records.";
    }
  }

  function openVisitors() {
    $("ownerVisitorModal")?.classList.add("open");
    loadVisitors();
  }
  function closeVisitors() { $("ownerVisitorModal")?.classList.remove("open"); }

  function openOwnerSettings() { $("ownerSettingsModal")?.classList.add("open"); }
  function closeOwnerSettings() { $("ownerSettingsModal")?.classList.remove("open"); }

  function showProfilePreview(id) {
    const m = members.find(item => item.id === id);
    if (!m) return;
    const avatar = $("ownerProfileAvatar");
    avatar.innerHTML = "";
    if (m.avatar && (m.avatar.startsWith("https://") || m.avatar.startsWith("http://"))) {
      const img = document.createElement("img");
      img.src = m.avatar;
      img.alt = "";
      avatar.appendChild(img);
    } else { avatar.textContent = m.avatar || "💜"; }
    $("ownerProfileName").textContent = m.display_name || "Unnamed member";
    $("ownerProfileEmail").textContent = m.email || "No email";
    $("ownerProfileId").textContent = m.id || "—";
    $("ownerProfileCreated").textContent = date(m.created_at);
    $("ownerProfileLogin").textContent = date(m.last_login_at);
    $("ownerProfilePreview").classList.add("open");
  }
  function closeProfilePreview() { $("ownerProfilePreview")?.classList.remove("open"); }

  function openDirectory() {
    $("ownerMembersModal").classList.add("open");
    loadMembers();
  }
  function closeDirectory() { $("ownerMembersModal")?.classList.remove("open"); }

  let ownerAuthSubscription = null;
  let ownerAccessCheckInFlight = false;
  async function refreshOwnerAccess() {
    const client = window.tambayanSupabaseClient;
    if (!client?.auth || ownerAccessCheckInFlight) return;
    ownerAccessCheckInFlight = true;
    try {
      const { data, error } = await client.auth.getUser();
      if (error) throw error;
      const isOwner = (data.user?.email || "").toLowerCase() === OWNER;
      if (isOwner) {
        ensureUI();
        const launch = $("ownerMembersLaunch");
        if (launch) {
          launch.hidden = false;
          launch.style.display = "inline-flex";
          mountOwnerLauncher(launch);
        }
      } else {
        const launch = $("ownerMembersLaunch");
        if (launch) launch.style.display = "none";
      }
    } catch (error) {
      // A transient auth restore/network failure should not permanently disable
      // owner controls; a later auth event or retry can safely check again.
      console.warn("[BT OWNER] Owner access check will retry:", error);
    } finally {
      ownerAccessCheckInFlight = false;
    }
  }

  function init() {
    const client = window.tambayanSupabaseClient;
    if (!client?.auth) {
      setTimeout(init, 500);
      return;
    }
    if (!ownerAuthSubscription && typeof client.auth.onAuthStateChange === "function") {
      const { data } = client.auth.onAuthStateChange(() => {
        // Defer the network-backed identity check outside the auth callback.
        setTimeout(refreshOwnerAccess, 0);
      });
      ownerAuthSubscription = data?.subscription || true;
    }
    refreshOwnerAccess();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(init, 250));
  else setTimeout(init, 250);
  window.addEventListener("load", () => setTimeout(init, 500));
})();