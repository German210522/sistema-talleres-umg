import { Button, Container, Stack, Typography } from '@mui/material';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';

const DashboardPage = () => {
  const { user, logout, isAuthenticated } = useAuthContext();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Stack spacing={3}>
        <Typography variant="h4" component="h1">
          ¡Bienvenido, {user?.firstName ?? 'Usuario'}!
        </Typography>
        <Typography color="text.secondary">
          Este es tu panel general. Aquí podrás gestionar tus talleres, visualizar progreso y acceder a recursos clave
          del semestre.
        </Typography>

        <Stack direction="row" spacing={2}>
          <Button variant="contained">Ir al catálogo</Button>
          <Button variant="outlined">Ver mis talleres</Button>
        </Stack>

        <Button variant="text" color="error" onClick={() => logout()} sx={{ alignSelf: 'flex-start' }}>
          Cerrar sesión
        </Button>
      </Stack>
    </Container>
  );
};

export default DashboardPage;