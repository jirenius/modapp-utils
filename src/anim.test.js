import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as anim from './anim.js';

describe('swipeIn', () => {
	afterEach(() => {
		delete globalThis.window;
	});

	for (const direction of [ -1, 1 ]) {
		it('reverses a swipe from ' + direction * 16 + 'px without jumping', () => {
			let frame;
			globalThis.window = {
				requestAnimationFrame(callback) {
					frame = callback;
					return 1;
				},
				cancelAnimationFrame() {
					frame = null;
				}
			};

			const el = { style: {}};
			const token = anim.swipeOut(el, direction, { duration: 200, distance: 64 });
			frame(1000);
			frame(1100);
			anim.stop(token);
			assert.strictEqual(el.style.left, direction * 16 + 'px');

			anim.swipeIn(el, -direction, { reset: false, duration: 200 });
			frame(1116);
			assert.strictEqual(el.style.left, direction * 16 + 'px');
			assert.strictEqual(el.style.opacity, 0.5);
			frame(1166);
			assert.strictEqual(el.style.left, direction * 4 + 'px');
			assert.strictEqual(el.style.opacity, 0.75);
			frame(1216);
			assert.strictEqual(el.style.left, '');
			assert.strictEqual(el.style.opacity, '');
		});
	}
});
