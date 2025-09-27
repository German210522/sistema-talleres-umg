import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';

export async function createTeacherProfile(params: {
  userId: string;
  bio?: string;
  expertise?: string;
  phone?: string;
}) {
  const user = await prisma.user.findUnique({ where: { id: params.userId } });
  if (!user) {
    throw new ApiError(404, 'Usuario no encontrado');
  }

  return prisma.teacher.upsert({
    where: { userId: params.userId },
    update: {
      bio: params.bio,
      expertise: params.expertise,
      phone: params.phone,
    },
    create: {
      userId: params.userId,
      bio: params.bio,
      expertise: params.expertise,
      phone: params.phone,
    },
  });
}

export async function listTeachers() {
  return prisma.teacher.findMany({ include: { user: true, workshops: true } });
}