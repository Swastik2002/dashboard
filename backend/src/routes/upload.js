import express from 'express';
import multer from 'multer';
import csv from 'fast-csv';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/connection.js';
import { datasets, datasetRows } from '../database/schema.js';
import { z } from 'zod';

const router = express.Router();

// Configure multer for file upload
const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.csv', '.txt'];
    const fileExt = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    if (allowedTypes.includes(fileExt)) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and TXT files are allowed'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  }
});

const columnMappingSchema = z.object({
  key: z.string().optional(),
  priority: z.string().optional(),
  remarks: z.string().optional(),
  date: z.string().optional(),
});

// Upload and parse CSV file
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Dataset name is required' });
    }

    const db = getDatabase();
    const datasetId = uuidv4();
    const rows = [];
    let columns = [];

    // Parse CSV file
    await new Promise((resolve, reject) => {
      csv.parseFile(req.file.path, { headers: true })
        .on('error', reject)
        .on('data', (row) => {
          if (columns.length === 0) {
            columns = Object.keys(row);
          }
          rows.push(row);
        })
        .on('end', resolve);
    });

    // Store dataset metadata
    await db.insert(datasets).values({
      id: datasetId,
      name,
      originalFilename: req.file.originalname,
      columns: JSON.stringify(columns),
      rowCount: rows.length,
    });

    // Store dataset rows
    const rowInserts = rows.map((row, index) => ({
      id: uuidv4(),
      datasetId,
      rowIndex: index,
      data: JSON.stringify(row),
    }));

    if (rowInserts.length > 0) {
      await db.insert(datasetRows).values(rowInserts);
    }

    res.json({
      id: datasetId,
      name,
      columns,
      rowCount: rows.length,
      message: 'File uploaded and processed successfully',
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to process file' });
  }
});

// Update column mappings for a dataset
router.patch('/:id/mappings', async (req, res) => {
  try {
    const { id } = req.params;
    const mappings = columnMappingSchema.parse(req.body);

    const db = getDatabase();
    await db.update(datasets)
      .set({ columnMappings: JSON.stringify(mappings) })
      .where({ id });

    res.json({ message: 'Column mappings updated successfully' });
  } catch (error) {
    console.error('Mapping update error:', error);
    res.status(500).json({ error: 'Failed to update column mappings' });
  }
});

export default router;