'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),vm=require('node:vm'),crypto=require('node:crypto');
const builder=require('./refresh-site-cards.cjs'),updates=require('./published-updates.js');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6YdAAAAAASUVORK5CYII=','base64');
const digest=crypto.createHash('sha256').update(png).digest('hex'),plain=x=>JSON.parse(JSON.stringify(x));
const read=f=>fs.readFile(path.join(__dirname,f),'utf8');
function clock(){let id=0;const timers=new Map();return {timers,setTimeout:(fn,ms)=>{timers.set(++id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id)};}
async function fixture(){
 const c=vm.createContext({window:{}});vm.runInContext(await read('data.js'),c);vm.runInContext(await read('chronicle-bundle.js'),c);
 const modern=plain(vm.runInContext('PLAKORO_BUNDLE',c)),chronicle=plain(c.window.CHRONICLE_DATA);
 const legacy={year:1997,edition:'OG',sourceUrl:chronicle.source};
 chronicle.pokemon.push({...legacy,id:'1997-scyther-11',code:'OG_11-00_Scyther_Scyther',cardKind:'pokemon',name:'Scyther',driveId:'legacy_scyther_character',battle:{schema:1,fields:{mon_name:'Scyther',hp:'12 ',type:0,weakness_visible:false}},moves:[{...legacy,id:'OG_11-1-00_Scyther_Aerial_Ace',code:'OG_11-1-00_Scyther_Aerial_Ace',cardKind:'move',owner:'Scyther',driveId:'legacy_scyther_aerialace',battle:{schema:1,fields:{mon_name:'Scyther',move_name:'Aerial Ace',type:0,damage:'2',move_text_1:'SOURCE CHECK: The required orientations are incomplete. Attack succeeds.',move_1_facing_0:true}}}]});
 for(const x of [...modern.characters,...modern.moves])x.imageSha=builder.blobHash(png);
 for(const x of updates.cards(chronicle)){x.image='drive:'+x.driveId;x.imageSha=x.driveId+':'+digest;}
 return {modern,chronicle};
}
async function appBoot(snapshot,saved){
 const timer=clock(),events=new EventTarget(),document=new EventTarget(),stage={style:{},innerHTML:'',addEventListener(){}},announcement={textContent:''};
 document.getElementById=id=>({stage,announcement})[id]||null;document.documentElement={};document.hidden=false;
 const c=vm.createContext({console,Event,AbortController,...timer,document,innerWidth:960,innerHeight:540,matchMedia:()=>({matches:false}),
  addEventListener:events.addEventListener.bind(events),getComputedStyle:()=>({getPropertyValue:()=>0}),
  localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},
  fetch:async url=>{assert(url.startsWith('published-catalogue.json?check='));return {ok:true,json:async()=>plain(snapshot)};},
 });c.window=c;
 for(const f of ['data.js','plakorodb-source.js','domain.js','engine.js','league.js','chronicle-source.js','published-updates.js'])vm.runInContext(await read(f),c,{filename:f});
 c.ChronicleSync={cards:updates.cards,maybeApply(){},start(){if(snapshot)throw Error('A visitor must not scan Drive');}};
 c.PlakoroUpdates={create:()=>({catalog:vm.runInContext('PLAKORO_BUNDLE',c),asset(){},maybeApply(){},start(){}})};
 c.PUBLISHED_CARDS=snapshot;
 vm.runInContext(await read('app.js'),c,{filename:'app.js'});
 await new Promise(resolve=>setImmediate(resolve));
 return {run:s=>vm.runInContext(s,c),stage};
}
async function main(){
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'plakoro-publish-'));
 try{
  const input=await fixture(),output=path.join(temp,'site');await fs.mkdir(output);const index=await read('index.html');await fs.writeFile(path.join(output,'index.html'),index);
  for(const [,file]of index.matchAll(/(?:src|href)="([A-Za-z0-9-]+\.(?:js|css))(?:\?[^" ]*)?"/g))await fs.writeFile(path.join(output,file),await read(file));
  const snapshot=await builder.build({...plain(input),output,cache:path.join(temp,'cache'),reportPath:path.join(temp,'report.json'),get:async(url,kind)=>{assert.equal(kind,'bytes');return png;}});
  assert.equal(snapshot.modern.characters.length,23);assert.equal(snapshot.chronicle.pokemon.length,16);
  const restored=global.ChronicleBattle.catalogue(snapshot.chronicle,[]).pokemon.Scyther;
  assert.equal(restored.pokemon.hp,120);assert.equal(restored.moves[0].code,'OG_11-1-00_Scyther_Aerial_Ace');assert.deepEqual(restored.moves[0].outcomes[0].orientations,['standing']);
  assert.equal(restored.moves[0].outcomes[0].text,'Attack succeeds.');assert.equal(restored.moves[0].baseDamage,20);assert(restored.moves[0].sourceCheckRemoved);
  const cleanText=global.ChronicleBattle.cleanCardText;
  assert.equal(cleanText('SOURCE CHECK: The required orientations are incomplete. On your next turn, you may roll your Charakoro before choosing your move. If that move succeeds, it does 10 less damage.'),'On your next turn, you may roll your Charakoro before choosing your move. If that move succeeds, it does 10 less damage.');
  assert.equal(cleanText('SOURCE CHECK: This effect is not verified. SOURCE CHECK: This effect is not verified.'),'');
  assert.equal(cleanText('SOURCE CHECK: On your next turn, add {P} to your results; the number added is unverified.'),'On your next turn, add {P} to your results.');
  assert.equal(cleanText('SOURCE CHECK: Cost is {W}{W} or {W}{W}{W}. Each player rolls 12 chibi Charakoro.'),'Each player rolls 12 chibi Charakoro.');
  assert.equal(cleanText('If this move fails, this Pokémon takes 10 damage.'),'If this move fails, this Pokémon takes 10 damage.');
  const noteOnly=global.ChronicleBattle.move({code:'OG_36-05_Aerodactyl_Chomp',battle:{schema:1,fields:{mon_name:'Aerodactyl',move_name:'Chomp',type:5,damage:'4 ',move_text_1:'This move does 20 more damage.',move_1_facing_0:true,move_text_2:'SOURCE CHECK: The recipient of 10 damage is not verified.',move_2_facing_1:true}}});
  assert.equal(noteOnly.baseDamage,40);assert.deepEqual(noteOnly.outcomes,[{text:'This move does 20 more damage.',orientations:['standing']},{text:'',orientations:['handstand']}],'removing a note preserves the source orientation and saved outcome index');
  assert.throws(()=>global.ChronicleBattle.imagePath({code:'OG_11-00_../../private'}));
  const evolve=global.ChronicleBattle.move({code:'OG_53-04_Kadabra_Evolve',battle:{schema:1,fields:{mon_name:'Kadabra',move_name:'Evolve',type:4,move_text_0:'Evolve Kadabra into Alakazam. Set its maximum HP to 160 and heal 20 damage from it. From your next turn onward, roll 4 Enekoro.'}}});
  assert.deepEqual(evolve.targets,['Alakazam']);assert.equal(evolve.maxHp,160);assert.equal(evolve.energyDice,4);
  assert(!JSON.stringify(snapshot).includes('drive:'));assert(!JSON.stringify(snapshot).includes('data:image'));
  for(const file of new Set(Object.values(snapshot.assets)))assert.deepEqual(await fs.readFile(path.join(output,file)),png);
  assert((await fs.readFile(path.join(output,'index.html'),'utf8')).includes('published-catalogue.js?v='));
  // A code-only publication reuses a complete validated catalogue and still
  // verifies its images; it never advances or restarts the Drive scan.
  const quickOutput=path.join(temp,'quick-site');await fs.mkdir(quickOutput);await fs.writeFile(path.join(quickOutput,'index.html'),index);
  for(const [,file]of index.matchAll(/(?:src|href)="([A-Za-z0-9-]+\.(?:js|css))(?:\?[^" ]*)?"/g))await fs.writeFile(path.join(quickOutput,file),await read(file));
  let publicationReads=0;
  const quick=await builder.build({modern:plain(input.modern),refreshChronicle:false,output:quickOutput,cache:path.join(temp,'quick-cache'),reportPath:path.join(temp,'quick-report.json'),get:async(url,kind)=>{if(kind==='bytes'){assert(!url.includes('?action=sync'));return png;}assert.equal(url,'https://plakorobattletracker.github.io/published-catalogue.json');publicationReads++;return plain(snapshot);}});
  assert.equal(publicationReads,1);assert.equal(quick.chronicle.revision,snapshot.chronicle.revision);assert.deepEqual(quick.assets,snapshot.assets);
  // Never accept corrupt artwork or incomplete uploads as a publication.
  assert.throws(()=>builder.verifyPNG(Buffer.from('not png'),digest));assert.throws(()=>builder.verifyPNG(png,'0'.repeat(64)));
  await assert.rejects(builder.chronicleCatalogue(async()=>({...plain(input.chronicle),complete:false})));
  let calls=0;const recovered=await builder.chronicleCatalogue(async()=>++calls===1?{source:input.chronicle.source,status:'scanning',phase:'cards',cards:2}:plain(input.chronicle),async()=>{});assert.equal(recovered.revision,input.chronicle.revision);
  const corrupt=plain(snapshot);delete corrupt.assets[corrupt.modern.characters[0].image];assert.throws(()=>updates.validate(corrupt));
  const missingLegacy=plain(snapshot);delete missingLegacy.assets['chronicle/OG_11-1-00_Scyther_Aerial_Ace.png'];assert.throws(()=>updates.validate(missingLegacy),/Mismatched published Chronicle image/);
  // Initial, resumed and long-running visitors only fetch the published file.
  const timer=clock(),events=new EventTarget(),doc=new EventTarget();doc.hidden=false;
  let incoming=plain(snapshot),allowed=false,applied=0,requests=0,offline=false;
  const updater=updates.create({bundle:snapshot,apply:()=>applied++,canApply:()=>allowed,events,doc,setTimer:timer.setTimeout,clearTimer:timer.clearTimeout,fetcher:async(url,opts)=>{requests++;assert(url.startsWith('published-catalogue.json?check='));assert.equal(opts.cache,'no-store');if(offline)throw Error('Offline');return {ok:true,json:async()=>plain(incoming)};}});
  await updater.check(true);assert.equal(applied,0);updater.start();assert([...timer.timers.values()].some(t=>t.ms===updates.INTERVAL));
  incoming.revision='1'.repeat(64);incoming.publishedAt=new Date(Date.parse(snapshot.publishedAt)+1000).toISOString();await updater.check();assert(updater.pending);assert.equal(updater.snapshot.revision,snapshot.revision);
  incoming=plain(snapshot);await updater.check();assert(updater.pending,'a delayed older response must not discard a pending update');
  allowed=true;assert(updater.maybeApply());assert.equal(applied,1);assert.equal(updater.snapshot.revision,'1'.repeat(64));
  incoming=corrupt;await updater.check();assert.equal(updater.snapshot.revision,'1'.repeat(64));offline=true;await updater.check();assert.equal(updater.snapshot.revision,'1'.repeat(64));
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(timer.timers.size,0);const before=requests;doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setImmediate(r));assert(requests>before);
  // Installing a fresh catalogue before loading saved builds must not erase
  // localStorage, conflate editions, or start either old per-visitor updater.
  const saved=new Map(),old=await appBoot(null,saved);
  old.run("chronicleMode=true;players[0]={pokemon:'Eevee',moves:movesForPokemon('Eevee').filter(m=>!m.action).slice(0,4),evolutionLoadouts:[]};saveBuilds()");
  const oldCodes=old.run('JSON.stringify(players[0].moves.map(m=>m.code))');
  const fresh=await appBoot(snapshot,saved);
  const cardMarkup=fresh.run("moveCard(ALL_MOVES.find(m=>m.code==='OG_11-1-00_Scyther_Aerial_Ace'),'pick-move',0)");
  assert(cardMarkup.includes('clean-card-header')&&cardMarkup.includes('Attack succeeds.'));assert(!cardMarkup.includes('SOURCE CHECK'));
  fresh.run("ui.preview=ALL_MOVES.find(m=>m.code==='OG_11-1-00_Scyther_Aerial_Ace')");assert(fresh.run('renderPreview()').includes('clean-card-header'));fresh.run('ui.preview=null');
  assert.equal(fresh.run('players[0].pokemon'),'Eevee');assert.equal(fresh.run('JSON.stringify(players[0].moves.map(m=>m.code))'),oldCodes);
  assert(fresh.run("allChronicleNames().includes('Pikachu')&&allChronicleNames().includes('Pikachu (1997)')"));assert.equal(fresh.run('appReady'),true);
  assert.equal(fresh.run("asset(DATA.pokemon.Eevee.pokemon.image)"),'published-cards/'+digest+'.png');
  console.log('PASS: complete website publication, verified PNGs, first-visit freshness, deferred updates, stale/offline fallback, saved loadouts and edition separation.');
 }finally{await fs.rm(temp,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error);process.exitCode=1});
