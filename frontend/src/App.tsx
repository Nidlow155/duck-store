import { App as AntApp, ConfigProvider } from 'antd';
import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { StorePage } from './pages/StorePage';
import { WarehousePage } from './pages/WarehousePage';
import { createTheme } from './theme';
import { useDarkMode } from './useDarkMode';

export function App() {
  const { isDark, toggle } = useDarkMode();

  return (
    <ConfigProvider theme={createTheme(isDark)}>
      <AntApp>
        <Routes>
          <Route element={<Layout isDark={isDark} onToggleDarkMode={toggle} />}>
            <Route path="/warehouse" element={<WarehousePage />} />
            <Route path="/store" element={<StorePage />} />
            <Route path="*" element={<Navigate to="/warehouse" replace />} />
          </Route>
        </Routes>
      </AntApp>
    </ConfigProvider>
  );
}
