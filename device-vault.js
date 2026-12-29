'use strict';

(function attach(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.OpsPilotDeviceVault = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createApi() {
  const DB_NAME = 'opspilot-device-vault-v1';
  const DB_VERSION = 1;
  const PBKDF2_ITERATIONS = 310000;
  const CHECK_TEXT = 'opspilot-device-vault-check-v1';
  const MAX_RECORD_BYTES = 256 * 1024;
  const MAX_BACKUP_BYTES = 25 * 1024 * 1024;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function assertPassphrase(value) {
    if (typeof value !== 'string' || value.length < 12 || value.length > 1024) {
      throw new Error('passphrase_must_be_12_to_1024_characters');
    }
  }

  function getCrypto(candidate) {
    const value = candidate || (typeof globalThis !== 'undefined' ? globalThis.crypto : null);
    if (!value || !value.subtle || typeof value.getRandomValues !== 'function') {
      throw new Error('web_crypto_unavailable_use_https');
    }
    return value;
  }

  function randomBytes(cryptoImpl, length) {
    return cryptoImpl.getRandomValues(new Uint8Array(length));
  }

  function toBase64(value) {
    const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function fromBase64(value) {
    if (typeof value !== 'string' || value.length > MAX_BACKUP_BYTES * 2) {
      throw new Error('invalid_backup_encoding');
    }
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(value, 'base64'));
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function requestValue(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('indexeddb_request_failed'));
    });
  }

  function createIndexedDbStorage(options) {
    const config = options || {};
    const idb = config.indexedDB || (typeof globalThis !== 'undefined' ? globalThis.indexedDB : null);
    const dbName = config.dbName || DB_NAME;
    if (!idb || typeof idb.open !== 'function') throw new Error('indexeddb_unavailable');
    let dbPromise;

    function open() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve, reject) => {
        const request = idb.open(dbName, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('records')) db.createObjectStore('records', { keyPath: 'id' });
        };
        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => db.close();
          resolve(db);
        };
        request.onerror = () => reject(request.error || new Error('indexeddb_open_failed'));
        request.onblocked = () => reject(new Error('indexeddb_open_blocked_close_other_tabs'));
      });
      return dbPromise;
    }

    async function read(storeName, key) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const request = tx.objectStore(storeName).get(key);
        let value;
        request.onsuccess = () => { value = request.result || null; };
        request.onerror = () => reject(request.error || new Error('indexeddb_read_failed'));
        tx.oncomplete = () => resolve(value);
        tx.onerror = () => reject(tx.error || new Error('indexeddb_read_failed'));
        tx.onabort = () => reject(tx.error || new Error('indexeddb_read_aborted'));
      });
    }

    async function write(storeName, method, value) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const request = tx.objectStore(storeName)[method](value);
        request.onerror = () => reject(request.error || new Error('indexeddb_write_failed'));
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error('indexeddb_write_failed'));
        tx.onabort = () => reject(tx.error || new Error('indexeddb_write_aborted'));
      });
    }

    return {
      getMeta: () => read('meta', 'vault'),
      putMeta: (value) => write('meta', 'put', value),
      async getRecords() {
        const db = await open();
        return new Promise((resolve, reject) => {
          const tx = db.transaction('records', 'readonly');
          const request = tx.objectStore('records').getAll();
          let rows = [];
          request.onsuccess = () => { rows = request.result || []; };
          request.onerror = () => reject(request.error || new Error('indexeddb_read_failed'));
          tx.oncomplete = () => resolve(rows);
          tx.onerror = () => reject(tx.error || new Error('indexeddb_read_failed'));
          tx.onabort = () => reject(tx.error || new Error('indexeddb_read_aborted'));
        });
      },
      putRecord: (value) => write('records', 'put', value),
      deleteRecord: (id) => write('records', 'delete', id),
      async clearAll() {
        const db = await open();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(['meta', 'records'], 'readwrite');
          tx.objectStore('meta').clear();
          tx.objectStore('records').clear();
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error || new Error('indexeddb_clear_failed'));
          tx.onabort = () => reject(tx.error || new Error('indexeddb_clear_aborted'));
        });
      },
      async close() {
        if (!dbPromise) return;
        const db = await dbPromise.catch(() => null);
        if (db) db.close();
        dbPromise = null;
      },
      async deleteDatabase() {
        await this.close();
        await new Promise((resolve, reject) => {
          const request = idb.deleteDatabase(dbName);
          request.onsuccess = () => resolve(true);
          request.onerror = () => reject(request.error || new Error('indexeddb_delete_failed'));
          request.onblocked = () => reject(new Error('indexeddb_delete_blocked_close_other_tabs'));
        });
      }
    };
  }

  async function deriveKey(passphrase, salt, cryptoImpl, iterations) {
    const material = await cryptoImpl.subtle.importKey(
      'raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']
    );
    return cryptoImpl.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptBytes(key, plaintext, aad, iv, cryptoImpl) {
    const nonce = iv || randomBytes(cryptoImpl, 12);
    const ciphertext = await cryptoImpl.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce, additionalData: encoder.encode(aad), tagLength: 128 },
      key,
      plaintext
    );
    return { iv: nonce, ciphertext: new Uint8Array(ciphertext) };
  }

  async function decryptBytes(key, ciphertext, iv, aad, cryptoImpl) {
    try {
      const plaintext = await cryptoImpl.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: encoder.encode(aad), tagLength: 128 },
        key,
        ciphertext
      );
      return new Uint8Array(plaintext);
    } catch {
      throw new Error('vault_passphrase_or_record_integrity_invalid');
    }
  }

  function validateMeta(meta) {
    if (!meta || meta.id !== 'vault' || meta.version !== 1 ||
        !Number.isInteger(meta.iterations) || meta.iterations < 100000 || meta.iterations > 1000000 ||
        !(meta.salt instanceof Uint8Array) || meta.salt.length !== 16 ||
        !(meta.checkIv instanceof Uint8Array) || meta.checkIv.length !== 12 ||
        !(meta.checkCiphertext instanceof Uint8Array) || meta.checkCiphertext.length < 16) {
      throw new Error('invalid_vault_metadata');
    }
  }

  async function verifyKey(meta, passphrase, cryptoImpl) {
    validateMeta(meta);
    const key = await deriveKey(passphrase, meta.salt, cryptoImpl, meta.iterations);
    const check = await decryptBytes(key, meta.checkCiphertext, meta.checkIv, 'opspilot-vault-check', cryptoImpl);
    if (decoder.decode(check) !== CHECK_TEXT) throw new Error('incorrect_passphrase');
    return key;
  }

  function createVaultInstance(storage, key, cryptoImpl, options) {
    let activeKey = key;
    let lockTimer = null;
    const timeout = Number.isInteger(options && options.autoLockMs)
      ? Math.max(60000, Math.min(options.autoLockMs, 60 * 60 * 1000))
      : 5 * 60 * 1000;

    function assertOpen() {
      if (!activeKey) throw new Error('device_vault_locked');
      touch();
    }

    function touch() {
      if (!activeKey) return false;
      if (lockTimer) clearTimeout(lockTimer);
      lockTimer = setTimeout(() => { void lock(); }, timeout);
      if (lockTimer && typeof lockTimer.unref === 'function') lockTimer.unref();
      return true;
    }

    async function lock() {
      activeKey = null;
      if (lockTimer) clearTimeout(lockTimer);
      lockTimer = null;
      await storage.close();
      return true;
    }

    // Start the inactivity window immediately after vault creation/unlock.
    touch();

    return {
      isUnlocked: () => Boolean(activeKey),
      touch,
      async lock() { return lock(); },
      async save(type, value) {
        assertOpen();
        if (typeof type !== 'string' || !/^[a-z][a-z0-9_-]{0,63}$/.test(type)) throw new Error('invalid_record_type');
        const json = JSON.stringify(value);
        if (typeof json !== 'string' || encoder.encode(json).length > MAX_RECORD_BYTES) throw new Error('record_too_large');
        const id = typeof cryptoImpl.randomUUID === 'function'
          ? cryptoImpl.randomUUID()
          : toBase64(randomBytes(cryptoImpl, 18)).replace(/[+/=]/g, '');
        const createdAt = new Date().toISOString();
        const aad = 'opspilot-device-record-v1:' + id + ':' + type;
        const encrypted = await encryptBytes(activeKey, encoder.encode(json), aad, null, cryptoImpl);
        await storage.putRecord({ id, type, createdAt, iv: encrypted.iv, ciphertext: encrypted.ciphertext });
        return { id, type, createdAt };
      },
      async list(type) {
        assertOpen();
        const rows = await storage.getRecords();
        const filtered = rows.filter(row => !type || row.type === type);
        const values = [];
        for (const row of filtered) {
          if (!row || typeof row.id !== 'string' || typeof row.type !== 'string' ||
              !(row.iv instanceof Uint8Array) || row.iv.length !== 12 ||
              !(row.ciphertext instanceof Uint8Array)) throw new Error('invalid_vault_record');
          const aad = 'opspilot-device-record-v1:' + row.id + ':' + row.type;
          const clear = await decryptBytes(activeKey, row.ciphertext, row.iv, aad, cryptoImpl);
          let value;
          try { value = JSON.parse(decoder.decode(clear)); } catch { throw new Error('invalid_vault_record_payload'); }
          values.push({ id: row.id, type: row.type, createdAt: row.createdAt, value });
        }
        values.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        return values;
      },
      async update(id, type, value) {
        assertOpen();
        if (typeof id !== 'string' || !id) throw new Error('invalid_record_id');
        if (typeof type !== 'string' || !/^[a-z][a-z0-9_-]{0,63}$/.test(type)) throw new Error('invalid_record_type');
        const existing = (await storage.getRecords()).find(row => row && row.id === id);
        if (!existing || existing.type !== type) throw new Error('vault_record_not_found');
        const json = JSON.stringify(value);
        if (typeof json !== 'string' || encoder.encode(json).length > MAX_RECORD_BYTES) throw new Error('record_too_large');
        const aad = 'opspilot-device-record-v1:' + id + ':' + type;
        const encrypted = await encryptBytes(activeKey, encoder.encode(json), aad, null, cryptoImpl);
        await storage.putRecord({ id, type, createdAt: existing.createdAt, iv: encrypted.iv, ciphertext: encrypted.ciphertext });
        return { id, type, createdAt: existing.createdAt };
      },
      async remove(id) {
        assertOpen();
        if (typeof id !== 'string' || !id) throw new Error('invalid_record_id');
        await storage.deleteRecord(id);
        return true;
      },
      async exportBackup() {
        assertOpen();
        const meta = await storage.getMeta();
        const rows = await storage.getRecords();
        return JSON.stringify({
          format: 'opspilot-device-vault-backup',
          version: 1,
          exportedAt: new Date().toISOString(),
          meta: {
            id: meta.id, version: meta.version, iterations: meta.iterations,
            salt: toBase64(meta.salt), checkIv: toBase64(meta.checkIv),
            checkCiphertext: toBase64(meta.checkCiphertext)
          },
          records: rows.map(row => ({
            id: row.id, type: row.type, createdAt: row.createdAt,
            iv: toBase64(row.iv), ciphertext: toBase64(row.ciphertext)
          }))
        });
      },
      async destroy() {
        await lock();
        await storage.deleteDatabase();
        return true;
      }
    };
  }

  async function exists(options) {
    const config = options || {};
    const storage = config.storage || createIndexedDbStorage(config);
    try { return Boolean(await storage.getMeta()); }
    finally { await storage.close(); }
  }

  async function create(options) {
    const config = options || {};
    assertPassphrase(config.passphrase);
    const cryptoImpl = getCrypto(config.crypto);
    const storage = config.storage || createIndexedDbStorage(config);
    if (await storage.getMeta()) {
      await storage.close();
      throw new Error('device_vault_already_exists');
    }
    try {
      const salt = randomBytes(cryptoImpl, 16);
      const key = await deriveKey(config.passphrase, salt, cryptoImpl, PBKDF2_ITERATIONS);
      const check = await encryptBytes(key, encoder.encode(CHECK_TEXT), 'opspilot-vault-check', null, cryptoImpl);
      await storage.putMeta({
        id: 'vault', version: 1, iterations: PBKDF2_ITERATIONS,
        salt, checkIv: check.iv, checkCiphertext: check.ciphertext
      });
      return createVaultInstance(storage, key, cryptoImpl, config);
    } catch (error) {
      await storage.close();
      throw error;
    }
  }

  async function unlock(options) {
    const config = options || {};
    assertPassphrase(config.passphrase);
    const cryptoImpl = getCrypto(config.crypto);
    const storage = config.storage || createIndexedDbStorage(config);
    try {
      const meta = await storage.getMeta();
      if (!meta) throw new Error('device_vault_not_created');
      const key = await verifyKey(meta, config.passphrase, cryptoImpl);
      return createVaultInstance(storage, key, cryptoImpl, config);
    } catch (error) {
      await storage.close();
      throw error;
    }
  }

  async function importBackup(options) {
    const config = options || {};
    assertPassphrase(config.passphrase);
    if (typeof config.backupText !== 'string' || config.backupText.length > MAX_BACKUP_BYTES) {
      throw new Error('invalid_or_oversized_backup');
    }
    const parsed = JSON.parse(config.backupText);
    if (!parsed || parsed.format !== 'opspilot-device-vault-backup' || parsed.version !== 1 ||
        !parsed.meta || !Array.isArray(parsed.records) || parsed.records.length > 5000) {
      throw new Error('invalid_backup_format');
    }
    const cryptoImpl = getCrypto(config.crypto);
    const storage = config.storage || createIndexedDbStorage(config);
    let wroteMetadata = false;
    try {
      if (await storage.getMeta()) throw new Error('device_vault_already_exists');
      const meta = {
        id: parsed.meta.id,
        version: parsed.meta.version,
        iterations: parsed.meta.iterations,
        salt: fromBase64(parsed.meta.salt),
        checkIv: fromBase64(parsed.meta.checkIv),
        checkCiphertext: fromBase64(parsed.meta.checkCiphertext)
      };
      const key = await verifyKey(meta, config.passphrase, cryptoImpl);
      const seen = new Set();
      const records = [];
      for (const item of parsed.records) {
        if (!item || typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(item.id) ||
            typeof item.type !== 'string' || !/^[a-z][a-z0-9_-]{0,63}$/.test(item.type) ||
            typeof item.createdAt !== 'string' || seen.has(item.id)) throw new Error('invalid_backup_record');
        seen.add(item.id);
        const row = { id: item.id, type: item.type, createdAt: item.createdAt,
          iv: fromBase64(item.iv), ciphertext: fromBase64(item.ciphertext) };
        if (row.iv.length !== 12 || row.ciphertext.length < 16 || row.ciphertext.length > MAX_RECORD_BYTES + 16) {
          throw new Error('invalid_backup_record');
        }
        await decryptBytes(key, row.ciphertext, row.iv,
          'opspilot-device-record-v1:' + row.id + ':' + row.type, cryptoImpl);
        records.push(row);
      }
      await storage.putMeta(meta);
      wroteMetadata = true;
      for (const row of records) await storage.putRecord(row);
      return createVaultInstance(storage, key, cryptoImpl, config);
    } catch (error) {
      if (wroteMetadata) await storage.clearAll().catch(() => {});
      await storage.close();
      throw error;
    }
  }

  async function deleteVault(options) {
    const config = options || {};
    const storage = config.storage || createIndexedDbStorage(config);
    return storage.deleteDatabase();
  }

  return {
    create,
    unlock,
    exists,
    importBackup,
    deleteVault,
    createIndexedDbStorage,
    constants: Object.freeze({ DB_NAME, DB_VERSION, PBKDF2_ITERATIONS, MAX_RECORD_BYTES })
  };
});
