'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
    addInventoryItem, countInventoryItem, stackInventory, takeInventoryItem,
} = require('../server/inventory');

test('legacy duplicate items and existing quantities normalize into stacks', () => {
    const inventory = stackInventory([
        { id: 'health_potion', type: 'consumable' },
        { id: 'health_potion', type: 'consumable' },
        { id: 'mana_potion', type: 'consumable', quantity: 3 },
    ]);

    assert.deepEqual(inventory.map(item => [item.id, item.quantity]), [
        ['health_potion', 2],
        ['mana_potion', 3],
    ]);
});

test('adding the same item increases its stack but keeps arena supplies separate', () => {
    const inventory = [];
    const potion = { id: 'health_potion', type: 'consumable' };

    addInventoryItem(inventory, potion, 2);
    addInventoryItem(inventory, potion, 3);
    addInventoryItem(inventory, { ...potion, arenaSupply: true }, 5);

    assert.equal(inventory.length, 2);
    assert.equal(countInventoryItem(inventory, 'health_potion'), 10);
    assert.deepEqual(inventory.map(item => [item.arenaSupply === true, item.quantity]), [
        [false, 5],
        [true, 5],
    ]);
    const usedSupply = takeInventoryItem(inventory, 'health_potion', item => item.arenaSupply);
    assert.equal(usedSupply.arenaSupply, true);
    assert.equal(countInventoryItem(inventory, 'health_potion'), 9);
});

test('taking one item decrements its stack and removes only the last item', () => {
    const inventory = stackInventory([
        { id: 'health_potion', type: 'consumable', quantity: 2 },
    ]);

    assert.deepEqual(takeInventoryItem(inventory, 'health_potion'), {
        id: 'health_potion',
        type: 'consumable',
    });
    assert.equal(inventory[0].quantity, 1);
    assert.deepEqual(takeInventoryItem(inventory, 'health_potion'), {
        id: 'health_potion',
        type: 'consumable',
    });
    assert.equal(inventory.length, 0);
});
