import React from 'react';
import { Container, Box, Grid, Paper, Typography } from '@mui/material';
import PdfUploader from './PdfUploader';

const Dashboard = () => {
  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h4" component="h1" gutterBottom>
                PDF Summarizer
              </Typography>
              <Typography variant="body1" paragraph>
                Upload your PDF files to get automatic summaries. The summarizer will extract the key points and provide you with a concise overview of the document.
              </Typography>
              <PdfUploader />
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default Dashboard; 