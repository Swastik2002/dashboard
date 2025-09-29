import React, { useState } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Box,
  Alert,
  Skeleton,
} from '@mui/material';
import { Visibility, Delete } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { FileUpload } from '../components/Upload/FileUpload';
import { getDatasets } from '../services/api';
import { format } from 'date-fns';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const { data: datasets, isLoading, error } = useQuery({
    queryKey: ['datasets'],
    queryFn: getDatasets,
  });

  const handleUploadComplete = (dataset: any) => {
    setUploadSuccess(`Dataset "${dataset.name}" uploaded successfully with ${dataset.rowCount} rows!`);
    setTimeout(() => setUploadSuccess(null), 5000);
  };

  const handleViewDataset = (datasetId: string) => {
    navigate(`/dataset/${datasetId}`);
  };

  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Typography variant="h4" gutterBottom>
          Smart Dashboard
        </Typography>
        <Typography variant="body1" color="textSecondary" paragraph>
          Upload CSV files, manage data with inline editing, create saved views, and generate SQL queries.
        </Typography>
      </Grid>

      {uploadSuccess && (
        <Grid item xs={12}>
          <Alert severity="success" onClose={() => setUploadSuccess(null)}>
            {uploadSuccess}
          </Alert>
        </Grid>
      )}

      <Grid item xs={12} md={6}>
        <FileUpload onUploadComplete={handleUploadComplete} />
      </Grid>

      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Uploaded Datasets
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Failed to load datasets
              </Alert>
            )}

            {isLoading ? (
              <Box>
                {[...Array(3)].map((_, index) => (
                  <Skeleton key={index} height={60} sx={{ mb: 1 }} />
                ))}
              </Box>
            ) : datasets && datasets.length > 0 ? (
              <List>
                {datasets.map((dataset: any) => (
                  <ListItem key={dataset.id} divider>
                    <ListItemText
                      primary={dataset.name}
                      secondary={
                        <Box>
                          <Typography variant="body2" component="div">
                            {dataset.rowCount} rows • {dataset.columns?.length || 0} columns
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            Uploaded {format(new Date(dataset.createdAt), 'MMM dd, yyyy')}
                          </Typography>
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        color="primary"
                        onClick={() => handleViewDataset(dataset.id)}
                      >
                        <Visibility />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            ) : (
              <Typography color="textSecondary">
                No datasets uploaded yet. Upload a CSV file to get started.
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Features
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center" p={2}>
                  <Typography variant="h6" color="primary">
                    CSV Upload
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Upload and parse CSV/TXT files with automatic column detection
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center" p={2}>
                  <Typography variant="h6" color="primary">
                    Inline Editing
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Edit data directly in the table with automatic saving
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center" p={2}>
                  <Typography variant="h6" color="primary">
                    Saved Views
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Create and manage custom column views with sorting
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box textAlign="center" p={2}>
                  <Typography variant="h6" color="primary">
                    Audit Trail
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Complete history of all data modifications
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};