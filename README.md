<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/kodladev/utils/refs/heads/main/.github/assets/logo-dark.svg">
    <img alt="@kodla/utils logo" src="https://raw.githubusercontent.com/kodladev/utils/refs/heads/main/.github/assets/logo.svg" width="80"/>
  </picture>
</div>

<p align="center">
  <br/>
  JS helpers where the same pipe works on arrays, objects and Promises.
  <br/><br/>
</p>

<div align="center">

[![test](https://github.com/kodladev/utils/actions/workflows/test.yaml/badge.svg?branch=main)][TEST]
&nbsp;[![npm](https://img.shields.io/npm/v/@kodla/utils.svg)][PACKAGE]
&nbsp;[![shaking](https://img.shields.io/badge/tree%20shakeable-blue?color=gray&logo=gumtree&logoColor=72ef36)][SIZE]

</div>

## Install

```shell
npm i @kodla/utils
```

## Usage

```js
import { pipe } from '@kodla/utils';
import { filter, map } from '@kodla/utils/collect';
import { sum } from '@kodla/utils/math';

const total = pipe(
  filter(n => n > 1),
  map(n => n * 2),
  sum
);

total([1, 2, 3]); //=> 10
total({ a: 1, b: 2, c: 3 }); //=> 10
await total(Promise.resolve([1, 2, 3])); //=> 10
```

- **Data comes last.** Leave it out and you get a function that waits for it.
- **Arrays and objects alike.** `map`, `filter` and the rest take either and keep its shape.
- **Promises pass through.** Give it a Promise and you get a Promise back.

## Overview

### 🔹 Type and Value Checks

Provides functions to assess variable types, compare values, and gather information about the system environment.

```js
import { isArrayLike, isEqual } from '@kodla/utils/is';

isArrayLike('fruits'); //=> true

isEqual([1, 2, 3], [1, 2, 3, 4]); //=> false
```

[`more 'is' examples`](https://github.com/kodladev/utils/blob/main/docs/libraries/type-and-value-checks.md)

### 🔹 Collection Interactions

Helpers for working with arrays and objects, providing functions for data extraction and manipulation.

```js
import { pluck } from '@kodla/utils/collect';

pluck('name', 'detail.date', [
  { name: 'Albert', detail: { date: 1879 } },
  { name: 'Isaac', detail: { date: 1643 } },
]);

//=> {1879: 'Albert', 1643: 'Isaac'}
```

[`more 'collect' examples`](https://github.com/kodladev/utils/blob/main/docs/libraries/collection-interactions.md)

### 🔹 Mathematical Operations

Efficient tools for a wide range of mathematical calculations designed to simplify number handling and analysis.

```js
import { avg } from '@kodla/utils/math';

avg('pages', [
  { name: 'Les Miserables', pages: 176 },
  { name: 'My Left Foot', pages: 1096 },
]);
//=> 636
```

[`more 'math' examples`](https://github.com/kodladev/utils/blob/main/docs/libraries/mathematical-operations.md)

### 🔹 String Tools

Utility functions for easy and efficient string manipulation and formatting.

```js
import { ucfirst, ucwords } from '@kodla/utils/string';

ucfirst('kodla is simple'); //=> Kodla is simple
ucwords('kodla is simple'); //=> Kodla Is Simple
```

[`more 'string' examples`](https://github.com/kodladev/utils/blob/main/docs/libraries/string-tools.md)

### 🔹 Data Transformation

Converts data types and structures, making it easy to switch between arrays, objects, and other formats.

```js
import { toArray } from '@kodla/utils/to';

toArray({ first: 'Lionel', middle: 'Andrés', last: 'Messi' });
//=> ['Lionel', 'Andrés', 'Messi']
```

[`more 'to' examples`](https://github.com/kodladev/utils/blob/main/docs/libraries/data-transformation.md)

### 🔹 Schema Validation

Checks a value against a JSON Schema and tells you what does not fit, without `eval`.

```js
import { validate } from '@kodla/utils/schema';

const schema = {
  type: 'object',
  required: ['name'],
  properties: { name: { type: 'string' }, age: { type: 'integer', minimum: 0 } },
};

validate(schema, { name: 'Ada', age: 36 });
//=> []

validate(schema, { age: -1 });
//=> [{ path: ['name'], message: 'is required' }, { path: ['age'], message: 'must be ≥ 0' }]
```

[`more 'schema' examples`](https://github.com/kodladev/utils/blob/main/docs/libraries/schema-validation.md)

### 🔹 Helpers

Commonly used utility functions that streamline coding patterns and reduce repetitive tasks.

```js
import { pipe } from '@kodla/utils';
import { divisible, add, sum } from '@kodla/utils/math';

const total = pipe(divisible(2), add(10), sum);

total([1, 2, 3, 4, 5]);
//=> 26

await total(Promise.resolve([6, 7, 8, 9, 10]));
//=> 54
```

[`more helpers`](https://github.com/kodladev/utils/tree/main/docs/helpers)

### 🔹 Event Listeners

A simple, customizable event system for handling and emitting events.

```js
import { event } from '@kodla/utils/event';

const bus = event();

bus.on('tick', number => {
  console.log(number);
});

bus.emit('tick', 1);
//=> 1
```

[`more 'event' examples`](https://github.com/kodladev/utils/blob/main/docs/libraries/event-listeners.md)

### 🔹 Define Hub

A set of consistent values used throughout the application to maintain clarity and reduce redundancy.

```js
import { MAX_SAFE_INTEGER, RGX_WHITESPACE } from '@kodla/utils/define';

console.log(MAX_SAFE_INTEGER); //=> 9007199254740991
console.log(RGX_WHITESPACE); //=> /^\s*$/
```

### 🔹 Type Utilities

Advanced type-checking and utilities to ensure safe operations.

```ts
import type { Include } from '@kodla/utils/type';

function isArray<T>(value: T): value is Include<T, unknown[] | Readonly<unknown[]>> {
  return Array.isArray(value);
}
```

## Documentation

Visit our [documentation][DOCUMENTATION] for detailed guides and references.

## Benchmark

What the same pipe handles, its speed and its size, measured next to other libraries. See the [results][BENCHMARK].

```shell
npm run bench
```

---

<details>
<summary>Release Notes</summary>

All notable changes to this project will be documented in the [changelog][CHANGELOG].

</details>

<details>
<summary>License</summary>

[MIT][LICENSE]

</details>

<br/>

<div align="center">
  <a href="https://kodla.net">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/kodladev/utils/refs/heads/main/.github/assets/kodla-dark.svg">
      <img alt="Kodla" src="https://raw.githubusercontent.com/kodladev/utils/refs/heads/main/.github/assets/kodla.svg" width="110"/>
    </picture>
  </a>
  <br/>
  <sub>@kodla/utils is part of Kodla's open source tools.</sub>
</div>

[TEST]: https://github.com/kodladev/utils/actions/workflows/test.yaml
[PACKAGE]: https://www.npmjs.com/package/@kodla/utils
[SIZE]: https://bundlephobia.com/package/@kodla/utils
[BENCHMARK]: https://github.com/kodladev/utils/tree/main/bench
[LICENSE]: https://github.com/kodladev/utils/blob/main/LICENSE
[CHANGELOG]: https://github.com/kodladev/utils/blob/main/CHANGELOG.md
[DOCUMENTATION]: https://github.com/kodladev/utils/tree/main/docs
