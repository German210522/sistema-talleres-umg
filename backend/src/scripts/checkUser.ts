import { prisma } from '../config/prisma';

async function checkUser() {
  try {
    console.log('Consultando usuario...');
    
    const user = await prisma.user.findUnique({
      where: { email: 'nuevo.usuario@miumg.edu.gt' }
    });

    if (user) {
      console.log('Usuario encontrado:');
      console.log('Email:', user.email);
      console.log('Activo:', user.isActive);
      console.log('Rol:', user.role);
      console.log('ID:', user.id);
      console.log('Creado:', user.createdAt);
      console.log('Nombre:', user.firstName, user.lastName);
      console.log('Carnet:', user.carnet);
    } else {
      console.log('Usuario no encontrado');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUser();