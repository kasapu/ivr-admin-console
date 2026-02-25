import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, Card, CardContent, Typography, Button, Stack, Chip,
  List, ListItem, ListItemText, ListItemSecondaryAction, Divider,
  CircularProgress, Alert,
} from '@mui/material';
import {
  Message as MessageIcon, AccessTime as HoursIcon, Phone as PhoneIcon,
  CheckCircle as ApprovalIcon, Add as AddIcon, ArrowForward as ArrowIcon,
} from '@mui/icons-material';
import { messagesApi } from '../api/messages';
import { approvalsApi, auditApi } from '../api';
import StatusChip from '../components/common/StatusChip';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

interface StatCard {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  color: string;
  path: string;
  subLabel?: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ messages: 0, prod: 0, pending: 0, phones: 0 });
  const [recentMessages, setRecentMessages] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [recentAudit, setRecentAudit] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [msgsRes, prodRes, approvRes, auditRes] = await Promise.all([
          messagesApi.getAll({ limit: 5, sortBy: 'updatedAt', sortOrder: 'desc' }),
          messagesApi.getAll({ status: 'PROD', limit: 1 }),
          approvalsApi.getAll({ status: 'PENDING', limit: 5 }),
          auditApi.getAll({ limit: 8 }),
        ]);

        setRecentMessages(msgsRes.data.data || []);
        setPendingApprovals(approvRes.data.data || []);
        setRecentAudit(auditRes.data.data || []);
        setStats({
          messages: msgsRes.data.meta?.total || 0,
          prod: prodRes.data.meta?.total || 0,
          pending: approvRes.data.meta?.total || 0,
          phones: 0,
        });
      } catch (err) {
        console.error('Dashboard error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const statCards: StatCard[] = [
    { label: 'Total Messages', value: stats.messages, icon: <MessageIcon />, color: '#1565C0', path: '/messages', subLabel: `${stats.prod} in PROD` },
    { label: 'Pending Approvals', value: stats.pending, icon: <ApprovalIcon />, color: '#E65100', path: '/approvals', subLabel: 'Awaiting review' },
    { label: 'Active Hours Rules', value: '–', icon: <HoursIcon />, color: '#0288D1', path: '/hours-of-operation', subLabel: 'Manage schedules' },
    { label: 'Phone Numbers', value: '–', icon: <PhoneIcon />, color: '#2E7D32', path: '/phone-numbers', subLabel: 'Read to customer' },
  ];

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      {/* Stat Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {statCards.map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.label}>
            <Card
              sx={{ cursor: 'pointer', transition: 'transform 0.15s', '&:hover': { transform: 'translateY(-2px)' } }}
              onClick={() => navigate(card.path)}
            >
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {card.label}
                    </Typography>
                    <Typography variant="h4" fontWeight={700} sx={{ color: card.color, my: 0.5 }}>
                      {card.value}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">{card.subLabel}</Typography>
                  </Box>
                  <Box sx={{ p: 1.5, bgcolor: `${card.color}15`, borderRadius: 2, color: card.color }}>
                    {card.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {/* Recent Messages */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={700}>Recent Messages</Typography>
                <Button size="small" endIcon={<ArrowIcon />} onClick={() => navigate('/messages')}>
                  View All
                </Button>
              </Box>
              {recentMessages.length === 0 ? (
                <Alert severity="info">No messages yet. <Button size="small" onClick={() => navigate('/messages/new')}>Create one</Button></Alert>
              ) : (
                <List disablePadding>
                  {recentMessages.map((msg, idx) => (
                    <React.Fragment key={msg.id}>
                      {idx > 0 && <Divider />}
                      <ListItem
                        disablePadding
                        sx={{ py: 1.5, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' }, borderRadius: 1 }}
                        onClick={() => navigate(`/messages/${msg.id}`)}
                      >
                        <ListItemText
                          primary={<Typography variant="body2" fontWeight={500} noWrap>{msg.title}</Typography>}
                          secondary={
                            <Typography variant="caption" color="text.secondary">
                              {msg.type} · {msg.state || 'All States'} · {dayjs(msg.updatedAt).fromNow()}
                            </Typography>
                          }
                        />
                        <ListItemSecondaryAction>
                          <StatusChip status={msg.status} />
                        </ListItemSecondaryAction>
                      </ListItem>
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Pending Approvals */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={700}>Pending Approvals</Typography>
                <Button size="small" endIcon={<ArrowIcon />} onClick={() => navigate('/approvals')}>
                  View All
                </Button>
              </Box>
              {pendingApprovals.length === 0 ? (
                <Alert severity="success">No pending approvals.</Alert>
              ) : (
                <List disablePadding>
                  {pendingApprovals.map((ap, idx) => (
                    <React.Fragment key={ap.id}>
                      {idx > 0 && <Divider />}
                      <ListItem disablePadding sx={{ py: 1.5 }}>
                        <ListItemText
                          primary={
                            <Typography variant="body2" fontWeight={500}>
                              {ap.entityType}: {ap.fromStatus} → {ap.toStatus}
                            </Typography>
                          }
                          secondary={
                            <Typography variant="caption" color="text.secondary">
                              By {ap.requestedBy} · {dayjs(ap.createdAt).fromNow()}
                            </Typography>
                          }
                        />
                        <ListItemSecondaryAction>
                          <StatusChip status={ap.status} />
                        </ListItemSecondaryAction>
                      </ListItem>
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Audit Activity */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" fontWeight={700}>Recent Activity</Typography>
                <Button size="small" endIcon={<ArrowIcon />} onClick={() => navigate('/audit')}>
                  Full Audit Trail
                </Button>
              </Box>
              <List disablePadding>
                {recentAudit.map((log, idx) => (
                  <React.Fragment key={log.id}>
                    {idx > 0 && <Divider />}
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                            <Chip label={log.action} size="small" variant="outlined" sx={{ fontSize: '0.65rem', height: 20 }} />
                            <Typography variant="body2" color="text.secondary">
                              {log.entityType} by <strong>{log.actor}</strong>
                            </Typography>
                            {log.changeNote && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                "{log.changeNote}"
                              </Typography>
                            )}
                          </Box>
                        }
                        secondary={dayjs(log.timestamp).fromNow()}
                      />
                    </ListItem>
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
