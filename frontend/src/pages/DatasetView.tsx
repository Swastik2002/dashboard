import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Chip,
} from '@mui/material';
import { History, Visibility } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataTable } from '../components/DataTable/DataTable';
import { ColumnMappingForm } from '../components/Forms/ColumnMappingForm';
import { SummaryTable } from '../components/DataTable/SummaryTable';
import {
  getDatasetRows,
  updateDatasetRow,
  getAuditTrail,
  updateColumnMappings,
} from '../services/api';
import { format } from 'date-fns';

export const DatasetView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [auditDialogOpen, setAuditDialogOpen] = useState(false);
  const [auditRowId, setAuditRowId] = useState<string | null>(null);

  const {
    data: datasetData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['dataset-rows', id, page, pageSize, filters],
    queryFn: () => getDatasetRows(id!, page + 1, pageSize, filters),
    enabled: !!id,
  });

  const { data: auditData, isLoading: auditLoading } = useQuery({
    queryKey: ['audit-trail', auditRowId],
    queryFn: () => getAuditTrail(auditRowId!),
    enabled: !!auditRowId,
  });

  const updateRowMutation = useMutation({
    mutationFn: ({ rowId, updates }: { rowId: string; updates: Record<string, any> }) =>
      updateDatasetRow(id!, rowId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dataset-rows', id] });
    },
  });

  const updateMappingsMutation = useMutation({
    mutationFn: (mappings: Record<string, string>) => updateColumnMappings(id!, mappings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dataset-rows', id] });
    },
  });

  const handleRowUpdate = (rowId: string, updates: Record<string, any>) => {
    updateRowMutation.mutate({ rowId, updates });
  };

  const handleViewAudit = (rowId: string) => {
    setAuditRowId(rowId);
    setAuditDialogOpen(true);
  };

  const handleCloseAudit = () => {
    setAuditDialogOpen(false);
    setAuditRowId(null);
  };

  const handleMappingsUpdate = (mappings: Record<string, string>) => {
    updateMappingsMutation.mutate(mappings);
  };

  if (isLoading) {
    return <Typography>Loading dataset...</Typography>;
  }

  if (error || !datasetData) {
    return (
      <Alert severity="error">
        Failed to load dataset. Please check if the dataset exists.
      </Alert>
    );
  }

  const { dataset, rows, summary, total } = datasetData;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {dataset.name}
      </Typography>
      
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        {total} rows • {dataset.columns?.length || 0} columns • 
        Uploaded {format(new Date(dataset.createdAt), 'MMM dd, yyyy')}
      </Typography>

      <Grid container spacing={3}>
        {/* Column Mappings */}
        <Grid item xs={12} md={4}>
          <ColumnMappingForm
            columns={dataset.columns || []}
            currentMappings={dataset.columnMappings}
            onSubmit={handleMappingsUpdate}
            loading={updateMappingsMutation.isPending}
          />
        </Grid>

        {/* Summary Table */}
        {summary && (
          <Grid item xs={12} md={8}>
            <SummaryTable data={summary} />
          </Grid>
        )}

        {/* Main Data Table */}
        <Grid item xs={12}>
          <DataTable
            data={rows}
            columns={dataset.columns || []}
            columnMappings={dataset.columnMappings}
            onRowUpdate={handleRowUpdate}
            onViewAudit={handleViewAudit}
            loading={updateRowMutation.isPending}
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </Grid>
      </Grid>

      {/* Audit Trail Dialog */}
      <Dialog
        open={auditDialogOpen}
        onClose={handleCloseAudit}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center">
            <History sx={{ mr: 1 }} />
            Audit Trail
          </Box>
        </DialogTitle>
        <DialogContent>
          {auditLoading ? (
            <Typography>Loading audit trail...</Typography>
          ) : auditData && auditData.length > 0 ? (
            <List>
              {auditData.map((entry: any) => (
                <ListItem key={entry.id} divider>
                  <ListItemText
                    primary={
                      <Box>
                        <Chip
                          label={entry.changeType}
                          color="primary"
                          size="small"
                          sx={{ mr: 1 }}
                        />
                        <Typography component="span" variant="subtitle2">
                          {entry.fieldName}
                        </Typography>
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="body2" color="textSecondary">
                          Old: {entry.oldValue || '(empty)'}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          New: {entry.newValue || '(empty)'}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {format(new Date(entry.timestamp), 'MMM dd, yyyy HH:mm:ss')}
                        </Typography>
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          ) : (
            <Typography color="textSecondary">
              No audit trail entries found for this row.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAudit}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};