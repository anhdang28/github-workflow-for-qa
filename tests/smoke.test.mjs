import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrderTotal } from '../src/order-total.mjs';

const catalog = [
  { id: 'bottle', price: 120000, stock: 5 },
  { id: 'notebook', price: 45000, stock: 8 },
];

test('SMOKE-01: tính được tổng giỏ hàng MiniShop hợp lệ', () => {
  assert.equal(calculateOrderTotal([{ productId: 'bottle', quantity: 2 }, { productId: 'notebook', quantity: 1 }], catalog), 285000);
});
