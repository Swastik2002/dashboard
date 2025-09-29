import React, { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  ColumnDef,
  SortingState,
  ColumnFiltersState,
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  Box,
  Typography,
  IconButton,
  TablePagination,
  Chip,
} from '@mui/material';
import { Edit, History, Save, Cancel } from '@mui/icons-material';
import { format } from 'date-fns';

interface DataTableProps {
  data: any[];
  columns: string[];
  columnMappings?: Record<string, string> | null | undefined;
  onRowUpdate?: (rowId: string, updates: Record<string, any>) => void;
  onViewAudit?: (rowId: string) => void;
  loading?: boolean;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

/** Case-insensitive, null-safe field getter */
function getField(obj: any, ...names: string[]) {
  if (!obj || typeof obj !== 'object') return '';
  // direct first
  for (const n of names) {
    if (Object.prototype.hasOwnProperty.call(obj, n)) {
      const v = obj[n];
      return v ?? '';
    }
  }
  // case-insensitive fallback
  const lower: Record<string, any> = {};
  for (const k of Object.keys(obj)) lower[k.toLowerCase()] = obj[k];
  for (const n of names) {
    const v = lower[n.toLowerCase()];
    if (v !== undefined && v !== null) return v;
  }
  return '';
}

/** Safely get the record payload (row.data or row itself) */
function getRecordFromRow(rowAny: any) {
  if (!rowAny) return {};
  const maybeData = (rowAny as any).data;
  return maybeData && typeof maybeData === 'object' ? maybeData : rowAny;
}

export const DataTable: React.FC<DataTableProps> = ({
  data,
  columns,
  columnMappings: columnMappingsProp,
  onRowUpdate,
  onViewAudit,
  loading = false,
  page = 0,
  pageSize = 50,
  total = 0,
  onPageChange,
  onPageSizeChange,
}) => {
  // ensure mappings is an object (never null)
  const columnMappings = columnMappingsProp ?? {};

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [editingRow, setEditingRow] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, any>>({});

  const tableColumns = useMemo<ColumnDef<any>[]>(() => {
    const baseColumns: ColumnDef<any>[] = columns.map((column) => ({
      id: column,
      header: column,
      accessorFn: (rowAny: any) => {
        // never touch row.data directly
        const rec = getRecordFromRow(rowAny);
        // return the column (case-insensitive)
        return getField(rec, column);
      },
      cell: ({ row, getValue }: any) => {
        const value = getValue();
        const isEditing = editingRow === row.original.id;
        const isRemarks = columnMappings?.remarks === column;
        const isDate = columnMappings?.date === column;

        if (isEditing && (isRemarks || isDate)) {
          if (isDate) {
            return (
              <TextField
                type="date"
                size="small"
                value={editValues[column] ?? value ?? ''}
                onChange={(e) =>
                  setEditValues((prev) => ({ ...prev, [column]: e.target.value }))
                }
                InputLabelProps={{ shrink: true }}
              />
            );
          }

          if (isRemarks) {
            return (
              <TextField
                size="small"
                multiline
                maxRows={3}
                value={editValues[column] ?? value ?? ''}
                onChange={(e) =>
                  setEditValues((prev) => ({ ...prev, [column]: e.target.value }))
                }
                placeholder="Enter remarks..."
              />
            );
          }
        }

        if (isDate && value) {
          try {
            return format(new Date(value), 'MMM dd, yyyy');
          } catch {
            return value;
          }
        }

        return value ?? '';
      },
    }));

    // "Remark Exists" badge column
    if (columnMappings?.remarks) {
      baseColumns.push({
        id: 'remarkExists',
        header: 'Remark Exists',
        accessorFn: (rowAny: any) => {
          const rec = getRecordFromRow(rowAny);
          // read remarks case-insensitively
          return getField(rec, columnMappings.remarks, 'remarks', 'Remarks');
        },
        cell: ({ getValue }: any) => {
          const value = getValue();
          const exists = !!(value && value.toString().trim() !== '');
          return (
            <Chip
              label={exists ? 'Yes' : 'No'}
              color={exists ? 'success' : 'default'}
              size="small"
            />
          );
        },
      });
    }

    // Actions column
    baseColumns.push({
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => {
        const isEditing = editingRow === row.original.id;

        return (
          <Box sx={{ display: 'flex', gap: 1 }}>
            {isEditing ? (
              <>
                <IconButton
                  size="small"
                  color="primary"
                  onClick={() => handleSaveEdit(row.original.id)}
                >
                  <Save />
                </IconButton>
                <IconButton size="small" onClick={handleCancelEdit}>
                  <Cancel />
                </IconButton>
              </>
            ) : (
              <>
                <IconButton
                  size="small"
                  color="primary"
                  onClick={() => handleStartEdit(row.original)}
                >
                  <Edit />
                </IconButton>
                {onViewAudit && (
                  <IconButton
                    size="small"
                    color="info"
                    onClick={() => onViewAudit(row.original.id)}
                  >
                    <History />
                  </IconButton>
                )}
              </>
            )}
          </Box>
        );
      },
    });

    return baseColumns;
  }, [columns, columnMappings, editingRow, editValues, onViewAudit]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    state: {
      sorting,
      columnFilters,
    },
  });

  const handleStartEdit = (row: any) => {
    const rec = getRecordFromRow(row);
    setEditingRow(row.id);
    setEditValues({ ...(rec || {}) });
  };

  const handleSaveEdit = (rowId: string) => {
    const originalRow = data.find((r) => r.id === rowId);
    const originalRec = getRecordFromRow(originalRow);

    const changes: Record<string, any> = {};
    for (const [key, value] of Object.entries(editValues)) {
      if ((originalRec?.[key] ?? '') !== value) {
        changes[key] = value;
      }
    }

    if (Object.keys(changes).length > 0 && onRowUpdate) {
      onRowUpdate(rowId, changes);
    }

    setEditingRow(null);
    setEditValues({});
  };

  const handleCancelEdit = () => {
    setEditingRow(null);
    setEditValues({});
  };

  const handlePageChange = (_: unknown, newPage: number) => {
    onPageChange?.(newPage);
  };

  const handlePageSizeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onPageSizeChange?.(parseInt(event.target.value, 10));
  };

  return (
    <Paper>
      <Box sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom component="div">
          Dataset Rows
        </Typography>

        {/* Column Filters */}
        <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
          {columns.slice(0, 4).map((column) => {
            const filter = columnFilters.find((f) => f.id === column);
            return (
              <TextField
                key={column}
                size="small"
                label={`Filter ${column}`}
                value={filter?.value || ''}
                onChange={(e) => {
                  const value = e.target.value;
                  setColumnFilters((prev) =>
                    value
                      ? [...prev.filter((f) => f.id !== column), { id: column, value }]
                      : prev.filter((f) => f.id !== column)
                  );
                }}
              />
            );
          })}
        </Box>
      </Box>

      <TableContainer>
        <Table>
          <TableHead>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableCell
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    sx={{
                      cursor: header.column.getCanSort() ? 'pointer' : 'default',
                      userSelect: 'none',
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getIsSorted() === 'asc' && ' 🔼'}
                    {header.column.getIsSorted() === 'desc' && ' 🔽'}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableHead>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                sx={{
                  backgroundColor:
                    editingRow === row.original.id ? 'action.hover' : 'inherit',
                }}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {onPageChange && (
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={handlePageChange}
          rowsPerPage={pageSize}
          onRowsPerPageChange={handlePageSizeChange}
          rowsPerPageOptions={[25, 50, 100]}
        />
      )}
    </Paper>
  );
};
