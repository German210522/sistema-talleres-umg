import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiError';
import { env } from '../config/env';
import { generateVerificationCode, hashOpaqueToken, signAccessToken, signRefreshToken, tokensMatch } from '../utils/token';
import { sendMail } from '../utils/mailer';
import { logger } from '../config/logger';

const MIUMG_DOMAIN = '@miumg.edu.gt';
const DEFAULT_REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function parseDurationToMs(value: string): number | null {
  const match = value.trim().toLowerCase().match(/^([0-9]+)([smhd])$/);
  if (!match) {
    return null;
  }

  const amount = Number(match[1]);
  const unit = match[2];

  if (Number.isNaN(amount) || amount <= 0) {
    return null;
  }

  switch (unit) {
    case 's':
      return amount * 1000;
    case 'm':
      return amount * 60 * 1000;
    case 'h':
      return amount * 60 * 60 * 1000;
    case 'd':
      return amount * 24 * 60 * 60 * 1000;
    default:
      return null;
  }
}

function getRefreshTokenExpirationDate(token: string): Date {
  const decoded = jwt.decode(token) as { exp?: number } | null;

  if (decoded?.exp) {
    return new Date(decoded.exp * 1000);
  }

  const fallbackTtl = parseDurationToMs(env.REFRESH_TOKEN_EXPIRES_IN) ?? DEFAULT_REFRESH_TOKEN_TTL_MS;
  return new Date(Date.now() + fallbackTtl);
}

export async function register(req: Request, res: Response) {
  const { email, password, firstName, lastName, carnet, career, cycle } = req.body;

  if (!email.endsWith(MIUMG_DOMAIN)) {
    throw new ApiError(400, 'El correo debe ser institucional (@miumg.edu.gt)');
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new ApiError(409, 'El correo ya está registrado');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: hashedPassword,
      firstName,
      lastName,
      carnet,
      career,
      cycle,
      verification: {
        create: {
          code: generateVerificationCode(),
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      },
    },
    include: { verification: true },
  });

  // En desarrollo, no enviar email real
  if (env.NODE_ENV === 'development') {
    logger.info(`Usuario registrado: ${email} - Código de verificación: ${user.verification?.code}`);
    res.status(201).json({ 
      message: 'Usuario registrado exitosamente. En desarrollo, el código de verificación se muestra en los logs del servidor.',
      verificationCode: user.verification?.code // Solo para desarrollo
    });
  } else {
    await sendMail({
      to: email,
      subject: 'Verificación de cuenta - Talleres UMG',
      html: `<p>Hola ${firstName},</p><p>Tu código de verificación es <strong>${user.verification?.code}</strong>.</p>`,
    });

    logger.info(`Usuario registrado: ${email}`);
    res.status(201).json({ message: 'Usuario registrado. Revisa tu correo para verificar la cuenta.' });
  }
}

export async function verifyEmail(req: Request, res: Response) {
  const { email, code } = req.body;
  const user = await prisma.user.findUnique({ where: { email }, include: { verification: true } });

  if (!user || !user.verification) {
    throw new ApiError(404, 'Usuario no encontrado o sin verificación pendiente');
  }

  if (user.verification.expiresAt < new Date()) {
    throw new ApiError(400, 'El código ha expirado');
  }

  if (user.verification.code !== code) {
    throw new ApiError(400, 'Código inválido');
  }

  await prisma.emailVerification.update({
    where: { id: user.verification.id },
    data: { status: 'VERIFIED' },
  });

  res.json({ message: 'Correo verificado correctamente' });
}

export async function resendVerification(req: Request, res: Response) {
  const { email } = req.body;

  const user = await prisma.user.findUnique({ where: { email }, include: { verification: true } });
  if (!user) {
    throw new ApiError(404, 'Usuario no encontrado');
  }

  const code = generateVerificationCode();
  await prisma.emailVerification.upsert({
    where: { userId: user.id },
    update: { code, expiresAt: new Date(Date.now() + 15 * 60 * 1000), status: 'PENDING' },
    create: { userId: user.id, code, expiresAt: new Date(Date.now() + 15 * 60 * 1000) },
  });

  await sendMail({
    to: email,
    subject: 'Reenvío de verificación - Talleres UMG',
    html: `<p>Tu nuevo código de verificación es <strong>${code}</strong>.</p>`,
  });

  res.json({ message: 'Verificación reenviada' });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email }, include: { verification: true } });
  if (!user) {
    throw new ApiError(401, 'Credenciales inválidas');
  }

  if (user.verification?.status !== 'VERIFIED') {
    throw new ApiError(403, 'Debes verificar tu correo antes de iniciar sesión');
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    throw new ApiError(401, 'Credenciales inválidas');
  }

  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  const refreshToken = signRefreshToken({ sub: user.id, email: user.email });
  const hashedRefreshToken = hashOpaqueToken(refreshToken);

  await prisma.$transaction(async (tx) => {
    const existingTokens = await tx.refreshToken.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
    });

    const maxTokens = env.MAX_ACTIVE_REFRESH_TOKENS;
    const exceedsLimitBy = existingTokens.length + 1 - maxTokens;

    if (exceedsLimitBy > 0) {
      const tokensToRemove = existingTokens.slice(0, exceedsLimitBy);
      const idsToDelete = tokensToRemove.map((tokenEntry) => tokenEntry.id);

      await tx.refreshToken.deleteMany({
        where: { id: { in: idsToDelete } },
      });
    }

    await tx.refreshToken.create({
      data: {
        token: hashedRefreshToken,
        userId: user.id,
        expiresAt: getRefreshTokenExpirationDate(refreshToken),
      },
    });
  });

  res.json({
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
  });
}

export async function refreshToken(req: Request, res: Response) {
  const { token } = req.body;

  try {
    const payload = jwt.verify(token, env.REFRESH_TOKEN_SECRET) as { sub: string; email: string };

    const savedToken = await prisma.refreshToken.findFirst({ where: { userId: payload.sub } });
    if (!savedToken || savedToken.expiresAt < new Date() || !tokensMatch(savedToken.token, token)) {
      throw new ApiError(401, 'Refresh token inválido o expirado');
    }

    const newAccessToken = signAccessToken({ sub: payload.sub, email: payload.email });
    const newRefreshToken = signRefreshToken({ sub: payload.sub, email: payload.email });
    const newHashedRefreshToken = hashOpaqueToken(newRefreshToken);

    await prisma.refreshToken.update({
      where: { id: savedToken.id },
      data: { token: newHashedRefreshToken, expiresAt: getRefreshTokenExpirationDate(newRefreshToken) },
    });

    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (error) {
    throw new ApiError(401, 'Refresh token inválido', error);
  }
}

export async function logout(req: Request, res: Response) {
  const { refreshToken } = req.body;

  if (refreshToken) {
    await prisma.refreshToken.deleteMany({ where: { token: hashOpaqueToken(refreshToken) } });
  }

  res.json({ message: 'Sesión cerrada correctamente' });
}

export async function requestPasswordReset(req: Request, res: Response) {
  const { email } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return res.json({ message: 'Si existe la cuenta, recibirás un correo con instrucciones' });
  }

  const code = generateVerificationCode();
  await prisma.emailVerification.upsert({
    where: { userId: user.id },
    update: { code, expiresAt: new Date(Date.now() + 15 * 60 * 1000), status: 'PENDING' },
    create: { userId: user.id, code, expiresAt: new Date(Date.now() + 15 * 60 * 1000) },
  });

  await sendMail({
    to: email,
    subject: 'Recuperación de contraseña - Talleres UMG',
    html: `<p>Tu código para restablecer contraseña es <strong>${code}</strong>.</p>`,
  });

  res.json({ message: 'Si existe la cuenta, recibirás un correo con instrucciones' });
}

export async function resetPassword(req: Request, res: Response) {
  const { email, code, newPassword } = req.body;

  const user = await prisma.user.findUnique({ where: { email }, include: { verification: true } });
  if (!user || !user.verification) {
    throw new ApiError(404, 'Usuario no encontrado');
  }

  if (user.verification.code !== code || user.verification.expiresAt < new Date()) {
    throw new ApiError(400, 'Código inválido o expirado');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      verification: {
        update: { status: 'VERIFIED' },
      },
    },
  });

  res.json({ message: 'Contraseña actualizada correctamente' });
}