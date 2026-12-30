'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {root, read} = require('./project.cjs');

const lockedVersion = '0.2.6';
const codeLicense = 'LICENSE-MikiHome.md';
const noticeFiles = [codeLicense, 'NOTICE.md'];
function verifyReleaseMetadata() {
  const pkg = require('../package.json'), lock = require('../package-lock.json');
  assert.equal(pkg.version, lockedVersion, 'MikiHome is locked to ' + lockedVersion);
  assert.equal(lock.version, lockedVersion, 'Unexpected package-lock.json version');
  assert.equal(lock.packages[''].version, lockedVersion, 'Unexpected root package version in lockfile');
  assert.equal(pkg.license, 'SEE LICENSE IN ' + codeLicense);
  assert.equal(lock.packages[''].license, pkg.license);
}

// These documents sit next to the executable. The desktop guide moves up
// one directory, while the license and notice stay at the package root.
function windowsDocuments() {
  let guide = read('desktop/README.md');
  for (const file of noticeFiles) guide = guide.replaceAll('](../' + file + ')', '](' + file + ')');
  const files = new Map([['README.md', Buffer.from(guide)]]);
  for (const name of [...noticeFiles, 'assets/miki/README.md', 'assets/miki/credits/vroid-attribution.json']) {
    files.set(name, fs.readFileSync(path.join(root, name)));
  }
  return files;
}
module.exports = {verifyReleaseMetadata, noticeFiles, windowsDocuments};
