function getPreviousMonthRange(today = new Date()) {
  const firstOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const firstOfPrevMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  return { start: firstOfPrevMonth, end: firstOfThisMonth };
}

function hasOrdersInPreviousMonth(productId, orders, today = new Date()) {
  const { start, end } = getPreviousMonthRange(today);
  return orders.some((order) => {
    if (order.productId !== productId) return false;
    if (order.status === "cancelled") return false;
    const date = new Date(order.createdAt);
    return date >= start && date < end;
  });
}

function getDiscountPercent(productId, orders, today = new Date()) {
  return hasOrdersInPreviousMonth(productId, orders, today) ? 0 : 25;
}

function applyDiscount(price, discountPercent) {
  return Math.round(Number(price) * (1 - discountPercent / 100));
}

module.exports = {
  hasOrdersInPreviousMonth,
  getDiscountPercent,
  applyDiscount,
};