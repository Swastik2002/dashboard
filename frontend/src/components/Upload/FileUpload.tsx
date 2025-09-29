import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
  Alert,
  TextField,
} from '@mui/material';
import { CloudUpload } from '@mui/icons-material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { uploadFile } from '../../services/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

const uploadSchema = z.object({
  name: z.string().min(1, 'Dataset name is required'),
});

type UploadForm = z.infer<typeof uploadSchema>;

interface FileUploadProps {
  onUploadComplete?: (dataset: any) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onUploadComplete }) => {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UploadForm>({
    resolver: zodResolver(uploadSchema),
  });

  const uploadMutation = useMutation({
    mutationFn: ({ file, name }: { file: File; name: string }) => uploadFile(file, name),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['datasets'] });
      onUploadComplete?.(data);
      setUploadedFile(null);
      reset();
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setUploadedFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'text/plain': ['.txt'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const onSubmit = (data: UploadForm) => {
    if (!uploadedFile) return;
    uploadMutation.mutate({ file: uploadedFile, name: data.name });
  };

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Upload CSV/TXT File
        </Typography>

        {uploadMutation.error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {uploadMutation.error.message || 'Failed to upload file'}
          </Alert>
        )}

        <Box
          {...getRootProps()}
          sx={{
            border: '2px dashed',
            borderColor: isDragActive ? 'primary.main' : 'grey.300',
            borderRadius: 2,
            p: 4,
            mb: 3,
            textAlign: 'center',
            cursor: 'pointer',
            backgroundColor: isDragActive ? 'action.hover' : 'transparent',
            transition: 'all 0.2s ease',
            '&:hover': {
              borderColor: 'primary.main',
              backgroundColor: 'action.hover',
            },
          }}
        >
          <input {...getInputProps()} />
          <CloudUpload sx={{ fontSize: 48, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" color="textSecondary" gutterBottom>
            {isDragActive
              ? 'Drop the file here...'
              : 'Drag & drop a CSV or TXT file here, or click to select'}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Maximum file size: 10MB
          </Typography>
        </Box>

        {uploadedFile && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" gutterBottom>
              Selected File:
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {uploadedFile.name} ({Math.round(uploadedFile.size / 1024)} KB)
            </Typography>
          </Box>
        )}

        <form onSubmit={handleSubmit(onSubmit)}>
          <TextField
            {...register('name')}
            label="Dataset Name"
            fullWidth
            margin="normal"
            error={!!errors.name}
            helperText={errors.name?.message}
            disabled={uploadMutation.isPending}
          />

          {uploadMutation.isPending && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Uploading and processing file...
              </Typography>
              <LinearProgress />
            </Box>
          )}

          <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
            <Button
              type="submit"
              variant="contained"
              disabled={!uploadedFile || uploadMutation.isPending}
              startIcon={<CloudUpload />}
            >
              Upload Dataset
            </Button>
            
            <Button
              variant="outlined"
              onClick={() => {
                setUploadedFile(null);
                reset();
              }}
              disabled={uploadMutation.isPending}
            >
              Clear
            </Button>
          </Box>
        </form>
      </CardContent>
    </Card>
  );
};