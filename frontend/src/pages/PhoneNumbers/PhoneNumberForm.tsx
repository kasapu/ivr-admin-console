import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Card, CardContent, Grid, TextField, MenuItem, Select, FormControl,
  InputLabel, Button, Typography, FormControlLabel, Switch, Stack, CircularProgress,
} from '@mui/material';
import { Save as SaveIcon, Cancel as CancelIcon } from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { phoneNumbersApi, statesApi } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import type { State } from '../../types';
import { useSnackbar } from 'notistack';

const CATEGORIES = [
  { value: 'ENERGY_ASSISTANCE', label: 'Energy Assistance' },
  { value: 'HOME_SOLUTIONS', label: 'Home Solutions' },
  { value: 'EMERGENCY', label: 'Emergency' },
  { value: 'BILLING', label: 'Billing' },
  { value: 'GENERAL', label: 'General' },
  { value: 'OUTAGE', label: 'Outage' },
  { value: 'CUSTOMER_SERVICE', label: 'Customer Service' },
];

export default function PhoneNumberForm() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const isEdit = !!id;

  const [states, setStates] = useState<State[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { control, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: {
      number: '',
      label: '',
      category: 'ENERGY_ASSISTANCE',
      state: '',
      description: '',
      activeFrom: '',
      activeTo: '',
      isReadToCustomer: false,
      notes: '',
      changeNote: '',
    },
  });

  useEffect(() => {
    statesApi.getAll().then((r) => setStates(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (isEdit && id) {
      setLoading(true);
      phoneNumbersApi.getOne(id)
        .then((res) => {
          const p = res.data;
          reset({
            number: p.number,
            label: p.label,
            category: p.category,
            state: p.state || '',
            description: p.description || '',
            activeFrom: p.activeFrom ? p.activeFrom.slice(0, 10) : '',
            activeTo: p.activeTo ? p.activeTo.slice(0, 10) : '',
            isReadToCustomer: p.isReadToCustomer,
            notes: p.notes || '',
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
        state: data.state || undefined,
        activeFrom: data.activeFrom || undefined,
        activeTo: data.activeTo || undefined,
      };

      if (isEdit && id) {
        await phoneNumbersApi.update(id, payload);
        enqueueSnackbar('Phone number updated', { variant: 'success' });
      } else {
        await phoneNumbersApi.create(payload);
        enqueueSnackbar('Phone number created', { variant: 'success' });
      }
      navigate('/phone-numbers');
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
        title={isEdit ? 'Edit Phone Number' : 'New Phone Number'}
        breadcrumbs={[{ label: 'Phone Numbers', path: '/phone-numbers' }, { label: isEdit ? 'Edit' : 'New' }]}
        actions={
          <Stack direction="row" spacing={1}>
            <Button startIcon={<CancelIcon />} onClick={() => navigate('/phone-numbers')}>Cancel</Button>
            <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={submitting}>
              {submitting ? 'Saving...' : 'Save'}
            </Button>
          </Stack>
        }
      />

      <Card sx={{ maxWidth: 720 }}>
        <CardContent>
          <Stack spacing={2.5}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="number"
                  control={control}
                  rules={{ required: 'Phone number is required' }}
                  render={({ field }) => (
                    <TextField {...field} fullWidth size="small" label="Phone Number *" placeholder="1-800-555-0100" error={!!errors.number} helperText={errors.number?.message as string} />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="label"
                  control={control}
                  rules={{ required: 'Label is required' }}
                  render={({ field }) => (
                    <TextField {...field} fullWidth size="small" label="Label *" placeholder="Energy Assistance Main Line" error={!!errors.label} helperText={errors.label?.message as string} />
                  )}
                />
              </Grid>
            </Grid>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="category"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>Category</InputLabel>
                      <Select {...field} label="Category">
                        {CATEGORIES.map((c) => <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>)}
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="state"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth size="small">
                      <InputLabel>State (optional)</InputLabel>
                      <Select {...field} label="State (optional)">
                        <MenuItem value="">All States</MenuItem>
                        {states.map((s) => <MenuItem key={s.code} value={s.code}>{s.name} ({s.code})</MenuItem>)}
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>
            </Grid>

            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <TextField {...field} fullWidth size="small" multiline rows={2} label="Description" />
              )}
            />

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="activeFrom"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth size="small" label="Active From" type="date" InputLabelProps={{ shrink: true }} />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="activeTo"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} fullWidth size="small" label="Active To" type="date" InputLabelProps={{ shrink: true }} />
                  )}
                />
              </Grid>
            </Grid>

            <Controller
              name="isReadToCustomer"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch {...field} checked={field.value} />}
                  label="Read to customer via IVR"
                />
              )}
            />

            <Controller
              name="notes"
              control={control}
              render={({ field }) => (
                <TextField {...field} fullWidth size="small" multiline rows={2} label="Notes" placeholder="Internal notes..." />
              )}
            />

            <Controller
              name="changeNote"
              control={control}
              render={({ field }) => (
                <TextField {...field} fullWidth size="small" multiline rows={2} label="Change Note" placeholder="Reason for this change..." />
              )}
            />
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
