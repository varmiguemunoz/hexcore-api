export const walkinSmsTemplates = {
  'walkin.checked_in': ({ guestName, position }) => ({
    body: `Hi ${guestName}, you're checked in! You are number ${position} in the queue. We'll call your name when ready. Reply STOP to opt out.`
  }),

  'walkin.called': ({ guestName }) => ({
    body: `Hi ${guestName}, it's your turn! Please proceed to the front desk. Reply STOP to opt out.`
  })
};
