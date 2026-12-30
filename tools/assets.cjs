'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {root, sums, modelRoot} = require('./project.cjs');
function verify(dir) {
  const records = sums(dir);
  for (const {sha, name} of records) {
    const data = fs.readFileSync(path.resolve(root, dir, name));
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'), sha,
      dir + name + (data.toString('ascii', 0, 35).startsWith('version https://git-lfs') ? ' · git lfs pull' : ''));
  }
  console.log(dir, records.length, 'files verified.');
}
// The high-poly export and the two lower levels have different node indices.
// Compare the named skeleton against the editable rig, never the numeric order.
function verifyModels() {
  const rig = JSON.parse(fs.readFileSync(path.join(root, 'art/miki/motion/rig.json'), 'utf8'));
  const skeleton = new Map(rig.joints.map(j => [j.name, j.parent]));
  assert.equal(skeleton.size, rig.joints.length);
  let clips;
  for (const file of [modelRoot+'Miki-LOD2.glb', 'art/miki/Miki-LOD1.glb', 'art/miki/Miki.glb']) {
    const bytes = fs.readFileSync(path.join(root, file));
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', file);
    assert.equal(bytes.readUInt32LE(4), 2, file);
    assert.equal(bytes.readUInt32LE(8), bytes.length, file);
    assert.equal(bytes.toString('ascii', 16, 20), 'JSON', file);
    const end = 20 + bytes.readUInt32LE(12);
    const glb = JSON.parse(bytes.toString('utf8', 20, end));
    assert.equal(bytes.readUInt32LE(end) + end + 8, bytes.length, file);
    assert.equal(bytes.toString('ascii', end + 4, end + 8), 'BIN\0', file);
    assert.equal(glb.buffers.length, 1, file);
    assert(glb.buffers[0].uri === undefined && glb.buffers[0].byteLength <= bytes.length-end-8, file);
    assert(glb.images.length && glb.images.every(img => img.uri === undefined &&
      glb.bufferViews[img.bufferView]?.buffer === 0), file+' should have embedded textures');
    assert.equal(glb.skins.length, 1, file);
    const joints = glb.skins[0].joints, parents = new Map();
    for (const id of joints) {
      for (const child of glb.nodes[id].children || []) parents.set(child, glb.nodes[id].name);
    }
    const actual = new Map(joints.map(id => [glb.nodes[id].name, parents.get(id) ?? null]));
    assert.equal(actual.size, joints.length, file);
    assert.deepEqual(actual, skeleton, file+' joint names and hierarchy');
    const names = glb.animations.map(a => a.name).sort();
    if (!clips) clips = names;
    assert.deepEqual(names, clips, file+' animation set');
  }
  console.log('Three self-contained GLBs,', skeleton.size, 'joints and', clips.length, 'matching clips verified.');
}
if (require.main === module) {
  verify(modelRoot);
  verify('art/miki/');
  verifyModels();
  const extra = process.argv.indexOf('--original');
  if (extra >= 0) verify(path.resolve(process.argv[extra+1]) + path.sep);
}
module.exports = verify;
