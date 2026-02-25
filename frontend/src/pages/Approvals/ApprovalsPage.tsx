import React, { useEffect, useState, useCallback } from 'react';
import {
  Box, Card, CardContent, Typography, Chip, Button, Stack, FormControl,
  InputLabel, Select, MenuItem, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Alert, Grid,
} from '@mui/material';
import { CheckCircle as ApproveIcon, Cancel as RejectIcon } from '@mui/icons-material';
import { approvalsApi } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import type { ApprovalRequest } from '../../types';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../auth/AuthProvider';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';

export default function ApprovalsPage() {
  const { enqueueSnackbar } = useSnackbar();
  const { hasAnyRole } = useAuth();
  const navigate = useNavigate();
  const canApprove = hasAnyRole(['ivr-admin', 'ivr-approver']);

  const [records, setRecords] = useState<ApprovalRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('PENDING');

  const [approveDialog, setApproveDialog] = useState<{ id: string; type: string; entity: string } | null>(null);
  const [rejectDialog, setRejectDialog] = useState<{ id: string } | null>(null);
  const [approveNote, setApproveNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [acting, setActing] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await approvalsApi.getAll({ status: filterStatus || undefined, page: page + 1, limit: rowsPerPage });
      setRecords(res.data.data || []);
      setTotal(res.data.meta?.total || 0);
    } catch {
      enqueueSnackbar('Failed to load approvals', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filterStatus, page, rowsPerPage]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleApprove = async () => {
    if (!approveDialog) return;
    setActing(true);
    try {
      await approvalsApi.approve(approveDialog.id, approveNote);
      enqueueSnackbar('Request approved successfully', { variant: 'success' });
      setApproveDialog(null);
      setApproveNote('');
      fetchData();
    } catch (err: any) {
      enqueueSnackbar(err?.response?.data?.message || 'Approval failed', { variant: 'error' });
    } finally {
      setActing(false);
    }
  };

  const handleReject = async () => {
    if (!rejectDialog) return;
    if (!rejectReason.trim()) {
      enqueueSnackbar('Rejection reason is required', { variant: 'warning' });
      return;
    }
    setActing(true);
    try {
      await approvalsApi.reject(rejectDialog.id, rejectReason);
      enqueueSnackbar('Request rejected', { variant: 'info' });
      setRejectDialog(null);
      setRejectReason('');
      fetchData();
    } catch (err: any) {
      enqueueSnackbar(err?.response?.data?.message || 'Rejection failed', { variant: 'error' });
    } finally {
      setActing(false);
    }
  };

  const pendingCount = records.filter((r) => r.status === 'PENDING').length;

  return (
    <Box>
      <PageHeader
        title="Approvals"
        subtitle="Review and approve promotion requests"
      />

      {pendingCount > 0 && canApprove && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {pendingCount} pending approval{pendingCount > 1 ? 's' : ''} require your review.
        </Alert>
      )}

      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ pb: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={filterStatus} label="Status" onChange={(e) => setFilterStatus(e.target.value)}>
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="PENDING">Pending</MenuItem>
                  <MenuItem value="APPROVED">Approved</MenuItem>
                  <MenuItem value="REJECTED">Rejected</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Entity</TableCell>
                <TableCell>Transition</TableCell>
                <TableCell>Requested By</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Notes</TableCell>
                <TableCell>Status</TableCell>
                {canApprove && <TableCell align="right">Actions</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Loading...</Typography>
                  </TableCell>
                </TableRow>
              ) : records.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No approval requests found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                records.map((ap) => (
                  <TableRow key={ap.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{ap.entityType}</Typography>
                      <Typography
                        variant="caption"
                        color="primary"
                        sx={{ cursor: 'pointer', textDecoration: 'underline' }}
                        onClick={() => navigate(`/messages/${ap.entityId}`)}
                      >
                        View Entity →
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                        <Chip label={ap.fromStatus} size="small" sx={{ fontSize: '0.65rem' }} />
                        <Typography variant="caption">→</Typography>
                        <Chip label={ap.toStatus} size="small" color="success" sx={{ fontSize: '0.65rem' }} />
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{ap.requestedBy}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {dayjs(ap.createdAt).format('MMM D, YYYY HH:mm')}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 200 }}>
                      <Typography variant="body2" noWrap color="text.secondary">
                        {ap.notes || '–'}
                      </Typography>
                      {ap.rejectReason && (
                        <Typography variant="caption" color="error" sx={{ display: 'block' }}>
                          Rejected: {ap.rejectReason}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusChip status={ap.status} />
                      {ap.approvedBy && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                          by {ap.approvedBy}
                        </Typography>
                      )}
                    </TableCell>
                    {canApprove && (
                      <TableCell align="right">
                        {ap.status === 'PENDING' && (
                          <Stack direction="row" spacing={1} justifyContent="flex-end">
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<ApproveIcon />}
                              onClick={() => setApproveDialog({ id: ap.id, type: ap.entityType, entity: ap.entityId })}
                            >
                              Approve
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<RejectIcon />}
                              onClick={() => setRejectDialog({ id: ap.id })}
                            >
                              Reject
                            </Button>
                          </Stack>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value)); setPage(0); }}
          rowsPerPageOptions={[10, 20, 50]}
        />
      </Card>

      {/* Approve Dialog */}
      <Dialog open={!!approveDialog} onClose={() => setApproveDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Approve Request</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth size="small" multiline rows={3}
            label="Approval Note (optional)"
            value={approveNote}
            onChange={(e) => setApproveNote(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApproveDialog(null)}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleApprove} disabled={acting}>
            {acting ? 'Approving...' : 'Approve'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={!!rejectDialog} onClose={() => setRejectDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Reject Request</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth size="small" multiline rows={3}
            label="Rejection Reason *"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
            required
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialog(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleReject} disabled={acting}>
            {acting ? 'Rejecting...' : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
