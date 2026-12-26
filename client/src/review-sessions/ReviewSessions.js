import React, { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Container,
  FormControlLabel,
  Grid,
  InputAdornment,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import axios from 'axios';
import StatusChip from './StatusChip';
import ClickAwaySelect from './ClickAwaySelect';
import { darkFieldSx, formatSessionDate, getSessionStatus, useNow } from './reviewSessionUtils';

function ReviewSessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [hidePast, setHidePast] = useState(false);
  const now = useNow();

  useEffect(() => {
    axios
      .get('/api/review-session/get-all')
      .then((res) => setSessions(res.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const courses = useMemo(
    () =>
      [...new Set(sessions.map((s) => s.course))].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      ),
    [sessions]
  );

  const visibleSessions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sessions
      .filter((s) => course === 'all' || s.course === course)
      .filter((s) => !hidePast || getSessionStatus(s, now) !== 'past')
      .filter(
        (s) =>
          !query ||
          `${s.course} ${s.title}`.toLowerCase().includes(query) ||
          s.course.toLowerCase().replace(/\s+/g, '').includes(query.replace(/\s+/g, ''))
      )
      .sort((a, b) => {
        const diff = new Date(a.startTime) - new Date(b.startTime);
        return sortOrder === 'newest' ? -diff : diff;
      });
  }, [sessions, search, course, sortOrder, hidePast, now]);

  return (
    <Container sx={{ pb: '100px' }}>
      <Typography variant='h1' mt={10} mb='20px'>
        Review Sessions
      </Typography>
      <Typography variant='p' mb={4}>
        Dedicated to assisting the UCLA undergraduate engineering students achieving
        success in their coursework via both live and self-paced services.
      </Typography>

      <Grid container spacing={2} alignItems='center' mb={3}>
        <Grid item xs={12} md={5}>
          <TextField
            fullWidth
            placeholder='Search by course or review (e.g. Math 32A)'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={darkFieldSx}
            InputProps={{
              startAdornment: (
                <InputAdornment position='start'>
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
        </Grid>
        <Grid item xs={6} md={2.5}>
          <ClickAwaySelect
            searchable
            label='Course'
            value={course}
            onChange={setCourse}
            options={[{ value: 'all', label: 'All courses' }, ...courses.map((c) => ({ value: c, label: c }))]}
          />
        </Grid>
        <Grid item xs={6} md={2.5}>
          <ClickAwaySelect
            label='Date'
            value={sortOrder}
            onChange={setSortOrder}
            options={[
              { value: 'newest', label: 'Newest first' },
              { value: 'oldest', label: 'Oldest first' },
            ]}
          />
        </Grid>
        <Grid item xs={12} md={2}>
          <FormControlLabel
            control={
              <Switch
                color='secondary'
                checked={hidePast}
                onChange={(e) => setHidePast(e.target.checked)}
              />
            }
            label='Hide past events'
            sx={{ color: 'white' }}
          />
        </Grid>
      </Grid>

      {loading ? (
        <Typography variant='p'>Loading review sessions...</Typography>
      ) : error ? (
        <Typography variant='p'>Could not load review sessions. Please try again later.</Typography>
      ) : visibleSessions.length === 0 ? (
        <Typography variant='p'>No review sessions match your search.</Typography>
      ) : (
        <Grid container spacing={3}>
          {visibleSessions.map((session) => (
            <Grid item xs={12} sm={6} md={4} key={session._id}>
              <SessionCard session={session} status={getSessionStatus(session, now)} />
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}

function SessionCard({ session, status }) {
  const isLive = status === 'live';
  return (
    <Box
      component={RouterLink}
      to={`/review-sessions/${session._id}`}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        boxSizing: 'border-box',
        p: 3,
        borderRadius: '20px',
        bgcolor: 'black',
        textDecoration: 'none',
        border: '2px solid',
        borderColor: isLive ? '#d32f2f' : 'transparent',
        opacity: status === 'past' ? 0.85 : 1,
        transition: 'transform 0.15s, border-color 0.15s',
        '&:hover': {
          transform: 'translateY(-4px)',
          borderColor: isLive ? '#d32f2f' : 'secondary.main',
        },
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
        <Typography variant='h3' color='primary' sx={{ fontWeight: 'bold' }}>
          {session.course}
        </Typography>
        <StatusChip status={status} />
      </Box>
      <Typography variant='h4' color='secondary' mt={1}>
        {session.title}
      </Typography>
      <Typography variant='p' mt={2} sx={{ fontSize: '1rem' }}>
        {formatSessionDate(session.startTime, session.endTime)}
      </Typography>
    </Box>
  );
}

export default ReviewSessions;
