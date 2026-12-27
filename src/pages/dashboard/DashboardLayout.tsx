import { LayoutDashboard, BarChart3 } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import WeatherAlert from '../../components/WeatherAlert';
import PortalShell from '../../components/PortalShell';
import { useAuth } from '../../context/AuthContext';

export default function DashboardLayout() {
  const { user } = useAuth();

  const isDept = user?.role === 'department';
  const basePath = isDept ? '/dept-dashboard' : '/dashboard';

  const links = isDept
    ? [{ name: 'Overview', path: basePath, icon: <LayoutDashboard size={20} /> }]
    : [
        { name: 'Overview', path: basePath, icon: <LayoutDashboard size={20} /> },
        { name: 'Performance & Analytics', path: `${basePath}/insights`, icon: <BarChart3 size={20} /> },
      ];

  return (
    <PortalShell title={isDept ? 'Department Portal' : 'Admin Portal'} links={links}>
      <div className="mb-6">
        <WeatherAlert />
      </div>
      <Outlet />
    </PortalShell>
  );
}
