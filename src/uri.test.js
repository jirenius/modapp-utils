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

		it('decodes an encoded percent sign in a key', () => {
			setSearch("?rate%25=1");
			assert.deepStrictEqual(uri.getQuery(), { "rate%": "1" });
		});

		it('preserves a literal %2E in a namespaced key', () => {
			setSearch("?foo%2Ea%252Eb=1");
			assert.deepStrictEqual(uri.getQuery('foo'), { "a%2Eb": "1" });
		});

		it('ignores entire paths containing a __proto__ segment', () => {
			setSearch("?app.settings.%5F%5Fproto%5F%5F.theme=dark&app.user=Sam");
			assert.deepStrictEqual(uri.getQuery('app'), { user: "Sam" });
		});

		it('creates a new branch instead of reusing an inherited object', () => {
			const inherited = {};
			Object.defineProperty(Object.prototype, 'queryTestBranch', {
				value: inherited,
				configurable: true
			});
			try {
				setSearch("?queryTestBranch.name=Sam");
				const params = uri.getQuery();
				assert.deepStrictEqual(inherited, {});
				assert.deepStrictEqual(params, { queryTestBranch: { name: "Sam" }});
			} finally {
				delete Object.prototype.queryTestBranch;
			}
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
