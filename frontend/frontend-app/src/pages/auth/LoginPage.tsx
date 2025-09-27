import { Alert, Box, Button, Link, Stack, TextField, Typography } from '@mui/material';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router-dom';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import AuthLayout from '../../components/AuthLayout';
import { ApiErrorResponse, useAuth } from '../../hooks/useAuth';

type AlertVariant = 'success' | 'error';

type LoginAlert = {
  type: AlertVariant;
  message: string;
};

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'El correo es obligatorio')
    .email('Ingresa un correo válido'),
  password: z
    .string()
    .trim()
    .min(8, 'La contraseña debe tener al menos 8 caracteres'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEFAULT_VALUES: LoginFormValues = {
  email: '',
  password: '',
};

const LoginPage = () => {
  const { login, isLoggingIn } = useAuth();
  const [alertState, setAlertState] = useState<LoginAlert | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
    clearErrors,
    reset,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const extractErrorMessage = (error: unknown) => {
    if (isAxiosError<ApiErrorResponse>(error)) {
      return (
        error.response?.data?.message ??
        error.message ??
        'No fue posible iniciar sesión. Intenta nuevamente.'
      );
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'No fue posible iniciar sesión. Intenta nuevamente.';
  };

  const handleLogin = async (values: LoginFormValues) => {
    try {
      clearErrors('root');
      setAlertState(null);
      const response = await login(values);

      setAlertState({ type: 'success', message: 'Autenticación exitosa.' });

      // TODO: Persistir tokens una vez que el flujo de sesión esté implementado.
      reset({ email: values.email, password: '' });
      void response; // Evita advertencias mientras se integra el flujo de sesión.
    } catch (error) {
      const message = extractErrorMessage(error);
      setAlertState({ type: 'error', message });

      const normalizedMessage = message.toLowerCase();
      if (normalizedMessage.includes('contraseña')) {
        setError('password', { type: 'server', message });
      } else if (normalizedMessage.includes('correo') || normalizedMessage.includes('email')) {
        setError('email', { type: 'server', message });
      } else {
        setError('root', { type: 'server', message });
      }
    }
  };

  return (
    <AuthLayout title="Iniciar sesión" subtitle="Accede con tus credenciales institucionales.">
      <Stack component="form" spacing={3} onSubmit={handleSubmit(handleLogin)} noValidate>
        <Stack spacing={2}>
          <TextField
            label="Correo electrónico"
            type="email"
            placeholder="usuario@umg.edu"
            autoComplete="email"
            {...register('email')}
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
            fullWidth
          />
          <TextField
            label="Contraseña"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            {...register('password')}
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            fullWidth
          />
        </Stack>

        {alertState && (
          <Alert severity={alertState.type} variant="outlined">
            {alertState.message}
          </Alert>
        )}

        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Link component="button" type="button" variant="body2">
            ¿Olvidaste tu contraseña?
          </Link>
        </Stack>

        <Button type="submit" variant="contained" size="large" disabled={isLoggingIn}>
          {isLoggingIn ? 'Autenticando…' : 'Entrar'}
        </Button>

        <Box textAlign="center">
          <Typography variant="body2" color="text.secondary">
            ¿No tienes una cuenta?{' '}
            <Link component={RouterLink} to="/register" underline="hover">
              Regístrate aquí
            </Link>
          </Typography>
        </Box>
      </Stack>
    </AuthLayout>
  );
};

export default LoginPage;