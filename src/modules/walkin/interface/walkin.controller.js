import { ForbiddenError } from '../../../shared/errors/app.error.js';
import { WalkinNotFoundError } from '../domain/walkin.errors.js';

export class WalkinController {
  constructor(deps) {
    Object.assign(this, deps);
    for (const m of [
      'checkIn',
      'getQueue',
      'call',
      'complete',
      'cancel',
      'noShow',
      'assignPatient',
      'createLead',
      'createDevice',
      'listDevices',
      'revokeDevice'
    ]) {
      this[m] = this[m].bind(this);
    }
  }

  /**
   * When the request is authenticated via a STAFF walkin token (not JWT), every
   * entry-targeting endpoint must verify the entry belongs to the device's clinic
   * location — otherwise a staff link for clinic A could call/complete entries from
   * clinic B by guessing IDs. JWT logins bypass this check (they have RBAC instead).
   */
  async _assertStaffScopeForEntry(request) {
    const device = request.walkinDevice;
    if (!device || device.role !== 'staff') return;

    const entry = await this.walkinQueueRepo.findEntryById(Number(request.params.id), device.organizationId);
    if (!entry) throw new WalkinNotFoundError();
    if (entry.clinicLocationId !== device.clinicLocationId) {
      throw new ForbiddenError('This walk-in belongs to a different clinic location');
    }
  }

  // ── Public (X-Walkin-Token header) ───────────────────────────────────
  async checkIn(request, reply) {
    const { organizationId, clinicLocationId } = request.walkinDevice;
    const data = await this.checkInCmd.execute({
      organizationId,
      clinicLocationId,
      ...request.body
    });
    return reply.code(201).send({ success: true, message: 'Checked in successfully', data });
  }

  // ── Queue + actions (JWT or staff walkin token) ─────────────────────
  async getQueue(request, reply) {
    // Staff token → force-scope to that device's clinic location, ignore any
    // client-supplied override.
    const forceLocationId = request.walkinDevice?.role === 'staff' ? request.walkinDevice.clinicLocationId : undefined;

    const data = await this.getQueueQuery.execute({
      organizationId: request.redisData.organizationId,
      clinicLocationId: forceLocationId ?? request.query.clinicLocationId,
      providerId: request.query.providerId,
      status: request.query.status,
      page: request.query.page,
      limit: request.query.limit
    });
    return reply.code(200).send({ success: true, data });
  }

  async call(request, reply) {
    await this._assertStaffScopeForEntry(request);
    const data = await this.callCmd.execute({
      id: request.params.id,
      organizationId: request.redisData.organizationId,
      providerId: request.body?.providerId,
      userId: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Walk-in called', data });
  }

  async complete(request, reply) {
    await this._assertStaffScopeForEntry(request);
    const data = await this.completeCmd.execute({
      id: request.params.id,
      organizationId: request.redisData.organizationId,
      resultingAppointmentId: request.body?.resultingAppointmentId,
      userId: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Walk-in completed', data });
  }

  async cancel(request, reply) {
    await this._assertStaffScopeForEntry(request);
    const data = await this.cancelCmd.execute({
      id: request.params.id,
      organizationId: request.redisData.organizationId,
      reason: request.body?.reason,
      userId: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Walk-in cancelled', data });
  }

  async noShow(request, reply) {
    await this._assertStaffScopeForEntry(request);
    const data = await this.noShowCmd.execute({
      id: request.params.id,
      organizationId: request.redisData.organizationId,
      userId: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Walk-in marked as no-show', data });
  }

  async assignPatient(request, reply) {
    await this._assertStaffScopeForEntry(request);
    const data = await this.assignPatientCmd.execute({
      id: request.params.id,
      organizationId: request.redisData.organizationId,
      patientId: request.body.patientId,
      userId: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Patient assigned', data });
  }

  async createLead(request, reply) {
    await this._assertStaffScopeForEntry(request);
    const data = await this.createLeadCmd.execute({
      id: request.params.id,
      organizationId: request.redisData.organizationId,
      userId: request.redisData.userId,
      patient: request.body.patient
    });
    return reply.code(201).send({ success: true, message: 'Lead created from walk-in', data });
  }

  // ── Admin device management ────────────────────────────────────────
  async createDevice(request, reply) {
    const data = await this.createDeviceCmd.execute({
      organizationId: request.redisData.organizationId,
      clinicLocationId: request.body.clinicLocationId,
      label: request.body.label,
      role: request.body.role,
      userId: request.redisData.userId
    });
    return reply.code(201).send({ success: true, message: 'Walk-in device created', data });
  }

  async listDevices(request, reply) {
    const data = await this.getDevicesQuery.execute({
      organizationId: request.redisData.organizationId,
      clinicLocationId: request.query.clinicLocationId
    });
    return reply.code(200).send({ success: true, data });
  }

  async revokeDevice(request, reply) {
    const data = await this.revokeDeviceCmd.execute({
      deviceId: request.params.id,
      organizationId: request.redisData.organizationId,
      userId: request.redisData.userId
    });
    return reply.code(200).send({ success: true, message: 'Walk-in device revoked', data });
  }
}
