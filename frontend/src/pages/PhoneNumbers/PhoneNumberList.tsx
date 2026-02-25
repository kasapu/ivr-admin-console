import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, Button, Typography, Chip, IconButton, Tooltip, FormControl,
  InputLabel, Select, MenuItem, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, Stack, TextField, InputAdornment,
  Grid, CardContent, Alert,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Phone as PhoneIcon, Search as SearchIcon } from '@mui/icons-material';
import { phoneNumbersApi, statesApi } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import type { PhoneNumber, State } from '../../types';
import { useSnackbar } from 'notistack';
import { useAuth } from '../../auth/AuthProvider';
import dayjs from 'dayjs';

const CATEGORY_COLORS: Record<string, string> = {
  ENERGY_ASSISTANCE: '#E3F2FD',
  HOME_SOLUTIONS: '#E8F5E9',
  EMERGENCY: '#FFEBEE',
  BILLING: '#FFF9C4',
  GENERAL: '#F3E5F5',
  OUTAGE: '#FFE0B2',
  CUSTOMER_SERVICE: '#E0F7FA',
};

const CATEGORY_LABELS: Record<string, string> = {
  ENERGY_ASSISTANCE: 'Energy Assistance',
  HOME_SOLUTIONS: 'Home Solutions',
  EMERGENCY: 'Emergency',
  BILLING: 'Billing',
  GENERAL: 'General',
  OUTAGE: 'Outage',
  CUSTOMER_SERVICE: 'Customer Service',
};

export default function PhoneNumberList() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const { hasAnyRole } = useAuth();
  const canEdit = hasAnyRole(['ivr-admin', 'ivr-editor']);

  const [records, setRecords] = useState<PhoneNumber[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ search: '', category: '', state: '' });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await phoneNumbersApi.getAll({ ...filters, page: page + 1, limit: rowsPerPage });
      setRecords(res.data.data || []);
      setTotal(res.data.meta?.total || 0);
    } catch {
      enqueueSnackbar('Failed to load phone numbers', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters, page, rowsPerPage]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { statesApi.getAll().then((r) => setStates(r.data)).catch(() => {}); }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await phoneNumbersApi.delete(deleteId);
      enqueueSnackbar('Phone number deleted', { variant: 'success' });
      fetchData();
    } catch {
      enqueueSnackbar('Failed to delete', { variant: 'error' });
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  return (
    <Box>
      <PageHeader
        title="Phone Numbers"
        subtitle="Manage special phone numbers read to customers via IVR"
        action={canEdit ? { label: 'Add Phone Number', icon: <AddIcon />, onClick: () => navigate('/phone-numbers/new') } : undefined}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ pb: '12px !important' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={5}>
              <TextField
                fullWidth size="small" placeholder="Search by label or number..."
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
                InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
              />
            </Grid>
            <Grid item xs={6} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Category</InputLabel>
                <Select value={filters.category} label="Category" onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}>
                  <MenuItem value="">All Categories</MenuItem>
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={2}>
              <FormControl fullWidth size="small">
                <InputLabel>State</InputLabel>
                <Select value={filters.state} label="State" onChange={(e) => setFilters((p) => ({ ...p, state: e.target.value }))}>
                  <MenuItem value="">All States</MenuItem>
                  {states.map((s) => <MenuItem key={s.code} value={s.code}>{s.code}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={2}>
              <Button size="small" onClick={() => setFilters({ search: '', category: '', state: '' })}>Clear</Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Phone Number</TableCell>
                <TableCell>Label</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>State</TableCell>
                <TableCell>Read to Customer</TableCell>
                <TableCell>Active Period</TableCell>
                <TableCell align="right">Actions</TableCell>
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
                    <Typography color="text.secondary">No phone numbers found.</Typography>
                    {canEdit && <Button sx={{ mt: 1 }} onClick={() => navigate('/phone-numbers/new')}>Add first phone number</Button>}
                  </TableCell>
                </TableRow>
              ) : (
                records.map((phone) => (
                  <TableRow key={phone.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PhoneIcon fontSize="small" color="action" />
                        <Typography variant="body2" fontWeight={600}>{phone.number}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{phone.label}</Typography>
                      {phone.description && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{phone.description.slice(0, 60)}</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={CATEGORY_LABELS[phone.category] || phone.category}
                        size="small"
                        sx={{ bgcolor: CATEGORY_COLORS[phone.category] || '#F4F6F8', fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{phone.state || <span style={{ color: '#aaa' }}>All States</span>}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={phone.isReadToCustomer ? 'Yes' : 'No'}
                        size="small"
                        color={phone.isReadToCustomer ? 'success' : 'default'}
                        variant="outlined"
                        sx={{ fontSize: '0.65rem' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {phone.activeFrom ? dayjs(phone.activeFrom).format('MMM D, YYYY') : 'Always'}
                        {phone.activeTo ? ` – ${dayjs(phone.activeTo).format('MMM D, YYYY')}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        {canEdit && (
                          <>
                            <Tooltip title="Edit">
                              <IconButton size="small" onClick={() => navigate(`/phone-numbers/${phone.id}/edit`)}>
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton size="small" color="error" onClick={() => setDeleteId(phone.id)}>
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
        title="Delete Phone Number"
        message="Are you sure you want to delete this phone number?"
        confirmLabel="Delete"
        confirmColor="error"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </Box>
  );
}
