import { NotFoundError, BadRequestError, ConflictError } from '../../../shared/errors/app.error.js';

export class AppointmentNotFoundError extends NotFoundError {
  constructor() {
    super('Appointment not found');
    this.code = 'APPOINTMENT_NOT_FOUND';
  }
}

export class AppointmentConflictError extends ConflictError {
  constructor() {
    super('Provider already has an appointment in this time slot');
    this.code = 'APPOINTMENT_CONFLICT';
  }
}

export class AppointmentInvalidTimeError extends BadRequestError {
  constructor() {
    super('End time must be after start time');
    this.code = 'APPOINTMENT_INVALID_TIME';
  }
}

export class AppointmentAlreadyCancelledError extends BadRequestError {
  constructor() {
    super('Appointment is already cancelled');
    this.code = 'APPOINTMENT_ALREADY_CANCELLED';
  }
}

export class AppointmentTypeCodeConflictError extends ConflictError {
  constructor() {
    super('Appointment type with same code already exists');
    this.code = 'APPOINTMENT_TYPE_CODE_CONFLICT';
  }
}

export class ProviderNotFoundError extends NotFoundError {
  constructor() {
    super('Provider not found');
    this.code = 'PROVIDER_NOT_FOUND';
  }
}

export class ClinicLocationNotFoundError extends NotFoundError {
  constructor() {
    super('Clinic location not found');
    this.code = 'CLINIC_LOCATION_NOT_FOUND';
  }
}

export class AppointmentTypeNotFoundError extends NotFoundError {
  constructor() {
    super('Appointment type not found');
    this.code = 'APPOINTMENT_TYPE_NOT_FOUND';
  }
}

export class ProviderHasActiveAppointmentsError extends ConflictError {
  constructor() {
    super('Provider has active appointments and cannot be deleted');
    this.code = 'PROVIDER_HAS_ACTIVE_APPOINTMENTS';
  }
}
