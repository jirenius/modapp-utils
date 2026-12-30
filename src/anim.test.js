import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as anim from './anim.js';

let frame;

beforeEach(() => {
	globalThis.window = {
		requestAnimationFrame(callback) {
			frame = callback;
			return 1;
		},
		cancelAnimationFrame() {
			frame = null;
		}
	};
});

afterEach(() => {
	frame = null;
	delete globalThis.window;
});

describe('fade', () => {
	for (const [ opacity, origin ] of [
		[ 'var(--alpha)', 1 ],
		[ '', 1 ],
		[ undefined, 1 ],
		[ '0', 0 ],
		[ '0.5', 0.5 ]
	]) {
		it('starts at ' + origin + ' for inline opacity ' + JSON.stringify(opacity), () => {
			window.getComputedStyle = () => assert.fail('Unexpected computed style lookup');
			const el = { style: { opacity }};
			const target = origin === 0 ? 1 : 0;
			const token = anim.fade(el, target, { duration: 200 });
			frame(1000);
			assert.strictEqual(el.style.opacity, origin);
			frame(1200);
			assert.strictEqual(el.style.opacity, target);
			assert.strictEqual(anim.stop(token), false);
		});
	}
});

describe('zero duration', () => {
	it('finishes a fade on the first frame and calls the callback once', () => {
		const el = { style: { opacity: '1' }};
		let calls = 0;
		const token = anim.fade(el, 0, { duration: 0, callback: () => calls++ });
		assert.strictEqual(calls, 0);
		frame(1000);
		assert.strictEqual(el.style.opacity, 0);
		assert.strictEqual(calls, 1);
		assert.strictEqual(anim.stop(token), false);
	});

	it('finishes a fade when the target opacity already matches', () => {
		const el = { style: { opacity: '0.5' }};
		const token = anim.fade(el, 0.5);
		frame(1000);
		assert.strictEqual(el.style.opacity, 0.5);
		assert.strictEqual(anim.stop(token), false);
	});

	for (const [ name, opacity ] of [[ 'swipeIn', '' ], [ 'swipeOut', 0 ]]) {
		it('finishes ' + name + ' on the first frame', () => {
			const el = { style: {}};
			const token = anim[name](el, 1, { duration: 0 });
			frame(1000);
			assert.strictEqual(el.style.opacity, opacity);
			assert.strictEqual(el.style.left, '');
			assert.strictEqual(anim.stop(token), false);
		});
	}

	it('finishes a slide on the first frame after measurement', () => {
		const el = { style: {}, offsetHeight: 40, offsetWidth: 100 };
		const token = anim.slideVertical(el, false, { duration: 0 });
		frame(1000);
		frame(1016);
		assert.strictEqual(el.style.display, 'none');
		assert.strictEqual(el.style.height, '');
		assert.strictEqual(anim.stop(token), false);
	});
});

describe('animation duration', () => {
	for (const [ name, arg ] of [
		[ 'fade', 0 ],
		[ 'swipeIn', 1 ],
		[ 'swipeOut', 1 ],
		[ 'slideVertical', false ],
		[ 'slideHorizontal', false ]
	]) {
		for (const duration of [ -1, NaN, Infinity, -Infinity ]) {
			it(name + ' treats ' + duration + ' as zero duration', () => {
				const el = { style: {}, offsetHeight: 40, offsetWidth: 100 };
				let calls = 0;
				const token = anim[name](el, arg, { duration, callback: () => calls++ });
				if (name.startsWith('slide')) frame(1000); // Measure the element.
				assert.strictEqual(calls, 0);
				const step = frame;
				frame = null;
				step(1016);
				assert.strictEqual(calls, 1);
				assert.strictEqual(frame, null);
				assert.strictEqual(anim.stop(token), false);
			});
		}
	}

	it('keeps the default duration when omitted and scales it by opacity', () => {
		const el = { style: { opacity: '0.5' }};
		const token = anim.fade(el, 0);
		frame(1000);
		frame(1050);
		assert.strictEqual(el.style.opacity, 0.25);
		frame(1100);
		assert.strictEqual(el.style.opacity, 0);
		assert.strictEqual(anim.stop(token), false);
	});
});

describe('swipe distance', () => {
	for (const [ name, defaultMidpoint ] of [[ 'swipeIn', '-16px' ], [ 'swipeOut', '16px' ]]) {
		it(name + ' fades without moving when distance is zero', () => {
			const el = { style: {}};
			anim[name](el, 1, { duration: 200, distance: 0 });
			frame(1000);
			frame(1100);
			assert.strictEqual(el.style.left, '0px');
			assert.strictEqual(el.style.opacity, 0.5);
		});

		it(name + ' defaults to 64px when distance is omitted', () => {
			const el = { style: {}};
			anim[name](el, 1, { duration: 200 });
			frame(1000);
			frame(1100);
			assert.strictEqual(el.style.left, defaultMidpoint);
		});
	}
});

describe('swipeIn', () => {
	for (const direction of [ -1, 1 ]) {
		it('reverses a swipe from ' + direction * 16 + 'px without jumping', () => {
			const el = { style: {}};
			const token = anim.swipeOut(el, direction, { duration: 200, distance: 64 });
			frame(1000);
			frame(1100);
			assert.strictEqual(anim.stop(token), true);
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

function slideStyle(style) {
	// Keep cssText non-enumerable so the snapshot contains only inline properties.
	return Object.defineProperty(style, 'cssText', {
		get() {
			return JSON.stringify(this);
		},
		set(value) {
			for (const key of Object.keys(this)) this[key] = '';
			Object.assign(this, JSON.parse(value || '{}'));
		}
	});
}

it('preserves inline styles when a slide is cancelled and restarted in the same frame', () => {
	const style = slideStyle({ color: 'red', padding: '8px' });
	const el = { style, offsetHeight: 40, offsetWidth: 100 };
	const first = anim.slideVertical(el, true);
	anim.stop(first);
	anim.slideVertical(el, false, { duration: 200 });

	frame(1000);
	assert.strictEqual(style.color, 'red');
	assert.strictEqual(style.padding, '8px');
	assert.strictEqual(el.style.height, '40px');
	frame(1016);
	frame(1216);
	assert.strictEqual(el.style.display, 'none');
	assert.strictEqual(style.color, 'red');
	assert.strictEqual(style.padding, '8px');
});

for (const [ name, animated, preserved ] of [
	[ 'slideVertical', 'height', 'width' ],
	[ 'slideHorizontal', 'width', 'height' ]
]) {
	it(name + ' starts hidden elements collapsed on the measurement frame with reset disabled', () => {
		const style = slideStyle({ display: 'none' });
		const el = { style, offsetHeight: 100, offsetWidth: 100 };
		anim[name](el, true, { reset: false, duration: 200 });

		frame(1000);
		assert.strictEqual(style.display, '');
		assert.strictEqual(style[animated], '0px');
		assert.strictEqual(style.opacity, 0);
		frame(1016);
		assert.strictEqual(style[animated], '0px');
		assert.strictEqual(style.opacity, 0);
		frame(1116);
		assert.strictEqual(style[animated], '75px');
		assert.strictEqual(style.opacity, 0.5);
		frame(1216);
		assert.strictEqual(style[animated], '');
		assert.strictEqual(style.opacity, '');
		assert.strictEqual(style.display, '');
	});

	it(name + ' measures the slide with the inline ' + preserved + ' applied', () => {
		const style = slideStyle({
			[animated]: '20px',
			[preserved]: '100px',
			display: 'none'
		});
		const offset = animated === 'height' ? 'offsetHeight' : 'offsetWidth';
		const el = {
			style,
			get [offset]() {
				if (style.display === 'none') return 0;
				if (style[animated]) return parseFloat(style[animated]);
				return style[preserved] === '100px' ? 440 : 80;
			}
		};
		// A cancelled measurement on the other axis must leave this constraint intact.
		const other = name === 'slideVertical' ? 'slideHorizontal' : 'slideVertical';
		anim.stop(anim[other](el, true));
		anim[name](el, true, { duration: 200 });
		frame(1000);
		frame(1016);
		frame(1116);
		// At half time the easing curve reaches 75% of the measured size.
		assert.strictEqual(style[animated], '330px');
		frame(1216);
		assert.strictEqual(el[offset], 440);
	});

	it(name + ' reverses a partially hidden slide without jumping after measurement', () => {
		const style = slideStyle({});
		const el = { style };
		window.getComputedStyle = () => ({ [animated]: style[animated] || '100px' });
		const token = anim[name](el, false, { duration: 200 });
		frame(1000);
		frame(1016);
		frame(1116);
		assert.strictEqual(anim.stop(token), true);
		assert.strictEqual(style[animated], '25px');
		assert.strictEqual(style.opacity, 0.5);

		anim[name](el, true, { reset: false, duration: 200 });
		frame(1132);
		assert.strictEqual(style[animated], '25px');
		assert.strictEqual(style.opacity, 0.5);
		frame(1148);
		assert.strictEqual(style[animated], '25px');
		assert.strictEqual(style.opacity, 0.5);
		frame(1248);
		assert.strictEqual(style[animated], '');
		assert.strictEqual(style.opacity, '');
		assert.strictEqual(style.display, '');
	});

	it(name + ' excludes padding from the animated content-box size', () => {
		const el = { style: { padding: '10px' }, offsetHeight: 120, offsetWidth: 120 };
		window.getComputedStyle = () => ({ [animated]: '100px' });
		anim[name](el, false, { duration: 200 });
		frame(1000);
		assert.strictEqual(el.style[animated], '100px');
		frame(1016);
		frame(1216);
	});

	it(name + ' preserves inline ' + preserved + ' on completion', () => {
		const el = { style: { [preserved]: '75%' }, offsetHeight: 40, offsetWidth: 100 };
		anim[name](el, false, { duration: 200 });
		frame(1000);
		frame(1016);
		frame(1216);
		assert.strictEqual(el.style[animated], '');
		assert.strictEqual(el.style[preserved], '75%');

		// Hiding an already hidden element completes immediately.
		anim[name](el, false, { reset: false });
		assert.strictEqual(el.style[preserved], '75%');
	});
}

describe('stop', () => {
	for (const name of [ 'swipeIn', 'swipeOut' ]) {
		it('returns false once ' + name + ' completes', () => {
			let active;
			const token = anim[name]({ style: {}}, 1, {
				duration: 200,
				callback: () => {
					active = anim.stop(token);
				}
			});
			frame(1000);
			frame(1200);
			assert.strictEqual(active, false);
			assert.strictEqual(anim.stop(token), false);
		});
	}

	it('returns false when a slide is already at its target', () => {
		const el = { style: { display: 'none' }};
		const token = anim.slideVertical(el, false, { reset: false });
		assert.strictEqual(anim.stop(token), false);
	});
});
