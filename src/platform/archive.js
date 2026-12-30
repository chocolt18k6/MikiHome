'use strict';
// A portable, versioned subset of this household. Never copy arbitrary
// storage keys, a live focus timer, camera state or a debug preview.
(() => {
  const lifeKey = 'miki.home.life.v1', prefsKey = 'miki.home.v1';
  const undoKey = 'miki.home.undo.v1';
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const fail = () => { throw Error('存档格式或内容无效，原记录已保留。') };
  function settings(value) {
    return {
      duration: [60,120,240].includes(value?.duration) ? value.duration : 60,
      clock: value?.clock !== false,
      daily: Apt.dailyPreferences(value?.daily),
      sound: Apt.soundPreferences(value?.sound)
    };
  }
  function validate(text) {
    if (typeof text !== 'string' || text.length > 65536) fail();
    let file;
    try {
      file = JSON.parse(text, (key, value) => {
        if (['__proto__','constructor','prototype'].includes(key)) fail();
        return value;
      });
    } catch { fail() }
    // Accept the original v1 record too. A raw record does not carry settings.
    if (file?.v === 1) file = {format:'miki-apartment',version:1,life:file};
    if (file?.format !== 'miki-apartment' || file.version !== 1) fail();
    const {life,preferences} = file;
    if (life?.v !== 1 || !Number.isInteger(life.seed) || life.seed < 0 || life.seed > 0xffffffff) fail();
    const {memories:m={},traces:t={}} = life;
    if (!object(m) || !object(t)) fail();
    if (m.outings !== undefined && (!Array.isArray(m.outings) ||
        m.outings.some(entry => !Apt.validOuting(entry)))) fail();
    if (m.awayTrip != null && !Apt.validOuting(m.awayTrip)) fail();
    if (m.pinnedTrips !== undefined && (!Array.isArray(m.pinnedTrips) ||
        m.pinnedTrips.some(id => typeof id !== 'string' || !Object.hasOwn(Apt.tripPlaces,id)))) fail();
    if (m.photo != null && !Apt.validSnapshot(m.photo)) fail();
    for (const name of ['best','volume','spread','seconds']) {
      if (m[name] !== undefined && (!Number.isFinite(m[name]) || m[name] < 0)) fail();
    }
    if (m.programme !== undefined && typeof m.programme !== 'string') fail();
    if (m.finished !== undefined && typeof m.finished !== 'boolean') fail();
    if (Object.keys(t).length) {
      if (t.version !== 1 || !Number.isFinite(t.stamp) || !object(t.items)) fail();
      for (const item of Object.values(t.items)) {
        if (!object(item) || typeof item.where !== 'string' || !Number.isFinite(item.left)) fail();
      }
    }
    if (preferences !== undefined && !object(preferences)) fail();
    const data = {v:1,seed:life.seed,memories:m,traces:t};
    if (JSON.stringify(data).length > 16384-64) fail();
    return {
      format:'miki-apartment',version:1,life:data,
      exportedAt:Number.isFinite(file.exportedAt) ? file.exportedAt : null,
      preferences:preferences === undefined ? undefined : settings(preferences)
    };
  }
  Apt.archives = storage => {
    function current() {
      const life = JSON.parse(storage.getItem(lifeKey));
      let preferences;
      try { preferences=settings(JSON.parse(storage.getItem(prefsKey))) } catch { preferences=settings() }
      return validate(JSON.stringify({format:'miki-apartment',version:1,exportedAt:Date.now(),life,preferences}));
    }
    function previous() {
      try { return validate(storage.getItem(undoKey)) } catch { return null }
    }
    function restore(text) {
      const file = validate(text);
      const before = current();
      // The life record is the commit point. If the quota is exhausted before
      // then, undo the smaller preference writes in reverse order.
      const writes = [[undoKey,JSON.stringify(before)]];
      if (file.preferences) writes.push([prefsKey,JSON.stringify(file.preferences)]);
      file.life.revision = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,10);
      writes.push([lifeKey, JSON.stringify(file.life)]);
      const undo = [];
      try {
        for (const [key,value] of writes) {
          const old = storage.getItem(key);
          storage.setItem(key,value);
          undo.push([key,old]);
        }
      } catch {
        for (const [key,old] of undo.reverse()) {
          if (old===null) storage.removeItem(key);
          else storage.setItem(key,old);
        }
        throw Error('没有足够的本地存储空间，原记录已保留。');
      }
    }
    return {current, previous, restore, validate, forgetUndo:()=>storage.removeItem(undoKey)};
  };
})();
