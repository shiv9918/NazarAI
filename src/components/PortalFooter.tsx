import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Slim footer for signed-in pages. It only links to pages the current role can open. */
export default function PortalFooter({ aboveTabBar = false }: { aboveTabBar?: boolean }) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const links = [
    ...(user?.role === 'citizen'
      ? [{ to: '/report', label: t('report_issue') }, { to: '/track', label: t('track_issue') }]
      : []),
    { to: '/map', label: t('city_map') },
  ];

  return (
    <footer
      className={`border-t border-slate-200 bg-white px-4 pt-5 text-sm text-slate-500 sm:px-6 lg:px-8 lg:pb-5 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 ${
        aboveTabBar ? 'pb-[calc(6rem+env(safe-area-inset-bottom))]' : 'pb-5'
      }`}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p>{t('copyright')}</p>
        <nav aria-label={t('platform')} className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="hover:text-blue-600 dark:hover:text-blue-300">{link.label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
