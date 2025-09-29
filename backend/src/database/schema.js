import { mysqlTable, varchar, text, json, timestamp, int, boolean } from 'drizzle-orm/mysql-core';
import { sql } from 'drizzle-orm';

export const datasets = mysqlTable('datasets', {
  id: varchar('id', { length: 36 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  originalFilename: varchar('original_filename', { length: 255 }).notNull(),
  columns: json('columns').notNull(),
  columnMappings: json('column_mappings'),
  rowCount: int('row_count').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const datasetRows = mysqlTable('dataset_rows', {
  id: varchar('id', { length: 36 }).primaryKey(),
  datasetId: varchar('dataset_id', { length: 36 }).notNull(),
  rowIndex: int('row_index').notNull(),
  data: json('data').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const auditTrail = mysqlTable('audit_trail', {
  id: varchar('id', { length: 36 }).primaryKey(),
  rowId: varchar('row_id', { length: 36 }).notNull(),
  fieldName: varchar('field_name', { length: 100 }).notNull(),
  oldValue: text('old_value'),
  newValue: text('new_value'),
  changeType: varchar('change_type', { length: 20 }).notNull(), // 'UPDATE', 'CREATE', 'DELETE'
  timestamp: timestamp('timestamp').defaultNow().notNull(),
  userAgent: text('user_agent'),
});

export const savedViews = mysqlTable('saved_views', {
  id: varchar('id', { length: 36 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  datasetId: varchar('dataset_id', { length: 36 }),
  selectedColumns: json('selected_columns').notNull(),
  sortedColumns: json('sorted_columns').notNull(),
  filters: json('filters'),
  isGlobal: boolean('is_global').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});