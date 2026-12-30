/**
 * A module with uri helper functions
 */

/**
 * Parses the current location query string of the uri and returns it as a nested
 * object using dot-separation for the namespace.<br>
 * Eg. ?module.login.user=username => {module: {login: {user: "username"}}}
 * @param {string} namespace Dot-separated namespace to use as root.
 * @returns {object} Parameter key/value object.
 */
let getQuery = function(namespace) {
	if (typeof(window) === 'undefined' || !window.location) return {};

	var match,
		part,
		search = /([^&=]+)=?([^&]*)/g,
		query = window.location.search.substring(1).replace(/\+/g, " "),
		params = {};

	namespace = (namespace || "").replace(/([^.])$/, '$1.');

	while ((match = search.exec(query)) !== null) {
		var key = decodeURIComponent(match[1]);
		if (!key.startsWith(namespace)) continue;
		key = key.substr(namespace.length);

		var parts = key.split('.');
		if (parts.indexOf('__proto__') !== -1) continue;

		var o = params;
		for (var i = 0; i < parts.length; i++) {
			part = parts[i];
			if (!part) continue;

			var last = i === parts.length - 1;
			if (last || !Object.prototype.hasOwnProperty.call(o, part) || typeof o[part] !== 'object') {
				// Define own properties without invoking inherited setters.
				Object.defineProperty(o, part, {
					value: last ? decodeURIComponent(match[2]) : {},
					writable: true,
					enumerable: true,
					configurable: true
				});
			}
			if (!last) o = o[part];
		}
	}

	return params;
};

export { getQuery };
