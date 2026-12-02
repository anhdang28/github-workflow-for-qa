import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrderTotal } from '../src/order-total.mjs';

const catalog = [
  { id: 'bottle', price: 120000, stock: 5 },
  { id: 'notebook', price: 45000, stock: 8 },
];

test('REGRESSION: kiểm boundary quantity và SKU', () => {
  assert.equal(calculateOrderTotal([{ productId: 'bottle', quantity: 1 }], catalog), 120000);
  assert.equal(calculateOrderTotal([{ productId: 'bottle', quantity: 5 }], catalog), 600000);
  assert.throws(() => calculateOrderTotal([{ productId: 'bottle', quantity: 0 }], catalog), RangeError);
  assert.throws(() => calculateOrderTotal([{ productId: 'bottle', quantity: 6 }], catalog), RangeError);
  assert.throws(() => calculateOrderTotal([{ productId: 'bottle', quantity: '2' }], catalog), RangeError);
  assert.throws(() => calculateOrderTotal([{ productId: 'missing', quantity: 1 }], catalog), /Không tìm thấy SKU/);
});

test('REGRESSION: không cộng hai dòng trùng SKU ngoài ý muốn', () => {
  assert.throws(() => calculateOrderTotal([
    { productId: 'bottle', quantity: 1 }, { productId: 'bottle', quantity: 1 },
  ], catalog), /SKU trùng/);
});
