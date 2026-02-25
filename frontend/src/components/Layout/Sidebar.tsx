import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box, Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Divider, Typography, Chip, Tooltip,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Message as MessageIcon,
  Schedule as ScheduleIcon,
  Phone as PhoneIcon,
  HistoryEdu as AuditIcon,
  CheckCircle as ApprovalIcon,
  Api as ApiIcon,
  AccessTime as HoursIcon,
} from '@mui/icons-material';
import { useAuth } from '../../auth/AuthProvider';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon /> },
  { divider: true, label: 'Content' },
  { label: 'Messages', path: '/messages', icon: <MessageIcon /> },
  { label: 'Hours of Operation', path: '/hours-of-operation', icon: <HoursIcon /> },
  { label: 'Phone Numbers', path: '/phone-numbers', icon: <PhoneIcon /> },
  { divider: true, label: 'Workflow' },
  { label: 'Approvals', path: '/approvals', icon: <ApprovalIcon />, badge: true },
  { divider: true, label: 'System' },
  { label: 'Audit Trail', path: '/audit', icon: <AuditIcon /> },
  { label: 'Active Config API', path: '/active-config', icon: <ApiIcon /> },
];

interface SidebarProps {
  drawerWidth: number;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function DrawerContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (path: string) => location.pathname.startsWith(path) && path !== '/';

  const roleColor = (roles: string[]) => {
    if (roles.includes('ivr-admin')) return 'error';
    if (roles.includes('ivr-approver')) return 'warning';
    if (roles.includes('ivr-editor')) return 'primary';
    return 'default';
  };

  const roleLabel = (roles: string[]) => {
    if (roles.includes('ivr-admin')) return 'Admin';
    if (roles.includes('ivr-approver')) return 'Approver';
    if (roles.includes('ivr-editor')) return 'Editor';
    return 'Read Only';
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo */}
      <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ width: 36, height: 36, bgcolor: 'primary.main', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <PhoneIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} color="primary.main" lineHeight={1.2}>
            IVR Admin
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Console
          </Typography>
        </Box>
      </Box>

      <Divider />

      {/* Navigation */}
      <List sx={{ px: 1.5, py: 1, flexGrow: 1 }}>
        {navItems.map((item, idx) => {
          if ('divider' in item && item.divider) {
            return (
              <React.Fragment key={idx}>
                {idx > 0 && <Divider sx={{ my: 1 }} />}
                <Typography variant="caption" color="text.disabled" sx={{ px: 1.5, py: 0.5, display: 'block', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  {item.label}
                </Typography>
              </React.Fragment>
            );
          }

          const active = isActive(item.path!);
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.25 }}>
              <ListItemButton
                onClick={() => navigate(item.path!)}
                selected={active}
                sx={{
                  borderRadius: 2,
                  py: 1,
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'white',
                    '& .MuiListItemIcon-root': { color: 'white' },
                    '&:hover': { bgcolor: 'primary.dark' },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: active ? 'white' : 'text.secondary' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ variant: 'body2', fontWeight: active ? 600 : 400 }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      {/* User info */}
      <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
          <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: 'primary.light', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.8rem', fontWeight: 700 }}>
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {user?.name || 'User'}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {user?.email}
            </Typography>
          </Box>
        </Box>
        <Chip
          label={roleLabel(user?.roles || [])}
          color={roleColor(user?.roles || []) as any}
          size="small"
          sx={{ fontSize: '0.65rem', height: 20 }}
        />
      </Box>
    </Box>
  );
}

export default function Sidebar({ drawerWidth, mobileOpen, onMobileClose }: SidebarProps) {
  return (
    <>
      {/* Mobile drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        <DrawerContent />
      </Drawer>

      {/* Permanent drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            border: 'none',
            boxShadow: '2px 0 8px rgba(0,0,0,0.04)',
          },
        }}
        open
      >
        <DrawerContent />
      </Drawer>
    </>
  );
}
