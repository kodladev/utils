# @kodla/utils — AGENTS.md

JS helpers where the same pipe works on arrays, objects and Promises. Source: `github.com/kodladev/utils`; on npm as `@kodla/utils`. No dependencies.

## Structure

- `src/` — one file per library (`collect`, `define`, `event`, `is`, `math`, `schema`, `string`, `to`), `index.js` (the helpers `pipe`, `clone` and the root exports), `fail.js` (the one thrown message), `type.js` (JSDoc typedefs).
- `test/` — Vitest, one file per library, plus `rules.test.js` (the behaviour rules every function follows) and `readme.test.js` (every README example runs).
- `docs/` — the documents; `bench/` — the benchmark against other libraries, with its own README.
- `build.js` — writes the `.d.ts` files with dts-buddy in `prepublishOnly`; they are never committed.

## Exports

`.` and one subpath per library: `@kodla/utils/collect`, `/define`, `/event`, `/is`, `/math`, `/schema`, `/string`, `/to`, `/type`. The build reads the subpaths from the `exports` map.

## Rules

- A behaviour change is a minor release, even when `@kodla/parser`'s range has to be raised and the parser released after it.
- A thrown message begins with `utils:`.
- `schema` reads a subset of JSON Schema and never compiles one into code (no `new Function`): a keyword it does not read is ignored, and one it starts to read is added to the list in `docs/libraries/schema-validation.md`.
- Every README example is a test; a new example goes into `readme.test.js` in the same change.
- Speed claims come from `npm run bench:compare` (an interleaved A/B in one process), never from two separate bench runs.
