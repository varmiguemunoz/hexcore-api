export class CommonRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findClinicLocationById({ clinicLocationId, organizationId }) {
    return this._prisma.schClinicLocation.findFirst({
      where: { id: clinicLocationId, organizationId }
    });
  }

  async findActiveReferralSourcesByOrganizationId(organizationId) {
    return this._prisma.referralSource.findMany({
      where: { organizationId, active: true },
      select: {
        id: true,
        organizationId: true,
        code: true,
        name: true,
        triggersField: true,
        displayOrder: true,
        isSystem: true,
        active: true,
        createdAt: true
      },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }]
    });
  }

  async findActiveMarketingChannelsByOrganizationId(organizationId) {
    return this._prisma.leadMarketingChannel.findMany({
      where: { organizationId, active: true },
      select: {
        id: true,
        organizationId: true,
        code: true,
        name: true,
        displayOrder: true,
        isSystem: true,
        active: true,
        createdAt: true
      },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }]
    });
  }

  async findActiveCaseFileCategoriesByOrganizationId(organizationId) {
    return this._prisma.caseFileCategory.findMany({
      where: { organizationId, active: true },
      select: {
        id: true,
        organizationId: true,
        code: true,
        name: true,
        isSystem: true,
        active: true,
        createdAt: true
      },
      orderBy: { name: 'asc' }
    });
  }

  async findActiveLeadStatuses() {
    return this._prisma.leadStatus.findMany({
      where: { active: true },
      select: {
        id: true,
        code: true,
        name: true,
        color: true,
        displayOrder: true,
        isSystem: true,
        active: true
      },
      orderBy: { displayOrder: 'asc' }
    });
  }

  async findActiveCaseStatuses() {
    return this._prisma.caseStatus.findMany({
      where: { active: true },
      select: {
        id: true,
        code: true,
        name: true,
        color: true,
        displayOrder: true,
        isSystem: true,
        active: true
      },
      orderBy: { displayOrder: 'asc' }
    });
  }

  async findActiveInjuryTypes() {
    return this._prisma.injuryType.findMany({
      where: { active: true },
      select: {
        id: true,
        code: true,
        name: true,
        displayOrder: true,
        active: true
      },
      orderBy: { displayOrder: 'asc' }
    });
  }

  async findActivePracticeAreas() {
    return this._prisma.practiceArea.findMany({
      where: { active: true },
      select: {
        id: true,
        code: true,
        name: true,
        displayOrder: true,
        active: true
      },
      orderBy: { displayOrder: 'asc' }
    });
  }

  async findActiveMedicalPracticeAreas() {
    return this._prisma.medicalPracticeArea.findMany({
      where: { active: true },
      select: {
        id: true,
        code: true,
        name: true,
        displayOrder: true,
        active: true
      },
      orderBy: { displayOrder: 'asc' }
    });
  }

  async markAllNotificationsRead({ organizationId, userId }) {
    const result = await this._prisma.notificationDelivery.updateMany({
      where: {
        userId,
        organizationId,
        readAt: null
      },
      data: {
        readAt: new Date(),
        deliveryStatus: 'read'
      }
    });
    return result.count;
  }
}
