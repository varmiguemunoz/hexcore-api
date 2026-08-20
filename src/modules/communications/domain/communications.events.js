export const CommunicationsEvents = {
  messageSent: (message, conversation) => ({
    name: 'communications.messageSent',
    payload: { message, conversation }
  }),

  messageReceived: (message, conversation) => ({
    name: 'communications.messageReceived',
    payload: { message, conversation }
  }),

  messageStatusUpdated: (message, conversation) => ({
    name: 'communications.messageStatusUpdated',
    payload: { message, conversation }
  }),

  conversationCreated: (conversation) => ({
    name: 'communications.conversationCreated',
    payload: conversation
  }),

  conversationStatusChanged: (conversation, previousStatus) => ({
    name: 'communications.conversationStatusChanged',
    payload: { conversation, previousStatus }
  })
};
