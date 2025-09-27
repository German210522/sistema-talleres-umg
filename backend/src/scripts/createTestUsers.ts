import { PrismaClient, Role, VerificationStatus } from '../../generated/prisma';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createTestUsers() {
  try {
    console.log('🔄 Creando usuarios de prueba...');

    // Hash de contraseñas
    const passwordHash = await bcrypt.hash('12345678', 10);

    // Usuario Administrador
    const admin = await prisma.user.upsert({
      where: { email: 'admin@umg.edu.gt' },
      update: {},
      create: {
        email: 'admin@umg.edu.gt',
        passwordHash,
        firstName: 'Admin',
        lastName: 'Sistema',
        role: Role.ADMIN,
        isActive: true,
        verification: {
          create: {
            code: '000000',
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 horas
            status: VerificationStatus.VERIFIED,
          },
        },
      },
    });

    // Usuario Docente
    const teacher = await prisma.user.upsert({
      where: { email: 'docente@umg.edu.gt' },
      update: {},
      create: {
        email: 'docente@umg.edu.gt',
        passwordHash,
        firstName: 'María',
        lastName: 'González',
        role: Role.DOCENTE,
        isActive: true,
        verification: {
          create: {
            code: '000000',
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            status: VerificationStatus.VERIFIED,
          },
        },
      },
    });

    // Usuario Alumno
    const student = await prisma.user.upsert({
      where: { email: 'alumno@umg.edu.gt' },
      update: {},
      create: {
        email: 'alumno@umg.edu.gt',
        passwordHash,
        firstName: 'Juan',
        lastName: 'Pérez',
        carnet: '2024001',
        career: 'Ingeniería en Sistemas',
        cycle: '2024-2',
        role: Role.ALUMNO,
        isActive: true,
        verification: {
          create: {
            code: '000000',
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            status: VerificationStatus.VERIFIED,
          },
        },
      },
    });

    // Usuario Staff
    const staff = await prisma.user.upsert({
      where: { email: 'staff@umg.edu.gt' },
      update: {},
      create: {
        email: 'staff@umg.edu.gt',
        passwordHash,
        firstName: 'Ana',
        lastName: 'López',
        role: Role.STAFF,
        isActive: true,
        verification: {
          create: {
            code: '000000',
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            status: VerificationStatus.VERIFIED,
          },
        },
      },
    });

    console.log('✅ Usuarios de prueba creados exitosamente:');
    console.log(`👤 Admin: ${admin.email} (${admin.role})`);
    console.log(`👤 Docente: ${teacher.email} (${teacher.role})`);
    console.log(`👤 Alumno: ${student.email} (${student.role})`);
    console.log(`👤 Staff: ${staff.email} (${staff.role})`);
    console.log('\n🔑 Contraseña para todos los usuarios: 12345678');

  } catch (error) {
    console.error('❌ Error creando usuarios de prueba:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUsers();