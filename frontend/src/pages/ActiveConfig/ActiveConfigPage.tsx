import React, { useState } from 'react';
import {
  Box, Card, CardContent, Grid, Typography, Button, FormControl, InputLabel,
  Select, MenuItem, TextField, Chip, Alert, CircularProgress, Divider, Stack,
  Table, TableBody, TableCell, TableRow,
} from '@mui/material';
import { PlayArrow as RunIcon, Phone as PhoneIcon, Message as MsgIcon, AccessTime as HoursIcon } from '@mui/icons-material';
import { activeConfigApi, queuesApi, statesApi } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import type { ActiveConfig, Queue, State } from '../../types';
import { useEffect } from 'react';
import { useSnackbar } from 'notistack';

export default function ActiveConfigPage() {
  const { enqueueSnackbar } = useSnackbar();
  const [states, setStates] = useState<State[]>([]);
  const [queues, setQueues] = useState<Queue[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ActiveConfig | null>(null);

  const [params, setParams] = useState({
    state: 'CA',
    queueId: '',
    datetime: '',
  });

  useEffect(() => {
    Promise.all([statesApi.getAll(), queuesApi.getAll()]).then(([sr, qr]) => {
      setStates(sr.data);
      setQueues(qr.data);
    }).catch(() => {});
  }, []);

  const handleRun = async () => {
    setLoading(true);
    try {
      const res = await activeConfigApi.get(params.state, params.queueId || undefined, params.datetime || undefined);
      setResult(res.data);
    } catch (err: any) {
      enqueueSnackbar(err?.response?.data?.message || 'Query failed', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <PageHeader
        title="Active Config API"
        subtitle="Preview the effective IVR configuration for a given state, queue, and time. This simulates what the IVR system receives."
      />

      <Grid container spacing={3}>
        {/* Query panel */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>Query Parameters</Typography>
              <Stack spacing={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>State *</InputLabel>
                  <Select value={params.state} label="State *" onChange={(e) => setParams((p) => ({ ...p, state: e.target.value }))}>
                    {states.map((s) => <MenuItem key={s.code} value={s.code}>{s.name} ({s.code})</MenuItem>)}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small">
                  <InputLabel>Queue (optional)</InputLabel>
                  <Select value={params.queueId} label="Queue (optional)" onChange={(e) => setParams((p) => ({ ...p, queueId: e.target.value }))}>
                    <MenuItem value="">– No specific queue –</MenuItem>
                    {queues.map((q) => <MenuItem key={q.id} value={q.id}>{q.name}</MenuItem>)}
                  </Select>
                </FormControl>

                <TextField
                  fullWidth size="small"
                  label="Datetime (optional)"
                  type="datetime-local"
                  value={params.datetime}
                  onChange={(e) => setParams((p) => ({ ...p, datetime: e.target.value }))}
                  InputLabelProps={{ shrink: true }}
                  helperText="Leave empty to use current time"
                />

                <Button
                  fullWidth
                  variant="contained"
                  startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <RunIcon />}
                  onClick={handleRun}
                  disabled={!params.state || loading}
                >
                  Run Query
                </Button>
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Typography variant="caption" color="text.secondary">
                API Endpoint:
              </Typography>
              <Box sx={{ p: 1.5, bgcolor: 'grey.100', borderRadius: 1, mt: 0.5 }}>
                <Typography variant="caption" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                  GET /api/active-config?state={params.state}
                  {params.queueId ? `&queueId=${params.queueId}` : ''}
                  {params.datetime ? `&datetime=${encodeURIComponent(params.datetime)}` : ''}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Result panel */}
        <Grid item xs={12} md={8}>
          {!result && !loading && (
            <Card sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CardContent sx={{ textAlign: 'center', py: 8 }}>
                <RunIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                <Typography color="text.secondary">Run a query to see the active configuration</Typography>
              </CardContent>
            </Card>
          )}

          {loading && (
            <Card sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
              <CircularProgress />
            </Card>
          )}

          {result && !loading && (
            <Stack spacing={2}>
              {/* Header */}
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                    <Chip label={`State: ${result.state}`} color="primary" />
                    {result.queueId && <Chip label={`Queue: ${result.queueId}`} variant="outlined" />}
                    <Chip label={new Date(result.timestamp).toLocaleString()} variant="outlined" sx={{ fontSize: '0.7rem' }} />
                  </Box>
                </CardContent>
              </Card>

              {/* Active Message */}
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <MsgIcon color="primary" fontSize="small" />
                    <Typography variant="subtitle1" fontWeight={700}>Active Message</Typography>
                  </Box>
                  {result.activeMessage ? (
                    <Box>
                      <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>{result.activeMessage.title}</Typography>
                      <Box sx={{ p: 2, bgcolor: 'primary.50', bgcolor: '#E3F2FD', borderRadius: 1, mb: 2 }}>
                        <Typography variant="body1">{result.activeMessage.content}</Typography>
                      </Box>
                      <Stack direction="row" spacing={1} flexWrap="wrap">
                        <Chip label={`Priority: ${result.activeMessage.priority}`} size="small" />
                        <Chip label={`Language: ${result.activeMessage.language}`} size="small" />
                        {result.activeMessage.audioFile && <Chip label="Has Audio" size="small" color="success" />}
                      </Stack>
                    </Box>
                  ) : (
                    <Alert severity="info">No active PROD message for this state/time combination.</Alert>
                  )}

                  {result.allMessages.length > 1 && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>All eligible messages (priority order):</Typography>
                      <Stack spacing={0.5} sx={{ mt: 1 }}>
                        {result.allMessages.map((m, idx) => (
                          <Box key={m.id} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                            <Typography variant="caption" color="text.secondary">#{idx + 1}</Typography>
                            <Typography variant="caption">{m.title}</Typography>
                            <Chip label={`P:${m.priority}`} size="small" sx={{ fontSize: '0.6rem', height: 16 }} />
                            <Chip label={m.type} size="small" variant="outlined" sx={{ fontSize: '0.6rem', height: 16 }} />
                          </Box>
                        ))}
                      </Stack>
                    </Box>
                  )}
                </CardContent>
              </Card>

              {/* HOO Status */}
              {result.hoursOfOperation && (
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                      <HoursIcon color="primary" fontSize="small" />
                      <Typography variant="subtitle1" fontWeight={700}>Hours of Operation</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      <Chip
                        label={result.hoursOfOperation.open ? 'OPEN' : 'CLOSED'}
                        color={result.hoursOfOperation.open ? 'success' : 'error'}
                        size="medium"
                      />
                      {!result.hoursOfOperation.open && result.hoursOfOperation.nextOpen && (
                        <Typography variant="body2" color="text.secondary">
                          Next open: {result.hoursOfOperation.nextOpen}
                        </Typography>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              )}

              {/* Phone Numbers */}
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <PhoneIcon color="primary" fontSize="small" />
                    <Typography variant="subtitle1" fontWeight={700}>Phone Numbers ({result.phoneNumbers.length})</Typography>
                  </Box>
                  {result.phoneNumbers.length === 0 ? (
                    <Alert severity="info">No phone numbers configured for this state.</Alert>
                  ) : (
                    <Table size="small">
                      <TableBody>
                        {result.phoneNumbers.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell sx={{ fontWeight: 600 }}>{p.number}</TableCell>
                            <TableCell>{p.label}</TableCell>
                            <TableCell>
                              <Chip label={p.category.replace('_', ' ')} size="small" sx={{ fontSize: '0.65rem' }} />
                            </TableCell>
                            <TableCell>{p.state || 'All'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </Stack>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
