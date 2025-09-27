import { Box, Container, Paper, Stack, Typography } from '@mui/material';
import { PropsWithChildren } from 'react';

const AuthLayout = ({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) => {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(circle at top left, rgba(29, 78, 216, 0.08), transparent 55%), #f8fafc',
      }}
    >
      <Container maxWidth="md">
        <Paper elevation={6} sx={{ display: 'flex', overflow: 'hidden', borderRadius: 4 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            sx={{ width: '100%', minHeight: { md: '520px' } }}
          >
            <Stack
              sx={{
                flex: { md: 1 },
                background: 'linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%)',
                color: 'white',
                p: { xs: 4, md: 6 },
                justifyContent: 'space-between',
              }}
            >
              <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
                <Typography variant="h4" component="h1">
                  Talleres UMG
                </Typography>
                <Box
                  component="img"
                  src="/Umg.png"
                  alt="Logo Universidad Mariano Gálvez"
                  sx={{ width: { xs: 100, md: 140 }, height: 'auto' }}
                />
                <Typography variant="body1" sx={{ opacity: 0.8 }}>
                  {subtitle ?? 'Gestiona tus talleres, participantes y asistencia de forma sencilla.'}
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ opacity: 0.6 }}>
                © {new Date().getFullYear()} Universidad Mariano Gálvez de Guatemala
              </Typography>
            </Stack>

            <Stack
              sx={{ flex: { md: 1 }, p: { xs: 4, md: 6 }, gap: 4, justifyContent: 'center' }}
            >
              <Stack spacing={1.5}>
                <Typography variant="h5" component="h2">
                  {title}
                </Typography>
                {subtitle && (
                  <Typography variant="body2" color="text.secondary">
                    {subtitle}
                  </Typography>
                )}
              </Stack>
              {children}
            </Stack>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
};

export default AuthLayout;