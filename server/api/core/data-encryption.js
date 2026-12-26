'use strict';

const crypto = require('node:crypto');

const PREFIX = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_ENV = 'OPS_PILOT_DATA_ENCRYPTION_KEY';

function getEncryptionKey() {
  const encoded = String(process.env[KEY_ENV] || '').trim();
  if (!encoded || !/^[A-Za-z0-9_-]{43}$/.test(encoded)) return null;
  try {
    const key = Buffer.from(encoded, 'base64url');
    return key.length === 32 ? key : null;
  } catch {
    return null;
  }
}

function encryptText(value) {
  const key = getEncryptionKey();
  if (!key) throw new Error('data_encryption_not_configured');
  if (typeof value !== 'string') throw new TypeError('text_required');
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [PREFIX, iv.toString('base64url'), tag.toString('base64url'), ciphertext.toString('base64url')].join('.');
}

function decryptText(value) {
  const key = getEncryptionKey();
  if (!key) throw new Error('data_encryption_not_configured');
  if (typeof value !== 'string') throw new TypeError('encrypted_text_required');
  const parts = value.split('.');
  if (parts.length !== 4 || parts[0] !== PREFIX) throw new Error('unsupported_ciphertext_format');
  const iv = Buffer.from(parts[1], 'base64url');
  const tag = Buffer.from(parts[2], 'base64url');
  const ciphertext = Buffer.from(parts[3], 'base64url');
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw new Error('invalid_ciphertext');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

module.exports = { decryptText, encryptText, getEncryptionKey };
