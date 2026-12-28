'use strict';

const fs   = require('node:fs');
const path = require('node:path');
const { hasDefeatedBoss } = require('./playerProgress');

function createWorldProgressStore(file) {
    let unlockedKeys = new Set();
    let saved;
    try {
        saved = fs.readFileSync(file, 'utf8');
    } catch (err) {
        if (err.code !== 'ENOENT') throw new Error(`Could not read world progress at ${file}: ${err.message}`);
    }

    if (saved !== undefined) {
        let data;
        try {
            data = JSON.parse(saved);
        } catch (err) {
            throw new Error(`Could not parse world progress at ${file}: ${err.message}`);
        }
        if (!Array.isArray(data?.unlockedKeys) || data.unlockedKeys.some(id => typeof id !== 'string')) {
            throw new Error(`Invalid world progress at ${file}.`);
        }
        unlockedKeys = new Set(data.unlockedKeys);
    }

    function persist(keys) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const tmp = `${file}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify({ unlockedKeys: [...keys] }, null, 2));
        fs.renameSync(tmp, file);
    }

    return {
        isUnlocked: key => unlockedKeys.has(key),
        unlock(key) {
            if (unlockedKeys.has(key)) return false;
            const next = new Set(unlockedKeys);
            next.add(key);
            persist(next);
            unlockedKeys = next;
            return true;
        },
    };
}

function portalLevelError(portal, playerLevel) {
    if (portal.minLevel && playerLevel < portal.minLevel) {
        return `You must reach level ${portal.minLevel} to enter ${portal.label}.`;
    }
    return null;
}

function portalAccessError(portal, player, worldProgress) {
    if (portal.unlockKey && !worldProgress.isUnlocked(portal.unlockKey)) {
        return `The portal to ${portal.label} has not opened yet.`;
    }
    if (portal.requiresBossDefeated && !hasDefeatedBoss(player, portal.requiresBossDefeated)) {
        return `You must defeat the ${portal.requiresBossDefeated} before entering ${portal.label}.`;
    }
    return null;
}

function portalIsUnlocked(portal, player, worldProgress) {
    return portalAccessError(portal, player, worldProgress) === null;
}

module.exports = { createWorldProgressStore, portalAccessError, portalIsUnlocked, portalLevelError };
