import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as uri from './uri.js';

describe('uri', () => {

	function setSearch(search) {
		globalThis.window = { location: { search }};
	}

	afterEach(() => {
		delete globalThis.window;
	});

	describe('getQuery', () => {

		it('parses single level single value: ?foo=bar', () => {
			setSearch("?foo=bar");
			assert.deepStrictEqual(uri.getQuery(), { foo: "bar" });
		});

		it('parses single level multiple values: ?foo=bar&boo=far', () => {
			setSearch("?foo=bar&boo=far");
			assert.deepStrictEqual(uri.getQuery(), {
				foo: "bar",
				boo: "far"
			});
		});

		it('parses multiple level values: ?foo.foofoo=1&foo.foobar=2', () => {
			setSearch("?foo.foofoo=1&foo.foobar=2");
			assert.deepStrictEqual(uri.getQuery(), {
				foo: {
					foofoo: "1",
					foobar: "2"
				}
			});
		});

		it('parses namespaced values: ?foo.foofoo=1&foo.foobar=2&bar=3', () => {
			setSearch("?foo.foofoo=1&foo.foobar=2&bar=3");
			assert.deepStrictEqual(uri.getQuery('foo'), {
				foofoo: "1",
				foobar: "2"
			});
		});
	});

});
