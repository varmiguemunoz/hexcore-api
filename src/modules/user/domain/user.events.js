export const UserEvents = {
  magicLinkSent: (email) => ({
    name: 'user.magic_link_sent',
    payload: { email }
  }),

  userVerified: (user) => ({
    name: 'user.verified',
    payload: {
      userId: user.id,
      email: user.email
    }
  })
};
