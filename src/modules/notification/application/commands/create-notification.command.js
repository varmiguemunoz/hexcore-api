export class CreateNotificationCommand {
  constructor({ notificationRepo, unitOfWork }) {
    this._repo = notificationRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({
    organizationId,
    type,
    entityId,
    message,
    createdBy,
    assignedTo,
    entityType = 'lead',
    title = 'New Notification',
    actionUrl = null
  }) {
    return this._unitOfWork.run(async (transaction) => {
      let recipientUsers = await this._repo.findAdminUsers({ organizationId }, { transaction });
      if (assignedTo && (!createdBy || assignedTo !== createdBy)) {
        const assignedUser = await this._repo.findUserById(assignedTo, { transaction });
        if (assignedUser) recipientUsers.push(assignedUser);
      }

      // Deduplicate
      const seen = new Set();
      recipientUsers = recipientUsers.filter((u) => {
        if (seen.has(u.id)) return false;
        seen.add(u.id);
        return true;
      });

      const notifications = await Promise.all(
        recipientUsers.map(async (recipient) => {
          return this._repo.createNotification(
            {
              organizationId,
              type,
              title,
              message,
              entityType,
              entityId,
              senderId: createdBy,
              actionUrl,
              userId: recipient.id
            },
            { transaction }
          );
        })
      );

      return notifications;
    });
  }
}
