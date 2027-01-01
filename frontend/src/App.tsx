import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { StorePage } from './pages/StorePage';
import { WarehousePage } from './pages/WarehousePage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/warehouse" element={<WarehousePage />} />
        <Route path="/store" element={<StorePage />} />
        <Route path="*" element={<Navigate to="/warehouse" replace />} />
      </Route>
    </Routes>
  );
}
