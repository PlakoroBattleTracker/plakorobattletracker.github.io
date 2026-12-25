/* Printed PlakoroDB effects, checked December 24, 2026. No network needed. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const runtime=process.env.PLAKORO_RUNTIME_DIR||__dirname;
const cards=[
 {
  "code": "EBW01-045",
  "name": "Gyro Ball",
  "owner": "Onix",
  "type": "steel",
  "energy": [
   "steel",
   "normal",
   "normal"
  ],
  "baseDamage": 20,
  "effect": "",
  "outcomes": [
   {
    "text": "Your opponent also rolls their Charakoro. On {hs}{do}, this attack does 60 more damage.",
    "orientations": [
     "standing",
     "back",
     "left",
     "right"
    ]
   }
  ],
  "image": "cards/wazacards/EB01/01-005_onix/EBW01-045.png"
 },
 {
  "code": "ESW01-006",
  "name": "Sleep Powder",
  "owner": "Ivysaur",
  "type": "grass",
  "energy": [
   "grass",
   "grass",
   "grass",
   "grass"
  ],
  "baseDamage": 20,
  "effect": "",
  "outcomes": [
   {
    "text": "On the opponent's next turn, if the Charakoro rolls {do}{s1}{s2}, that attack fails.",
    "orientations": [
     "standing",
     "left",
     "right"
    ]
   }
  ],
  "image": "cards/wazacards/ES/01-001_venusaur/ESW01-006.png"
 },
 {
  "code": "ESW02-006",
  "name": "Cinder Cloud",
  "owner": "Charmeleon",
  "type": "fire",
  "energy": [
   "fire",
   "fire",
   "fire",
   "fire"
  ],
  "baseDamage": 30,
  "effect": "",
  "outcomes": [
   {
    "text": "On the opponent's next turn, if the Charakoro rolls {hs}{do}, that attack fails.",
    "orientations": [
     "standing",
     "left",
     "right"
    ]
   }
  ],
  "image": "cards/wazacards/ES/02-001_charizard/ESW02-006.png"
 },
 {
  "code": "STW10-002",
  "name": "Fluffy Flight",
  "owner": "Altaria",
  "type": "flying",
  "energy": [
   "flying",
   "flying"
  ],
  "baseDamage": 20,
  "effect": "",
  "outcomes": [
   {
    "text": "On the opponent's next turn, if the Charakoro rolls {s1}{s2}, prevent all damage from attacks done to this Pokémon. (Any other effects of attacks still happen.)",
    "orientations": [
     "standing",
     "left",
     "right"
    ]
   }
  ],
  "image": "cards/wazacards/ST/10-001_altaria/STW10-002.png"
 },
 {
  "code": "PRW03-2-08",
  "name": "Sleepy Song",
  "owner": "Altaria",
  "type": "flying",
  "energy": [
   "flying",
   "flying",
   "flying"
  ],
  "baseDamage": 20,
  "effect": "",
  "outcomes": [
   {
    "text": "On the opponent's next turn, if the Charakoro rolls {do}{s1}{s2}, that attack fails.",
    "orientations": [
     "standing",
     "back"
    ]
   }
  ],
  "image": "cards/wazacards/ST/10-001_altaria/PRW03-2-08.png"
 }
];
function boot(saved=new Map()){
 const listeners={},stage={style:{},innerHTML:'',addEventListener:(name,fn)=>listeners[name]=fn,appendChild(){}},announcement={textContent:''};
 const context=vm.createContext({console,window:{innerWidth:960,innerHeight:540,matchMedia:()=>({matches:false}),addEventListener(){}},
  document:{getElementById:id=>({stage,announcement})[id]||null,documentElement:{},createElement:()=>({remove(){}})},
  getComputedStyle:()=>({getPropertyValue:()=>0}),setTimeout(){},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},ChronicleSync:{maybeApply(){},start(){}}});
 const run=code=>vm.runInContext(code,context),json=code=>JSON.parse(run('JSON.stringify('+code+')'));
 for(const f of ['data.js','plakorodb-source.js','domain.js','engine.js','league.js'])run(fs.readFileSync(path.join(runtime,f),'utf8'));
 run(`const PlakoroUpdates={create:()=>({catalog:PLAKORO_BUNDLE,asset(){},maybeApply(){},start(){}})};`);
 run(fs.readFileSync(path.join(runtime,'app.js'),'utf8'));
 run(`const printedCards=${JSON.stringify(cards)};ALL_MOVES.splice(0,ALL_MOVES.length,...ALL_MOVES.filter(m=>!printedCards.some(c=>c.code===m.code)),...printedCards);
 const cinder=printedCards.find(m=>m.name==='Cinder Cloud');
 const basic={code:'TEST-BASIC',name:'Test attack',image:'test/basic.png',type:'normal',energy:[],baseDamage:30,effect:'',outcomes:[{orientations:['standing','left','right'],text:'This attack does 20 more damage.'},{orientations:['back'],text:'This Pokemon heals 10 HP.'}]};
 function fixture(format='single',source=cinder){
  chronicleMode=false;battleFormat=format;mode='battle';ui.modal=null;
  const n=isLeagueFormat(format)?12:formatDefinition(format).units.length;
  const moves=[source,basic,{...basic,code:'TEST-OTHER',name:'Other attack',image:'test/other.png'},printedCards.find(m=>m.name==='Gyro Ball')];
  players=Array.from({length:n},()=>({pokemon:'Pikachu',moves:DATA.pokemon.Pikachu.moves.slice(0,4),evolutionLoadouts:[]}));
  if(isLeagueFormat(format)){const count=leagueTeamSize();leagueSetup={phase:'ready',selected:{a:Array.from({length:count},(_,i)=>i),b:Array.from({length:count},(_,i)=>6+i)},locked:{a:true,b:true}};battle=newLeagueBattle();}
  else battle=makeBattleState(players.map((p,i)=>freshFighter(p,i)),format,false);
  for(const f of battle.fighters){f.hp=f.maxHp=500;f.moves=[...moves];f.loadouts[0].moves=f.moves;}
  startControllerTurn(battle.fighters[0].controller);activate(0);battle.targetIndex=legalTargets()[0];
 }
 function activate(i){if(battle.phase==='chooseAttacker'){battle.turnIndex=i;battle.phase='turn';}battle.targetIndex=legalTargets()[0];}
 function cast(){selectAttack(0);chooseOutcome(0);}
 `);
 const click=(action,value)=>listeners.click({target:{closest:()=>({disabled:false,dataset:{action,...(value===undefined?{}:{value:String(value)})}})}});
 return {run,json,click,saved,stage,announcement};
}
let b=boot();
// Successful Cinder Cloud arms the opponent's next turn, never an immediate roll.
b.run('fixture();selectAttack(0)');assert(!b.run('needsTurnCharakoroRoll()'));assert(!b.stage.innerHTML.includes('Next-turn Charakoro check'));
b.run('chooseOutcome(0)');assert.equal(b.run('battle.activeController'),'b');assert.deepEqual(b.json('battle.charakoroEffects[0].orientations'),['handstand','down']);
b.run('selectAttack(1)');assert(b.run('needsTurnCharakoroRoll()'));assert.match(b.stage.innerHTML,/Trainer B.*what did your Charakoro roll/);assert.match(b.stage.innerHTML,/final result after any allowed rerolls/);
assert.equal((b.stage.innerHTML.match(/data-action="turn-charakoro"/g)||[]).length,6);
b.run('chooseOutcome(-1);chooseOutcome(0)');assert.equal(b.run('battle.fighters[0].hp'),500,'outcome shortcuts cannot bypass the question');
b.click('turn-charakoro','invalid');assert(b.run('needsTurnCharakoroRoll()'));
b.click('turn-charakoro','handstand');assert.equal(b.run('battle.activeController'),'a');assert.equal(b.run('battle.fighters[0].hp'),500);assert(b.run('battle.fighters[1].lastMoveFailed'));assert.equal(b.run('battle.charakoroEffects.length'),0);assert.match(b.run('battle.log[0]'),/Cinder Cloud — attack failed.*Charakoro: Handstand/);assert.match(b.announcement.textContent,/Cinder Cloud/);
for(const orientation of ['standing','handstand','back','down','left','right']){
 b=boot();b.run('fixture();cast();selectAttack(1)');b.click('turn-charakoro',orientation);
 const fails=['handstand','down'].includes(orientation);
 if(!fails){assert.equal(b.run('battle.phase'),'resolve');assert.equal(b.run('needsTurnCharakoroRoll()'),false);b.run("chooseOutcome("+(['standing','left','right'].includes(orientation)?0:1)+")");}
 assert.equal(b.run('battle.fighters[0].hp'),fails?500:orientation==='back'?470:450,orientation);
 assert.equal(b.run('battle.fighters[1].lastMoveFailed'),fails);assert.equal(b.run('battle.charakoroEffects.length'),0);
}
// Failed or untriggered source attacks do not arm the condition.
for(const action of ['chooseOutcome(-1)','commitOutcome(true)']){b=boot();b.run('fixture();selectAttack(0);'+action);assert.equal(b.run('battle.charakoroEffects.length'),0);b.run('selectAttack(1)');assert(!b.run('needsTurnCharakoroRoll()'));}
// Correct outcome filtering, cancellation, reload, undo and rematch.
b=boot();b.run('fixture();cast();selectAttack(1)');b.click('cancel-attack');assert.equal(b.run('battle.charakoroEffects.length'),1);b.run('selectAttack(1)');
let resumed=boot(new Map(b.saved));assert(resumed.run('needsTurnCharakoroRoll()'));resumed.click('turn-charakoro','back');resumed.run('chooseOutcome(0)');assert.equal(resumed.run('battle.phase'),'resolve','wrong Character Die effect rejected');
resumed=boot(new Map(resumed.saved));assert.equal(resumed.run('battle.charakoroRoll'),'back');resumed.run('chooseOutcome(1);undoBattle();selectAttack(1)');assert(resumed.run('needsTurnCharakoroRoll()'));resumed.click('turn-charakoro','down');resumed.run('undoBattle();rematchBattle()');assert.equal(resumed.run('battle.charakoroEffects.length'),0);
// Fixed and unavailable Charakoro; Energy Shortage still ends the affected turn.
b=boot();b.run('fixture();cast();battle.fighters[1].fixedOrientation="down";selectAttack(1)');b.click('turn-charakoro','standing');assert(b.run('needsTurnCharakoroRoll()'));b.click('turn-charakoro','down');assert(b.run('battle.fighters[1].lastMoveFailed'));
b=boot();b.run('fixture();cast();battle.fighters[1].charBlocked=true;selectAttack(1)');assert.match(b.stage.innerHTML,/No Charakoro roll/);b.click('turn-charakoro','down');assert(b.run('needsTurnCharakoroRoll()'));b.click('turn-charakoro','blocked');b.run('chooseOutcome(0)');assert.equal(b.run('battle.phase'),'resolve');b.run('chooseOutcome(-1)');assert.equal(b.run('battle.fighters[0].hp'),470);
b=boot();b.run('fixture();cast();selectAttack(1)');b.click('fail');assert.equal(b.run('battle.charakoroEffects.length'),0);assert.match(b.run('battle.log[0]'),/Energy Shortage/);
// The next trainer's turn, even if a different Pokémon attacks or switches in.
for(const format of ['double','league-single','league-double']){
 b=boot();b.run(`fixture('${format}');cast();activate(availableAttackers().at(-1));`);
 if(format.startsWith('league'))b.run('beginLeagueSwitch();chooseLeagueSwitch(leagueBench("b")[0]);resolveLeagueSwitch("standing")');
 b.run('selectAttack(1)');assert(b.run('needsTurnCharakoroRoll()'),format);b.click('turn-charakoro','down');assert.equal(b.run('battle.fighters[0].hp'),500,format);assert.equal(b.run('battle.charakoroEffects.length'),0);
}
b=boot();b.run('fixture("league-single");cast();beginLeagueSwitch();chooseLeagueSwitch(leagueBench("b")[0]);resolveLeagueSwitch("back")');assert.equal(b.run('battle.charakoroEffects.length'),0,'SWITCH without an attack consumes the affected turn');
b=boot();b.run('fixture();battle.fighters[1].skipTurns=1;cast()');assert.equal(b.run('battle.charakoroEffects.length'),0,'a skipped turn consumes the effect');
b=boot();b.run('fixture("team");battle.targetIndex=3;cast();activate(1);selectAttack(1)');assert(!b.run('needsTurnCharakoroRoll()'),'unrelated trainer is not affected');b.run('chooseOutcome(-1);activate(2);selectAttack(1);chooseOutcome(-1);activate(3);selectAttack(1)');assert(b.run('needsTurnCharakoroRoll()'),'intervening turns do not expire the effect');
// Each repeated attack checks its own roll, and the condition lasts the full turn.
b=boot();b.run('fixture();cast();startControllerTurn("b")');assert.equal(b.run('battle.charakoroEffects.length'),1,'resuming the same turn retains the condition');b.run('battle.turnNumber++;startControllerTurn("b");selectAttack(1)');assert(!b.run('needsTurnCharakoroRoll()'),'an extra turn does not inherit the previous turn’s condition');
// Also exercise the published Evolution Die integration when installed.
if(b.run('typeof isEvolutionMove==="function"')){
 b=boot();b.run(`fixture();cast();battle.fighters[1].moves[1]={...basic,name:'Evolution Chance!',evokoroFaces:['evolution','evolution','evolution','evolution','fail','fail'],outcomes:[{orientations:['standing'],text:'Take 1 more turn. (Even if the evolution fails.)'}]};selectAttack(1)`);
 b.click('turn-charakoro','standing');b.run('chooseOutcome(0)');assert.equal(b.run('battle.pending.questions[0].kind'),'evokoro');b.run('answerQuestion("fail")');assert.equal(b.run('battle.activeController'),'b');assert.equal(b.run('battle.turnNumber'),2);assert.equal(b.run('battle.charakoroEffects.length'),0);b.run('selectAttack(2)');assert(!b.run('needsTurnCharakoroRoll()'));
}
b=boot();b.run('fixture();cast();battle.fighters[1].moves[1]={...basic,effect:"You may use this move up to twice during your turn."};selectAttack(1)');b.click('turn-charakoro','standing');b.run('chooseOutcome(0)');assert.equal(b.run('battle.phase'),'repeatChoice');assert.equal(b.run('battle.charakoroEffects.length'),1);b.click('repeat-yes');assert(b.run('needsTurnCharakoroRoll()'));b.click('turn-charakoro','down');assert.equal(b.run('battle.fighters[0].hp'),450);assert.equal(b.run('battle.charakoroEffects.length'),0);
// Other printed cards use their own trigger positions.
for(const name of ['Sleep Powder','Sleepy Song']){b=boot();b.run(`fixture('single',printedCards.find(m=>m.name===${JSON.stringify(name)}));cast();selectAttack(1)`);assert.deepEqual(b.json('battle.charakoroEffects[0].orientations'),['down','left','right']);b.click('turn-charakoro','left');assert.equal(b.run('battle.fighters[0].hp'),500);}
b=boot();b.run(`fixture('single',printedCards.find(m=>m.name==='Fluffy Flight'));cast();battle.fighters[1].hp=300;battle.fighters[1].moves[1]={...basic,outcomes:[{orientations:['left'],text:'This Pokemon heals 10 HP. On your next turn, increase the number of enekoro you roll by 1.'}]};selectAttack(1)`);b.click('turn-charakoro','left');b.run('chooseOutcome(0)');assert.equal(b.run('battle.fighters[0].hp'),500,'Fluffy Flight prevents damage');assert.equal(b.run('battle.fighters[1].hp'),310,'other effects still happen');assert.equal(b.run('battle.fighters[1].energyMod'),1);
b=boot();b.run(`fixture('double',printedCards.find(m=>m.name==='Fluffy Flight'));cast();activate(2);battle.targetIndex=1;selectAttack(1)`);assert(!b.run('needsTurnCharakoroRoll()'),'shield only protects the Pokémon that used it');b.run('chooseOutcome(0)');assert.equal(b.run('battle.fighters[1].hp'),450);
// Legacy Psycho Barrier and its old saved state remain supported.
b=boot();b.run(`fixture('single',{...basic,name:'Psycho Barrier',code:'TEST-BARRIER',image:'test/barrier.png',effect:"During your opponent's next turn, if their charakoro lands on {hs} {ba} or {do}, the move fails."});cast();selectAttack(1)`);assert.deepEqual(b.json('battle.charakoroEffects[0].orientations'),['handstand','back','down']);b.click('turn-charakoro','back');assert.equal(b.run('battle.fighters[0].hp'),500);
b=boot();b.run('fixture();delete battle.charakoroEffects;battle.fighters[0].failureOrientations=["handstand","back","down"];selectAttack(1);chooseOutcome(1)');assert(b.run('battle.fighters[0].lastMoveFailed'));assert.match(b.run('battle.log[0]'),/Psycho Barrier/);
// Immediate opponent rolls (Gyro Ball) still happen during the current attack.
b=boot();b.run('fixture();selectAttack(3);chooseOutcome(0)');assert.equal(b.run('battle.pending.questions[0].kind'),'count');assert.match(b.run('battle.pending.questions[0].title'),/Opponent: roll/);assert.equal(b.run('battle.turnNumber'),0);b.run('answerQuestion(1)');assert.equal(b.run('battle.charakoroEffects.length'),0);
console.log('PASS: next-turn Charakoro prompts, all six Cinder Cloud rolls, exact card triggers, damage-only shields, Doubles/League switching, expiry, repeats, fixed/blocked rolls, persistence, undo, and legacy/immediate-roll compatibility.');
