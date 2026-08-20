export class OrderNotFoundError extends Error {
  constructor(message = 'Order not found.') {
    super(message);
    this.name = 'OrderNotFoundError';
    this.statusCode = 404;
    this.code = 'ORDER_NOT_FOUND';
  }
}

export class InvalidOrderStatusError extends Error {
  constructor(message = 'Invalid order status.') {
    super(message);
    this.name = 'InvalidOrderStatusError';
    this.statusCode = 422;
    this.code = 'INVALID_ORDER_STATUS';
  }
}
