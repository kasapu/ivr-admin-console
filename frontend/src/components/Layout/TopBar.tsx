import React from 'react';
import { AppBar, Toolbar, IconButton, Typography, Box, Chip, Tooltip, Button } from '@mui/material';
import { Menu as MenuIcon, Logout as LogoutIcon, Notifications as BellIcon } from '@mui/icons-material';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';

const routeTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/messages': 'Messages',
  '/hours-of-operation': 'Hours of Operation',
  '/phone-numbers': 'Phone Numbers',
  '/approvals': 'Approvals',
  '/audit': 'Audit Trail',
  '/active-config': 'Active Config API',
};

interface TopBarProps {
  drawerWidth: number;
  onMenuClick: () => void;
}

export default function TopBar({ drawerWidth, onMenuClick }: TopBarProps) {
  const location = useLocation();
  const { user, logout } = useAuth();

  const title = Object.entries(routeTitles).find(([path]) =>
    location.pathname.startsWith(path)
  )?.[1] || 'IVR Admin Console';

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        width: { sm: `calc(100% - ${drawerWidth}px)` },
        ml: { sm: `${drawerWidth}px` },
        bgcolor: 'white',
        borderBottom: '1px solid',
        borderColor: 'divider',
        color: 'text.primary',
      }}
    >
      <Toolbar>
        <IconButton
          edge="start"
          onClick={onMenuClick}
          sx={{ mr: 2, display: { sm: 'none' } }}
        >
          <MenuIcon />
        </IconButton>

        <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1 }}>
          {title}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            label="PRODUCTION"
            size="small"
            sx={{
              bgcolor: '#FFF3E0',
              color: '#E65100',
              fontWeight: 700,
              fontSize: '0.65rem',
              letterSpacing: '0.05em',
            }}
          />

          <Tooltip title="Notifications">
            <IconButton size="small">
              <BellIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={`Logout (${user?.email})`}>
            <IconButton size="small" onClick={logout} color="default">
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
