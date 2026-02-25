import React, { useState } from 'react';
import {
  Box, Card, CardContent, TextField, Button, Typography, Alert,
  CircularProgress, Chip, Divider, Stack, InputAdornment, IconButton,
} from '@mui/material';
import {
  LockOutlined, PersonOutline, Visibility, VisibilityOff,
} from '@mui/icons-material';
import { useAuth } from '../../auth/AuthProvider';
import { localLogin } from '../../auth/localAuth';

const DEMO_ACCOUNTS = [
  { username: 'admin',    password: 'admin123',    label: 'Admin',    color: 'error'   as const },
  { username: 'editor',   password: 'editor123',   label: 'Editor',   color: 'primary' as const },
  { username: 'approver', password: 'approver123', label: 'Approver', color: 'warning' as const },
  { username: 'viewer',   password: 'viewer123',   label: 'Viewer',   color: 'default' as const },
];

export default function LoginPage() {
  const { setLocalSession } = useAuth();
  const [username, setUsername]     = useState('');
  const [password, setPassword]     = useState('');
  const [showPass, setShowPass]     = useState(false);
  const [loading,  setLoading]      = useState(false);
  const [error,    setError]        = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) { setError('Username and password are required.'); return; }
    setError(null);
    setLoading(true);
    try {
      const { token, user } = await localLogin(username.trim(), password);
      setLocalSession(token, user);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Login failed. Check your credentials.';
      setError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (u: string, p: string) => { setUsername(u); setPassword(p); setError(null); };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1565C0 0%, #0D47A1 50%, #01579B 100%)',
        p: 2,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 440, borderRadius: 3, boxShadow: 10 }}>
        <CardContent sx={{ p: 4 }}>
          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <Box
              sx={{
                width: 64, height: 64, borderRadius: '50%',
                bgcolor: 'primary.main', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                mx: 'auto', mb: 2,
              }}
            >
              <LockOutlined sx={{ color: 'white', fontSize: 32 }} />
            </Box>
            <Typography variant="h5" fontWeight={700} gutterBottom>
              IVR Admin Console
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Sign in to manage your IVR configuration
            </Typography>
          </Box>

          {/* Error alert */}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Login form */}
          <Box component="form" onSubmit={handleSubmit} noValidate>
            <TextField
              label="Username"
              fullWidth
              margin="normal"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutline color="action" />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              label="Password"
              fullWidth
              margin="normal"
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlined color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPass((s) => !s)} edge="end" tabIndex={-1}>
                      {showPass ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              sx={{ mt: 2, mb: 1, py: 1.5, fontWeight: 700 }}
            >
              {loading ? <CircularProgress size={22} color="inherit" /> : 'Sign In'}
            </Button>
          </Box>

          {/* Demo accounts */}
          <Divider sx={{ my: 2.5 }}>
            <Typography variant="caption" color="text.secondary">
              Demo accounts (click to fill)
            </Typography>
          </Divider>
          <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="center" useFlexGap>
            {DEMO_ACCOUNTS.map((acc) => (
              <Chip
                key={acc.username}
                label={acc.label}
                color={acc.color}
                size="small"
                variant="outlined"
                clickable
                disabled={loading}
                onClick={() => fillDemo(acc.username, acc.password)}
                sx={{ fontWeight: 600 }}
              />
            ))}
          </Stack>
          <Typography variant="caption" color="text.secondary" display="block" textAlign="center" mt={1}>
            Passwords: &lt;role&gt;123 (e.g.&nbsp;<code>admin123</code>)
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
