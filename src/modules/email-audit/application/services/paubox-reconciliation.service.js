import {
  getOrderEmailDisposition,
  getNotificationEmailDisposition
} from '../../../../shared/infrastructure/email/paubox/paubox.client.js';
import { logger, safeError } from '../../../../shared/infrastructure/logging/logger.js';

const reconcileLogger = logger.child({ module: 'paubox-reconciliation' });

const DELIVERED_STATUSES = new Set(['delivered', 'delivered via secure portal']);
const TEMPORARY_FAILURE_STATUSES = new Set(['soft bounced', 'soft bounced - mailbox full']);
const PERMANENT_FAILURE_STATUSES = new Set(['hard bounced']);

const STATUS_SEVERITY = { failed: 3, temporary_failure: 2, delivered: 1 };

function resolveDeliveryStatus(deliveryStatus) {
  if (PERMANENT_FAILURE_STATUSES.has(deliveryStatus)) return 'failed';
  if (TEMPORARY_FAILURE_STATUSES.has(deliveryStatus)) return 'temporary_failure';
  if (DELIVERED_STATUSES.has(deliveryStatus)) return 'delivered';
  return null;
}

function aggregateDeliveries(messageDeliveries) {
  let resolvedStatus = null;
  let earliestOpenedAt = null;

  for (const delivery of messageDeliveries ?? []) {
    const status = resolveDeliveryStatus(delivery?.status?.deliveryStatus);
    if (status && (!resolvedStatus || STATUS_SEVERITY[status] > STATUS_SEVERITY[resolvedStatus])) {
      resolvedStatus = status;
    }

    if (delivery?.status?.openedStatus === 'opened' && delivery?.status?.openedTime) {
      const openedTime = new Date(delivery.status.openedTime);
      if (!earliestOpenedAt || openedTime < earliestOpenedAt) {
        earliestOpenedAt = openedTime;
      }
    }
  }

  return { resolvedStatus, earliestOpenedAt };
}

async function fetchDisposition(emailClass, sourceTrackingId) {
  if (emailClass === 'order') return getOrderEmailDisposition(sourceTrackingId);
  return getNotificationEmailDisposition(sourceTrackingId);
}

export async function reconcileEmailAudit({ audit, updateEmailDeliveryStatusCmd, recordEmailOpenedCmd }) {
  try {
    const disposition = await fetchDisposition(audit.emailClass, audit.sourceTrackingId);
    const messageDeliveries = disposition?.data?.message?.message_deliveries;
    const { resolvedStatus, earliestOpenedAt } = aggregateDeliveries(messageDeliveries);

    if (earliestOpenedAt && !audit.openedAt) {
      await recordEmailOpenedCmd.execute({ sourceTrackingId: audit.sourceTrackingId, openedAt: earliestOpenedAt });
    }

    if (resolvedStatus && resolvedStatus !== audit.status) {
      await updateEmailDeliveryStatusCmd.execute({ sourceTrackingId: audit.sourceTrackingId, status: resolvedStatus });
    }
  } catch (err) {
    const statusCode = err?.response?.status ?? err?.status;
    if (statusCode === 404) {
      reconcileLogger.warn('Paubox message_receipt not found yet for tracking id', {
        operation: 'paubox.reconciliation',
        sourceTrackingId: audit.sourceTrackingId
      });
      return;
    }

    reconcileLogger.error('Failed to reconcile email audit via message_receipt', {
      operation: 'paubox.reconciliation',
      sourceTrackingId: audit.sourceTrackingId,
      error: safeError(err)
    });
    throw err;
  }
}
