import React from 'react';
import { Box, Chip, keyframes } from '@mui/material';

const pulse = keyframes`
  0% { opacity: 1; }
  50% { opacity: 0.3; }
  100% { opacity: 1; }
`;

// Shows a red "LIVE" badge for live sessions and a quiet "Upcoming" tag for
// sessions that haven't happened yet. Past sessions get no badge.
function StatusChip({ status, size = 'small' }) {
  if (status === 'live') {
    return (
      <Chip
        size={size}
        label='LIVE'
        icon={
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: 'white',
              animation: `${pulse} 1.5s ease-in-out infinite`,
              ml: '8px !important',
            }}
          />
        }
        sx={{ bgcolor: '#d32f2f', color: 'white', fontWeight: 'bold', letterSpacing: 1 }}
      />
    );
  }
  if (status === 'upcoming') {
    return (
      <Chip
        size={size}
        label='Upcoming'
        variant='outlined'
        sx={{ color: 'secondary.main', borderColor: 'secondary.main' }}
      />
    );
  }
  return null;
}

export default StatusChip;
