import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router-dom';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import AuthLayout from '../../components/AuthLayout';
import { ApiErrorResponse, useAuth } from '../../hooks/useAuth';

const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, 'El nombre es obligatorio'),
    lastName: z.string().trim().min(1, 'El apellido es obligatorio'),
    email: z
      .string()
      .trim()
      .min(1, 'El correo es obligatorio')
      .email('Ingresa un correo válido'),
    password: z
      .string()
      .trim()
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .regex(
        /^(?=.*[A-Za-z])(?=.*\d).+$/,
        'Debe contener letras y números'
      ),
    confirmPassword: z.string().trim().min(1, 'Debes confirmar la contraseña'),
    carnet: z.string().trim().optional(),
    career: z.string().trim().optional(),
    cycle: z.string().trim().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

type RegisterPayloadDto = Omit<RegisterFormValues, 'confirmPassword'>;

type RegisterAlert = {
  message: string;
  type: 'success' | 'error';
};

const DEFAULT_VALUES: RegisterFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
  carnet: '',
  career: '',
  cycle: '',
};

const RegisterPage = () => {
  const { register: registerUser, isRegistering } = useAuth();
  const [alertState, setAlertState] = useState<RegisterAlert | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
    clearErrors,
    reset,
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const extractErrorMessage = (error: unknown) => {
    if (isAxiosError<ApiErrorResponse>(error)) {
      return (
        error.response?.data?.message ??
        error.message ??
        'No fue posible completar el registro. Intenta nuevamente.'
      );
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'No fue posible completar el registro. Intenta nuevamente.';
  };

  const handleRegister = async (values: RegisterFormValues) => {
    try {
      clearErrors('root');
      setAlertState(null);

      const payload: RegisterPayloadDto = {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        carnet: values.carnet || undefined,
        career: values.career || undefined,
        cycle: values.cycle || undefined,
      };

      const response = await registerUser(payload);

      setAlertState({
        type: 'success',
        message: response?.message ?? 'Registro exitoso. Revisa tu correo para continuar.',
      });

      reset({
        firstName: '',
        lastName: '',
        email: values.email,
        password: '',
        confirmPassword: '',
        carnet: '',
        career: '',
        cycle: '',
      });
    } catch (error) {
      const message = extractErrorMessage(error);
      setAlertState({ type: 'error', message });

      const normalizedMessage = message.toLowerCase();
      if (normalizedMessage.includes('correo') || normalizedMessage.includes('email')) {
        setError('email', { type: 'server', message });
      } else {
        setError('root', { type: 'server', message });
      }
    }
  };

  return (
    <AuthLayout
      title="Crear cuenta"
      subtitle="Crea tu perfil para comenzar a gestionar tus talleres."
    >
      <Stack
        component="form"
        spacing={3}
        onSubmit={handleSubmit(handleRegister)}
        noValidate
        autoComplete="off"
      >
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Nombre"
              {...register('firstName')}
              error={Boolean(errors.firstName)}
              helperText={errors.firstName?.message}
              fullWidth
            />
            <TextField
              label="Apellido"
              {...register('lastName')}
              error={Boolean(errors.lastName)}
              helperText={errors.lastName?.message}
              fullWidth
            />
          </Stack>

          <TextField
            label="Correo institucional"
            type="email"
            autoComplete="email"
            placeholder="usuario@umg.edu"
            {...register('email')}
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
            fullWidth
          />

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Contraseña"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              {...register('password')}
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
              fullWidth
            />
            <TextField
              label="Confirmar contraseña"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              {...register('confirmPassword')}
              error={Boolean(errors.confirmPassword)}
              helperText={errors.confirmPassword?.message}
              fullWidth
            />
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Carnet"
              {...register('carnet')}
              error={Boolean(errors.carnet)}
              helperText={errors.carnet?.message}
              fullWidth
            />
            <TextField
              label="Carrera"
              {...register('career')}
              error={Boolean(errors.career)}
              helperText={errors.career?.message}
              fullWidth
            />
            <TextField
              label="Ciclo"
              {...register('cycle')}
              error={Boolean(errors.cycle)}
              helperText={errors.cycle?.message}
              fullWidth
            />
          </Stack>
        </Stack>

        {alertState && (
          <Alert severity={alertState.type} variant="outlined">
            {alertState.message}
          </Alert>
        )}

        <Button type="submit" variant="contained" size="large" disabled={isRegistering}>
          {isRegistering ? 'Registrando…' : 'Registrarme'}
        </Button>

        <Typography variant="body2" color="text.secondary" textAlign="center">
          ¿Ya tienes cuenta?{' '}
          <Link component={RouterLink} to="/" underline="hover">
            Inicia sesión
          </Link>
        </Typography>
      </Stack>
    </AuthLayout>
  );
};

export default RegisterPage;