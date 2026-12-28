import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { isPortalPath } from '../utils/portal';
import Brand from './Brand';
import PortalFooter from './PortalFooter';

export default function Footer() {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  const links = [
    { href: '/report', label: t('report_issue') },
    { href: '/track', label: t('track_issue') },
    { href: '/map', label: t('city_map') },
    { href: '/dashboard', label: t('admin_dashboard') },
  ];

  // Portals bring their own footer inside the frame; settings is a signed-in page without one.
  if (isPortalPath(pathname)) return null;
  if (pathname === '/settings') return <PortalFooter />;

  return (
    <footer className="bg-[#061a2d] pb-8 pt-14 text-white">
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="col-span-1 md:col-span-2">
            <Brand onDark />
            <p className="mt-3 max-w-sm text-base text-blue-100">
              {t('footer_desc')}
            </p>
          </div>
          <div>
            <h4 className="text-lg font-bold text-white">{t('platform')}</h4>
            <ul className="mt-3 space-y-1.5 text-base text-blue-100">
              {links.map((link) => (
                <li key={link.href}><a href={link.href} className="hover:text-sky">{link.label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-bold text-white">{t('contact')}</h4>
            <ul className="mt-3 space-y-1.5 text-base text-blue-100">
              <li>{t('support_team')}</li>
              <li>{t('support_coverage')}</li>
              <li>{t('support_helpline')}</li>
              <li><a href="https://www.nazarai.live" className="hover:text-sky">www.nazarai.live</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-white/20 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-blue-100">
            {t('copyright')}
          </p>
          <div className="flex gap-4">
            <a href="#" className="text-sm text-blue-100 hover:text-sky">{t('privacy_policy')}</a>
            <a href="#" className="text-sm text-blue-100 hover:text-sky">{t('terms_of_service')}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
