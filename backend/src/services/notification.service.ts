import { prisma } from '../config/prisma';
import { logger } from '../config/logger';

interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export async function createNotification(payload: NotificationPayload) {
  const notification = await prisma.notification.create({
    data: {
      userId: payload.userId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      metadata: payload.metadata ?? null,
    },
  });

  logger.info(`Notificación enviada a ${payload.userId}: ${payload.type}`);
  return notification;
}