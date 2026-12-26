'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const original = process.env.OPS_PILOT_DATA_ENCRYPTION_KEY;
const key = crypto.randomBytes(32).toString('base64url');
process.env.OPS_PILOT_DATA_ENCRYPTION_KEY = key;

const { decryptText, encryptText, getEncryptionKey } = require('../server/server/api/core/data-encryption');

try {
  assert.equal(getEncryptionKey().length, 32);
  const samples = [
    '',
    'plain text',
    'हिंदी और English mixed text',
    'Email subject: invoice received — ₹12,500'
  ];
  for (const sample of samples) {
    const encrypted = encryptText(sample);
    assert.notEqual(encrypted, sample);
    assert.equal(decryptText(encrypted), sample);
  }

  const first = encryptText('same plaintext');
  const second = encryptText('same plaintext');
  assert.notEqual(first, second, 'random IVs must prevent deterministic ciphertext');

  const parts = first.split('.');
  const tampered = parts[0] + '.' + parts[1] + '.' + parts[2] + '.' +
    (parts[3].startsWith('A') ? 'B' : 'A') + parts[3].slice(1);
  assert.throws(() => decryptText(tampered), /authenticate|Unsupported state|unable to/i);

  process.env.OPS_PILOT_DATA_ENCRYPTION_KEY = 'invalid';
  assert.equal(getEncryptionKey(), null);
  assert.throws(() => encryptText('must fail closed'), /data_encryption_not_configured/);
  assert.throws(() => decryptText(first), /data_encryption_not_configured/);

  process.stdout.write('PASS AES-256-GCM run-data encryption, Unicode round trips, randomized IV, tamper detection, and fail-closed key validation.\n');
} finally {
  if (original === undefined) delete process.env.OPS_PILOT_DATA_ENCRYPTION_KEY;
  else process.env.OPS_PILOT_DATA_ENCRYPTION_KEY = original;
}
