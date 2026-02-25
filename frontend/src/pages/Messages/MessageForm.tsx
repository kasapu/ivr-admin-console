import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Card, CardContent, Grid, TextField, MenuItem, Select, FormControl,
  InputLabel, Button, Typography, FormControlLabel, Checkbox, Autocomplete,
  Chip, Alert, CircularProgress, Divider, Stack, Slider, Tooltip,
} from '@mui/material';
import { Save as SaveIcon, Cancel as CancelIcon, Info as InfoIcon } from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { messagesApi } from '../../api/messages';
import { statesApi } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import type { Message, State } from '../../types';
import { useSnackbar } from 'notistack';

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Anchorage', 'Pacific/Honolulu', 'America/Phoenix',
];

const TAG_SUGGESTIONS = [
  'winter', 'summer', 'holiday', 'emergency', 'energy', 'billing', 'outage',
  'spanish', 'bilingual', 'liheap', 'storm', 'seasonal',
];

interface FormValues {
  title: string;
  type: string;
  state: string;
  language: string;
  channel: string;
  content: string;
  priority: number;
  status: string;
  startDate: string;
  endDate: string;
  hoursStart: string;
  hoursEnd: string;
  timezone: string;
  tags: string[];
  changeNote: string;
}

export default function MessageForm() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const isEdit = !!id;

  const [states, setStates] = useState<State[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { control, handleSubmit, reset, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      title: '',
      type: 'BROADCAST',
      state: '',
      language: 'EN',
      channel: 'IVR',
      content: '',
      priority: 0,
      status: 'DRAFT',
      startDate: '',
      endDate: '',
      hoursStart: '',
      hoursEnd: '',
      timezone: 'America/New_York',
      tags: [],
      changeNote: '',
    },
  });

  const watchType = watch('type');
  const watchStatus = watch('status');

  useEffect(() => {
    statesApi.getAll().then((r) => setStates(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (isEdit && id) {
      setLoading(true);
      messagesApi.getOne(id)
        .then((res) => {
          const msg = res.data;
          reset({
            title: msg.title,
            type: msg.type,
            state: msg.state || '',
            language: msg.language,
            channel: msg.channel,
            content: msg.content,
            priority: msg.priority,
            status: msg.status,
            startDate: msg.startDate ? msg.startDate.slice(0, 10) : '',
            endDate: msg.endDate ? msg.endDate.slice(0, 10) : '',
            hoursStart: msg.hoursStart || '',
            hoursEnd: msg.hoursEnd || '',
            timezone: msg.timezone,
            tags: msg.tags || [],
            changeNote: '',
          });
        })
        .catch(() => enqueueSnackbar('Failed to load message', { variant: 'error' }))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const onSubmit = async (data: FormValues) => {
    setSubmitting(true);
    try {
      const payload = {
        ...data,
        state: data.state || undefined,
        startDate: data.startDate || undefined,
        endDate: data.endDate || undefined,
        hoursStart: data.hoursStart || undefined,
        hoursEnd: data.hoursEnd || undefined,
      };

      if (isEdit && id) {
        await messagesApi.update(id, payload);
        enqueueSnackbar('Message updated successfully', { variant: 'success' });
      } else {
        const res = await messagesApi.create(payload);
        enqueueSnackbar('Message created successfully', { variant: 'success' });
        navigate(`/messages/${res.data.id}`);
        return;
      }
      navigate(`/messages/${id}`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to save message';
      enqueueSnackbar(Array.isArray(msg) ? msg.join(', ') : msg, { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>;
  }

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)}>
      <PageHeader
        title={isEdit ? 'Edit Message' : 'New Message'}
        breadcrumbs={[
          { label: 'Messages', path: '/messages' },
          { label: isEdit ? 'Edit' : 'New' },
        ]}
        actions={
          <Stack direction="row" spacing={1}>
            <Button startIcon={<CancelIcon />} onClick={() => navigate(id ? `/messages/${id}` : '/messages')}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Message'}
            </Button>
          </Stack>
        }
      />

      <Grid container spacing={3}>
        {/* Main content */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>Message Content</Typography>

              <Stack spacing={2.5}>
                <Controller
                  name="title"
                  control={control}
                  rules={{ required: 'Title is required', minLength: { value: 3, message: 'Min 3 characters' } }}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      label="Message Title"
                      error={!!errors.title}
                      helperText={errors.title?.message}
                      placeholder="e.g., Winter Energy Assistance Broadcast"
                    />
                  )}
                />

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Controller
                      name="type"
                      control={control}
                      render={({ field }) => (
                        <FormControl fullWidth size="small">
                          <InputLabel>Message Type *</InputLabel>
                          <Select {...field} label="Message Type *">
                            <MenuItem value="BROADCAST">Broadcast (All States)</MenuItem>
                            <MenuItem value="STATE_LOCAL">State/Local</MenuItem>
                          </Select>
                        </FormControl>
                      )}
                    />
                  </Grid>
                  {watchType === 'STATE_LOCAL' && (
                    <Grid item xs={12} sm={6}>
                      <Controller
                        name="state"
                        control={control}
                        render={({ field }) => (
                          <FormControl fullWidth size="small">
                            <InputLabel>State</InputLabel>
                            <Select {...field} label="State">
                              <MenuItem value="">– None –</MenuItem>
                              {states.map((s) => (
                                <MenuItem key={s.code} value={s.code}>{s.name} ({s.code})</MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        )}
                      />
                    </Grid>
                  )}
                </Grid>

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Controller
                      name="language"
                      control={control}
                      render={({ field }) => (
                        <FormControl fullWidth size="small">
                          <InputLabel>Language</InputLabel>
                          <Select {...field} label="Language">
                            <MenuItem value="EN">English</MenuItem>
                            <MenuItem value="ES">Spanish</MenuItem>
                            <MenuItem value="FR">French</MenuItem>
                            <MenuItem value="OTHER">Other</MenuItem>
                          </Select>
                        </FormControl>
                      )}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Controller
                      name="channel"
                      control={control}
                      render={({ field }) => (
                        <FormControl fullWidth size="small">
                          <InputLabel>Channel</InputLabel>
                          <Select {...field} label="Channel">
                            <MenuItem value="IVR">IVR</MenuItem>
                            <MenuItem value="WEB">Web</MenuItem>
                            <MenuItem value="MOBILE">Mobile</MenuItem>
                            <MenuItem value="ALL">All Channels</MenuItem>
                          </Select>
                        </FormControl>
                      )}
                    />
                  </Grid>
                </Grid>

                <Controller
                  name="content"
                  control={control}
                  rules={{ required: 'Content is required', minLength: { value: 10, message: 'Min 10 characters' } }}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      multiline
                      rows={6}
                      label="Message Content (Text-to-Speech)"
                      error={!!errors.content}
                      helperText={errors.content?.message || `${field.value?.length || 0} characters`}
                      placeholder="Enter the IVR message text. This will be read to callers..."
                    />
                  )}
                />

                <Controller
                  name="tags"
                  control={control}
                  render={({ field }) => (
                    <Autocomplete
                      multiple
                      freeSolo
                      options={TAG_SUGGESTIONS}
                      value={field.value}
                      onChange={(_, value) => field.onChange(value)}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                          <Chip variant="outlined" label={option} size="small" {...getTagProps({ index })} key={option} />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField {...params} size="small" label="Tags" placeholder="Add tags..." helperText="Press Enter to add custom tags" />
                      )}
                    />
                  )}
                />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Sidebar settings */}
        <Grid item xs={12} md={4}>
          <Stack spacing={3}>
            {/* Status & Priority */}
            <Card>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>Status & Priority</Typography>
                <Stack spacing={2}>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth size="small">
                        <InputLabel>Status</InputLabel>
                        <Select {...field} label="Status">
                          <MenuItem value="DRAFT">Draft</MenuItem>
                          <MenuItem value="TEST">Test</MenuItem>
                          <MenuItem value="PROD">Production</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />

                  <Box>
                    <Typography variant="body2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      Priority
                      <Tooltip title="Higher priority messages override lower priority ones when multiple messages are active.">
                        <InfoIcon fontSize="inherit" color="action" />
                      </Tooltip>
                    </Typography>
                    <Controller
                      name="priority"
                      control={control}
                      render={({ field }) => (
                        <Box sx={{ px: 1 }}>
                          <Slider
                            {...field}
                            min={0}
                            max={100}
                            step={1}
                            marks={[{ value: 0, label: '0' }, { value: 50, label: '50' }, { value: 100, label: '100' }]}
                            valueLabelDisplay="auto"
                          />
                        </Box>
                      )}
                    />
                  </Box>

                  {(isEdit && watchStatus === 'PROD') && (
                    <Controller
                      name="changeNote"
                      control={control}
                      rules={{ required: watchStatus === 'PROD' ? 'Change note required for PROD updates' : false }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          multiline
                          rows={2}
                          label="Change Note *"
                          error={!!errors.changeNote}
                          helperText={errors.changeNote?.message || 'Required for PROD changes'}
                          placeholder="Reason for this change..."
                        />
                      )}
                    />
                  )}
                </Stack>
              </CardContent>
            </Card>

            {/* Schedule */}
            <Card>
              <CardContent>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>Schedule</Typography>
                <Stack spacing={2}>
                  <Controller
                    name="startDate"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth size="small" label="Start Date" type="date" InputLabelProps={{ shrink: true }} />
                    )}
                  />
                  <Controller
                    name="endDate"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} fullWidth size="small" label="End Date" type="date" InputLabelProps={{ shrink: true }} />
                    )}
                  />
                  <Divider><Typography variant="caption" color="text.secondary">Active Hours Window</Typography></Divider>
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Controller
                        name="hoursStart"
                        control={control}
                        render={({ field }) => (
                          <TextField {...field} fullWidth size="small" label="From" type="time" InputLabelProps={{ shrink: true }} />
                        )}
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <Controller
                        name="hoursEnd"
                        control={control}
                        render={({ field }) => (
                          <TextField {...field} fullWidth size="small" label="To" type="time" InputLabelProps={{ shrink: true }} />
                        )}
                      />
                    </Grid>
                  </Grid>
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
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}
