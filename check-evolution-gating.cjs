/* Exercise the real picker, saved loadouts and League gates without network access. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function boot(saved=new Map()){
 const listeners={},stage={style:{},innerHTML:'',addEventListener:(name,fn)=>listeners[name]=fn},scroll={scrollTop:0},announcement={textContent:''};
 const context=vm.createContext({console,window:{innerWidth:960,innerHeight:540,matchMedia:()=>({matches:false}),addEventListener(){}},
  document:{getElementById:id=>({stage,pickerScroll:scroll,announcement})[id]||null,documentElement:{}},
  getComputedStyle:()=>({getPropertyValue:()=>0}),localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},
  ChronicleSync:{maybeApply(){},start(){}},
 });
 const run=code=>vm.runInContext(code,context),json=code=>JSON.parse(run('JSON.stringify('+code+')'));
 for(const f of ['data.js','plakorodb-source.js','domain.js','engine.js','league.js'])run(fs.readFileSync(path.join(__dirname,f),'utf8'));
 run(`const PlakoroUpdates={create:()=>({catalog:PLAKORO_BUNDLE,asset(){},maybeApply(){},start(){}})};`);
 run(fs.readFileSync(path.join(__dirname,'app.js'),'utf8'));
 function click(action,index=-1,value){listeners.click({target:{closest:()=>({disabled:false,dataset:{action,index:String(index),...(value===undefined?{}:{value})}})}});}
 function move(action){const i=run(`movesForPokemon(editLoadout().pokemon,ui.loadout>=0).findIndex(m=>m.action===${JSON.stringify(action)})`);assert(i>=0);click('pick-move',i);}
 return {run,json,click,move,saved,stage,announcement};
}
for(const [root,middle,last]of [['Charmander','Charmeleon','Charizard'],['Strong Charmander','Charmeleon','Charizard'],['Squirtle (1997)','Wartortle','Blastoise'],['Bulbasaur (1997)','Ivysaur','Venusaur']]){
 const b=boot(),{run,json,click,move}=b;
 run("chronicleMode=true;mode='builder';active=0;ui={modal:'pokemon',loadout:-1,search:'',preview:null}");
 for(const form of [middle,last,'Flareon','Jolteon','Vaporeon']){
  assert(!json('pokemonOptions()').includes(form));click('pick-pokemon',-1,form);assert.equal(run('cur().pokemon'),null,'direct/stale clicks cannot select an evolved starter');
 }
 click('pick-pokemon',-1,root);assert.equal(run('cur().pokemon'),root);assert.equal(run('cur().evolutionLoadouts.length'),0);
 move('evolve');assert.equal(run('cur().evolutionLoadouts[0].pokemon'),middle);click('loadout',0);
 assert.deepEqual(json('pokemonOptions()'),[middle]);click('pick-pokemon',0,last);assert.equal(run('editLoadout().pokemon'),middle,'cannot skip a stage');
 assert.deepEqual(json('loadoutPokemonOptions(cur(),1)'),[],'next stage is locked without preceding Evolve');
 move('evolve');assert.equal(run('cur().evolutionLoadouts[1].pokemon'),last);click('loadout',1);assert.deepEqual(json('pokemonOptions()'),[last]);
 click('pick-pokemon',1,'Flareon');assert.equal(run('editLoadout().pokemon'),last,'unrelated evolution is rejected');
 run('saveBuilds()');const restored=boot(new Map(b.saved));assert.equal(restored.run('players[0].evolutionLoadouts[1].pokemon'),last);
 click('loadout',0);move('evolve');assert.equal(run('cur().evolutionLoadouts.length'),1,'removing the preceding Evolve removes its descendant');
 click('loadout',-1);move('evolve');assert.equal(run('cur().evolutionLoadouts.length'),0,'removing root Evolve locks the entire chain');
 run("ui.loadout=1;ui.modal='pokemon'");click('pick-pokemon',1,last);assert.equal(run('cur().evolutionLoadouts.length'),0,'a stale closed slot cannot be recreated by a click');
}
let b=boot();b.run("chronicleMode=true;players[0]={pokemon:'Charizard',moves:movesForPokemon('Charizard').slice(0,4),evolutionLoadouts:[]};players[1]={pokemon:'Pikachu',moves:movesForPokemon('Pikachu').slice(0,4),evolutionLoadouts:[]};saveBuilds()");
const preserved=b.run('JSON.stringify(cleanPlayer(players[0]))');b=boot(new Map(b.saved));
assert.equal(b.run('JSON.stringify(players[0])'),preserved,'do not erase old standalone evolution builds');assert.equal(b.run('isComplete(players[0])'),false);assert.equal(b.run('newBattle()'),null);assert.match(b.run('setupError()'),/preceding Pokémon/);
b.click('edit-player',0);assert.equal(b.run('ui.modal'),'pokemon');assert(!b.stage.innerHTML.includes('data-value="Charizard"'));
// Existing active battles still resume with their current form and HP.
b.run("battle=makeBattleState(players.map((p,i)=>freshFighter(p,i)),'single',true);battle.phase='turn';battle.fighters[0].hp=50;saveBattle();battle=null;loadBattle()");assert.equal(b.run('battle.fighters[0].pokemon'),'Charizard');assert.equal(b.run('battle.fighters[0].hp'),50);
for(const format of ['league-single','league-double']){
 b=boot();b.run(`chronicleMode=true;battleFormat=${JSON.stringify(format)};players=Array.from({length:12},()=>({pokemon:'Pikachu',moves:movesForPokemon('Pikachu').slice(0,4),evolutionLoadouts:[]}));leagueSetup=newLeagueSetup();mode='builder'`);
 assert(b.run('leaguePartyReady()'));b.run("players[0].pokemon='Charmeleon'");assert(!b.run('leaguePartyReady()'));b.click('league-reveal');assert.equal(b.run('leagueSetup.phase'),'party');
 b.run("leagueSetup.phase='moves-a'");assert(b.run('renderLeagueSetup()').includes('Edit parties'));b.click('league-edit-parties');assert.equal(b.run('leagueSetup.phase'),'party');b.click('edit-player',0);assert(!b.json('pokemonOptions()').includes('Charmeleon'));
 b.click('pick-pokemon',0,'Charmander');assert(b.run('leaguePartyReady()'));
}
b=boot();b.run("chronicleMode=true;players[0]={pokemon:'Eevee',moves:[ALL_MOVES.find(m=>m.owner==='Charmander'&&m.action==='evolve')],evolutionLoadouts:[]}");assert.equal(b.run('hasTrigger(cur())'),null,'a different species’ Evolve cannot unlock a form');
// Future source updates must inherit the restriction without a hard-coded list.
b.run(`const future={...CHRONICLE_DB.pokemon.Charmeleon,pokemon:{...CHRONICLE_DB.pokemon.Charmeleon.pokemon,name:'Future form'}};
 CHRONICLE_DB.pokemon['Future form']=future;DATA.pokemon['Future form']=future;CHRONICLE_DB.order.push('Future form');
 const nextMove={...ALL_MOVES.find(m=>m.action==='evolve'),code:'OGW99-001',image:'chronicle/OGW99-001.png',owner:'Pikachu',targets:['Future form']};
 CHRONICLE_DB.movePools.Pikachu.push(nextMove);ALL_MOVES.push(nextMove);`);
assert(!b.json('startingPokemonNames()').includes('Future form'));
b.run("players[0]={pokemon:'Pikachu',moves:[nextMove],evolutionLoadouts:[]};syncEvolutionLoadouts(cur())");assert.deepEqual(b.json('loadoutPokemonOptions(cur(),0)'),['Future form']);
b.run('CHRONICLE_DB.movePools.Pikachu=CHRONICLE_DB.movePools.Pikachu.filter(m=>m!==nextMove)');assert(b.json('startingPokemonNames()').includes('Future form'),'removed catalogue relations are not retained as stale restrictions');
b.run('chronicleMode=false');assert.deepEqual(b.json('startingPokemonNames()'),b.json('DATA.order'),'standalone 2026 cards retain their format rules');
console.log('PASS: Evolve-only starting choices, proper preceding stages, rejected bypasses, saved builds, active battle preservation, League Singles/Doubles, shared Strong moves and future catalogue updates.');
