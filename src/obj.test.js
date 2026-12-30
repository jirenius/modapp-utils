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
	it('leaves existing properties and missing defaults untouched when conversion fails', () => {
		const target = { count: 1 };
		const def = { count: 'number', label: 'string', active: 'boolean' };
		assert.throws(() => obj.update(target, { count: '2', active: 'invalid' }, def), /Not a boolean format/);
		assert.deepStrictEqual(target, { count: 1 });

		const changed = obj.update(target, { count: '2', active: 'yes' }, def);
		assert.deepStrictEqual(changed, { count: 1, label: undefined, active: undefined });
		assert.deepStrictEqual(target, { count: 2, label: '', active: true });
		assert.strictEqual(obj.update(target, { count: '2' }, def), null);
	});

	it('does not write to the target before custom assertions pass', () => {
		const target = { total: 1 };
		const def = {
			count: { type: 'number', property: 'total' },
			name: {
				type: 'string',
				assert() {
					assert.deepStrictEqual(target, { total: 1 });
					throw new Error('Invalid name');
				}
			}
		};
		assert.throws(() => obj.update(target, { count: 2, name: '' }, def), /Invalid name/);
		assert.deepStrictEqual(target, { total: 1 });
	});

	it('keeps valid updates and defaults when strict mode is disabled', () => {
		const target = { count: 1, active: true };
		const def = { count: 'number', active: 'boolean', size: { type: 'number', default: 10 }};
		const changed = obj.update(target, { count: '2', active: 'invalid', size: 'bad' }, def, false);
		assert.deepStrictEqual(target, { count: 2, active: true, size: 10 });
		assert.deepStrictEqual(changed, { count: 1, size: undefined });
	});

	it('records the original value once when multiple keys map to the same property', () => {
		const target = { total: 1 };
		const alias = { type: 'number', property: 'total' };
		const def = { count: alias, amount: alias };
		const changed = obj.update(target, { count: '2', amount: '3' }, def);
		assert.deepStrictEqual(target, { total: 3 });
		assert.deepStrictEqual(changed, { total: 1 });
	});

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
