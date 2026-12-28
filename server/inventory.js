'use strict';

function quantityOf(item) {
    const quantity = item.quantity ?? 1;
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
        throw new TypeError(`Invalid stack quantity for item ${item.id}.`);
    }
    return quantity;
}

function stackInventory(items = []) {
    if (!Array.isArray(items)) throw new TypeError('Inventory must be an array.');
    const stacks = new Map();

    for (const item of items) {
        if (!item || typeof item.id !== 'string') throw new TypeError('Inventory items must have an id.');
        const key = `${item.id}\u0000${item.arenaSupply ? 'arena' : 'regular'}`;
        const existing = stacks.get(key);
        if (existing) existing.quantity += quantityOf(item);
        else stacks.set(key, { ...item, quantity: quantityOf(item) });
    }

    return [...stacks.values()];
}

function addInventoryItem(inventory, item, quantity = 1) {
    if (!item || typeof item.id !== 'string') throw new TypeError('Inventory items must have an id.');
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
        throw new TypeError('Added item quantity must be a positive integer.');
    }

    const existing = inventory.find(candidate =>
        candidate.id === item.id && Boolean(candidate.arenaSupply) === Boolean(item.arenaSupply));
    if (existing) existing.quantity = quantityOf(existing) + quantity;
    else inventory.push({ ...item, quantity });
    return inventory;
}

function takeInventoryItem(inventory, itemId, predicate = () => true) {
    const index = inventory.findIndex(item => item.id === itemId && predicate(item));
    if (index === -1) return null;

    const stack = inventory[index];
    const quantity = quantityOf(stack);
    const { quantity: _quantity, ...item } = stack;
    if (quantity === 1) inventory.splice(index, 1);
    else stack.quantity = quantity - 1;
    return item;
}

function countInventoryItem(inventory, itemId) {
    return inventory.reduce((total, item) =>
        total + (item.id === itemId ? quantityOf(item) : 0), 0);
}

module.exports = { addInventoryItem, countInventoryItem, stackInventory, takeInventoryItem };
