'use strict';

function normalizePersonalBossDefeats(personalBossDefeats, legacyBossDefeats = [], completedQuests = []) {
    const bosses = Array.isArray(personalBossDefeats)
        ? personalBossDefeats.filter(name => typeof name === 'string')
        : [];
    if (Array.isArray(legacyBossDefeats)) {
        legacyBossDefeats.forEach(name => {
            if (typeof name !== 'string') return;
            if (name === 'Goblin King' && Array.isArray(completedQuests) && completedQuests.includes('goblin_king')) return;
            bosses.push(name);
        });
    }
    return [...new Set(bosses)];
}

function hasDefeatedBoss(player, bossName) {
    return Array.isArray(player?.personalBossDefeats) && player.personalBossDefeats.includes(bossName);
}

function recordBossDefeat(player, bossName) {
    if (!player || typeof bossName !== 'string') throw new TypeError('A player and boss name are required.');
    player.personalBossDefeats = normalizePersonalBossDefeats(player.personalBossDefeats);
    if (player.personalBossDefeats.includes(bossName)) return false;
    player.personalBossDefeats.push(bossName);
    return true;
}

module.exports = { hasDefeatedBoss, normalizePersonalBossDefeats, recordBossDefeat };
