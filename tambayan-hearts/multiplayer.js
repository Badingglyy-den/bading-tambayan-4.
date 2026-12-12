(() => {
  'use strict';
  if (window.__tambayanHeartsMultiplayerLoaded) return;
  window.__tambayanHeartsMultiplayerLoaded = true;

  const SUPABASE_URL = 'https://lieisalrqexbqvgjwekv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_sDPQI0S05ykOaMye6_CrzA_zMOskR0P';
  const SPECIES = {
    bunny: {name:'Bunny',emoji:'🐰',fur:'#fffafc',shade:'#f4bfd7',detail:'#e99ab8',traits:'Gentle, bouncy and curious'},
    bear: {name:'Bear',emoji:'🐻',fur:'#c58b5d',shade:'#e9bd91',detail:'#805333',traits:'Cozy, cuddly and brave'},
    fox: {name:'Fox',emoji:'🦊',fur:'#e98b4d',shade:'#fff0d8',detail:'#a94f2e',traits:'Playful, clever and adventurous'},
    cat: {name:'Kitten',emoji:'🐱',fur:'#c5b7d8',shade:'#f4c5d8',detail:'#756287',traits:'Quiet, curious and graceful'},
    puppy: {name:'Puppy',emoji:'🐶',fur:'#d9b58a',shade:'#f3dfc3',detail:'#8b6548',traits:'Loyal, sunny and silly'},
    deer: {name:'Fawn',emoji:'🦌',fur:'#c99162',shade:'#f3d4a9',detail:'#8b5d3b',traits:'Soft-hearted, gentle and dreamy'},
    frog: {name:'Frog',emoji:'🐸',fur:'#8fc68a',shade:'#c7e9a9',detail:'#4f8d58',traits:'Cheerful, quirky and loves puddles'}
  };
  const $ = (id) => document.getElementById(id);
  const readLocal = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; } };
  let currentUser = null;
  let client = null;
  let presenceChannel = null;
  let myProfile = null;
  let onlinePlayers = [];
  let busy = false;

  const style = document.createElement('style');
  style.textContent = [
    '.pet-multiplayer-card{margin:0 16px 15px;padding:15px;border:1px solid #eee3f1;border-radius:18px;background:linear-gradient(145deg,#fffaff,#f8eff9)}',
    '.pet-multiplayer-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:7px}',
    '.pet-multiplayer-head h3{font-size:14px;margin:0;color:#513a60}',
    '.pet-multiplayer-head p{font-size:10px;color:#897b9b;margin:5px 0 0;line-height:1.45}',
    '.pet-online-status{font-size:9px;font-weight:850;color:#6b8c75;background:#e7f4e9;border-radius:99px;padding:6px 8px;white-space:nowrap}',
    '.pet-online-status.offline{color:#8b7891;background:#f0e9f2}',
    '.pet-select-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}',
    '.pet-choice{min-width:0;border:1px solid #eadfed;border-radius:14px;background:#fff;padding:8px 4px 7px;color:#624b70;display:flex;flex-direction:column;align-items:center;gap:3px;transition:.16s}',
    '.pet-choice.selected{border:2px solid #a66eae;background:#f7eafa;box-shadow:0 4px 12px #9d6aab22;padding:7px 3px 6px}',
    '.pet-choice svg{width:100%;height:78px;max-width:82px;overflow:visible}',
    '.pet-choice strong{font-size:10px}.pet-choice small{font-size:8px;color:#98879e;line-height:1.2;text-align:center}',
    '.pet-choice .pet-check{font-size:8px;color:#8b5d9a;font-weight:900;min-height:10px}',
    '.pet-online-line{font-size:10px;color:#806b8c;line-height:1.5;margin:10px 0 0}',
    '.pet-online-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:12px 16px 16px}',
    '.pet-player-card{min-width:0;background:#fff;border:1px solid #eee4f1;border-radius:15px;padding:9px;text-align:center}',
    '.pet-player-art{height:96px;border-radius:11px;background:linear-gradient(145deg,#f7e8f4,#e5f1e8);display:grid;place-items:center;overflow:hidden}',
    '.pet-player-art svg{height:94px;width:100%;max-width:112px}',
    '.pet-player-card strong{display:block;font-size:11px;margin-top:7px;color:#594265}',
    '.pet-player-card small{display:block;font-size:9px;color:#93839a;margin-top:3px}',
    '.pet-player-card .player-state{display:inline-block;margin-top:6px;font-size:8px;font-weight:900;color:#4d9368;background:#e7f5e9;border-radius:99px;padding:4px 7px}',
    '.pet-empty-online{grid-column:1/-1;background:#f8f0f8;border-radius:13px;padding:14px;color:#806b8c;font-size:10px;line-height:1.5;text-align:center}',
    '.pet-discovery-setting{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:10px;color:#715b7e}.pet-discovery-setting input{accent-color:#9667a6}',
    '.pet-cloud-note{font-size:9px;color:#9a899f;line-height:1.45;margin:8px 0 0}',
    '.pet-avatar-fullbody svg{width:72px;height:76px;overflow:visible}',
    '.profile-strip .avatar svg{width:36px;height:36px;display:block;overflow:visible}',
    '.home-bunny[data-species]:not([data-species=bunny]) #petEars,.wardrobe-bunny[data-species]:not([data-species=bunny]) #petEars{opacity:0}',
    '#homeBunny[data-species=bear] #petBody ellipse,#homeBunny[data-species=bear] #petLegs ellipse,#homeBunny[data-species=bear] #petArms ellipse,#homeBunny[data-species=bear] #petPaws ellipse,#homeBunny[data-species=bear] #petPaws circle,#homeBunny[data-species=bear] #petHead>circle:first-child,#wardrobeBunny[data-species=bear] #petBody ellipse,#wardrobeBunny[data-species=bear] #petLegs ellipse,#wardrobeBunny[data-species=bear] #petArms ellipse,#wardrobeBunny[data-species=bear] #petPaws ellipse,#wardrobeBunny[data-species=bear] #petPaws circle,#wardrobeBunny[data-species=bear] #petHead>circle:first-child{fill:#c58b5d}',
    '#homeBunny[data-species=fox] #petBody ellipse,#homeBunny[data-species=fox] #petLegs ellipse,#homeBunny[data-species=fox] #petArms ellipse,#homeBunny[data-species=fox] #petPaws ellipse,#homeBunny[data-species=fox] #petPaws circle,#homeBunny[data-species=fox] #petHead>circle:first-child,#wardrobeBunny[data-species=fox] #petBody ellipse,#wardrobeBunny[data-species=fox] #petLegs ellipse,#wardrobeBunny[data-species=fox] #petArms ellipse,#wardrobeBunny[data-species=fox] #petPaws ellipse,#wardrobeBunny[data-species=fox] #petPaws circle,#wardrobeBunny[data-species=fox] #petHead>circle:first-child{fill:#e98b4d}',
    '#homeBunny[data-species=cat] #petBody ellipse,#homeBunny[data-species=cat] #petLegs ellipse,#homeBunny[data-species=cat] #petArms ellipse,#homeBunny[data-species=cat] #petPaws ellipse,#homeBunny[data-species=cat] #petPaws circle,#homeBunny[data-species=cat] #petHead>circle:first-child,#wardrobeBunny[data-species=cat] #petBody ellipse,#wardrobeBunny[data-species=cat] #petLegs ellipse,#wardrobeBunny[data-species=cat] #petArms ellipse,#wardrobeBunny[data-species=cat] #petPaws ellipse,#wardrobeBunny[data-species=cat] #petPaws circle,#wardrobeBunny[data-species=cat] #petHead>circle:first-child{fill:#c5b7d8}',
    '#homeBunny[data-species=puppy] #petBody ellipse,#homeBunny[data-species=puppy] #petLegs ellipse,#homeBunny[data-species=puppy] #petArms ellipse,#homeBunny[data-species=puppy] #petPaws ellipse,#homeBunny[data-species=puppy] #petPaws circle,#homeBunny[data-species=puppy] #petHead>circle:first-child,#wardrobeBunny[data-species=puppy] #petBody ellipse,#wardrobeBunny[data-species=puppy] #petLegs ellipse,#wardrobeBunny[data-species=puppy] #petArms ellipse,#wardrobeBunny[data-species=puppy] #petPaws ellipse,#wardrobeBunny[data-species=puppy] #petPaws circle,#wardrobeBunny[data-species=puppy] #petHead>circle:first-child{fill:#d9b58a}',
    '#homeBunny[data-species=deer] #petBody ellipse,#homeBunny[data-species=deer] #petLegs ellipse,#homeBunny[data-species=deer] #petArms ellipse,#homeBunny[data-species=deer] #petPaws ellipse,#homeBunny[data-species=deer] #petPaws circle,#homeBunny[data-species=deer] #petHead>circle:first-child,#wardrobeBunny[data-species=deer] #petBody ellipse,#wardrobeBunny[data-species=deer] #petLegs ellipse,#wardrobeBunny[data-species=deer] #petArms ellipse,#wardrobeBunny[data-species=deer] #petPaws ellipse,#wardrobeBunny[data-species=deer] #petPaws circle,#wardrobeBunny[data-species=deer] #petHead>circle:first-child{fill:#c99162}',
    '#homeBunny[data-species=frog] #petBody ellipse,#homeBunny[data-species=frog] #petLegs ellipse,#homeBunny[data-species=frog] #petArms ellipse,#homeBunny[data-species=frog] #petPaws ellipse,#homeBunny[data-species=frog] #petPaws circle,#homeBunny[data-species=frog] #petHead>circle:first-child,#wardrobeBunny[data-species=frog] #petBody ellipse,#wardrobeBunny[data-species=frog] #petLegs ellipse,#wardrobeBunny[data-species=frog] #petArms ellipse,#wardrobeBunny[data-species=frog] #petPaws ellipse,#wardrobeBunny[data-species=frog] #petPaws circle,#wardrobeBunny[data-species=frog] #petHead>circle:first-child{fill:#8fc68a}',
    '@media(max-width:390px){.pet-select-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.pet-choice svg{height:72px}}'
  ].join('');
  document.head.appendChild(style);

  function bodySvg(species, small) {
    const s = SPECIES[species] || SPECIES.bunny;
    const ears = {
      bunny: '<path d="M43 53 Q24 1 38 4 Q57 3 57 52Z M63 52 Q62 2 81 5 Q94 8 77 55Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><path d="M43 43 Q35 13 41 13 Q52 17 51 44Z M70 44 Q70 15 81 14 Q86 17 76 45Z" fill="'+s.shade+'"/>',
      bear: '<circle cx="40" cy="48" r="16" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><circle cx="80" cy="48" r="16" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><circle cx="40" cy="48" r="8" fill="'+s.shade+'"/><circle cx="80" cy="48" r="8" fill="'+s.shade+'"/>',
      fox: '<path d="M27 58 L35 9 Q53 22 58 56Z M62 56 Q70 22 88 9 L96 58Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><path d="M36 43 L39 18 L53 49Z M70 49 L84 18 L88 43Z" fill="'+s.shade+'"/>',
      cat: '<path d="M27 60 L33 12 L58 49Z M62 49 L87 12 L93 60Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><path d="M36 45 L39 24 L51 47Z M69 47 L81 24 L84 45Z" fill="'+s.shade+'"/>',
      puppy: '<path d="M34 36 Q10 29 15 65 Q18 83 38 72Z M82 36 Q106 29 101 65 Q98 83 78 72Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/>',
      deer: '<path d="M33 53 Q17 28 23 22 Q39 24 42 49Z M85 53 Q101 28 95 22 Q79 24 76 49Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><path d="M39 32 Q26 12 22 4 M30 17 L18 15 M79 32 Q92 12 96 4 M88 17 L100 15" fill="none" stroke="'+s.detail+'" stroke-width="4" stroke-linecap="round"/>',
      frog: '<circle cx="40" cy="37" r="17" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><circle cx="80" cy="37" r="17" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/>'
    }[species] || '';
    const tail = species === 'fox'
      ? '<path d="M79 112 Q110 106 102 137 Q95 158 72 139 Q96 139 88 121Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><path d="M73 140 Q91 143 96 130 Q96 149 78 148Z" fill="'+s.shade+'"/>'
      : species === 'cat' ? '<path d="M82 115 Q111 112 101 137 Q93 151 80 140 Q104 139 91 124Z" fill="none" stroke="'+s.fur+'" stroke-width="9" stroke-linecap="round"/>'
      : '<ellipse cx="91" cy="128" rx="11" ry="10" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/>';
    const face = species === 'frog'
      ? '<ellipse cx="45" cy="69" rx="3" ry="4" fill="#314d36"/><ellipse cx="75" cy="69" rx="3" ry="4" fill="#314d36"/><path d="M50 81 Q60 89 70 81" fill="none" stroke="#4f8d58" stroke-width="2.5" stroke-linecap="round"/>'
      : '<ellipse cx="46" cy="70" rx="3.2" ry="4" fill="#493b50"/><ellipse cx="74" cy="70" rx="3.2" ry="4" fill="#493b50"/><ellipse cx="60" cy="79" rx="4" ry="3" fill="'+s.detail+'"/><path d="M60 82 Q55 88 50 84 M60 82 Q65 88 70 84" fill="none" stroke="#805f78" stroke-width="1.8" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 120 160" role="img" aria-label="Full body '+s.name+' pet"><ellipse cx="60" cy="150" rx="34" ry="5" fill="#8d759a" opacity=".18"/>'+tail+ears+'<ellipse cx="60" cy="112" rx="27" ry="31" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><path d="M41 103 Q28 111 31 130" fill="none" stroke="'+s.fur+'" stroke-width="10" stroke-linecap="round"/><path d="M79 103 Q92 111 89 130" fill="none" stroke="'+s.fur+'" stroke-width="10" stroke-linecap="round"/><ellipse cx="43" cy="139" rx="13" ry="8" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><ellipse cx="77" cy="139" rx="13" ry="8" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/><circle cx="60" cy="67" r="31" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="2"/>'+face+(species==='deer'?'<circle cx="43" cy="97" r="3" fill="#fff2d8"/><circle cx="74" cy="116" r="3" fill="#fff2d8"/>':'')+(species==='fox'?'<path d="M60 78 Q52 94 60 96 Q68 94 60 78Z" fill="'+s.shade+'"/>':'')+'</svg>';
  }

  function addHomeSpeciesDetails(container,species) {
    if (!container) return;
    const svg = container.querySelector('svg');
    if (!svg) return;
    let g = svg.querySelector('#petSpeciesDetails');
    if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg','g'); g.setAttribute('id','petSpeciesDetails'); g.setAttribute('pointer-events','none'); const head=svg.querySelector('#petHead'); svg.insertBefore(g,head||null); }
    const s=SPECIES[species]||SPECIES.bunny;
    const art={
      bunny:'',
      bear:'<circle cx="79" cy="52" r="18" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><circle cx="141" cy="52" r="18" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><circle cx="79" cy="52" r="9" fill="'+s.shade+'"/><circle cx="141" cy="52" r="9" fill="'+s.shade+'"/>',
      fox:'<path d="M57 67 L72 4 Q91 19 98 65Z M123 65 Q130 19 149 4 L164 67Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><path d="M72 49 L76 18 L91 53Z M129 53 L144 18 L148 49Z" fill="'+s.shade+'"/>',
      cat:'<path d="M55 67 L67 5 L103 55Z M117 55 L153 5 L165 67Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><path d="M69 49 L73 21 L93 54Z M127 54 L147 21 L151 49Z" fill="'+s.shade+'"/>',
      puppy:'<path d="M76 60 Q36 37 34 89 Q38 123 70 111Z M144 60 Q184 37 186 89 Q182 123 150 111Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/>',
      deer:'<ellipse cx="79" cy="53" rx="16" ry="25" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><ellipse cx="141" cy="53" rx="16" ry="25" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><path d="M83 38 Q60 8 58 1 M67 19 L49 17 M137 38 Q160 8 162 1 M153 19 L171 17" fill="none" stroke="'+s.detail+'" stroke-width="5" stroke-linecap="round"/>',
      frog:'<circle cx="79" cy="48" r="19" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><circle cx="141" cy="48" r="19" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/>'
    };
    g.innerHTML=art[species]||'';
  }

  function applySpecies(species) {
    if (!SPECIES[species]) species = 'bunny';
    ['homeBunny','wardrobeBunny'].forEach(id => {
      const el = $(id);
      if (el) { el.dataset.species = species; el.setAttribute('aria-label', (petName() || 'Your pet')+', a full-body '+SPECIES[species].name.toLowerCase()); addHomeSpeciesDetails(el,species); }
    });
    const avatar = $('petAvatar');
    if (avatar) { avatar.innerHTML = bodySvg(species, true); avatar.classList.add('pet-avatar-fullbody'); }
    const meta = $('petMeta');
    if (meta) meta.textContent = SPECIES[species].name+' · '+SPECIES[species].traits;
    const strip = document.querySelector('.profile-strip .avatar');
    if (strip) strip.innerHTML = bodySvg(species, true);
    document.querySelectorAll('.pet-choice').forEach(btn => {
      const selected = btn.dataset.species === species;
      btn.classList.toggle('selected', selected);
      btn.querySelector('.pet-check').textContent = selected ? '✓ SELECTED' : '';
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
    try { localStorage.setItem('tambayanHeartsPetSpecies', species); } catch (_) {}
    if (window.tambayanHeartsSetMySpecies) window.tambayanHeartsSetMySpecies(species);
  }

  function petName() {
    const input = $('petNameInput');
    return (input && input.value.trim()) || readLocal('tambayanHeartsPetName','Pip');
  }

  function setStatus(message, online) {
    const el = $('petOnlineStatus');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('offline', !online);
  }

  function injectChooser() {
    const home = $('view-home');
    if (!home || $('petMultiplayerCard')) return;
    const intro = home.querySelector('.match-intro');
    if (!intro) return;
    const card = document.createElement('section');
    card.className = 'pet-multiplayer-card';
    card.id = 'petMultiplayerCard';
    card.innerHTML = '<div class="pet-multiplayer-head"><div><h3>🐾 Choose your own little companion</h3><p>Every player gets their own full-body pet. Pick the friend you want to bring into Tambayan Hearts.</p></div><span class="pet-online-status offline" id="petOnlineStatus">Connecting…</span></div><div class="pet-select-grid" id="petSelectGrid"></div><label class="pet-discovery-setting"><input type="checkbox" id="petDiscoverable" checked> Show my pet in the public neighborhood</label><p class="pet-online-line" id="petSaveStatus">Your pet choice is saved on this device until your Tambayan account connects.</p><p class="pet-cloud-note">Online pet profiles are tied to your signed-in Tambayan account. Your email and private account details are never shown to other players.</p>';
    intro.insertAdjacentElement('afterend', card);
    const grid = $('petSelectGrid');
    Object.keys(SPECIES).forEach(species => {
      const s = SPECIES[species];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pet-choice';
      btn.dataset.species = species;
      btn.innerHTML = bodySvg(species)+'<strong>'+s.name+'</strong><small>'+s.traits+'</small><span class="pet-check"></span>';
      btn.addEventListener('click', () => {
        applySpecies(species);
        if (myProfile) saveCloudProfile({species:species});
        else if ($('petSaveStatus')) $('petSaveStatus').textContent = 'Your '+s.name.toLowerCase()+' is selected. Sign in to Tambayanverse to share it with everyone.';
      });
      grid.appendChild(btn);
    });
    const discoverable = $('petDiscoverable');
    if (discoverable) discoverable.addEventListener('change', () => {
      if (myProfile) saveCloudProfile({discoverable:discoverable.checked});
      else if ($('petSaveStatus')) $('petSaveStatus').textContent = 'This setting will sync when your Tambayan account is connected.';
    });
  }

  async function saveCloudProfile(changes) {
    if (!client || !currentUser || !myProfile || busy) return;
    busy = true;
    const next = Object.assign({}, myProfile, changes || {}, {
      user_id: currentUser.id,
      pet_name: petName(),
      updated_at: new Date().toISOString()
    });
    const {data,error} = await client.from('tambayan_pet_profiles').upsert(next,{onConflict:'user_id'}).select().single();
    busy = false;
    if (error) {
      console.error('Tambayan Hearts profile save failed:',error);
      if ($('petSaveStatus')) $('petSaveStatus').textContent = 'Could not sync just now. Your pet is still saved on this device.';
      return;
    }
    myProfile = data;
    if ($('petSaveStatus')) $('petSaveStatus').textContent = 'Saved to your Tambayan account · your pet is ready to meet friends! 💗';
    if (myProfile && myProfile.discoverable) connectPresence();
    else if (presenceChannel) { client.removeChannel(presenceChannel); presenceChannel = null; onlinePlayers = []; renderOnlinePlayers(); }
  }

  function presencePayload() {
    return {
      user_id: currentUser.id,
      pet_name: myProfile ? myProfile.pet_name : petName(),
      species: myProfile ? myProfile.species : readLocal('tambayanHeartsPetSpecies','bunny'),
      personality: myProfile ? myProfile.personality : readLocal('tambayanHeartsPersonality','curious'),
      life_stage: readLocal('tambayanHeartsGrowthXP','0') >= 36 ? 'Adult' : readLocal('tambayanHeartsGrowthXP','0') >= 12 ? 'Teen' : 'Baby',
      seen_at: new Date().toISOString()
    };
  }

  function renderOnlinePlayers() {
    const match = $('matchGrid');
    const visits = document.querySelector('#view-visits .visit-grid');
    const unique = new Map();
    onlinePlayers.forEach(p => { if (p.user_id && p.user_id !== (currentUser && currentUser.id)) unique.set(p.user_id,p); });
    const list = Array.from(unique.values());
    if ($('onlineCount')) $('onlineCount').textContent = list.length+' online';
    const empty = '<div class="pet-empty-online">🌷 No other pets are online right now. Leave Tambayan Hearts open and your friends will appear here when they join.</div>';
    const cards = list.map(p => {
      const species = SPECIES[p.species] ? p.species : 'bunny';
      const name = String(p.pet_name || 'Little friend').replace(/[&<>"']/g,'');
      const label = SPECIES[species].name;
      return '<article class="pet-player-card"><div class="pet-player-art">'+bodySvg(species)+'</div><strong>'+name+'</strong><small>'+label+' · '+String(p.life_stage || 'Baby')+' · '+String(p.personality || 'curious')+'</small><span class="player-state">● ONLINE</span></article>';
    }).join('');
    if (match) match.innerHTML = cards || empty;
    if (visits) visits.innerHTML = cards || empty;
    if (window.tambayanHeartsSetOnlineVisitors) window.tambayanHeartsSetOnlineVisitors(list);
  }

  function connectPresence() {
    if (!client || !currentUser || !myProfile || !myProfile.discoverable) {
      onlinePlayers = [];
      renderOnlinePlayers();
      return;
    }
    if (presenceChannel) client.removeChannel(presenceChannel);
    presenceChannel = client.channel('tambayan-hearts-neighborhood',{config:{presence:{key:currentUser.id}}});
    presenceChannel.on('presence',{event:'sync'},() => {
      const state = presenceChannel.presenceState();
      onlinePlayers = Object.values(state).flat().filter(p => p && p.user_id);
      renderOnlinePlayers();
    });
    presenceChannel.subscribe(async status => {
      if (status === 'SUBSCRIBED') {
        try { await presenceChannel.track(presencePayload()); } catch (error) { console.warn('Pet presence could not start:',error); }
      }
    });
  }

  async function loadMyProfile() {
    if (!client || !currentUser) {
      setStatus('Sign in required for online play',false);
      if ($('petSaveStatus')) $('petSaveStatus').textContent = 'You can choose a pet here, but sign in to Tambayanverse to save it online and meet other players.';
      return;
    }
    setStatus('Loading your pet…',false);
    const {data,error} = await client.from('tambayan_pet_profiles').select('*').eq('user_id',currentUser.id).maybeSingle();
    if (error) {
      console.error('Could not load Tambayan Hearts profile:',error);
      setStatus('Online setup needs attention',false);
      if ($('petSaveStatus')) $('petSaveStatus').textContent = 'Your pet can still be chosen locally, but the online pet profile could not load.';
      return;
    }
    if (data) {
      myProfile = data;
    } else {
      const initial = {
        user_id:currentUser.id,
        pet_name:petName(),
        species:readLocal('tambayanHeartsPetSpecies','bunny'),
        personality:readLocal('tambayanHeartsPersonality','curious'),
        discoverable:true,
        allow_visitors:true
      };
      const created = await client.from('tambayan_pet_profiles').upsert(initial,{onConflict:'user_id'}).select().single();
      if (created.error) {
        console.error('Could not create Tambayan Hearts profile:',created.error);
        setStatus('Could not create pet profile',false);
        return;
      }
      myProfile = created.data;
    }
    try {
      localStorage.setItem('tambayanHeartsPetName',myProfile.pet_name);
      localStorage.setItem('tambayanHeartsPetSpecies',myProfile.species);
      localStorage.setItem('tambayanHeartsPersonality',myProfile.personality);
    } catch (_) {}
    if ($('petNameInput')) $('petNameInput').value = myProfile.pet_name;
    applySpecies(myProfile.species);
    if ($('petDiscoverable')) $('petDiscoverable').checked = !!myProfile.discoverable;
    setStatus('Tambayan account connected',true);
    if ($('petSaveStatus')) $('petSaveStatus').textContent = 'Your pet is saved online. Friends can see '+myProfile.pet_name+' when you are here. 💗';
    connectPresence();
    renderOnlinePlayers();
  }

  function initSupabase() {
    if (!window.supabase || !window.supabase.createClient) {
      setStatus('Online service unavailable',false);
      return;
    }
    client = window.tambayanSupabaseClient || (window.tambayanSupabaseClient = window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{
      auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true,storage:window.localStorage,storageKey:'sb-lieisalrqexbqvgjwekv-auth-token'}
    }));
    client.auth.onAuthStateChange((_event,session) => {
      currentUser = session && session.user ? session.user : null;
      if (currentUser) setTimeout(loadMyProfile,0);
      else {
        myProfile = null;
        if (presenceChannel) client.removeChannel(presenceChannel);
        presenceChannel = null;
        onlinePlayers = [];
        renderOnlinePlayers();
        setStatus('Sign in required for online play',false);
      }
    });
    client.auth.getSession().then(({data,error}) => {
      if (error) { setStatus('Account connection failed',false); return; }
      currentUser = data.session && data.session.user ? data.session.user : null;
      if (currentUser) loadMyProfile();
      else setStatus('Sign in required for online play',false);
    });
  }

  function hookNameSave() {
    const save = $('savePetName');
    if (save) save.addEventListener('click',() => {
      if (myProfile) setTimeout(() => saveCloudProfile({pet_name:petName()}),0);
    });
  }

  function init() {
    injectChooser();
    const species = readLocal('tambayanHeartsPetSpecies','bunny');
    applySpecies(species);
    renderOnlinePlayers();
    hookNameSave();
    initSupabase();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();