import express from 'express';
import { getDatabase } from '../database/connection.js';
import { savedViews } from '../database/schema.js';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';

const router = express.Router();

const savedViewSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  datasetId: z.string().optional(),
  selectedColumns: z.array(z.string()),
  sortedColumns: z.array(z.object({
    column: z.string(),
    direction: z.enum(['asc', 'desc']),
  })),
  filters: z.record(z.any()).optional(),
  isGlobal: z.boolean().optional(),
});

// Get all saved views
router.get('/', async (req, res) => {
  try {
    const { datasetId, global } = req.query;
    const db = getDatabase();
    
    let query = db.select().from(savedViews);
    
    // Filter by dataset or global views
    if (global === 'true') {
      query = query.where(eq(savedViews.isGlobal, true));
    } else if (datasetId) {
      query = query.where(eq(savedViews.datasetId, datasetId));
    }

    const views = await query.orderBy(savedViews.createdAt);

    const parsedViews = views.map(view => ({
      ...view,
      selectedColumns: typeof view.selectedColumns === 'string' 
        ? JSON.parse(view.selectedColumns) 
        : view.selectedColumns,
      sortedColumns: typeof view.sortedColumns === 'string' 
        ? JSON.parse(view.sortedColumns) 
        : view.sortedColumns,
      filters: view.filters ? 
        (typeof view.filters === 'string' ? JSON.parse(view.filters) : view.filters) 
        : null,
    }));

    res.json(parsedViews);
  } catch (error) {
    console.error('Error fetching saved views:', error);
    res.status(500).json({ error: 'Failed to fetch saved views' });
  }
});

// Create a new saved view
router.post('/', async (req, res) => {
  try {
    const viewData = savedViewSchema.parse(req.body);
    const db = getDatabase();

    const viewId = uuidv4();
    await db.insert(savedViews).values({
      id: viewId,
      name: viewData.name,
      description: viewData.description || null,
      datasetId: viewData.datasetId || null,
      selectedColumns: JSON.stringify(viewData.selectedColumns),
      sortedColumns: JSON.stringify(viewData.sortedColumns),
      filters: viewData.filters ? JSON.stringify(viewData.filters) : null,
      isGlobal: viewData.isGlobal || false,
    });

    res.status(201).json({
      id: viewId,
      message: 'Saved view created successfully',
      view: viewData,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid view data', details: error.errors });
    }
    console.error('Error creating saved view:', error);
    res.status(500).json({ error: 'Failed to create saved view' });
  }
});

// Update a saved view
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const viewData = savedViewSchema.parse(req.body);
    const db = getDatabase();

    await db.update(savedViews)
      .set({
        name: viewData.name,
        description: viewData.description || null,
        selectedColumns: JSON.stringify(viewData.selectedColumns),
        sortedColumns: JSON.stringify(viewData.sortedColumns),
        filters: viewData.filters ? JSON.stringify(viewData.filters) : null,
        isGlobal: viewData.isGlobal || false,
        updatedAt: new Date(),
      })
      .where(eq(savedViews.id, id));

    res.json({ message: 'Saved view updated successfully' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid view data', details: error.errors });
    }
    console.error('Error updating saved view:', error);
    res.status(500).json({ error: 'Failed to update saved view' });
  }
});

// Delete a saved view
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();

    await db.delete(savedViews).where(eq(savedViews.id, id));

    res.json({ message: 'Saved view deleted successfully' });
  } catch (error) {
    console.error('Error deleting saved view:', error);
    res.status(500).json({ error: 'Failed to delete saved view' });
  }
});

// Generate SQL query from view configuration
router.post('/generate-sql', async (req, res) => {
  try {
    const { selectedColumns, sortedColumns, filters, tableName = 'dataset_rows' } = req.body;

    if (!selectedColumns || !Array.isArray(selectedColumns)) {
      return res.status(400).json({ error: 'Selected columns are required' });
    }

    let sql = `SELECT ${selectedColumns.map(col => `JSON_EXTRACT(data, '$.${col}') AS \`${col}\``).join(', ')} FROM ${tableName}`;

    // Add WHERE clause if filters exist
    if (filters && Object.keys(filters).length > 0) {
      const whereConditions = Object.entries(filters)
        .filter(([_, value]) => value !== null && value !== undefined && value !== '')
        .map(([column, value]) => {
          if (typeof value === 'string') {
            return `JSON_EXTRACT(data, '$.${column}') LIKE '%${value}%'`;
          }
          return `JSON_EXTRACT(data, '$.${column}') = '${value}'`;
        });

      if (whereConditions.length > 0) {
        sql += ` WHERE ${whereConditions.join(' AND ')}`;
      }
    }

    // Add ORDER BY clause if sortedColumns exist
    if (sortedColumns && Array.isArray(sortedColumns) && sortedColumns.length > 0) {
      const orderBy = sortedColumns
        .map(sort => `JSON_EXTRACT(data, '$.${sort.column}') ${sort.direction.toUpperCase()}`)
        .join(', ');
      sql += ` ORDER BY ${orderBy}`;
    }

    res.json({
      sql,
      formattedSql: formatSQL(sql),
      parameters: {
        selectedColumns,
        sortedColumns,
        filters,
        tableName,
      },
    });
  } catch (error) {
    console.error('Error generating SQL:', error);
    res.status(500).json({ error: 'Failed to generate SQL query' });
  }
});

function formatSQL(sql) {
  return sql
    .replace(/SELECT/gi, 'SELECT\n  ')
    .replace(/FROM/gi, '\nFROM')
    .replace(/WHERE/gi, '\nWHERE\n  ')
    .replace(/ORDER BY/gi, '\nORDER BY\n  ')
    .replace(/AND/gi, '\n  AND');
}

export default router;