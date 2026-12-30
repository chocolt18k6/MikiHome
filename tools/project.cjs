'use strict';
// One ordered dependency list for both HTML pages, offline tests, the worker,
// the local server and the Windows bundle. Paths are relative to this project.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const files = new Map(), companion = [], walk = [], worker = [];
function group(folder, ids, targets = [companion]) {
  for (const id of ids.split(/\s+/)) {
    if (files.has(id)) throw new Error('Duplicate module: ' + id);
    const filename = (folder ? folder + '/' : '') + id + '.js';
    files.set(id, filename);
    for (const list of targets) list.push(filename);
  }
}
const both = [companion, walk];
group('src/core', 'geometry', [...both, worker]);
group('src/core', 'pacing', both);
group('src/platform', 'visibility', both);
group('src/apartment', 'form fittings garden workstation game-room apartment', both);
group('src/environment', 'buildings district city-detail minato transit daylight', both);
group('src/environment', 'climate home-sky-events home-fireworks window-weather precipitation');
group('src/character/interaction', 'home-contact');
group('src/rendering', 'skyline light room-visibility render-path renderer', both);
group('src/rendering', 'frame-meter', both);
group('src/ui', 'graphics', both);
group('src/character/animation', 'gait rig-space', both);
group('src/character/interaction', 'satchel', both);
group('src/character/cloth', 'cloth-pattern cloth-form cloth cloth-textile', both);
group('content', 'coats');
group('src/character/wardrobe', 'home-wardrobe home-wardrobe-hair home-outerwear');
group('src/character', 'miki', both);
group('src/activities', 'arcade walk', both);
group('src/life', 'home-visits');
group('content', 'activities departures');
group('src/apartment', 'routes');
group('src/life', 'routine calendar');
group('src/activities', 'action-cues');
group('src/character/animation', 'home-moments');
group('src/platform', 'home-state');
group('src/life', 'home-dressing home-life');
group('src/activities/tv', 'home-tv home-lantern home-orbit tv-cels');
group('src/activities/tv', 'tv-quintet tv-pond tv-azure tv-rink tv-crossing tv-wool tv-rewind');
group('content', 'meals');
group('src/activities', 'home-kitchen home-pantry home-comfort home-drinks home-snacks');
group('content', 'posters');
group('src/artwork', 'print figures seasonal after-dark wind celestial');
group('src/apartment', 'wall-gallery');
group('src/life', 'home-continuity');
group('src/apartment', 'home-continuity-items');
group('content', 'chores');
group('src/life', 'home-housework');
group('src/activities', 'home-tidy-rig home-tidy-items home-phone home-items home-study');
group('src/life', 'home-focus');
group('src/activities', 'home-laptop');
group('src/character/interaction', 'home-hands home-reading home-soda home-touch home-wrists');
group('src/character/animation', 'home-rig');
group('src/ui', 'home-views');
group('content', 'home-festivals');
group('src/apartment', 'home-festival-room home-festival-table home-festival-art');
group('src/memories', 'home-memories home-memories-decor home-memories-wallpaper home-snapshot');
group('content', 'destinations');
group('src/memories', 'home-outings home-returns home-return-items travel-poses travel-portraits travel-camera');
group('src/memories/locations', 'travel-scenes travel-city travel-parks travel-venues travel-coast travel-streets travel-gardens travel-events travel-dayoff travel-excursions', [companion, worker]);
group('src/memories', 'travel-magnets travel-album');
group('src/ui', 'home-album free-camera home-hud');
group('src/audio', 'home-cues home-mix home-audio');
group('src/audio', 'home-soundbank', []);
group('src/memories', 'travel-worker', []);
group('src/platform', 'launch', both);
group('src/platform', 'archive');
group('src/ui', 'archive-panel');
group('src/life', 'companion-runtime');
group('', 'companion');
group('', 'app', [walk]);

const read = file => fs.readFileSync(path.resolve(root, file), 'utf8');
function moduleFile(id) {
  const name = id.replace(/\.js$/, '');
  if (!files.has(name)) throw new Error('Unknown module: ' + name);
  return files.get(name);
}
const source = id => read(moduleFile(id));
const entries = {'companion.html': companion, 'index.html': walk};
const modelRoot = 'assets/miki/';
const sums = dir => read(dir + 'SHA256SUMS.txt').trim().split(/\r?\n/).map(line => {
  const parts = /^([a-f0-9]{64})  ([a-zA-Z0-9_./-]+)$/.exec(line);
  if (!parts || parts[2].includes('..') || parts[2].startsWith('/')) throw Error('Invalid asset manifest');
  return {sha: parts[1], name: parts[2]};
});
const publicFiles = new Set([...Object.keys(entries), 'style.css', 'companion.css', 'graphics.css',
  'desktop/mark.ico', 'assets/MikiHome.png', ...files.values(),
  ...sums(modelRoot).map(({name}) => modelRoot + name)]);
module.exports = {root, read, entries, files, moduleFile, source, worker, publicFiles, modelRoot, sums};
