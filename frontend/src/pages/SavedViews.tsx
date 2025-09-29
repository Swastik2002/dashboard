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
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Alert,
  Fab,
} from '@mui/material';
import { Delete, Edit, Add, Code, Visibility } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SavedViewForm } from '../components/Forms/SavedViewForm';
import { SQLPreview } from '../components/SQL/SQLPreview';
import { getSavedViews, deleteSavedView, generateSQL, getDatasets } from '../services/api';
import { format } from 'date-fns';

export const SavedViews: React.FC = () => {
  const queryClient = useQueryClient();
  
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingView, setEditingView] = useState<any>(null);
  const [sqlPreviewOpen, setSqlPreviewOpen] = useState(false);
  const [selectedView, setSelectedView] = useState<any>(null);
  const [sqlData, setSqlData] = useState<any>(null);

  const { data: views, isLoading, error } = useQuery({
    queryKey: ['saved-views'],
    queryFn: () => getSavedViews(),
  });

  const { data: datasets } = useQuery({
    queryKey: ['datasets'],
    queryFn: getDatasets,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSavedView,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-views'] });
    },
  });

  const sqlMutation = useMutation({
    mutationFn: generateSQL,
    onSuccess: (data) => {
      setSqlData(data);
      setSqlPreviewOpen(true);
    },
  });

  const handleDelete = (viewId: string) => {
    if (window.confirm('Are you sure you want to delete this saved view?')) {
      deleteMutation.mutate(viewId);
    }
  };

  const handleEdit = (view: any) => {
    setEditingView(view);
    setCreateDialogOpen(true);
  };

  const handleGenerateSQL = (view: any) => {
    setSelectedView(view);
    sqlMutation.mutate({
      selectedColumns: view.selectedColumns,
      sortedColumns: view.sortedColumns,
      filters: view.filters,
    });
  };

  const handleCloseDialog = () => {
    setCreateDialogOpen(false);
    setEditingView(null);
  };

  const handleFormSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['saved-views'] });
    handleCloseDialog();
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Saved Views</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialogOpen(true)}
        >
          Create View
        </Button>
      </Box>

      <Typography variant="body1" color="textSecondary" paragraph>
        Create, manage, and apply custom column views with sorting and filtering options.
        Generate SQL queries based on your view configurations.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Failed to load saved views
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                All Saved Views
              </Typography>

              {isLoading ? (
                <Typography>Loading saved views...</Typography>
              ) : views && views.length > 0 ? (
                <List>
                  {views.map((view: any) => (
                    <ListItem key={view.id} divider>
                      <ListItemText
                        primary={view.name}
                        secondary={
                          <Box>
                            <Typography variant="body2" component="div">
                              {view.selectedColumns.length} columns selected
                              {view.sortedColumns.length > 0 && 
                                ` • ${view.sortedColumns.length} sorted`}
                              {view.isGlobal && ' • Global'}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              Created {format(new Date(view.createdAt), 'MMM dd, yyyy')}
                            </Typography>
                            {view.description && (
                              <Typography variant="body2" color="textSecondary">
                                {view.description}
                              </Typography>
                            )}
                          </Box>
                        }
                      />
                      <ListItemSecondaryAction>
                        <Box display="flex" gap={1}>
                          <IconButton
                            size="small"
                            color="info"
                            onClick={() => handleGenerateSQL(view)}
                            title="Generate SQL"
                          >
                            <Code />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleEdit(view)}
                            title="Edit View"
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(view.id)}
                            title="Delete View"
                          >
                            <Delete />
                          </IconButton>
                        </Box>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography color="textSecondary">
                  No saved views yet. Create your first view to get started.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Create/Edit View Dialog */}
      <Dialog
        open={createDialogOpen}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingView ? 'Edit Saved View' : 'Create New Saved View'}
        </DialogTitle>
        <DialogContent>
          <SavedViewForm
            datasets={datasets || []}
            initialData={editingView}
            onSuccess={handleFormSuccess}
            onCancel={handleCloseDialog}
          />
        </DialogContent>
      </Dialog>

      {/* SQL Preview Dialog */}
      <SQLPreview
        open={sqlPreviewOpen}
        onClose={() => setSqlPreviewOpen(false)}
        sqlData={sqlData}
        viewName={selectedView?.name}
      />
    </Box>
  );
};