/**
 * Runtime-portability smoke test.
 *
 * The tests in `mod_test.ts` are the real suite, but they lean on `Deno.test`
 * and `@std/assert`, so they only ever run under Deno. This file exercises the
 * same public surface using nothing but plain ECMAScript, which lets the exact
 * same source run under Deno, Node, Bun, and a browser. It is a portability
 * check, not a coverage check: add new cases to `mod_test.ts` instead unless
 * the behavior could plausibly differ between runtimes.
 *
 * ```sh
 * deno run smoke.ts
 * node smoke.ts   # 22.18+, relies on native type stripping
 * bun smoke.ts
 * ```
 *
 * For the browser, bundle it first and load the result as a module:
 *
 * ```sh
 * deno bundle --platform browser --output smoke.js smoke.ts
 * ```
 */

import { range } from './mod.ts'


/** Compare two values structurally, throwing when they differ. */
const assertEquals = (actual: unknown, expected: unknown, what: string): void => {
	const actualJson = JSON.stringify(actual)
	const expectedJson = JSON.stringify(expected)
	if (actualJson !== expectedJson) {
		throw new Error(`${what}: expected ${expectedJson}, got ${actualJson}`)
	}
}

/** Assert that `fn` throws a `RangeError`. */
const assertThrows = (fn: () => unknown, what: string): void => {
	try {
		fn()
	} catch (error) {
		if (error instanceof RangeError) {
			return
		}
		throw new Error(`${what}: expected a RangeError, got ${error}`)
	}
	throw new Error(`${what}: expected a RangeError, but nothing was thrown`)
}

assertEquals([...range(0, 5)], [0, 1, 2, 3, 4], 'defaults')
assertEquals([...range(1, 5, { endInclusive: true })], [1, 2, 3, 4, 5], 'inclusive end')
assertEquals([...range(1, 5, { startInclusive: false })], [2, 3, 4], 'exclusive start')
assertEquals([...range(5, 0, { step: -1 })], [5, 4, 3, 2, 1], 'negative step')
assertEquals([...range(0, 1, { step: 0.25 })], [0, 0.25, 0.5, 0.75], 'fractional step')
assertEquals([...range(10, 1)], [], 'end behind the start')

// generators have to be restartable, not one-shot
const indexes = range(3, 6)
assertEquals([...indexes], [3, 4, 5], 'reusable range, first pass')
assertEquals([...indexes], [3, 4, 5], 'reusable range, second pass')

const labels = range(1, 4).map((num) => num * num).map((num) => `#${num}`)
assertEquals([...labels], ['#1', '#4', '#9'], 'chained map')
assertEquals([...labels], ['#1', '#4', '#9'], 'chained map is reusable')

// mapping is lazy, so nothing runs until the result is iterated
let calls = 0
const counted = range(0, 3).map((num) => {
	calls++
	return num
})
assertEquals(calls, 0, 'map does no work up front')
;[...counted]
assertEquals(calls, 3, 'map runs once per value when iterated')

// rounding-error tolerance, the most likely thing to drift between engines
assertEquals(
	[...range(0, 0.3, { step: 0.1, endInclusive: true })],
	[0, 0.1, 0.2, 0.30000000000000004],
	'tolerance keeps an end lost to rounding error',
)
assertEquals(
	[...range(0, 0.3, { step: 0.1, endInclusive: true, minDifferenceConsideredEqual: 0 })],
	[0, 0.1, 0.2],
	'a tolerance of 0 takes the raw arithmetic',
)

assertEquals(`${range(3, 6)}`, '3I:1:6E', 'toString')
assertEquals(Object.isFrozen(range(3, 6)), true, 'ranges are frozen')

// laziness has to hold up against an unbounded end
const evens: number[] = []
for (const num of range(0, Infinity, { step: 2 })) {
	if (num > 10) {
		break
	}
	evens.push(num)
}
assertEquals(evens, [0, 2, 4, 6, 8, 10], 'unbounded range stops on break')

assertThrows(() => range(0, 5, { step: 0 }), 'zero step')
assertThrows(() => range(0, 5, { step: Infinity }), 'infinite step')
assertThrows(() => range(NaN, 5), 'NaN start')
assertThrows(() => range(0, NaN), 'NaN end')
assertThrows(() => range(0, 5, { minDifferenceConsideredEqual: -1 }), 'negative tolerance')

const done = 'smoke ok'

// reached without throwing, so report it wherever this happens to be running.
// `document` is reached through `globalThis` so the DOM lib is not needed to
// type check, which keeps this file honest about staying runtime-agnostic.
const { document } = globalThis as { document?: { body: { textContent: string } } }

if (document) {
	document.body.textContent = done
} else {
	console.log(done)
}
