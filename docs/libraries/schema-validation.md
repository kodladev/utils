# Schema Validation

Checks a value against a schema written in a subset of JSON Schema, and says what does not fit.

A full validator compiles a schema into a function with `new Function`, which a page with a strict Content Security Policy (no `unsafe-eval`) refuses to run. This one reads the schema as it goes: no compiling, no dependency, the same file in the browser and in Node.

## Import

```js
import { formatPath, validate } from '@kodla/utils/schema';
```

## Functions

### `validate`

Returns every error of a value against a schema; an empty list when it fits. Each error is `{ path, message }`: where in the value, and what is wrong in one short English sentence.

**Example**

```js
const schema = {
  type: 'object',
  required: ['channel', 'text'],
  additionalProperties: false,
  properties: {
    channel: { enum: ['sms', 'email'] },
    text: { type: 'string', minLength: 1 },
  },
};

validate(schema, { channel: 'sms', text: 'Hello' });
//=> []
```

```js
validate(schema, { channel: 'fax', note: 1 });
//=> [
//     { path: ['text'], message: 'is required' },
//     { path: ['channel'], message: 'must be one of "sms", "email"' },
//     { path: ['note'], message: 'is not allowed' },
//   ]
```

Leave the value out and you get a function that waits for it, so it is a step of a pipe:

```js
const check = validate(schema);

pipe({ channel: 'sms', text: '' }, check);
//=> [{ path: ['text'], message: 'must not be empty' }]
```

A Promise passes through:

```js
await validate(schema, Promise.resolve({ channel: 'sms', text: 'Hello' }));
//=> []
```

**What it reads**

| Keyword                                           | Notes                                                    |
| ------------------------------------------------- | -------------------------------------------------------- |
| `type`                                            | One name or a list; `integer` is a kind of `number`      |
| `enum`, `const`                                   | Compared by content                                      |
| `properties`, `required`                          |                                                          |
| `additionalProperties`                            | `false` or a schema                                      |
| `propertyNames`, `minProperties`, `maxProperties` | A bad key is reported once, as a key                     |
| `items`, `prefixItems`                            | `items` is one schema; after a prefix it covers the rest |
| `minItems`, `maxItems`, `uniqueItems`             |                                                          |
| `minLength`, `maxLength`, `pattern`               | `pattern` is a Unicode regular expression                |
| `minimum`, `maximum`                              |                                                          |
| `anyOf`, `oneOf`, `allOf`                         | See below                                                |
| `$ref`                                            | A local pointer only: `#/$defs/<name>`                   |

A keyword that is not in this table is ignored, never an error (`title`, `description`, `$schema`, `format`…): a schema written for a full validator still gates on everything listed here.

**A union says what was aimed at.** When a value fits no branch of an `anyOf` or a `oneOf`, the errors come from the branch it was evidently meant for: the only one of its JSON type, and among objects the one whose `const` properties it carries.

```js
const step = {
  oneOf: [
    { type: 'object', required: ['kind', 'for'], properties: { kind: { const: 'wait' } } },
    { type: 'object', required: ['kind', 'name'], properties: { kind: { const: 'action' } } },
  ],
};

validate(step, { kind: 'action' });
//=> [{ path: ['name'], message: 'is required' }]
```

A `$ref` that is not local, or that points at nothing, throws a `TypeError`: that is a mistake in the schema, not in the value.

### `formatPath`

Writes an error's path as a reader finds it in the file.

**Example**

```js
formatPath(['steps', 0, 'input', 'to']);
//=> steps[0].input.to
```

```js
formatPath(['headers', 'content-type']);
//=> headers["content-type"]
```
