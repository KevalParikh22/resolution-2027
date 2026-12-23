(function (root) {
  'use strict';

  var STORAGE_KEY = 'rp_2027_v3';
  var SCHEMA_VERSION = 3;

  function resolveBackend(customStore) {
    if (customStore) return customStore;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  function saveState(state, customStore) {
    var store = resolveBackend(customStore);
    if (!store) return false;
    try {
      var payload = {
        schemaVersion: SCHEMA_VERSION,
        savedAt: new Date().toISOString(),
        data: state
      };
      store.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadState(customStore) {
    var store = resolveBackend(customStore);
    if (!store) return null;
    try {
      var raw = store.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.schemaVersion !== SCHEMA_VERSION) return null;
      if (!parsed.data || typeof parsed.data !== 'object') return null;
      return parsed.data;
    } catch (e) {
      return null;
    }
  }

  function clearState(customStore) {
    var store = resolveBackend(customStore);
    if (!store) return false;
    try {
      store.removeItem(STORAGE_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  var storage = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    saveState: saveState,
    loadState: loadState,
    clearState: clearState
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = storage;
  } else {
    root.RP = root.RP || {};
    root.RP.storage = storage;
  }
})(typeof window !== 'undefined' ? window : globalThis);
