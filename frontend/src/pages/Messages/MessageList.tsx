import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Button, TextField, MenuItem, Select, FormControl,
  InputLabel, Grid, Chip, IconButton, Tooltip, Typography, Alert,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TablePagination, InputAdornment, Stack,
} from '@mui/material';
import {
  Add as AddIcon, Search as SearchIcon, Edit as EditIcon,
  Delete as DeleteIcon, Visibility as ViewIcon, Upload as PromoteIcon,
  FilterList as FilterIcon, Refresh as RefreshIcon,
} from '@mui/icons-material';
import { messagesApi } from '../../api/messages';
import { statesApi } from '../../api';
import StatusChip from '../../components/common/StatusChip';
import PageHeader from '../../components/common/PageHeader';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { Message, State } from '../../types';
import dayjs from 'dayjs';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../auth/AuthProvider';

const MESSAGE_TYPES = ['', 'BROADCAST', 'STATE_LOCAL'];
const STATUSES = ['', 'DRAFT', 'TEST', 'PROD'];

export default function MessageList() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { hasAnyRole } = useAuth();
  const canEdit = hasAnyRole(['ivr-admin', 'ivr-editor']);

  const [messages, setMessages] = useState<Message[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [states, setStates] = useState<State[]>([]);

  const [filters, setFilters] = useState({
    search: '', type: '', state: '', status: '', from: '', to: '',
  });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await messagesApi.getAll({
        ...filters,
        page: page + 1,
        limit: rowsPerPage,
      });
      setMessages(res.data.data || []);
      setTotal(res.data.meta?.total || 0);
    } catch (err) {
      enqueueSnackbar('Failed to load messages', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters, page, rowsPerPage]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    statesApi.getAll().then((r) => setStates(r.data)).catch(() => {});
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await messagesApi.delete(deleteId);
      enqueueSnackbar('Message deleted', { variant: 'success' });
      fetchMessages();
    } catch {
      enqueueSnackbar('Failed to delete message', { variant: 'error' });
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  const handleFilterChange = (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(0);
  };

  const statusColor = (status: string) => {
    if (status === 'PROD') return '#2E7D32';
    if (status === 'TEST') return '#E65100';
    return '#637381';
  };

  return (
    <Box>
      <PageHeader
        title="Messages"
        subtitle="Manage IVR broadcast and state-specific messages"
        action={canEdit ? { label: 'New Message', icon: <AddIcon />, onClick: () => navigate('/messages/new') } : undefined}
      />

      {/* Filters */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ pb: '12px !important' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search by title or content..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
                }}
              />
            </Grid>
            <Grid item xs={6} sm={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Type</InputLabel>
                <Select value={filters.type} label="Type" onChange={(e) => handleFilterChange('type', e.target.value)}>
                  <MenuItem value="">All Types</MenuItem>
                  <MenuItem value="BROADCAST">Broadcast</MenuItem>
                  <MenuItem value="STATE_LOCAL">State/Local</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={filters.status} label="Status" onChange={(e) => handleFilterChange('status', e.target.value)}>
                  <MenuItem value="">All Statuses</MenuItem>
                  {STATUSES.filter(Boolean).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={2}>
              <FormControl fullWidth size="small">
                <InputLabel>State</InputLabel>
                <Select value={filters.state} label="State" onChange={(e) => handleFilterChange('state', e.target.value)}>
                  <MenuItem value="">All States</MenuItem>
                  {states.map((s) => <MenuItem key={s.code} value={s.code}>{s.name} ({s.code})</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={2} sx={{ display: 'flex', gap: 1 }}>
              <Tooltip title="Refresh">
                <IconButton size="small" onClick={fetchMessages}><RefreshIcon /></IconButton>
              </Tooltip>
              <Button size="small" onClick={() => { setFilters({ search: '', type: '', state: '', status: '', from: '', to: '' }); setPage(0); }}>
                Clear
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>State</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Schedule</TableCell>
                <TableCell>Updated</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Loading...</Typography>
                  </TableCell>
                </TableRow>
              ) : messages.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No messages found.</Typography>
                    {canEdit && (
                      <Button sx={{ mt: 1 }} startIcon={<AddIcon />} onClick={() => navigate('/messages/new')}>
                        Create first message
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                messages.map((msg) => (
                  <TableRow
                    key={msg.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/messages/${msg.id}`)}
                  >
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{msg.title}</Typography>
                      {msg.tags?.length > 0 && (
                        <Box sx={{ mt: 0.5, display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {msg.tags.slice(0, 3).map((t) => (
                            <Chip key={t} label={t} size="small" sx={{ fontSize: '0.6rem', height: 18 }} />
                          ))}
                          {msg.tags.length > 3 && <Typography variant="caption" color="text.secondary">+{msg.tags.length - 3}</Typography>}
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={msg.type === 'BROADCAST' ? 'Broadcast' : 'State/Local'}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{msg.state || <span style={{ color: '#999' }}>All States</span>}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} sx={{ color: msg.priority > 5 ? '#E65100' : 'inherit' }}>
                        {msg.priority}
                      </Typography>
                    </TableCell>
                    <TableCell><StatusChip status={msg.status} /></TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {msg.startDate ? dayjs(msg.startDate).format('MMM D') : '–'}
                        {msg.endDate ? ` – ${dayjs(msg.endDate).format('MMM D, YYYY')}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {dayjs(msg.updatedAt).format('MMM D, YYYY')}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Tooltip title="View details">
                          <IconButton size="small" onClick={() => navigate(`/messages/${msg.id}`)}>
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {canEdit && (
                          <>
                            <Tooltip title="Edit">
                              <IconButton size="small" onClick={() => navigate(`/messages/${msg.id}/edit`)}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton size="small" color="error" onClick={() => setDeleteId(msg.id)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                      </Stack>
                    </TableCell>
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

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Message"
        message="Are you sure you want to delete this message? This action cannot be undone."
        confirmLabel="Delete"
        confirmColor="error"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </Box>
  );
}
