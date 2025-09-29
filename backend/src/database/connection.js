import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema.js';
import dotenv from 'dotenv';

dotenv.config();

const connectionConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'dashboard_user',
  password: process.env.DB_PASSWORD || 'dashboard_password',
  database: process.env.DB_NAME || 'dashboard_db',
  multipleStatements: true,
};

let connection;
let db;

export async function initDatabase() {
  try {
    connection = await mysql.createConnection(connectionConfig);
    db = drizzle(connection, { schema, mode: 'default' });
    
    // Test connection
    await connection.ping();
    console.log('✅ Database connected successfully');
    
    // Create tables if they don't exist
    await createTables();
    
    return db;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
}

async function createTables() {
  const createTablesSQL = `
    CREATE TABLE IF NOT EXISTS datasets (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      original_filename VARCHAR(255) NOT NULL,
      columns JSON NOT NULL,
      column_mappings JSON,
      row_count INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS dataset_rows (
      id VARCHAR(36) PRIMARY KEY,
      dataset_id VARCHAR(36) NOT NULL,
      row_index INT NOT NULL,
      data JSON NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_dataset_id (dataset_id)
    );

    CREATE TABLE IF NOT EXISTS audit_trail (
      id VARCHAR(36) PRIMARY KEY,
      row_id VARCHAR(36) NOT NULL,
      field_name VARCHAR(100) NOT NULL,
      old_value TEXT,
      new_value TEXT,
      change_type VARCHAR(20) NOT NULL,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      user_agent TEXT,
      INDEX idx_row_id (row_id),
      INDEX idx_timestamp (timestamp)
    );

    CREATE TABLE IF NOT EXISTS saved_views (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      dataset_id VARCHAR(36),
      selected_columns JSON NOT NULL,
      sorted_columns JSON NOT NULL,
      filters JSON,
      is_global BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    );
  `;

  // IMPORTANT: use query(), not execute()
  await connection.query(createTablesSQL);
  console.log('✅ Database tables created/verified');
}


export function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export async function closeDatabase() {
  if (connection) {
    await connection.end();
    console.log('📦 Database connection closed');
  }
}