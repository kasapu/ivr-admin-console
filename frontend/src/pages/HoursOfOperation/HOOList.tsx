import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Button, Grid, Typography, Chip, IconButton,
  Tooltip, FormControl, InputLabel, Select, MenuItem, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TablePagination, Stack,
  Alert,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, AccessTime as HoursIcon } from '@mui/icons-material';
import { hooApi, queuesApi } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { HoursOfOperation, Queue } from '../../types';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../auth/AuthProvider';

const HOO_TYPE_COLORS: Record<string, string> = {
  REGULAR: '#E3F2FD',
  HOLIDAY: '#FFF3E0',
  SPECIAL: '#F3E5F5',
};

const DAY_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export default function HOOList() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { hasAnyRole } = useAuth();
  const canEdit = hasAnyRole(['ivr-admin', 'ivr-editor']);

  const [records, setRecords] = useState<HoursOfOperation[]>([]);
  const [queues, setQueues] = useState<Queue[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ queueId: '', type: '' });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hooApi.getAll({ ...filters, page: page + 1, limit: rowsPerPage });
      setRecords(res.data.data || []);
      setTotal(res.data.meta?.total || 0);
    } catch {
      enqueueSnackbar('Failed to load hours of operation', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters, page, rowsPerPage]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    queuesApi.getAll().then((r) => setQueues(r.data)).catch(() => {});
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await hooApi.delete(deleteId);
      enqueueSnackbar('Record deleted', { variant: 'success' });
      fetchData();
    } catch {
      enqueueSnackbar('Failed to delete', { variant: 'error' });
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  // Group by queue for display
  const groupedByQueue = records.reduce<Record<string, HoursOfOperation[]>>((acc, r) => {
    const key = r.queue?.name || r.queueId;
    if (!acc[key]) acc[key] = [];
    acc[key].push(r);
    return acc;
  }, {});

  return (
    <Box>
      <PageHeader
        title="Hours of Operation"
        subtitle="Manage queue schedules, holidays, and special events"
        action={canEdit ? { label: 'Add Schedule', icon: <AddIcon />, onClick: () => navigate('/hours-of-operation/new') } : undefined}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ pb: '12px !important' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth size="small">
                <InputLabel>Queue</InputLabel>
                <Select value={filters.queueId} label="Queue" onChange={(e) => setFilters((p) => ({ ...p, queueId: e.target.value }))}>
                  <MenuItem value="">All Queues</MenuItem>
                  {queues.map((q) => <MenuItem key={q.id} value={q.id}>{q.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Type</InputLabel>
                <Select value={filters.type} label="Type" onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}>
                  <MenuItem value="">All Types</MenuItem>
                  <MenuItem value="REGULAR">Regular</MenuItem>
                  <MenuItem value="HOLIDAY">Holiday</MenuItem>
                  <MenuItem value="SPECIAL">Special Event</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={2}>
              <Button size="small" onClick={() => { setFilters({ queueId: '', type: '' }); setPage(0); }}>
                Clear Filters
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {loading ? (
        <Typography sx={{ p: 4, textAlign: 'center' }} color="text.secondary">Loading...</Typography>
      ) : Object.keys(groupedByQueue).length === 0 ? (
        <Alert severity="info" sx={{ mt: 2 }}>
          No hours of operation configured.{' '}
          {canEdit && <Button size="small" onClick={() => navigate('/hours-of-operation/new')}>Add schedule</Button>}
        </Alert>
      ) : (
        Object.entries(groupedByQueue).map(([queueName, hooList]) => (
          <Card key={queueName} sx={{ mb: 3 }}>
            <CardContent sx={{ pb: '0 !important' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <HoursIcon color="primary" fontSize="small" />
                  <Typography variant="subtitle1" fontWeight={700}>{queueName}</Typography>
                  {hooList[0]?.queue?.state && <Chip label={hooList[0].queue.state} size="small" />}
                </Box>
                <Chip label={`${hooList.length} rules`} size="small" color="primary" variant="outlined" />
              </Box>

              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Day / Date</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Hours</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Timezone</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {hooList
                    .sort((a, b) => {
                      if (a.type !== b.type) return a.type === 'REGULAR' ? -1 : 1;
                      if (a.dayOfWeek && b.dayOfWeek) {
                        return DAY_ORDER.indexOf(a.dayOfWeek) - DAY_ORDER.indexOf(b.dayOfWeek);
                      }
                      return 0;
                    })
                    .map((hoo) => (
                      <TableRow key={hoo.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={500}>
                            {hoo.dayOfWeek || (hoo.effectiveDate ? new Date(hoo.effectiveDate).toLocaleDateString() : '–')}
                          </Typography>
                          {hoo.label && <Typography variant="caption" color="text.secondary">{hoo.label}</Typography>}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={hoo.type}
                            size="small"
                            sx={{ bgcolor: HOO_TYPE_COLORS[hoo.type], fontSize: '0.7rem' }}
                          />
                        </TableCell>
                        <TableCell>
                          {hoo.isClosed ? (
                            <Chip label="CLOSED" size="small" color="error" />
                          ) : (
                            <Typography variant="body2">
                              {hoo.openTime} – {hoo.closeTime}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={hoo.isActive ? 'Active' : 'Inactive'}
                            size="small"
                            color={hoo.isActive ? 'success' : 'default'}
                            variant="outlined"
                            sx={{ fontSize: '0.65rem' }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="text.secondary">{hoo.timezone}</Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            {canEdit && (
                              <>
                                <Tooltip title="Edit">
                                  <IconButton size="small" onClick={() => navigate(`/hours-of-operation/${hoo.id}/edit`)}>
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Delete">
                                  <IconButton size="small" color="error" onClick={() => setDeleteId(hoo.id)}>
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}

      <TablePagination
        component="div"
        count={total}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value)); setPage(0); }}
        rowsPerPageOptions={[20, 50, 100]}
      />

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Schedule"
        message="Are you sure you want to delete this schedule entry?"
        confirmLabel="Delete"
        confirmColor="error"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </Box>
  );
}
