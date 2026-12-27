'use strict';

const test   = require('node:test');
const assert = require('node:assert/strict');

const { getPlayerStats, publicPlayer } = require('../server/utils');

const BASE = { class: 'warrior', level: 1, equipment: {} };

test('speedBonus is 0 without the Swift trait or speed gear', () => {
    assert.equal(getPlayerStats(BASE).speedBonus, 0);
    assert.equal(getPlayerStats({ ...BASE, trait: 'brave' }).speedBonus, 0);
});

test('the Swift trait adds +15% walk speed to stats and the public player', () => {
    const swift = { ...BASE, trait: 'swift' };
    assert.equal(getPlayerStats(swift).speedBonus, 0.15);
    assert.equal(publicPlayer(swift).speedBonus, 0.15);
    assert.equal(publicPlayer(swift).stats.speedBonus, 0.15);
});

test('gear with a speedBonus stacks with Swift', () => {
    const geared = { ...BASE, trait: 'swift', equipment: { head: { id: 'test_boots', speedBonus: 0.1 } } };
    assert.ok(Math.abs(getPlayerStats(geared).speedBonus - 0.25) < 1e-9);
});
