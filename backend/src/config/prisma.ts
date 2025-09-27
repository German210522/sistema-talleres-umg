import { PrismaClient } from '../../generated/prisma';
import { env } from './env';
import { logger } from './logger';

const prismaClientSingleton = () => {
  return new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });
};

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>;

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClientSingleton | undefined;
}

export const prisma = global.prisma ?? prismaClientSingleton();

if (env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

prisma
  .$connect()
  .then(() => logger.info('📦 Prisma connected'))
  .catch((error) => {
    logger.error(`❌ Prisma connection failed: ${(error as Error).message}`);
    process.exit(1);
  });