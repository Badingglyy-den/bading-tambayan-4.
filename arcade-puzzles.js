(() => {
  "use strict";
  const reward = (reason, amount = 8) => {
    if (typeof window.tambayanApplyLoungeReward === "function") {
      window.tambayanApplyLoungeReward("xp", amount, reason || "Arcade puzzle solved!");
    }
  };

// CHAOS ARCADE 25 — seven new interactive puzzle types.
const ca25 = {
  sudokuLevel:0, sudokuPuzzle:0,
  mineLevel:0, mine:null, mineFlags:false, mineOver:false,
  nonoLevel:0, nonoPattern:0,
  ladderLevel:0, ladderPath:[], ladderPuzzle:0,
  hanoiDisks:3, hanoiMoves:0, hanoiRods:[], hanoiSelected:-1,hanoiWon:false,
  logicPuzzle:0,logicSolved:false,chessPuzzle:0,chessSolved:false
};
const ca25ById=id=>document.getElementById(id);
const ca25Reward=(label,amount=12)=>reward(label,amount);
function ca25Shuffle(list){
 const out=[...list];
 for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
 return out;
}
let ca25SudokuSolution=[];
let ca25SudokuMask=[];
function ca25BuildSudoku(){
 const digits=ca25Shuffle([1,2,3,4,5,6]);
 const bandOrder=ca25Shuffle([0,1,2]);
 const rowOrder=bandOrder.flatMap(b=>ca25Shuffle([0,1]).map(r=>b*2+r));
 const stackOrder=ca25Shuffle([0,1]);
 const colOrder=stackOrder.flatMap(stack=>ca25Shuffle([0,1,2]).map(c=>stack*3+c));
 ca25SudokuSolution=rowOrder.map(r=>colOrder.map(c=>{
  const base=(r*3+Math.floor(r/2)+c)%6;
  return digits[base];
 }));
 const blanks=[10,14,18,22,26,30][Math.min(5,ca25.sudokuLevel)];
 ca25SudokuMask=ca25Shuffle(Array.from({length:36},(_,i)=>i)).slice(0,blanks).sort((a,b)=>a-b);
}
function ca25RenderSudoku(){
 ca25BuildSudoku();
 ca25ById("ca25SudokuMeta").textContent="SUDOKU · LEVEL "+(ca25.sudokuLevel+1)+" · "+ca25SudokuMask.length+" EMPTY · 6 × 6";
 ca25ById("ca25SudokuBoard").innerHTML=ca25SudokuSolution.flat().map((v,i)=>{
  const blank=ca25SudokuMask.includes(i);
  return blank?'<input class="ca25-sudoku-cell" type="number" min="1" max="6" step="1" inputmode="numeric" data-sudoku="'+i+'" aria-label="Row '+(Math.floor(i/6)+1)+' column '+(i%6+1)+'" autocomplete="off">':'<span class="ca25-sudoku-cell fixed" aria-label="Given '+v+'">'+v+'</span>';
 }).join("");
 ca25ById("ca25SudokuResult").textContent="Fill every empty cell. Each row, column, and 2 × 3 box must contain digits 1–6 exactly once.";
}
ca25ById("ca25SudokuCheck").onclick=()=>{
 const inputs=[...ca25ById("ca25SudokuBoard").querySelectorAll("[data-sudoku]")];
 let filled=true,correct=true,invalid=false;
 inputs.forEach(el=>{
  const raw=el.value.trim(),v=Number(raw),i=Number(el.dataset.sudoku);
  const valid=raw!==""&&Number.isInteger(v)&&v>=1&&v<=6;
  if(!valid)filled=false;
  const wrong=valid&&v!==ca25SudokuSolution[Math.floor(i/6)][i%6];
  el.classList.toggle("wrong",wrong||(!valid&&raw!==""));
  if(wrong||(!valid&&raw!=="")){correct=false;if(!Number.isInteger(v)||v<1||v>6)invalid=true;}
 });
 if(!filled){ca25ById("ca25SudokuResult").textContent="Complete every empty cell with a whole number from 1 to 6.";return;}
 if(correct){
  ca25.sudokuLevel++;
  ca25Reward("Sudoku puzzle solved!",16);
  ca25ById("ca25SudokuResult").textContent="Perfect grid! A fresh randomized puzzle is ready. +16 XP";
  ca25RenderSudoku();
 }else{
  ca25ById("ca25SudokuResult").textContent=invalid?"Use only whole numbers from 1 to 6.":"Not quite. Highlighted cells don't match the solution. Check the row, column, and 2 × 3 box.";
 }
};
ca25ById("ca25SudokuNext").onclick=()=>{
 ca25RenderSudoku();
 ca25ById("ca25SudokuResult").textContent="New randomized puzzle loaded. Take your time!";
};
ca25RenderSudoku();

function ca25MineNew(){
 const size=6+Math.min(2,Math.floor(ca25.mineLevel/2)),count=5+Math.min(8,ca25.mineLevel*2),total=size*size;
 const mines=new Set();while(mines.size<count)mines.add(Math.floor(Math.random()*total));
 ca25.mine={size,mines,revealed:new Set(),flags:new Set(),count};ca25.mineOver=false;ca25.mineFlags=false;
 ca25ById("ca25MineFlag").textContent="Flag mode: OFF";
 ca25ById("ca25MineMeta").textContent="FIELD "+(ca25.mineLevel+1)+" · "+size+" × "+size+" · "+count+" MINES";
 ca25ById("ca25MineResult").textContent="Reveal all "+(total-count)+" safe tiles.";
 ca25MineRender();
}
function ca25MineRender(){
 const m=ca25.mine;if(!m)return;
 ca25ById("ca25MineBoard").style.setProperty("--mine-size",m.size);
 ca25ById("ca25MineBoard").innerHTML=Array.from({length:m.size*m.size},(_,i)=>{
 const shown=m.revealed.has(i),flag=m.flags.has(i),mine=m.mines.has(i);
 let n=0;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(!x&&!y)continue;const r=Math.floor(i/m.size)+y,c=i%m.size+x;if(r>=0&&r<m.size&&c>=0&&c<m.size&&m.mines.has(r*m.size+c))n++;}
 return '<button class="ca25-mine-cell '+(shown?(mine?"mine":"revealed"):"")+'" data-mine="'+i+'" '+(shown||ca25.mineOver?"disabled":"")+'>'+(shown?(mine?"💣":n||""):(flag?"🚩":""))+'</button>';
 }).join("");
}
ca25ById("ca25MineBoard").onclick=e=>{
 const b=e.target.closest("[data-mine]");if(!b||ca25.mineOver)return;
 const i=Number(b.dataset.mine),m=ca25.mine;
 if(ca25.mineFlags){if(m.flags.has(i))m.flags.delete(i);else if(m.flags.size<m.count)m.flags.add(i);ca25MineRender();return;}
 if(m.flags.has(i)||m.revealed.has(i))return;
 if(m.mines.has(i)&&m.revealed.size===0){m.mines.delete(i);let safe=m.size*m.size-1;while(m.mines.has(safe)||safe===i)safe--;m.mines.add(safe);}
 if(m.mines.has(i)){ca25.mineOver=true;ca25ById("ca25MineResult").textContent="Boom! The field got you. Start a fresh field and try again.";m.mines.forEach(x=>m.revealed.add(x));ca25MineRender();return;}
 const reveal=(idx)=>{if(idx<0||idx>=m.size*m.size||m.revealed.has(idx)||m.mines.has(idx))return;m.revealed.add(idx);let n=0;const r=Math.floor(idx/m.size),c=idx%m.size;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const rr=r+y,cc=c+x;if(rr>=0&&rr<m.size&&cc>=0&&cc<m.size&&m.mines.has(rr*m.size+cc))n++;}if(n===0)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const rr=r+y,cc=c+x;if(rr>=0&&rr<m.size&&cc>=0&&cc<m.size)reveal(rr*m.size+cc);}};
 reveal(i);
 if(m.revealed.size===m.size*m.size-m.count){ca25.mineOver=true;ca25.mineLevel++;ca25Reward("Minesweeper field cleared!",18);ca25ById("ca25MineResult").textContent="Field cleared! Next round has more mines. 🎉";}
 else ca25ById("ca25MineResult").textContent=m.revealed.size+" / "+(m.size*m.size-m.count)+" safe tiles revealed.";
 ca25MineRender();
};
ca25ById("ca25MineFlag").onclick=()=>{ca25.mineFlags=!ca25.mineFlags;ca25ById("ca25MineFlag").textContent="Flag mode: "+(ca25.mineFlags?"ON":"OFF");};
ca25ById("ca25MineReset").onclick=ca25MineNew;

const ca25NonoPatterns=[
 ["00100","01110","11111","01110","00100"],
 ["10001","01010","00100","01010","10001"],
 ["11111","10001","10101","10001","11111"],
 ["00100","01110","11111","10101","10101"],
 ["0001000","0011100","0111110","1111111","0011100","0011100","0011100"],
 ["1000001","0100010","0010100","0001000","0010100","0100010","1000001"],
 ["001111100","011111110","111111111","111001111","111111111","011111110","001111100","000111000","000010000"]
];
function ca25Clue(line){const out=[];let n=0;for(const v of line){if(v==="1")n++;else if(n){out.push(n);n=0;}}if(n)out.push(n);return out.length?out.join(" "):"0";}
function ca25NonoRender(){
 const pat=ca25NonoPatterns[ca25.nonoPattern%ca25NonoPatterns.length],size=pat.length;
 const rows=pat.map(r=>ca25Clue(r.split("")));
 const cols=Array.from({length:size},(_,c)=>ca25Clue(pat.map(r=>r[c])));
 const board=ca25ById("ca25NonoBoard");
 ca25.nonoSolved=false;
 ca25ById("ca25NonoMeta").textContent="PUZZLE "+(ca25.nonoLevel+1)+" · "+size+" × "+size;
 ca25ById("ca25NonoClues").innerHTML="<div><b>ROW CLUES</b><br>"+rows.join("<br>")+"</div><div><b>COLUMN CLUES</b><br>"+cols.join(" · ")+"</div>";
 board.style.setProperty("--nono-size",String(size));
 board.style.setProperty("display","grid","important");
 board.style.setProperty("grid-template-columns","repeat("+size+", minmax(0, 1fr))","important");
 board.style.setProperty("grid-template-rows","repeat("+size+", minmax(0, 1fr))","important");
 board.style.setProperty("grid-auto-flow","row","important");
 board.style.setProperty("width","min(100%, 360px)","important");
 board.style.setProperty("aspect-ratio","1 / 1","important");
 board.style.setProperty("height","auto","important");
 board.innerHTML=pat.join("").split("").map((_,i)=>'<button type="button" class="ca25-nono-cell" data-nono="'+i+'" data-state="empty" aria-label="Row '+(Math.floor(i/size)+1)+', column '+(i%size+1)+', empty"></button>').join("");
 // Use delegated input handling so taps keep working even if the board is re-rendered.
 board.onclick=(event)=>{
  const tile=event.target.closest("[data-nono]");
  if(!tile||!board.contains(tile)||ca25.nonoSolved)return;
  const state=tile.dataset.state||"empty";
  const next=state==="empty"?"filled":state==="filled"?"marked":"empty";
  tile.dataset.state=next;
  const index=Number(tile.dataset.nono);
  const rowIndex=Math.floor(index/size),colIndex=index%size;
  const isPicturePixel=pat[rowIndex][colIndex]==="1";
  tile.classList.toggle("filled",next==="filled");
  tile.classList.toggle("marked-empty",next==="marked");
  tile.classList.toggle("nono-correct-pixel",next==="filled"&&isPicturePixel);
  tile.classList.toggle("nono-wrong-pixel",next==="filled"&&!isPicturePixel);
  tile.style.removeProperty("--nono-pixel-color");
  tile.style.removeProperty("background-color");
  if(next==="filled"&&isPicturePixel){
   const palette=["#ff8fb1","#f36f9d","#d95791","#b94caa","#9257c7","#6c68d8","#5688dc","#55a9c9","#55b99d"];
   const pixelColor=palette[rowIndex%palette.length];
   tile.style.setProperty("--nono-pixel-color",pixelColor);
   tile.style.setProperty("background-color",pixelColor,"important");
  }else if(next==="filled"){
   tile.style.setProperty("background-color","#e7a0a0","important");
  }else if(next==="marked"){
   tile.style.setProperty("background-color","#fff","important");
  }
  tile.textContent=next==="marked"?"×":"";
  const row=rowIndex+1,col=colIndex+1;
  tile.setAttribute("aria-label","Row "+row+", column "+col+", "+(next==="marked"?"marked empty":next==="filled"?(isPicturePixel?"correct picture pixel":"filled, check this pixel"):"empty"));
  ca25ById("ca25NonoResult").textContent=next==="filled"?(isPicturePixel?"✨ Picture pixel revealed! Keep going to uncover the image.":"Not part of the picture — try another square or change this one."): "Tile updated: "+(next==="marked"?"marked empty.":"cleared.");
 };
ca25ById("ca25NonoCheck").onclick=()=>{
 if(ca25.nonoSolved)return;
 const pat=ca25NonoPatterns[ca25.nonoPattern%ca25NonoPatterns.length],size=pat.length;
 const cells=[...ca25ById("ca25NonoBoard").querySelectorAll("[data-nono]")];
 const ok=cells.length===size*size&&cells.every((b,i)=>b.classList.contains("filled")===(pat[Math.floor(i/size)][i%size]==="1"));
 if(ok){
  ca25.nonoSolved=true;
  cells.forEach((b,i)=>{
   b.disabled=true;
   const r=Math.floor(i/size),c=i%size;
   if(pat[r][c]==="1"){
    const palette=["#ff8fb1","#f36f9d","#d95791","#b94caa","#9257c7","#6c68d8","#5688dc","#55a9c9","#55b99d"];
    b.classList.add("revealed-pixel","nono-correct-pixel");
    b.style.setProperty("--nono-pixel-color",palette[r%palette.length]);
   }else{
    b.classList.remove("filled","marked-empty","nono-wrong-pixel");
    b.classList.add("revealed-empty-pixel");
    b.textContent="";
   }
  });
  ca25Reward("Nonogram solved!",16);
  ca25ById("ca25NonoResult").textContent="✨ Picture complete! You revealed the pixel art. Press Next puzzle when you're ready.";
  ca25ById("ca25NonoCheck").disabled=true;
 }else{
  ca25ById("ca25NonoResult").textContent="Not quite yet! Some filled squares don't match the picture. Recheck the row and column clues.";
 }
};
ca25ById("ca25NonoNext").onclick=()=>{ca25.nonoLevel++;ca25.nonoPattern++;ca25NonoRender();};

const ca25Ladders=[
 {start:"COLD",target:"WARM",path:["COLD","CORD","CARD","WARD","WARM"]},
 {start:"LEAD",target:"GOLD",path:["LEAD","LOAD","GOAD","GOLD"]},
 {start:"EAST",target:"WEST",path:["EAST","PAST","POST","WEST"]},
 {start:"HEAD",target:"TAIL",path:["HEAD","HEAL","TEAL","TELL","TALL","TAIL"]}
];
function ca25LadderRender(){
 const p=ca25Ladders[ca25.ladderPuzzle%ca25Ladders.length];
 ca25ById("ca25LadderStart").textContent=p.start;ca25ById("ca25LadderTarget").textContent=p.target;
 ca25ById("ca25LadderMeta").textContent=(p.path.length-1)+" MOVES · CHANGE ONE LETTER";
 ca25.ladderPath=[p.start];ca25LadderDraw();ca25ById("ca25LadderResult").textContent="Build a valid chain. Allowed words must lead to the target.";
}
function ca25LadderDraw(){ca25ById("ca25LadderPath").innerHTML=ca25.ladderPath.map((w,i)=>'<span>'+w+'</span>'+(i<ca25.ladderPath.length-1?"<b>→</b>":"")).join("");}
ca25ById("ca25LadderAdd").onclick=()=>{
 const p=ca25Ladders[ca25.ladderPuzzle%ca25Ladders.length],word=ca25ById("ca25LadderInput").value.trim().toUpperCase(),last=ca25.ladderPath.at(-1);
 if(!/^[A-Z]{4}$/.test(word)){ca25ById("ca25LadderResult").textContent="Enter a four-letter word.";return;}
 if(ca25.ladderPath.includes(word)){ca25ById("ca25LadderResult").textContent="You already used that word.";return;}
 const valid=p.path.includes(word),diff=[...word].filter((c,i)=>c!==last[i]).length;
 if(!valid||diff!==1){ca25ById("ca25LadderResult").textContent="That isn't a valid one-letter step in this ladder.";return;}
 const expected=p.path[ca25.ladderPath.length];
 if(word!==expected){ca25ById("ca25LadderResult").textContent="Valid word, but it blocks the shortest route. Try another step.";return;}
 ca25.ladderPath.push(word);ca25ById("ca25LadderInput").value="";ca25LadderDraw();
 if(word===p.target){ca25.ladderLevel++;ca25Reward("Word Ladder solved!",16);ca25ById("ca25LadderResult").textContent="Perfect ladder! You reached the target in the shortest path. 🪜";}
 else ca25ById("ca25LadderResult").textContent="Good step. Keep going.";
};
ca25ById("ca25LadderUndo").onclick=()=>{if(ca25.ladderPath.length>1){ca25.ladderPath.pop();ca25LadderDraw();ca25ById("ca25LadderResult").textContent="Last step removed."; }};
ca25ById("ca25LadderNext").onclick=()=>{ca25.ladderPuzzle++;ca25LadderRender();};

function ca25HanoiReset(){
 ca25.hanoiMoves=0;ca25.hanoiSelected=-1;ca25.hanoiWon=false;ca25.hanoiRods=[[...Array.from({length:ca25.hanoiDisks},(_,i)=>ca25.hanoiDisks-i)],[],[]];
 ca25ById("ca25HanoiMeta").textContent=ca25.hanoiDisks+" DISKS · MINIMUM "+(2**ca25.hanoiDisks-1)+" MOVES";
 ca25ById("ca25HanoiResult").textContent="Select the source rod, then the destination rod.";ca25HanoiDraw();
}
function ca25HanoiDraw(){
 ca25ById("ca25HanoiRods").innerHTML=ca25.hanoiRods.map((rod,i)=>'<button class="ca25-hanoi-rod '+(ca25.hanoiSelected===i?"selected":"")+'" data-rod="'+i+'"><span class="ca25-hanoi-stack">'+rod.map(d=>'<i style="--disk:'+d+'">'+d+'</i>').join("")+'</span><b>'+(["A","B","C"][i])+'</b></button>').join("");
}
ca25ById("ca25HanoiRods").onclick=e=>{
 const b=e.target.closest("[data-rod]");if(!b||ca25.hanoiWon)return;const to=Number(b.dataset.rod);
 if(ca25.hanoiSelected<0){if(!ca25.hanoiRods[to].length)return;ca25.hanoiSelected=to;ca25HanoiDraw();return;}
 const from=ca25.hanoiSelected;ca25.hanoiSelected=-1;
 if(from!==to){const disk=ca25.hanoiRods[from][ca25.hanoiRods[from].length-1],top=ca25.hanoiRods[to][ca25.hanoiRods[to].length-1];if(top&&top<disk){ca25ById("ca25HanoiResult").textContent="Illegal move! A larger disk cannot sit on a smaller one.";ca25HanoiDraw();return;}ca25.hanoiRods[to].push(ca25.hanoiRods[from].pop());ca25.hanoiMoves++;}
 ca25HanoiDraw();
 if(ca25.hanoiRods[2].length===ca25.hanoiDisks){ca25.hanoiWon=true;ca25Reward("Tower of Hanoi completed!",20);ca25ById("ca25HanoiResult").textContent="Tower complete in "+ca25.hanoiMoves+" moves. Minimum: "+(2**ca25.hanoiDisks-1)+".";}
 else ca25ById("ca25HanoiResult").textContent="Moves: "+ca25.hanoiMoves+" · Select another source rod.";
};
ca25ById("ca25HanoiReset").onclick=ca25HanoiReset;
ca25ById("ca25HanoiNext").onclick=()=>{ca25.hanoiDisks=Math.min(7,ca25.hanoiDisks+1);ca25HanoiReset();};

const ca25LogicCases=[
 {people:["Ava","Ben","Cara"],places:["Red","Green","Blue"],clues:["Ben is assigned to the Blue room.","Cara is not in the Red room.","Each person has a different room."],answer:["Red","Blue","Green"]},
 {people:["Eli","Mia","Noah"],places:["Garden","Library","Studio"],clues:["Mia is in the Garden.","Eli is not in the Garden.","Noah is not in the Studio."],answer:["Studio","Garden","Library"]},
 {people:["Iris","Leo","Nia"],places:["North","East","West"],clues:["Leo is assigned to the West room.","Iris is not in the North room.","Nia is not in the West room."],answer:["East","West","North"]},
 {people:["Kai","Luz","Milo"],places:["Café","Gallery","Theatre"],clues:["Luz is in the Gallery.","Kai is not in the Theatre.","Milo is not in the Gallery."],answer:["Café","Gallery","Theatre"]},
 {people:["Amy","Ben","Cole","Dana"],places:["Bakery","Bank","Cinema","Park"],clues:["Ben is at the Park.","Cole is not at the Bank or Park.","Amy is not at the Bakery.","Dana is not at the Bank or Bakery."],answer:["Bank","Park","Bakery","Cinema"]}
];
function ca25LogicRender(){
 ca25.logicSolved=false;
 const p=ca25LogicCases[ca25.logicPuzzle%ca25LogicCases.length];
 ca25ById("ca25LogicMeta").textContent="CASE "+(ca25.logicPuzzle+1)+" · "+p.people.length+" PEOPLE";
 ca25ById("ca25LogicClues").innerHTML=p.clues.map((x,i)=>'<span>'+(i+1)+'. '+x+'</span>').join("");
 ca25ById("ca25LogicRows").innerHTML=p.people.map((name,i)=>'<label>'+name+'<select data-logic="'+i+'"><option value="">Choose a place</option>'+p.places.map(place=>'<option>'+place+'</option>').join("")+'</select></label>').join("");
 ca25ById("ca25LogicResult").textContent="Use each place exactly once.";
}
ca25ById("ca25LogicCheck").onclick=()=>{
 if(ca25.logicSolved)return;
 const p=ca25LogicCases[ca25.logicPuzzle%ca25LogicCases.length],vals=[...document.querySelectorAll("[data-logic]")].map(x=>x.value);
 if(vals.some(x=>!x)){ca25ById("ca25LogicResult").textContent="Assign a place to everyone first.";return;}
 if(new Set(vals).size!==vals.length){ca25ById("ca25LogicResult").textContent="Each place can only be used once.";return;}
 if(vals.every((x,i)=>x===p.answer[i])){ca25.logicSolved=true;ca25Reward("Logic Grid case solved!",20);ca25ById("ca25LogicResult").textContent="Case solved! Every clue checks out. 🗂️";}
 else ca25ById("ca25LogicResult").textContent="Not quite. Re-read every clue and check the exclusions.";
};
ca25ById("ca25LogicNext").onclick=()=>{ca25.logicPuzzle++;ca25LogicRender();};

const ca25ChessCases=[
 {title:"TACTIC 1 · MATE IN ONE",pieces:[["♔",2,5],["♕",2,6],["♚",0,7]],options:["Qg7#","Qf7+","Qh6+"],answer:"Qg7#",explain:"Qg7 is protected by the white king and covers the black king's escape squares."},
 {title:"TACTIC 2 · FORK",pieces:[["♔",7,4],["♘",4,4],["♚",1,7],["♛",1,3]],options:["Nf6+","Nh5","Nc6"],answer:"Nf6+",explain:"Nf6+ checks the king while attacking the queen on d7 in this tactical setup."},
 {title:"TACTIC 3 · MATE IN ONE",pieces:[["♔",2,5],["♕",3,6],["♚",0,7]],options:["Qg7#","Qg6","Qf5"],answer:"Qg7#",explain:"Qg7 is protected by the king and controls the black king's escape squares."},
 {title:"TACTIC 4 · WIN THE QUEEN",pieces:[["♔",7,4],["♗",4,2],["♚",0,7],["♛",1,5]],options:["Bd5","Be6","Bb3"],answer:"Bd5",explain:"Bd5 attacks the queen on f7 along the diagonal. Win material before launching an attack."}
];
function ca25ChessRender(){
 ca25.chessSolved=false;
 const p=ca25ChessCases[ca25.chessPuzzle%ca25ChessCases.length];
 ca25ById("ca25ChessMeta").textContent=p.title;
 const cells=Array.from({length:64},(_,i)=>{const r=Math.floor(i/8),c=i%8,piece=p.pieces.find(x=>x[1]===r&&x[2]===c);return '<span class="ca25-chess-square '+((r+c)%2?"dark":"light")+'">'+(piece?piece[0]:"")+'</span>';});
 ca25ById("ca25ChessBoard").innerHTML=cells.join("");
 ca25ById("ca25ChessOptions").innerHTML=p.options.map(move=>'<button class="choice-btn" data-chess="'+move+'">'+move+'</button>').join("");
 ca25ById("ca25ChessResult").textContent="White to move. Choose the forcing continuation.";
}
ca25ById("ca25ChessOptions").onclick=e=>{
 const b=e.target.closest("[data-chess]");if(!b||ca25.chessSolved)return;
 const p=ca25ChessCases[ca25.chessPuzzle%ca25ChessCases.length];
 if(b.dataset.chess===p.answer){ca25.chessSolved=true;ca25Reward("Chess tactic solved!",22);ca25ById("ca25ChessResult").textContent="Correct! "+p.explain;}
 else ca25ById("ca25ChessResult").textContent="That move misses the tactic. Look for check, capture, or threat.";
};
ca25ById("ca25ChessNext").onclick=()=>{ca25.chessPuzzle++;ca25ChessRender();};

// Arrange every game in a visible difficulty climb.
function ca25OrganizeArcade(){
 const grid=document.querySelector(".game-grid");if(!grid)return;
 const tiers=[
  {name:"01 · STARTER",desc:"Learn the controls and warm up",games:[
   "Guess the Number","Would You Rather","Truth or Dare-ish","Coin of Fate","Rock, Paper, Scissors","Color Reaction Test"
  ]},
  {name:"02 · WARM-UP",desc:"Build speed, recall, and word skills",games:[
   "Memory Match","Math Quest","Word Lab","Emoji Cipher","Higher or Lower: Number Hunt"
  ]},
  {name:"03 · INTERMEDIATE",desc:"Use clues, focus, and careful reasoning",games:[
   "Color Memory","Riddle Room: Case Files","Odd One Out: Think Sideways","Spot the Difference","Sudoku"
  ]},
  {name:"04 · ADVANCED",desc:"Multi-step deduction and pattern solving",games:[
   "Pattern Panic: Sequence Lab","Emoji Detective · Casebook","Code Breaker: Crack the Vault","Minesweeper","Nonogram"
  ]},
  {name:"05 · EXPERT",desc:"Plan several moves ahead",games:[
   "Word Ladder","Tower of Hanoi","Logic Grid Mystery","Chess Tactics","Arcade Championships"
  ]}
 ];
 const cards=[...grid.querySelectorAll(":scope > article.game-card")];
 const byTitle=new Map(cards.map(card=>[
  card.querySelector("h3")?.childNodes[0]?.textContent.trim() || card.querySelector("h3")?.textContent.trim(),
  card
 ]));
 const frag=document.createDocumentFragment();
 const assigned=new Set();
 tiers.forEach((tier,index)=>{
  const heading=document.createElement("div");
  heading.className="ca25-tier-heading";
  heading.dataset.tier=String(index+1);
  heading.innerHTML="<div><span>"+tier.name+"</span><small>"+tier.desc+"</small></div>";
  frag.appendChild(heading);
  tier.games.forEach(title=>{
   const card=byTitle.get(title);
   if(!card)return;
   assigned.add(card);
   card.dataset.difficulty=String(index+1);
   const tag=document.createElement("span");
   tag.className="ca25-difficulty-tag";
   tag.textContent=tier.name.split(" · ")[1];
   const h=card.querySelector("h3");
   if(h&&!h.querySelector(".ca25-difficulty-tag"))h.appendChild(tag);
   frag.appendChild(card);
  });
 });
 cards.forEach(card=>{
  if(assigned.has(card))return;
  card.dataset.difficulty="5";
  const h=card.querySelector("h3");
  if(h&&!h.querySelector(".ca25-difficulty-tag")){
   const tag=document.createElement("span");
   tag.className="ca25-difficulty-tag";
   tag.textContent="EXPERT";
   h.appendChild(tag);
  }
  frag.appendChild(card);
 });
 grid.replaceChildren(frag);
}

function ca25AddFilters(){
 const grid=document.querySelector(".game-grid");
 if(!grid||grid.parentElement.querySelector(".ca25-toolbar"))return;
 const toolbar=document.createElement("div");
 toolbar.className="ca25-toolbar";
 toolbar.innerHTML='<label class="ca25-search-label"><span>Find a game</span><input type="search" id="ca25GameSearch" placeholder="Search puzzles, memory, words…" autocomplete="off"></label><label class="ca25-filter-label"><span>Difficulty</span><select id="ca25GameDifficulty"><option value="all">All levels</option><option value="1">Starter</option><option value="2">Warm-up</option><option value="3">Intermediate</option><option value="4">Advanced</option><option value="5">Expert</option></select></label><output class="ca25-game-count" id="ca25GameCount" aria-live="polite">Showing 25 games</output>';
 grid.parentElement.insertBefore(toolbar,grid);
 const search=toolbar.querySelector("#ca25GameSearch"),select=toolbar.querySelector("#ca25GameDifficulty"),count=toolbar.querySelector("#ca25GameCount");
 const headings=[...grid.querySelectorAll(":scope > .ca25-tier-heading")],cards=[...grid.querySelectorAll(":scope > article.game-card")];
 function apply(){
  const query=search.value.trim().toLowerCase(),tier=select.value;let visible=0;
  cards.forEach(card=>{const matchesText=!query||card.textContent.toLowerCase().includes(query),matchesTier=tier==="all"||card.dataset.difficulty===tier;card.hidden=!(matchesText&&matchesTier);if(!card.hidden)visible++;});
  headings.forEach(heading=>{heading.hidden=!cards.some(card=>card.dataset.difficulty===heading.dataset.tier&&!card.hidden);});
  count.textContent="Showing "+visible+" of "+cards.length+" games";
 }
 search.addEventListener("input",apply);select.addEventListener("change",apply);apply();
}
// Initialize each game independently so one broken board cannot disable the rest.
function ca25SafeInit(label, init){
 try{init();}
 catch(error){console.error("[Chaos Arcade] "+label+" failed to initialize:",error);}
}
ca25SafeInit("Sudoku",ca25RenderSudoku);
ca25SafeInit("Minesweeper",ca25MineNew);
ca25SafeInit("Nonogram",ca25NonoRender);
ca25SafeInit("Word Ladder",ca25LadderRender);
ca25SafeInit("Tower of Hanoi",ca25HanoiReset);
ca25SafeInit("Logic Grid Mystery",ca25LogicRender);
ca25SafeInit("Chess Tactics",ca25ChessRender);
ca25SafeInit("game organization",ca25OrganizeArcade);
ca25SafeInit("game filters",ca25AddFilters);



})();
