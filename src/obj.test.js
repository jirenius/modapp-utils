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
