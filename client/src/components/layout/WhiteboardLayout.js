import React, { useState, useRef, useCallback } from 'react';
import { Box, Paper, IconButton, Tooltip, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import PDFSummarizer from '../PDF/PDFSummarizer';
import MiroBoard from '../Whiteboard/MiroBoard';

const LayoutContainer = styled(Box)({
  display: 'flex',
  height: 'calc(100vh - 64px)', // Account for header height
  width: '100%',
  overflow: 'hidden',
  marginTop: '64px', // Add margin to account for fixed header
  position: 'relative',
});

const Sidebar = styled(Paper)(({ theme, open }) => ({
  width: open ? '400px' : '0',
  height: '100%',
  overflow: 'auto',
  borderLeft: '1px solid #e0e0e0',
  backgroundColor: '#fafafa',
  position: 'fixed', // Make sidebar fixed
  right: 0,
  top: '64px', // Account for header
  transition: 'width 0.3s ease-in-out',
  zIndex: 1000,
  padding: open ? theme.spacing(2) : 0,
}));

const MainContent = styled(Box)(({ theme, open }) => ({
  flex: 1,
  height: '100%',
  overflow: 'hidden',
  marginRight: open ? '400px' : '0',
  transition: 'margin-right 0.3s ease-in-out',
}));

const ToggleButton = styled(IconButton)({
  position: 'fixed',
  right: '0',
  top: '50%',
  transform: 'translateY(-50%)',
  backgroundColor: 'white',
  borderRadius: '4px 0 0 4px',
  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  zIndex: 1001,
  '&:hover': {
    backgroundColor: '#f5f5f5',
  },
});

const SummaryContainer = styled(Box)(({ isDragging, isDraggingOverCanvas }) => ({
  position: 'absolute',
  top: '20px',
  right: '20px',
  width: '300px',
  maxHeight: '400px',
  overflow: 'auto',
  backgroundColor: isDragging 
    ? isDraggingOverCanvas 
      ? 'rgba(220, 240, 255, 0.95)' 
      : 'rgba(220, 240, 255, 0.9)' 
    : 'rgba(255, 255, 255, 0.9)',
  backdropFilter: 'blur(4px)',
  borderRadius: '8px',
  boxShadow: isDragging 
    ? isDraggingOverCanvas 
      ? '0 8px 16px rgba(0,100,255,0.4), 0 0 0 2px rgba(0,100,255,0.5)' 
      : '0 8px 16px rgba(0,100,255,0.2)' 
    : '0 4px 8px rgba(0,0,0,0.1)',
  border: isDragging 
    ? isDraggingOverCanvas 
      ? '1px solid rgba(0, 100, 255, 0.5)' 
      : '1px solid rgba(0, 100, 255, 0.3)' 
    : '1px solid rgba(0, 0, 0, 0.1)',
  zIndex: 10,
  padding: '16px',
  transition: isDragging ? 'none' : 'all 0.3s ease-in-out',
  opacity: isDragging ? 1 : 0.8,
  cursor: isDragging ? 'grabbing' : 'grab',
  transform: isDragging && isDraggingOverCanvas ? 'scale(1.03)' : 'scale(1)',
  '&:hover': {
    opacity: 1,
    boxShadow: '0 6px 12px rgba(0,0,0,0.15)',
  },
}));

const DragHandle = styled(Box)({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '8px',
  cursor: 'grab',
  '&:active': {
    cursor: 'grabbing',
  }
});

const WhiteboardLayout = ({ roomId }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [summary, setSummary] = useState('');
  const boardRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const summaryRef = useRef(null);
  const [isDraggingOverCanvas, setIsDraggingOverCanvas] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const handleSummaryGenerated = (newSummary) => {
    setSummary(newSummary);
  };

  // Check if element is over canvas
  const checkIfOverCanvas = useCallback((clientX, clientY) => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const canvasRect = canvas.getBoundingClientRect();
      const isOver = (
        clientX >= canvasRect.left && 
        clientX <= canvasRect.right && 
        clientY >= canvasRect.top && 
        clientY <= canvasRect.bottom
      );
      
      // If over canvas, update the canvas style to provide visual feedback
      canvas.style.boxShadow = isOver ? 'inset 0 0 0 3px rgba(0, 100, 255, 0.5)' : '';
      
      return isOver;
    }
    return false;
  }, []);

  // Drag handlers
  const handleDragStart = (e) => {
    if (e.button !== undefined && e.button !== 0) return; // Only left mouse button
    
    // Prevent default behavior to enable drag
    e.preventDefault();
    e.stopPropagation();
    
    setIsDragging(true);
    
    // Store initial mouse position
    setDragPosition({
      x: e.clientX,
      y: e.clientY
    });
    
    // Add event listeners for drag and drop
    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
  };

  // Touch event handlers
  const handleTouchStart = (e) => {
    e.preventDefault(); // Prevent default behavior
    setIsDragging(true);
    
    // Get touch position
    const touch = e.touches[0];
    setDragPosition({
      x: touch.clientX,
      y: touch.clientY
    });
    
    // Add touch event listeners
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd, { passive: false });
  };

  const handleDragMove = useCallback((e) => {
    if (isDragging && summaryRef.current) {
      const dx = e.clientX - dragPosition.x;
      const dy = e.clientY - dragPosition.y;
      
      // Update position
      summaryRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
      
      // Check if over canvas and update state
      const isOverCanvas = checkIfOverCanvas(e.clientX, e.clientY);
      setIsDraggingOverCanvas(isOverCanvas);
    }
  }, [isDragging, dragPosition, checkIfOverCanvas]);

  const handleDragEnd = useCallback((e) => {
    setIsDragging(false);
    setIsDraggingOverCanvas(false);
    
    // Remove visual cue
    const canvas = document.querySelector('canvas');
    if (canvas) {
      canvas.style.boxShadow = '';
    }
    
    // Calculate drop position
    if (summaryRef.current) {
      // Reset transform for the next drag
      summaryRef.current.style.transform = '';
      
      // Check if dropped on canvas
      if (checkIfOverCanvas(e.clientX, e.clientY)) {
        // Calculate position relative to canvas
        const canvasRect = canvas.getBoundingClientRect();
        const x = e.clientX - canvasRect.left;
        const y = e.clientY - canvasRect.top;
        
        // Log for testing - will implement actual note creation
        console.log('Summary dropped on canvas at:', { x, y });
        console.log('Summary content:', summary);
        
        // TODO: Implement actual note creation on the canvas
        // For now, this is just a placeholder
        alert(`Summary dropped on whiteboard! Position: (${x.toFixed(0)}, ${y.toFixed(0)})`);
      }
    }
    
    // Remove event listeners
    document.removeEventListener('mousemove', handleDragMove);
    document.removeEventListener('mouseup', handleDragEnd);
  }, [isDragging, summary, handleDragMove, checkIfOverCanvas]);

  const handleTouchMove = useCallback((e) => {
    e.preventDefault(); // Prevent scrolling
    if (isDragging && summaryRef.current) {
      const touch = e.touches[0];
      const dx = touch.clientX - dragPosition.x;
      const dy = touch.clientY - dragPosition.y;
      
      // Update position
      summaryRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
      
      // Check if over canvas and update state
      const isOverCanvas = checkIfOverCanvas(touch.clientX, touch.clientY);
      setIsDraggingOverCanvas(isOverCanvas);
    }
  }, [isDragging, dragPosition, checkIfOverCanvas]);

  const handleTouchEnd = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    setIsDraggingOverCanvas(false);
    
    // Remove visual cue
    const canvas = document.querySelector('canvas');
    if (canvas) {
      canvas.style.boxShadow = '';
    }
    
    // Reset transform
    if (summaryRef.current) {
      summaryRef.current.style.transform = '';
      
      if (canvas && e.changedTouches && e.changedTouches[0]) {
        const touch = e.changedTouches[0];
        
        // Check if dropped on canvas
        if (checkIfOverCanvas(touch.clientX, touch.clientY)) {
          // Calculate position relative to canvas
          const canvasRect = canvas.getBoundingClientRect();
          const x = touch.clientX - canvasRect.left;
          const y = touch.clientY - canvasRect.top;
          
          console.log('Summary dropped on canvas at:', { x, y });
          console.log('Summary content:', summary);
          
          // TODO: Implement actual note creation on the canvas
          alert(`Summary dropped on whiteboard! Position: (${x.toFixed(0)}, ${y.toFixed(0)})`);
        }
      }
    }
    
    // Remove event listeners
    document.removeEventListener('touchmove', handleTouchMove);
    document.removeEventListener('touchend', handleTouchEnd);
  }, [isDragging, summary, handleTouchMove, checkIfOverCanvas]);

  return (
    <LayoutContainer>
      <MainContent open={isSidebarOpen}>
        <MiroBoard 
          ref={boardRef}
          roomId={roomId}
        />
        
        {summary && (
          <SummaryContainer 
            ref={summaryRef}
            isDragging={isDragging}
            isDraggingOverCanvas={isDraggingOverCanvas}
            onMouseDown={handleDragStart}
            onTouchStart={handleTouchStart}
          >
            <DragHandle>
              <Typography variant="subtitle2">
                Summary
            </Typography>
              <Tooltip title="Drag to whiteboard">
                <Box 
                  sx={{ 
                    display: 'flex', 
                    alignItems: 'center',
                    backgroundColor: '#f0f0f0',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: '#555',
                    '&:hover': {
                      backgroundColor: '#e0e0e0'
                    }
                  }}
                >
                  <DragIndicatorIcon fontSize="small" sx={{ mr: 0.5 }} />
                  Drag to board
                </Box>
              </Tooltip>
            </DragHandle>
            <Typography variant="body2" sx={{ 
              fontSize: '0.85rem', 
              fontFamily: 'monospace',
              whiteSpace: 'pre-wrap',
              maxHeight: 300,
              overflow: 'auto',
              backgroundColor: '#f9f9f9',
              borderRadius: '4px',
              padding: '8px',
              marginTop: '8px'
            }}>
              {summary}
            </Typography>
          </SummaryContainer>
        )}
      </MainContent>
      
      <Tooltip title={isSidebarOpen ? "Close PDF Summarizer" : "Open PDF Summarizer"}>
        <ToggleButton onClick={toggleSidebar}>
          {isSidebarOpen ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </ToggleButton>
      </Tooltip>
      
      <Sidebar open={isSidebarOpen}>
        {isSidebarOpen && (
          <PDFSummarizer 
            onSummaryGenerated={handleSummaryGenerated}
          />
        )}
      </Sidebar>
    </LayoutContainer>
  );
};

export default WhiteboardLayout; 