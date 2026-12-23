// UniSync - storage.js
// "LS" works like localStorage (getItem / setItem / removeItem) but saves into IndexedDB,
// which is the database built into the browser. It keeps a copy in memory so reading is instant.
// LS.ready is a promise: the app waits for it before starting.
// If IndexedDB is not available, it quietly falls back to normal localStorage.
var LS = (function() {
  var c = {}, db = null, ok = false;
  function open() {
    return new Promise(function(res, rej) {
      var r = indexedDB.open("unisync", 1);
      r.onupgradeneeded = function() { r.result.createObjectStore("kv"); };
      r.onsuccess = function() { res(r.result); };
      r.onerror = function() { rej(r.error); };
    });
  }
  function st(m) {
    return db.transaction("kv", m).objectStore("kv");
  }
  var L = {
    getItem: function(k) { return k in c ? c[k] : null; },
    setItem: function(k, v) {
      v = String(v);
      c[k] = v;
      if (ok) {
        try {
          st("readwrite").put(v, k);
        } catch (e) {}
      }
    },
    removeItem: function(k) {
      delete c[k];
      if (ok) {
        try {
          st("readwrite").delete(k);
        } catch (e) {}
      }
    }
  };
  L.ready = (async function() {
    try {
      db = await open();
      await new Promise(function(res, rej) {
        var r = st("readonly").openCursor();
        r.onsuccess = function() {
          var u = r.result;
          if (u) {
            c[u.key] = u.value;
            u.continue();
          } else {
            res();
          }
        };
        r.onerror = function() { rej(r.error); };
      });
      ok = true;
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i);
          if (k && k.indexOf("unisync-") === 0) {
            if (!(k in c)) {
              c[k] = localStorage.getItem(k);
              st("readwrite").put(c[k], k);
            }
            localStorage.removeItem(k);
          }
        }
      } catch (e) {}
    } catch (e) {
      ok = false;
      L.getItem = function(k) {
        try {
          return localStorage.getItem(k);
        } catch (x) {
          return null;
        }
      };
      L.setItem = function(k, v) {
        try {
          localStorage.setItem(k, v);
        } catch (x) {}
      };
      L.removeItem = function(k) {
        try {
          localStorage.removeItem(k);
        } catch (x) {}
      };
    }
  })();
  return L;
})();
