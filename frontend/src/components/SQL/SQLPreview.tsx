import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Paper,
  Divider,
  IconButton,
} from '@mui/material';
import { ContentCopy, Code } from '@mui/icons-material';

interface SQLPreviewProps {
  open: boolean;
  onClose: () => void;
  sqlData: any;
  viewName?: string;
}

export const SQLPreview: React.FC<SQLPreviewProps> = ({
  open,
  onClose,
  sqlData,
  viewName,
}) => {
  const handleCopySQL = () => {
    if (sqlData?.sql) {
      navigator.clipboard.writeText(sqlData.sql);
    }
  };

  const handleCopyFormatted = () => {
    if (sqlData?.formattedSql) {
      navigator.clipboard.writeText(sqlData.formattedSql);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center">
          <Code sx={{ mr: 1 }} />
          Generated SQL Query
          {viewName && (
            <Typography variant="subtitle2" color="textSecondary" sx={{ ml: 1 }}>
              ({viewName})
            </Typography>
          )}
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {sqlData ? (
          <Box>
            {/* Parameters Summary */}
            <Paper sx={{ p: 2, mb: 3, backgroundColor: 'grey.50' }}>
              <Typography variant="h6" gutterBottom>
                Query Parameters
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Selected Columns:</strong> {sqlData.parameters?.selectedColumns?.join(', ') || 'None'}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Sorted Columns:</strong>{' '}
                {sqlData.parameters?.sortedColumns?.map((sort: any) => 
                  `${sort.column} (${sort.direction.toUpperCase()})`
                ).join(', ') || 'None'}
              </Typography>
              <Typography variant="body2">
                <strong>Table:</strong> {sqlData.parameters?.tableName || 'dataset_rows'}
              </Typography>
            </Paper>

            <Divider sx={{ my: 2 }} />

            {/* Raw SQL */}
            <Box mb={3}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="h6">Raw SQL</Typography>
                <IconButton onClick={handleCopySQL} size="small" title="Copy Raw SQL">
                  <ContentCopy />
                </IconButton>
              </Box>
              <Paper sx={{ p: 2, backgroundColor: 'grey.900', color: 'white' }}>
                <Typography
                  component="pre"
                  variant="body2"
                  sx={{ 
                    fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                  }}
                >
                  {sqlData.sql}
                </Typography>
              </Paper>
            </Box>

            {/* Formatted SQL */}
            <Box>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="h6">Formatted SQL</Typography>
                <IconButton onClick={handleCopyFormatted} size="small" title="Copy Formatted SQL">
                  <ContentCopy />
                </IconButton>
              </Box>
              <Paper sx={{ p: 2, backgroundColor: 'grey.900', color: 'white' }}>
                <Typography
                  component="pre"
                  variant="body2"
                  sx={{ 
                    fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {sqlData.formattedSql}
                </Typography>
              </Paper>
            </Box>

            <Box mt={2}>
              <Typography variant="caption" color="textSecondary">
                Note: This query uses MySQL JSON_EXTRACT functions to access data stored in JSON format.
                Modify the table name and column references as needed for your specific database setup.
              </Typography>
            </Box>
          </Box>
        ) : (
          <Typography>Loading SQL query...</Typography>
        )}
      </DialogContent>
      
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};