import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';
import {
  CASE_SELECT,
  SOAP_NOTE_INCLUDE,
  SOAP_NOTE_FULL_INCLUDE,
  SOAP_NOTE_LIST_INCLUDE
} from '../domain/soap.fields.js';

const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

const normalizeValue = (value) => {
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value instanceof Date) return value;
  if (value && typeof value === 'object') {
    if (typeof value.toNumber === 'function') return value.toNumber();
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalizeValue(v)]));
  }
  return value;
};

const normalizeRecord = (record) => (record ? normalizeValue(record) : record);
const normalizeRecords = (records = []) => records.map(normalizeRecord);

export class SoapRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async findCaseById(caseId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return normalizeRecord(
      await prisma.case.findFirst({
        where: { id: caseId, organizationId, deletedAt: null },
        select: CASE_SELECT
      })
    );
  }

  async logActivity(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return normalizeRecord(await prisma.activity.create({ data }));
  }

  async findSoapNoteById(noteId, caseId, organizationId, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return normalizeRecord(
      await prisma.soapNote.findFirst({
        where: { id: noteId, caseId, organizationId, deletedAt: null },
        include: SOAP_NOTE_FULL_INCLUDE
      })
    );
  }

  async findSoapNotes(
    { caseId, patientId, organizationId, fromDate, toDate, status, page = 1, limit = 10 },
    opts = {}
  ) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);

    if (!organizationId) throw new Error('organizationId is required');
    const where = { organizationId, deletedAt: null };
    if (caseId) where.caseId = caseId;
    if (patientId) where.patientId = patientId;
    if (status) where.status = status;
    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) where.createdAt.gte = new Date(fromDate);
      if (toDate) where.createdAt.lte = new Date(toDate);
    }

    const [count, rows] = await Promise.all([
      prisma.soapNote.count({ where }),
      prisma.soapNote.findMany({
        where,
        include: SOAP_NOTE_LIST_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      })
    ]);

    return { count, rows: normalizeRecords(rows) };
  }

  async createSoapNote(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return normalizeRecord(
      await prisma.soapNote.create({
        data,
        include: SOAP_NOTE_INCLUDE
      })
    );
  }

  async updateSoapNote(noteId, data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return normalizeRecord(
      await prisma.soapNote.update({
        where: { id: noteId },
        data,
        include: SOAP_NOTE_FULL_INCLUDE
      })
    );
  }

  async softDeleteSoapNote(noteId, { caseId, organizationId }, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    const result = await prisma.soapNote.updateMany({
      where: { id: noteId, caseId, organizationId, deletedAt: null },
      data: { deletedAt: new Date() }
    });
    return result.count > 0;
  }

  async createSoapNoteVersion(data, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return normalizeRecord(await prisma.soapNoteVersion.create({ data }));
  }

  async findTemplateByKey(key, opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return normalizeRecord(await prisma.soapTemplate.findFirst({ where: { key, isActive: true } }));
  }

  async findAllTemplates(opts = {}) {
    const prisma = getPrismaClient(this._prisma, opts.transaction);
    return normalizeRecords(await prisma.soapTemplate.findMany({ where: { isActive: true }, orderBy: { id: 'asc' } }));
  }
}
