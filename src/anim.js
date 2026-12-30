/**
 * A module with animation helper functions
 */

const FADE_DURATION = 200;
const SWIPE_DISTANCE = 64;

let animate = function(progress, duration, step, done, token) {
	if (progress === 1) {
		done();
		return null;
	}

	let startProgress = progress;
	let start = null;
	token = token || {};
	let cb = function(timestamp) {
		if (!start) {
			start = timestamp - duration * startProgress;
		}

		progress = duration === 0 ? 1 : (timestamp - start) / duration;
		if (progress >= 1) {
			delete token.requestId;
			return done();
		}

		step(progress);
		token.requestId = window.requestAnimationFrame(cb);
	};

	token.requestId = window.requestAnimationFrame(cb);
	return token;
};

let resetSlideStyles = function(el, show, prop) {
	el.style.opacity = '';
	el.style[prop] = '';
	el.style.overflow = '';
	el.style.display = show ? '' : 'none';
};

let slideDone = function(el, show, prop, callback) {
	resetSlideStyles(el, show, prop);
	if (callback) {
		callback();
	}
	return null;
};


let invert = function(v, ok) {
	return ok ? 1 - v : v;
};

let easeOut = function(p) {
	return 1 - (1 - p) * (1 - p);
};

let getSlideSize = function(el, prop) {
	// Use the CSS dimension we can write back without adding padding or borders twice.
	let size = window.getComputedStyle && window.getComputedStyle(el)[prop];
	if (size && size.endsWith('px')) return parseFloat(size);
	return prop === 'height' ? el.offsetHeight : el.offsetWidth;
};

let pendingSlides = null;
let measureSlide = function(el, prop, token, cb) {
	let slide = { el, prop, token, cb };
	if (pendingSlides !== null) {
		pendingSlides.push(slide);
		return;
	}

	pendingSlides = [ slide ];
	window.requestAnimationFrame(() => {
		let slides = pendingSlides.filter(s => s.token.requestId);
		pendingSlides = null;
		// Measure the visible end state with the perpendicular dimension intact.
		for (let s of slides) {
			s.cssText = s.el.style.cssText;
			resetSlideStyles(s.el, true, s.prop);
		}

		for (let s of slides) {
			s.size = getSlideSize(s.el, s.prop);
		}

		// Restore in reverse so the first snapshot wins for repeated elements.
		for (let i = slides.length - 1; i >= 0; i--) {
			let s = slides[i];
			s.el.style.cssText = s.cssText;
		}

		for (let s of slides) {
			s.cb(s.size);
		}
	});
};

/**
 * Fades the opacity of an element with the duration based on the elements current opacity.
 * @param {HTMLElement} el HTML element to fade.
 * @param {number} opacity Opacity to fade to.
 * @param {object} [opt] Optional parameters
 * @param {number} [opt.duration] Optional fade duration in milliseconds, measured when going from 0 to 1 opacity.
 * @param {function} [opt.callback] Optional callback function once the animation is complete.
 * @returns {object} Animation token
 */
export let fade = function(el, opacity, opt = {}) {
	let callback = opt.callback || null;
	let origin = Number(el.style.opacity || 1);
	if (!Number.isFinite(origin)) origin = 1;

	// Calculate start time relative to start opacity.
	let duration = (typeof opt.duration == 'number' ? opt.duration : FADE_DURATION) * Math.abs(origin - opacity);
	return animate(
		0,
		duration,
		function(p) {
			el.style.opacity = p * opacity + (1 - p) * origin;
		},
		function() {
			el.style.opacity = opacity;
			if (callback) {
				callback();
			}
		}
	);
};

/**
 * Swipes an element out to the side while fading it out.
 * @param {HTMLElement} el HTML element to swipe out.
 * @param {number} direction Direction to swipe. -1 for left, 0 for fade only, and 1 for right.
 * @param {object=} opt Optional parameters
 * @param {number=} opt.duration Optional fade duration in milliseconds.
 * @param {number=} opt.distance Optional swipe distance in pixels.
 * @param {number=} opt.reset Optional reset flag. If true, opacity and position will be reset. If false, animation will continue from current position and opacity. Default is true.
 * @param {function=} opt.callback Optional callback function once the animation is complete.
 * @returns {object} Animation token
 */
export let swipeOut = function(el, direction, opt = {}) {
	let callback = opt.callback || null;
	let startProgress = 0;
	let basePos = 0;
	let dirDist = direction * (typeof opt.distance == 'number' ? opt.distance : SWIPE_DISTANCE);
	if (opt.reset !== undefined ? opt.reset : true) {
		el.style.opacity = '';
		el.style.left = '';
	} else {
		startProgress = el.style.opacity ? 1 - parseFloat(el.style.opacity) : 0;
		if (startProgress == 1) {
			if (callback) callback();
			return null;
		}
		// The assumed position from where the swipe animation started
		basePos = (el.style.left ? parseFloat(el.style.left) : 0) - dirDist * startProgress * startProgress;
	}

	let duration = typeof opt.duration == 'number' ? opt.duration : FADE_DURATION;
	let start = null;
	let token = {};
	let step = function(timestamp) {
		// Calculate start time relative to start opacity.
		if (!start) start = timestamp - duration * startProgress;
		let progress = duration === 0 ? 1 : (timestamp - start) / duration;
		if (progress >= 1) {
			delete token.requestId;
			el.style.opacity = 0;
			if (callback) callback();
			return;
		}

		el.style.opacity = 1 - progress;
		el.style.left = (basePos + dirDist * progress * progress) + 'px';
		token.requestId = window.requestAnimationFrame(step);
	};

	token.requestId = window.requestAnimationFrame(step);
	return token;
};

/**
 * Swipes an element in from the side while fading it in.
 * @param {HTMLElement} el HTML element to swipe in.
 * @param {number} direction Direction to swipe. -1 for left, 0 for fade only, and 1 for right. Ignored if opt.reset is false.
 * @param {object=} opt Optional parameters
 * @param {number=} opt.duration Optional fade duration in milliseconds.
 * @param {number=} opt.distance Optional swipe distance in pixels.
 * @param {number=} opt.reset Optional reset flag. If true, opacity and position will be reset. If false, animation will continue from current position and opacity. Default is true.
 * @param {function=} opt.callback Optional callback function once the animation is complete.
 * @returns {object} Animation token
 */
export let swipeIn = function(el, direction, opt = {}) {
	let callback = opt.callback || null;
	let startProgress = 0;
	let startLeft;

	if (opt.reset !== undefined ? opt.reset : true) {
		startLeft = -direction * (typeof opt.distance == 'number' ? opt.distance : SWIPE_DISTANCE);
		el.style.opacity = 0;
	} else {
		startProgress = el.style.opacity ? parseFloat(el.style.opacity) : 1;
		if (startProgress == 1) {
			if (callback) callback();
			return null;
		}
		startLeft = el.style.left ? parseFloat(el.style.left) : 0;
	}

	let duration = typeof opt.duration == 'number' ? opt.duration : FADE_DURATION;
	let start = null;
	let token = {};
	let step = function(timestamp) {
		if (start === null) start = timestamp;
		let progress = duration === 0 ? 1 : startProgress + (timestamp - start) / duration;
		if (progress >= 1) {
			delete token.requestId;
			el.style.opacity = '';
			el.style.left = '';
			if (callback) callback();
			return;
		}

		// Ease from the current offset over the remaining part of the fade.
		let remaining = (1 - progress) / (1 - startProgress);
		el.style.opacity = progress;
		el.style.left = (startLeft * remaining * remaining) + 'px';
		token.requestId = window.requestAnimationFrame(step);
	}.bind(this);

	token.requestId = window.requestAnimationFrame(step);
	return token;
};

/**
 * Slides an element vertically while fading it in.
 * @param {HTMLElement} el HTML element to slide up/down.
 * @param {boolean} show Flag if element should be slide up (show), will slide down (hide) if false.
 * @param {object} [opt] Optional parameters
 * @param {number} [opt.duration] Optional fade duration in milliseconds.
 * @param {number} [opt.reset] Optional reset flag. If true, opacity and position will be reset. If false, animation will continue from current height and opacity. Default is true.
 * @param {function} [opt.callback] Optional callback function once the animation is complete.
 * @returns {object} Animation token
 */
export let slideVertical = function (el, show, opt) {
	return internalSlide(false, el, show, opt);
};

/**
 * Slides an element horizontally while fading it in.
 * @param {HTMLElement} el HTML element to slide up/down.
 * @param {boolean} show Flag if element should be slide up (show), will slide down (hide) if false.
 * @param {object} [opt] Optional parameters
 * @param {number} [opt.duration] Optional fade duration in milliseconds.
 * @param {number} [opt.reset] Optional reset flag. If true, opacity and position will be reset. If false, animation will continue from current height and opacity. Default is true.
 * @param {function} [opt.callback] Optional callback function once the animation is complete.
 * @returns {object} Animation token
 */
export let slideHorizontal = function(el, show, opt) {
	return internalSlide(true, el, show, opt);
};

/**
 * Slides an element horizontally while fading it in.
 * @param {boolean} hori Flag if slide should be horizontal instead of vertical.
 * @param {HTMLElement} el HTML element to slide up/down.
 * @param {boolean} show Flag if element should be slide up (show), will slide down (hide) if false.
 * @param {object} [opt] Optional parameters
 * @param {number} [opt.duration] Optional fade duration in milliseconds.
 * @param {number} [opt.reset] Optional reset flag. If true, opacity and position will be reset. If false, animation will continue from current height and opacity. Default is true.
 * @param {function} [opt.callback] Optional callback function once the animation is complete.
 * @returns {object} Animation token
 * @private
 */
let internalSlide = function (hori, el, show, opt = {}) {
	let token = { requestId: true };
	let progress = 0;
	let origin, target, d, e;
	let reset = opt.reset !== undefined ? opt.reset : true;
	let prop = hori ? 'width' : 'height';

	let startSlide = dim => {
		if (!token.requestId) {
			return;
		}

		// Collapse hidden elements before clearing display on the measurement frame.
		if (reset || (show && el.style.display === 'none')) {
			el.style.opacity = show ? 0 : 1;
			target = show ? dim : 0;
			origin = show ? 0 : dim;
			el.style[prop] = origin + 'px';
		} else {
			progress = invert(
				el.style.opacity
					? parseFloat(el.style.opacity)
					: (el.style.display === 'none'
						? 0
						: 1
					),
				!show
			);

			if (progress === 1) {
				delete token.requestId;
				return slideDone(el, show, prop, opt.callback);
			}

			target = show
				? dim
				: 0;

			e = easeOut(progress);
			d = el.style.display === 'none'
				? 0
				: getSlideSize(el, prop);
			origin = (d - (e * target)) / (1 - e);
		}

		el.style.display = '';
		el.style.overflow = 'hidden';

		animate(
			progress,
			typeof opt.duration == 'number' ? opt.duration : FADE_DURATION,
			p => {
				e = easeOut(p);
				el.style.opacity = show ? p : 1 - p;
				el.style[prop] = (e * target + (1 - e) * origin) + 'px';
			},
			() => slideDone(el, show, prop, opt.callback),
			token
		);
	};

	if (reset || show) {
		measureSlide(el, prop, token, startSlide);
	} else {
		startSlide(0);
	}
	return token;
};

/**
 * Stops the animation for the given token.
 * @param {object} token Animation token.
 * @returns {boolean} True if the animation was active, otherwise false.
 */
export let stop = function(token) {
	if (token && token.requestId) {
		if (token.requestId !== true) {
			window.cancelAnimationFrame(token.requestId);
		}
		delete token.requestId;
		return true;
	}
	return false;
};
