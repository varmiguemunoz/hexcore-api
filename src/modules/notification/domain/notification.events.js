export const NotificationEvents = {
  notificationCreated: (data) => ({ type: 'notification.created', payload: data }),
  notificationRead: (data) => ({ type: 'notification.read', payload: data }),
  allNotificationsRead: (data) => ({ type: 'notification.allRead', payload: data }),
  pushSent: (data) => ({ type: 'notification.pushSent', payload: data })
};
