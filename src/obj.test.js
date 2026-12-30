import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as obj from './obj.js';

describe('obj.equal', () => {
	it('compares values at an empty-string key', () => {
		assert.strictEqual(obj.equal({ '': 1 }, { '': 2 }), false);
		assert.strictEqual(obj.equal({ '': 1 }, { '': 1 }), true);
	});

	it('continues comparing keys after an empty-string key', () => {
		assert.strictEqual(obj.equal({ '': 1, a: 2 }, { '': 1, a: 3 }), false);
	});
});

describe('obj.update', () => {
	it('supports null-prototype sources, targets and property definitions', () => {
		const source = Object.assign(Object.create(null), { count: '5' });
		const target = Object.create(null);
		const count = Object.assign(Object.create(null), { type: 'number', property: 'total' });
		obj.update(target, source, { count });
		assert.strictEqual(target.total, 5);
	});

	it('copies hasOwnProperty as a regular key and ignores inherited values', () => {
		const source = Object.create({ count: 10 });
		source.hasOwnProperty = 'value';
		const copy = obj.copy(source, { hasOwnProperty: 'string', count: 'number' });
		assert.deepStrictEqual(copy, { hasOwnProperty: 'value', count: 0 });
	});
});
