import { it } from 'node:test';
import assert from 'node:assert/strict';
import * as elem from './elem.js';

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
