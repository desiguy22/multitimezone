const crypto = require('crypto');

// Simple license key validation using a known prefix + hash scheme
// In production, this would validate against a server or use a more robust scheme

const SECRET = 'zonetab-2026-secure-key-v1';

function validateKey(key) {
  if (!key || typeof key !== 'string') {
    return { valid: false, reason: 'Invalid key format' };
  }

  // Format: ZT-XXXX-XXXX-XXXX where XXXX are hex characters
  const match = key.match(/^ZT-([A-F0-9]{4})-([A-F0-9]{4})-([A-F0-9]{4})$/);
  if (!match) {
    return { valid: false, reason: 'Invalid key format. Expected: ZT-XXXX-XXXX-XXXX' };
  }

  const keyBody = match[1] + match[2] + match[3];

  // The last 4 hex chars must match the hash of the first 8 + secret
  const first8 = keyBody.substring(0, 8);
  const last4 = keyBody.substring(8, 12);
  const expectedHash = generateHash(first8);

  if (last4 !== expectedHash.substring(0, 4)) {
    return { valid: false, reason: 'Invalid license key' };
  }

  return { valid: true };
}

function generateHash(data) {
  return crypto.createHash('sha256').update(data + SECRET).digest('hex').toUpperCase();
}

// Generate a valid key (for admin/testing use)
function generateKey() {
  const first8 = crypto.randomBytes(4).toString('hex').toUpperCase();
  const hash = generateHash(first8);
  const last4 = hash.substring(0, 4);
  return `ZT-${first8.substring(0, 4)}-${first8.substring(4, 8)}-${last4}`;
}

module.exports = { validateKey, generateKey };
