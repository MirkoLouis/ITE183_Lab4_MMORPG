'use strict';

const test   = require('node:test');
const assert = require('node:assert/strict');
const fs     = require('node:fs');
const os     = require('node:os');
const path   = require('node:path');

const { createWorldProgressStore, portalAccessError, portalIsUnlocked, portalLevelError } = require('../server/worldProgress');
const { MONSTER_TEMPLATES, MONSTER_SPAWNS, QUESTS, ROOMS } = require('../server/gameData');
const { hasDefeatedBoss, normalizePersonalBossDefeats, recordBossDefeat } = require('../server/playerProgress');

test('portal unlocks persist and are only newly applied once', t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'etheryn-world-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'world-progress.json');

    const progress = createWorldProgressStore(file);
    assert.equal(progress.isUnlocked('goblin-king-defeated'), false);
    assert.equal(progress.unlock('goblin-king-defeated'), true);
    assert.equal(progress.unlock('goblin-king-defeated'), false);
    assert.equal(progress.unlock('another-progression-key'), true);
    const reloaded = createWorldProgressStore(file);
    assert.equal(reloaded.isUnlocked('goblin-king-defeated'), true);
    assert.equal(reloaded.isUnlocked('another-progression-key'), true);
});

test('invalid persisted world progress fails clearly', t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'etheryn-world-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'world-progress.json');
    fs.writeFileSync(file, '{broken');

    assert.throws(() => createWorldProgressStore(file), /Could not parse world progress/);
});

test('portal level requirements reject under-level players but permit level five', () => {
    const portal = { label: 'Gloamroot Thicket', minLevel: 5 };
    assert.match(portalLevelError(portal, 4), /level 5/);
    assert.equal(portalLevelError(portal, 5), null);
    assert.equal(portalLevelError({ label: 'Deeper Forest' }, 1), null);
});

test('boss defeats are recorded per hero and only personal credit unlocks portals', () => {
    const portal = { requiresBossDefeated: 'Goblin King' };
    const hero = { personalBossDefeats: [] };
    const otherHero = { personalBossDefeats: [] };
    const progress = { isUnlocked: () => true };

    assert.equal(portalIsUnlocked(portal, hero, progress), false);
    assert.equal(recordBossDefeat(hero, 'Goblin King'), true);
    assert.equal(recordBossDefeat(hero, 'Goblin King'), false);
    assert.equal(hasDefeatedBoss(hero, 'Goblin King'), true);
    assert.equal(portalIsUnlocked(portal, hero, progress), true);
    assert.equal(portalIsUnlocked(portal, otherHero, progress), false);
    assert.equal(portalIsUnlocked(portal, { completedQuests: ['goblin_king'] }, progress), false);
    assert.equal(portalIsUnlocked(portal, { defeatedBosses: ['Goblin King'] }, progress), false);
    assert.deepEqual(normalizePersonalBossDefeats([]), []);
    assert.deepEqual(normalizePersonalBossDefeats(['Goblin King', 'Goblin King']), ['Goblin King']);
    assert.deepEqual(normalizePersonalBossDefeats(undefined), []);
    assert.deepEqual(normalizePersonalBossDefeats(undefined, ['Goblin King']), ['Goblin King']);
    assert.deepEqual(normalizePersonalBossDefeats(undefined, ['Goblin King'], ['goblin_king']), []);
});

test('Gloamroot spawns regular enemies and Thornheart Ancient has its own lair', () => {
    const roomId = 'gloamroot-thicket';
    const spawns = MONSTER_SPAWNS[roomId];
    assert.ok(spawns.some(spawn => spawn.template === 'Gloam Spider'));
    assert.ok(spawns.some(spawn => spawn.template === 'Briar Treant'));
    assert.ok(spawns.every(spawn => spawn.template !== 'Thornheart Ancient'));
    assert.ok(spawns.every(spawn => MONSTER_TEMPLATES[spawn.template]));
    assert.deepEqual(MONSTER_SPAWNS['thornheart-hollow'].map(spawn => spawn.template), ['Thornheart Ancient']);
    assert.ok(MONSTER_TEMPLATES['Blighted Goblin'].xp > MONSTER_TEMPLATES.Goblin.xp);
    assert.ok(MONSTER_TEMPLATES['Blighted Goblin'].gold > MONSTER_TEMPLATES.Goblin.gold);
    assert.equal(QUESTS.thornheart.objective.target, 'Thornheart Ancient');
    assert.equal(QUESTS.thornheart.requires, 'goblin_king');
    assert.match(QUESTS.thornheart.description, /Thornheart Hollow/);
});

test('desert progression routes through mummies and a boss lair to the dangerous sands', () => {
    const townPortal = ROOMS['etheryn-town'].portals.find(entry => entry.id === 'portal-saffron-dunes');
    assert.equal(townPortal.to, 'saffron-dunes');
    assert.equal(townPortal.requiresBossDefeated, 'Goblin King');
    assert.equal(townPortal.showWhenLocked, true);
    assert.match(portalAccessError(townPortal, { personalBossDefeats: [] }, {
        isUnlocked: () => true,
    }), /defeat the Goblin King/);
    assert.ok(ROOMS['saffron-dunes'].portals.some(entry => entry.to === 'etheryn-town'));
    assert.equal(ROOMS['saffron-dunes'].exits.right, 'sunken-necropolis');
    assert.equal(ROOMS['sunken-necropolis'].exits.left, 'saffron-dunes');
    assert.equal(ROOMS['sunken-necropolis'].exits.right, null);
    const scarredPortal = ROOMS['sunken-necropolis'].portals.find(entry => entry.to === 'scarred-sands');
    assert.equal(scarredPortal.minLevel, 10);
    assert.equal(scarredPortal.requiresBossDefeated, 'Mummy Pharaoh');
    assert.equal(portalIsUnlocked(scarredPortal, { personalBossDefeats: [] }, {
        isUnlocked: () => true,
    }), false);
    assert.equal(portalIsUnlocked(scarredPortal, { personalBossDefeats: ['Mummy Pharaoh'] }, {
        isUnlocked: () => true,
    }), true);
    assert.match(portalLevelError(scarredPortal, 9), /level 10/);
    assert.equal(portalLevelError(scarredPortal, 10), null);
    assert.equal(ROOMS['scarred-sands'].exits.left, null);
    assert.equal(ROOMS['scarred-sands'].exits.right, 'scorched-burrow');
    assert.ok(ROOMS['scarred-sands'].portals.some(entry => entry.to === 'sunken-necropolis'));
    assert.equal(ROOMS['scorched-burrow'].exits.left, 'scarred-sands');

    assert.ok(MONSTER_SPAWNS['saffron-dunes'].length > 0);
    assert.ok(MONSTER_SPAWNS['saffron-dunes'].every(spawn => spawn.template === 'Mummy'));
    assert.deepEqual(MONSTER_SPAWNS['sunken-necropolis'].map(spawn => spawn.template), ['Mummy Pharaoh']);
    assert.ok(MONSTER_SPAWNS['scarred-sands'].some(spawn => spawn.template === 'Sand Scorpion'));
    assert.ok(MONSTER_SPAWNS['scarred-sands'].some(spawn => spawn.template === 'Sand Snake'));
    assert.deepEqual(MONSTER_SPAWNS['scorched-burrow'].map(spawn => spawn.template), ['Scorpion Monarch']);

    for (const spawns of Object.values(MONSTER_SPAWNS)) {
        assert.ok(spawns.every(spawn => MONSTER_TEMPLATES[spawn.template]));
    }
    assert.ok(MONSTER_TEMPLATES['Mummy Pharaoh'].maxHp > MONSTER_TEMPLATES['Goblin King'].maxHp);
    assert.ok(MONSTER_TEMPLATES['Scorpion Monarch'].maxHp > MONSTER_TEMPLATES['Mummy Pharaoh'].maxHp);
    assert.ok(MONSTER_TEMPLATES['Sand Scorpion'].xp > MONSTER_TEMPLATES.Mummy.xp);
    assert.ok(MONSTER_TEMPLATES['Sand Snake'].gold > MONSTER_TEMPLATES.Mummy.gold);
});

test('Gloamroot portal is gated and Thornheart Hollow connects by room edges', () => {
    const portal = ROOMS['deeper-forest'].portals.find(entry => entry.id === 'portal-gloamroot');
    assert.equal(portal.minLevel, 5);
    assert.equal(portal.unlockKey, 'goblin-king-defeated');
    assert.equal(portal.requiresBossDefeated, 'Goblin King');
    assert.equal(portalIsUnlocked(portal, { personalBossDefeats: [] }, {
        isUnlocked: () => true,
    }), false);
    assert.equal(portalIsUnlocked(portal, {
        defeatedBosses: ['Goblin King'],
        completedQuests: ['goblin_king'],
    }, {
        isUnlocked: () => true,
    }), false);
    assert.equal(portalIsUnlocked(portal, { personalBossDefeats: ['Goblin King'] }, {
        isUnlocked: () => false,
    }), false);
    assert.equal(portalIsUnlocked(portal, { personalBossDefeats: ['Goblin King'] }, {
        isUnlocked: () => true,
    }), true);
    assert.ok(ROOMS['gloamroot-thicket'].portals.some(entry => entry.to === 'deeper-forest'));
    assert.equal(ROOMS['gloamroot-thicket'].exits.right, 'thornheart-hollow');
    assert.equal(ROOMS['thornheart-hollow'].exits.left, 'gloamroot-thicket');
    assert.equal(ROOMS['gloamroot-thicket'].portals.some(entry => entry.to === 'thornheart-hollow'), false);
    assert.equal(ROOMS['thornheart-hollow'].portals.some(entry => entry.to === 'gloamroot-thicket'), false);
});
