import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { isPortalPath } from '../utils/portal';
import Brand from './Brand';

export default function Footer() {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  const links = [
    { href: '/report', label: t('report_issue') },
    { href: '/track', label: t('track_issue') },
    { href: '/map', label: t('city_map') },
    { href: '/dashboard', label: t('admin_dashboard') },
  ];

  // Inside a portal the footer stays slim, clear of the phone tab bar.
  if (isPortalPath(pathname)) {
    return (
      <footer className="border-t border-slate-200 bg-white px-4 pb-24 pt-5 text-sm text-slate-500 sm:px-6 lg:pb-5 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p>{t('copyright')}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {links.map((link) => (
              <a key={link.href} href={link.href} className="hover:text-blue-600">{link.label}</a>
            ))}
            <a href="#" className="hover:text-blue-600">{t('privacy_policy')}</a>
            <a href="#" className="hover:text-blue-600">{t('terms_of_service')}</a>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="overflow-hidden bg-[#061a2d] pt-14 text-white">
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
                <li key={link.href}><a href={link.href} className="hover:text-marigold">{link.label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-lg font-bold text-white">{t('contact')}</h4>
            <ul className="mt-3 space-y-1.5 text-base text-blue-100">
              <li>{t('support_team')}</li>
              <li>{t('support_coverage')}</li>
              <li>{t('support_helpline')}</li>
              <li><a href="https://www.nazarai.live" className="hover:text-marigold">www.nazarai.live</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-white/20 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-blue-100">
            {t('copyright')}
          </p>
          <div className="flex gap-4">
            <a href="#" className="text-sm text-blue-100 hover:text-marigold">{t('privacy_policy')}</a>
            <a href="#" className="text-sm text-blue-100 hover:text-marigold">{t('terms_of_service')}</a>
          </div>
        </div>
        <p aria-hidden="true" className="footer-mark">{t('app_name')}</p>
      </div>
    </footer>
  );
}
