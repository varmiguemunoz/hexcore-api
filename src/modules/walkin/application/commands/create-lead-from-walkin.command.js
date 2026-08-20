import { WalkinEntity } from '../../domain/walkin.entity.js';
import { WalkinAlreadyLinkedError, WalkinNotFoundError, WalkinTerminalStateError } from '../../domain/walkin.errors.js';
import { BadRequestError, NotFoundError } from '../../../../shared/errors/app.error.js';

export class CreateLeadFromWalkinCommand {
  constructor({ unitOfWork, prisma }) {
    this._unitOfWork = unitOfWork;
    this._prisma = prisma;
  }

  async execute({ id, organizationId, userId, patient }) {
    if (!patient || typeof patient !== 'object') throw new BadRequestError('Patient data is required');

    const { firstName, lastName, email, phone, gender, dateOfBirth, state } = patient;
    if (!firstName || !email || !phone) throw new BadRequestError('firstName, email and phone are required');

    return this._unitOfWork.run(async ({ ormTransaction }) => {
      const entry = await ormTransaction.walkinQueue.findFirst({
        where: { id, organizationId },
        select: { id: true, status: true, patientId: true, leadId: true, clinicLocationId: true }
      });
      if (!entry) throw new WalkinNotFoundError();
      if (WalkinEntity.isTerminal(entry.status)) throw new WalkinTerminalStateError();
      if (entry.leadId) throw new WalkinAlreadyLinkedError('lead');

      let patientRecord = await ormTransaction.patient.findFirst({
        where: { organizationId, email, deletedAt: null },
        select: { id: true, firstName: true, lastName: true }
      });

      if (!patientRecord) {
        patientRecord = await ormTransaction.patient.create({
          data: {
            organizationId,
            firstName,
            lastName: lastName || '',
            email,
            phone,
            gender: gender || null,
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
            state: state || null
          },
          select: { id: true, firstName: true, lastName: true }
        });
      }

      const defaultStatus = await ormTransaction.leadStatus.findFirst({
        where: { code: 'new_lead' },
        select: { id: true }
      });
      if (!defaultStatus) throw new NotFoundError('Default lead status not configured');

      const lead = await ormTransaction.lead.create({
        data: {
          organizationId,
          patientId: patientRecord.id,
          statusId: defaultStatus.id,
          createdBy: userId
        },
        select: { id: true }
      });

      const updated = await ormTransaction.walkinQueue.update({
        where: { id },
        data: {
          patientId: patientRecord.id,
          leadId: lead.id,
          guestFirstName: null,
          guestLastName: null,
          updatedBy: userId
        },
        include: {
          patient: { select: { id: true, firstName: true, lastName: true, phone: true, email: true } },
          lead: { select: { id: true, statusId: true } }
        }
      });

      await ormTransaction.activity.create({
        data: {
          organizationId,
          entityType: 'walkin',
          entityId: id,
          action: 'walkin_lead_created',
          userId,
          description: `Lead #${lead.id} created from walk-in (patient ${patientRecord.firstName} ${patientRecord.lastName})`
        }
      });

      return updated;
    });
  }
}
