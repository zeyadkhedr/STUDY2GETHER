import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Box,
  Alert
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';

const TokenManagement = () => {
  const [tokens, setTokens] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedToken, setSelectedToken] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    expiresAt: null
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchTokens();
  }, []);

  const fetchTokens = async () => {
    try {
      const response = await fetch('/api/admin/tokens', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setTokens(data);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to fetch tokens');
    }
  };

  const handleOpenDialog = (token = null) => {
    if (token) {
      setSelectedToken(token);
      setFormData({
        name: token.name,
        description: token.description,
        expiresAt: token.expiresAt ? new Date(token.expiresAt) : null
      });
    } else {
      setSelectedToken(null);
      setFormData({
        name: '',
        description: '',
        expiresAt: null
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedToken(null);
    setFormData({
      name: '',
      description: '',
      expiresAt: null
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = selectedToken 
        ? `/api/admin/tokens/${selectedToken._id}`
        : '/api/admin/tokens';
      
      const response = await fetch(url, {
        method: selectedToken ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      if (response.ok) {
        setSuccess(selectedToken ? 'Token updated successfully' : 'Token created successfully');
        fetchTokens();
        handleCloseDialog();
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Failed to save token');
    }
  };

  const handleDelete = async (tokenId) => {
    if (window.confirm('Are you sure you want to delete this token?')) {
      try {
        const response = await fetch(`/api/admin/tokens/${tokenId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });

        if (response.ok) {
          setSuccess('Token deleted successfully');
          fetchTokens();
        } else {
          const data = await response.json();
          setError(data.message);
        }
      } catch (err) {
        setError('Failed to delete token');
      }
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h5">Admin Token Management</Typography>
          <Button
            variant="contained"
            color="primary"
            onClick={() => handleOpenDialog()}
          >
            Create New Token
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Token</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Created At</TableCell>
                <TableCell>Expires At</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tokens.map((token) => (
                <TableRow key={token._id}>
                  <TableCell>{token.name}</TableCell>
                  <TableCell>{token.token}</TableCell>
                  <TableCell>{token.description}</TableCell>
                  <TableCell>{new Date(token.createdAt).toLocaleString()}</TableCell>
                  <TableCell>
                    {token.expiresAt ? new Date(token.expiresAt).toLocaleString() : 'Never'}
                  </TableCell>
                  <TableCell>
                    {token.isActive ? 'Active' : 'Inactive'}
                  </TableCell>
                  <TableCell>
                    <IconButton onClick={() => handleOpenDialog(token)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton onClick={() => handleDelete(token._id)}>
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            {selectedToken ? 'Edit Token' : 'Create New Token'}
          </DialogTitle>
          <form onSubmit={handleSubmit}>
            <DialogContent>
              <TextField
                fullWidth
                label="Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                margin="normal"
                required
              />
              <TextField
                fullWidth
                label="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                margin="normal"
                multiline
                rows={3}
              />
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DateTimePicker
                  label="Expiration Date"
                  value={formData.expiresAt}
                  onChange={(newValue) => setFormData({ ...formData, expiresAt: newValue })}
                  renderInput={(params) => <TextField {...params} fullWidth margin="normal" />}
                />
              </LocalizationProvider>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseDialog}>Cancel</Button>
              <Button type="submit" variant="contained" color="primary">
                {selectedToken ? 'Update' : 'Create'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Paper>
    </Container>
  );
};

export default TokenManagement; 