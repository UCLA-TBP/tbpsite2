import React, { useEffect, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { Box, Button, Container, Grid, Link, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadIcon from '@mui/icons-material/Download';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import YouTubeIcon from '@mui/icons-material/YouTube';
import VideocamIcon from '@mui/icons-material/Videocam';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import RateReviewIcon from '@mui/icons-material/RateReview';
import axios from 'axios';
import StatusChip from './StatusChip';
import {
  DEFAULT_HEADSHOT,
  MATERIALS,
  formatSessionDate,
  getSessionStatus,
  useNow,
  hostName,
} from './reviewSessionUtils';

function ReviewSessionDetail() {
  const { id } = useParams();
  const [session, setSession] = useState(null);
  const [error, setError] = useState(false);
  const now = useNow();

  useEffect(() => {
    axios
      .get(`/api/review-session/get/${id}`)
      .then((res) => setSession(res.data))
      .catch(() => setError(true));
  }, [id]);

  const backLink = (
    <Link
      component={RouterLink}
      to='/review-sessions'
      underline='hover'
      color='secondary'
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mt: 12 }}
    >
      <ArrowBackIcon fontSize='small' /> All review sessions
    </Link>
  );

  if (error) {
    return (
      <Container sx={{ pb: '100px' }}>
        {backLink}
        <Typography variant='p' mt={3}>
          This review session could not be found.
        </Typography>
      </Container>
    );
  }
  if (!session) {
    return (
      <Container sx={{ pb: '100px' }}>
        {backLink}
        <Typography variant='p' mt={3}>Loading...</Typography>
      </Container>
    );
  }

  // Before it starts: sign-up form. Once it starts (live) and after: feedback.
  const status = getSessionStatus(session, now);
  const showFeedback = status !== 'upcoming';
  const formUrl = showFeedback ? session.feedbackFormUrl : session.attendanceFormUrl;
  const showZoom = status !== 'past' && Boolean(session.zoomUrl);
  // The feedback form is optional: with nothing to show, skip the box.
  const showActionBox = status === 'upcoming' || Boolean(session.feedbackFormUrl) || showZoom;
  const availableMaterials = MATERIALS.filter((m) => session.materials?.[m.key]?.url);

  return (
    <Container sx={{ pb: '100px' }}>
      {backLink}

      <Grid container spacing={5} mt={0}>
        <Grid item xs={12} md={8}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Typography variant='h1'>{session.course}</Typography>
            <StatusChip status={status} size='medium' />
          </Box>
          <Typography variant='h2' color='secondary' mt={1}>
            {session.title}
          </Typography>
          <Typography variant='p' mt={2}>
            {formatSessionDate(session.startTime, session.endTime)}
          </Typography>

          {showActionBox && (
          <Box
            mt={4}
            sx={{
              border: '1px solid #333',
              borderRadius: '16px',
              bgcolor: 'black',
              p: { xs: 2.5, sm: 3 },
            }}
          >
            <Typography variant='h3' color='primary' sx={{ fontWeight: 'bold' }}>
              {status === 'past' ? 'How did it go?' : status === 'live' ? 'Happening now' : 'Planning to come?'}
            </Typography>
            <Typography variant='p' mt={1} mb={2.5}>
              {status === 'past'
                ? 'Let us know what you thought so we can make future review sessions even better.'
                : status === 'live'
                ? 'This session is happening now. Let us know what you think!'
                : 'Sign up so we know you are coming, and we will keep you posted.'}
            </Typography>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
              {formUrl ? (
                <Button
                  variant='contained'
                  color='secondary'
                  size='large'
                  href={formUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  startIcon={showFeedback ? <RateReviewIcon /> : <HowToRegIcon />}
                  endIcon={<OpenInNewIcon />}
                  // App.css forces all links gold with !important; href buttons are links.
                  sx={{ color: 'black !important', fontWeight: 'bold', fontSize: '1.05rem', px: 3, py: 1.25 }}
                >
                  {showFeedback ? 'Give Feedback' : 'Sign Up for This Review Session'}
                </Button>
              ) : (
                status === 'upcoming' && (
                  <Typography variant='p' sx={{ fontStyle: 'italic' }}>
                    The sign-up form will be posted closer to the session.
                  </Typography>
                )
              )}
              {showZoom && (
                <Button
                  variant='contained'
                  size='large'
                  href={session.zoomUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  startIcon={<VideocamIcon />}
                  sx={{
                    bgcolor: '#2D8CFF',
                    color: 'white !important',
                    fontWeight: 'bold',
                    fontSize: '1.05rem',
                    px: 3,
                    py: 1.25,
                    '&:hover': { bgcolor: '#1a73e8' },
                  }}
                >
                  Join Zoom
                </Button>
              )}
            </Box>
          </Box>
          )}
        </Grid>

        {session.host && (
          <Grid item xs={12} sm={6} md={4}>
            <Box sx={{ borderRadius: '20px', bgcolor: 'black' }} p={1}>
              <img
                src={session.host.headshot?.url || DEFAULT_HEADSHOT}
                alt={hostName(session.host)}
                style={{
                  width: '100%',
                  aspectRatio: '1/1',
                  objectFit: 'cover',
                  borderRadius: '12px',
                }}
              />
              <Box p={1}>
                <Typography variant='h6' color='secondary' sx={{ fontSize: '1rem' }}>
                  Hosted by
                </Typography>
                <Typography variant='h3' color='primary' sx={{ fontWeight: 'bold', fontSize: '1.5rem' }}>
                  {hostName(session.host)}
                </Typography>
              </Box>
            </Box>
          </Grid>
        )}
      </Grid>

      <Box mt={8}>
        <Typography variant='h2' mb={2}>
          Materials
        </Typography>
        {availableMaterials.length === 0 ? (
          <Typography variant='p'>No materials have been posted for this session yet.</Typography>
        ) : (
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {availableMaterials.map(({ key, label }) => (
              <Button
                key={key}
                variant='outlined'
                color='secondary'
                size='large'
                href={session.materials[key].url}
                target='_blank'
                rel='noopener noreferrer'
                startIcon={key === 'recording' ? <YouTubeIcon /> : <DownloadIcon />}
              >
                {key === 'recording' ? 'Watch Recording on YouTube' : `Download ${label}`}
              </Button>
            ))}
          </Box>
        )}
      </Box>
    </Container>
  );
}

export default ReviewSessionDetail;
