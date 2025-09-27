import { prisma } from '../config/prisma';

interface AuditLogPayload {
  userId: string;
  action: string;
  entity: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

export async function registerAuditLog(payload: AuditLogPayload) {
  return prisma.auditLog.create({
    data: {
      userId: payload.userId,
      action: payload.action,
      entity: payload.entity,
      entityId: payload.entityId,
      metadata: payload.metadata ?? null,
    },
  });
}