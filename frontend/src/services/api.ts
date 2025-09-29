import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Upload file
export const uploadFile = async (file: File, name: string) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('name', name);

  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

// Update column mappings
export const updateColumnMappings = async (datasetId: string, mappings: Record<string, string>) => {
  const response = await api.patch(`/upload/${datasetId}/mappings`, mappings);
  return response.data;
};

// Get all datasets
export const getDatasets = async () => {
  const response = await api.get('/data/datasets');
  return response.data;
};

// Get dataset rows
export const getDatasetRows = async (
  datasetId: string,
  page = 1,
  limit = 50,
  filters?: Record<string, any>
) => {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  if (filters) {
    params.append('filter', JSON.stringify(filters));
  }

  const response = await api.get(`/data/${datasetId}/rows?${params}`);
  return response.data;
};

// Update dataset row
export const updateDatasetRow = async (
  datasetId: string,
  rowId: string,
  updates: Record<string, any>
) => {
  const response = await api.patch(`/data/${datasetId}/rows/${rowId}`, updates);
  return response.data;
};

// Get audit trail
export const getAuditTrail = async (rowId: string) => {
  const response = await api.get(`/data/audit/${rowId}`);
  return response.data;
};

// Saved Views API
export const getSavedViews = async (datasetId?: string, global = false) => {
  const params = new URLSearchParams();
  if (datasetId) params.append('datasetId', datasetId);
  if (global) params.append('global', 'true');

  const response = await api.get(`/views?${params}`);
  return response.data;
};

export const createSavedView = async (viewData: {
  name: string;
  description?: string;
  datasetId?: string;
  selectedColumns: string[];
  sortedColumns: Array<{ column: string; direction: 'asc' | 'desc' }>;
  filters?: Record<string, any>;
  isGlobal?: boolean;
}) => {
  const response = await api.post('/views', viewData);
  return response.data;
};

export const updateSavedView = async (viewId: string, viewData: any) => {
  const response = await api.put(`/views/${viewId}`, viewData);
  return response.data;
};

export const deleteSavedView = async (viewId: string) => {
  const response = await api.delete(`/views/${viewId}`);
  return response.data;
};

export const generateSQL = async (viewConfig: {
  selectedColumns: string[];
  sortedColumns: Array<{ column: string; direction: 'asc' | 'desc' }>;
  filters?: Record<string, any>;
  tableName?: string;
}) => {
  const response = await api.post('/views/generate-sql', viewConfig);
  return response.data;
};

export default api;