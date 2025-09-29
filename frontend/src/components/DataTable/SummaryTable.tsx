import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';

interface SummaryData {
  sno: number;
  key: string;
  p0: number;
  p1: number;
  total: number;
}

interface SummaryTableProps {
  data: SummaryData[];
}

export const SummaryTable: React.FC<SummaryTableProps> = ({ data }) => {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Summary by Key & Priority
        </Typography>
        
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>S.No</strong></TableCell>
                <TableCell><strong>Key</strong></TableCell>
                <TableCell align="right"><strong>P0</strong></TableCell>
                <TableCell align="right"><strong>P1</strong></TableCell>
                <TableCell align="right"><strong>Total</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((row) => (
                <TableRow key={row.sno} hover>
                  <TableCell>{row.sno}</TableCell>
                  <TableCell>{row.key}</TableCell>
                  <TableCell align="right">{row.p0}</TableCell>
                  <TableCell align="right">{row.p1}</TableCell>
                  <TableCell align="right"><strong>{row.total}</strong></TableCell>
                </TableRow>
              ))}
              {data.length > 1 && (
                <TableRow sx={{ backgroundColor: 'action.hover' }}>
                  <TableCell colSpan={2}><strong>Totals</strong></TableCell>
                  <TableCell align="right">
                    <strong>{data.reduce((sum, row) => sum + row.p0, 0)}</strong>
                  </TableCell>
                  <TableCell align="right">
                    <strong>{data.reduce((sum, row) => sum + row.p1, 0)}</strong>
                  </TableCell>
                  <TableCell align="right">
                    <strong>{data.reduce((sum, row) => sum + row.total, 0)}</strong>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
};