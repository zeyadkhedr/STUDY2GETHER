import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import SummarizeIcon from '@mui/icons-material/Summarize';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';

const UploadContainer = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  textAlign: 'center',
  backgroundColor: theme.palette.background.paper,
  borderRadius: theme.shape.borderRadius,
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  border: `2px dashed ${theme.palette.divider}`,
  '&:hover': {
    borderColor: theme.palette.primary.main,
    backgroundColor: theme.palette.action.hover,
  },
}));

const HiddenInput = styled('input')({
  display: 'none',
});

const PDFContainer = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  margin: theme.spacing(2),
  backgroundColor: 'rgba(255, 255, 255, 0.9)',
  borderRadius: theme.shape.borderRadius,
  boxShadow: theme.shadows[2],
}));

const UploadButton = styled(Button)(({ theme }) => ({
  margin: theme.spacing(2),
  padding: theme.spacing(1, 3),
}));

const DraggableSummary = styled(Paper)(({ theme }) => ({
  position: 'relative',
  padding: theme.spacing(2),
  backgroundColor: '#f5f5f5',
  cursor: 'move',
  '&:hover': {
    boxShadow: theme.shadows[3],
  },
}));

const DragHandle = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: theme.spacing(1),
  cursor: 'move',
}));

const PDFSummarizer = ({ onSummaryGenerated }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile?.type === 'application/pdf') {
      setFile(droppedFile);
      setError('');
    } else {
      setError('Please upload a PDF file');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError('');
    } else {
      setError('Please select a valid PDF file');
    }
  };

  const handleSummarize = async () => {
    if (!file) {
      setError('Please select a PDF file first');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:3002/api/pdf/summarize', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to summarize PDF');
      }

      const data = await response.json();
      
      // Check if the response contains an API key instruction message
      const isApiKeyMissing = data.summary.includes('[API KEY REQUIRED]');
      
      if (isApiKeyMissing) {
        // Extract the instructions from the message
        const instructions = data.summary.replace('[API KEY REQUIRED]', '').trim();
        setError(`API key is required for PDF summarization. ${instructions}`);
        setSummary('');
      } else {
      setSummary(data.summary);
      if (onSummaryGenerated) {
        onSummaryGenerated(data.summary);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setSummary('');
    setError('');
  };

  // Function to handle drag start for the summary
  const handleDragStart = (event) => {
    // Set the data being dragged - this is what will be transferred to the drop target
    event.dataTransfer.setData("text/plain", summary);
    
    // Set the drag image (optional)
    const dragElement = event.currentTarget;
    event.dataTransfer.setDragImage(dragElement, 20, 20);
    
    // Set the drag effect
    event.dataTransfer.effectAllowed = 'copy';
    
    // Add custom data to identify this as a PDF summary
    event.dataTransfer.setData("application/pdf-summary", JSON.stringify({
      type: 'pdf-summary',
      content: summary,
      fileName: file ? file.name : 'PDF Summary',
      timestamp: new Date().toISOString()
    }));
  };

  return (
    <PDFContainer>
      <Typography variant="h6" gutterBottom>
        PDF Summarizer
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}
           onDrop={handleDrop}
           onDragOver={handleDragOver}>
        <input
          accept=".pdf"
          style={{ display: 'none' }}
          id="pdf-upload"
          type="file"
          onChange={handleFileChange}
        />
        <label htmlFor="pdf-upload">
          <UploadButton
            variant="contained"
            component="span"
            startIcon={<CloudUploadIcon />}
          >
            Upload PDF
          </UploadButton>
        </label>

        {file && (
          <Typography variant="body2">
            Selected file: {file.name}
          </Typography>
        )}

        <Button
          variant="contained"
          color="primary"
          onClick={handleSummarize}
          disabled={!file || loading}
          startIcon={loading ? <CircularProgress size={20} /> : <SummarizeIcon />}
        >
          {loading ? 'Summarizing...' : 'Summarize'}
        </Button>

        {error && (
          <Alert severity="error" sx={{ width: '100%' }}>
            {error}
          </Alert>
        )}

        {summary && (
          <Box sx={{ width: '100%', mt: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Summary:
            </Typography>
            <DraggableSummary
              draggable
              onDragStart={handleDragStart}
            >
              <DragHandle>
                <Typography variant="subtitle2" color="primary">
                  Drag to add to whiteboard
                </Typography>
                <DragIndicatorIcon color="action" />
              </DragHandle>
              <Typography variant="body1">
                {summary}
              </Typography>
            </DraggableSummary>
            <Box sx={{ mt: 1, textAlign: 'right' }}>
              <Tooltip title="Clear summary">
                <IconButton onClick={handleClear} size="small">
                  <DeleteIcon />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        )}
      </Box>
    </PDFContainer>
  );
};

export default PDFSummarizer; 