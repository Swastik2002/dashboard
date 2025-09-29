import express from 'express';
import { getDatabase } from '../database/connection.js';
import { datasets, datasetRows, auditTrail } from '../database/schema.js';
import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';

const router = express.Router();

// Get all datasets
router.get('/datasets', async (req, res) => {
  try {
    const db = getDatabase();
    const allDatasets = await db.select().from(datasets).orderBy(datasets.createdAt);
    
    const datasetsWithParsedColumns = allDatasets.map(dataset => ({
      ...dataset,
      columns: typeof dataset.columns === 'string' ? JSON.parse(dataset.columns) : dataset.columns,
      columnMappings: dataset.columnMappings ? 
        (typeof dataset.columnMappings === 'string' ? JSON.parse(dataset.columnMappings) : dataset.columnMappings) 
        : null,
    }));

    res.json(datasetsWithParsedColumns);
  } catch (error) {
    console.error('Error fetching datasets:', error);
    res.status(500).json({ error: 'Failed to fetch datasets' });
  }
});

// Get dataset rows with optional filtering and pagination
router.get('/:id/rows', async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 50, filter } = req.query;
    
    const db = getDatabase();
    
    // Get dataset info first
    const [dataset] = await db.select().from(datasets).where(eq(datasets.id, id));
    if (!dataset) {
      return res.status(404).json({ error: 'Dataset not found' });
    }

    // Get rows
    let query = db.select().from(datasetRows).where(eq(datasetRows.datasetId, id));
    
    const rows = await query.orderBy(datasetRows.rowIndex);

    const parsedRows = rows.map(row => ({
      ...row,
      data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data,
    }));

    // Apply filtering if provided
    let filteredRows = parsedRows;
    if (filter) {
      const filterObj = JSON.parse(filter);
      filteredRows = parsedRows.filter(row => {
        return Object.entries(filterObj).every(([key, value]) => {
          if (!value) return true;
          const rowValue = row.data[key];
          return rowValue && rowValue.toString().toLowerCase().includes(value.toLowerCase());
        });
      });
    }

    // Apply pagination
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedRows = filteredRows.slice(startIndex, endIndex);

    // Generate summary data if column mappings exist
    let summary = null;
    if (dataset.columnMappings) {
      const mappings = typeof dataset.columnMappings === 'string' 
        ? JSON.parse(dataset.columnMappings) 
        : dataset.columnMappings;
        
      if (mappings.key && mappings.priority) {
        summary = generateSummary(filteredRows, mappings);
      }
    }

    res.json({
      rows: paginatedRows,
      total: filteredRows.length,
      page: parseInt(page),
      limit: parseInt(limit),
      dataset: {
        ...dataset,
        columns: typeof dataset.columns === 'string' ? JSON.parse(dataset.columns) : dataset.columns,
        columnMappings: dataset.columnMappings ? 
          (typeof dataset.columnMappings === 'string' ? JSON.parse(dataset.columnMappings) : dataset.columnMappings) 
          : null,
      },
      summary,
    });

  } catch (error) {
    console.error('Error fetching dataset rows:', error);
    res.status(500).json({ error: 'Failed to fetch dataset rows' });
  }
});

// Update a specific row
router.patch('/:datasetId/rows/:rowId', async (req, res) => {
  try {
    const { datasetId, rowId } = req.params;
    const updates = req.body;

    const db = getDatabase();
    
    // Get current row data
    const [currentRow] = await db.select().from(datasetRows)
      .where(and(eq(datasetRows.id, rowId), eq(datasetRows.datasetId, datasetId)));
    
    if (!currentRow) {
      return res.status(404).json({ error: 'Row not found' });
    }

    const currentData = typeof currentRow.data === 'string' 
      ? JSON.parse(currentRow.data) 
      : currentRow.data;

    // Create audit trail entries for changed fields
    const auditEntries = [];
    const userAgent = req.get('User-Agent') || 'Unknown';

    Object.entries(updates).forEach(([fieldName, newValue]) => {
      const oldValue = currentData[fieldName];
      if (oldValue !== newValue) {
        auditEntries.push({
          id: uuidv4(),
          rowId,
          fieldName,
          oldValue: oldValue?.toString() || null,
          newValue: newValue?.toString() || null,
          changeType: 'UPDATE',
          userAgent,
        });
      }
    });

    // Update row data
    const updatedData = { ...currentData, ...updates };
    await db.update(datasetRows)
      .set({ 
        data: JSON.stringify(updatedData),
        updatedAt: new Date()
      })
      .where(eq(datasetRows.id, rowId));

    // Insert audit trail entries
    if (auditEntries.length > 0) {
      await db.insert(auditTrail).values(auditEntries);
    }

    res.json({ 
      message: 'Row updated successfully',
      updatedFields: Object.keys(updates),
      auditCount: auditEntries.length
    });

  } catch (error) {
    console.error('Error updating row:', error);
    res.status(500).json({ error: 'Failed to update row' });
  }
});

// Get audit trail for a specific row
router.get('/audit/:rowId', async (req, res) => {
  try {
    const { rowId } = req.params;
    
    const db = getDatabase();
    const auditLog = await db.select().from(auditTrail)
      .where(eq(auditTrail.rowId, rowId))
      .orderBy(auditTrail.timestamp);

    res.json(auditLog);
  } catch (error) {
    console.error('Error fetching audit trail:', error);
    res.status(500).json({ error: 'Failed to fetch audit trail' });
  }
});

function normalizePriority(val) {
  if (val == null) return null;
  const s = String(val).trim().toLowerCase();
  // common shapes: "0", "p0", "p-0", "prio 0", "priority 0"
  if (s === '0' || s === 'p0' || s === 'p-0' || s.endsWith(' 0') || s.includes('priority 0') || s.includes('prio 0')) {
    return 'p0';
  }
  // treat empty/unknown as p1 by default (you can change this)
  if (s === '' || s === 'null' || s === 'undefined') return 'p1';
  return 'p1';
}

// function generateSummary(rows, mappings) {
//   const summary = new Map();

//   rows.forEach(row => {
//     const keyValue = row.data[mappings.key];
//     const priorityValue = row.data[mappings.priority];

//     if (!keyValue) return;

//     if (!summary.has(keyValue)) {
//       summary.set(keyValue, { key: keyValue, p0: 0, p1: 0, total: 0 });
//     }

//     const entry = summary.get(keyValue);
//     entry.total += 1;

//     if (priorityValue === '0' || priorityValue === 0) {
//       entry.p0 += 1;
//     } else {
//       entry.p1 += 1;
//     }
//   });

//   return Array.from(summary.values()).map((item, index) => ({
//     sno: index + 1,
//     ...item,
//   }));
// }



function generateSummary(rows, mappings) {
  const summary = new Map();

  rows.forEach((row) => {
    const data = typeof row.data === 'string' ? safeJson(row.data) : (row.data || {});
    const keyValueRaw = data?.[mappings.key];
    const keyValue = keyValueRaw != null ? String(keyValueRaw).trim() : '';

    if (!keyValue) return;

    const prio = normalizePriority(data?.[mappings.priority]);

    if (!summary.has(keyValue)) {
      summary.set(keyValue, { key: keyValue, p0: 0, p1: 0, total: 0 });
    }

    const entry = summary.get(keyValue);
    entry.total += 1;
    if (prio === 'p0') entry.p0 += 1;
    else entry.p1 += 1;
  });

  return Array.from(summary.values()).map((item, index) => ({
    sno: index + 1,
    ...item,
  }));
}

function safeJson(x) {
  try {
    return JSON.parse(x);
  } catch {
    return {};
  }
}

export default router;