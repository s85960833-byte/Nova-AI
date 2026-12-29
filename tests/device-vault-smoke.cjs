'use strict';

const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const vaultApi = require('../device-vault');

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function memoryStorage() {
  const state = { meta: null, records: new Map(), closed: false };
  return {
    state,
    async getMeta() { return clone(state.meta); },
    async putMeta(value) { state.meta = clone(value); return true; },
    async getRecords() { return Array.from(state.records.values(), clone); },
    async putRecord(value) { state.records.set(value.id, clone(value)); return true; },
    async deleteRecord(id) { state.records.delete(id); return true; },
    async clearAll() { state.meta = null; state.records.clear(); return true; },
    async close() { state.closed = true; return true; },
    async deleteDatabase() { state.meta = null; state.records.clear(); state.closed = true; return true; }
  };
}

async function main() {
  const firstStore = memoryStorage();
  const passphrase = 'A-long-device-only-passphrase-2026';
  const vault = await vaultApi.create({ passphrase, storage: firstStore, crypto: webcrypto, autoLockMs: 60000 });
  const saved = await vault.save('specialist_run', {
    agent_id: 'opspilot', input: 'Private sample input', output: 'Private sample result'
  });
  assert.ok(saved.id);
  const stored = Array.from(firstStore.state.records.values())[0];
  const cipherText = Buffer.from(stored.ciphertext).toString('utf8');
  assert.equal(cipherText.includes('Private sample input'), false);
  assert.equal(cipherText.includes('Private sample result'), false);

  const visible = await vault.list('specialist_run');
  assert.equal(visible.length, 1);
  assert.equal(visible[0].value.input, 'Private sample input');
  const updated = await vault.update(saved.id, 'specialist_run', {
    agent_id: 'opspilot', input: 'Updated local sample input', output: 'Updated local sample result'
  });
  assert.equal(updated.createdAt, saved.createdAt, 'updates must preserve the original record creation timestamp');
  const updatedRows = await vault.list('specialist_run');
  assert.equal(updatedRows.length, 1);
  assert.equal(updatedRows[0].value.output, 'Updated local sample result');
  await assert.rejects(() => vault.update('missing-record-id', 'specialist_run', {}), /vault_record_not_found/);
  await vault.lock();
  await assert.rejects(() => vault.list('specialist_run'), /device_vault_locked/);
  await assert.rejects(
    () => vaultApi.unlock({ passphrase: 'wrong-device-passphrase', storage: firstStore, crypto: webcrypto }),
    /vault_passphrase_or_record_integrity_invalid/
  );

  const backupStore = memoryStorage();
  const unlockedSource = await vaultApi.unlock({ passphrase, storage: firstStore, crypto: webcrypto });
  const backup = await unlockedSource.exportBackup();
  assert.equal(backup.includes('Private sample input'), false);
  await unlockedSource.lock();
  const restored = await vaultApi.importBackup({
    backupText: backup, passphrase, storage: backupStore, crypto: webcrypto
  });
  const restoredRows = await restored.list('specialist_run');
  assert.equal(restoredRows.length, 1);
  assert.equal(restoredRows[0].value.output, 'Updated local sample result');
  await restored.destroy();
  assert.equal(backupStore.state.meta, null);
  assert.equal(backupStore.state.records.size, 0);

  const protectedStore = memoryStorage();
  await vaultApi.create({ passphrase, storage: protectedStore, crypto: webcrypto, autoLockMs: 60000 });
  await assert.rejects(
    () => vaultApi.importBackup({ backupText: backup, passphrase, storage: protectedStore, crypto: webcrypto }),
    /device_vault_already_exists/
  );
  assert.ok(protectedStore.state.meta, 'failed import must not erase a pre-existing vault');
  assert.equal(protectedStore.state.records.size, 0);

  const invalidStore = memoryStorage();
  await assert.rejects(
    () => vaultApi.importBackup({ backupText: backup, passphrase: 'incorrect-passphrase', storage: invalidStore, crypto: webcrypto }),
    /vault_passphrase_or_record_integrity_invalid/
  );
  assert.equal(invalidStore.state.records.size, 0);

  const resetStore = memoryStorage();
  const resetVault = await vaultApi.create({ passphrase, storage: resetStore, crypto: webcrypto, autoLockMs: 60000 });
  await resetVault.save('note', { text: 'erase me' });
  await resetVault.destroy();
  assert.equal(resetStore.state.meta, null);
  assert.equal(resetStore.state.records.size, 0);
  assert.throws(() => vaultApi.constants.PBKDF2_ITERATIONS = 1, TypeError);

  process.stdout.write('PASS encrypted device vault: AES-GCM at rest, passphrase unlock, lock, encrypted export/import, tamper-safe restore, and device reset.\\n');
}

main().catch(error => {
  process.stderr.write(String(error && error.stack || error) + '\\n');
  process.exitCode = 1;
});
