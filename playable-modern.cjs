// PlakoroDB publishes text and artwork separately. Only assemble playable groups.
function playableModern(source, tree, texts) {
  const art = new Set(tree.tree.filter(entry => entry.type === 'blob' &&
    /^database\/cards\/(?:chara|waza)cards\/.*\.png$/.test(entry.path))
    .map(entry => entry.path.split('/').pop().split(/[_.]/)[0]));
  const field = (block, key) => block.match(new RegExp('^\\|\\s*' + key + '\\s*\\|\\s*([^|]*)\\|', 'm'))?.[1].trim();
  const characterPath = 'database/text/characards.md';
  const characters = texts[characterPath].split(/^### /m).slice(1)
    .filter(block => art.has(field(block, 'Code')));
  const types = new Map(characters.map(block => [field(block, 'Name'), field(block, 'Type')]));
  const moves = [], counts = new Map(), evolutions = new Map();
  for (const file of source.textPaths(tree).filter(file => file !== characterPath)) {
    for (let block of texts[file].split(/^#### /m).slice(1)) {
      const code = field(block, 'Code');
      const [owner, target] = (field(block, 'Pokémon') || '').split(/\s*(?:→|->)\s*/);
      if (!types.has(owner) || !art.has(code)) continue;
      if (target && field(block, 'Type') === 'Evolution') {
        evolutions.set(code, target);
        block = block.replace(/^\|\s*Pokémon\s*\|[^|]*\|/m, '| Pokémon | '+owner+' |')
                     .replace(/^\|\s*Type\s*\|[^|]*\|/m, '| Type | '+types.get(owner)+' |');
      }
      moves.push({file, block, owner});
      counts.set(owner, (counts.get(owner) || 0) + 1);
    }
  }
  const ready = owner => counts.get(owner) >= 4;
  const selected = Object.fromEntries(Object.keys(texts).map(file => [file, '\n']));
  selected[characterPath] += characters.filter(b => ready(field(b,'Name'))).map(b => '### '+b).join('\n');
  for (const {file,block,owner} of moves) if (ready(owner)) selected[file] += '#### '+block+'\n';
  const catalog = source.parse(tree, selected);
  for (const move of catalog.moves) if (evolutions.has(move.code)) {
    move.action = 'evolve';
    move.targets = [evolutions.get(move.code)];
    move.evolutionTargets = move.targets;
    move.cardType = 'Evolution';
    move.evokoroFaces = ['evolution','evolution','evolution','evolution','fail','fail'];
  }
  return catalog;
}
module.exports = playableModern;
