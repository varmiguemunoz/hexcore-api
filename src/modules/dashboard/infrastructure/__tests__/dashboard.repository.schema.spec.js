import { describe, expect, it, vi } from 'vitest';
import { DashboardRepository } from '../dashboard.repository.js';

describe('DashboardRepository schema contract', () => {
  it('uses Task for upcoming work instead of Case.nextAppointment', async () => {
    const prisma = {
      task: {
        findMany: vi.fn().mockResolvedValue([])
      }
    };
    const repo = new DashboardRepository({ prisma });

    await repo.findUpcomingTasks({ organizationId: 10, userId: 20, limit: 5 });

    const args = prisma.task.findMany.mock.calls[0][0];
    expect(args.where).toMatchObject({
      organizationId: 10,
      assignedToId: 20,
      deletedAt: null,
      status: { notIn: ['completed', 'cancelled'] }
    });
    expect(args.where).not.toHaveProperty('nextAppointment');
  });

  it('uses NotificationDelivery readAt for dashboard notifications', async () => {
    const prisma = {
      notificationDelivery: {
        findMany: vi.fn().mockResolvedValue([]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 })
      }
    };
    const repo = new DashboardRepository({ prisma });

    await repo.findNotifications({ organizationId: 10, userId: 20, limit: 5, unreadOnly: true });
    expect(prisma.notificationDelivery.findMany.mock.calls[0][0]).toMatchObject({
      where: { organizationId: 10, userId: 20, dismissedAt: null, readAt: null },
      include: { notification: true },
      take: 5
    });

    await repo.markNotificationRead({ notificationId: '123', organizationId: 10, userId: 20 });
    expect(prisma.notificationDelivery.updateMany.mock.calls[0][0]).toMatchObject({
      where: { notificationId: 123n, organizationId: 10, userId: 20, dismissedAt: null }
    });
    expect(prisma.notificationDelivery.updateMany.mock.calls[0][0].data.readAt).toBeInstanceOf(Date);
  });
});
