import React, { useEffect, useState, useCallback } from 'react';
import {
  Box, Card, CardContent, Grid, Typography, Chip, FormControl, InputLabel,
  Select, MenuItem, TextField, InputAdornment, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TablePagination, Collapse, IconButton,
  Button,
} from '@mui/material';
import { Search as SearchIcon, ExpandMore as ExpandIcon, ExpandLess as CollapseIcon } from '@mui/icons-material';
import { auditApi } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import type { AuditLog as AuditLogType } from '../../types';
import dayjs from 'dayjs';
import { useSnackbar } from 'notistack';

const ACTION_COLORS: Record<string, string> = {
  CREATE: '#E8F5E9',
  UPDATE: '#E3F2FD',
  DELETE: '#FFEBEE',
  PROMOTE: '#FFF3E0',
  ROLLBACK: '#F3E5F5',
  APPROVAL_REQUESTED: '#E0F7FA',
  APPROVAL_APPROVED: '#E8F5E9',
  APPROVAL_REJECTED: '#FFEBEE',
};

function DiffView({ diff }: { diff: Record<string, { from: any; to: any }> }) {
  if (!diff || Object.keys(diff).length === 0) return null;
  return (
    <Box sx={{ mt: 1 }}>
      {Object.entries(diff).map(([field, changes]) => (
        <Box key={field} sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 0.5, flexWrap: 'wrap' }}>
          <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ minWidth: 100 }}>{field}:</Typography>
          <Chip label={JSON.stringify(changes.from ?? '–').slice(0, 50)} size="small" sx={{ bgcolor: '#FFEBEE', color: '#C62828', fontSize: '0.62rem', height: 18 }} />
          <Typography variant="caption">→</Typography>
          <Chip label={JSON.stringify(changes.to ?? '–').slice(0, 50)} size="small" sx={{ bgcolor: '#E8F5E9', color: '#2E7D32', fontSize: '0.62rem', height: 18 }} />
        </Box>
      ))}
    </Box>
  );
}

function AuditRow({ log }: { log: AuditLogType }) {
  const [expanded, setExpanded] = useState(false);
  const hasDiff = log.diff && Object.keys(log.diff).length > 0;

  return (
    <>
      <TableRow hover>
        <TableCell>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            {dayjs(log.timestamp).format('MMM D, YYYY HH:mm:ss')}
          </Typography>
        </TableCell>
        <TableCell>
          <Chip
            label={log.action}
            size="small"
            sx={{ bgcolor: ACTION_COLORS[log.action] || '#F4F6F8', fontSize: '0.65rem', fontWeight: 600 }}
          />
        </TableCell>
        <TableCell>
          <Typography variant="body2" fontWeight={500}>{log.entityType}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            {log.entityId.slice(0, 12)}...
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2" fontWeight={500}>{log.actor}</Typography>
          {log.actorIp && <Typography variant="caption" color="text.secondary"> ({log.actorIp})</Typography>}
        </TableCell>
        <TableCell>
          {log.changeNote && (
            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', maxWidth: 200 }} noWrap>
              "{log.changeNote}"
            </Typography>
          )}
        </TableCell>
        <TableCell>
          <Chip label={log.environment} size="small" variant="outlined" sx={{ fontSize: '0.6rem', height: 18 }} />
        </TableCell>
        <TableCell>
          {hasDiff && (
            <IconButton size="small" onClick={() => setExpanded(!expanded)}>
              {expanded ? <CollapseIcon fontSize="small" /> : <ExpandIcon fontSize="small" />}
            </IconButton>
          )}
        </TableCell>
      </TableRow>
      {hasDiff && (
        <TableRow>
          <TableCell colSpan={7} sx={{ py: 0 }}>
            <Collapse in={expanded}>
              <Box sx={{ py: 2, px: 3, bgcolor: 'grey.50' }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                  Changes:
                </Typography>
                <DiffView diff={log.diff as any} />
              </Box>
            </Collapse>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

export default function AuditLog() {
  const { enqueueSnackbar } = useSnackbar();
  const [logs, setLogs] = useState<AuditLogType[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    entityType: '', actor: '', action: '', from: '', to: '',
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditApi.getAll({ ...filters, page: page + 1, limit: rowsPerPage });
      setLogs(res.data.data || []);
      setTotal(res.data.meta?.total || 0);
    } catch {
      enqueueSnackbar('Failed to load audit logs', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters, page, rowsPerPage]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <Box>
      <PageHeader
        title="Audit Trail"
        subtitle="Complete history of all changes made in the system"
      />

      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ pb: '12px !important' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Entity Type</InputLabel>
                <Select value={filters.entityType} label="Entity Type" onChange={(e) => setFilters((p) => ({ ...p, entityType: e.target.value }))}>
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="Message">Message</MenuItem>
                  <MenuItem value="HoursOfOperation">Hours of Operation</MenuItem>
                  <MenuItem value="PhoneNumber">Phone Number</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Action</InputLabel>
                <Select value={filters.action} label="Action" onChange={(e) => setFilters((p) => ({ ...p, action: e.target.value }))}>
                  <MenuItem value="">All</MenuItem>
                  {['CREATE', 'UPDATE', 'DELETE', 'PROMOTE', 'ROLLBACK', 'APPROVAL_REQUESTED', 'APPROVAL_APPROVED', 'APPROVAL_REJECTED'].map((a) => (
                    <MenuItem key={a} value={a}>{a}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={2}>
              <TextField
                fullWidth size="small" label="Actor"
                value={filters.actor}
                onChange={(e) => setFilters((p) => ({ ...p, actor: e.target.value }))}
                placeholder="email..."
              />
            </Grid>
            <Grid item xs={6} sm={2}>
              <TextField
                fullWidth size="small" label="From Date" type="date"
                value={filters.from}
                onChange={(e) => setFilters((p) => ({ ...p, from: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={6} sm={2}>
              <TextField
                fullWidth size="small" label="To Date" type="date"
                value={filters.to}
                onChange={(e) => setFilters((p) => ({ ...p, to: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={1}>
              <Button size="small" onClick={() => setFilters({ entityType: '', actor: '', action: '', from: '', to: '' })}>
                Clear
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Entity</TableCell>
                <TableCell>Actor</TableCell>
                <TableCell>Change Note</TableCell>
                <TableCell>Environment</TableCell>
                <TableCell>Diff</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">Loading...</Typography>
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No audit logs found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => <AuditRow key={log.id} log={log} />)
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
          rowsPerPageOptions={[10, 25, 50, 100]}
        />
      </Card>
    </Box>
  );
}
