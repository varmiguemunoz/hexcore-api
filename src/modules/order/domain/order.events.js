export const OrderEvents = {
  orderCreated: (order) => ({ name: 'order.created', payload: order }),
  orderUpdated: (order) => ({ name: 'order.updated', payload: order }),
  orderDeleted: (order) => ({ name: 'order.deleted', payload: order }),
  orderStatusChanged: (order) => ({ name: 'order.statusChanged', payload: order })
};
