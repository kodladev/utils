import { bench, describe } from 'vitest';
import { avg, size, sum } from '../src/math.js';
import { big, object, options, records } from './data.js';

describe('sum: 10,000 numbers', () => {
  bench('@kodla/utils', () => sum(big), options);
  bench('native', () => big.reduce((a, b) => a + b, 0), options);
});

describe('sum: key of 1,000 records', () => {
  bench('@kodla/utils', () => sum('price', records), options);
  bench('native', () => records.reduce((a, r) => a + r.price, 0), options);
});

describe('sum: function over 1,000 records', () => {
  bench('@kodla/utils', () => sum(r => r.price, records), options);
  bench('native', () => records.reduce((a, r) => a + r.price, 0), options);
});

describe('avg: key of 1,000 records', () => {
  bench('@kodla/utils', () => avg('price', records), options);
  bench('native', () => records.reduce((a, r) => a + r.price, 0) / records.length, options);
});

describe('size: object of 100', () => {
  bench('@kodla/utils', () => size(object), options);
  bench('native', () => Object.keys(object).length, options);
});
