import { LayoutDashboard, Search, Award, Camera } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PortalShell from '../components/PortalShell';

export default function CitizenDashboardLayout() {
  const { t } = useTranslation();

  const links = [
    { name: t('citizen_layout.dashboard_home'), path: '/citizen-dashboard', icon: <LayoutDashboard size={20} /> },
    { name: t('report_issue'), path: '/report', icon: <Camera size={20} /> },
    { name: t('citizen_layout.track_application'), path: '/track', icon: <Search size={20} /> },
    { name: t('citizen_layout.leaderboard'), path: '/leaderboard', icon: <Award size={20} /> },
  ];

  return (
    <PortalShell title={t('citizen_layout.citizen_portal')} links={links}>
      <Outlet />
    </PortalShell>
  );
}
