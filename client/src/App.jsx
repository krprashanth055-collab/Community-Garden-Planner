import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import GardenPlots from './pages/GardenPlots';
import Tasks from './pages/Tasks';
import PlantRecords from './pages/PlantRecords';
import Volunteers from './pages/Volunteers';
import Schedule from './pages/Schedule';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/plots" element={<GardenPlots />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/plants" element={<PlantRecords />} />
            <Route path="/volunteers" element={<Volunteers />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
