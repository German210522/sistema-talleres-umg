const { Client } = require('pg');

async function queryUser() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:admin123@localhost:5433/umg_workshops'
  });

  try {
    await client.connect();
    console.log('Conectado a la base de datos');

    // Consultar usuario
    const userResult = await client.query(`
      SELECT u.email, u."firstName", u."lastName", u.role, u."isActive", u."createdAt"
      FROM "User" u 
      WHERE u.email = $1
    `, ['nuevo.usuario@miumg.edu.gt']);

    if (userResult.rows.length > 0) {
      console.log('Usuario encontrado:');
      console.log(userResult.rows[0]);

      // Consultar verificación de email
      const verificationResult = await client.query(`
        SELECT ev.code, ev.status, ev."expiresAt", ev."createdAt"
        FROM "EmailVerification" ev
        JOIN "User" u ON ev."userId" = u.id
        WHERE u.email = $1
      `, ['nuevo.usuario@miumg.edu.gt']);

      if (verificationResult.rows.length > 0) {
        console.log('\nVerificación de email:');
        console.log(verificationResult.rows[0]);
      } else {
        console.log('\nNo se encontró verificación de email');
      }
    } else {
      console.log('Usuario no encontrado');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

queryUser();