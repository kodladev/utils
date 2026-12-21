/**
  Schema Validation
  --------------------------------------------------------------------------------------------------
  Checks a value against a schema written in a subset of JSON Schema, and says what does not fit.
  --------------------------------------------------------------------------------------------------
*/

import { isPromise } from './is.js';

/*
 * Why a subset and not a full validator: the popular ones compile a schema into a function with
 * `new Function`, which a page with a strict Content Security Policy (no `unsafe-eval`) refuses to
 * run, and the rest weigh far more than the handful of keywords a configuration file or a tool
 * definition uses. So this is those keywords, with no dependency, the same file in the browser and
 * in Node. An unknown keyword is ignored, never an error (`title`, `description`, `$schema`,
 * `examples`…): a schema written for a full validator still gates on everything this one reads.
 *
 * Understood: `type` (one or a list; `integer` is a kind of `number`), `enum`, `const`,
 * `properties`, `required`, `additionalProperties` (`false` or a schema), `propertyNames`,
 * `minProperties`/`maxProperties`, `items` (one schema), `prefixItems` (`items` then covers what
 * comes after the prefix), `minItems`/`maxItems`, `uniqueItems`, `minLength`/`maxLength`,
 * `pattern`, `minimum`/`maximum`, `anyOf`, `oneOf`, `allOf`, and `$ref` to a local `#/…` pointer
 * (`#/$defs/<name>`).
 *
 * A union a value fails is reported through the branch it was evidently aiming at: the only one of
 * its JSON type, and among objects the one whose `const` properties it matches. A `kind` that
 * picks an object's shape therefore gets "`name` is required" and not "matches no allowed shape".
 */

/**
 * @typedef {object} SchemaError One thing that does not fit.
 * @property {Array<string|number>} path Where in the value: `['permissions', 0]`; `[]` is the value itself.
 * @property {string} message What is wrong, in one short English sentence.
 */

/** The JSON type of a value. */
function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

/** Whether a value is of a schema type name. */
function isType(value, type) {
  if (type === 'integer') return Number.isInteger(value);
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value);
  return typeOf(value) === type;
}

/** Deep equality for plain JSON values — `enum`, `const` and `uniqueItems` compare with it. */
function equal(a, b) {
  if (a === b) return true;
  if (typeOf(a) !== typeOf(b) || typeof a !== 'object' || a === null) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((item, i) => equal(item, b[i]));
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(key => Object.hasOwn(b, key) && equal(a[key], b[key]))
  );
}

/** A value as a message quotes it: short JSON. */
function quote(value) {
  const text = JSON.stringify(value) ?? String(value);
  return text.length > 60 ? `${text.slice(0, 57)}…` : text;
}

/** Resolves a local `$ref` (`#/$defs/name`) against the root schema. */
function resolve(root, ref) {
  if (typeof ref !== 'string' || !ref.startsWith('#'))
    throw new TypeError(`utils: validate cannot follow the $ref ${ref}`);
  let at = root;
  for (const part of ref.slice(1).split('/').filter(Boolean)) {
    at = at?.[part.replace(/~1/g, '/').replace(/~0/g, '~')];
  }
  if (!at || typeof at !== 'object')
    throw new TypeError(`utils: validate cannot find the $ref ${ref}`);
  return at;
}

/**
 * Collects every error of one value against one schema.
 *
 * @param {object} schema
 * @param {any} value
 * @param {(string | number)[]} path
 * @param {object} root For `$ref`.
 * @param {SchemaError[]} out
 */
function check(schema, value, path, root, out) {
  if (schema === true || schema == null) return;
  if (schema === false) return void out.push({ path, message: 'is not allowed' });
  if (typeof schema !== 'object') return;
  const fail = message => out.push({ path, message });

  if (schema.$ref !== undefined) check(resolve(root, schema.$ref), value, path, root, out);

  if (schema.type !== undefined) {
    const types = [schema.type].flat();
    if (!types.some(type => isType(value, type))) return fail(`must be ${types.join(' or ')}`);
  }
  if (schema.enum && !schema.enum.some(option => equal(option, value))) {
    return fail(`must be one of ${schema.enum.map(quote).join(', ')}`);
  }
  if ('const' in schema && !equal(schema.const, value))
    return fail(`must be ${quote(schema.const)}`);

  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      fail(
        schema.minLength === 1
          ? 'must not be empty'
          : `must be at least ${schema.minLength} characters`
      );
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      fail(`must be at most ${schema.maxLength} characters`);
    }
    if (schema.pattern !== undefined && !new RegExp(schema.pattern, 'u').test(value)) {
      fail(`${quote(value)} does not match ${schema.pattern}`);
    }
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) fail(`must be ≥ ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) fail(`must be ≤ ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      fail(
        schema.minItems === 1 ? 'must not be empty' : `must have at least ${schema.minItems} items`
      );
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      fail(`must have at most ${schema.maxItems} items`);
    }
    if (schema.uniqueItems) {
      value.forEach((item, i) => {
        if (value.findIndex(other => equal(other, item)) < i)
          out.push({ path: [...path, i], message: 'is a duplicate' });
      });
    }
    const prefix = Array.isArray(schema.prefixItems) ? schema.prefixItems : [];
    prefix.forEach((part, i) => {
      if (i < value.length) check(part, value[i], [...path, i], root, out);
    });
    if (schema.items !== undefined && schema.items !== true) {
      for (let i = prefix.length; i < value.length; i++)
        check(schema.items, value[i], [...path, i], root, out);
    }
  }
  if (typeOf(value) === 'object') {
    const keys = Object.keys(value);
    if (schema.minProperties !== undefined && keys.length < schema.minProperties)
      fail('has too few keys');
    if (schema.maxProperties !== undefined && keys.length > schema.maxProperties)
      fail('has too many keys');
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) out.push({ path: [...path, key], message: 'is required' });
    }
    const properties = schema.properties ?? {};
    for (const key of keys) {
      if (schema.propertyNames) {
        const before = out.length;
        check(schema.propertyNames, key, [...path, key], root, out);
        // A bad key is reported once, as a key; its value is not worth checking after that.
        if (out.length > before) {
          out.splice(before, out.length - before, {
            path: [...path, key],
            message: `is not a valid name`,
          });
          continue;
        }
      }
      if (Object.hasOwn(properties, key))
        check(properties[key], value[key], [...path, key], root, out);
      else if (schema.additionalProperties === false)
        out.push({ path: [...path, key], message: 'is not allowed' });
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        check(schema.additionalProperties, value[key], [...path, key], root, out);
      }
    }
  }

  for (const part of schema.allOf ?? []) check(part, value, path, root, out);
  const union = schema.anyOf ?? schema.oneOf;
  if (union) {
    const results = union.map(part => {
      const errors = [];
      check(part, value, path, root, errors);
      return errors;
    });
    const passed = results.filter(errors => !errors.length).length;
    if (schema.oneOf && passed > 1) return fail('matches more than one allowed shape');
    if (!passed) {
      // The branch the value was evidently aiming at — the only one of its JSON type (by `type`,
      // or by the values an `enum` lists) — says what is wrong far better than "matches no allowed
      // shape" does: a string field type is a word from the list, an object one a `{ ref }`.
      const kinds = part =>
        part.type !== undefined
          ? [part.type].flat()
          : Array.isArray(part.enum)
            ? part.enum.map(typeOf)
            : [];
      let aimed = union
        .map((part, i) => ({
          part: part.$ref ? resolve(root, part.$ref) : part,
          errors: results[i],
        }))
        .filter(({ part }) => kinds(part).some(type => isType(value, type)));
      // Among objects, the discriminator: a branch whose `const` properties the value carries.
      if (aimed.length > 1 && typeOf(value) === 'object') {
        const tagged = aimed.filter(({ part }) =>
          Object.entries(part.properties ?? {}).some(
            ([key, sub]) =>
              sub && 'const' in sub && Object.hasOwn(value, key) && equal(sub.const, value[key])
          )
        );
        if (tagged.length === 1) aimed = tagged;
      }
      if (aimed.length === 1) out.push(...aimed[0].errors);
      else fail(`matches no allowed shape`);
    }
  }
}

/**
 * Every error of a value against a schema; an empty list when it fits.
 *
 * @param {object} schema - The schema; its own `$defs` are where a `$ref` resolves.
 * @param {*} value - The value to check.
 * @returns {SchemaError[]|Function|Promise<SchemaError[]>} Returns the errors, a function that waits
 * for the value when it is left out, or a Promise of the errors when the value is one.
 */
export function validate(schema, value) {
  if (arguments.length < 2) return value => validate(schema, value);
  if (isPromise(value)) return value.then(resolved => validate(schema, resolved));
  const out = [];
  check(schema, value, [], schema, out);
  return out;
}

/**
 * Writes an error's path as a reader finds it in the file: `permissions[0]`, `fields.at`.
 *
 * @param {Array<string|number>} path - The path of an error.
 * @returns {string} Returns the path as text; empty for the value itself.
 */
export function formatPath(path) {
  let out = '';
  for (const part of path) {
    if (typeof part === 'number') out += `[${part}]`;
    else if (/^[A-Za-z_$][\w$]*$/.test(part)) out += out ? `.${part}` : part;
    else out += `[${JSON.stringify(part)}]`;
  }
  return out;
}
