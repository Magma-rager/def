const { createHash } = require('node:crypto');

const CLOUD_FILE = 'signalbreak-profile-v1.json';
const MAX_BYTES = 2 * 1024 * 1024;
const digest = (content) => createHash('sha256').update(content).digest('hex');
const validSize = (text) => typeof text === 'string' && Buffer.byteLength(text) <= MAX_BYTES;
const apiName = (id) => `SB_${id.toUpperCase()}`;

function steamBridge(client, allowed) {
  const confirmed = new Set();
  const sync = (ids) => {
    if (!client || !Array.isArray(ids) || ids.length > allowed.size) return false;
    let success = true;
    for (const id of ids) {
      if (!allowed.has(id) || confirmed.has(id)) continue;
      try {
        const name = apiName(id);
        if (client.achievement.isActivated(name) || client.achievement.activate(name)) confirmed.add(id);
        else success = false;
      } catch { success = false; }
    }
    return success;
  };
  const read = () => {
    try {
      const cloud = client?.cloud;
      if (!cloud?.isEnabledForAccount() || !cloud.isEnabledForApp()) return { status: 'unavailable' };
      if (!cloud.listFiles().some((file) => file.name === CLOUD_FILE)) return { status: 'empty', token: null };
      const text = cloud.readFile(CLOUD_FILE);
      if (!text || !validSize(text)) return { status: 'error' };
      return { status: 'found', text, token: digest(text) };
    } catch { return { status: 'error' }; }
  };
  const write = (text, expected) => {
    if (!validSize(text)) return 'error';
    const existing = read();
    if (existing.status !== 'empty' && existing.status !== 'found') return existing.status;
    if (existing.token !== expected) return 'changed';
    if (existing.text === text) return 'saved';
    try { return client.cloud.writeFile(CLOUD_FILE, text) ? 'saved' : 'error'; }
    catch { return 'error'; }
  };
  return { available: !!client, sync, read, write };
}

module.exports = { apiName, steamBridge };
