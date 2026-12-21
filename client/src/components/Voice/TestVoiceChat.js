import React from 'react';
import { Container, Paper, Typography } from '@mui/material';
import VoiceChat from './VoiceChat';

const TestVoiceChat = () => {
  return (
    <Container maxWidth="sm">
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h5" gutterBottom>
          Voice Chat Test
        </Typography>
        <Typography variant="body1" paragraph>
          Click the connect button to start the voice chat. You can test with multiple browser windows.
        </Typography>
        <VoiceChat />
      </Paper>
    </Container>
  );
};

export default TestVoiceChat; 