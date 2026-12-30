import { it } from 'node:test';
import assert from 'node:assert/strict';
import * as elem from './elem.js';

it('elem.create applies only own attributes even when hasOwnProperty is shadowed', t => {
	const attributes = Object.create({ inherited: 'ignored' });
	attributes.hasOwnProperty = 'value';
	const applied = {};
	globalThis.document = {
		createElement: () => ({
			setAttribute(key, value) {
				applied[key] = value;
			}
		})
	};
	t.after(() => {
		delete globalThis.document;
	});

	elem.create('div', { attributes });
	assert.deepStrictEqual(applied, { hasOwnProperty: 'value' });
});

it('elem.create and elem.remove support null-prototype event maps', t => {
	globalThis.document = { createElement: () => new EventTarget() };
	t.after(() => {
		delete globalThis.document;
	});
	let clicks = 0;
	const events = Object.create(null);
	events.click = () => clicks++;
	const child = elem.create('button', { events });
	child.dispatchEvent(new Event('click'));
	assert.strictEqual(clicks, 1);
	elem.remove(child, { events });
	child.dispatchEvent(new Event('click'));
	assert.strictEqual(clicks, 1);
});

it('elem.remove detaches the child and unregisters the supplied listeners', () => {
	const child = new EventTarget();
	child.parentNode = {
		removeChild(node) {
			node.parentNode = null;
			return node;
		}
	};
	let clicks = 0;
	const events = { click: () => clicks++ };
	child.addEventListener('click', events.click);
	child.dispatchEvent(new Event('click'));

	assert.strictEqual(elem.remove(child, { events }), child);
	assert.strictEqual(child.parentNode, null);
	child.dispatchEvent(new Event('click'));
	assert.strictEqual(clicks, 1);
});
