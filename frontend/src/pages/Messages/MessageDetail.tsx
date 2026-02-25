import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Grid, Card, CardContent, Typography, Button, Chip, Stack, Divider,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, List, ListItem, ListItemText, Tabs, Tab, Tooltip, IconButton,
  Table, TableBody, TableCell, TableRow,
} from '@mui/material';
import {
  Edit as EditIcon, ArrowUpward as PromoteIcon, Delete as DeleteIcon,
  History as HistoryIcon, Restore as RestoreIcon, Send as SendIcon,
} from '@mui/icons-material';
import { messagesApi } from '../../api/messages';
import { approvalsApi, auditApi } from '../../api';
import StatusChip from '../../components/common/StatusChip';
import PageHeader from '../../components/common/PageHeader';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { Message, MessageVersion, AuditLog } from '../../types';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../auth/AuthProvider';
import dayjs from 'dayjs';

const STATUS_FLOW: Record<string, { next: string; label: string; color: 'primary' | 'warning' | 'success' | 'error' }[]> = {
  DRAFT: [{ next: 'TEST', label: 'Promote to Test', color: 'warning' }],
  TEST: [
    { next: 'PROD', label: 'Promote to Prod', color: 'success' },
    { next: 'DRAFT', label: 'Demote to Draft', color: 'error' },
  ],
  PROD: [{ next: 'DRAFT', label: 'Demote to Draft', color: 'error' }],
};

export default function MessageDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { hasAnyRole } = useAuth();

  const canEdit = hasAnyRole(['ivr-admin', 'ivr-editor']);
  const canApprove = hasAnyRole(['ivr-admin', 'ivr-approver']);

  const [message, setMessage] = useState<Message & { versions: MessageVersion[] } | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);

  const [promoteDialog, setPromoteDialog] = useState<{ open: boolean; targetStatus: string; label: string } | null>(null);
  const [promoteNote, setPromoteNote] = useState('');
  const [promoting, setPromoting] = useState(false);

  const [requestDialog, setRequestDialog] = useState(false);
  const [requestNote, setRequestNote] = useState('');
  const [requesting, setRequesting] = useState(false);

  const [rollbackDialog, setRollbackDialog] = useState<{ open: boolean; version: number } | null>(null);
  const [rollingBack, setRollingBack] = useState(false);

  const fetchData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [msgRes, auditRes] = await Promise.all([
        messagesApi.getOne(id),
        auditApi.getByEntity('Message', id),
      ]);
      setMessage(msgRes.data as any);
      setAuditLogs(auditRes.data);
    } catch {
      enqueueSnackbar('Failed to load message', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handlePromote = async () => {
    if (!id || !promoteDialog) return;
    setPromoting(true);
    try {
      await messagesApi.promote(id, promoteDialog.targetStatus, promoteNote);
      enqueueSnackbar(`Message promoted to ${promoteDialog.targetStatus}`, { variant: 'success' });
      setPromoteDialog(null);
      setPromoteNote('');
      fetchData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Promotion failed';
      enqueueSnackbar(typeof msg === 'string' ? msg : msg.join(', '), { variant: 'error' });
    } finally {
      setPromoting(false);
    }
  };

  const handleRequestApproval = async () => {
    if (!id || !message) return;
    setRequesting(true);
    try {
      await approvalsApi.request({
        entityType: 'Message',
        entityId: id,
        fromStatus: message.status,
        toStatus: 'PROD',
        notes: requestNote,
      });
      enqueueSnackbar('Approval request submitted', { variant: 'success' });
      setRequestDialog(false);
      setRequestNote('');
      fetchData();
    } catch (err: any) {
      enqueueSnackbar(err?.response?.data?.message || 'Request failed', { variant: 'error' });
    } finally {
      setRequesting(false);
    }
  };

  const handleRollback = async () => {
    if (!id || !rollbackDialog) return;
    setRollingBack(true);
    try {
      await messagesApi.rollback(id, rollbackDialog.version);
      enqueueSnackbar(`Rolled back to version ${rollbackDialog.version}`, { variant: 'success' });
      setRollbackDialog(null);
      fetchData();
    } catch {
      enqueueSnackbar('Rollback failed', { variant: 'error' });
    } finally {
      setRollingBack(false);
    }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>;
  if (!message) return <Alert severity="error">Message not found</Alert>;

  const transitions = STATUS_FLOW[message.status] || [];

  return (
    <Box>
      <PageHeader
        title={message.title}
        breadcrumbs={[{ label: 'Messages', path: '/messages' }, { label: message.title }]}
        actions={
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {canEdit && (
              <Button startIcon={<EditIcon />} variant="outlined" onClick={() => navigate(`/messages/${id}/edit`)}>
                Edit
              </Button>
            )}
            {/* Promotion buttons */}
            {canEdit && transitions.map((t) => (
              <Button
                key={t.next}
                variant="contained"
                color={t.color}
                startIcon={<PromoteIcon />}
                onClick={() => setPromoteDialog({ open: true, targetStatus: t.next, label: t.label })}
              >
                {t.label}
              </Button>
            ))}
            {/* Request approval for TEST -> PROD */}
            {canEdit && !canApprove && message.status === 'TEST' && (
              <Button variant="outlined" color="success" startIcon={<SendIcon />} onClick={() => setRequestDialog(true)}>
                Request Approval
              </Button>
            )}
          </Stack>
        }
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
                <Tab label="Details" />
                <Tab label={`Version History (${message.versions?.length || 0})`} />
                <Tab label={`Audit Trail (${auditLogs.length})`} />
              </Tabs>

              {tab === 0 && (
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontWeight: 600, textTransform: 'uppercase', fontSize: '0.7rem' }}>
                    Message Content
                  </Typography>
                  <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1, mb: 3 }}>
                    <Typography variant="body1" sx={{ lineHeight: 1.8 }}>{message.content}</Typography>
                  </Box>

                  <Table size="small">
                    <TableBody>
                      {[
                        ['Type', message.type === 'BROADCAST' ? 'Broadcast' : 'State/Local'],
                        ['State', message.state || 'All States'],
                        ['Language', message.language],
                        ['Channel', message.channel],
                        ['Priority', message.priority.toString()],
                        ['Timezone', message.timezone],
                        ['Schedule', `${message.startDate ? dayjs(message.startDate).format('MMM D, YYYY') : 'No start'} – ${message.endDate ? dayjs(message.endDate).format('MMM D, YYYY') : 'No end'}`],
                        ['Active Hours', message.hoursStart ? `${message.hoursStart} – ${message.hoursEnd}` : 'All day'],
                        ['Tags', message.tags?.join(', ') || '–'],
                        ['Version', message.version.toString()],
                        ['Created By', message.createdBy],
                        ['Created', dayjs(message.createdAt).format('MMM D, YYYY HH:mm')],
                        ['Updated', dayjs(message.updatedAt).format('MMM D, YYYY HH:mm')],
                      ].map(([label, value]) => (
                        <TableRow key={label}>
                          <TableCell sx={{ width: 140, color: 'text.secondary', fontSize: '0.8rem', py: 0.75, border: 'none', fontWeight: 600 }}>{label}</TableCell>
                          <TableCell sx={{ py: 0.75, border: 'none' }}><Typography variant="body2">{value}</Typography></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              )}

              {tab === 1 && (
                <Box>
                  {!message.versions?.length ? (
                    <Typography color="text.secondary">No versions available.</Typography>
                  ) : (
                    message.versions.map((v) => (
                      <Box key={v.id} sx={{ mb: 2, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                            <Chip label={`v${v.version}`} size="small" color={v.version === message.version ? 'primary' : 'default'} />
                            {v.version === message.version && <Chip label="Current" size="small" color="success" variant="outlined" />}
                          </Box>
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                            <Typography variant="caption" color="text.secondary">
                              {v.createdBy} · {dayjs(v.createdAt).format('MMM D, YYYY HH:mm')}
                            </Typography>
                            {v.version !== message.version && canEdit && (
                              <Tooltip title="Rollback to this version">
                                <IconButton size="small" onClick={() => setRollbackDialog({ open: true, version: v.version })}>
                                  <RestoreIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                        </Box>
                        <Typography variant="caption" color="text.secondary">
                          Status: {(v.snapshot as any)?.status} | Priority: {(v.snapshot as any)?.priority}
                        </Typography>
                      </Box>
                    ))
                  )}
                </Box>
              )}

              {tab === 2 && (
                <Box>
                  {!auditLogs.length ? (
                    <Typography color="text.secondary">No audit entries.</Typography>
                  ) : (
                    auditLogs.map((log) => (
                      <Box key={log.id} sx={{ mb: 2, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 0.5, flexWrap: 'wrap' }}>
                          <Chip label={log.action} size="small" variant="outlined" />
                          <Typography variant="body2" fontWeight={500}>{log.actor}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {dayjs(log.timestamp).format('MMM D, YYYY HH:mm:ss')}
                          </Typography>
                          {log.actorIp && <Chip label={log.actorIp} size="small" sx={{ fontSize: '0.6rem', height: 18 }} />}
                        </Box>
                        {log.changeNote && (
                          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', mb: 1 }}>
                            "{log.changeNote}"
                          </Typography>
                        )}
                        {log.diff && Object.keys(log.diff).length > 0 && (
                          <Box sx={{ mt: 1 }}>
                            {Object.entries(log.diff).map(([field, changes]: [string, any]) => (
                              <Box key={field} sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 0.5 }}>
                                <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ minWidth: 80 }}>{field}:</Typography>
                                <Chip label={String(changes.from ?? '–')} size="small" sx={{ bgcolor: '#FFEBEE', color: '#C62828', fontSize: '0.65rem', height: 18 }} />
                                <Typography variant="caption">→</Typography>
                                <Chip label={String(changes.to ?? '–')} size="small" sx={{ bgcolor: '#E8F5E9', color: '#2E7D32', fontSize: '0.65rem', height: 18 }} />
                              </Box>
                            ))}
                          </Box>
                        )}
                      </Box>
                    ))
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Sidebar */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>Status</Typography>
              <StatusChip status={message.status} size="medium" />

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle2" fontWeight={700} gutterBottom>Promotion Workflow</Typography>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
                {['DRAFT', 'TEST', 'PROD'].map((s, i) => (
                  <React.Fragment key={s}>
                    {i > 0 && <Typography variant="caption" color="text.secondary">→</Typography>}
                    <Chip
                      label={s}
                      size="small"
                      sx={{
                        bgcolor: message.status === s ? '#1565C0' : 'grey.200',
                        color: message.status === s ? 'white' : 'text.secondary',
                        fontWeight: message.status === s ? 700 : 400,
                        fontSize: '0.65rem',
                      }}
                    />
                  </React.Fragment>
                ))}
              </Box>

              {message.approvals && message.approvals.length > 0 && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>Approval Requests</Typography>
                  {message.approvals.slice(0, 3).map((a: any) => (
                    <Box key={a.id} sx={{ mb: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="caption">{a.fromStatus} → {a.toStatus}</Typography>
                        <StatusChip status={a.status} />
                      </Box>
                      <Typography variant="caption" color="text.secondary">By {a.requestedBy}</Typography>
                    </Box>
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Promote Dialog */}
      <Dialog open={!!promoteDialog?.open} onClose={() => setPromoteDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{promoteDialog?.label}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={3}
            size="small"
            label="Change Note"
            value={promoteNote}
            onChange={(e) => setPromoteNote(e.target.value)}
            placeholder="Describe why you are promoting this message..."
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPromoteDialog(null)}>Cancel</Button>
          <Button variant="contained" onClick={handlePromote} disabled={promoting}>
            {promoting ? 'Promoting...' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Request Approval Dialog */}
      <Dialog open={requestDialog} onClose={() => setRequestDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Request Approval: TEST → PROD</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={3}
            size="small"
            label="Notes for Approver"
            value={requestNote}
            onChange={(e) => setRequestNote(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRequestDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleRequestApproval} disabled={requesting}>
            Submit Request
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rollback Dialog */}
      <ConfirmDialog
        open={!!rollbackDialog?.open}
        title={`Rollback to Version ${rollbackDialog?.version}`}
        message={`This will restore the message to version ${rollbackDialog?.version} and create a new DRAFT version. The current version will be preserved in history.`}
        confirmLabel="Rollback"
        confirmColor="warning"
        loading={rollingBack}
        onConfirm={handleRollback}
        onCancel={() => setRollbackDialog(null)}
      />
    </Box>
  );
}
