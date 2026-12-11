import { bench, describe } from 'vitest';
import { isEmail, isEmpty, isEqual, isObject, isString } from '../src/is.js';
import { config, options } from './data.js';

const copy = structuredClone(config);

describe('isEqual: nested objects', () => {
  bench('@kodla/utils', () => isEqual(config, copy), options);
  bench('native', () => JSON.stringify(config) === JSON.stringify(copy), options);
});

describe('isEmpty: object', () => {
  bench('@kodla/utils', () => isEmpty(config), options);
  bench('native', () => Object.keys(config).length === 0, options);
});

describe('isObject: plain object', () => {
  bench('@kodla/utils', () => isObject(config), options);
  bench(
    'native',
    () => config !== null && typeof config === 'object' && !Array.isArray(config),
    options
  );
});

describe('isString', () => {
  bench('@kodla/utils', () => isString('@kodla/utils'), options);
  bench('native', () => typeof '@kodla/utils' === 'string', options);
});

describe('isEmail', () => {
  bench('@kodla/utils', () => isEmail('someone@example.com'), options);
  bench('native', () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test('someone@example.com'), options);
});
