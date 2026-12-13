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
  const plazaPositions = new Map();
  let plazaRoamTimer = null;
  let plazaControlTimer = null;
  const plazaKeys = new Set();
  let plazaJoystickVector = {x:0,y:0};
  let plazaLastMoveBroadcast = 0;
  let plazaMoveBusy = false;
  const plazaTypingTimers = new Map();
  let plazaTypingReset = null;
  let plazaLastTypingAt = 0;
  let plazaGameRound=null;
  let plazaGameScores={};
  let plazaGameTimer=null;
  let plazaGameLastHit=0;
  const plazaGameSeenEvents=new Set();
  const plazaGameCaughtStars=new Set();
  const plazaGameCombos=new Map();
  let plazaSwipeStart=null;
  let plazaSwipeConsumed=false;
  let currentPlazaDestination='village';
  let adventureState={xp:0,inventory:{timber:0,stone:0,crystal:0,petal:0,moonfish:0,herb:0},gathered:{timber:0,stone:0,crystal:0,petal:0,moonfish:0,herb:0},crafted:[],questDone:false};
  const adventureNodeTimers=new Map();
  const adventureCritterTimers=new Map();
  let adventureCritterCheckAt=0;
  const ADVENTURE_CRITTERS={
    village:[{id:'village-moon-moth',name:'Moon Moth',icon:'🦋',x:39,y:53,reward:'petal'},{id:'village-firefly',name:'Golden Firefly',icon:'✨',x:82,y:38,reward:'crystal'}],
    fountain:[{id:'fountain-moon-moth',name:'Wishing Moth',icon:'🦋',x:25,y:43,reward:'petal'},{id:'fountain-firefly',name:'Fountain Firefly',icon:'✨',x:76,y:72,reward:'crystal'}],
    market:[{id:'market-butterfly',name:'Market Butterfly',icon:'🦋',x:22,y:55,reward:'petal'},{id:'market-ladybug',name:'Little Ladybug',icon:'🐞',x:78,y:43,reward:'herb'}],
    pond:[{id:'pond-dragonfly',name:'Pond Dragonfly',icon:'🪷',x:38,y:43,reward:'herb'},{id:'pond-firefly',name:'Blue Firefly',icon:'✨',x:82,y:38,reward:'crystal'}],
    garden:[{id:'garden-butterfly',name:'Dream Butterfly',icon:'🦋',x:36,y:44,reward:'petal'},{id:'garden-ladybug',name:'Garden Ladybug',icon:'🐞',x:78,y:53,reward:'herb'}]
  };
  const ADVENTURE_ZONES={
    village:[{id:'old-oak',kind:'timber',icon:'🪵',name:'Fallen Oak Branch',x:24,y:66},{id:'river-stone',kind:'stone',icon:'🪨',name:'Smooth River Stone',x:73,y:72},{id:'wood-crate',kind:'timber',icon:'🪵',name:'Driftwood',x:48,y:45}],
    fountain:[{id:'moon-crystal',kind:'crystal',icon:'💎',name:'Moon Crystal',x:30,y:68},{id:'wish-shard',kind:'crystal',icon:'✨',name:'Wishing Shard',x:69,y:64},{id:'fountain-stone',kind:'stone',icon:'🪨',name:'Fountain Pebble',x:52,y:82}],
    market:[{id:'market-herb',kind:'herb',icon:'🌿',name:'Market Herb Bundle',x:28,y:70},{id:'market-wood',kind:'timber',icon:'🪵',name:'Spare Crate Wood',x:72,y:68},{id:'market-stone',kind:'stone',icon:'🪨',name:'Polished Stone',x:50,y:84}],
    pond:[{id:'moonfish-a',kind:'moonfish',icon:'🐟',name:'Moonpetal Fish',x:27,y:62},{id:'moonfish-b',kind:'moonfish',icon:'🐠',name:'Sunscale Fish',x:71,y:70},{id:'pond-herb',kind:'herb',icon:'🌱',name:'Pond Reed',x:49,y:83}],
    garden:[{id:'garden-petal-a',kind:'petal',icon:'🌸',name:'Dream Petals',x:23,y:67},{id:'garden-petal-b',kind:'petal',icon:'🌼',name:'Sunlit Petals',x:72,y:69},{id:'garden-herb',kind:'herb',icon:'🌿',name:'Mint Sprig',x:49,y:83}]
  };
  const ADVENTURE_ITEMS={timber:'Timber',stone:'Stone',crystal:'Moon Crystal',petal:'Dream Petal',moonfish:'Moonfish',herb:'Herb'};

  let plazaHideSeekRound=null;
  const plazaHiddenPets=new Map();

  const style = document.createElement('style');
  style.textContent = [
    ".pet-plaza-overlay{position:fixed!important;inset:0!important;z-index:9999!important;display:none!important;align-items:stretch!important;justify-content:stretch!important;padding:0!important;background:#171321!important}",
    ".pet-plaza-overlay.open{display:flex!important}",
    ".pet-plaza-overlay.gameplay-mode{padding:0!important;background:#17251d!important}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-dialog{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;min-height:100dvh!important;max-height:100dvh!important;overflow:hidden!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;background:#17251d!important}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-head,.pet-plaza-overlay.gameplay-mode .pet-plaza-status,.pet-plaza-overlay.gameplay-mode .pet-plaza-world-hint,.pet-plaza-overlay.gameplay-mode .pet-plaza-game-controls,.pet-plaza-overlay.gameplay-mode .pet-plaza-actions,.pet-plaza-overlay.gameplay-mode .pet-plaza-chat,.pet-plaza-overlay.gameplay-mode .pet-plaza-feed,.pet-plaza-overlay.gameplay-mode .pet-plaza-history{display:none!important}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-world{position:absolute!important;inset:0!important;width:100vw!important;height:100dvh!important;min-height:100dvh!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;touch-action:none!important}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-close{position:fixed!important;z-index:100!important;top:max(8px,env(safe-area-inset-top))!important;right:max(8px,env(safe-area-inset-right))!important;width:38px!important;height:38px!important;padding:0!important;border-radius:50%!important;background:#342744cc!important;color:#fff!important;font-size:0!important;backdrop-filter:blur(8px)}.pet-plaza-overlay.gameplay-mode .pet-plaza-close:after{content:'×';font-size:25px;line-height:1}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-game-hud{position:absolute!important;top:max(9px,env(safe-area-inset-top))!important;left:50%!important;right:auto!important;bottom:auto!important;transform:translateX(-50%);z-index:80!important;display:flex!important;gap:clamp(7px,2vw,18px)!important;width:max-content!important;max-width:calc(100vw - 96px)!important;padding:7px 12px!important;border:1px solid #fff9!important;border-radius:999px!important;background:#302641d9!important;color:#fff!important;font-size:clamp(10px,1.8vw,14px)!important;box-shadow:0 4px 16px #0004!important;pointer-events:none}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-game-progress{position:absolute!important;z-index:79!important;top:0!important;left:0!important;right:0!important;height:4px!important;border-radius:0!important}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-controls{display:none!important}",
    ".pet-plaza-fish{position:absolute;z-index:9;display:grid;place-items:center;width:clamp(34px,5vw,54px);height:clamp(30px,4.5vw,48px);font-size:clamp(25px,4vw,42px);filter:drop-shadow(0 4px 3px #21445b66);pointer-events:none;will-change:transform;animation:plazaFishSwim 3.4s ease-in-out infinite alternate}",
    ".pet-plaza-fish:after{content:'﹏';position:absolute;left:-13px;top:10px;color:#fff9;font-size:19px;animation:plazaFishBubbles 1.2s ease-in-out infinite}",
    ".pet-plaza-fish.swim-reverse{animation-name:plazaFishSwimReverse}",
    ".pet-plaza-fish.is-caught{animation:plazaFishCaught .28s ease-out forwards}",
    "@keyframes plazaFishSwim{from{transform:translate(-50%,-50%) translateX(-24px) rotate(-5deg)}to{transform:translate(-50%,-50%) translateX(34px) rotate(5deg)}}",
    "@keyframes plazaFishSwimReverse{from{transform:translate(-50%,-50%) translateX(28px) scaleX(-1)}to{transform:translate(-50%,-50%) translateX(-32px) scaleX(-1)}}",
    "@keyframes plazaFishBubbles{0%,100%{opacity:.25;transform:translateY(3px)}50%{opacity:1;transform:translateY(-5px)}}",
    "@keyframes plazaFishCaught{to{opacity:0;transform:translate(-50%,-110%) scale(1.8)}}",
    ".pet-plaza-overlay.gameplay-mode .plaza-joystick{width:clamp(76px,14vw,112px)!important;height:clamp(76px,14vw,112px)!important}",
    ".pet-plaza-overlay.gameplay-mode .plaza-control-hint,.pet-plaza-overlay.gameplay-mode .plaza-interact-hint{display:none!important}",
    ".pet-plaza-overlay.gameplay-mode .plaza-game-toast{position:absolute!important;left:50%!important;right:auto!important;bottom:max(22px,env(safe-area-inset-bottom))!important;transform:translateX(-50%);max-width:80vw!important}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-world-object small,.pet-plaza-overlay.gameplay-mode .plaza-hide-spot small{display:none!important}",
    "@media(orientation:portrait){.pet-plaza-overlay.gameplay-mode .pet-plaza-world{height:100dvh!important}}",
    ".pet-plaza-dialog{position:relative!important;width:100%!important;height:100dvh!important;max-width:none!important;max-height:none!important;overflow:auto!important;border-radius:0!important;padding:clamp(8px,1.5vw,18px)!important;background:linear-gradient(180deg,#211c31,#332643 70%,#241c31)!important;box-shadow:none!important;color:#fff}",
    ".pet-plaza-head{position:relative;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 auto 6px;max-width:1500px}",
    ".pet-plaza-head h3{margin:0;color:#fff2ff;font-size:clamp(16px,2.2vw,24px)}.pet-plaza-head p{margin:3px 0 0;color:#d8c9e5;font-size:clamp(9px,1vw,12px)}",
    ".pet-plaza-close{border:1px solid #ffffff40!important;border-radius:999px!important;padding:8px 14px!important;background:#ffffff18!important;color:#fff!important;font-weight:900}",
    ".pet-plaza-status{position:relative;z-index:30;max-width:1500px;margin:0 auto 5px;color:#d8f1d0;font-size:11px}",
    ".pet-plaza-world-hint{position:relative;z-index:30;max-width:1500px;margin:0 auto 6px;color:#e6d8ef;font-size:10px}",
    ".pet-plaza-world{height:min(69dvh,760px)!important;min-height:360px!important;max-width:1500px;margin:0 auto!important;overflow:hidden!important;border:2px solid #8f7aa1!important;border-radius:18px!important;isolation:isolate;background:linear-gradient(180deg,#a9d9f5 0 25%,#c9e8bd 25% 100%)!important;box-shadow:0 14px 35px #09061288,inset 0 0 0 5px #ffffff38!important;touch-action:pan-x pan-y}",
    ".pet-plaza-world:before{content:\"\";position:absolute;inset:0;z-index:0;top:24%;background:repeating-linear-gradient(0deg,#ffffff10 0 1px,transparent 1px 48px),linear-gradient(180deg,#b9dfa9,#86be83 82%,#6eaa76)!important}",
    ".pet-plaza-world:after{content:\"\";position:absolute;z-index:0;left:0;right:0;top:0;height:27%;background:linear-gradient(180deg,#9ed4f2,#d9eff8);pointer-events:none}",
    ".pet-plaza-destination-nav{position:relative;z-index:35;display:flex;gap:7px;max-width:1500px;margin:0 auto 8px;overflow-x:auto;padding:2px 1px 5px}",
    ".pet-plaza-destination-nav button{flex:0 0 auto;border:1px solid #ffffff38;border-radius:999px;padding:8px 13px;background:#ffffff16;color:#f9efff;font-size:11px;font-weight:900;white-space:nowrap}",
    ".pet-plaza-destination-nav button.active{background:#f8e8ff;color:#694c7c;border-color:#fff;box-shadow:0 3px 12px #130b2440}",
    ".plaza-area-title{position:absolute;z-index:24;top:12px;left:50%;transform:translateX(-50%);padding:8px 15px;border-radius:99px;background:#342744d9;color:#fff;font-size:clamp(11px,1.5vw,15px);font-weight:950;white-space:nowrap;box-shadow:0 4px 15px #0003;pointer-events:none}",
    ".plaza-destination-scenery{position:absolute;z-index:1;inset:0;pointer-events:none}",    ".pet-plaza-world.destination-changing{animation:plazaDestinationArrive .42s ease-out}",
    "@keyframes plazaDestinationArrive{0%{filter:brightness(.72);transform:scale(.985)}100%{filter:brightness(1);transform:scale(1)}}",
    ".pet-plaza-destination-nav{pointer-events:auto!important;isolation:isolate}",
    ".pet-plaza-destination-nav button{position:relative;z-index:2;pointer-events:auto!important;cursor:pointer;touch-action:manipulation}",

    ".pet-plaza-world[data-destination=\"fountain\"]{background:linear-gradient(180deg,#a9dff5 0 28%,#b9e4c1 28% 100%)!important}",
    ".pet-plaza-world[data-destination=\"fountain\"] .pet-plaza-path,.pet-plaza-world[data-destination=\"fountain\"] .plaza-world-tree,.pet-plaza-world[data-destination=\"fountain\"] .plaza-world-hill,.pet-plaza-world[data-destination=\"fountain\"] .plaza-world-building,.pet-plaza-world[data-destination=\"fountain\"] [data-world-object=\"market\"],.pet-plaza-world[data-destination=\"fountain\"] [data-world-object=\"pond\"],.pet-plaza-world[data-destination=\"fountain\"] [data-world-object=\"garden\"],.pet-plaza-world[data-destination=\"fountain\"] [data-hide-spot],.pet-plaza-world[data-destination=\"fountain\"] .pet-plaza-deco{display:none!important}",
    ".pet-plaza-world[data-destination=\"fountain\"] [data-world-object=\"fountain\"]{display:grid!important;left:50%!important;top:49%!important;transform:translate(-50%,-50%) scale(1.9)!important;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle at 50% 42%,#d9fbff 0 25%,#8bcfe0 26% 38%,#e9d6fa 40% 52%,#a989c2 54% 65%,#6e5b92 67%)!important;box-shadow:0 0 0 12px #ffffff55,0 18px 25px #315b5b55!important;font-size:42px}",
    ".pet-plaza-world[data-destination=\"fountain\"] .plaza-destination-scenery:before{content:\"\";position:absolute;left:50%;top:49%;width:min(48vw,430px);height:min(48vw,430px);transform:translate(-50%,-50%);border:13px solid #e9d8f4;border-radius:50%;box-shadow:0 0 0 8px #9b80b966,0 0 0 17px #ffffff55,inset 0 0 0 8px #ffffff55}",
    ".pet-plaza-world[data-destination=\"fountain\"] .plaza-destination-scenery:after{content:\"✦   ✧       ✦      ✧\";position:absolute;inset:18% 8%;color:#fff8;font-size:clamp(22px,4vw,44px);letter-spacing:2vw;text-align:center;pointer-events:none}",
    ".pet-plaza-world[data-destination=\"market\"]{background:linear-gradient(180deg,#b5dff2 0 26%,#e8d5aa 26% 100%)!important}",
    ".pet-plaza-world[data-destination=\"market\"] .pet-plaza-path,.pet-plaza-world[data-destination=\"market\"] .plaza-world-tree,.pet-plaza-world[data-destination=\"market\"] .plaza-world-hill,.pet-plaza-world[data-destination=\"market\"] .plaza-world-building,.pet-plaza-world[data-destination=\"market\"] [data-world-object=\"fountain\"],.pet-plaza-world[data-destination=\"market\"] [data-world-object=\"pond\"],.pet-plaza-world[data-destination=\"market\"] [data-world-object=\"garden\"],.pet-plaza-world[data-destination=\"market\"] [data-hide-spot],.pet-plaza-world[data-destination=\"market\"] .pet-plaza-deco{display:none!important}",
    ".pet-plaza-world[data-destination=\"market\"] [data-world-object=\"market\"]{display:grid!important;left:50%!important;top:54%!important;transform:translate(-50%,-50%) scale(1.8)!important;width:150px;height:110px;border-radius:18px;background:linear-gradient(180deg,#f8e2b7 0 42%,#b87862 43% 100%)!important;box-shadow:0 12px 0 #81584e,0 18px 24px #58402c55!important;font-size:42px}",
    ".pet-plaza-world[data-destination=\"market\"] .plaza-destination-scenery:before{content:\"\";position:absolute;left:9%;right:9%;bottom:13%;height:27%;border-radius:18px;background:repeating-linear-gradient(90deg,#fff4 0 2px,transparent 2px 25%),linear-gradient(180deg,#e7c58e,#c18c65);box-shadow:0 10px 0 #8b614b}",
    ".pet-plaza-world[data-destination=\"market\"] .plaza-destination-scenery:after{content:\"🥕      🍓       🧺       🌷\";position:absolute;left:0;right:0;top:28%;text-align:center;font-size:clamp(22px,4vw,42px);letter-spacing:3vw}",
    ".pet-plaza-world[data-destination=\"pond\"] .plaza-world-tree,.pet-plaza-world[data-destination=\"pond\"] .plaza-world-building,.pet-plaza-world[data-destination=\"pond\"] [data-world-object]:not([data-world-object=\"pond\"]),.pet-plaza-world[data-destination=\"pond\"] [data-hide-spot],.pet-plaza-world[data-destination=\"pond\"] .pet-plaza-deco{display:none!important}",
    ".pet-plaza-world[data-destination=\"garden\"] .plaza-world-building,.pet-plaza-world[data-destination=\"garden\"] [data-world-object]:not([data-world-object=\"garden\"]),.pet-plaza-world[data-destination=\"garden\"] .plaza-hide-spot{display:none!important}",
    ".pet-plaza-world[data-destination=\"garden\"] .plaza-world-tree,.pet-plaza-world[data-destination=\"garden\"] .plaza-world-hill{opacity:.45}",
    ".pet-plaza-overlay.gameplay-mode .pet-plaza-destination-nav,.pet-plaza-overlay.gameplay-mode .plaza-area-title{display:none!important}",

    ".pet-plaza-path{position:absolute;z-index:1;left:22%;right:20%;top:38%;height:54%;border:0!important;border-radius:48%;transform:rotate(-10deg);background:linear-gradient(180deg,#f0dfb9,#d8c19a);box-shadow:inset 0 5px 0 #fff5,0 5px 0 #8eac79}",
    ".plaza-world-tree{position:absolute;z-index:2;left:3%;top:18%;width:19%;height:40%;pointer-events:none;filter:drop-shadow(0 7px 3px #3c674a55)}.plaza-world-tree:before{content:\"\";position:absolute;left:42%;top:38%;width:18%;height:60%;background:linear-gradient(90deg,#76503a,#b77c51,#70452f);border-radius:12px}.plaza-world-tree:after{content:\"\";position:absolute;left:0;top:0;width:100%;height:60%;border-radius:48%;background:radial-gradient(circle at 25% 40%,#b8e39a 0 17%,transparent 18%),radial-gradient(circle at 65% 25%,#a6d986 0 22%,transparent 23%),radial-gradient(circle at 52% 65%,#5f9e63 0 43%,transparent 44%),radial-gradient(circle at 20% 75%,#75b56d 0 28%,transparent 29%)}",
    ".plaza-world-hill{position:absolute;z-index:1;right:-4%;top:20%;width:42%;height:25%;border-radius:50%;background:linear-gradient(180deg,#a6d78f,#80bd7d);box-shadow:inset 0 8px 0 #d8f0bf55}",
    ".plaza-world-building{position:absolute;z-index:3;top:17%;width:clamp(88px,14vw,160px);height:clamp(70px,13vw,125px);border-radius:12px 12px 7px 7px;background:linear-gradient(90deg,#f6d6bd,#fff0d9 45%,#e8bfa9);box-shadow:0 8px 0 #a8796c,0 12px 16px #45624a55;pointer-events:none}.plaza-world-building:before{content:\"\";position:absolute;left:-9%;right:-9%;top:-29%;height:45%;background:linear-gradient(135deg,#a77ab4,#714c91);clip-path:polygon(50% 0,100% 100%,0 100%);filter:drop-shadow(0 4px 0 #684d78)}.plaza-world-building:after{content:\"\";position:absolute;left:40%;bottom:0;width:22%;height:48%;border-radius:8px 8px 0 0;background:#956d64;box-shadow:-34px -10px 0 -12px #a7d9f0,34px -10px 0 -12px #a7d9f0}",
    ".plaza-world-building.market{left:31%}.plaza-world-building.cottage{right:7%;top:25%;transform:scale(.86)}",
    ".plaza-world-object{position:absolute;z-index:7;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:62px;padding:5px 7px;border:1px solid #fff9;border-radius:14px;background:#fffD;color:#5e4a68;font-size:clamp(20px,3vw,34px);line-height:1;box-shadow:0 4px 10px #385c3c44;cursor:pointer;touch-action:manipulation}.plaza-world-object small{font-size:9px;font-weight:1000;white-space:nowrap}.plaza-world-object:active{transform:scale(.94)}.plaza-world-object.pond{left:69%;top:58%;background:linear-gradient(145deg,#b8e8f4,#8acde1)}.plaza-world-object.garden{left:27%;top:70%;background:#fff5e9}.plaza-world-object.market-stall{left:44%;top:27%;background:#ffe8c9}.plaza-world-object.fountain{left:52%;top:57%;background:#e7f7ff}",
    ".pet-plaza-live-pet{z-index:5!important;width:clamp(68px,10vw,100px)!important;height:clamp(98px,14vw,132px)!important;transform:translate(-50%,-78%)!important;transition:left .16s linear,top .16s linear!important;filter:drop-shadow(0 8px 4px #36533f77)!important}",
    ".pet-plaza-live-pet svg{height:82%!important;filter:drop-shadow(0 3px 2px #58445c44)}.pet-plaza-live-pet.is-me:after{content:\"\";position:absolute;bottom:0;width:56%;height:10px;border-radius:50%;background:#55406b44;filter:blur(3px)}",
    ".pet-plaza-live-pet strong{font-size:10px!important;background:#fff!important;color:#584268!important;border:1px solid #eadcf0}",
    ".pet-plaza-live-pet small{font-size:8px!important;color:#fff!important;text-shadow:0 1px 3px #334!important}",
    ".pet-plaza-controls{position:absolute;z-index:20;left:12px;bottom:12px;display:flex;align-items:flex-end;gap:12px;pointer-events:none}",
    ".plaza-joystick{position:relative;width:clamp(92px,15vw,128px);height:clamp(92px,15vw,128px);border:2px solid #ffffffaa;border-radius:50%;background:radial-gradient(circle,#ffffff40,#5b486d55);box-shadow:0 5px 18px #21172c55;touch-action:none;pointer-events:auto;user-select:none}",
    ".plaza-joystick:before{content:\"\";position:absolute;inset:22%;border:1px dashed #ffffff88;border-radius:50%}",
    ".plaza-joystick-knob{position:absolute;left:50%;top:50%;width:39%;height:39%;transform:translate(-50%,-50%);border:2px solid #fff;border-radius:50%;background:linear-gradient(145deg,#e7d6ff,#a78ac6);box-shadow:0 4px 12px #281a3c66;pointer-events:none}",
    ".plaza-control-hint{align-self:flex-end;margin:0 0 6px;color:#fff;text-shadow:0 2px 5px #342344;font-size:10px;font-weight:900}",
    ".plaza-interact-hint{position:absolute;z-index:18;right:12px;bottom:14px;padding:9px 13px;border:1px solid #fff9;border-radius:999px;background:#fffE;color:#674d78;font-size:10px;font-weight:1000;pointer-events:none}",
    ".pet-plaza-game-controls{max-width:1500px;margin:8px auto!important;background:#342744!important;border-color:#665276!important}.pet-plaza-game-controls>strong{color:#f5eaff!important}.pet-plaza-game-tip{color:#d8c8e3!important}.pet-plaza-game-score{background:#fff!important}",
    ".pet-plaza-chat,.pet-plaza-feed,.pet-plaza-history{max-width:1500px;margin-left:auto!important;margin-right:auto!important}",
    ".plaza-game-toast{bottom:20px!important;z-index:25!important}",
    "@media(max-width:700px){.pet-plaza-world{height:68dvh!important;min-height:340px!important}.plaza-world-building{top:18%}.plaza-world-object small{font-size:8px}.plaza-control-hint{display:none}.pet-plaza-dialog{padding:7px!important}.pet-plaza-head p{max-width:240px}}",
    "@media(orientation:landscape) and (max-height:560px){.pet-plaza-world{height:74dvh!important;min-height:240px!important}.pet-plaza-head{margin-bottom:2px}.pet-plaza-status,.pet-plaza-world-hint{margin-bottom:2px}.pet-plaza-game-controls{padding:5px 8px!important}.pet-plaza-game-controls>strong{font-size:10px}.pet-plaza-game-buttons button{min-height:30px!important}.pet-plaza-chat,.pet-plaza-feed,.pet-plaza-history{display:none!important}.plaza-joystick{width:84px;height:84px}}",

    '.pet-home-visit-overlay{position:fixed;inset:0;z-index:75;display:none;align-items:center;justify-content:center;padding:14px;background:#1d1427d9}',
    '.pet-home-visit-overlay.open{display:flex}',
    '.pet-home-visit-dialog{width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:22px;padding:15px;background:#fffaff;box-shadow:0 20px 70px #0006}',
    '.pet-home-visit-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}',
    '.pet-home-visit-head h3{margin:0;color:#573f66;font-size:16px}',
    '.pet-home-visit-head p{margin:4px 0 0;color:#927e9a;font-size:9px}',
    '.pet-home-room{height:380px;position:relative;overflow:hidden;border:1px solid #eadfea;border-radius:17px;isolation:isolate;box-shadow:inset 0 0 0 5px #ffffff66}',
    '.pet-home-room:before{content:"";position:absolute;inset:0 0 58%;z-index:0;background:repeating-linear-gradient(90deg,transparent 0 47px,#ffffff45 48px 50px),linear-gradient(180deg,#fff8,transparent 72%);border-bottom:5px solid #fff8}',
    '.pet-home-room:after{content:"";position:absolute;left:-5%;right:-5%;bottom:-25px;height:95px;background:repeating-linear-gradient(90deg,#ffffff20 0 2px,transparent 2px 58px),linear-gradient(180deg,#fff0,#a9827720);border-top:5px solid #fff7}',
    '.pet-home-window{position:absolute;z-index:1;left:8%;top:10%;width:23%;height:27%;border:7px solid #fff9;border-radius:9px;background:linear-gradient(#bde2fa,#f4faff);box-shadow:0 5px 0 #9a7e9b22,inset 0 0 0 2px #fff8;display:grid;place-items:center;font-size:25px}',
    '.pet-home-shelf{position:absolute;z-index:2;right:8%;top:14%;font-size:24px;padding:5px 9px;border-radius:8px;background:#fff8}',
    '.pet-home-rug{position:absolute;z-index:1;left:24%;bottom:5%;width:52%;height:22%;border-radius:50%;background:radial-gradient(ellipse,#fff9 0 40%,#dfcbe5 42% 60%,#cbb5d6 62% 70%,transparent 72%);display:grid;place-items:center;color:#a78ab0;font-size:17px}',
    '.pet-home-furn{position:absolute;z-index:3;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:1px;font-size:30px;filter:drop-shadow(0 3px 2px #6d526522)}',
    '.pet-home-furn small{font-size:8px;font-weight:800;color:#765f80;background:#fff9;border-radius:99px;padding:2px 5px;white-space:nowrap}',
    '.pet-home-decor{position:absolute;z-index:2;transform:translate(-50%,-50%);font-size:23px}',
    '.pet-home-guest{position:absolute;z-index:4;left:32%;bottom:7%;transform:translateX(-50%);width:120px;height:178px;display:grid;place-items:center;animation:petHomeGuestFloat 2.6s ease-in-out infinite}',
    '.pet-home-visitor{position:absolute;z-index:4;left:68%;bottom:7%;transform:translateX(-50%);width:120px;height:178px;display:grid;place-items:center;animation:petHomeVisitorFloat 2.9s ease-in-out infinite}',
    '.pet-home-visitor svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 5px 4px #70587922)}',
    '.pet-home-visitor-name{position:absolute;z-index:5;left:68%;bottom:2%;transform:translateX(-50%);padding:5px 10px;border-radius:99px;background:#fff9;color:#634d70;font-size:10px;font-weight:900;white-space:nowrap}',
    '@keyframes petHomeVisitorFloat{0%,100%{margin-bottom:1px}50%{margin-bottom:9px}}',
    '.pet-home-guest svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 5px 4px #70587922)}',
    '.pet-home-guest-name{position:absolute;z-index:5;left:50%;bottom:2%;transform:translateX(-50%);padding:5px 10px;border-radius:99px;background:#fff9;color:#634d70;font-size:10px;font-weight:900;white-space:nowrap}',
    '.pet-home-visit-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px}',
    '.pet-home-visit-foot span{font-size:9px;color:#927e9a}',
    '.pet-home-visit-foot button{border:0;border-radius:10px;padding:9px 14px;background:#eadcf8;color:#68487d;font-size:10px;font-weight:900}',
    '.pet-home-wave{position:absolute;z-index:6;left:50%;bottom:49%;transform:translateX(-50%);padding:7px 11px;background:#fff;border-radius:99px;color:#815d91;font-size:10px;font-weight:900;box-shadow:0 4px 15px #76518022;opacity:0;transition:.2s}',
    '.pet-home-wave.show{opacity:1}',
    '@keyframes petHomeGuestFloat{0%,100%{margin-bottom:0}50%{margin-bottom:7px}}',
    '@media(max-width:480px){.pet-home-room{height:330px}.pet-home-guest,.pet-home-visitor{height:155px;width:100px}.pet-home-guest{left:31%}.pet-home-visitor{left:69%}.pet-home-visitor-name{left:69%}}',
    '.pet-plaza-game-controls{display:grid;gap:7px;margin:10px 0;padding:10px 12px;border:1px solid #eadcf0;border-radius:16px;background:#fffaff}',
    '.pet-plaza-game-controls>strong{font-size:12px;color:#725481}',
    '.pet-plaza-game-buttons{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}',
    '.pet-plaza-game-buttons button{min-width:0;min-height:42px;padding:8px 6px;border:0;border-radius:12px;background:linear-gradient(135deg,#a98bc2,#80629d);color:#fff;font-size:clamp(10px,1.6vw,13px);font-weight:900;line-height:1.2;white-space:normal;box-shadow:0 3px 8px #6b4b7a22}',
    '.pet-plaza-game-buttons button:disabled{opacity:.55}',
    '.pet-plaza-orient{display:none;position:relative;z-index:15;margin:8px 0 10px;padding:12px;border:1px solid #d8c0e5;border-radius:16px;background:linear-gradient(135deg,#f3e7fb,#e9dff5);color:#56396c;text-align:center}',
    '.pet-plaza-orient.show{display:block}',
    '.pet-plaza-orient-card{width:100%;padding:4px 8px}',
    '.pet-plaza-orient-icon{font-size:54px;line-height:1.3;display:block;animation:plazaRotateHint 2s ease-in-out infinite}',
    '.pet-plaza-orient h3{margin:3px 0 5px;font-size:15px;color:#56396c}',
    '.pet-plaza-orient p{margin:0 0 9px;color:#745b83;font-size:11px;line-height:1.4}',
    '.pet-plaza-orient button{border:0;border-radius:999px;padding:9px 16px;background:linear-gradient(135deg,#9b78b4,#795b9c);color:#fff;font-size:11px;font-weight:900}',
    '@keyframes plazaRotateHint{0%,100%{transform:rotate(0)}50%{transform:rotate(90deg)}}',
    '@media(orientation:landscape) and (max-height:560px){.pet-plaza-overlay{padding:5px!important;align-items:stretch!important}.pet-plaza-dialog{width:100%!important;max-width:none!important;height:100%!important;max-height:100dvh!important;overflow:auto!important;padding:9px!important;border-radius:14px!important}.pet-plaza-head{margin-bottom:5px!important}.pet-plaza-head h3{font-size:17px!important}.pet-plaza-head p{font-size:10px!important}.pet-plaza-world{height:48dvh!important;min-height:190px!important;margin:6px 0!important}.pet-plaza-game-controls{margin:6px 0!important;padding:7px 9px!important}.pet-plaza-game-buttons button{min-height:34px!important;padding:5px 4px!important}.pet-plaza-actions{gap:5px!important;margin:6px 0!important}.pet-plaza-chat{margin:6px 0 2px!important;padding:6px!important}.pet-plaza-feed,.pet-plaza-history{margin-top:5px!important}}',
    '@media(max-width:620px) and (orientation:portrait){.pet-plaza-game-buttons{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '.pet-plaza-world{position:relative;min-height:340px;height:min(52vh,430px);overflow:hidden;border:2px solid #e5d4e8;border-radius:20px;background:linear-gradient(180deg,#d9efff 0 39%,#c5e6b3 40% 100%);box-shadow:inset 0 -18px 0 #a9d18f;margin:12px 0;touch-action:manipulation}',
    '.pet-plaza-game-hud{position:absolute;z-index:12;top:9px;left:9px;right:9px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;pointer-events:none}',
    '.pet-plaza-game-hud button,.pet-plaza-game-hud span{pointer-events:auto;border:1px solid #fff9;border-radius:999px;background:#fffE;color:#684879;padding:7px 10px;font-size:10px;font-weight:900;box-shadow:0 3px 10px #526b4430}',
    '.pet-plaza-game-hud button{background:linear-gradient(135deg,#9b78b4,#795b9c);color:#fff;border:0}',
    '.pet-plaza-game-hud button:disabled{opacity:.65}',
    '.pet-plaza-falling-star{position:absolute;z-index:9;width:clamp(38px,8vw,54px);height:clamp(38px,8vw,54px);display:grid;place-items:center;border:2px solid #fff9;border-radius:50%;background:radial-gradient(circle,#fff 0 20%,#fff9 70%);box-shadow:0 5px 18px #a77ac977;touch-action:manipulation;cursor:pointer;font-size:clamp(25px,5.5vw,34px);line-height:1;padding:0;animation:plazaStarTwinkle 1.8s ease-in-out infinite,plazaCollectibleFloat 2.4s ease-in-out infinite;transform:translate(-50%,-50%)}',
    '.pet-plaza-falling-star:active{transform:translate(-50%,-50%) scale(1.3)}.pet-plaza-falling-star:focus-visible{outline:3px solid #946bb4;outline-offset:2px}',
    '.pet-plaza-falling-star.is-butterfly{background:#fff8ed;animation:plazaButterflyFlutter 1.15s ease-in-out infinite;box-shadow:0 3px 16px #a77ac955}',
    '.pet-plaza-falling-star.is-bonus{width:clamp(48px,9vw,62px);height:clamp(48px,9vw,62px);border:2px solid #ffe28a;background:radial-gradient(circle,#fff9cf,#ffc84b);box-shadow:0 0 0 5px #ffe28a55,0 0 24px #ffcb4f;z-index:10}',
    '@keyframes plazaCollectibleFloat{0%,100%{margin-top:0}50%{margin-top:-9px}}',
    '.plaza-game-toast{position:absolute;z-index:14;left:50%;bottom:12px;transform:translateX(-50%);padding:9px 16px;border-radius:999px;background:#fff1c9;color:#79521e;font-size:13px;font-weight:1000;box-shadow:0 5px 18px #6b4b7a44;opacity:0;pointer-events:none;white-space:nowrap}',
    '.plaza-game-toast.show{animation:plazaToastPop 1.15s ease-out}',
    '@keyframes plazaToastPop{0%{opacity:0;translate:0 10px;scale:.8}18%,75%{opacity:1;translate:0 0;scale:1}100%{opacity:0;translate:0 -9px;scale:.95}}',
    '.pet-plaza-game-progress{height:7px;margin:7px 0 0;border-radius:99px;background:#ffffff88;overflow:hidden;border:1px solid #fff9}',
    '.pet-plaza-game-progress>span{display:block;width:100%;height:100%;transform-origin:left;background:linear-gradient(90deg,#a9e6a0,#fff08b,#ffbd75);transition:transform .12s linear}',
    '.pet-plaza-game-controls{display:grid;gap:8px;margin:10px 0;padding:12px;border:1px solid #e2d0ed;border-radius:18px;background:linear-gradient(145deg,#fffaff,#f0e5fa);box-shadow:0 6px 18px #75518b18}',
    '.pet-plaza-game-controls>strong{font-size:13px;color:#684879}',
    '.pet-plaza-game-buttons{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}',
    '.pet-plaza-game-buttons button{min-width:0;min-height:46px;padding:8px 6px;border:1px solid #ffffff88;border-radius:13px;background:linear-gradient(145deg,#ad8bc6,#79549a);color:#fff;font-size:clamp(10px,1.6vw,13px);font-weight:1000;line-height:1.2;white-space:normal;box-shadow:0 4px 0 #65447e,0 7px 12px #6b4b7a22;transition:transform .15s,filter .15s}',
    '.pet-plaza-game-buttons button:active{transform:translateY(3px);box-shadow:0 1px 0 #65447e}',
    '.pet-plaza-game-buttons button:disabled{opacity:.48;filter:grayscale(.35);box-shadow:none}',
    '.pet-plaza-game-scores{display:flex;gap:6px;flex-wrap:wrap;min-height:27px;margin-top:2px}',
    '.pet-plaza-game-score{font-size:11px;color:#684879;background:#fff;border-radius:11px;padding:6px 9px;border:1px solid #e8d9f0;font-weight:900}',
    '.pet-plaza-game-score.leader{background:#fff1bd;border-color:#f3d77d;color:#76521c}',
    '.pet-plaza-game-tip{margin:0;color:#8b7498;font-size:10px;line-height:1.4}',
    '@keyframes plazaButterflyFlutter{0%,100%{translate:0 0;rotate:-8deg}25%{translate:3px -5px;rotate:7deg}50%{translate:-2px -2px;rotate:-5deg}75%{translate:2px 4px;rotate:8deg}}',
    '@keyframes plazaStarTwinkle{0%,100%{filter:drop-shadow(0 0 3px #fff7);scale:.92}50%{filter:drop-shadow(0 0 12px #fff);scale:1.12}}',
    '.pet-plaza-falling-star.is-caught{animation:plazaStarCaught .28s ease-out forwards;pointer-events:none}',
    '@keyframes plazaStarCaught{to{opacity:0;scale:1.8;filter:blur(2px)}}',
    '.pet-plaza-world:before{content:"";position:absolute;left:0;right:0;top:38%;height:62%;background:radial-gradient(ellipse at 50% 60%,#e7d6a7 0 17%,transparent 18%),radial-gradient(ellipse at 15% 30%,#a9d88f 0 12%,transparent 13%),radial-gradient(ellipse at 85% 25%,#a9d88f 0 13%,transparent 14%),linear-gradient(180deg,#c8e6aa,#91c77d);z-index:0}',
    '.pet-plaza-world:after{content:"🌳　　　　 🌼　　　　 🌳";position:absolute;left:0;right:0;top:7%;text-align:center;font-size:clamp(20px,4vw,34px);letter-spacing:8px;opacity:.9;pointer-events:none}',
    '.pet-plaza-path{position:absolute;left:24%;right:24%;top:52%;height:36%;border-radius:50%;border:18px solid #f4e3bd99;transform:rotate(-8deg);pointer-events:none}',
    '.pet-plaza-deco{position:absolute;z-index:1;font-size:clamp(19px,4vw,30px);pointer-events:none;filter:drop-shadow(0 2px 1px #57744b44)}',
    '.pet-plaza-live-pet{position:absolute;z-index:3;width:clamp(64px,12vw,88px);height:112px;transform:translate(-50%,-78%);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;transition:left 1.25s ease,top 1.25s ease;filter:drop-shadow(0 5px 3px #46604444);cursor:pointer}',
    '.pet-plaza-live-pet svg{width:100%;height:88px;overflow:visible;animation:plazaIdle 2.8s ease-in-out infinite}',
    '.pet-plaza-live-pet strong{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:99px;padding:3px 8px;background:#fffE;color:#5c4b65;font-size:10px;box-shadow:0 2px 6px #526b4433}',
    '.pet-plaza-live-pet small{font-size:8px;color:#496c4b;font-weight:900}',
    '.pet-plaza-live-pet.is-me{z-index:4}',
    '.pet-plaza-live-pet.is-me strong{background:#fff1c9}',
    '.pet-plaza-live-pet.is-hidden{opacity:.92;z-index:2!important;transform:translate(-50%,-72%) scale(.66);filter:drop-shadow(0 3px 2px #344a2b55);pointer-events:none}.pet-plaza-live-pet.is-hidden strong,.pet-plaza-live-pet.is-hidden small{display:none}',
    '.plaza-hide-spot{position:absolute;z-index:6;transform:translate(-50%,-50%);width:clamp(116px,23vw,176px);height:clamp(138px,29vw,202px);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;border:0;border-radius:38% 38% 22% 22%;background:linear-gradient(180deg,#ffffff08,#ffffff00);color:#493b55;padding:4px;cursor:pointer;filter:drop-shadow(0 9px 6px #31482b55);touch-action:manipulation;overflow:visible}',
    '.plaza-hide-spot .hide-art{position:relative;display:block;width:100%;height:82%;font-size:0;line-height:1;transition:transform .25s;filter:drop-shadow(0 7px 4px #31482b66)}',
    '.hide-tree-canopy{position:absolute;left:9%;top:0;width:82%;height:72%;border-radius:48% 48% 42% 42%;background:radial-gradient(circle at 28% 35%,#b7e99b 0 13%,transparent 14%),radial-gradient(circle at 68% 25%,#91d17e 0 19%,transparent 20%),radial-gradient(circle at 50% 58%,#6fae68 0 39%,transparent 40%),radial-gradient(circle at 25% 67%,#85c979 0 26%,transparent 27%),radial-gradient(circle at 77% 68%,#78b96c 0 25%,transparent 26%);filter:drop-shadow(0 5px 3px #446b3b88)}.hide-tree-trunk{position:absolute;left:42%;top:55%;width:17%;height:40%;border-radius:35% 35% 8% 8%;background:linear-gradient(90deg,#8b5a3a,#bd8654 45%,#75462f);box-shadow:-18px 16px 0 -12px #815137,18px 17px 0 -12px #815137}.hide-bush-leaf{position:absolute;bottom:5%;width:46%;height:70%;border-radius:50% 50% 34% 34%;background:radial-gradient(circle at 30% 30%,#b5e88f 0 12%,transparent 13%),radial-gradient(circle at 65% 25%,#9ddc7e 0 18%,transparent 19%),radial-gradient(circle at 45% 60%,#62ad67 0 48%,transparent 49%);filter:drop-shadow(0 5px 3px #416d4388)}.hide-bush-leaf.left{left:3%;transform:rotate(-12deg)}.hide-bush-leaf.right{right:3%;transform:rotate(12deg);background:radial-gradient(circle at 30% 30%,#c2ec99 0 12%,transparent 13%),radial-gradient(circle at 65% 25%,#9edb7d 0 18%,transparent 19%),radial-gradient(circle at 45% 60%,#4f9d5d 0 48%,transparent 49%)}.hide-flower{position:absolute;z-index:2;font-size:clamp(17px,3.2vw,27px);filter:drop-shadow(0 2px 1px #fff8)}.hide-flower.one{left:25%;top:34%}.hide-flower.two{right:22%;top:44%}.hide-flower.three{left:48%;top:16%}.hide-patch-arch{position:absolute;left:9%;top:0;width:82%;height:88%;border:clamp(12px,2.6vw,19px) solid #65a96b;border-bottom-color:#8acb78;border-radius:48% 48% 12% 12%;background:linear-gradient(180deg,#bfe7ff88,#d7f0c788);box-shadow:inset 0 0 0 5px #ffffff66,0 7px 0 #4e8d5c}.hide-patch-vines{position:absolute;left:18%;right:18%;bottom:8%;height:27%;border-radius:50%;background:radial-gradient(ellipse,#e9c4e8 0 16%,transparent 17%),radial-gradient(ellipse at 25% 65%,#f4d77b 0 12%,transparent 13%),radial-gradient(ellipse at 75% 65%,#f4d77b 0 12%,transparent 13%)}',
    '.plaza-hide-spot small{display:block;font-size:clamp(10px,2.4vw,13px);font-weight:1000;color:#3d5639;background:#fffE;border:1px solid #fff;border-radius:99px;padding:4px 9px;white-space:nowrap;box-shadow:0 2px 5px #31482b33}.plaza-hide-spot:active .hide-art{transform:scale(.94)}.plaza-hide-spot.taken .hide-art{filter:drop-shadow(0 0 11px #fff4a5)}.plaza-hide-spot.taken small{background:#fff3b8}.plaza-hide-spot:disabled{opacity:1;cursor:default}.plaza-hide-status{position:absolute;z-index:13;left:50%;bottom:8px;transform:translateX(-50%);background:#fffE;color:#634b73;border-radius:99px;padding:8px 13px;font-size:12px;font-weight:900;max-width:90%;text-align:center;pointer-events:none}',
    '.pet-plaza-world.is-dragging{cursor:grabbing;touch-action:none}.pet-plaza-world.is-dragging .pet-plaza-live-pet.is-me{transition:none!important}.plaza-hide-spot .hide-art:after{content:"";position:absolute;inset:auto 0 0;height:18%;background:linear-gradient(transparent,#477b4a33);pointer-events:none}',
    '.pet-plaza-live-pet.plaza-wave svg{animation:plazaWave .72s ease-in-out 3}',
    '.pet-plaza-live-pet.plaza-dance svg{animation:plazaDance .62s ease-in-out 4}',
    '.pet-plaza-live-pet.plaza-zoom svg{animation:plazaZoom .48s ease-in-out 5}',
    '.pet-plaza-live-pet.plaza-ball svg{animation:plazaBall .72s ease-in-out 4}',
    '.pet-plaza-live-pet.plaza-snack svg{animation:plazaSnack .8s ease-in-out 3}',
    '.pet-plaza-live-pet.plaza-hide svg{animation:plazaHide .75s ease-in-out 3}',
    '.pet-plaza-live-pet.plaza-photo svg{animation:plazaPhoto .7s ease-in-out 3}',
    '.pet-plaza-live-pet.plaza-cuddle svg{animation:plazaCuddle .8s ease-in-out 3}',
    '@keyframes plazaIdle{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
    '.pet-plaza-chat{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:12px 0 4px;padding:10px;border:1px solid #eadcf0;border-radius:16px;background:#fff9ff}',
    '.pet-plaza-chat input{min-width:0;width:100%;border:1px solid #e7d7ee;border-radius:999px;padding:11px 14px;background:#fff;color:#594b63;font:inherit;font-size:13px;outline:none}',
    '.pet-plaza-chat{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;align-items:stretch;width:100%!important;min-width:0!important;box-sizing:border-box!important}',
    '.pet-plaza-chat input#petPlazaChatInput{display:block!important;grid-column:1!important;grid-row:1!important;flex:none!important;width:100%!important;min-width:0!important;max-width:100%!important;box-sizing:border-box!important;writing-mode:horizontal-tb!important;text-orientation:mixed!important;direction:ltr!important;white-space:nowrap!important;overflow:hidden;text-overflow:clip}',
    '.pet-plaza-chat button{grid-column:2!important;grid-row:1!important;white-space:nowrap!important;min-width:58px!important}',
    '.pet-plaza-chat-note{grid-column:1/-1!important;grid-row:2!important}',
    '.pet-plaza-chat button{border:0;border-radius:999px;padding:0 16px;background:#8c6aa2;color:white;font-weight:900}',
    '.pet-plaza-chat-note{grid-column:1/-1;min-height:14px;color:#927e9a;font-size:10px;padding-left:5px}',
    '.pet-plaza-chat-bubble{position:absolute;left:50%;bottom:100%;transform:translate(-50%,-7px);z-index:8;max-width:160px;padding:7px 10px;border-radius:13px 13px 13px 3px;background:#fffefb;color:#5e4b68;border:1px solid #eadcf0;box-shadow:0 4px 12px #455c3833;font-size:10px;font-weight:800;line-height:1.25;white-space:normal;overflow-wrap:anywhere;animation:plazaBubbleIn .18s ease-out}',
    '.pet-plaza-chat-bubble.typing{background:#f6effb;color:#8b70a0;font-size:11px;letter-spacing:2px}',
    '@keyframes plazaBubbleIn{from{opacity:0;transform:translate(-50%,0) scale(.9)}to{opacity:1;transform:translate(-50%,-7px) scale(1)}}',
    '@media(max-width:480px){.pet-plaza-chat{position:sticky;bottom:0;z-index:10;background:#fffaff}.pet-plaza-chat input{font-size:16px}}',
    '.pet-plaza-game{margin:14px 0;padding:14px;border:1px solid #e8d9f0;border-radius:18px;background:linear-gradient(145deg,#fffaff,#f5edff);box-shadow:0 8px 22px #5b3b7110}',
    '.pet-plaza-game-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
    '.pet-plaza-game h4{margin:0;color:#654879;font-size:14px}',
    '.pet-plaza-game p{margin:5px 0 10px;color:#907d9b;font-size:11px;line-height:1.4}',
    '.pet-plaza-game-stats{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}',
    '.pet-plaza-game-stat{padding:6px 10px;border-radius:999px;background:#fff;color:#765b88;font-size:11px;font-weight:900;border:1px solid #eadff0}',
    '.pet-plaza-game-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.pet-plaza-game-controls button{min-height:42px;border:0;border-radius:13px;padding:9px 12px;background:linear-gradient(135deg,#9b78b4,#795b9c);color:#fff;font-weight:900;font-size:12px}',
    '.pet-plaza-game-controls button.secondary{background:#efe5f6;color:#75568a}',
    '.pet-plaza-game-controls button:disabled{opacity:.48;cursor:not-allowed}',

    '.pet-plaza-game-scores{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}',
    '.pet-plaza-game-score{font-size:10px;color:#765b88;background:#fff;border-radius:10px;padding:5px 8px;border:1px solid #eee3f3}',
    '@media(max-width:380px){.pet-plaza-game-controls{grid-template-columns:1fr}}',
    '.pet-plaza-launch{display:block;margin:12px auto;border:1px solid #e7d7ee;border-radius:999px;background:linear-gradient(135deg,#fff,#f4e9fb);color:#76568a;padding:11px 18px;font-weight:900;box-shadow:0 5px 16px #76568a18}',
    '.pet-plaza-overlay{position:fixed;inset:0;z-index:100000;background:#24182dcc;display:none;align-items:center;justify-content:center;padding:14px}',
    '.pet-plaza-overlay.open{display:flex}',
    '.pet-plaza-dialog{width:min(760px,100%);max-height:92dvh;overflow:auto;background:#fffaff;border:1px solid #eadcf0;border-radius:22px;padding:16px;color:#5e4b68;box-shadow:0 22px 70px #170d2555}',
    '.pet-plaza-head{display:flex;justify-content:space-between;align-items:center;gap:12px}',
    '.pet-plaza-head h3{margin:0;font-size:20px}.pet-plaza-head p{margin:4px 0;color:#8c7994;font-size:12px}',
    '.pet-plaza-players{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:14px 0}',
    '.pet-plaza-player{background:linear-gradient(160deg,#fff,#f5ecfa);border:1px solid #eadcf0;border-radius:16px;padding:10px;text-align:center;min-height:132px}',
    '.pet-plaza-player svg{width:72px;height:88px}.pet-plaza-player strong,.pet-plaza-player small{display:block}.pet-plaza-player small{color:#927e9c;font-size:10px}',
    '.pet-plaza-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px 0}',
    '.pet-plaza-actions button,.pet-plaza-close{border:1px solid #e7d7ee;border-radius:999px;background:#fff;padding:9px 12px;color:#76568a;font-weight:850;font-size:12px}',
    '.pet-plaza-feed{border-radius:14px;background:#f8f1fb;padding:11px;min-height:46px;font-size:12px;text-align:center;color:#76568a}',
    '.pet-plaza-player.plaza-bounce svg{animation:petHomeHop .6s ease-in-out 2}',
    '.pet-plaza-status{margin:10px 0 4px;text-align:center;color:#8c7994;font-size:11px;font-weight:800}',
    '.pet-plaza-player{position:relative;overflow:hidden;transition:transform .2s,box-shadow .2s}',
    '.pet-plaza-player:after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(circle at 50% 28%,#fff9,transparent 58%);opacity:.5}',
    '.pet-plaza-art{height:91px;display:grid;place-items:center;position:relative;z-index:1}',
    '.pet-plaza-art svg{width:76px;height:88px;overflow:visible;transform-origin:50% 85%}',
    '.pet-plaza-player strong,.pet-plaza-player small,.pet-plaza-online{position:relative;z-index:2}',
    '.pet-plaza-online{display:block;margin-top:5px;font-size:9px;color:#5caa82;font-weight:900}',
    '.pet-plaza-actions button{transition:transform .16s,background .16s}.pet-plaza-actions button:active{transform:scale(.96)}.pet-plaza-actions button:disabled{opacity:.55;cursor:wait}',
    '.pet-plaza-feed{display:flex;flex-direction:column;gap:4px}.pet-plaza-feed strong{font-size:12px}.pet-plaza-feed span{font-size:10px;color:#907d99}',
    '.pet-plaza-history{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:4px}.pet-plaza-history li{padding:6px 9px;border-radius:9px;background:#fff5;color:#8a7794;font-size:10px;text-align:left}',
    '.pet-plaza-player.plaza-wave .pet-plaza-art svg{animation:plazaWave .72s ease-in-out 3}',
    '.pet-plaza-player.plaza-dance .pet-plaza-art svg{animation:plazaDance .62s ease-in-out 4}',
    '.pet-plaza-player.plaza-zoom .pet-plaza-art svg{animation:plazaZoom .48s ease-in-out 5}',
    '.pet-plaza-player.plaza-ball .pet-plaza-art svg{animation:plazaBall .72s ease-in-out 4}',
    '.pet-plaza-player.plaza-snack .pet-plaza-art svg{animation:plazaSnack .8s ease-in-out 3}',
    '.pet-plaza-player.plaza-hide .pet-plaza-art svg{animation:plazaHide .75s ease-in-out 3}',
    '.pet-plaza-player.plaza-photo .pet-plaza-art svg{animation:plazaPhoto .7s ease-in-out 3}',
    '.pet-plaza-player.plaza-cuddle .pet-plaza-art svg{animation:plazaCuddle .8s ease-in-out 3}',
    '@keyframes plazaWave{0%,100%{transform:rotate(0)}30%,70%{transform:rotate(-10deg) translateY(-5px)}}',
    '@keyframes plazaDance{0%,100%{transform:rotate(0) translateY(0)}25%{transform:rotate(-12deg) translateY(-8px)}75%{transform:rotate(12deg) translateY(-8px)}}',
    '@keyframes plazaZoom{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-17px) scale(1.05)}}',
    '@keyframes plazaBall{0%,100%{transform:translateX(0) rotate(0)}50%{transform:translateX(13px) rotate(12deg) translateY(-8px)}}',
    '@keyframes plazaSnack{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(4px) rotate(5deg)}}',
    '@keyframes plazaHide{0%,100%{opacity:1;transform:scale(1)}45%{opacity:.25;transform:scale(.82)}}',
    '@keyframes plazaPhoto{0%,100%{transform:scale(1)}50%{transform:scale(1.1) translateY(-8px)}}',
    '@keyframes plazaCuddle{0%,100%{transform:scale(1)}50%{transform:scale(1.07) translateY(-4px)}}',
    '@media(prefers-reduced-motion:reduce){.pet-plaza-player .pet-plaza-art svg{animation:none!important}}',
    '@media(max-width:480px){.pet-plaza-dialog{padding:12px;border-radius:18px}.pet-plaza-players{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '.pet-home-visit-actions{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0 0;justify-content:center}',
    '.pet-home-visit-actions button{border:1px solid #eadfed;border-radius:999px;background:#fff;color:#71577e;padding:8px 11px;font-size:10px;font-weight:850}',
    '.pet-home-guest{cursor:pointer;transition:filter .2s}',
    '.pet-home-guest.react-hop{animation:petHomeHop .62s ease-in-out 2}',
    '.pet-home-guest.together-dance{animation:petHomeDance .72s ease-in-out 4}',
    '.pet-home-visitor.together-dance{animation:petHomeDance .72s ease-in-out 4 reverse}',
    '.pet-home-guest.together-boop{animation:petHomeBoop .7s ease-in-out 3}',
    '.pet-home-visitor.together-boop{animation:petHomeBoop .7s ease-in-out 3 reverse}',
    '.pet-home-guest.together-chase{animation:petHomeChaseA 1.15s ease-in-out 2}',
    '.pet-home-visitor.together-chase{animation:petHomeChaseB 1.15s ease-in-out 2}',
    '.pet-home-guest.together-snack{animation:petHomeSnack .9s ease-in-out 3}',
    '.pet-home-visitor.together-snack{animation:petHomeSnack .9s ease-in-out 3 reverse}',
    '.pet-home-guest.together-hide{animation:petHomeHide .8s ease-in-out 3}',
    '.pet-home-visitor.together-hide{animation:petHomeHide .8s ease-in-out 3 reverse}',
    '.pet-home-guest.together-photo,.pet-home-visitor.together-photo{animation:petHomePhoto .8s ease-in-out 2}',
    '.pet-home-play-ball{position:absolute;z-index:5;left:50%;bottom:17%;font-size:25px;opacity:0;transform:translate(-50%,0)}',
    '.pet-home-play-ball.show{opacity:1;animation:petHomeBall 1.1s ease-in-out 2}',
    '@keyframes petHomeDance{0%,100%{transform:translateX(-50%) rotate(0)}25%{transform:translateX(-50%) translateY(-12px) rotate(-12deg)}75%{transform:translateX(-50%) translateY(-12px) rotate(12deg)}}',
    '@keyframes petHomeBoop{0%,100%{transform:translateX(-50%)}50%{transform:translateX(-50%) translateY(-7px) scale(1.08)}}',
    '@keyframes petHomeChaseA{0%,100%{transform:translateX(-50%)}50%{transform:translateX(12%) translateY(-13px)}}',
    '@keyframes petHomeChaseB{0%,100%{transform:translateX(-50%)}50%{transform:translateX(-112%) translateY(-13px)}}',
    '@keyframes petHomeSnack{0%,100%{transform:translateX(-50%) rotate(0)}50%{transform:translateX(-50%) translateY(5px) rotate(5deg)}}',
    '@keyframes petHomeHide{0%,100%{opacity:1;transform:translateX(-50%) scale(1)}45%{opacity:.25;transform:translateX(-50%) scale(.8)}}',
    '@keyframes petHomePhoto{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) translateY(-10px) scale(1.06)}}',
    '@keyframes petHomeBall{0%{left:42%;bottom:17%}50%{left:58%;bottom:22%}100%{left:42%;bottom:17%}}',
    '.pet-home-guest.react-peek{animation:petHomePeek .8s ease-in-out 2}',
    '.pet-home-guest.react-cuddle{animation:petHomeCuddle .9s ease-in-out 2}',
    '@keyframes petHomeHop{0%,100%{transform:translateX(-50%) translateY(0) rotate(0)}35%{transform:translateX(-50%) translateY(-22px) rotate(-7deg)}70%{transform:translateX(-50%) translateY(-4px) rotate(5deg)}}',
    '@keyframes petHomePeek{0%,100%{transform:translateX(-50%) scale(1)}45%{transform:translateX(-50%) scale(1.08) rotate(5deg)}70%{transform:translateX(-50%) scale(.97) rotate(-4deg)}}',
    '@keyframes petHomeCuddle{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.12) rotate(-4deg)}}',
    '.pet-home-furn{border:0;background:transparent;cursor:pointer;padding:0}',
    '.pet-home-furn:focus-visible{outline:2px solid #9667a6;outline-offset:4px;border-radius:10px}',
    '.pet-home-guestbook{margin-top:12px;padding:12px;border:1px solid #eee3f1;border-radius:15px;background:#fff9ff}',
    '.pet-home-guestbook h4{margin:0 0 8px;color:#5e466c;font-size:12px}',
    '.pet-home-guestbook-form{display:flex;gap:7px}',
    '.pet-home-guestbook-form input{min-width:0;flex:1;border:1px solid #e7dce9;border-radius:10px;padding:9px 10px;font:inherit;font-size:10px;color:#493854;background:#fff}',
    '.pet-home-guestbook-form button{border:0;border-radius:10px;padding:0 12px;background:#eadcf8;color:#68487d;font-size:10px;font-weight:900}',
    '.pet-home-guestbook-list{display:grid;gap:7px;margin-top:9px;max-height:150px;overflow:auto}',
    '.pet-home-guestbook-entry{display:flex;align-items:flex-start;gap:7px;padding:8px;border-radius:10px;background:#fff;border:1px solid #f0e8f2}',
    '.pet-home-guestbook-entry .entry-copy{min-width:0;flex:1}',
    '.pet-home-guestbook-entry strong{display:block;font-size:9px;color:#70577c}',
    '.pet-home-guestbook-entry p{margin:3px 0 0;font-size:10px;line-height:1.4;color:#5e5067;overflow-wrap:anywhere}',
    '.pet-home-guestbook-entry small{display:block;margin-top:3px;color:#a08fa5;font-size:8px}',
    '.pet-home-guestbook-entry button{border:0;background:#f8edf5;color:#936d8c;border-radius:8px;padding:5px 7px;font-size:8px;font-weight:850}',
    '.pet-home-guestbook-empty{font-size:9px;color:#9a899f;text-align:center;padding:8px}',
    '@media(max-width:480px){.pet-home-visit-dialog{padding:11px}.pet-home-guestbook-form{flex-direction:column}.pet-home-guestbook-form button{padding:9px}}',
    '#myGuestbookBtn{margin-left:0;background:#f7eaf6;color:#805b88}',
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
    '.pet-plaza-world[data-destination="village"] [data-world-object]{display:none!important}',
    '.pet-plaza-world [data-world-object]{display:none!important}',
    '.pet-plaza-world-hint,.plaza-area-title,.plaza-interact-hint{display:none!important}',
    '.plaza-hide-spot small{display:none!important}',
    '.pet-plaza-world[data-destination="pond"] .plaza-destination-scenery:before{content:"";position:absolute;left:13%;right:13%;top:27%;height:53%;border-radius:48% 52% 44% 56%;background:radial-gradient(ellipse at 50% 42%,#b9eff0 0 24%,#78cbd0 25% 55%,#478e9c 56% 68%,#d6c9ef 69% 75%,#fff8 76%);box-shadow:0 0 0 12px #ffffff55,0 18px 24px #294b5a44}',
    '.pet-plaza-world[data-destination="pond"] .plaza-destination-scenery:after{content:"🐟     ✧       🪷       🐠";position:absolute;left:0;right:0;top:48%;text-align:center;font-size:clamp(20px,4vw,38px);letter-spacing:2vw;pointer-events:none}',
    '.pet-plaza-world[data-destination="garden"] .plaza-destination-scenery:before{content:"";position:absolute;left:8%;right:8%;bottom:12%;height:42%;border-radius:50% 50% 20% 20%;background:radial-gradient(ellipse at 50% 100%,#6caa70 0 34%,transparent 35%),radial-gradient(ellipse at 18% 70%,#8bc58b 0 20%,transparent 21%),radial-gradient(ellipse at 82% 68%,#80b97e 0 22%,transparent 23%);filter:drop-shadow(0 8px 10px #355b3844)}',
    '.pet-plaza-world[data-destination="garden"] .plaza-destination-scenery:after{content:"🌷    🌼    🌸    🪻    🌷";position:absolute;left:0;right:0;bottom:25%;text-align:center;font-size:clamp(22px,4vw,42px);letter-spacing:1vw;pointer-events:none}',
    '.pet-plaza-world[data-destination="market"] .plaza-destination-scenery:after{content:"🥕       🍓       🧺       🌷";letter-spacing:2vw}',
    '.pet-plaza-world[data-destination="market"] .plaza-destination-scenery:before{z-index:1}',
    '.pet-plaza-world[data-destination="fountain"] .plaza-destination-scenery:before{background:radial-gradient(circle at 50% 43%,#e9fbff 0 13%,#8ed8e8 14% 22%,transparent 23%);border-width:16px}',
    '.pet-plaza-destination-nav{position:relative!important;z-index:40!important;flex:0 0 auto!important;margin:4px auto 8px!important}',
    '.plaza-world-object{pointer-events:none!important;cursor:default!important;border:0!important;padding:0!important;box-shadow:none!important;text-shadow:0 3px 8px #324c3d55!important;line-height:1!important}',
    '.plaza-world-object small,.plaza-hide-spot small,.plaza-interact-hint,.plaza-area-title{display:none!important}',
    '.plaza-world-object.market-stall,.plaza-world-object.pond,.plaza-world-object.garden{background:transparent!important;border-radius:0!important}',
    '.plaza-world-object.fountain{color:#fff!important;border:0!important}',
    '.pet-plaza-destination-nav{padding:5px 2px 9px!important;gap:8px!important;scrollbar-width:none!important}',
    '.pet-plaza-destination-nav::-webkit-scrollbar{display:none!important}',
    '.pet-plaza-destination-nav button{min-height:38px!important;padding:8px 15px!important;border-radius:13px!important;background:#ffffff12!important;border:1px solid #ffffff20!important;letter-spacing:.15px!important;transition:background .18s,transform .18s!important}',
    '.pet-plaza-destination-nav button.active{background:linear-gradient(135deg,#f4e5ff,#e3d4f8)!important;color:#59416e!important;box-shadow:0 4px 14px #130b2440!important;border-color:#fff!important;transform:translateY(-1px)}',
    '.pet-plaza-world{isolation:isolate;overflow:hidden!important;border:1px solid #ffffff28!important;box-shadow:inset 0 0 0 1px #ffffff12,0 14px 36px #0e1a1833!important}',
    '.pet-plaza-world[data-destination="market"] .plaza-world-object.market-stall{font-size:0!important}',
    '.pet-plaza-world[data-destination="fountain"] .plaza-world-object.fountain{font-size:0!important}',    '@media(max-width:390px){.pet-select-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.pet-choice svg{height:72px}}'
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
    if (!g) {
      g = document.createElementNS('http://www.w3.org/2000/svg','g');
      g.setAttribute('id','petSpeciesDetails');
      g.setAttribute('pointer-events','none');
      const head=svg.querySelector('#petHead');
      svg.insertBefore(g,head||null);
    }
    const s=SPECIES[species]||SPECIES.bunny;
    const art={
      bunny:'',
      bear:'<circle cx="79" cy="52" r="18" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><circle cx="141" cy="52" r="18" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><circle cx="79" cy="52" r="9" fill="'+s.shade+'"/><circle cx="141" cy="52" r="9" fill="'+s.shade+'"/><path d="M76 190 Q110 178 144 190" fill="none" stroke="'+s.shade+'" stroke-width="5" opacity=".8"/>',
      fox:'<path d="M57 67 L72 4 Q91 19 98 65Z M123 65 Q130 19 149 4 L164 67Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><path d="M72 49 L76 18 L91 53Z M129 53 L144 18 L148 49Z" fill="'+s.shade+'"/><path d="M145 177 Q196 167 192 205 Q177 226 150 207 Q181 207 176 190Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><path d="M176 190 Q190 194 192 205 Q177 218 164 211Z" fill="'+s.shade+'"/>',
      cat:'<path d="M55 67 L67 5 L103 55Z M117 55 L153 5 L165 67Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><path d="M69 49 L73 21 L93 54Z M127 54 L147 21 L151 49Z" fill="'+s.shade+'"/><path d="M159 190 Q192 170 184 145 Q178 130 192 119" fill="none" stroke="'+s.fur+'" stroke-width="13" stroke-linecap="round"/><path d="M159 190 Q192 170 184 145" fill="none" stroke="'+s.detail+'" stroke-width="2"/>',
      puppy:'<path d="M76 60 Q36 37 34 89 Q38 123 70 111Z M144 60 Q184 37 186 89 Q182 123 150 111Z" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><path d="M160 184 Q187 165 190 185 Q190 201 171 199" fill="none" stroke="'+s.fur+'" stroke-width="13" stroke-linecap="round"/>',
      deer:'<ellipse cx="79" cy="53" rx="16" ry="25" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><ellipse cx="141" cy="53" rx="16" ry="25" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><path d="M83 38 Q60 8 58 1 M67 19 L49 17 M137 38 Q160 8 162 1 M153 19 L171 17" fill="none" stroke="'+s.detail+'" stroke-width="5" stroke-linecap="round"/><circle cx="86" cy="157" r="4" fill="'+s.shade+'"/><circle cx="132" cy="177" r="4" fill="'+s.shade+'"/><circle cx="106" cy="191" r="3.5" fill="'+s.shade+'"/>',
      frog:'<circle cx="79" cy="48" r="19" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><circle cx="141" cy="48" r="19" fill="'+s.fur+'" stroke="'+s.detail+'" stroke-width="3"/><ellipse cx="110" cy="185" rx="37" ry="18" fill="'+s.shade+'" opacity=".75"/><circle cx="85" cy="160" r="5" fill="'+s.shade+'"/><circle cx="137" cy="160" r="5" fill="'+s.shade+'"/>'
    };
    g.innerHTML=art[species]||'';
    /* Face details sit above the head layer; ear/tail art remains behind it. */
    let face=svg.querySelector('#petSpeciesFace');
    if(!face){
      face=document.createElementNS('http://www.w3.org/2000/svg','g');
      face.setAttribute('id','petSpeciesFace');
      face.setAttribute('pointer-events','none');
      svg.appendChild(face);
    }
    const faceArt={
      bunny:'',
      bear:'<ellipse class="species-muzzle" cx="110" cy="119" rx="23" ry="15" fill="'+s.shade+'" opacity=".92"/><path d="M101 119 Q110 125 119 119" fill="none" stroke="'+s.detail+'" stroke-width="2.5" stroke-linecap="round"/>',
      fox:'<path class="species-muzzle" d="M91 111 Q110 101 129 111 L110 132Z" fill="'+s.shade+'"/><path d="M103 119 Q110 125 117 119" fill="none" stroke="'+s.detail+'" stroke-width="2.5" stroke-linecap="round"/>',
      cat:'<ellipse class="species-muzzle" cx="99" cy="119" rx="13" ry="9" fill="'+s.shade+'"/><ellipse class="species-muzzle" cx="121" cy="119" rx="13" ry="9" fill="'+s.shade+'"/><g class="species-whiskers" fill="none" stroke="'+s.detail+'" stroke-width="2" stroke-linecap="round"><path d="M88 119 L65 114 M88 124 L65 128 M132 119 L155 114 M132 124 L155 128"/></g>',
      puppy:'<ellipse class="species-muzzle" cx="110" cy="119" rx="22" ry="16" fill="'+s.shade+'"/><path d="M104 121 Q110 127 116 121" fill="none" stroke="'+s.detail+'" stroke-width="2.5" stroke-linecap="round"/>',
      deer:'<ellipse class="species-muzzle" cx="110" cy="120" rx="15" ry="12" fill="'+s.shade+'"/><g class="species-freckles" fill="'+s.detail+'"><circle cx="92" cy="121" r="2"/><circle cx="128" cy="121" r="2"/><circle cx="98" cy="130" r="1.7"/><circle cx="122" cy="130" r="1.7"/></g>',
      frog:'<path d="M91 126 Q110 135 129 126" fill="none" stroke="'+s.detail+'" stroke-width="3" stroke-linecap="round"/><g class="species-toes" fill="'+s.shade+'"><circle cx="58" cy="219" r="5"/><circle cx="69" cy="225" r="5"/><circle cx="151" cy="225" r="5"/><circle cx="162" cy="219" r="5"/></g>'
    };
    face.innerHTML=faceArt[species]||'';
    container.dataset.species=species;
    container.style.setProperty('--pet-fur',s.fur);
    container.style.setProperty('--pet-shade',s.shade);
    container.style.setProperty('--pet-detail',s.detail);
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
    return (input && input.value.trim()) || readLocal('tambayanHeartsPetName','Your pet');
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
    card.innerHTML = '<div class="pet-multiplayer-head"><div><h3>🐾 Choose your own little companion</h3><p>Every player gets their own full-body pet. Pick the friend you want to bring into Tambayan Hearts.</p></div><span class="pet-online-status offline" id="petOnlineStatus">Connecting…</span></div><div class="pet-select-grid" id="petSelectGrid"></div><div class="pet-privacy-controls"><label><input type="checkbox" id="petDiscoverable" checked> Show my pet in the public neighborhood</label><label><input type="checkbox" id="petAllowFriendRequests" checked> Allow friend requests</label><label><input type="checkbox" id="petAllowVisitors" checked> Allow accepted friends to visit my home</label></div><p class="pet-online-line" id="petSaveStatus">Your pet choice is saved on this device until your Tambayan account connects.</p><p class="pet-cloud-note">Your email and private account details are never shown to other players. You can change these privacy settings anytime.</p>';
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
    const privacyFields = [
      ['petDiscoverable','discoverable'],
      ['petAllowFriendRequests','allow_friend_requests'],
      ['petAllowVisitors','allow_visitors']
    ];
    privacyFields.forEach(([elementId,field]) => {
      const input = $(elementId);
      if (input) input.addEventListener('change', () => {
        if (myProfile) saveCloudProfile({[field]:input.checked});
        else if ($('petSaveStatus')) $('petSaveStatus').textContent = 'This setting will sync when your Tambayan account is connected.';
      });
    });
  }

  let roomSaveTimer = null;
  function scheduleRoomCloudSave(){
    if(roomSaveTimer) clearTimeout(roomSaveTimer);
    roomSaveTimer=setTimeout(async()=>{
      roomSaveTimer=null;
      if(!currentUser||!myProfile||!window.tambayanHeartsGetRoomSnapshot)return;
      if(busy){scheduleRoomCloudSave();return}
      await saveCloudProfile({room:window.tambayanHeartsGetRoomSnapshot()});
    },650);
  }
  window.addEventListener('tambayan-hearts-room-change',scheduleRoomCloudSave);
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
      life_stage: (Number(readLocal('tambayanHeartsGrowthXP','0'))||0) >= 120 ? 'Adult' : (Number(readLocal('tambayanHeartsGrowthXP','0'))||0) >= 48 ? 'Teen' : 'Baby',
      allow_visitors: myProfile ? !!myProfile.allow_visitors : true,
      allow_friend_requests: myProfile ? myProfile.allow_friend_requests !== false : true,
      destination: currentPlazaDestination || 'village',
      seen_at: new Date().toISOString()
    };
  }

  let friendRequests = [];
  let petFriends = [];
  function showPetProfile(profile, own) {
    const p = profile || {};
    let overlay = $('petProfileOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'petProfileOverlay';
      overlay.className = 'pet-profile-overlay';
      overlay.innerHTML = '<section class="pet-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="petProfileTitle"><button type="button" class="pet-profile-x" id="petProfileClose" aria-label="Close pet profile">×</button><div class="pet-profile-top"><div class="pet-profile-art" id="petProfileArt"></div><div><h3 id="petProfileTitle"></h3><div id="petProfileMeta" class="pet-meta"></div></div></div><div class="pet-profile-detail" id="petProfileDetail"></div><p id="petProfilePrivacy"></p><div class="modal-actions"><button type="button" class="soft-btn" id="petProfileCloseBottom">Close</button></div></section>';
      document.body.appendChild(overlay);
      const closeProfile=event=>{if(event){event.preventDefault();event.stopPropagation();}overlay.classList.remove('open');overlay.style.display='none';overlay.style.pointerEvents='none';};
      $('petProfileClose').addEventListener('click',closeProfile);
      $('petProfileCloseBottom').addEventListener('click',closeProfile);
      overlay.addEventListener('click',event=>{if(event.target===overlay)closeProfile(event)});
      overlay.addEventListener('keydown',event=>{if(event.key==='Escape')closeProfile(event)});
    }
    if(!overlay.isConnected)document.body.appendChild(overlay);
    const species = SPECIES[p.species] ? p.species : 'bunny';
    $('petProfileArt').innerHTML = bodySvg(species);
    $('petProfileTitle').textContent = (p.pet_name || 'Little friend') + (own ? ' · Your pet' : '');
    const stage = own ? ((Number(readLocal('tambayanHeartsGrowthXP','0'))||0)>=120?'Adult':(Number(readLocal('tambayanHeartsGrowthXP','0'))||0)>=48?'Teen':'Baby') : (p.life_stage || 'Baby');
    $('petProfileMeta').textContent = SPECIES[species].name+' · '+stage+' · '+(p.personality || 'curious');
    $('petProfileDetail').textContent = own
      ? 'This is your pet’s public-facing profile. Your email and private account information are never shown.'
      : 'A little companion from the Tambayan Hearts neighborhood. Say hello gently and let the friendship grow at its own pace.';
    $('petProfilePrivacy').textContent = own
      ? 'Privacy: '+(p.discoverable?'Visible in the neighborhood':'Hidden from discovery')+' · '+(p.allow_friend_requests===false?'Friend requests off':'Friend requests on')+' · '+(p.allow_visitors?'Visitors allowed':'Home visits off')
      : (p.allow_visitors?'This pet allows home visits from accepted friends.':'This pet’s home is private.');
    overlay.style.display='flex';
    overlay.style.pointerEvents='auto';
    overlay.style.zIndex='100001';
    overlay.classList.add('open');
    const closeControl=$('petProfileClose');
    if(closeControl)closeControl.focus({preventScroll:true});
  }
  const MEET_GREETINGS=[
    {label:'Hi there! 👋',message:'Hi there! 👋 Just wanted to say hello!'},
    {label:'Want to explore? 🌷',message:'Want to explore the neighborhood together? 🌷'},
    {label:'Your pet is adorable! 💗',message:'Your pet is adorable! 💗'}
  ];
  const meetGreetingCooldown=new Map();
  async function sendMeetGreeting(targetId,targetName,message){
    if(!currentUser||!presenceChannel||presenceChannel.state!=='joined'){notifyFriend('The neighborhood is reconnecting. Try saying hello again in a moment.');return}
    if(!MEET_GREETINGS.some(item=>item.message===message)||!targetId||targetId===currentUser.id)return;
    const last=meetGreetingCooldown.get(targetId)||0;
    if(Date.now()-last<20000){notifyFriend('Give your little hello a moment before sending another. 💗');return}
    const payload={user_id:currentUser.id,target_id:targetId,pet_name:myProfile?.pet_name||petName(),message,at:Date.now()};
    try{
      const result=await presenceChannel.send({type:'broadcast',event:'meet-greeting',payload});
      if(result==='ok'||result?.status==='ok'){meetGreetingCooldown.set(targetId,Date.now());notifyFriend('Your hello is on its way to '+(targetName||'your new neighbor')+'! 💌')}
      else notifyFriend('Your hello could not get through. Please try again.');
    }catch(error){console.warn('Meet-friends greeting could not be sent:',error);notifyFriend('The neighborhood had a little hiccup. Try again.')}
  }
  function receiveMeetGreeting(payload){
    if(!payload||payload.target_id!==currentUser?.id||!payload.user_id||payload.user_id===currentUser.id)return;
    const allowed=MEET_GREETINGS.some(item=>item.message===payload.message);
    if(!allowed)return;
    notifyFriend((payload.pet_name||'A little neighbor')+' says: '+payload.message);
  }
  function buildOnlineCard(p) {
    const species = SPECIES[p.species] ? p.species : 'bunny';
    const card = document.createElement('article');
    card.className = 'pet-player-card';
    const art = document.createElement('div'); art.className='pet-player-art'; art.innerHTML=bodySvg(species);
    const name = document.createElement('strong'); name.textContent=p.pet_name || 'Little friend';
    const meta = document.createElement('small'); meta.textContent=SPECIES[species].name+' · '+(p.life_stage||'Baby')+' · '+(p.personality||'curious');
    const state = document.createElement('span'); state.className='player-state'; state.textContent='● ONLINE';
    const actions = document.createElement('div'); actions.className='pet-card-actions';
    const view = document.createElement('button'); view.type='button'; view.textContent='View profile'; view.setAttribute('aria-label','View '+(p.pet_name||'pet')+' profile');
    view.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();showPetProfile(p,false);});
    const hello = document.createElement('button');hello.type='button';hello.className='meet-hello-toggle';hello.textContent='Say hello 👋';hello.setAttribute('aria-expanded','false');
    const intro = document.createElement('div');intro.className='meet-intro-choices';intro.hidden=true;
    MEET_GREETINGS.forEach(item=>{
      const choice=document.createElement('button');choice.type='button';choice.textContent=item.label;
      choice.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();sendMeetGreeting(p.user_id,p.pet_name,item.message);intro.hidden=true;hello.setAttribute('aria-expanded','false');});
      intro.appendChild(choice);
    });
    hello.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();const open=intro.hidden;intro.hidden=!open;hello.setAttribute('aria-expanded',String(open));});
    const relationship = friendRequests.find(r=>(r.requester_id===currentUser?.id&&r.recipient_id===p.user_id)||(r.recipient_id===currentUser?.id&&r.requester_id===p.user_id));
    const isFriend = petFriends.some(f=>f.user_id===p.user_id);
    const add = document.createElement('button'); add.type='button'; add.className='primary';
    if(isFriend){add.textContent='Friends ✓';add.disabled=true}
    else if(relationship?.status==='pending' && relationship.requester_id===currentUser?.id){add.textContent='Request sent';add.disabled=true}
    else if(relationship?.status==='pending'){add.textContent='Respond';add.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();const tab=document.querySelector('[data-view="friends"]');if(tab)tab.click();else notifyFriend('Open the Friends tab to respond to this request. 💌');});}
    else {add.textContent='Add friend';add.disabled=!currentUser || !client || p.allow_friend_requests===false;add.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();sendFriendRequest(p.user_id,p.pet_name);});}
    actions.append(view,hello,add);
    card.append(art,name,meta,state,actions,intro);
    return card;
  }
  function ensurePlazaButton() {
    if ($('petPlazaLaunch')) return;
    const anchor=$('petVisitGrid')||$('matchGrid');
    if(!anchor||!anchor.parentElement)return;
    const button=document.createElement('button');button.type='button';button.id='petPlazaLaunch';button.className='pet-plaza-launch';button.textContent='🌷 Enter Shared Pet Plaza';
    button.addEventListener('click',openPetPlaza);
    anchor.parentElement.insertBefore(button,anchor);
  }
  let meetSearchText='',meetSpeciesFilter='all',meetModeFilter='all',meetControlsReady=false;
  function initMeetControls(){
    if(meetControlsReady)return;meetControlsReady=true;
    const search=$('meetSearch'),species=$('meetSpecies');
    if(search)search.addEventListener('input',()=>{meetSearchText=search.value.trim().toLowerCase();renderOnlinePlayers()});
    if(species)species.addEventListener('change',()=>{meetSpeciesFilter=species.value||'all';renderOnlinePlayers()});
    document.querySelectorAll('[data-meet-filter]').forEach(button=>button.addEventListener('click',()=>{
      meetModeFilter=button.dataset.meetFilter||'all';
      document.querySelectorAll('[data-meet-filter]').forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active))});
      renderOnlinePlayers();
    }));
  }
  function renderOnlinePlayers() {
    ensurePlazaButton();initMeetControls();
    const match = $('matchGrid');
    const unique = new Map();
    onlinePlayers.forEach(p => { if (p.user_id && p.user_id !== (currentUser && currentUser.id)) unique.set(p.user_id,p); });
    const list = Array.from(unique.values());
    if ($('onlineCount')) $('onlineCount').textContent = list.length+' online';
    if ($('petPlazaOverlay')?.classList.contains('open')) renderPetPlaza();
    if(match){
      const filtered=list.filter(p=>{
        const name=(p.pet_name||'Little friend').toLowerCase(),species=(p.species||'bunny').toLowerCase(),personality=(p.personality||'curious').toLowerCase();
        const textMatch=!meetSearchText||(name+' '+species+' '+personality).includes(meetSearchText);
        const speciesMatch=meetSpeciesFilter==='all'||species===meetSpeciesFilter;
        const friend=petFriends.some(f=>f.user_id===p.user_id);
        const modeMatch=meetModeFilter==='all'||(meetModeFilter==='friends'?friend:!friend);
        return textMatch&&speciesMatch&&modeMatch;
      });
      match.innerHTML='';
      const hint=$('meetResultsHint');
      if(hint)hint.textContent=filtered.length+' of '+list.length+' online · live neighborhood';
      if(!filtered.length){
        const empty=document.createElement('div');empty.className='pet-empty-online';
        empty.textContent=!list.length?'🌷 The neighborhood is quiet right now. Your little neighbors will appear here when they join.':'🔎 No pets match those filters. Try another name or show everyone.';
        match.appendChild(empty);
      }else filtered.forEach(p=>match.appendChild(buildOnlineCard(p)));
    }
    renderVisitHomes();
    if (window.tambayanHeartsSetOnlineVisitors) window.tambayanHeartsSetOnlineVisitors(list);
  }
  function renderVisitHomes(){
    const container=$('petVisitGrid');if(!container)return;container.innerHTML='';
    if(!currentUser){const empty=document.createElement('div');empty.className='pet-empty-online';empty.textContent='Sign in to visit your friends’ homes. 💗';container.append(empty);return}
    if(!petFriends.length){const empty=document.createElement('div');empty.className='pet-empty-online';empty.textContent='Your little circle is just beginning. Add a friend first, then their home will appear here. 🌷';container.append(empty);return}
    const onlineIds=new Set(onlinePlayers.map(p=>p.user_id));
    petFriends.forEach(profile=>{
      const species=SPECIES[profile.species]?profile.species:'bunny',online=onlineIds.has(profile.user_id);
      const card=document.createElement('article');card.className='visit-friend-card';
      const art=document.createElement('div');art.className='friend-art';art.innerHTML=bodySvg(species);
      const info=document.createElement('div');info.className='visit-friend-info';
      const name=document.createElement('strong');name.textContent=profile.pet_name||'Little friend';
      const meta=document.createElement('small');meta.textContent=SPECIES[species].name+' · '+(profile.personality||'curious')+' · '+(online?'● Online now':'○ Away for now');if(online)meta.classList.add('visit-online-dot');
      info.append(name,meta);
      const actions=document.createElement('div');actions.className='visit-friend-actions';
      const visit=document.createElement('button');visit.type='button';visit.className='primary';visit.textContent=profile.allow_visitors===true?'Visit home 🏡':'Home is private';visit.disabled=profile.allow_visitors!==true;visit.addEventListener('click',()=>visitFriendHome(profile.user_id,profile.pet_name));
      const profileButton=document.createElement('button');profileButton.type='button';profileButton.textContent='Pet profile';profileButton.addEventListener('click',()=>showPetProfile(profile,false));
      actions.append(visit,profileButton);card.append(art,info,actions);container.append(card);
    });
  }

  function renderFriendRows(containerId, rows, mode) {
    const container=$(containerId);if(!container)return;container.innerHTML='';
    if(!rows.length){const empty=document.createElement('div');empty.className='pet-empty-online';empty.textContent=mode==='incoming'?'No new requests right now. 🌷':mode==='friends'?'Your little circle is just beginning. 💗':'No pending sent requests.';container.appendChild(empty);return;}
    rows.forEach(item=>{
      const profile=item.profile||{},species=SPECIES[profile.species]?profile.species:'bunny';
      const row=document.createElement('article');row.className='friend-row';
      const art=document.createElement('div');art.className='friend-art';art.innerHTML=bodySvg(species);
      const copy=document.createElement('div');copy.className='friend-copy';
      const title=document.createElement('strong');title.textContent=profile.pet_name||'Little friend';
      const meta=document.createElement('small');meta.textContent=SPECIES[species].name+' · '+(profile.personality||'curious')+(mode==='friends'?' · Friends':'');
      copy.append(title,meta);
      const actions=document.createElement('div');actions.className='friend-actions';
      if(mode==='incoming'){
        const accept=document.createElement('button');accept.type='button';accept.className='accept';accept.textContent='Accept';accept.addEventListener('click',()=>respondFriendRequest(item.id,'accepted'));
        const decline=document.createElement('button');decline.type='button';decline.className='decline';decline.textContent='Not now';decline.addEventListener('click',()=>respondFriendRequest(item.id,'declined'));
        actions.append(accept,decline);
      } else if(mode==='sent') {
        const pending=document.createElement('button');pending.type='button';pending.disabled=true;pending.textContent='Waiting for reply';actions.append(pending);
        const cancel=document.createElement('button');cancel.type='button';cancel.className='decline';cancel.textContent='Cancel';cancel.addEventListener('click',()=>cancelFriendRequest(item.id));actions.append(cancel);
      } else {
        const view=document.createElement('button');view.type='button';view.textContent='View profile';view.addEventListener('click',()=>showPetProfile(profile,false));actions.append(view);
        const visit=document.createElement('button');visit.type='button';visit.className='accept';visit.textContent=profile.allow_visitors?'Visit home 🏡':'Home private';visit.disabled=!profile.allow_visitors;visit.addEventListener('click',()=>visitFriendHome(profile.user_id,profile.pet_name));actions.append(visit);
      }
      row.append(art,copy,actions);container.appendChild(row);
    });
  }
  const visitWallColors={sky:'#d8eafa',lavender:'#d9c9ee',meadow:'#cfe8d8',starlight:'#b9b1d9'};
  const visitFloorColors={soft:'#f4e8db',wood:'#d6a77f',cloud:'#f4edf5'};
  const visitDecor={stars:'✨',picture:'🖼️',flowers:'🌼',moon:'🌙',books:'📚',balloons:'🎈'};
  const visitFurniture={armchair:['🪑','Berry Armchair'],bookcase:['📚','Storybook Shelf'],flowerTable:['🌷','Flower Table'],cloudPouf:['☁️','Cloud Pouf'],piano:['🎹','Tiny Piano'],teaTable:['🫖','Tea Table'],toyChest:['🧸','Toy Chest'],canopy:['🌙','Dream Canopy']};
  async function visitFriendHome(friendId,friendName){
    if(!client||!currentUser||!friendId||friendId===currentUser.id)return;
    const localFriend=friendRequests.some(r=>r.status==='accepted'&&((r.requester_id===currentUser.id&&r.recipient_id===friendId)||(r.recipient_id===currentUser.id&&r.requester_id===friendId)));
    if(!localFriend){notifyFriend('Home visits are only for accepted friends. 💗');return}
    let confirmed=false;
    const direct=await client.from('tambayan_pet_friend_requests').select('id').eq('status','accepted').eq('requester_id',currentUser.id).eq('recipient_id',friendId).maybeSingle();
    confirmed=!!direct.data&&!direct.error;
    if(!confirmed){
      const reverse=await client.from('tambayan_pet_friend_requests').select('id').eq('status','accepted').eq('requester_id',friendId).eq('recipient_id',currentUser.id).maybeSingle();
      confirmed=!!reverse.data&&!reverse.error;
    }
    if(!confirmed){notifyFriend('That friendship is no longer active. Refresh your friends list.');await loadFriendData();return}
    const {data:profile,error}=await client.from('tambayan_pet_profiles').select('user_id,pet_name,species,personality,outfit,accessory,room,allow_visitors').eq('user_id',friendId).maybeSingle();
    if(error||!profile){notifyFriend('Could not open that home right now.');return}
    if(profile.allow_visitors!==true){notifyFriend('This little home is private right now. 🌷');await loadFriendData();return}
    openFriendHome(profile);
  }
  function showHomeVisitReaction(message,animation='react-hop'){
    const pet=$('petHomeGuest'),bubble=$('petHomeWave');
    if(!pet||!bubble)return;
    pet.classList.remove('react-hop','react-peek','react-cuddle');
    void pet.offsetWidth;
    pet.classList.add(animation);
    bubble.textContent=message;
    bubble.classList.add('show');
    const activity=$('petHomeVisitActivity');if(activity)activity.textContent=message;
    clearTimeout(window.tambayanHomeVisitReactionTimer);
    window.tambayanHomeVisitReactionTimer=setTimeout(()=>{
      bubble.classList.remove('show');
      pet.classList.remove('react-hop','react-peek','react-cuddle');
    },1900);
  }
  async function loadHomeGuestbook(hostId){
    const list=$('petHomeGuestbookList');
    if(!list||!client||!currentUser)return;
    list.innerHTML='<div class="pet-home-guestbook-empty">Opening the little guestbook…</div>';
    const {data,error}=await client.from('tambayan_pet_home_guestbook')
      .select('id,author_id,message,created_at')
      .eq('host_id',hostId).order('created_at',{ascending:false}).limit(20);
    if(error){
      list.innerHTML='<div class="pet-home-guestbook-empty">The guestbook is taking a tiny nap. Try again in a moment. 🌷</div>';
      console.warn('Could not load pet home guestbook:',error);return;
    }
    const rows=data||[];
    const authorIds=[...new Set(rows.map(row=>row.author_id).filter(Boolean))];
    let names=new Map();
    if(authorIds.length){
      const result=await client.from('tambayan_pet_profiles').select('user_id,pet_name').in('user_id',authorIds);
      if(!result.error)names=new Map((result.data||[]).map(profile=>[profile.user_id,profile.pet_name]));
    }
    list.innerHTML='';
    if(!rows.length){
      list.innerHTML='<div class="pet-home-guestbook-empty">No notes yet. You could be the first to leave a little hello. 💌</div>';
      return;
    }
    rows.forEach(row=>{
      const entry=document.createElement('article');entry.className='pet-home-guestbook-entry';
      const copy=document.createElement('div');copy.className='entry-copy';
      const author=document.createElement('strong');author.textContent=names.get(row.author_id)||'Little friend';
      const message=document.createElement('p');message.textContent=row.message;
      const date=document.createElement('small');date.textContent=new Date(row.created_at).toLocaleString();
      copy.append(author,message,date);entry.appendChild(copy);
      if(currentUser.id===hostId){
        const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';
        remove.addEventListener('click',()=>deleteHomeGuestbookEntry(row.id,hostId));
        entry.appendChild(remove);
      }
      list.appendChild(entry);
    });
  }
  async function deleteHomeGuestbookEntry(entryId,hostId){
    if(!client||!currentUser||currentUser.id!==hostId)return;
    const {error}=await client.from('tambayan_pet_home_guestbook').delete().eq('id',entryId).eq('host_id',hostId);
    if(error){notifyFriend('Could not remove that note right now.');return}
    notifyFriend('Guestbook note removed. 🌷');
    await loadHomeGuestbook(hostId);
  }
  async function submitHomeGuestbook(hostId){
    const input=$('petHomeGuestbookInput'),button=$('petHomeGuestbookSend');
    if(!client||!currentUser||!input||!button)return;
    const message=input.value.trim();
    if(!message){input.focus();return}
    if(message.length>240){notifyFriend('Keep your little note under 240 characters.');return}
    button.disabled=true;
    const {error}=await client.from('tambayan_pet_home_guestbook').insert({
      host_id:hostId,author_id:currentUser.id,message
    });
    button.disabled=false;
    if(error){
      console.warn('Could not sign pet home guestbook:',error);
      notifyFriend('Only accepted friends can leave a note in this home. 💗');return;
    }
    input.value='';
    notifyFriend('Your little note has been left! 💌');
    await loadHomeGuestbook(hostId);
  }
  function broadcastHomeVisitActivity(kind,hostId,message){
    if(!presenceChannel||!hostId)return;
    presenceChannel.send({type:'broadcast',event:'home-visit-activity',payload:{kind,host_id:hostId,actor_id:currentUser&&currentUser.id,actor_name:myProfile&&myProfile.pet_name||petName(),message}});
  }
  function receiveHomeVisitActivity(payload){
    if(!payload||payload.host_id!==currentUser?.id)return;
    const overlay=$('petHomeVisitOverlay');
    if(!overlay?.classList.contains('open')||overlay.dataset.hostId!==payload.host_id){
      notifyFriend((payload.actor_name||'A friend')+' is visiting your home: '+(payload.message||'sending a little hello')+' 💗');
      return;
    }
    const host=$('petHomeGuest'),visitor=$('petHomeVisitor'),ball=$('petHomePlayBall');
    const classes={dance:'together-dance',boop:'together-boop',chase:'together-chase',snack:'together-snack',hide:'together-hide',photo:'together-photo',cuddle:'react-cuddle',peek:'react-peek',play:'react-hop'};
    const cls=classes[payload.kind];if(cls){[host,visitor].filter(Boolean).forEach(p=>{p.classList.remove(cls);void p.offsetWidth;p.classList.add(cls)});}
    if(payload.kind==='chase'&&ball){ball.classList.add('show');setTimeout(()=>ball.classList.remove('show'),2600)}
    const bubble=$('petHomeWave');if(bubble){bubble.textContent=(payload.actor_name||'A friend')+': '+(payload.message||'Let’s play!');bubble.classList.add('show');setTimeout(()=>bubble.classList.remove('show'),2300)}
    const activity=$('petHomeVisitActivity');if(activity)activity.textContent=(payload.actor_name||'A friend')+' · '+(payload.message||'A little hello!')+' ✨';
  }

  function openFriendHome(profile){
    let overlay=$('petHomeVisitOverlay');
    if(!overlay){
      overlay=document.createElement('div');overlay.id='petHomeVisitOverlay';overlay.className='pet-home-visit-overlay';
      overlay.innerHTML='<section class="pet-home-visit-dialog" role="dialog" aria-modal="true" aria-labelledby="petHomeVisitTitle"><div class="pet-home-visit-head"><div><h3 id="petHomeVisitTitle"></h3><p id="petHomeVisitSubtitle">A little peek inside a friend’s cozy home</p></div><button type="button" id="petHomeVisitClose" aria-label="Close home visit" style="border:0;background:#f1e7f3;border-radius:50%;width:34px;height:34px;color:#765c82;font-size:18px">×</button></div><div class="pet-home-room" id="petHomeRoom"><div class="pet-home-window">☀️</div><div class="pet-home-shelf">🪴　📚　🧸</div><div class="pet-home-rug">✿　☁　✿</div><div id="petHomeDecorLayer"></div><div id="petHomeFurnitureLayer"></div><div class="pet-home-guest" id="petHomeGuest" title="Host pet"></div><div class="pet-home-guest-name" id="petHomeGuestName"></div><div class="pet-home-visitor" id="petHomeVisitor" title="Your pet visiting"></div><div class="pet-home-visitor-name" id="petHomeVisitorName"></div><div class="pet-home-play-ball" id="petHomePlayBall" aria-hidden="true">⚽</div><div class="pet-home-wave" id="petHomeWave">Hello, little friend! 💗</div></div><div class="pet-home-visit-actions" aria-label="Things to do together"><button type="button" data-home-action="cuddle">💗 Gentle cuddle</button><button type="button" data-home-action="peek">🙈 Peekaboo</button><button type="button" data-home-action="play">🧸 Play together</button><button type="button" data-home-action="dance">💃 Dance party</button><button type="button" data-home-action="boop">🐽 Nose boop</button><button type="button" data-home-action="chase">⚽ Chase the ball</button><button type="button" data-home-action="snack">🥕 Share a snack</button><button type="button" data-home-action="hide">🌷 Hide-and-seek</button><button type="button" data-home-action="photo">📸 Photo pose</button></div><div class="pet-home-visit-activity" id="petHomeVisitActivity" aria-live="polite">Choose something fun to do. Both little companions can join in! 💗</div><div class="pet-home-visit-foot"><span id="petHomeVisitDetails">You’re visiting as a friend.</span><button type="button" id="petHomeWaveButton">Wave hello 👋</button></div><section class="pet-home-guestbook"><h4>💌 Little Guestbook</h4><form class="pet-home-guestbook-form" id="petHomeGuestbookForm"><input id="petHomeGuestbookInput" maxlength="240" autocomplete="off" placeholder="Leave a kind little note…" aria-label="Guestbook message"><button id="petHomeGuestbookSend" type="submit">Sign guestbook</button></form><div class="pet-home-guestbook-list" id="petHomeGuestbookList" aria-live="polite"></div></section></section>';
      document.body.appendChild(overlay);
      $('petHomeVisitClose').addEventListener('click',()=>overlay.classList.remove('open'));
      overlay.addEventListener('click',event=>{
        if(event.target===overlay)overlay.classList.remove('open');
        const action=event.target.closest('[data-home-action]');
        if(action){
          const kind=action.dataset.homeAction,host=$('petHomeGuest'),visitor=$('petHomeVisitor'),ball=$('petHomePlayBall');
          const paired={dance:['together-dance','A tiny dance party! Both pets are wiggling together! 💃'],boop:['together-boop','Boop! A very important nose greeting. 🐽'],chase:['together-chase','Zoomies! They’re chasing the ball together! ⚽'],snack:['together-snack','Crunch crunch… snack time with a friend! 🥕'],hide:['together-hide','Where did you go? Peekaboo, found you! 🙈'],photo:['together-photo','Say cheeeese! Bestie photo moment! 📸']};
          if(paired[kind]){
            const [className,message]=paired[kind];
            broadcastHomeVisitActivity(kind,overlay.dataset.hostId,message);
            [host,visitor].forEach(pet=>{pet.classList.remove(className);void pet.offsetWidth;pet.classList.add(className)});
            if(kind==='chase'){ball.classList.add('show');clearTimeout(window.tambayanHomeVisitBallTimer);window.tambayanHomeVisitBallTimer=setTimeout(()=>ball.classList.remove('show'),2600)}
            showHomeVisitReaction(message,'react-hop');
            clearTimeout(window.tambayanHomeVisitPairTimer);
            window.tambayanHomeVisitPairTimer=setTimeout(()=>[host,visitor].forEach(pet=>pet.classList.remove(className)),2600);
          }else if(kind==='cuddle'){broadcastHomeVisitActivity(kind,overlay.dataset.hostId,'A gentle cuddle! 💗');showHomeVisitReaction('Aww, thank you for the gentle cuddle! 💗','react-cuddle');}
          else if(kind==='peek'){broadcastHomeVisitActivity(kind,overlay.dataset.hostId,'Peekabooo! 🙈');showHomeVisitReaction('Peekabooo! I found you! 🙈','react-peek');}
          else {broadcastHomeVisitActivity(kind,overlay.dataset.hostId,'Playtime with a friend! 🧸');showHomeVisitReaction('Yay! Playtime with a friend! 🧸','react-hop');}
        }
        const furniture=event.target.closest('[data-furniture-id]');
        if(furniture){
          const kind=furniture.dataset.furnitureId;
          const messages={
            armchair:'This chair is so cozy. Let’s sit together! 🪑',
            bookcase:'Story time! Which page shall we read? 📚',
            flowerTable:'Sniff sniff… these flowers smell lovely! 🌷',
            cloudPouf:'A tiny cloud nap sounds perfect. ☁️',
            piano:'Ding ding! A little home concert! 🎹',
            teaTable:'Tea party time! You’re invited. 🫖',
            toyChest:'Ooh, toys! Let’s pick one! 🧸',
            canopy:'A quiet little star-gazing moment. 🌙'
          };
          broadcastHomeVisitActivity('furniture',overlay.dataset.hostId,messages[kind]||'Let’s enjoy this cozy corner!');
          showHomeVisitReaction(messages[kind]||'Let’s enjoy this cozy corner!',kind==='cloudPouf'||kind==='canopy'?'react-cuddle':'react-hop');
        }
      });
      $('petHomeGuest').addEventListener('click',()=>showHomeVisitReaction('Hello hello! I’m happy you came by! 🥰','react-hop'));
      $('petHomeVisitor').addEventListener('click',()=>showHomeVisitReaction('That’s your little friend visiting too! 💗','react-hop'));
      $('petHomeWaveButton').addEventListener('click',()=>showHomeVisitReaction('Hello, little friend! So happy you’re here! 👋','react-hop'));
      $('petHomeGuestbookForm').addEventListener('submit',event=>{
        event.preventDefault();
        submitHomeGuestbook(overlay.dataset.hostId);
      });
    }
    const room=profile.room&&typeof profile.room==='object'?profile.room:{};
    const wall=visitWallColors[room.wall]?room.wall:'sky',floor=visitFloorColors[room.floor]?room.floor:'soft';
    overlay.dataset.hostId=profile.user_id;
    $('petHomeRoom').style.background='linear-gradient('+visitWallColors[wall]+' 0 42%,'+visitFloorColors[floor]+' 42% 100%)';
    const isOwner=!!(currentUser&&currentUser.id===profile.user_id);
    $('petHomeVisitTitle').textContent=isOwner?'Your cozy home 🏡':(profile.pet_name||'Little friend')+'’s home 🏡';
    $('petHomeVisitSubtitle').textContent=isOwner?'Your little home, and the notes friends left behind.':'A cozy little home, shared with permission.';
    $('petHomeVisitDetails').textContent=isOwner?'Your pet home · '+(profile.pet_name||'Little friend'):'You’re visiting '+(profile.pet_name||'your friend')+' · '+(profile.personality||'curious')+' pet';
    const species=SPECIES[profile.species]?profile.species:'bunny';
    $('petHomeGuest').innerHTML=bodySvg(species);
    $('petHomeGuestName').textContent=profile.pet_name||'Little friend';
    const visitorSpecies=SPECIES[myProfile&&myProfile.species]?myProfile.species:readLocal('tambayanHeartsPetSpecies','bunny');
    const visitorName=(myProfile&&myProfile.pet_name)||petName();
    $('petHomeVisitor').innerHTML=bodySvg(visitorSpecies);
    $('petHomeVisitorName').textContent=visitorName+' · visiting';
    $('petHomeVisitor').style.display=isOwner?'none':'grid';
    $('petHomeVisitorName').style.display=isOwner?'none':'block';
    const decorLayer=$('petHomeDecorLayer');decorLayer.innerHTML='';
    (Array.isArray(room.decor)?room.decor:[]).filter(key=>visitDecor[key]).forEach((key,index)=>{
      const item=document.createElement('span');item.className='pet-home-decor';item.textContent=visitDecor[key];
      const spots=[{left:43,top:20},{left:72,top:17},{left:10,top:65},{left:83,top:48},{left:61,top:67},{left:28,top:18}][index];
      item.style.left=spots.left+'%';item.style.top=spots.top+'%';decorLayer.appendChild(item);
    });
    const furnitureLayer=$('petHomeFurnitureLayer');furnitureLayer.innerHTML='';
    (Array.isArray(room.furniture)?room.furniture:[]).filter(item=>item&&visitFurniture[item.id]).slice(0,5).forEach(item=>{
      const data=visitFurniture[item.id],piece=document.createElement('button');piece.type='button';piece.className='pet-home-furn';piece.dataset.furnitureId=item.id;piece.setAttribute('aria-label','Interact with '+data[1]);piece.textContent=data[0];
      piece.style.left=Math.max(3,Math.min(95,Number(item.left)||0))+'%';piece.style.top=Math.max(5,Math.min(88,Number(item.top)||0))+'%';
      const label=document.createElement('small');label.textContent=data[1];piece.appendChild(label);furnitureLayer.appendChild(piece);
    });
    $('petHomeGuest').classList.remove('react-hop','react-peek','react-cuddle');
    $('petHomeGuestbookInput').placeholder=isOwner?'Guestbook notes from your friends':'Leave a kind little note…';
    $('petHomeGuestbookForm').style.display=isOwner?'none':'flex';
    $('petHomeGuestbookList').innerHTML='';
    overlay.classList.add('open');
    loadHomeGuestbook(profile.user_id);
  }
  async function loadFriendData() {
    if(!client||!currentUser){friendRequests=[];petFriends=[];renderFriendData();return}
    const {data,error}=await client.from('tambayan_pet_friend_requests').select('*').or('requester_id.eq.'+currentUser.id+',recipient_id.eq.'+currentUser.id).order('created_at',{ascending:false});
    if(error){console.warn('Could not load pet friendships:',error);return}
    friendRequests=data||[];
    const acceptedIds=friendRequests.filter(r=>r.status==='accepted').map(r=>r.requester_id===currentUser.id?r.recipient_id:r.requester_id);
    const otherIds=[...new Set(friendRequests.filter(r=>r.status==='pending').map(r=>r.requester_id===currentUser.id?r.recipient_id:r.requester_id)),...new Set(acceptedIds)];
    let profiles=[];
    if(otherIds.length){const result=await client.from('tambayan_pet_profiles').select('user_id,pet_name,species,personality,allow_visitors,discoverable').in('user_id',[...new Set(otherIds)]);if(!result.error)profiles=result.data||[]}
    const byId=new Map(profiles.map(p=>[p.user_id,p]));
    const incoming=friendRequests.filter(r=>r.status==='pending'&&r.recipient_id===currentUser.id).map(r=>({id:r.id,profile:byId.get(r.requester_id)||{}}));
    const sent=friendRequests.filter(r=>r.status==='pending'&&r.requester_id===currentUser.id).map(r=>({id:r.id,profile:byId.get(r.recipient_id)||{}}));
    petFriends=acceptedIds.map(id=>byId.get(id)).filter(Boolean);
    renderFriendRows('incomingFriendRequests',incoming,'incoming');
    renderFriendRows('sentFriendRequests',sent,'sent');
    renderFriendRows('petFriendsList',petFriends.map(profile=>({profile})),'friends');
    renderVisitHomes();
    if($('incomingFriendCount'))$('incomingFriendCount').textContent=incoming.length+' new';
    if($('petFriendCount'))$('petFriendCount').textContent=petFriends.length+' friends';
    renderOnlinePlayers();
  }
  function renderFriendData(){
    renderFriendRows('incomingFriendRequests',[],'incoming');
    renderFriendRows('sentFriendRequests',[],'sent');
    renderFriendRows('petFriendsList',[],'friends');
    if($('incomingFriendCount'))$('incomingFriendCount').textContent='0 new';
    if($('petFriendCount'))$('petFriendCount').textContent='0 friends';
  }
  async function sendFriendRequest(userId,name){
    if(!currentUser||!client){notifyFriend('Please sign in to send a friend request. 💗');return}
    if(!userId||userId===currentUser.id)return;
    try{
      const {error}=await client.from('tambayan_pet_friend_requests').insert({requester_id:currentUser.id,recipient_id:userId});
      if(error){
        console.warn('Pet friend request failed:',error);
        const message=error.code==='23505'?'There is already a pending or existing friendship between these pets.':error.code==='42501'?'This pet is not accepting friend requests, or the request is not permitted.':'Could not send that request: '+(error.message||'please check your connection.');
        notifyFriend(message);
        if($('petSaveStatus'))$('petSaveStatus').textContent=message;
        return;
      }
      if($('petSaveStatus'))$('petSaveStatus').textContent='Friend request sent to '+(name||'your new friend')+'! 💌';
      await loadFriendData();notifyFriend('Friend request sent! 💌');
    }catch(error){console.error('Pet friend request exception:',error);notifyFriend('Connection hiccup. Please try again.');}
  }
  function notifyFriend(message){const el=$('toast');if(!el)return;el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200)}
  async function respondFriendRequest(id,status){
    const {error}=await client.from('tambayan_pet_friend_requests').update({status}).eq('id',id).eq('recipient_id',currentUser.id);
    if(error){console.warn('Pet friend response failed:',error);notifyFriend('Could not update that request yet.');return}
    await loadFriendData();notifyFriend(status==='accepted'?'You are little friends now! 💗':'Request declined.');
  }
  async function cancelFriendRequest(id){
    const {error}=await client.from('tambayan_pet_friend_requests').delete().eq('id',id).eq('requester_id',currentUser.id);
    if(error){console.warn('Could not cancel pet friend request:',error);notifyFriend('Could not cancel that request yet.');return}
    await loadFriendData();notifyFriend('Friend request cancelled.');
  }
  const PLAZA_ACTIONS={
    wave:{label:'Wave hello 👋',message:'Everyone is waving hello! 👋',reaction:'plaza-wave'},
    dance:{label:'Dance party 💃',message:'A little plaza dance party has started! 💃',reaction:'plaza-dance'},
    zoom:{label:'Zoomies race ⚡',message:'Zoomies! The plaza is full of happy hops! ⚡',reaction:'plaza-zoom'},
    ball:{label:'Play ball ⚽',message:'The pets are taking turns chasing the ball! ⚽',reaction:'plaza-ball'},
    snack:{label:'Snack picnic 🥕',message:'A cozy carrot-and-snack picnic is underway! 🥕',reaction:'plaza-snack'},
    hide:{label:'Hide-and-seek 🙈',message:'Ready or not… here comes the hide-and-seek crew! 🙈',reaction:'plaza-hide'},
    photo:{label:'Group photo 📸',message:'Everybody pose! Plaza bestie photo time! 📸',reaction:'plaza-photo'},
    cuddle:{label:'Friendship cuddle 💗',message:'A gentle group cuddle for all the little friends. 💗',reaction:'plaza-cuddle'}
  };
  let plazaActivityHistory=[];
  let plazaSending=false;
  function setPetPlazaConnection(status){const el=$('petPlazaStatus');if(!el)return;if(myProfile&&!myProfile.discoverable){el.textContent='Your pet is hidden from the public neighborhood. Turn on Discoverable to join live plaza activities.';return}if(status==='SUBSCRIBED'){el.textContent='🌐 Live plaza · group activities sync with everyone online.';return}if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){el.textContent='Connection paused · reconnecting to the neighborhood…';return}el.textContent='Connecting to the neighborhood…';}
  function ensurePlazaOrientationPrompt(){
    if($('petPlazaOrientPrompt'))return $('petPlazaOrientPrompt');
    const prompt=document.createElement('div');prompt.id='petPlazaOrientPrompt';prompt.className='pet-plaza-orient';
    prompt.innerHTML='<div class="pet-plaza-orient-card"><span class="pet-plaza-orient-icon" aria-hidden="true">📱</span><h3>Turn your phone sideways!</h3><p>For the best Plaza view, rotate your phone to landscape. The whole shared world and its controls will fit better.</p><button type="button" id="petPlazaOrientContinue">Rotate & enjoy the Plaza</button></div>';
    const dialog=$('petPlazaOverlay')?.querySelector('.pet-plaza-dialog');
    const header=dialog?.querySelector('.pet-plaza-head');
    if(header)header.insertAdjacentElement('afterend',prompt);
    else dialog?.prepend(prompt);
    $('petPlazaOrientContinue').addEventListener('click',async()=>{
      const target=$('petPlazaOverlay');
      try{if(target?.requestFullscreen)await target.requestFullscreen();}catch(_){}
      try{if(screen.orientation?.lock)await screen.orientation.lock('landscape');}catch(_){}
      prompt.classList.remove('show');
    });
    window.addEventListener('orientationchange',()=>{if(window.matchMedia('(orientation: landscape)').matches)prompt.classList.remove('show');});
    return prompt;
  }
  function showPlazaOrientationPrompt(){
    if(!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent))return;
    const prompt=ensurePlazaOrientationPrompt();
    if(!window.matchMedia('(orientation: landscape)').matches)prompt.classList.add('show');
    else prompt.classList.remove('show');
  }
  function setPlazaDestination(destination){
    const allowed=['village','fountain','market','pond','garden'];
    if(!allowed.includes(destination))return;
    currentPlazaDestination=destination;
    const world=$('petPlazaWorld');if(!world)return;
    world.dataset.destination=destination;
    world.setAttribute('data-destination',destination);
    world.classList.remove('destination-changing');
    void world.offsetWidth;
    world.classList.add('destination-changing');
    const names={village:'🌷 Village Square',fountain:'⛲ Wishing Fountain',market:'🏪 Little Market',pond:'🎣 Moonpetal Fishing Pond',garden:'🌼 Flower Garden'};
    const title=$('plazaAreaTitle');if(title)title.textContent=names[destination];
    const toast=$('plazaGameToast');if(toast){toast.textContent='You arrived at '+names[destination]+'!';toast.classList.add('show');window.setTimeout(()=>toast.classList.remove('show'),1800);}
    document.querySelectorAll('[data-plaza-destination]').forEach(button=>button.classList.toggle('active',button.dataset.plazaDestination===destination));
    const hint=$('petPlazaWorldHint');if(hint)hint.textContent=destination==='fountain'?'Wander around the wishing fountain, toss a coin and make a wish. ✨':destination==='market'?'Explore the market stalls and browse little treats and accessories. 🧺':destination==='pond'?'Visit the pond and discover little fishy adventures. 🎣':destination==='garden'?'Explore the flower garden and follow the butterflies. 🌼':'Choose a destination and explore together. 🌷';
    plazaPositions.set(currentUser.id,{x:50,y:destination==='village'?68:74});
    if(presenceChannel?.state==='joined'){
      presenceChannel.track(presencePayload()).catch(()=>{});
      presenceChannel.send({type:'broadcast',event:'plaza-destination',payload:{user_id:currentUser.id,destination,at:Date.now()}});
    }
    renderPetPlaza();
    renderAdventureNodes();
  }


  function loadAdventureState(){try{const raw=localStorage.getItem('tambayanHeartsAdventure:'+currentUser.id);if(raw){const p=JSON.parse(raw);adventureState={...adventureState,...p,inventory:{...adventureState.inventory,...p.inventory},gathered:{...adventureState.gathered,...p.gathered},crafted:Array.isArray(p.crafted)?p.crafted:[]}}adventureState.critterFinds=Number(adventureState.critterFinds)||0}catch(_){}}
  function saveAdventureState(){try{localStorage.setItem('tambayanHeartsAdventure:'+currentUser.id,JSON.stringify(adventureState))}catch(_){}}
  function adventureToast(m){const t=$('plazaGameToast');if(t){t.textContent=m;t.classList.remove('show');void t.offsetWidth;t.classList.add('show')}}
  function renderAdventureUI(){const p=$('plazaAdventurePanel');if(!p)return;const q=adventureState.gathered,i=adventureState.inventory;p.querySelector('[data-adventure-xp]').textContent=adventureState.xp+' XP · 🦋 '+(adventureState.critterFinds||0)+' finds';p.querySelector('[data-adventure-inventory]').innerHTML=Object.entries(ADVENTURE_ITEMS).map(([k,n])=>'<span>'+n+' <b>'+Math.max(0,i[k]||0)+'</b></span>').join('');p.querySelector('[data-adventure-quest]').innerHTML=adventureState.questDone?'<strong>✦ The Village Wakes</strong><p>Quest complete! You helped prepare the village festival. Keep exploring and crafting.</p>':'<strong>📜 The Village Wakes</strong><p>Help prepare the evening festival by gathering materials across the world.</p><div class="adv-objective">🌸 Dream petals <b>'+Math.min(3,q.petal||0)+'/3</b></div><div class="adv-objective">🪵 Timber <b>'+Math.min(2,q.timber||0)+'/2</b></div><div class="adv-objective">🐟 Moonfish <b>'+Math.min(1,q.moonfish||0)+'/1</b></div>';p.querySelectorAll('[data-adventure-craft]').forEach(b=>{const r={lantern:{crystal:2,timber:1},crown:{petal:3,herb:1},picnic:{moonfish:2,herb:1}}[b.dataset.adventureCraft];b.disabled=!r||Object.entries(r).some(([k,v])=>(i[k]||0)<v)||adventureState.crafted.includes(b.dataset.adventureCraft)});p.querySelector('[data-adventure-craft-status]').textContent=adventureState.crafted.length?'Crafted: '+adventureState.crafted.join(' · '):'Make keepsakes from your discoveries.'}
  function ensureAdventureUI(){if($('plazaAdventurePanel'))return;const c=$('petPlazaOverlay')?.querySelector('.pet-plaza-game-controls');if(!c)return;const p=document.createElement('section');p.id='plazaAdventurePanel';p.className='plaza-adventure-panel';p.innerHTML='<div class="adv-heading"><div><small>THE LIVING WORLD</small><h3>🧭 Adventure &amp; Crafting</h3><p>Explore at your own pace. Find resources, complete a town quest and make keepsakes.</p></div><span data-adventure-xp>0 XP</span></div><div class="adv-columns"><article class="adv-quest" data-adventure-quest></article><article class="adv-bag"><strong>🎒 Your satchel</strong><div data-adventure-inventory></div></article></div><div class="adv-crafting"><strong>🛠️ Crafting bench</strong><div class="adv-recipes"><button type="button" data-adventure-craft="lantern">🏮 Moon Lantern <small>2 crystals · 1 timber</small></button><button type="button" data-adventure-craft="crown">🌸 Petal Crown <small>3 petals · 1 herb</small></button><button type="button" data-adventure-craft="picnic">🧺 Pond Picnic <small>2 fish · 1 herb</small></button></div><p data-adventure-craft-status></p></div><div class="adv-foot">Move close to glowing discoveries, then tap to gather. Your satchel and progress save on this device.</div>';const st=document.createElement('style');st.textContent='.plaza-adventure-panel{margin:0 12px 14px;padding:17px;border-radius:18px;background:linear-gradient(145deg,#fffaff,#f0e7f7);color:#392a48;border:1px solid #fff;box-shadow:0 10px 28px #160e2540}.adv-heading{display:flex;justify-content:space-between;gap:12px;align-items:center}.adv-heading small{font-size:9px;letter-spacing:2px;font-weight:950;color:#a15d91}.adv-heading h3{font-size:18px;margin:4px 0}.adv-heading p,.adv-foot{font-size:11px;color:#82728e;line-height:1.5;margin:0}.adv-heading>span{white-space:nowrap;border-radius:99px;background:#eadcf8;color:#67467c;padding:8px 11px;font-size:11px;font-weight:950}.adv-columns{display:grid;grid-template-columns:1.2fr 1fr;gap:10px;margin-top:14px}.adv-quest,.adv-bag,.adv-crafting{background:#fff;border:1px solid #eee4f1;border-radius:14px;padding:12px}.adv-quest strong,.adv-bag>strong,.adv-crafting>strong{font-size:12px}.adv-quest p{font-size:10px;color:#82728e;line-height:1.45;margin:6px 0}.adv-objective{display:flex;justify-content:space-between;font-size:10px;padding:5px 0;border-top:1px solid #f3edf4}.adv-objective b{color:#875b9a}.adv-bag [data-adventure-inventory]{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}.adv-bag [data-adventure-inventory] span{font-size:9px;color:#75647e;background:#f8f2f9;border-radius:8px;padding:6px}.adv-bag b{float:right;color:#8c5a9c}.adv-crafting{margin-top:10px}.adv-recipes{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:9px}.adv-recipes button{border:1px solid #e8ddec;border-radius:11px;background:#fbf7fc;padding:9px 7px;color:#654879;font-size:10px;font-weight:900}.adv-recipes button small{display:block;font-size:8px;font-weight:700;color:#9a8ba0;margin-top:4px}.adv-recipes button:disabled{opacity:.42;filter:grayscale(.5)}.adv-crafting p{font-size:9px;color:#8a7792;margin:8px 0 0}.adv-foot{margin-top:11px}@media(max-width:560px){.adv-columns{grid-template-columns:1fr}.adv-recipes{grid-template-columns:1fr}.adv-heading h3{font-size:16px}}.plaza-adventure-node{position:absolute;z-index:14;width:clamp(45px,6vw,66px);height:clamp(45px,6vw,66px);border:2px solid #fff;border-radius:18px;background:linear-gradient(145deg,#fffdf7,#f4e6fb);box-shadow:0 7px 18px #2c1b3c55,inset 0 -4px 0 #d8c2e4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;transform:translate(-50%,-50%);animation:advNodeFloat 2.8s ease-in-out infinite;cursor:pointer;touch-action:manipulation}.plaza-adventure-node:before{content:"";position:absolute;inset:-6px;border:1px solid #fff9;border-radius:22px;animation:advNodePulse 2.2s ease-out infinite;pointer-events:none}.plaza-adventure-node span{font-size:clamp(20px,3vw,30px);line-height:1}.plaza-adventure-node small{font-size:7px;font-weight:950;color:#765b86;white-space:nowrap}.plaza-adventure-node.gathered{opacity:0;transform:translate(-50%,-50%) scale(.3);pointer-events:none;transition:.25s}@keyframes advNodeFloat{0%,100%{margin-top:0}50%{margin-top:-6px}}@keyframes advNodePulse{0%{transform:scale(.9);opacity:.7}100%{transform:scale(1.35);opacity:0}}';st.textContent+='.plaza-adventure-critter{position:absolute;z-index:13;display:grid;place-items:center;width:42px;height:42px;font-size:clamp(25px,3.5vw,38px);filter:drop-shadow(0 5px 4px #45365a66);pointer-events:none;animation:advCritterDrift 2.8s ease-in-out infinite alternate;will-change:transform}.plaza-adventure-critter:after{content:"✦";position:absolute;right:-3px;top:-4px;font-size:11px;color:#fff9;animation:advCritterSparkle 1.5s ease-in-out infinite}@keyframes advCritterDrift{from{transform:translate(-50%,-50%) translateX(-24px) translateY(3px) rotate(-9deg)}to{transform:translate(-50%,-50%) translateX(24px) translateY(-8px) rotate(10deg)}}@keyframes advCritterSparkle{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1.25)}}';document.head.appendChild(st);c.insertAdjacentElement('afterend',p);p.addEventListener('click',e=>{const b=e.target.closest('[data-adventure-craft]');if(b)craftAdventureItem(b.dataset.adventureCraft)});renderAdventureUI()}
  function renderAdventureNodes(){const stage=$('petPlazaWorld');if(!stage)return;stage.querySelectorAll('.plaza-adventure-node').forEach(n=>n.remove());(ADVENTURE_ZONES[currentPlazaDestination]||[]).forEach(n=>{if(adventureNodeTimers.has(n.id))return;const e=document.createElement('button');e.type='button';e.className='plaza-adventure-node';e.dataset.adventureNode=n.id;e.style.left=n.x+'%';e.style.top=n.y+'%';e.innerHTML='<span>'+n.icon+'</span><small>'+ADVENTURE_ITEMS[n.kind]+'</small>';e.setAttribute('aria-label','Gather '+n.name);stage.appendChild(e)});renderAdventureCritters()}

  function renderAdventureCritters(){
    const stage=$('petPlazaWorld');if(!stage)return;
    stage.querySelectorAll('.plaza-adventure-critter').forEach(n=>n.remove());
    (ADVENTURE_CRITTERS[currentPlazaDestination]||[]).forEach(c=>{
      if(adventureCritterTimers.has(c.id))return;
      const e=document.createElement('span');e.className='plaza-adventure-critter';e.dataset.critterId=c.id;
      e.style.left=c.x+'%';e.style.top=c.y+'%';e.textContent=c.icon;
      e.setAttribute('aria-label',c.name+' wandering nearby');stage.appendChild(e);
    });
  }
  function tryCatchAdventureCritter(pos){
    const now=Date.now();if(!currentUser||!pos||now-adventureCritterCheckAt<180)return;
    adventureCritterCheckAt=now;
    const critter=(ADVENTURE_CRITTERS[currentPlazaDestination]||[]).find(c=>!adventureCritterTimers.has(c.id)&&Math.hypot(pos.x-c.x,pos.y-c.y)<10.5);
    if(!critter)return;
    adventureCritterTimers.set(critter.id,true);
    adventureState.inventory[critter.reward]=(adventureState.inventory[critter.reward]||0)+1;
    adventureState.xp+=15;adventureState.critterFinds=(adventureState.critterFinds||0)+1;
    saveAdventureState();renderAdventureUI();
    $('petPlazaWorld')?.querySelector('[data-critter-id="'+critter.id+'"]')?.remove();
    const reward=ADVENTURE_ITEMS[critter.reward]||'a keepsake';
    adventureToast('✨ You caught up with a '+critter.name+'! +1 '+reward+' · +15 XP');
    if(presenceChannel?.state==='joined')presenceChannel.send({type:'broadcast',event:'plaza-adventure-action',payload:{user_id:currentUser.id,pet_name:myProfile?.pet_name||petName(),resource:critter.reward,node_name:critter.name,zone:currentPlazaDestination,at:now}});
    window.setTimeout(()=>{adventureCritterTimers.delete(critter.id);if($('petPlazaOverlay')?.classList.contains('open')&&currentPlazaDestination)renderAdventureCritters()},28000);
  }
  async function gatherAdventureNode(id){const n=(ADVENTURE_ZONES[currentPlazaDestination]||[]).find(x=>x.id===id);if(!n||!currentUser)return;const pos=plazaPositions.get(currentUser.id)||{x:50,y:68};if(Math.hypot(pos.x-n.x,pos.y-n.y)>16){movePlazaPet(n.x+(pos.x>n.x?5:-5),n.y+(pos.y>n.y?5:-5));adventureToast('Walking closer to '+n.name+'… tap it again when you arrive.');return}adventureState.inventory[n.kind]=(adventureState.inventory[n.kind]||0)+1;adventureState.gathered[n.kind]=(adventureState.gathered[n.kind]||0)+1;adventureState.xp+=10;saveAdventureState();renderAdventureUI();const el=$('petPlazaWorld')?.querySelector('[data-adventure-node="'+id+'"]');if(el){el.classList.add('gathered');setTimeout(()=>el.remove(),260)}adventureNodeTimers.set(id,true);setTimeout(()=>{adventureNodeTimers.delete(id);if($('petPlazaOverlay')?.classList.contains('open'))renderAdventureNodes()},18000);const payload={user_id:currentUser.id,pet_name:myProfile?.pet_name||petName(),resource:n.kind,node_name:n.name,zone:currentPlazaDestination,at:Date.now()};if(presenceChannel?.state==='joined')await presenceChannel.send({type:'broadcast',event:'plaza-adventure-action',payload});adventureToast('+ '+ADVENTURE_ITEMS[n.kind]+' · +10 XP');const q=adventureState.gathered;if(!adventureState.questDone&&(q.petal||0)>=3&&(q.timber||0)>=2&&(q.moonfish||0)>=1){adventureState.questDone=true;adventureState.xp+=120;saveAdventureState();renderAdventureUI();adventureToast('🏆 The Village Wakes completed! +120 XP')}}
  function craftAdventureItem(recipe){const recipes={lantern:{cost:{crystal:2,timber:1},name:'Moon Lantern'},crown:{cost:{petal:3,herb:1},name:'Petal Crown'},picnic:{cost:{moonfish:2,herb:1},name:'Pond Picnic'}};const r=recipes[recipe];if(!r||adventureState.crafted.includes(recipe))return;if(Object.entries(r.cost).some(([k,v])=>(adventureState.inventory[k]||0)<v)){adventureToast('You need a few more materials first.');return}Object.entries(r.cost).forEach(([k,v])=>adventureState.inventory[k]-=v);adventureState.crafted.push(recipe);adventureState.xp+=35;saveAdventureState();renderAdventureUI();adventureToast('✨ Crafted '+r.name+' · +35 XP')}
  function handlePlazaAdventureAction(p){if(!p||p.user_id===currentUser?.id)return;const n={timber:'timber',stone:'stone',crystal:'a moon crystal',petal:'a dream petal',moonfish:'a moonfish',herb:'an herb'};adventureToast((p.pet_name||'A plaza friend')+' found '+(n[p.resource]||'something')+' in the '+(p.zone||'village')+'!');const f=$('petPlazaFeed');if(f){f.innerHTML='';const a=document.createElement('strong'),b=document.createElement('span');a.textContent=(p.pet_name||'A friend')+' made a discovery';b.textContent='Found '+(p.node_name||'a resource')+' · '+(p.zone||'the village');f.append(a,b)}}

  function openPetPlaza(destination='village'){
    if(['village','fountain','market','pond','garden'].includes(destination))currentPlazaDestination=destination;
    if(!currentUser||!myProfile){notifyFriend('Sign in and save your pet to enter the shared plaza. 💗');return}
    let overlay=$('petPlazaOverlay');
    if(!overlay){
      overlay=document.createElement('div');overlay.id='petPlazaOverlay';overlay.className='pet-plaza-overlay';
      overlay.innerHTML='<section class="pet-plaza-dialog" role="dialog" aria-modal="true" aria-labelledby="petPlazaTitle"><div class="pet-plaza-head"><div><h3 id="petPlazaTitle">🌷 Tambayan Hearts · Pet World</h3><p>Explore the village, meet friends and discover little adventures together.</p></div><div style="display:flex;gap:8px;align-items:center"><button class="pet-plaza-expedition-launch" id="petPlazaExpedition" type="button" style="border:1px solid #e8d8ff;border-radius:999px;padding:9px 13px;background:linear-gradient(135deg,#d9c7ff,#a98bd1);color:#342444;font-weight:950;font-size:11px;white-space:nowrap">🌙 Moonstone Expedition</button><button class="pet-plaza-close" id="petPlazaClose" type="button">Close</button></div></div><div class="pet-plaza-status" id="petPlazaStatus">Connecting to the neighborhood…</div><p class="pet-plaza-world-hint" id="petPlazaWorldHint">Choose a destination. Each place has its own dedicated area. 🌷</p><nav class="pet-plaza-destination-nav" aria-label="Pet world destinations"><button type="button" data-plaza-destination="village">🌷 Village</button><button type="button" data-plaza-destination="fountain">⛲ Fountain</button><button type="button" data-plaza-destination="market">🏪 Market</button><button type="button" data-plaza-destination="pond">🎣 Pond</button><button type="button" data-plaza-destination="garden">🌼 Garden</button></nav><div class="pet-plaza-world" data-destination="village" id="petPlazaWorld" role="application" aria-label="Shared pet plaza. Tap an open spot to move your pet or tap falling stars to catch them."><div class="pet-plaza-path"></div><div class="plaza-world-tree" aria-hidden="true"></div><div class="plaza-world-hill" aria-hidden="true"></div><div class="plaza-world-building market" aria-hidden="true"></div><div class="plaza-world-building cottage" aria-hidden="true"></div><div class="plaza-destination-scenery" aria-hidden="true"></div><div class="pet-plaza-controls"><div class="plaza-joystick" id="plazaJoystick" role="application" aria-label="Movement joystick"><span class="plaza-joystick-knob" id="plazaJoystickKnob"></span></div><span class="plaza-control-hint">Move your pet · WASD / arrows on PC</span></div><button type="button" class="plaza-hide-spot plaza-hide-tree" data-hide-spot="tree" aria-label="Hide behind the big tree" style="left:14%;top:40%"><span class="hide-art" aria-hidden="true"><i class="hide-tree-canopy"></i><i class="hide-tree-trunk"></i></span><small>🌳 Big Tree</small></button><button type="button" class="plaza-hide-spot plaza-hide-bush" data-hide-spot="bush" aria-label="Hide in the flower bushes" style="left:84%;top:54%"><span class="hide-art" aria-hidden="true"><i class="hide-bush-leaf left"></i><i class="hide-bush-leaf right"></i><i class="hide-flower one">🌺</i><i class="hide-flower two">🌼</i><i class="hide-flower three">🌸</i></span><small>🌺 Flower Bush</small></button><button type="button" class="plaza-hide-spot plaza-hide-patch" data-hide-spot="tunnel" aria-label="Hide inside the flower arch" style="left:49%;top:83%"><span class="hide-art" aria-hidden="true"><i class="hide-patch-arch"></i><i class="hide-patch-vines"></i></span><small>🌷 Flower Arch</small></button><span class="plaza-hide-status" id="plazaHideStatus" hidden></span><span class="pet-plaza-deco" style="left:8%;top:54%">🌷</span><span class="pet-plaza-deco" style="right:9%;top:65%">🪻</span><span class="pet-plaza-deco" style="left:45%;top:13%">☁️</span><span class="pet-plaza-deco" style="right:25%;top:22%">🦋</span><div class="pet-plaza-game-hud"><span id="plazaGameTimer">✨ Choose a game</span><span id="plazaGameTotal">🌟 0 points</span><span id="plazaGamePlayers">🐾 1 player</span></div><div class="pet-plaza-game-progress"><span id="plazaGameProgress"></span></div><div class="plaza-game-toast" id="plazaGameToast" aria-live="polite"></div></div><div class="pet-plaza-game-controls" aria-label="Plaza games"><strong>🎮 Play together · pick a mini-game</strong><p class="pet-plaza-game-tip" id="plazaGameTip">Start a round, then tap the glowing collectibles in the Plaza. Golden ones are worth extra points!</p><div class="pet-plaza-game-buttons><button type="button" id="plazaGameStart">⭐ Star Sprout</button><button type="button" id="plazaBloomStart">🌸 Bloom Bonanza</button><button type="button" id="plazaButterflyStart">🦋 Butterfly Chase</button><button type="button" id="plazaFishingStart">🎣 Pond Dash</button><button type="button" id="plazaHideSeekStart">🙈 Hide &amp; Seek</button></div><div class="pet-plaza-game-scores" id="plazaGameScores"><span class="pet-plaza-game-score">Waiting for the first score…</span></div></div><div class="pet-plaza-actions" id="petPlazaActions" aria-label="Pet group activities"></div><form class="pet-plaza-chat" id="petPlazaChatForm"><input id="petPlazaChatInput" maxlength="180" autocomplete="off" placeholder="Say hi to everyone in the plaza…" aria-label="Chat message"><button type="submit">Send</button><div class="pet-plaza-chat-note" id="petPlazaChatNote" aria-live="polite">Messages appear above your pets. Be kind to each other. 💗</div></form><div class="pet-plaza-feed" id="petPlazaFeed" aria-live="polite"><strong>Welcome to the plaza!</strong><span>Choose an activity and everyone connected can join in. 💗</span></div><ol class="pet-plaza-history" id="petPlazaHistory" aria-label="Recent plaza activities"></ol></section>';
      document.body.appendChild(overlay);
      overlay.addEventListener('click',event=>{
        const destinationButton=event.target.closest('[data-plaza-destination]');
        if(destinationButton&&overlay.contains(destinationButton)){
          event.preventDefault();
          event.stopPropagation();
          setPlazaDestination(destinationButton.dataset.plazaDestination);
        }
      },true);
      $('petPlazaClose').addEventListener('click',()=>{overlay.classList.remove('open');stopPlazaRoaming()});
      $('petPlazaExpedition').addEventListener('click',()=>{window.location.href=new URL('expedition/',window.location.href).href});
      overlay.addEventListener('click',e=>{if(e.target===overlay){overlay.classList.remove('open');stopPlazaRoaming()}});
      Object.entries(PLAZA_ACTIONS).forEach(([kind,item])=>{const b=document.createElement('button');b.type='button';b.textContent=item.label;b.dataset.plazaAction=kind;b.addEventListener('click',()=>sendPlazaActivity(kind));$('petPlazaActions').appendChild(b)});
      $('petPlazaChatForm').addEventListener('submit',e=>{e.preventDefault();sendPlazaChat()});
      $('petPlazaChatInput').addEventListener('input',handlePlazaTypingInput);
      const advStage=$('petPlazaWorld');
      if(advStage&&!advStage._adventureClickBound){advStage._adventureClickBound=true;advStage.addEventListener('click',event=>{const n=event.target.closest('[data-adventure-node]');if(n){event.preventDefault();event.stopPropagation();gatherAdventureNode(n.dataset.adventureNode)}});}
      loadAdventureState();ensureAdventureUI();renderAdventureNodes();
      $('plazaGameStart').addEventListener('click',()=>startPlazaGame('stars'));$('plazaBloomStart').addEventListener('click',()=>startPlazaGame('blooms'));$('plazaButterflyStart').addEventListener('click',()=>startPlazaGame('butterflies'));$('plazaFishingStart').addEventListener('click',()=>startPlazaGame('fishing'));$('plazaHideSeekStart').addEventListener('click',startPlazaHideSeek);$('petPlazaWorld').querySelectorAll('[data-hide-spot]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();choosePlazaHideSpot(b.dataset.hideSpot)}));
    }
    setPlazaDestination(currentPlazaDestination||'village');
    renderPetPlaza();
    setPetPlazaConnection(presenceChannel?.state==='joined'?'SUBSCRIBED':'CONNECTING');
    overlay.classList.add('open');
    showPlazaOrientationPrompt();
    startPlazaRoaming();
  }

  function plazaStarPoint(index){const col=index%6,row=Math.floor(index/6);let h=0;const seed=(plazaGameRound?.roundId||'')+':plaza-item:'+index;for(let i=0;i<seed.length;i++)h=(h*31+seed.charCodeAt(i))|0;const jitterX=(Math.abs(h)%7)-3;h=(h*31+index*7919)|0;const jitterY=(Math.abs(h)%7)-3;return{x:8+col*16.8+jitterX,y:49+row*12.4+jitterY};}
  function renderPlazaCollectibles(){
    const board=$('petPlazaWorld');if(!board)return;
    const active=!!plazaGameRound&&plazaGameRound.endsAt>Date.now();
    if(!active){board.querySelectorAll('.pet-plaza-falling-star,.pet-plaza-fish').forEach(node=>node.remove());return}
    if(plazaGameRound.gameType==='fishing'){
      board.querySelectorAll('.pet-plaza-falling-star').forEach(node=>node.remove());
      const fishTypes=['🐟','🐠','🐡','🐟','🐠','🐟','🐡','🐠','🐟','🐠','🐡','🐟'];
      const wantedFish=new Set(Array.from({length:12},(_,i)=>String(i)));
      board.querySelectorAll('.pet-plaza-fish').forEach(node=>{if(!wantedFish.has(node.dataset.starIndex)||plazaGameCaughtStars.has(plazaGameRound.roundId+':'+node.dataset.starIndex))node.remove()});
      wantedFish.forEach(index=>{if(plazaGameCaughtStars.has(plazaGameRound.roundId+':'+index)||board.querySelector('[data-star-index="'+index+'"]'))return;const n=Number(index),fish=document.createElement('div');fish.className='pet-plaza-fish'+(n%2?' swim-reverse':'');fish.dataset.starIndex=index;fish.textContent=fishTypes[n];fish.style.left=(13+(n%4)*24)+'%';fish.style.top=(42+Math.floor(n/4)*15)+'%';fish.style.animationDelay=(-((Date.now()-plazaGameRound.startedAt)%3400)/1000)+'s';board.appendChild(fish)});
      return;
    }
    board.querySelectorAll('.pet-plaza-fish').forEach(node=>node.remove());
    const wanted=new Set(Array.from({length:24},(_,i)=>String(i)));
    board.querySelectorAll('.pet-plaza-falling-star').forEach(node=>{if(!wanted.has(node.dataset.starIndex)||plazaGameCaughtStars.has(plazaGameRound.roundId+':'+node.dataset.starIndex))node.remove()});
    wanted.forEach(index=>{if(plazaGameCaughtStars.has(plazaGameRound.roundId+':'+index)||board.querySelector('[data-star-index="'+index+'"]'))return;const point=plazaStarPoint(Number(index));const star=document.createElement('button');star.type='button';star.className='pet-plaza-falling-star';star.dataset.starIndex=index;const bonus=Number(index)%7===0;star.textContent=bonus?'💛':plazaGameRound.gameType==='butterflies'?'🦋':plazaGameRound.gameType==='blooms'?['🌸','🌼','🌷','🪻'][Number(index)%4]:['⭐','🌟','✨'][Number(index)%3];if(plazaGameRound.gameType==='butterflies')star.classList.add('is-butterfly');if(bonus)star.classList.add('is-bonus');star.style.left=point.x+'%';star.style.top=point.y+'%';star.setAttribute('aria-label',bonus?'Golden bonus collectible worth extra points':plazaGameRound.gameType==='butterflies'?'Catch a fluttering butterfly':plazaGameRound.gameType==='blooms'?'Collect scattered flower':'Collect scattered star');star.addEventListener('click',event=>catchPlazaStar(Number(index),event));board.appendChild(star)});
  }
  function renderPlazaGame(){
    const timer=$('plazaGameTimer'),total=$('plazaGameTotal'),players=$('plazaGamePlayers'),scores=$('plazaGameScores'),start=$('plazaGameStart'),bloom=$('plazaBloomStart'),butterfly=$('plazaButterflyStart'),progress=$('plazaGameProgress'),tip=$('plazaGameTip');
    const active=!!plazaGameRound&&plazaGameRound.endsAt>Date.now();
    const blooms=active&&plazaGameRound.gameType==='blooms',butterflies=active&&plazaGameRound.gameType==='butterflies',fishing=active&&plazaGameRound.gameType==='fishing';const symbol=fishing?'🎣':butterflies?'🦋':blooms?'🌸':'⭐';const remaining=active?Math.max(0,Math.ceil((plazaGameRound.endsAt-Date.now())/1000)):0;if(timer)timer.textContent=active?'⏳ '+remaining+'s left':'✨ Ready for a round?';if(progress){const duration=plazaGameRound?Math.max(1,plazaGameRound.endsAt-plazaGameRound.startedAt):45000;const left=active?Math.max(0,(plazaGameRound.endsAt-Date.now())/duration):0;progress.style.transform='scaleX('+left+')'}
    if(total)total.textContent=symbol+' '+Object.values(plazaGameScores).reduce((a,b)=>a+b.score,0)+' points';
    if(players)players.textContent='🐾 '+(new Set([currentUser?.id,...onlinePlayers.map(p=>p.user_id).filter(Boolean)]).size)+' here';
    if(tip)tip.textContent=active?(fishing?'Swipe across the pond to scoop fish as they swim past. Longer, well-aimed swipes catch them! 🎣':butterflies?'Flutter after the butterflies! 💨 Golden hearts are worth bonus points.':blooms?'Pick flowers all around the garden. 💐 Golden blooms give bonus points!':'Catch as many scattered stars as you can. Golden stars are worth extra!'):'Start a round, then try a mini-game in the shared Plaza!';
    if(start){start.disabled=active||!presenceChannel||presenceChannel.state!=='joined';start.textContent=active&&!blooms?'🌠 Star round live':'✨ Star Sprout Sprint';}if(bloom){bloom.disabled=active||!presenceChannel||presenceChannel.state!=='joined';bloom.textContent=active&&blooms?'🌸 Bloom round live':'🌸 Bloom Bonanza';}if(butterfly){butterfly.disabled=active||!presenceChannel||presenceChannel.state!=='joined';butterfly.textContent=active&&butterflies?'🦋 Butterfly round live':'🦋 Butterfly Chase';}const fishingButton=$('plazaFishingStart');if(fishingButton){fishingButton.disabled=active||!presenceChannel||presenceChannel.state!=='joined';fishingButton.textContent=active&&fishing?'🎣 Pond Dash live':'🎣 Pond Dash';}
    if(scores){scores.innerHTML='';const entries=Object.entries(plazaGameScores).sort((a,b)=>b[1].score-a[1].score);if(!entries.length){const empty=document.createElement('span');empty.className='pet-plaza-game-score';empty.textContent='🏆 Scores will appear here — play together!';scores.appendChild(empty)}entries.forEach(([id,entry],rank)=>{const chip=document.createElement('span');chip.className='pet-plaza-game-score'+(rank===0?' leader':'');chip.textContent=(rank===0?'👑 ':'🐾 ')+(entry.name||'Little friend')+': '+entry.score+' pts · '+(entry.catches||0)+' caught';scores.appendChild(chip)})}
    renderPlazaCollectibles();
  }
  function stopPlazaGameTimer(){if(plazaGameTimer){clearInterval(plazaGameTimer);plazaGameTimer=null}}
  function syncPlazaGameplayMode(){const activeGame=!!plazaGameRound&&plazaGameRound.endsAt>Date.now(),activeHide=!!plazaHideSeekRound&&plazaHideSeekRound.endsAt>Date.now();$('petPlazaOverlay')?.classList.toggle('gameplay-mode',activeGame||activeHide);}
  function handlePlazaGameStart(payload){
    if(!payload||!payload.round_id||!Number.isFinite(Number(payload.ends_at))||Number(payload.ends_at)<=Date.now())return;
    if(plazaGameRound&&plazaGameRound.roundId===payload.round_id)return;
    stopPlazaGameTimer();plazaGameRound={roundId:payload.round_id,startedAt:Number(payload.started_at)||Date.now(),endsAt:Number(payload.ends_at),gameType:['blooms','butterflies','fishing'].includes(payload.game_type)?payload.game_type:'stars'};plazaGameScores={};plazaGameSeenEvents.clear();plazaGameCaughtStars.clear();plazaGameCombos.clear();plazaGameLastHit=0;
    const feed=$('petPlazaFeed');if(feed){feed.innerHTML='';const title=document.createElement('strong');const blooms=plazaGameRound.gameType==='blooms',butterflies=plazaGameRound.gameType==='butterflies',fishing=plazaGameRound.gameType==='fishing';title.textContent=(payload.starter_name||'A plaza friend')+' started '+(fishing?'Pond Dash!':butterflies?'Butterfly Chase!':blooms?'Bloom Bonanza!':'Star Sprout Sprint!');const detail=document.createElement('span');detail.textContent=fishing?'Swipe across the water to scoop the fish while they swim! 🎣':butterflies?'Follow the fluttering butterflies and catch them together! 🦋':blooms?'Find the scattered flowers around the park together! 🌸':'Quick paws, everyone — catch as many stars as you can! ✨';feed.append(title,detail)}
    syncPlazaGameplayMode();renderPlazaGame();plazaGameTimer=setInterval(()=>{if(!plazaGameRound||plazaGameRound.endsAt<=Date.now()){stopPlazaGameTimer();syncPlazaGameplayMode();renderPlazaGame();return}renderPlazaGame()},100);
  }
  async function startPlazaGame(gameType='stars'){
    if(!presenceChannel||presenceChannel.state!=='joined'){notifyFriend('Wait for the plaza to connect before starting a game. 💗');return}
    if(plazaGameRound&&plazaGameRound.endsAt>Date.now())return;
    if(gameType==='fishing')setPlazaDestination('pond');
    $('petPlazaOverlay')?.classList.add('gameplay-mode');
    try{const overlay=$('petPlazaOverlay');if(overlay&&!document.fullscreenElement&&overlay.requestFullscreen)overlay.requestFullscreen().catch(()=>{});}catch(_){}
    const started=Date.now();const payload={round_id:currentUser.id+':'+started,game_type:['blooms','butterflies','fishing'].includes(gameType)?gameType:'stars',started_at:started,ends_at:started+45000,starter_name:myProfile?.pet_name||petName()};
    const result=await presenceChannel.send({type:'broadcast',event:'plaza-game-start',payload});
    if(result==='ok'||result?.status==='ok')handlePlazaGameStart(payload);else{$('petPlazaOverlay')?.classList.remove('gameplay-mode');notifyFriend('The shared game could not start. Try again in a moment.');}
  }
  async function catchPlazaStar(index,event){
    event?.stopPropagation();
    if(!plazaGameRound||plazaGameRound.endsAt<=Date.now()||!presenceChannel||presenceChannel.state!=='joined')return;
    const starId=plazaGameRound.roundId+':'+index;if(plazaGameCaughtStars.has(starId))return;
    const now=Date.now(),prior=plazaGameCombos.get(currentUser.id),streak=prior&&now-prior.at<4200?prior.streak+1:1,bonus=plazaGameRound.gameType==='fishing'?Number(index)%5===0:Number(index)%7===0,points=(bonus?3:1)+(streak>=3?2:0);const payload={round_id:plazaGameRound.roundId,star_id:starId,event_id:currentUser.id+':'+now+':'+index,user_id:currentUser.id,pet_name:myProfile?.pet_name||petName(),points,streak,bonus,at:now};
    const result=await presenceChannel.send({type:'broadcast',event:'plaza-game-hit',payload});
    if(result==='ok'||result?.status==='ok'){plazaGameCombos.set(currentUser.id,{streak,at:now});handlePlazaGameHit(payload)}
  }
  function handlePlazaGameHit(payload){
    if(!payload||!plazaGameRound||payload.round_id!==plazaGameRound.roundId||plazaGameRound.endsAt<=Date.now()||!payload.user_id||!payload.event_id||!payload.star_id||plazaGameSeenEvents.has(payload.event_id)||plazaGameCaughtStars.has(payload.star_id))return;
    plazaGameSeenEvents.add(payload.event_id);plazaGameCaughtStars.add(payload.star_id);
    const points=Math.max(1,Math.min(5,Number(payload.points)||1)),old=plazaGameScores[payload.user_id]||{score:0,catches:0,name:payload.pet_name||'Little friend'};plazaGameScores[payload.user_id]={score:old.score+points,catches:(old.catches||0)+1,name:payload.pet_name||old.name};
    const board=$('petPlazaWorld');const star=board?.querySelector('[data-star-index="'+String(Number(payload.star_id.split(':').pop()))+'"]');if(star){star.classList.add('is-caught');if('disabled'in star)star.disabled=true;setTimeout(()=>star.remove(),280)}
    const toast=$('plazaGameToast');if(toast){toast.textContent=(payload.bonus?'💛 BONUS! ':'✨ ')+(payload.streak>=3?'COMBO x'+payload.streak+' · ':'')+'+'+points+' points';toast.classList.remove('show');void toast.offsetWidth;toast.classList.add('show')}
    renderPlazaGame();
  }

  function startPlazaHideSeek(){
    if(!presenceChannel||presenceChannel.state!=='joined'){notifyFriend('Wait for the plaza to connect before starting hide-and-seek. 💗');return}
    if(plazaHideSeekRound&&plazaHideSeekRound.endsAt>Date.now()){notifyFriend('A hide-and-seek round is already happening! 🙈');return}
    $('petPlazaOverlay')?.classList.add('gameplay-mode');
    try{const overlay=$('petPlazaOverlay');if(overlay&&!document.fullscreenElement&&overlay.requestFullscreen)overlay.requestFullscreen().catch(()=>{});}catch(_){}
    const started=Date.now(),payload={round_id:currentUser.id+':hide:'+started,starter_id:currentUser.id,starter_name:myProfile?.pet_name||petName(),started_at:started,ends_at:started+45000};
    presenceChannel.send({type:'broadcast',event:'plaza-hide-start',payload}).then(result=>{if(result==='ok'||result?.status==='ok')handlePlazaHideStart(payload);else notifyFriend('Hide-and-seek could not start. Try again.')});
  }
  function handlePlazaHideStart(p){
    if(!p||!p.round_id||Number(p.ends_at)<=Date.now())return;
    plazaHideSeekRound={roundId:p.round_id,seekerId:p.starter_id,endsAt:Number(p.ends_at)};plazaHiddenPets.clear();syncPlazaGameplayMode();renderPlazaHideSeek();setTimeout(()=>{if(plazaHideSeekRound?.roundId===p.round_id){plazaHideSeekRound=null;plazaHiddenPets.clear();syncPlazaGameplayMode();renderPlazaHideSeek()}},Math.max(0,Number(p.ends_at)-Date.now()+100));
    const feed=$('petPlazaFeed');if(feed){feed.innerHTML='';const t=document.createElement('strong');t.textContent=(p.starter_name||'A plaza friend')+' started Hide-and-Seek!';const d=document.createElement('span');d.textContent=p.starter_id===currentUser.id?'You are the seeker! Everyone else, find a hiding spot!':'Choose a hiding spot before the seeker finds you!';feed.append(t,d)}
  }
  function choosePlazaHideSpot(spot){
    if(!plazaHideSeekRound||plazaHideSeekRound.endsAt<=Date.now())return;
    if(plazaHideSeekRound.seekerId===currentUser.id){searchPlazaHideSpot(spot);return}
    if(plazaHiddenPets.has(currentUser.id))return;
    if([...plazaHiddenPets.values()].some(x=>x.spot===spot&&!x.found)){notifyFriend('That hiding spot is already taken. Pick another one!');return}
    const p={round_id:plazaHideSeekRound.roundId,user_id:currentUser.id,pet_name:myProfile?.pet_name||petName(),spot};
    presenceChannel.send({type:'broadcast',event:'plaza-hide-choice',payload:p}).then(result=>{if(result==='ok'||result?.status==='ok')handlePlazaHideChoice(p)});
  }
  function handlePlazaHideChoice(p){
    if(!p||!plazaHideSeekRound||p.round_id!==plazaHideSeekRound.roundId||!['tree','bush','tunnel'].includes(p.spot)||[...plazaHiddenPets.values()].some(x=>x.spot===p.spot&&!x.found))return;
    plazaHiddenPets.set(p.user_id,{spot:p.spot,name:p.pet_name,found:false});renderPlazaHideSeek();
    const feed=$('petPlazaFeed');if(feed){feed.innerHTML='';const t=document.createElement('strong');t.textContent='A little pet found a hiding place!';const d=document.createElement('span');d.textContent='Someone is tucked away behind a tree, bush, or flowers… 🤫';feed.append(t,d)}
  }
  function searchPlazaHideSpot(spot){
    if(!plazaHideSeekRound||plazaHideSeekRound.endsAt<=Date.now()||plazaHideSeekRound.seekerId!==currentUser.id)return;
    const entry=[...plazaHiddenPets.entries()].find(([,v])=>v.spot===spot&&!v.found);
    if(!entry){notifyFriend('No one is hiding there. Keep looking! 🔎');return}
    const p={round_id:plazaHideSeekRound.roundId,user_id:entry[0],spot,found_by:currentUser.id,founder_name:myProfile?.pet_name||petName()};
    presenceChannel.send({type:'broadcast',event:'plaza-hide-found',payload:p}).then(result=>{if(result==='ok'||result?.status==='ok')handlePlazaHideFound(p)});
  }
  function handlePlazaHideFound(p){
    if(!p||!plazaHideSeekRound||p.round_id!==plazaHideSeekRound.roundId)return;
    const entry=plazaHiddenPets.get(p.user_id);if(!entry||entry.spot!==p.spot||entry.found)return;
    entry.found=true;plazaHiddenPets.set(p.user_id,entry);
    const node=$('petPlazaWorld')?.querySelector('[data-player-id="'+p.user_id+'"]');if(node){node.classList.remove('is-hidden');node.classList.add('plaza-zoom')}
    const feed=$('petPlazaFeed');if(feed){feed.innerHTML='';const t=document.createElement('strong');t.textContent=(entry.name||'A little friend')+' has been found! 🎉';const d=document.createElement('span');d.textContent='Found by '+(p.founder_name||'the seeker')+'!';feed.append(t,d)}renderPlazaHideSeek();
  }
  function renderPlazaHideSeek(){
    const active=!!plazaHideSeekRound&&plazaHideSeekRound.endsAt>Date.now(),start=$('plazaHideSeekStart'),status=$('plazaHideStatus');
    if(start){start.disabled=active||!presenceChannel||presenceChannel.state!=='joined';start.textContent=active?'🙈 Hide & Seek live':'🙈 Hide & Seek'}
    if(active&&status){status.hidden=false;status.textContent=plazaHideSeekRound.seekerId===currentUser.id?'You are seeking! Tap a hiding spot to check it. 🔎':plazaHiddenPets.has(currentUser.id)?'You are hiding! Stay quiet… 🤫':'Choose a hiding spot!'}else if(status)status.hidden=true;
    document.querySelectorAll('#petPlazaWorld [data-hide-spot]').forEach(b=>{const spot=b.dataset.hideSpot,occupied=[...plazaHiddenPets.values()].some(x=>x.spot===spot&&!x.found);b.classList.toggle('taken',occupied);b.querySelector('small').textContent=occupied?'Someone hiding!':({tree:'Big Tree',bush:'Flower Bush',tunnel:'Flower Patch'}[spot]);b.disabled=!active||(plazaHideSeekRound.seekerId!==currentUser.id&&plazaHiddenPets.has(currentUser.id));});
    document.querySelectorAll('#petPlazaWorld .pet-plaza-live-pet').forEach(n=>{const h=plazaHiddenPets.get(n.dataset.playerId);n.classList.toggle('is-hidden',!!h&&!h.found);if(h&&!h.found){const pos={tree:{x:13,y:39},bush:{x:84,y:55},tunnel:{x:49,y:88}}[h.spot];if(pos){n.style.left=pos.x+'%';n.style.top=pos.y+'%'}}});
  }
  function showPlazaBubble(userId,message,typing=false){
    const node=$('petPlazaWorld')?.querySelector('[data-player-id="'+userId+'"]');if(!node)return;
    node.querySelector('.pet-plaza-chat-bubble')?.remove();
    const bubble=document.createElement('div');bubble.className='pet-plaza-chat-bubble'+(typing?' typing':'');
    bubble.textContent=typing?'•••':String(message||'').slice(0,180);node.appendChild(bubble);
    if(!typing)setTimeout(()=>{if(bubble.isConnected)bubble.remove()},5500);
  }
  function handlePlazaTypingInput(){
    const input=$('petPlazaChatInput');if(!input||!currentUser||!presenceChannel||presenceChannel.state!=='joined')return;
    if(!input.value.trim())return;
    const now=Date.now();if(now-plazaLastTypingAt>1200){
      plazaLastTypingAt=now;
      presenceChannel.send({type:'broadcast',event:'plaza-typing',payload:{user_id:currentUser.id,typing:true}});
    }
    if(plazaTypingReset)clearTimeout(plazaTypingReset);
    plazaTypingReset=setTimeout(()=>{
      presenceChannel?.send({type:'broadcast',event:'plaza-typing',payload:{user_id:currentUser.id,typing:false}});
      plazaLastTypingAt=0;
    },1700);
  }
  function handlePlazaTyping(payload){
    if(!payload||!payload.user_id||payload.user_id===currentUser?.id)return;
    const id=payload.user_id;
    if(plazaTypingTimers.has(id)){clearTimeout(plazaTypingTimers.get(id));plazaTypingTimers.delete(id)}
    if(payload.typing){
      showPlazaBubble(id,'',true);
      plazaTypingTimers.set(id,setTimeout(()=>{const node=$('petPlazaWorld')?.querySelector('[data-player-id="'+id+'"]');node?.querySelector('.pet-plaza-chat-bubble.typing')?.remove();plazaTypingTimers.delete(id)},2400));
    }else{
      const node=$('petPlazaWorld')?.querySelector('[data-player-id="'+id+'"]');node?.querySelector('.pet-plaza-chat-bubble.typing')?.remove();
    }
  }
  async function sendPlazaChat(){
    const input=$('petPlazaChatInput'),note=$('petPlazaChatNote'),message=(input?.value||'').trim().slice(0,180);
    if(!message)return;
    if(!currentUser||!presenceChannel||presenceChannel.state!=='joined'){if(note)note.textContent='The plaza is reconnecting. Please try again in a moment.';return}
    const payload={user_id:currentUser.id,pet_name:myProfile?.pet_name||petName(),message,at:Date.now()};
    if(input)input.value='';
    if(plazaTypingReset)clearTimeout(plazaTypingReset);
    presenceChannel.send({type:'broadcast',event:'plaza-typing',payload:{user_id:currentUser.id,typing:false}});
    const result=await presenceChannel.send({type:'broadcast',event:'plaza-chat',payload});
    if(result==='ok'||result?.status==='ok'){
      handlePlazaChat(payload);
      if(note)note.textContent='Sent! 💗';
    }else if(note)note.textContent='Message did not go through. Try again.';
  }
  function handlePlazaChat(payload){
    if(!payload||!payload.user_id||!String(payload.message||'').trim())return;
    showPlazaBubble(payload.user_id,payload.message,false);
    const feed=$('petPlazaFeed');if(feed){
      feed.innerHTML='';
      const title=document.createElement('strong');title.textContent=(payload.pet_name||'A little friend')+' says…';
      const detail=document.createElement('span');detail.textContent=String(payload.message).slice(0,180);
      feed.append(title,detail);
    }
  }
  function plazaSeedPosition(id,index){
    let hash=0;for(let i=0;i<id.length;i++)hash=(hash*31+id.charCodeAt(i))|0;
    return {x:18+Math.abs(hash%64),y:48+Math.abs((hash>>>4)%36)};
  }
  function renderPetPlaza(){
    const stage=$('petPlazaWorld');if(!stage)return;
    const players=[presencePayload(),...onlinePlayers.filter(p=>p&&p.user_id!==currentUser.id)];
    const unique=new Map(players.filter(p=>p&&p.user_id&&(p.destination||'village')===currentPlazaDestination).map(p=>[p.user_id,p]));
    stage.querySelectorAll('.pet-plaza-live-pet').forEach(node=>{if(!unique.has(node.dataset.playerId))node.remove()});
    [...unique.values()].forEach((p,index)=>{
      const species=SPECIES[p.species]?p.species:'bunny';
      let node=stage.querySelector('[data-player-id="'+p.user_id+'"]');
      if(!node){
        node=document.createElement('div');node.className='pet-plaza-live-pet';node.dataset.playerId=p.user_id;
        const art=document.createElement('div');art.innerHTML=bodySvg(species,true);node.appendChild(art.firstElementChild);
        const name=document.createElement('strong');node.appendChild(name);
        const meta=document.createElement('small');node.appendChild(meta);
        stage.appendChild(node);
      }
      node.classList.toggle('is-me',p.user_id===currentUser.id);
      node.querySelector('strong').textContent=(p.pet_name||'Little friend')+(p.user_id===currentUser.id?' · You':'');
      node.querySelector('small').textContent=p.life_stage||'Baby';
      if(!plazaPositions.has(p.user_id))plazaPositions.set(p.user_id,plazaSeedPosition(p.user_id,index));
      const pos=plazaPositions.get(p.user_id);node.style.left=pos.x+'%';node.style.top=pos.y+'%';node.style.zIndex=String(5+Math.round(pos.y));
    });
    const count=$('petPlazaStatus');if(count&&presenceChannel?.state==='joined'&&myProfile?.discoverable)count.textContent='🌐 '+unique.size+' little '+(unique.size===1?'friend':'friends')+' exploring together.';
    if(!unique.size)stage.insertAdjacentHTML('beforeend','<div class="pet-plaza-empty">Waiting for little paws to arrive…</div>');
    renderPlazaHistory();
  }
  function movePlazaPet(x,y,broadcast=true){
    if(!currentUser||!presenceChannel||presenceChannel.state!=='joined')return;
    const pos={x:Math.max(7,Math.min(93,x)),y:Math.max(20,Math.min(90,y))};
    plazaPositions.set(currentUser.id,pos);tryCatchAdventureCritter(pos);
    const node=$('petPlazaWorld')?.querySelector('[data-player-id="'+currentUser.id+'"]');
    if(node){node.style.left=pos.x+'%';node.style.top=pos.y+'%';node.style.zIndex=String(5+Math.round(pos.y));node.classList.add('plaza-zoom');setTimeout(()=>node.classList.remove('plaza-zoom'),900)}
    if(broadcast)presenceChannel.send({type:'broadcast',event:'plaza-move',payload:{user_id:currentUser.id,x:pos.x,y:pos.y,at:Date.now()}});
  }
  function handlePlazaDestination(payload){
    if(!payload?.user_id||!['village','fountain','market','pond','garden'].includes(payload.destination))return;
    onlinePlayers=onlinePlayers.map(player=>player.user_id===payload.user_id?{...player,destination:payload.destination}:player);
    if($('petPlazaOverlay')?.classList.contains('open'))renderPetPlaza();
  }
  function handlePlazaMove(payload){
    if(!payload||!payload.user_id||payload.user_id===currentUser?.id)return;
    const pos={x:Math.max(7,Math.min(93,Number(payload.x)||50)),y:Math.max(20,Math.min(90,Number(payload.y)||65))};
    plazaPositions.set(payload.user_id,pos);
    const node=$('petPlazaWorld')?.querySelector('[data-player-id="'+payload.user_id+'"]');
    if(node){node.style.left=pos.x+'%';node.style.top=pos.y+'%';node.style.zIndex=String(5+Math.round(pos.y))}
  }
  function startPlazaRoaming(){
    stopPlazaRoaming();
    const stage=$('petPlazaWorld'),stick=$('plazaJoystick'),knob=$('plazaJoystickKnob');
    if(!stage)return;
    const setStick=(e)=>{
      const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      const dx=e.clientX-cx,dy=e.clientY-cy,limit=r.width*.29,len=Math.hypot(dx,dy)||1,scale=Math.min(1,limit/len);
      plazaJoystickVector={x:dx*scale/limit,y:dy*scale/limit};
      if(knob)knob.style.transform='translate(calc(-50% + '+(plazaJoystickVector.x*limit)+'px),calc(-50% + '+(plazaJoystickVector.y*limit)+'px))';
    };
    if(stick){
      stick.onpointerdown=e=>{e.preventDefault();stick.setPointerCapture(e.pointerId);setStick(e)};
      stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))setStick(e)};
      const release=e=>{plazaJoystickVector={x:0,y:0};if(knob)knob.style.transform='translate(-50%,-50%)';try{stick.releasePointerCapture(e.pointerId)}catch(_){}};
      stick.onpointerup=release;stick.onpointercancel=release;
    }
    const down=e=>{if(!$('petPlazaOverlay')?.classList.contains('open')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(key)){plazaKeys.add(key);e.preventDefault()}};
    const up=e=>plazaKeys.delete(e.key.toLowerCase());
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    stage._plazaKeyCleanup=()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)};
    let last=0;
    plazaControlTimer=setInterval(()=>{
      if(!$('petPlazaOverlay')?.classList.contains('open')||!presenceChannel||presenceChannel.state!=='joined')return;
      let dx=plazaJoystickVector.x,dy=plazaJoystickVector.y;
      if(plazaKeys.has('arrowleft')||plazaKeys.has('a'))dx-=1;
      if(plazaKeys.has('arrowright')||plazaKeys.has('d'))dx+=1;
      if(plazaKeys.has('arrowup')||plazaKeys.has('w'))dy-=1;
      if(plazaKeys.has('arrowdown')||plazaKeys.has('s'))dy+=1;
      const len=Math.hypot(dx,dy);if(len<.08)return;
      dx/=Math.max(1,len);dy/=Math.max(1,len);
      const pos=plazaPositions.get(currentUser.id)||{x:50,y:68};
      movePlazaPet(pos.x+dx*.62,pos.y+dy*.62,false);
      if(Date.now()-last>120){last=Date.now();const next=plazaPositions.get(currentUser.id);presenceChannel.send({type:'broadcast',event:'plaza-move',payload:{user_id:currentUser.id,x:next.x,y:next.y,at:Date.now()}})}
    },42);
    if(!stage._plazaFishingSwipeInstalled){
      stage._plazaFishingSwipeInstalled=true;
      stage.addEventListener('pointerdown',e=>{if(plazaGameRound?.gameType==='fishing'&&plazaGameRound.endsAt>Date.now()){plazaSwipeStart={x:e.clientX,y:e.clientY};plazaSwipeConsumed=false}}, {passive:true});
      stage.addEventListener('pointerup',e=>{
        if(!plazaSwipeStart||plazaGameRound?.gameType!=='fishing')return;
        const start=plazaSwipeStart;plazaSwipeStart=null;const dx=e.clientX-start.x,dy=e.clientY-start.y,len=Math.hypot(dx,dy);if(len<58)return;
        const fish=[...stage.querySelectorAll('.pet-plaza-fish')].filter(n=>!plazaGameCaughtStars.has(plazaGameRound.roundId+':'+n.dataset.starIndex));
        const dist=(p,a,b)=>{const vx=b.x-a.x,vy=b.y-a.y,den=vx*vx+vy*vy||1,t=Math.max(0,Math.min(1,((p.x-a.x)*vx+(p.y-a.y)*vy)/den));return Math.hypot(p.x-(a.x+t*vx),p.y-(a.y+t*vy))};
        const hit=fish.map(n=>{const r=n.getBoundingClientRect();return{n,d:dist({x:r.left+r.width/2,y:r.top+r.height/2},start,{x:e.clientX,y:e.clientY})}}).filter(x=>x.d<Math.max(32,Math.min(58,len*.22))).sort((a,b)=>a.d-b.d)[0];
        if(hit){plazaSwipeConsumed=true;catchPlazaStar(Number(hit.n.dataset.starIndex),e)}
      }, {passive:true});
    }
    stage.onclick=e=>{
      if(plazaSwipeConsumed){plazaSwipeConsumed=false;return}
      if(e.target.closest('.pet-plaza-live-pet,button,.pet-plaza-fish,.pet-plaza-game-hud,.pet-plaza-controls'))return;
      const rect=stage.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*100,y=(e.clientY-rect.top)/rect.height*100;
      movePlazaPet(x,y);
    };
  }
  function stopPlazaRoaming(){$('petPlazaOverlay')?.classList.remove('gameplay-mode');if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});if(plazaRoamTimer){clearInterval(plazaRoamTimer);plazaRoamTimer=null}if(plazaControlTimer){clearInterval(plazaControlTimer);plazaControlTimer=null}const stage=$('petPlazaWorld');if(stage?._plazaKeyCleanup)stage._plazaKeyCleanup();plazaKeys.clear();plazaJoystickVector={x:0,y:0};const knob=$('plazaJoystickKnob');if(knob)knob.style.transform='translate(-50%,-50%)'}
  const PLAZA_OBJECTS={
    market:{name:'Little Market',message:'A cozy market stall is open! Browse tiny treats and colorful accessories. 🧺'},
    pond:{name:'Moonpetal Fishing Pond',message:'You found the fishing pond! Soon, little fish and hidden treasures will be waiting here. 🎣'},
    garden:{name:'Flower Garden',message:'Your pet sniffs the flowers while butterflies flutter around. 🌷'},
    fountain:{name:'Wishing Fountain',message:'A tiny coin sparkles in the fountain. Make a little wish! ✨'}
  };
  function explorePlazaObject(kind){
    const item=PLAZA_OBJECTS[kind];if(!item)return;
    const payload={kind,actor_id:currentUser.id,actor_name:myProfile?.pet_name||petName(),message:item.message,at:Date.now()};
    handlePlazaObject(payload);
    if(presenceChannel?.state==='joined')presenceChannel.send({type:'broadcast',event:'plaza-world-interaction',payload});
  }
  function handlePlazaObject(payload){
    if(!payload||!PLAZA_OBJECTS[payload.kind])return;
    const toast=$('plazaGameToast');if(toast){toast.textContent=(payload.actor_name||'A little friend')+' · '+PLAZA_OBJECTS[payload.kind].name;toast.classList.remove('show');void toast.offsetWidth;toast.classList.add('show')}
    const feed=$('petPlazaFeed');if(feed){feed.innerHTML='';const strong=document.createElement('strong');strong.textContent=PLAZA_OBJECTS[payload.kind].name;const detail=document.createElement('span');detail.textContent=payload.message||PLAZA_OBJECTS[payload.kind].message;feed.append(strong,detail)}
    plazaActivityHistory.unshift((payload.actor_name||'A little friend')+' · explored '+PLAZA_OBJECTS[payload.kind].name);plazaActivityHistory=plazaActivityHistory.slice(0,8);renderPlazaHistory();
  }

  function renderPlazaHistory(){
    const history=$('petPlazaHistory');if(!history)return;history.innerHTML='';
    plazaActivityHistory.slice(0,4).forEach(item=>{const row=document.createElement('li');row.textContent=item;history.appendChild(row)});
  }
  async function sendPlazaActivity(kind){
    const activity=PLAZA_ACTIONS[kind];if(!activity||!presenceChannel||presenceChannel.state!=='joined'||plazaSending){notifyFriend('The shared plaza connection is still waking up. Try again in a moment.');return}
    plazaSending=true;const buttons=$('petPlazaActions')?.querySelectorAll('button');buttons?.forEach(b=>b.disabled=true);
    const payload={kind,actor_id:currentUser.id,actor_name:myProfile.pet_name||petName(),message:activity.message,event_id:currentUser.id+':'+Date.now(),at:Date.now()};
    try{
      const result=await presenceChannel.send({type:'broadcast',event:'plaza-activity',payload});
      if(result==='ok'||result?.status==='ok')handlePlazaActivity(payload);
      else notifyFriend('That activity could not reach the plaza. Please try again.');
    }catch(error){console.warn('Pet plaza activity could not be sent:',error);notifyFriend('The plaza connection had a little hiccup. Please try again.')}
    finally{plazaSending=false;buttons?.forEach(b=>b.disabled=false)}
  }
  function handlePlazaActivity(payload){
    if(!payload||!PLAZA_ACTIONS[payload.kind])return;
    const activity=PLAZA_ACTIONS[payload.kind],actor=payload.actor_name||'A little friend';
    const feed=$('petPlazaFeed');if(feed){feed.innerHTML='';const title=document.createElement('strong');title.textContent=actor+' started '+activity.label;const detail=document.createElement('span');detail.textContent=activity.message;feed.append(title,detail)}
    plazaActivityHistory.unshift(actor+' · '+activity.label);plazaActivityHistory=plazaActivityHistory.slice(0,8);renderPlazaHistory();
    const cards=$('petPlazaWorld');if(cards)cards.querySelectorAll('.pet-plaza-live-pet').forEach(card=>{card.classList.remove(...Object.values(PLAZA_ACTIONS).map(x=>x.reaction));void card.offsetWidth;card.classList.add(activity.reaction)});
    const room=$('petHomeRoom');if(room){const host=$('petHomeGuest'),visitor=$('petHomeVisitor');[host,visitor].filter(Boolean).forEach(p=>{p.classList.remove('react-hop');void p.offsetWidth;p.classList.add('react-hop')})}
  }

  function connectPresence() {
    if (!client || !currentUser || !myProfile || !myProfile.discoverable) {
      onlinePlayers = [];
      renderOnlinePlayers();
      return;
    }
    if (presenceChannel) client.removeChannel(presenceChannel);
    presenceChannel = client.channel('tambayan-hearts-neighborhood',{config:{presence:{key:currentUser.id}}});
    presenceChannel.on('broadcast',{event:'plaza-activity'},({payload})=>handlePlazaActivity(payload));
    presenceChannel.on('broadcast',{event:'meet-greeting'},({payload})=>receiveMeetGreeting(payload));
    presenceChannel.on('broadcast',{event:'plaza-move'},({payload})=>handlePlazaMove(payload));
    presenceChannel.on('broadcast',{event:'plaza-destination'},({payload})=>handlePlazaDestination(payload));
    presenceChannel.on('broadcast',{event:'plaza-world-interaction'},({payload})=>handlePlazaObject(payload));
    presenceChannel.on('broadcast',{event:'plaza-adventure-action'},({payload})=>handlePlazaAdventureAction(payload));
    presenceChannel.on('broadcast',{event:'plaza-chat'},({payload})=>handlePlazaChat(payload));
    presenceChannel.on('broadcast',{event:'plaza-typing'},({payload})=>handlePlazaTyping(payload));
    presenceChannel.on('broadcast',{event:'plaza-game-start'},({payload})=>handlePlazaGameStart(payload));
    presenceChannel.on('broadcast',{event:'plaza-game-hit'},({payload})=>handlePlazaGameHit(payload));
    presenceChannel.on('broadcast',{event:'plaza-hide-start'},({payload})=>handlePlazaHideStart(payload));
    presenceChannel.on('broadcast',{event:'plaza-hide-choice'},({payload})=>handlePlazaHideChoice(payload));
    presenceChannel.on('broadcast',{event:'plaza-hide-found'},({payload})=>handlePlazaHideFound(payload));
    presenceChannel.on('broadcast',{event:'home-visit-activity'},({payload})=>receiveHomeVisitActivity(payload));
    presenceChannel.on('presence',{event:'sync'},() => {
      const state = presenceChannel.presenceState();
      onlinePlayers = Object.values(state).flat().filter(p => p && p.user_id);
      renderOnlinePlayers();
      if($('petPlazaOverlay')?.classList.contains('open'))renderPetPlaza();
    });
    presenceChannel.subscribe(async status => {
      renderPlazaGame();
            setPetPlazaConnection(status);
      if (status === 'SUBSCRIBED') {
        try { await presenceChannel.track(presencePayload()); } catch (error) { console.warn('Pet presence could not start:',error);setPetPlazaConnection('CHANNEL_ERROR'); }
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
    if ($('petAllowFriendRequests')) $('petAllowFriendRequests').checked = myProfile.allow_friend_requests !== false;
    if ($('petAllowVisitors')) $('petAllowVisitors').checked = !!myProfile.allow_visitors;
    setStatus('Tambayan account connected',true);
    if ($('petSaveStatus')) $('petSaveStatus').textContent = 'Your pet is saved online. Friends can see '+myProfile.pet_name+' when you are here. 💗';
    connectPresence();
    renderOnlinePlayers();
    loadFriendData();
    scheduleRoomCloudSave();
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
        friendRequests = [];
        petFriends = [];
        renderOnlinePlayers();
        renderFriendData();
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

  function ensurePetPlazaLauncher() {
    if ($('petPlazaLaunch')) return;
    const parkTip=document.querySelector('#view-explore .canvas-tip');
    const fallback=document.querySelector('#view-explore .panel');
    const button=document.createElement('button');
    button.type='button';
    button.id='petPlazaLaunch';
    button.className='pet-plaza-launch';
    button.textContent='🌷 Enter the Shared Pet Plaza';
    button.setAttribute('aria-label','Open the shared pet plaza');
    button.addEventListener('click',openPetPlaza);
    if (parkTip && parkTip.parentNode) parkTip.insertAdjacentElement('afterend',button);
    else if (fallback) fallback.appendChild(button);
  }

  function init() {
    injectChooser();
    ensurePetPlazaLauncher();
    const species = readLocal('tambayanHeartsPetSpecies','bunny');
    applySpecies(species);
    renderOnlinePlayers();
    hookNameSave();
    const profileBtn = $('profileBtn');
    if (profileBtn) profileBtn.addEventListener('click', () => showPetProfile(myProfile || {pet_name:petName(),species:readLocal('tambayanHeartsPetSpecies','bunny'),personality:readLocal('tambayanHeartsPersonality','curious'),life_stage:(Number(readLocal('tambayanHeartsGrowthXP','0'))||0)>=120?'Adult':(Number(readLocal('tambayanHeartsGrowthXP','0'))||0)>=48?'Teen':'Baby'}, true));
    const myGuestbookBtn = $('myGuestbookBtn');
    if (myGuestbookBtn) myGuestbookBtn.addEventListener('click', async () => {
      if (!client || !currentUser) { notifyFriend('Sign in to see your pet’s guestbook. 💌'); return; }
      const {data,error}=await client.from('tambayan_pet_profiles')
        .select('user_id,pet_name,species,personality,outfit,accessory,room,allow_visitors')
        .eq('user_id',currentUser.id).maybeSingle();
      if(error||!data){notifyFriend('Could not open your guestbook right now.');return;}
      myProfile={...myProfile,...data};
      openFriendHome(data);
    });
    document.addEventListener('click', event => { const tab=event.target.closest('[data-view]'); if(tab && (tab.dataset.view==='friends' || tab.dataset.view==='visits')) loadFriendData(); });
    document.addEventListener('click',event=>{
      const place=event.target.closest('[data-visit-place]');
      if(place){event.preventDefault();openPetPlaza(place.dataset.visitPlace);}
    });
    initSupabase();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();