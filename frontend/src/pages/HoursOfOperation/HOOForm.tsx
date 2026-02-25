import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Card, CardContent, Grid, TextField, MenuItem, Select, FormControl,
  InputLabel, Button, Typography, FormControlLabel, Switch, Stack, Alert,
  CircularProgress,
} from '@mui/material';
import { Save as SaveIcon, Cancel as CancelIcon } from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { hooApi, queuesApi } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import type { Queue } from '../../types';
import { useSnackbar } from 'notistack';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const TIMEZONES = ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu', 'America/Phoenix'];

export default function HOOForm() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const isEdit = !!id;

  const [queues, setQueues] = useState<Queue[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { control, handleSubmit, watch, reset, formState: { errors } } = useForm({
    defaultValues: {
      queueId: '',
      type: 'REGULAR',
      dayOfWeek: '',
      openTime: '08:00',
      closeTime: '18:00',
      timezone: 'America/New_York',
      isClosed: false,
      effectiveDate: '',
      expiryDate: '',
      label: '',
      changeNote: '',
    },
  });

  const watchType = watch('type');
  const watchIsClosed = watch('isClosed');

  useEffect(() => {
    queuesApi.getAll().then((r) => setQueues(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (isEdit && id) {
      setLoading(true);
      hooApi.getOne(id)
        .then((res) => {
          const h = res.data;
          reset({
            queueId: h.queueId,
            type: h.type,
            dayOfWeek: h.dayOfWeek || '',
            openTime: h.openTime || '08:00',
            closeTime: h.closeTime || '18:00',
            timezone: h.timezone,
            isClosed: h.isClosed,
            effectiveDate: h.effectiveDate ? h.effectiveDate.slice(0, 10) : '',
            expiryDate: h.expiryDate ? h.expiryDate.slice(0, 10) : '',
            label: h.label || '',
            changeNote: '',
          });
        })
        .catch(() => enqueueSnackbar('Failed to load', { variant: 'error' }))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const onSubmit = async (data: any) => {
    setSubmitting(true);
    try {
      const payload = {
        ...data,
        dayOfWeek: data.dayOfWeek || undefined,
        effectiveDate: data.effectiveDate || undefined,
        expiryDate: data.expiryDate || undefined,
        openTime: data.isClosed ? undefined : data.openTime,
        closeTime: data.isClosed ? undefined : data.closeTime,
      };

      if (isEdit && id) {
        await hooApi.update(id, payload);
        enqueueSnackbar('Schedule updated', { variant: 'success' });
      } else {
        await hooApi.create(payload);
        enqueueSnackbar('Schedule created', { variant: 'success' });
      }
      navigate('/hours-of-operation');
    } catch (err: any) {
      enqueueSnackbar(err?.response?.data?.message || 'Failed to save', { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>;

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)}>
      <PageHeader
        title={isEdit ? 'Edit Schedule' : 'New Schedule'}
        breadcrumbs={[{ label: 'Hours of Operation', path: '/hours-of-operation' }, { label: isEdit ? 'Edit' : 'New' }]}
        actions={
          <Stack direction="row" spacing={1}>
            <Button startIcon={<CancelIcon />} onClick={() => navigate('/hours-of-operation')}>Cancel</Button>
            <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={submitting}>
              {submitting ? 'Saving...' : 'Save'}
            </Button>
          </Stack>
        }
      />

      <Card sx={{ maxWidth: 720 }}>
        <CardContent>
          <Stack spacing={3}>
            <Controller
              name="queueId"
              control={control}
              rules={{ required: 'Queue is required' }}
              render={({ field }) => (
                <FormControl fullWidth size="small" error={!!errors.queueId}>
                  <InputLabel>Queue / Service *</InputLabel>
                  <Select {...field} label="Queue / Service *">
                    {queues.map((q) => (
                      <MenuItem key={q.id} value={q.id}>{q.name}{q.state ? ` (${q.state})` : ''}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />

            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth size="small">
                  <InputLabel>Schedule Type</InputLabel>
                  <Select {...field} label="Schedule Type">
                    <MenuItem value="REGULAR">Regular (Weekly)</MenuItem>
                    <MenuItem value="HOLIDAY">Holiday Exception</MenuItem>
                    <MenuItem value="SPECIAL">Special Event</MenuItem>
                  </Select>
                </FormControl>
              )}
            />

            {watchType === 'REGULAR' && (
              <Controller
                name="dayOfWeek"
                control={control}
                rules={{ required: watchType === 'REGULAR' ? 'Day of week is required' : false }}
                render={({ field }) => (
                  <FormControl fullWidth size="small" error={!!errors.dayOfWeek}>
                    <InputLabel>Day of Week *</InputLabel>
                    <Select {...field} label="Day of Week *">
                      {DAYS.map((d) => <MenuItem key={d} value={d}>{d.charAt(0) + d.slice(1).toLowerCase()}</MenuItem>)}
                    </Select>
                  </FormControl>
                )}
              />
            )}

            {(watchType === 'HOLIDAY' || watchType === 'SPECIAL') && (
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Controller
                    name="effectiveDate"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth size="small" label="Effective Date" type="date" InputLabelProps={{ shrink: true }} />
                    )}
                  />
                </Grid>
                {watchType === 'SPECIAL' && (
                  <Grid item xs={12} sm={6}>
                    <Controller
                      name="expiryDate"
                      control={control}
                      render={({ field }) => (
                        <TextField {...field} fullWidth size="small" label="Expiry Date" type="date" InputLabelProps={{ shrink: true }} />
                      )}
                    />
                  </Grid>
                )}
              </Grid>
            )}

            <Controller
              name="label"
              control={control}
              render={({ field }) => (
                <TextField {...field} fullWidth size="small" label="Label / Description" placeholder="e.g., Christmas Day 2025" />
              )}
            />

            <Controller
              name="isClosed"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch {...field} checked={field.value} />}
                  label="Closed all day"
                />
              )}
            />

            {!watchIsClosed && (
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <Controller
                    name="openTime"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth size="small" label="Open Time" type="time" InputLabelProps={{ shrink: true }} />
                    )}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Controller
                    name="closeTime"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth size="small" label="Close Time" type="time" InputLabelProps={{ shrink: true }} />
                    )}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Controller
                    name="timezone"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth size="small">
                        <InputLabel>Timezone</InputLabel>
                        <Select {...field} label="Timezone">
                          {TIMEZONES.map((tz) => <MenuItem key={tz} value={tz}>{tz}</MenuItem>)}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>
              </Grid>
            )}

            <Controller
              name="changeNote"
              control={control}
              render={({ field }) => (
                <TextField {...field} fullWidth size="small" multiline rows={2} label="Change Note" placeholder="Reason for this schedule..." />
              )}
            />
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
