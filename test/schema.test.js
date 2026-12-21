import { describe, expect, it } from 'vitest';
import { pipe } from '../src/index.js';
import { formatPath, validate } from '../src/schema.js';

const messages = (schema, value) =>
  validate(schema, value).map(e => `${formatPath(e.path)} ${e.message}`.trim());

describe('schema', () => {
  it('validate:fits', () => {
    expect(validate({ type: 'string' }, 'a')).toEqual([]);
    expect(validate({}, undefined)).toEqual([]);
    expect(validate(true, 1)).toEqual([]);
  });

  it('validate:type', () => {
    expect(messages({ type: 'integer' }, 1.5)).toEqual(['must be integer']);
    expect(messages({ type: 'number' }, NaN)).toEqual(['must be number']);
    expect(messages({ type: ['string', 'null'] }, null)).toEqual([]);
    expect(messages({ type: ['string', 'null'] }, 1)).toEqual(['must be string or null']);
    expect(messages({ type: 'object' }, [])).toEqual(['must be object']);
    expect(messages(false, 1)).toEqual(['is not allowed']);
  });

  it('validate:enum:const', () => {
    expect(messages({ enum: ['a', { b: [1] }] }, { b: [1] })).toEqual([]);
    expect(messages({ enum: ['a', 'b'] }, 'c')).toEqual(['must be one of "a", "b"']);
    expect(messages({ const: 2 }, 3)).toEqual(['must be 2']);
  });

  it('validate:string:number', () => {
    expect(messages({ minLength: 1 }, '')).toEqual(['must not be empty']);
    expect(messages({ minLength: 3, maxLength: 4 }, 'ab')).toEqual([
      'must be at least 3 characters',
    ]);
    expect(messages({ maxLength: 2 }, 'abc')).toEqual(['must be at most 2 characters']);
    expect(messages({ pattern: '^[a-z]+$' }, 'A1')).toEqual(['"A1" does not match ^[a-z]+$']);
    expect(messages({ minimum: 0, maximum: 5 }, -1)).toEqual(['must be ≥ 0']);
    expect(messages({ minimum: 0, maximum: 5 }, 6)).toEqual(['must be ≤ 5']);
  });

  it('validate:object', () => {
    const schema = {
      type: 'object',
      required: ['name'],
      additionalProperties: false,
      properties: { name: { type: 'string' }, tags: { type: 'array', items: { type: 'string' } } },
    };
    expect(messages(schema, { name: 'a', tags: ['x'] })).toEqual([]);
    expect(messages(schema, { tags: ['x', 1], more: true })).toEqual([
      'name is required',
      'tags[1] must be string',
      'more is not allowed',
    ]);
    expect(messages({ additionalProperties: { type: 'number' } }, { a: 1, b: 'x' })).toEqual([
      'b must be number',
    ]);
    expect(messages({ propertyNames: { pattern: '^[a-z]+$' } }, { ok: 1, 'No-1': 2 })).toEqual([
      '["No-1"] is not a valid name',
    ]);
    expect(messages({ minProperties: 1 }, {})).toEqual(['has too few keys']);
    expect(messages({ maxProperties: 1 }, { a: 1, b: 2 })).toEqual(['has too many keys']);
  });

  it('validate:array', () => {
    expect(messages({ minItems: 1 }, [])).toEqual(['must not be empty']);
    expect(messages({ minItems: 2 }, [1])).toEqual(['must have at least 2 items']);
    expect(messages({ maxItems: 1 }, [1, 2])).toEqual(['must have at most 1 items']);
    expect(messages({ uniqueItems: true }, [{ a: 1 }, 2, { a: 1 }])).toEqual([
      '[2] is a duplicate',
    ]);
    const triple = {
      prefixItems: [{ type: 'string' }, { enum: ['eq', 'ne'] }],
      items: { type: 'number' },
    };
    expect(messages(triple, ['a', 'eq', 1, 2])).toEqual([]);
    expect(messages(triple, [1, 'gt', 'x'])).toEqual([
      '[0] must be string',
      '[1] must be one of "eq", "ne"',
      '[2] must be number',
    ]);
  });

  it('validate:unions', () => {
    const value = { anyOf: [{ type: 'string' }, { type: 'object', required: ['ref'] }] };
    expect(messages(value, 'a')).toEqual([]);
    expect(messages(value, {})).toEqual(['ref is required']);
    expect(messages(value, 1)).toEqual(['matches no allowed shape']);
    expect(messages({ oneOf: [{ type: 'number' }, { minimum: 0 }] }, 1)).toEqual([
      'matches more than one allowed shape',
    ]);
    expect(messages({ allOf: [{ minimum: 0 }, { maximum: 5 }] }, 9)).toEqual(['must be ≤ 5']);
    const step = {
      oneOf: [
        { type: 'object', required: ['kind', 'for'], properties: { kind: { const: 'wait' } } },
        { type: 'object', required: ['kind', 'name'], properties: { kind: { const: 'action' } } },
      ],
    };
    expect(messages(step, { kind: 'action' })).toEqual(['name is required']);
  });

  it('validate:ref', () => {
    const schema = {
      type: 'array',
      items: { $ref: '#/$defs/id' },
      $defs: { id: { type: 'integer', minimum: 1 } },
    };
    expect(messages(schema, [1, 0])).toEqual(['[1] must be ≥ 1']);
    expect(() => validate({ $ref: 'https://example.com/a.json' }, 1)).toThrow(
      /^utils: validate cannot follow/
    );
    expect(() => validate({ $ref: '#/$defs/none' }, 1)).toThrow(/^utils: validate cannot find/);
  });

  it('validate:unknown:keywords:are:ignored', () => {
    expect(validate({ title: 'A', format: 'email', $schema: 'x', examples: [1] }, 1)).toEqual([]);
  });

  it('validate:waiting:function', () => {
    const check = validate({ type: 'string', minLength: 1 });
    expect(check('a')).toEqual([]);
    expect(pipe('', check)).toEqual([{ path: [], message: 'must not be empty' }]);
    // A value given as `undefined` is a value: it is checked, not waited for
    expect(validate({ type: 'string' }, undefined)).toEqual([
      { path: [], message: 'must be string' },
    ]);
  });

  it('validate:promise', async () => {
    expect(await validate({ type: 'string' }, Promise.resolve(1))).toEqual([
      { path: [], message: 'must be string' },
    ]);
    expect(await pipe(Promise.resolve('a'), validate({ type: 'string' }))).toEqual([]);
  });

  it('formatPath', () => {
    expect(formatPath([])).toBe('');
    expect(formatPath(['steps', 0, 'input', 'to'])).toBe('steps[0].input.to');
    expect(formatPath(['headers', 'content-type'])).toBe('headers["content-type"]');
    expect(formatPath([2, 'name'])).toBe('[2].name');
  });
});
