import React, { useState } from 'react';
import {
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Button,
  Typography,
  Grid,
  ListItemText,
  Paper,
  List,
  ListItem,
  IconButton,
  Chip,
} from '@mui/material';
import { Add, Delete, ArrowUpward, ArrowDownward } from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { createSavedView, updateSavedView } from '../../services/api';

const viewSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  datasetId: z.string().optional(),
  isGlobal: z.boolean().optional(),
});

type ViewForm = z.infer<typeof viewSchema>;

interface SavedViewFormProps {
  datasets: any[];
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

export const SavedViewForm: React.FC<SavedViewFormProps> = ({
  datasets,
  initialData,
  onSuccess,
  onCancel,
}) => {
  const [selectedColumns, setSelectedColumns] = useState<string[]>(
    initialData?.selectedColumns || []
  );
  const [sortedColumns, setSortedColumns] = useState<Array<{column: string, direction: 'asc' | 'desc'}>>(
    initialData?.sortedColumns || []
  );
  const [selectedDataset, setSelectedDataset] = useState<string>(
    initialData?.datasetId || ''
  );

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ViewForm>({
    resolver: zodResolver(viewSchema),
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      datasetId: initialData?.datasetId || '',
      isGlobal: initialData?.isGlobal || false,
    },
  });

  const isGlobal = watch('isGlobal');

  const createMutation = useMutation({
    mutationFn: createSavedView,
    onSuccess,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => updateSavedView(id, data),
    onSuccess,
  });

  const availableColumns = selectedDataset && !isGlobal
    ? datasets.find(d => d.id === selectedDataset)?.columns || []
    : ['column1', 'column2', 'column3', 'column4']; // Generic columns for global views

  const onSubmit = (data: ViewForm) => {
    if (selectedColumns.length === 0) {
      alert('Please select at least one column');
      return;
    }

    const viewData = {
      ...data,
      selectedColumns,
      sortedColumns,
      datasetId: isGlobal ? undefined : data.datasetId,
    };

    if (initialData) {
      updateMutation.mutate({ id: initialData.id, data: viewData });
    } else {
      createMutation.mutate(viewData);
    }
  };

  const handleColumnToggle = (column: string) => {
    setSelectedColumns(prev =>
      prev.includes(column)
        ? prev.filter(c => c !== column)
        : [...prev, column]
    );

    // Remove from sorted columns if deselected
    if (selectedColumns.includes(column)) {
      setSortedColumns(prev => prev.filter(s => s.column !== column));
    }
  };

  const handleSortToggle = (column: string) => {
    setSortedColumns(prev => {
      const existing = prev.find(s => s.column === column);
      if (existing) {
        if (existing.direction === 'asc') {
          return prev.map(s => 
            s.column === column ? { ...s, direction: 'desc' as const } : s
          );
        } else {
          return prev.filter(s => s.column !== column);
        }
      } else {
        return [...prev, { column, direction: 'asc' as const }];
      }
    });
  };

  const removeSortColumn = (column: string) => {
    setSortedColumns(prev => prev.filter(s => s.column !== column));
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="View Name"
                fullWidth
                error={!!errors.name}
                helperText={errors.name?.message}
              />
            )}
          />
        </Grid>

        <Grid item xs={12}>
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Description (Optional)"
                fullWidth
                multiline
                rows={2}
              />
            )}
          />
        </Grid>

        <Grid item xs={12}>
          <Controller
            name="isGlobal"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Checkbox {...field} checked={field.value} />}
                label="Global View (works with any dataset)"
              />
            )}
          />
        </Grid>

        {!isGlobal && (
          <Grid item xs={12}>
            <Controller
              name="datasetId"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth>
                  <InputLabel>Dataset</InputLabel>
                  <Select
                    {...field}
                    label="Dataset"
                    onChange={(e) => {
                      field.onChange(e);
                      setSelectedDataset(e.target.value as string);
                      setSelectedColumns([]);
                      setSortedColumns([]);
                    }}
                  >
                    <MenuItem value="">None</MenuItem>
                    {datasets.map((dataset) => (
                      <MenuItem key={dataset.id} value={dataset.id}>
                        {dataset.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />
          </Grid>
        )}

        {(isGlobal || selectedDataset) && (
          <>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Available Columns
                </Typography>
                <List dense>
                  {availableColumns.map((column: string) => (
                    <ListItem key={column} dense>
                      <Checkbox
                        checked={selectedColumns.includes(column)}
                        onChange={() => handleColumnToggle(column)}
                      />
                      <ListItemText primary={column} />
                    </ListItem>
                  ))}
                </List>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>
                  Selected Columns ({selectedColumns.length})
                </Typography>
                <List dense>
                  {selectedColumns.map((column) => (
                    <ListItem key={column} dense>
                      <ListItemText primary={column} />
                      <Box display="flex" alignItems="center" gap={1}>
                        <IconButton
                          size="small"
                          color={sortedColumns.find(s => s.column === column) ? 'primary' : 'default'}
                          onClick={() => handleSortToggle(column)}
                        >
                          {sortedColumns.find(s => s.column === column)?.direction === 'desc' ? (
                            <ArrowDownward />
                          ) : (
                            <ArrowUpward />
                          )}
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleColumnToggle(column)}
                        >
                          <Delete />
                        </IconButton>
                      </Box>
                    </ListItem>
                  ))}
                </List>
              </Paper>
            </Grid>

            {sortedColumns.length > 0 && (
              <Grid item xs={12}>
                <Paper sx={{ p: 2 }}>
                  <Typography variant="h6" gutterBottom>
                    Sort Order
                  </Typography>
                  <Box display="flex" gap={1} flexWrap="wrap">
                    {sortedColumns.map((sort, index) => (
                      <Chip
                        key={sort.column}
                        label={`${index + 1}. ${sort.column} (${sort.direction.toUpperCase()})`}
                        onDelete={() => removeSortColumn(sort.column)}
                        color="primary"
                        variant="outlined"
                      />
                    ))}
                  </Box>
                </Paper>
              </Grid>
            )}
          </>
        )}

        <Grid item xs={12}>
          <Box display="flex" gap={2} justifyContent="flex-end">
            <Button variant="outlined" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {initialData ? 'Update View' : 'Create View'}
            </Button>
          </Box>
        </Grid>
      </Grid>
    </form>
  );
};