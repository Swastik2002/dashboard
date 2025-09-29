import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Box,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const mappingSchema = z.object({
  key: z.string().optional(),
  priority: z.string().optional(),
  remarks: z.string().optional(),
  date: z.string().optional(),
});

type MappingForm = z.infer<typeof mappingSchema>;

interface ColumnMappingFormProps {
  columns: string[];
  currentMappings?: Record<string, string> | null;
  onSubmit: (mappings: Record<string, string>) => void;
  loading?: boolean;
}

export const ColumnMappingForm: React.FC<ColumnMappingFormProps> = ({
  columns,
  currentMappings,
  onSubmit,
  loading = false,
}) => {
  const { control, handleSubmit, watch } = useForm<MappingForm>({
    resolver: zodResolver(mappingSchema),
    defaultValues: currentMappings || {
      key: '',
      priority: '',
      remarks: '',
      date: '',
    },
  });

  const watchedValues = watch();

  const handleFormSubmit = (data: MappingForm) => {
    const cleanedData = Object.entries(data)
      .filter(([_, value]) => value && value !== '')
      .reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {});
    
    onSubmit(cleanedData);
  };

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Column Mappings
        </Typography>
        <Typography variant="body2" color="textSecondary" gutterBottom>
          Map your CSV columns to specific data types for better analysis and summary generation.
        </Typography>

        <form onSubmit={handleSubmit(handleFormSubmit)}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
            <Controller
              name="key"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth>
                  <InputLabel>Key Column</InputLabel>
                  <Select {...field} label="Key Column">
                    <MenuItem value="">None</MenuItem>
                    {columns.map((column) => (
                      <MenuItem 
                        key={column} 
                        value={column}
                        disabled={Object.values(watchedValues).includes(column) && watchedValues.key !== column}
                      >
                        {column}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />

            <Controller
              name="priority"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth>
                  <InputLabel>Priority Column</InputLabel>
                  <Select {...field} label="Priority Column">
                    <MenuItem value="">None</MenuItem>
                    {columns.map((column) => (
                      <MenuItem 
                        key={column} 
                        value={column}
                        disabled={Object.values(watchedValues).includes(column) && watchedValues.priority !== column}
                      >
                        {column}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />

            <Controller
              name="remarks"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth>
                  <InputLabel>Remarks Column</InputLabel>
                  <Select {...field} label="Remarks Column">
                    <MenuItem value="">None</MenuItem>
                    {columns.map((column) => (
                      <MenuItem 
                        key={column} 
                        value={column}
                        disabled={Object.values(watchedValues).includes(column) && watchedValues.remarks !== column}
                      >
                        {column}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />

            <Controller
              name="date"
              control={control}
              render={({ field }) => (
                <FormControl fullWidth>
                  <InputLabel>Date Column</InputLabel>
                  <Select {...field} label="Date Column">
                    <MenuItem value="">None</MenuItem>
                    {columns.map((column) => (
                      <MenuItem 
                        key={column} 
                        value={column}
                        disabled={Object.values(watchedValues).includes(column) && watchedValues.date !== column}
                      >
                        {column}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            />

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{ mt: 2 }}
            >
              {loading ? 'Updating...' : 'Update Mappings'}
            </Button>
          </Box>
        </form>
      </CardContent>
    </Card>
  );
};