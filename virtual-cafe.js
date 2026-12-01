(() => {
  "use strict";

  const client = () => window.tambayanSupabaseClient || null;
  const $ = id => document.getElementById(id);
  const view = $("virtualCafeView");
  const content = $("vcContent");
  const openButton = $("openVirtualCafe");
  const backButton = $("vcBackToSpaces");
  if (!view || !content || !openButton || !backButton) return;

  let user = null;
  let myProfile = { display_name:"Tambay", avatar:"💜" };
  let activeTable = null;
  let messageChannel = null;
  let presenceChannel = null;
  let heartbeat = null;
  let tablesCache = [];
  let profileCache = new Map();
  let busy = false;

  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);

  function status(message, isError) {
    const node = $("vcStatus");
    if (!node) return;
    node.textContent = message || "";
    node.style.color = isError ? "#ff9bb4" : "";
  }

  function showView(show) {
    view.hidden = !show;
    const grid = openButton.closest(".shared-spaces-grid");
    if (grid) grid.hidden = show;
    if (show) view.scrollIntoView({ behavior:"smooth", block:"start" });
  }


  const defaultAppearance = { skin:"#e8b99e", hair:"#39263f", outfit:"#9670b0", style:"soft", outfitStyle:"hoodie", expression:"smile", accessory:"none" };
  const appearancePalettes = {
    skin:[["Porcelain","#f3d7c4"],["Warm","#e8b99e"],["Honey","#c98e68"],["Brown","#925d45"],["Deep","#633e35"]],
    hair:[["Espresso","#39263f"],["Black","#24212c"],["Chestnut","#80513d"],["Copper","#bd704d"],["Blonde","#e1bd72"],["Lilac","#a88ac8"],["Pink","#d98ba9"],["Blue","#6f91c7"]],
    outfit:[["Lilac","#9670b0"],["Rose","#c77d91"],["Sage","#719b83"],["Sky","#6d9db5"],["Butter","#c5a15e"],["Berry","#855276"],["Cream","#c8b39a"],["Midnight","#4d526f"]]
  };
  let playerAppearance = { ...defaultAppearance };
  function normalizeAppearance(value) {
    const next = value && typeof value === "object" ? value : {};
    const valid = (part,val) => appearancePalettes[part].some(item => item[1] === val);
    return {
      skin:valid("skin",next.skin) ? next.skin : defaultAppearance.skin,
      hair:valid("hair",next.hair) ? next.hair : defaultAppearance.hair,
      outfit:valid("outfit",next.outfit) ? next.outfit : defaultAppearance.outfit,
      style:["soft","short","curly","bob","long","twin"].includes(next.style) ? next.style : defaultAppearance.style,
      outfitStyle:["hoodie","sweater","dress","jacket"].includes(next.outfitStyle) ? next.outfitStyle : defaultAppearance.outfitStyle,
      expression:["smile","happy","shy","cool"].includes(next.expression) ? next.expression : defaultAppearance.expression,
      accessory:["none","flower","star","glasses","bow","headphones"].includes(next.accessory) ? next.accessory : defaultAppearance.accessory
    };
  }
  function characterSvg(look, seated=false) {
    const a=normalizeAppearance(look);
    const hair={
      soft:'<path d="M15 34Q10 7 32 7Q55 7 49 36L45 31Q44 44 39 45L39 28Q29 34 19 28L20 44Q12 41 15 34Z"/>',
      short:'<path d="M16 32Q13 8 32 8Q51 8 48 32L43 26Q32 30 20 26Z"/>',
      curly:'<path d="M15 33Q8 18 19 13Q23 3 33 10Q45 4 50 18Q56 31 45 38L43 27Q32 31 19 27Z"/>',
      bob:'<path d="M15 30Q14 7 32 7Q51 7 49 31L47 49Q42 53 40 43L41 27Q31 32 20 27L21 44Q17 51 13 45Z"/>',
      long:'<path d="M14 33Q10 6 32 7Q55 7 50 35L49 72Q43 78 40 65L41 28Q31 33 19 27L20 68Q15 76 11 68Z"/>',
      twin:'<path d="M15 31Q13 7 32 8Q51 7 49 31L47 43Q41 47 39 38L40 27Q30 31 20 27L21 38Q17 47 12 42Z"/><path d="M16 34Q4 38 9 54Q17 59 19 44M48 34Q60 38 55 54Q47 59 45 44" fill="none" stroke="'+a.hair+'" stroke-width="7" stroke-linecap="round"/>'
    };
    const accessory={
      none:"",
      flower:'<g transform="translate(46 16)"><circle r="3" fill="#e98cae"/><g fill="#ffe0e9"><circle cy="-5" r="3"/><circle cx="5" r="3"/><circle cy="5" r="3"/><circle cx="-5" r="3"/></g><circle r="1.7" fill="#f4ca72"/></g>',
      star:'<path d="M46 8L48 14L54 15L49 19L50 25L45 21L40 25L41 19L36 15L43 14Z" fill="#f6d27b" stroke="#fff0bd"/>',
      glasses:'<g fill="none" stroke="#503a53" stroke-width="2"><rect x="19" y="29" width="11" height="7" rx="3"/><rect x="34" y="29" width="11" height="7" rx="3"/><path d="M30 32h4"/></g>',
      bow:'<path d="M42 15Q33 7 35 18Q37 24 44 19Q51 24 54 17Q55 8 46 15Z" fill="#e88eaf" stroke="#ffe1eb" stroke-width="1.2"/><circle cx="44" cy="17" r="2" fill="#f6d27b"/>',
      headphones:'<path d="M14 33V27Q14 7 32 7Q50 7 50 27V33" fill="none" stroke="#59486e" stroke-width="4"/><rect x="11" y="29" width="7" height="13" rx="3" fill="#d7b2e8"/><rect x="46" y="29" width="7" height="13" rx="3" fill="#d7b2e8"/>'
    }[a.accessory];
    const tops={
      hoodie:'<path d="M18 49Q32 43 46 49L53 77Q46 82 40 76L39 88H25L24 76Q18 82 11 77Z" fill="'+a.outfit+'" stroke="#f8e8d8" stroke-width="1.4"/><path d="M24 48Q32 60 40 48M25 58L27 69M39 58L37 69" fill="none" stroke="#f5e5d7" stroke-opacity=".65" stroke-width="1.8"/><path d="M28 52L28 58M36 52L36 58" stroke="#f5e5d7" stroke-width="1"/>',
      sweater:'<path d="M18 49Q32 44 46 49L52 77Q45 82 40 76L39 88H25L24 76Q18 82 12 77Z" fill="'+a.outfit+'" stroke="#f8e8d8" stroke-width="1.4"/><path d="M18 57H46M20 63H44M24 70H40" stroke="#f5e5d7" stroke-opacity=".4" stroke-width="1.3"/>',
      dress:'<path d="M25 48Q32 44 39 48L42 58Q48 65 52 83Q32 91 12 83Q16 65 22 58Z" fill="'+a.outfit+'" stroke="#f8e8d8" stroke-width="1.4"/><path d="M25 49Q32 59 39 49M17 76Q32 81 47 76" fill="none" stroke="#f5e5d7" stroke-opacity=".65" stroke-width="1.5"/>',
      jacket:'<path d="M18 49Q32 43 46 49L52 77Q45 82 40 76L39 88H25L24 76Q18 82 12 77Z" fill="'+a.outfit+'" stroke="#f8e8d8" stroke-width="1.4"/><path d="M25 48L30 60L32 55L35 60L40 48M32 55V78" fill="none" stroke="#fff0df" stroke-width="1.6"/><circle cx="35" cy="66" r="1" fill="#f5d69c"/><circle cx="35" cy="72" r="1" fill="#f5d69c"/>'
    }[a.outfitStyle];
    const face={
      smile:'<path d="M28 41Q32 44 36 41" fill="none" stroke="#a96770" stroke-width="1.6" stroke-linecap="round"/>',
      happy:'<path d="M24 34q3-4 6 0m5 0q3-4 6 0M27 40Q32 47 37 40" fill="none" stroke="#493348" stroke-width="1.8" stroke-linecap="round"/>',
      shy:'<path d="M28 42Q32 44 36 42" fill="none" stroke="#a96770" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="23" cy="39" rx="4" ry="2.4" fill="#e58c91" opacity=".55"/><ellipse cx="41" cy="39" rx="4" ry="2.4" fill="#e58c91" opacity=".55"/>',
      cool:'<path d="M23 33h7m5 0h7M29 42h6" fill="none" stroke="#493348" stroke-width="1.7" stroke-linecap="round"/>'
    }[a.expression];
    const legs=seated
      ? '<ellipse cx="32" cy="94" rx="21" ry="5" fill="#171020" opacity=".24"/><path d="M23 75Q18 76 18 82L27 86Q32 88 35 83L32 78Z" fill="'+a.skin+'"/><path d="M35 75Q43 75 46 81L40 87Q35 89 31 84L30 80Z" fill="'+a.skin+'"/><path d="M18 81Q12 83 14 89L27 91Q31 90 30 86L24 83Z" fill="#40374c"/><path d="M39 82Q46 82 49 88L39 92Q34 92 33 88L36 84Z" fill="#40374c"/>'
      : '<ellipse cx="32" cy="94" rx="19" ry="5" fill="#171020" opacity=".25"/><path d="M23 78L30 78 30 91 19 94Q16 91 23 78ZM35 78L42 78 47 94 35 94Z" fill="'+a.skin+'"/><path d="M19 91h12v4H18q-2-2 1-4Zm16 0h11l2 4H35Z" fill="#40374c"/>';
    return '<svg viewBox="0 0 64 100" aria-hidden="true" focusable="false"><defs><linearGradient id="vcSkinShade" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#5a2930" stop-opacity=".13"/></linearGradient><linearGradient id="vcOutfitShade" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#24162f" stop-opacity=".2"/></linearGradient></defs>'+legs+tops+'<path d="M19 53L11 72Q10 76 14 78L20 66M45 53L53 72Q54 76 50 78L44 66" fill="none" stroke="'+a.skin+'" stroke-width="6" stroke-linecap="round"/><path d="M23 18Q32 10 42 19L46 34Q44 48 32 49Q20 48 18 34Z" fill="'+a.skin+'"/><path d="M23 20Q32 11 41 20L45 35Q43 45 36 47Q42 40 40 31Q31 29 24 24Z" fill="url(#vcSkinShade)"/><path d="M18 29Q16 10 32 8Q49 8 47 31L44 27Q39 22 37 19Q29 28 19 26Z" fill="'+a.hair+'"/><g fill="'+a.hair+'">'+hair[a.style]+'</g><ellipse cx="26.5" cy="34" rx="1.6" ry="2" fill="#493348"/><ellipse cx="37.5" cy="34" rx="1.6" ry="2" fill="#493348"/><circle cx="27" cy="33.5" r=".55" fill="#fff"/><circle cx="38" cy="33.5" r=".55" fill="#fff"/>'+face+'<ellipse cx="23" cy="39" rx="3" ry="1.5" fill="#e58c91" opacity=".25"/><ellipse cx="41" cy="39" rx="3" ry="1.5" fill="#e58c91" opacity=".25"/>'+accessory+'</svg>';
  }
  function renderLocalCharacter() {
    const body = player && player.querySelector(".vc-player-body");
    if (body) body.innerHTML = characterSvg(playerAppearance,isSeated);
    if (player) player.setAttribute("aria-label","Your customized café character");
  }
  function renderCharacterStudio() {
    const host=$("vcCharacterOptions"); if(!host) return;
    const swatches=part=>'<div class="vc-look-swatches">'+appearancePalettes[part].map(([name,color])=>'<button type="button" class="vc-look-swatch" data-look-part="'+part+'" data-look-value="'+color+'" aria-label="'+name+'" title="'+name+'" style="--swatch:'+color+'" aria-pressed="'+(playerAppearance[part]===color)+'"></button>').join("")+'</div>';
    const choices=(part,items)=>'<div class="vc-look-choices">'+items.map(([value,label])=>'<button type="button" data-look-part="'+part+'" data-look-value="'+value+'" aria-pressed="'+(playerAppearance[part]===value)+'">'+label+'</button>').join("")+'</div>';
    host.innerHTML=
      '<div class="vc-look-group"><strong>Skin tone</strong>'+swatches("skin")+'</div>'+
      '<div class="vc-look-group"><strong>Hair color</strong>'+swatches("hair")+'</div>'+
      '<div class="vc-look-group"><strong>Outfit color</strong>'+swatches("outfit")+'</div>'+
      '<div class="vc-look-group"><strong>Hairstyle</strong>'+choices("style",[["soft","Wavy"],["short","Short"],["curly","Curly"],["bob","Bob"],["long","Long"],["twin","Twin tails"]])+'</div>'+
      '<div class="vc-look-group"><strong>Clothing</strong>'+choices("outfitStyle",[["hoodie","Hoodie"],["sweater","Sweater"],["dress","Dress"],["jacket","Jacket"]])+'</div>'+
      '<div class="vc-look-group"><strong>Expression</strong>'+choices("expression",[["smile","Smile"],["happy","Happy"],["shy","Shy"],["cool","Cool"]])+'</div>'+
      '<div class="vc-look-group"><strong>Accessory</strong>'+choices("accessory",[["none","None"],["flower","Flower"],["star","Star"],["glasses","Glasses"],["bow","Bow"],["headphones","Headphones"]])+'</div>';
  }
  function applyAppearanceChoice(part,value) {
    playerAppearance=normalizeAppearance({...playerAppearance,[part]:value});
    renderLocalCharacter();
    renderCharacterStudio();
    publishPlayerState();
  }
  const studioToggle=$("vcCustomizeButton");
  const studioPanel=$("vcCharacterStudio");
  if (studioToggle && studioPanel) {
    studioToggle.addEventListener("click",() => {
      studioPanel.hidden=!studioPanel.hidden;
      studioToggle.setAttribute("aria-expanded",String(!studioPanel.hidden));
      if (!studioPanel.hidden) renderCharacterStudio();
    });
    studioPanel.addEventListener("click",event => {
      const choice=event.target.closest("[data-look-part]");
      if (choice) applyAppearanceChoice(choice.dataset.lookPart,choice.dataset.lookValue);
    });
    const saveLook=$("vcSaveLook");
    if (saveLook) saveLook.addEventListener("click",async () => {
      saveLook.disabled=true;
      try {
        const {data,error}=await client().auth.updateUser({data:{cafe_avatar:playerAppearance}});
        if (error) throw error;
        if (data && data.user) user=data.user;
        status("Your café look is saved to your account. It will follow you to your other devices. ✨");
        await publishPlayerState();
      } catch(error) {
        status(error.message || "Could not save your character look.",true);
      } finally { saveLook.disabled=false; }
    });
  }


  let cafeXp = 0;
  function levelForXp(xp) { return Math.floor(Math.sqrt(Math.max(0,xp)/100)) + 1; }
  function levelProgress(xp) {
    const level=levelForXp(xp), start=(level-1)*(level-1)*100, end=level*level*100;
    return {level,current:Math.max(0,xp-start),needed:end-start,percent:Math.min(100,Math.round((xp-start)/(end-start)*100))};
  }
  function renderCafeLevel() {
    const host=$("vcCafeLevel"); if (!host) return;
    const p=levelProgress(cafeXp);
    host.innerHTML='<div class="vc-level-top"><span>☕ Café level <strong>'+p.level+'</strong></span><b>'+cafeXp+' XP</b></div><div class="vc-level-track"><i style="width:'+p.percent+'%"></i></div><small>'+p.current+' / '+p.needed+' XP to level '+(p.level+1)+'</small>';
  }
  async function awardCafeXp(amount,reason) {
    if (!user || !amount) return;
    cafeXp=Math.max(0,cafeXp+amount); renderCafeLevel();
    try {
      const {data,error}=await client().auth.updateUser({data:{cafe_avatar:playerAppearance,cafe_xp:cafeXp}});
      if(error) throw error; if(data?.user) user=data.user;
      if(reason) status(reason+' +'+amount+' XP ✨');
    } catch(error) { cafeXp=Math.max(0,cafeXp-amount); renderCafeLevel(); console.warn("Café XP save failed:",error); }
  }

  async function getIdentity() {
    const db = client();
    if (!db) throw new Error("The café connection is still starting. Refresh and try again.");
    const { data, error } = await db.auth.getSession();
    if (error) throw error;
    user = data?.session?.user || null;
    if (!user) return false;
    playerAppearance = normalizeAppearance(user.user_metadata?.cafe_avatar);
    cafeXp = Math.max(0,Number(user.user_metadata?.cafe_xp)||0);
    renderLocalCharacter();
    renderCafeLevel();

    const { data: profile, error: profileError } = await db
      .from("chat_profiles")
      .select("display_name,avatar")
      .eq("user_id", user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    if (!profile) {
      const { error: insertError } = await db.from("chat_profiles").insert({
        user_id:user.id,
        display_name:(user.user_metadata?.display_name || user.user_metadata?.name || "Tambay").slice(0,40),
        avatar:"💜"
      });
      if (insertError && insertError.code !== "23505") throw insertError;
      myProfile = { display_name:(user.user_metadata?.display_name || user.user_metadata?.name || "Tambay").slice(0,40), avatar:"💜" };
    } else {
      myProfile = { display_name:profile.display_name || "Tambay", avatar:profile.avatar || "💜" };
    }
    return true;
  }

  function renderSignIn() {
    content.innerHTML = '<div class="vc-signin"><strong>One quick thing before you enter ☕</strong><p>Sign in to join a table, see who is around and chat with the community.</p><button class="vc-action" id="vcOpenAccount" type="button">Open my account</button></div>';
    $("vcOpenAccount").addEventListener("click", () => {
      const accountButton = $("accountOpen");
      if (accountButton) accountButton.click();
    });
  }

  async function loadTables() {
    const db = client();
    const { data, error } = await db.from("cafe_tables")
      .select("id,title,description,icon,sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending:true });
    if (error) throw error;
    tablesCache = data || [];

    const { data: presenceRows, error: presenceError } = await db
      .from("cafe_table_members")
      .select("table_id,user_id,last_seen_at");
    if (presenceError) throw presenceError;
    const cutoff = Date.now() - 150000;
    const activePresence = (presenceRows || []).filter(row => new Date(row.last_seen_at).getTime() >= cutoff);
    await loadProfiles(activePresence.map(row => row.user_id));
    const counts = new Map();
    activePresence.forEach(row => counts.set(row.table_id,(counts.get(row.table_id) || 0) + 1));
    const liveFaces = activePresence.slice(0,8).map(row => {
      const profile = profileCache.get(row.user_id) || {};
      const table = tablesCache.find(item => item.id === row.table_id);
      const name = profile.display_name || "Tambay";
      return '<span class="vc-live-face" title="' + escapeHtml(name + (table ? " · " + table.title : "")) + '"><span>' + escapeHtml(profile.avatar || "💜") + '</span></span>';
    }).join("");
    const liveRoster = activePresence.length
      ? '<div class="vc-live-roster">' + liveFaces + '<span class="vc-live-roster-copy"><strong>' + activePresence.length + (activePresence.length === 1 ? ' member' : ' members') + ' here now</strong><small>Real people, real tables, live presence</small></span></div>'
      : '<div class="vc-live-roster vc-live-roster-empty"><span class="vc-live-empty-icon">☕</span><span class="vc-live-roster-copy"><strong>The café is waiting for its first guests</strong><small>When members settle in, you will see them here</small></span></div>';

    content.innerHTML = liveRoster +
      '<section class="vc-explore" aria-labelledby="vcExploreTitle">' +
        '<div class="vc-section-heading"><div><p class="vc-kicker">TAKE A LITTLE LOOK AROUND</p><h4 id="vcExploreTitle">Explore the café</h4><p>Choose a corner and settle into the kind of company you feel like today.</p></div><span class="vc-open-sign"><i></i> OPEN</span></div>' +
        '<div class="vc-zone-grid" id="vcZoneGrid"></div>' +
      '</section>' +
      '<section class="vc-quick-tables" aria-labelledby="vcTablesTitle"><div class="vc-section-heading"><div><p class="vc-kicker">FIND YOUR PEOPLE</p><h4 id="vcTablesTitle">Or choose a table</h4></div></div><div class="vc-table-grid" id="vcTableGrid"></div></section>' +
      '<p class="vc-status" id="vcStatus" role="status" aria-live="polite">Take your time. Your seat is waiting. 💜</p>';
    const zones = [
      { id:"quiet-corner", name:"Window-side nook", subtitle:"A quiet seat with a view", icon:"🪴", style:"quiet", action:"table" },
      { id:"random-talk", name:"The communal table", subtitle:"Pull up a chair and say hello", icon:"💬", style:"communal", action:"table" },
      { id:"late-night", name:"Rainy window seats", subtitle:"For thoughts after dark", icon:"🌙", style:"window", action:"table" },
      { id:"study-work", name:"The reading loft", subtitle:"Books, focus and warm light", icon:"📚", style:"loft", action:"table" },
      { id:"need-company", name:"The soft sofa corner", subtitle:"A little company goes a long way", icon:"🫶", style:"sofa", action:"table" }
    ];
    const zoneGrid = $("vcZoneGrid");
    zones.forEach(zone => {
      const table = tablesCache.find(item => item.id === zone.id);
      if (!table) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "vc-zone-card vc-zone-" + zone.style;
      button.innerHTML =
        '<span class="vc-zone-scene" aria-hidden="true"><span class="vc-zone-object">' + zone.icon + '</span><span class="vc-zone-presence"><i class="vc-live-dot"></i>' + (counts.get(table.id) || 0) + ' here</span><span class="vc-zone-guests">' + activePresence.filter(row => row.table_id === table.id).slice(0,3).map(row => '<i>' + escapeHtml((profileCache.get(row.user_id) || {}).avatar || "💜") + '</i>').join("") + '</span></span>' +
        '<span class="vc-zone-copy"><strong>' + escapeHtml(zone.name) + '</strong><span>' + escapeHtml(zone.subtitle) + '</span><em>Enter this corner <b aria-hidden="true">↗</b></em></span>';
      button.addEventListener("click", () => enterTable(table));
      zoneGrid.appendChild(button);
    });
    const grid = $("vcTableGrid");
    tablesCache.forEach(table => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "vc-table-card";
      button.innerHTML =
        '<span class="vc-table-icon">' + escapeHtml(table.icon) + '</span>' +
        '<strong>' + escapeHtml(table.title) + '</strong>' +
        '<p>' + escapeHtml(table.description) + '</p>' +
        '<span class="vc-table-meta"><i class="vc-live-dot"></i><span>' +
        (counts.get(table.id) || 0) + ' here recently</span></span>';
      button.addEventListener("click", () => enterTable(table));
      grid.appendChild(button);
    });
  }

  async function loadProfiles(ids) {
    const missing = [...new Set(ids)].filter(id => id && !profileCache.has(id));
    if (!missing.length) return;
    const { data, error } = await client().from("chat_profiles")
      .select("user_id,display_name,avatar").in("user_id",missing);
    if (error) throw error;
    (data || []).forEach(profile => profileCache.set(profile.user_id,profile));
  }

  async function renderMembers(tableId) {
    const { data, error } = await client().from("cafe_table_members")
      .select("user_id,last_seen_at")
      .eq("table_id",tableId);
    if (error) throw error;
    const cutoff = Date.now() - 150000;
    const active = (data || []).filter(row => new Date(row.last_seen_at).getTime() >= cutoff);
    await loadProfiles(active.map(row => row.user_id));
    const host = $("vcMembers");
    if (!host) return;
    host.innerHTML = '<div class="vc-members-heading"><strong>Settled in at this table</strong><span>' + active.length + (active.length === 1 ? ' guest' : ' guests') + '</span></div>' +
      (active.length ? '<div class="vc-seat-grid">' + active.map(row => {
        const profile = profileCache.get(row.user_id) || {};
        const label = profile.display_name || "Tambay";
        return '<div class="vc-member-seat"><span class="vc-seat-avatar">' + escapeHtml(profile.avatar || "💜") + '</span><span class="vc-seat-person"><strong>' + escapeHtml(label) + '</strong><small>' + (row.user_id === user.id ? 'Your seat' : 'Here now') + '</small></span><i class="vc-seat-online" aria-label="Online"></i></div>';
      }).join("") + '</div>' : '<div class="vc-seat-empty"><span>🪑</span><span>It is peaceful here for now. Your seat is ready.</span></div>');
  }

  function timeLabel(value) {
    return new Date(value).toLocaleTimeString([], { hour:"numeric", minute:"2-digit" });
  }

  async function renderMessages(table) {
    const { data, error } = await client().from("cafe_messages")
      .select("id,user_id,content,created_at")
      .eq("table_id",table.id)
      .order("created_at",{ascending:false})
      .limit(60);
    if (error) throw error;
    const messages = (data || []).reverse();
    await loadProfiles(messages.map(item => item.user_id));
    const host = $("vcMessages");
    if (!host) return;
    if (!messages.length) {
      host.innerHTML = '<div class="vc-empty">This table is still quiet.<br>Be the first to say hello. ☕</div>';
      return;
    }
    host.innerHTML = messages.map(item => {
      const profile = profileCache.get(item.user_id) || {};
      const name = profile.display_name || "Tambay";
      return '<article class="vc-message' + (item.user_id === user.id ? ' mine' : '') + '">' +
        '<strong class="vc-message-author">' + escapeHtml(profile.avatar || "💜") + ' ' + escapeHtml(name) + '</strong>' +
        '<p>' + escapeHtml(item.content) + '</p><time>' + escapeHtml(timeLabel(item.created_at)) + '</time></article>';
    }).join("");
    host.scrollTop = host.scrollHeight;
  }

  async function enterTable(table) {
    if (busy) return;
    busy = true;
    await leaveActive(false);
    activeTable = table;
    content.innerHTML = '<p class="vc-status" id="vcStatus">Pulling out a chair…</p>';
    try {
      const db = client();
      const { error } = await db.from("cafe_table_members").upsert({
        table_id:table.id,user_id:user.id,last_seen_at:new Date().toISOString()
      },{onConflict:"table_id,user_id"});
      if (error) throw error;

      content.innerHTML =
        '<div class="vc-room"><div class="vc-room-top"><div class="vc-room-title"><span>' + escapeHtml(table.icon) + '</span><div><h4>' + escapeHtml(table.title) + '</h4><small>' + escapeHtml(table.description) + '</small></div></div>' +
        '<button class="vc-back" id="vcLeaveTable" type="button">← All tables</button></div>' +
        '<div class="vc-members" id="vcMembers" aria-live="polite">Checking who is here…</div>' +
        '<div class="vc-messages" id="vcMessages" aria-live="polite"><div class="vc-empty">Loading the conversation…</div></div>' +
        '<form class="vc-compose" id="vcCompose"><textarea id="vcMessageInput" maxlength="1000" rows="2" placeholder="Say hello or join the conversation…" aria-label="Your café message"></textarea><button type="submit" id="vcSend">Send</button></form>' +
        '<p class="vc-status" id="vcStatus" role="status" aria-live="polite">Be kind, make room for everyone. 💜</p></div>';

      $("vcLeaveTable").addEventListener("click", async () => {
        await leaveActive(true);
        await loadTables();
      });
      $("vcCompose").addEventListener("submit", sendMessage);
      $("vcMessageInput").addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          $("vcCompose").requestSubmit();
        }
      });

      await Promise.all([renderMembers(table.id),renderMessages(table)]);
      subscribeToTable(table);
      const today=new Date().toISOString().slice(0,10);
      if ((user.user_metadata?.cafe_last_visit||"")!==today) {
        const nextXp=cafeXp+15;
        const {data:visitData,error:visitError}=await db.auth.updateUser({data:{cafe_avatar:playerAppearance,cafe_xp:nextXp,cafe_last_visit:today}});
        if(!visitError){cafeXp=nextXp;if(visitData?.user)user=visitData.user;renderCafeLevel();status("Welcome back! Daily visit bonus: +15 XP ✨");}
      }
      heartbeat = window.setInterval(async () => {
        if (!activeTable || activeTable.id !== table.id) return;
        await db.from("cafe_table_members").update({last_seen_at:new Date().toISOString()})
          .eq("table_id",table.id).eq("user_id",user.id);
        renderMembers(table.id).catch(error => console.warn("Café presence refresh:",error));
      },45000);
    } catch (error) {
      console.error("Virtual Café entry failed:",error);
      content.innerHTML = '<p class="vc-status" role="alert">' + escapeHtml(error.message || "Could not enter this table.") + '</p><button class="vc-action" id="vcRetry" type="button">Back to tables</button>';
      $("vcRetry").addEventListener("click",loadTables);
      activeTable = null;
    } finally {
      busy = false;
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!activeTable) return;
    const input = $("vcMessageInput");
    const button = $("vcSend");
    const value = input.value.trim();
    if (!value) return;
    button.disabled = true;
    try {
      const { error } = await client().from("cafe_messages").insert({
        table_id:activeTable.id,user_id:user.id,content:value
      });
      if (error) throw error;
      input.value = "";
      await awardCafeXp(5,"Thanks for adding to the conversation!");
      status("Sent. Make yourself comfortable. ☕");
    } catch (error) {
      console.error("Virtual Café send failed:",error);
      status(error.message || "Your message could not be sent. Please try again.",true);
    } finally {
      button.disabled = false;
      input.focus();
    }
  }

  function subscribeToTable(table) {
    const db = client();
    messageChannel = db.channel("virtual-cafe-messages-" + table.id)
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"cafe_messages",filter:"table_id=eq." + table.id},async payload => {
        if (!activeTable || activeTable.id !== table.id) return;
        const msg = payload.new;
        await loadProfiles([msg.user_id]);
        const host = $("vcMessages");
        if (!host || host.querySelector('[data-message-id="' + msg.id + '"]')) return;
        const profile = profileCache.get(msg.user_id) || {};
        const article = document.createElement("article");
        article.className = "vc-message" + (msg.user_id === user.id ? " mine" : "");
        article.dataset.messageId = msg.id;
        article.innerHTML = '<strong class="vc-message-author">' + escapeHtml(profile.avatar || "💜") + ' ' + escapeHtml(profile.display_name || "Tambay") + '</strong><p>' + escapeHtml(msg.content) + '</p><time>' + escapeHtml(timeLabel(msg.created_at)) + '</time>';
        if (host.querySelector(".vc-empty")) host.innerHTML = "";
        host.appendChild(article);
        host.scrollTop = host.scrollHeight;
        if (msg.user_id !== user.id) document.dispatchEvent(new Event("tambayan:notification"));
      })
      .subscribe();

    presenceChannel = db.channel("virtual-cafe-presence-" + table.id,{config:{presence:{key:user.id}}});
    presenceChannel.on("presence",{event:"sync"},() => {
      renderMembers(table.id).catch(console.warn);
      renderRemotePlayers();
    });
    presenceChannel.on("presence",{event:"join"},() => renderRemotePlayers());
    presenceChannel.on("presence",{event:"leave"},() => renderRemotePlayers());
    presenceChannel.subscribe(async state => {
      if (state === "SUBSCRIBED") await publishPlayerState();
    });
  }

  async function publishPlayerState() {
    if (!presenceChannel || !activeTable || !user) return;
    try {
      await presenceChannel.track({
        user_id:user.id,
        display_name:myProfile.display_name || "Tambay",
        avatar:myProfile.avatar || "💜",
        appearance:playerAppearance,
        x:playerX,
        y:playerY,
        action:isSeated ? "sit" : (isWalking ? "walk" : "idle"),
        emote:activeEmote,
        online_at:new Date().toISOString()
      });
    } catch (error) { console.warn("Café avatar sync:",error); }
  }

  function renderRemotePlayers() {
    if (!worldScene || !presenceChannel || !user) return;
    let layer = (worldCanvas || worldScene).querySelector(".vc-remote-players");
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "vc-remote-players";
      layer.setAttribute("aria-hidden","true");
      (worldCanvas || worldScene).appendChild(layer);
    }
    const states = presenceChannel.presenceState();
    const visitors = [];
    Object.entries(states || {}).forEach(([key,entries]) => {
      if (key === user.id) return;
      (entries || []).forEach(entry => {
        if (entry.user_id && entry.user_id !== user.id) visitors.push(entry);
      });
    });
    layer.innerHTML = visitors.map(visitor => {
      const x = Math.max(7,Math.min(93,Number(visitor.x) || 54));
      const y = Math.max(56,Math.min(91,Number(visitor.y) || 82));
      const name = escapeHtml(visitor.display_name || "Tambay");
      const seated = visitor.action === "sit" ? " is-seated" : "";
      return '<div class="vc-remote-player' + seated + (visitor.action === "walk" ? ' is-walking' : '') + '" style="--player-x:' + x + '%;--player-y:' + y + '%">' + (visitor.emote ? '<span class="vc-emote-bubble">' + escapeHtml(visitor.emote) + '</span>' : '') + '<span class="vc-remote-character">' + characterSvg(visitor.appearance,visitor.action === "sit") + '</span><span class="vc-remote-name">' + name + '</span></div>';
    }).join("");
    window.dispatchEvent(new CustomEvent("vc3d:remote-players",{detail:visitors}));
  }

  async function leaveActive(removeMembership) {
    if (heartbeat) window.clearInterval(heartbeat);
    heartbeat = null;
    const db = client();
    if (messageChannel) await db.removeChannel(messageChannel);
    if (presenceChannel) await db.removeChannel(presenceChannel);
    messageChannel = null;
    presenceChannel = null;
    if (removeMembership && activeTable && user) {
      await db.from("cafe_table_members").delete().eq("table_id",activeTable.id).eq("user_id",user.id);
    }
    activeTable = null;
  }

  async function openCafe() {
    showView(true);
    content.innerHTML = '<p class="vc-status">Opening the café…</p>';
    try {
      const signedIn = await getIdentity();
      if (!signedIn) {
        renderSignIn();
        return;
      }
      await loadTables();
    } catch (error) {
      console.error("Virtual Café setup failed:",error);
      content.innerHTML = '<p class="vc-status" role="alert">' + escapeHtml(error.message || "The café could not open.") + '</p>';
    }
  }

  const menuToggle = $("vcMenuToggle");
  const drinkMenu = $("vcDrinkMenu");
  if (menuToggle && drinkMenu) {
    menuToggle.addEventListener("click", () => {
      const opening = drinkMenu.hidden;
      drinkMenu.hidden = !opening;
      menuToggle.setAttribute("aria-expanded",String(opening));
    });
    drinkMenu.querySelectorAll("[data-drink]").forEach(button => {
      button.addEventListener("click", () => {
        const choice = $("vcDrinkChoice");
        if (choice) choice.textContent = "Coming right up: " + button.dataset.drink + ". Enjoy your visit! 💜";
        drinkMenu.querySelectorAll("[data-drink]").forEach(item => item.setAttribute("aria-pressed",String(item === button)));
      });
    });
  }
  const rainToggle = $("vcRainToggle");
  if (rainToggle) rainToggle.addEventListener("click", () => {
    const enabled = view.classList.toggle("vc-rainy");
    rainToggle.setAttribute("aria-pressed",String(enabled));
  });
  const lightToggle = $("vcLightToggle");
  if (lightToggle) lightToggle.addEventListener("click", () => {
    const enabled = view.classList.toggle("vc-night");
    lightToggle.setAttribute("aria-pressed",String(enabled));
  });

  const player = $("vcPlayer");
  const worldScene = document.querySelector(".vc-world-scene");
  let worldCanvas=null,worldZoom=1;
  if(worldScene){
    worldCanvas=document.createElement("div");worldCanvas.className="vc-world-canvas";
    while(worldScene.firstChild)worldCanvas.appendChild(worldScene.firstChild);
    worldScene.appendChild(worldCanvas);
    const controls=document.createElement("div");controls.className="vc-view-controls";controls.setAttribute("role","group");controls.setAttribute("aria-label","Café screen controls");
    controls.innerHTML='<button type="button" data-view-action="out" aria-label="Zoom out">−</button><button type="button" data-view-action="reset" aria-label="Reset view">⤢</button><button type="button" data-view-action="in" aria-label="Zoom in">+</button><button type="button" data-view-action="full" aria-label="Toggle fullscreen">⛶</button>';
    worldScene.appendChild(controls);
    controls.addEventListener("click",event=>{const b=event.target.closest("[data-view-action]");if(!b)return;const a=b.dataset.viewAction;
      if(a==="in")worldZoom=Math.min(1.45,worldZoom+.1);if(a==="out")worldZoom=Math.max(1,worldZoom-.1);if(a==="reset")worldZoom=1;
      if(a==="full"){if(document.fullscreenElement)document.exitFullscreen?.();else worldScene.requestFullscreen?.();}
      worldCanvas.style.transform="scale("+worldZoom+")";const reset=controls.querySelector('[data-view-action="reset"]');if(reset)reset.title="Reset view · "+Math.round(worldZoom*100)+"%";
    });
  }
  const worldHint = $("vcWorldHint");
  const standButton = $("vcStandButton");
  let playerX = 54, playerY = 82, isSeated = false, isWalking = false, walkTimer = null, activeEmote = "", emoteTimer = null;
  function movePlayer(x,y,action) {
    if (!player || !worldScene) return;
    playerX = Math.max(7,Math.min(93,x));
    playerY = Math.max(56,Math.min(91,y));
    isSeated = action === "sit";
    player.style.setProperty("--player-x",playerX+"%");
    player.style.setProperty("--player-y",playerY+"%");
    player.classList.toggle("is-seated",isSeated);
    isWalking=!isSeated;
    player.classList.toggle("is-walking",isWalking);
    if (walkTimer) window.clearTimeout(walkTimer);
    if (isWalking) walkTimer=window.setTimeout(() => { isWalking=false; if(player) player.classList.remove("is-walking"); publishPlayerState(); },460);
    if (standButton) standButton.hidden = !isSeated;
    const localBody=player && player.querySelector(".vc-player-body");
    if (localBody) localBody.innerHTML=characterSvg(playerAppearance,isSeated);
    window.dispatchEvent(new CustomEvent("vc3d:local-player",{detail:{x:playerX,y:playerY,seated:isSeated}}));
    publishPlayerState();
    if (worldHint) worldHint.textContent = isSeated ? "You're settled in. Enjoy the company. 💜" : (action || "You're exploring the café. Tap somewhere else to keep walking.");
  }

  function sendCafeEmote(value) {
    activeEmote=value;
    if (player) {
      let bubble=player.querySelector(".vc-emote-bubble");
      if (!bubble) { bubble=document.createElement("span"); bubble.className="vc-emote-bubble"; player.appendChild(bubble); }
      bubble.textContent=value;
    }
    publishPlayerState();
    if (emoteTimer) window.clearTimeout(emoteTimer);
    emoteTimer=window.setTimeout(() => {
      activeEmote="";
      const bubble=player && player.querySelector(".vc-emote-bubble");
      if (bubble) bubble.remove();
      publishPlayerState();
    },2600);
  }
  document.querySelectorAll("[data-cafe-emote]").forEach(button => button.addEventListener("click",() => sendCafeEmote(button.dataset.cafeEmote)));

  if (worldScene && player) {
    worldScene.addEventListener("click",event => {
      if (event.target.closest("[data-cafe-object]") || event.target.closest(".vc-world-atmosphere") || event.target.closest(".vc-player")) return;
      const rect=worldScene.getBoundingClientRect();
      const x=((event.clientX-rect.left)/rect.width)*100;
      const y=((event.clientY-rect.top)/rect.height)*100;
      if (y >= 54) movePlayer(x,y,"Walking over to that spot…");
    });
  }
  document.querySelectorAll("[data-walk]").forEach(button => button.addEventListener("click",() => {
    const step=6, direction=button.dataset.walk;
    movePlayer(playerX+(direction==="right"?step:direction==="left"?-step:0),playerY+(direction==="down"?step:direction==="up"?-step:0),"Moving around the café…");
  }));
  if (standButton) standButton.addEventListener("click",() => movePlayer(playerX,Math.min(91,playerY+3),"You're back on your feet."));
  function handleCafeObject(event) {
    const button = event.target.closest("[data-cafe-object]");
    if (!button) return;
    const note = $("vcCafeDiscovery");
    const object = button.dataset.cafeObject;
    const destinations = {barista:[35,72],books:[52,62],window:[82,67],plant:[12,77],sofa:[67,76]};
    const destination=destinations[object];
    if (destination) movePlayer(destination[0],destination[1],object==="sofa"?"Finding a comfy seat…":"Walking over…");
    const discoveries = {
      books:"A handwritten note is tucked between the pages: “You do not have to be productive to deserve a peaceful moment.” 📖",
      window:"Beyond the glass, the city keeps glowing. Somewhere out there, another person is finding their own little place to pause. 🌙",
      plant:"A tiny new leaf is unfurling. A reminder that small things can still be growing, even on quiet days. 🌱",
      sofa:"The soft sofa is saved for slow conversations, quiet company and the occasional afternoon nap. 🫶"
    };
    if (object === "sofa") {
      movePlayer(67,76,"sit");
      if (note) note.textContent = discoveries.sofa;
    } else if (object === "barista") {
      const menu = $("vcDrinkMenu");
      const toggle = $("vcMenuToggle");
      if (menu && menu.hidden && toggle) toggle.click();
      if (note) note.textContent = "Welcome to the counter! Choose a virtual treat from today's café menu. ☕";
    } else if (note) {
      note.textContent = discoveries[object] || "Take your time and enjoy the café. 💜";
    }
    document.querySelectorAll("[data-cafe-object]").forEach(item => item.setAttribute("aria-pressed",String(item === button)));
    if (note && button.classList.contains("vc-scene-hotspot")) {
      note.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",block:"nearest"});
    }
  }
  const objectDock = $("vcCafeObjects");
  const cafeScene = document.querySelector(".vc-cafe-scene");
  if (objectDock) objectDock.addEventListener("click",handleCafeObject);
  if (cafeScene) cafeScene.addEventListener("click",handleCafeObject);

  const soundToggle = $("vcSoundToggle");
  let ambienceContext = null;
  let ambienceSource = null;
  let ambienceGain = null;
  let ambienceFilter = null;
  let ambienceRoomTone = null;
  let ambienceRoomGain = null;

  async function stopAmbience() {
    if (ambienceGain && ambienceContext) {
      const now = ambienceContext.currentTime;
      ambienceGain.gain.cancelScheduledValues(now);
      ambienceGain.gain.setTargetAtTime(0,now,0.12);
      if (ambienceRoomGain) ambienceRoomGain.gain.setTargetAtTime(0,now,0.1);
      await new Promise(resolve => window.setTimeout(resolve,420));
    }
    try { if (ambienceSource) ambienceSource.stop(); } catch (_) {}
    try { if (ambienceRoomTone) ambienceRoomTone.stop(); } catch (_) {}
    if (ambienceContext) await ambienceContext.close().catch(() => {});
    ambienceContext = ambienceSource = ambienceGain = ambienceFilter = ambienceRoomTone = ambienceRoomGain = null;
  }

  async function startAmbience() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) throw new Error("Ambient sound is not supported by this browser.");
    ambienceContext = new AudioCtor();
    await ambienceContext.resume();
    const sampleRate = ambienceContext.sampleRate;
    const buffer = ambienceContext.createBuffer(1,sampleRate * 5,sampleRate);
    const channel = buffer.getChannelData(0);
    let last = 0;
    for (let i=0;i<channel.length;i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.018 * white) / 1.018;
      channel[i] = last * 3.5;
    }
    ambienceSource = ambienceContext.createBufferSource();
    ambienceSource.buffer = buffer;
    ambienceSource.loop = true;
    ambienceFilter = ambienceContext.createBiquadFilter();
    ambienceFilter.type = "lowpass";
    ambienceFilter.frequency.value = 820;
    ambienceFilter.Q.value = 0.55;
    ambienceGain = ambienceContext.createGain();
    ambienceGain.gain.value = 0;
    ambienceSource.connect(ambienceFilter).connect(ambienceGain).connect(ambienceContext.destination);
    ambienceSource.start();
    ambienceGain.gain.setTargetAtTime(0.22,ambienceContext.currentTime,1.1);

    ambienceRoomTone = ambienceContext.createOscillator();
    ambienceRoomGain = ambienceContext.createGain();
    ambienceRoomGain.gain.value = 0;
    ambienceRoomTone.type = "sine";
    ambienceRoomTone.frequency.value = 92;
    ambienceRoomTone.connect(ambienceRoomGain).connect(ambienceContext.destination);
    ambienceRoomTone.start();
    ambienceRoomGain.gain.setTargetAtTime(0.008,ambienceContext.currentTime,1.4);
  }

  if (soundToggle) soundToggle.addEventListener("click",async () => {
    soundToggle.disabled = true;
    try {
      if (ambienceContext) {
        await stopAmbience();
        soundToggle.textContent = "♫ Sound off";
        soundToggle.setAttribute("aria-pressed","false");
      } else {
        await startAmbience();
        soundToggle.textContent = "♫ Sound on";
        soundToggle.setAttribute("aria-pressed","true");
      }
    } catch (error) {
      console.warn("Café ambience:",error);
      await stopAmbience();
      soundToggle.textContent = "♫ Sound unavailable";
      soundToggle.setAttribute("aria-pressed","false");
    } finally {
      soundToggle.disabled = false;
    }
  });

  openButton.addEventListener("click",openCafe);
  backButton.addEventListener("click",async () => {
    await leaveActive(true);
    showView(false);
  });
  window.addEventListener("pagehide",() => {
    if (ambienceContext) stopAmbience();
    if (heartbeat) window.clearInterval(heartbeat);
    if (activeTable && user && client()) {
      client().from("cafe_table_members").delete().eq("table_id",activeTable.id).eq("user_id",user.id);
    }
  });
  document.addEventListener("visibilitychange",() => {
    if (!document.hidden && activeTable) {
      client().from("cafe_table_members").update({last_seen_at:new Date().toISOString()})
        .eq("table_id",activeTable.id).eq("user_id",user.id);
    }
  });
  window.addEventListener("hashchange",() => {
    if (view.hidden) return;
    if (location.hash !== "#hangout") leaveActive(true);
  });
})();