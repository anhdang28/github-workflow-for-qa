export function calculateOrderTotal(items, products) {
  if (!Array.isArray(items) || items.length === 0) throw new TypeError('Giỏ hàng phải có ít nhất một dòng');
  const catalog = new Map(products.map((product) => [product.id, product]));
  const seen = new Set();
  let total = 0;
  for (const item of items) {
    if (seen.has(item.productId)) throw new Error(`SKU trùng: ${item.productId}`);
    seen.add(item.productId);
    const product = catalog.get(item.productId);
    if (!product) throw new Error(`Không tìm thấy SKU: ${item.productId}`);
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > product.stock) {
      throw new RangeError(`Quantity không hợp lệ: ${item.productId}`);
    }
    total += product.price * item.quantity;
  }
  return total;
}
