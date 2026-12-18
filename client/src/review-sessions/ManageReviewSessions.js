import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  Container,
  Grid,
  IconButton,
  Snackbar,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import axios from 'axios';
import TBPBackground from '../components/TBPBackground';
import StatusChip from './StatusChip';
import ClickAwaySelect from './ClickAwaySelect';
import {
  DEFAULT_HEADSHOT,
  MATERIALS,
  STATUS_OPTIONS,
  darkFieldSx,
  formatSessionDate,
  hostName,
  isYouTubeUrl,
} from './reviewSessionUtils';

const pad = (n) => String(n).padStart(2, '0');
const toDateInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeInput = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isHttpUrl = (val) => /^https?:\/\//i.test(val.trim());

// Builds a time option. `search` holds the ways someone might type it
// ("6:30pm", "630p", "6pm", "18:30"), normalized by normalizeTimeQuery.
function makeTimeOption(h, m) {
  const h12 = h % 12 || 12;
  const ap = h < 12 ? 'am' : 'pm';
  return {
    value: `${pad(h)}:${pad(m)}`,
    label: `${h12}:${pad(m)}${ap}`,
    search: [`${h12}${pad(m)}${ap}`, `${h12}${ap}`, `${h}${pad(m)}`, `${pad(h)}${pad(m)}`],
  };
}

// Every 15 minutes from 12:00am to 11:45pm, stored as "HH:MM" (24h).
const TIME_OPTIONS = Array.from({ length: 96 }, (_, i) => makeTimeOption(Math.floor(i / 4), (i % 4) * 15));

const normalizeTimeQuery = (text) => text.toLowerCase().replace(/[\s:.]/g, '');

const filterTimeOptions = (options, query) => {
  const q = normalizeTimeQuery(query);
  if (!q) return options;
  return options.filter((o) => o.search.some((variant) => variant.startsWith(q)));
};

const emptyMaterials = () =>
  Object.fromEntries(MATERIALS.map(({ key }) => [key, { current: null, file: null, link: '' }]));

const emptyForm = () => ({
  course: '',
  title: '',
  date: '',
  startTime: '',
  endTime: '',
  status: 'upcoming',
  host: '',
  attendanceFormUrl: '',
  feedbackFormUrl: '',
  zoomUrl: '',
  materials: emptyMaterials(),
});

function sessionToForm(session) {
  const start = new Date(session.startTime);
  const end = new Date(session.endTime);
  const materials = emptyMaterials();
  MATERIALS.forEach(({ key }) => {
    materials[key].current = session.materials?.[key] || null;
  });
  return {
    course: session.course,
    title: session.title,
    date: toDateInput(start),
    startTime: toTimeInput(start),
    endTime: toTimeInput(end),
    status: session.status,
    host: session.host?._id || '',
    attendanceFormUrl: session.attendanceFormUrl || '',
    feedbackFormUrl: session.feedbackFormUrl || '',
    zoomUrl: session.zoomUrl || '',
    materials,
  };
}

function ManageReviewSessions() {
  const [sessions, setSessions] = useState([]);
  const [hosts, setHosts] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState('');
  const formRef = useRef(null);

  const loadSessions = () =>
    axios
      .get('/api/review-session/get-all')
      .then((res) => setSessions(res.data))
      .catch(() => setSnackbar('Could not load review sessions'));

  useEffect(() => {
    loadSessions();
    axios
      .get('/api/review-session/hosts')
      .then((res) => setHosts(res.data))
      .catch(() => setSnackbar('Could not load officers'));
  }, []);

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setMaterial = (key, changes) =>
    setForm((f) => ({
      ...f,
      materials: { ...f.materials, [key]: { ...f.materials[key], ...changes } },
    }));

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
  };

  // Leave edit mode without saving and scroll back to where the officer was.
  const cancelEditing = () => {
    const id = editingId;
    resetForm();
    document.getElementById(`session-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const startEditing = (session) => {
    setEditingId(session._id);
    setForm(sessionToForm(session));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const validate = () => {
    if (!form.course.trim() || !form.title.trim()) return 'Please enter a class and a title.';
    if (!form.date || !form.startTime || !form.endTime) return 'Please enter a date, start time and end time.';
    if (form.endTime <= form.startTime) return 'The end time must be after the start time.';
    for (const key of ['attendanceFormUrl', 'feedbackFormUrl', 'zoomUrl']) {
      if (form[key].trim() && !isHttpUrl(form[key])) return 'Links must start with http:// or https://';
    }
    for (const { key, label, youtubeOnly } of MATERIALS) {
      const link = form.materials[key].link;
      if (!link.trim()) continue;
      if (youtubeOnly && !isYouTubeUrl(link)) return `The ${label.toLowerCase()} must be a YouTube link.`;
      if (!isHttpUrl(link)) return `The ${label.toLowerCase()} link must start with http:// or https://`;
    }
    return null;
  };

  // Upload any newly chosen files and return the final materials object.
  const resolveMaterials = async () => {
    const result = {};
    for (const { key } of MATERIALS) {
      const { current, file, link } = form.materials[key];
      if (file) {
        const data = new FormData();
        data.append('file', file);
        const res = await axios.post('/api/review-session/upload-material', data);
        result[key] = res.data;
      } else if (link.trim()) {
        result[key] = { url: link.trim() };
      } else if (current) {
        result[key] = current;
      }
    }
    return result;
  };

  const handleSubmit = async () => {
    const problem = validate();
    if (problem) return setSnackbar(problem);

    setSaving(true);
    try {
      const materials = await resolveMaterials();
      const payload = {
        course: form.course,
        title: form.title,
        startTime: new Date(`${form.date}T${form.startTime}`).toISOString(),
        endTime: new Date(`${form.date}T${form.endTime}`).toISOString(),
        status: form.status,
        host: form.host || null,
        attendanceFormUrl: form.attendanceFormUrl,
        feedbackFormUrl: form.feedbackFormUrl,
        zoomUrl: form.zoomUrl,
        materials,
      };
      if (editingId) {
        await axios.put(`/api/review-session/update/${editingId}`, payload);
        setSnackbar('Review session updated!');
      } else {
        await axios.post('/api/review-session/create', payload);
        setSnackbar('Review session created!');
      }
      resetForm();
      loadSessions();
    } catch (err) {
      console.log(err);
      setSnackbar(
        err.response?.status === 413 ? 'That file is too large (max 100MB).' : 'Could not save the review session.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (session, status) => {
    if (!status || status === session.status) return;
    axios
      .put(`/api/review-session/set-status/${session._id}`, { status })
      .then((res) => {
        setSessions((list) => list.map((s) => (s._id === session._id ? res.data : s)));
        if (editingId === session._id) setForm((f) => ({ ...f, status }));
      })
      .catch(() => setSnackbar('Could not update the status.'));
  };

  const handleDelete = (session) => {
    if (!window.confirm(`Delete "${session.course} – ${session.title}"? This cannot be undone.`)) return;
    axios
      .delete(`/api/review-session/delete/${session._id}`)
      .then(() => {
        setSessions((list) => list.filter((s) => s._id !== session._id));
        if (editingId === session._id) resetForm();
        setSnackbar('Review session deleted.');
      })
      .catch(() => setSnackbar('Could not delete the review session.'));
  };

  return (
    <>
      <TBPBackground />
      <Container
        sx={{
          mt: 15,
          mb: 10,
          bgcolor: (theme) => theme.palette.custom.main,
          p: { xs: '10px 20px 40px', md: '10px 50px 50px' },
          borderRadius: '12px',
        }}
      >
        <Typography variant='h2' mt={3} mb={1} color='primary' sx={{ fontWeight: 'bold' }}>
          Manage Review Sessions
        </Typography>
        <Typography variant='p' mb={3}>
          Create review sessions, mark them live, and upload materials. Changes show up on the{' '}
          <RouterLink to='/review-sessions' style={{ color: '#eec807' }}>
            Review Sessions
          </RouterLink>{' '}
          page right away.
        </Typography>

        {/* ---------- Create / edit form ---------- */}
        <Box ref={formRef} sx={{ bgcolor: 'black', borderRadius: '12px', p: 3, scrollMarginTop: '90px' }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, mb: 3 }}>
            <Box>
              <Typography variant='h3' color='primary' sx={{ fontWeight: 'bold' }}>
                {editingId ? 'Edit Review Session' : 'New Review Session'}
              </Typography>
              {editingId && (
                <Typography sx={{ color: 'custom2.main', mt: 0.5 }}>
                  Changes aren't saved until you click Save Changes.
                </Typography>
              )}
            </Box>
            {editingId && (
              <Button variant='outlined' color='primary' startIcon={<CloseIcon />} onClick={cancelEditing} disabled={saving}>
                Cancel editing
              </Button>
            )}
          </Box>

          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth label='Class' placeholder='Math 32A' value={form.course} onChange={setField('course')} sx={darkFieldSx} />
            </Grid>
            <Grid item xs={12} sm={8}>
              <TextField fullWidth label='Title' placeholder='Midterm 1 Review' value={form.title} onChange={setField('title')} sx={darkFieldSx} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth type='date' label='Date' InputLabelProps={{ shrink: true }} value={form.date} onChange={setField('date')} sx={darkFieldSx} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TimeSelect label='Start time' value={form.startTime} onChange={setField('startTime')} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TimeSelect label='End time' value={form.endTime} onChange={setField('endTime')} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <ClickAwaySelect
                label='Status'
                value={form.status}
                onChange={(status) => setForm((f) => ({ ...f, status }))}
                options={STATUS_OPTIONS}
              />
            </Grid>
            <Grid item xs={12} sm={8}>
              <Autocomplete
                options={hosts}
                value={hosts.find((h) => h._id === form.host) || null}
                onChange={(e, host) => setForm((f) => ({ ...f, host: host?._id || '' }))}
                getOptionLabel={hostName}
                isOptionEqualToValue={(option, value) => option._id === value._id}
                noOptionsText='No matching officers'
                renderOption={(props, h) => (
                  <Box component='li' {...props} key={h._id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar src={h.headshot?.url || DEFAULT_HEADSHOT} sx={{ width: 28, height: 28 }} />
                    {hostName(h)}
                  </Box>
                )}
                renderInput={(params) => {
                  const selected = hosts.find((h) => h._id === form.host);
                  return (
                    <TextField
                      {...params}
                      label='Hosted by'
                      placeholder='Start typing a name...'
                      sx={darkFieldSx}
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: selected ? (
                          <Avatar src={selected.headshot?.url || DEFAULT_HEADSHOT} sx={{ width: 28, height: 28, ml: 1 }} />
                        ) : null,
                      }}
                    />
                  );
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label='Sign-up form link'
                placeholder='https://forms.gle/...'
                helperText='Shown before and during the session'
                FormHelperTextProps={{ sx: { color: 'custom2.main' } }}
                value={form.attendanceFormUrl}
                onChange={setField('attendanceFormUrl')}
                sx={darkFieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label='Feedback form link (optional)'
                placeholder='https://forms.gle/...'
                helperText='Shown once the session has happened. Leave blank to skip feedback.'
                FormHelperTextProps={{ sx: { color: 'custom2.main' } }}
                value={form.feedbackFormUrl}
                onChange={setField('feedbackFormUrl')}
                sx={darkFieldSx}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label='Zoom link (optional)'
                placeholder='https://ucla.zoom.us/j/...'
                helperText='Shown before and during the session, hidden once it has happened'
                FormHelperTextProps={{ sx: { color: 'custom2.main' } }}
                value={form.zoomUrl}
                onChange={setField('zoomUrl')}
                sx={darkFieldSx}
              />
            </Grid>
          </Grid>

          <Typography variant='h4' color='primary' mt={4} mb={1}>
            Materials (optional)
          </Typography>
          <Typography variant='p' mb={2} sx={{ fontSize: '0.95rem' }}>
            Upload a file or paste a link for slides and solutions; recordings are YouTube links. Leave any of them blank and add them later by editing the session.
          </Typography>
          {MATERIALS.map(({ key, label, youtubeOnly }) => (
            <MaterialInput
              key={key}
              label={label}
              youtubeOnly={youtubeOnly}
              value={form.materials[key]}
              onChange={(changes) => setMaterial(key, changes)}
            />
          ))}

          <Box mt={3} sx={{ display: 'flex', gap: 2 }}>
            <Button variant='contained' color='secondary' onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Review Session'}
            </Button>
            {editingId && (
              <Button variant='outlined' color='primary' onClick={cancelEditing} disabled={saving}>
                Cancel
              </Button>
            )}
          </Box>
        </Box>

        {/* ---------- Existing sessions ---------- */}
        <Typography variant='h3' color='primary' mt={5} mb={2} sx={{ fontWeight: 'bold' }}>
          All Review Sessions
        </Typography>
        <Typography variant='p' mb={2} sx={{ fontSize: '0.95rem' }}>
          Click <b>Live</b> when a session starts and <b>Happened</b> once it ends.
        </Typography>
        {sessions.length === 0 && <Typography variant='p'>No review sessions yet.</Typography>}
        {sessions.map((session) => (
          <Box
            key={session._id}
            id={`session-${session._id}`}
            sx={{
              bgcolor: 'black',
              borderRadius: '12px',
              p: 2,
              mb: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              flexWrap: 'wrap',
              border: '2px solid',
              borderColor: editingId === session._id ? 'secondary.main' : 'transparent',
            }}
          >
            <Box sx={{ flex: '1 1 260px' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography color='primary' sx={{ fontWeight: 'bold', fontSize: '1.15rem' }}>
                  {session.course} – {session.title}
                </Typography>
                <StatusChip status={session.status} />
              </Box>
              <Typography sx={{ color: 'custom2.main', fontSize: '0.95rem' }}>
                {formatSessionDate(session.startTime, session.endTime)}
                {session.host && ` · Hosted by ${hostName(session.host)}`}
              </Typography>
            </Box>

            <ToggleButtonGroup
              exclusive
              size='small'
              value={session.status}
              onChange={(e, status) => handleStatusChange(session, status)}
            >
              {STATUS_OPTIONS.map((o) => (
                <ToggleButton
                  key={o.value}
                  value={o.value}
                  sx={{
                    color: 'custom2.main',
                    borderColor: 'custom2.main',
                    '&.Mui-selected, &.Mui-selected:hover': {
                      color: 'black',
                      bgcolor: o.value === 'live' ? '#ef5350' : 'secondary.main',
                    },
                  }}
                >
                  {o.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>

            <Box>
              {editingId === session._id ? (
                <Button size='small' color='secondary' startIcon={<CloseIcon />} onClick={cancelEditing}>
                  Stop editing
                </Button>
              ) : (
                <IconButton aria-label='edit' title='Edit' onClick={() => startEditing(session)} sx={{ color: 'white' }}>
                  <EditIcon />
                </IconButton>
              )}
              <IconButton aria-label='delete' title='Delete' onClick={() => handleDelete(session)} sx={{ color: '#ef5350' }}>
                <DeleteIcon />
              </IconButton>
            </Box>
          </Box>
        ))}
      </Container>

      <Snackbar
        open={Boolean(snackbar)}
        autoHideDuration={4000}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        onClose={() => setSnackbar('')}
        message={snackbar}
        sx={{
          '& .MuiSnackbarContent-root': {
            color: 'black',
            backgroundColor: (theme) => theme.palette.secondary.main,
          },
        }}
      />
    </>
  );
}

// Time picker in 15-minute steps that you can also type into ("6pm",
// "6:30 pm", "630p", "18:30"). Clicking away without typing keeps the current
// time; clicking away after typing picks the best match. If an existing
// session was saved at an off-grid time (e.g. 6:10pm) it is kept as an option.
function TimeSelect({ label, value, onChange }) {
  const [inputValue, setInputValue] = useState('');
  const [typed, setTyped] = useState(false);

  const options = useMemo(() => {
    if (!value || TIME_OPTIONS.some((o) => o.value === value)) return TIME_OPTIONS;
    const [h, m] = value.split(':').map(Number);
    return [...TIME_OPTIONS, makeTimeOption(h, m)].sort((a, b) => a.value.localeCompare(b.value));
  }, [value]);

  const selected = options.find((o) => o.value === value) || null;
  const pick = (option) => onChange({ target: { value: option ? option.value : '' } });

  return (
    <Autocomplete
      options={options}
      value={selected}
      inputValue={inputValue}
      onInputChange={(e, text, reason) => {
        setInputValue(text);
        setTyped(reason === 'input');
      }}
      onChange={(e, option) => pick(option)}
      onBlur={() => {
        if (typed && inputValue.trim()) {
          const match = filterTimeOptions(options, inputValue)[0];
          if (match) pick(match);
        }
        setTyped(false);
      }}
      filterOptions={(opts, state) => (typed ? filterTimeOptions(opts, state.inputValue) : opts)}
      getOptionLabel={(o) => o.label}
      isOptionEqualToValue={(o, v) => o.value === v.value}
      autoHighlight
      noOptionsText='Try something like 6pm or 6:30pm'
      ListboxProps={{ style: { maxHeight: 300 } }}
      renderInput={(params) => <TextField {...params} label={label} placeholder='e.g. 6:00pm' sx={darkFieldSx} />}
    />
  );
}

// One row of the materials section: shows the saved file/link with a remove
// button, or lets the officer pick a file / paste a link.
function MaterialInput({ label, youtubeOnly, value, onChange }) {
  const { current, file, link } = value;
  const fileInputId = `material-${label}`;

  let content;
  if (current) {
    content = (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
        <a href={current.url} target='_blank' rel='noopener noreferrer' style={{ color: '#eec807', overflowWrap: 'anywhere' }}>
          {current.filename || current.url}
        </a>
        <Button size='small' color='primary' onClick={() => onChange({ current: null })}>
          Remove
        </Button>
      </Box>
    );
  } else if (file) {
    content = (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'white' }}>
        {file.name}
        <IconButton size='small' aria-label='clear file' onClick={() => onChange({ file: null })} sx={{ color: 'white' }}>
          <CloseIcon fontSize='small' />
        </IconButton>
      </Box>
    );
  } else {
    content = (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, flexWrap: 'wrap' }}>
        {!youtubeOnly && (
        <Button component='label' htmlFor={fileInputId} variant='outlined' color='secondary' size='small' startIcon={<UploadFileIcon />}>
          Upload
          <input
            id={fileInputId}
            type='file'
            hidden
            onChange={(e) => {
              if (e.target.files[0]) onChange({ file: e.target.files[0], link: '' });
              e.target.value = '';
            }}
          />
        </Button>
        )}
        <TextField
          size='small'
          placeholder={youtubeOnly ? 'Paste a YouTube link (https://youtu.be/...)' : 'or paste a link'}
          value={link}
          onChange={(e) => onChange({ link: e.target.value })}
          sx={{ ...darkFieldSx, flex: '1 1 220px' }}
        />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.5, flexWrap: 'wrap' }}>
      <Typography color='primary' sx={{ width: 90, fontWeight: 'bold' }}>
        {label}
      </Typography>
      {content}
    </Box>
  );
}

export default ManageReviewSessions;
