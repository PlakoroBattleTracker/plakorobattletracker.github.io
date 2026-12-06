const fs = require('node:fs/promises');
const path = require('node:path');

async function installEvokoro(directory) {
  async function edit(file, changes) {
    const name = path.join(directory, file);
    let text = await fs.readFile(name, 'utf8');
    for (const [before, after] of changes) {
      if (!text.includes(before)) throw Error('Evolution Die integration point missing in '+file+': '+before);
      text = text.replace(before, after);
    }
    await fs.writeFile(name, text);
  }

  await edit('engine.js', [
    ['function isMoveDisabled(f,m){', `function isEvolutionMove(move){
 return move?.action==='evolve'||/^(?:evolve|evolution(?: chance)?)[!！]?$/i.test(move?.name?.trim()||'');
}
function repeatsEvolution(f,move){
 if(!isEvolutionMove(move))return false;
 if(isEvolutionMove({name:f.lastMove}))return true;
 // Older battles clear the name on evolution but retain the printed card ID.
 return !!f.lastMoveCode&&isEvolutionMove(ALL_MOVES.find(card=>moveId(card)===f.lastMoveCode));
}
function isMoveDisabled(f,m){if(repeatsEvolution(f,m))return true;`],

    ['if(m.action){', `if(m.evokoroFaces){
  r.questions.push({kind:'evokoro',title:'Roll the Evolution Die',detail:'4 faces show Evolution and 2 show Fail. Roll here or enter your physical die result.'});
  r.extraEvolutionTurn=/take 1 more turn/i.test(ce?.text||'');
 }
 if(m.action){`],
    ['if(q.kind===\'count\'){', `if(q.kind==='evokoro'){
  if(!['roll','evolution','fail'].includes(value))return;
  const m=selectedBattleMove(),faces=m.evokoroFaces;
  const result=value==='roll'?faces[Math.floor(Math.random()*faces.length)]:value;
  r.evokoroResult=result;
  if(result==='fail')r.questions=r.questions.filter(question=>question.kind!=='evolution');
  addLog('Evolution Die: '+(result==='evolution'?'Evolution':'Fail')+'.');
 }else if(q.kind==='count'){`],
    ['if(m.action)applyChronicleTransition(a,m,r.transition);',
     `if(m.evokoroFaces){
   if(r.evokoroResult==='evolution'&&applyChronicleTransition(a,m,r.transition)){
    const hp=m.effect.match(/HP increases by (\\d+)/i);
    if(hp)a.hp=Math.min(a.maxHp,a.hp+Number(hp[1]));
   }
  }else if(m.action)applyChronicleTransition(a,m,r.transition);`],
    ['else{battle.repeat=false;battle.chain=null;finishFormatTurn(ai,ti)}',
     `else if(r?.extraEvolutionTurn){
  battle.repeat=false;battle.chain=null;a.turnsTaken++;battle.turnNumber++;
  battle.lastActiveUnits[a.controller]=ai;startControllerTurn(a.controller);
 }else{battle.repeat=false;battle.chain=null;finishFormatTurn(ai,ti)}`]
  ]);
  await edit('app.js', [["if(q.kind==='notice')options=",`if(q.kind==='evokoro')options='<div class="option-grid">'+[['roll','Roll on screen'],['evolution','Physical die: Evolution'],['fail','Physical die: Fail']].map(([value,label])=>btn('answer',label,'large-btn','data-value="'+value+'"')).join('')+'</div>';
 if(q.kind==='notice')options=`]]);
}
module.exports=installEvokoro;
