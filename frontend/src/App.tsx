import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Container } from '@mui/material';
import { Layout } from './components/Layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { DatasetView } from './pages/DatasetView';
import { SavedViews } from './pages/SavedViews';

function App() {
  return (
    <Layout>
      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dataset/:id" element={<DatasetView />} />
          <Route path="/views" element={<SavedViews />} />
        </Routes>
      </Container>
    </Layout>
  );
}

export default App;