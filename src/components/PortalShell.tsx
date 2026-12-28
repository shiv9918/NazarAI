import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import PortalFooter from './PortalFooter';

export interface PortalLink {
  name: string;
  path: string;
  icon: ReactNode;
}

interface PortalShellProps {
  title: string;
  links: PortalLink[];
  children: ReactNode;
}

const GLIDE = { type: 'spring', stiffness: 420, damping: 36 } as const;

/** Shared portal frame: side rail on laptops, thumb-reach tab bar on phones. */
export default function PortalShell({ title, links, children }: PortalShellProps) {
  const { pathname } = useLocation();
  const hasTabs = links.length > 1;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-950">
        <div className="sticky top-16 p-4">
          <p className="font-display px-3 pb-4 pt-2 text-lg font-bold text-slate-900 dark:text-white">{title}</p>
          <nav aria-label={title} className="space-y-1">
            {links.map((link) => {
              const active = pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  aria-current={active ? 'page' : undefined}
                  className={`relative isolate flex items-center gap-3 rounded-xl px-3 py-3 text-base font-medium transition-colors ${
                    active
                      ? 'text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                  }`}
                >
                  {active && <motion.span layoutId="rail-active" transition={GLIDE} className="absolute inset-0 -z-10 rounded-xl bg-blue-600" />}
                  {link.icon}
                  {link.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full flex-1 px-4 py-6 sm:px-6 lg:p-8"
        >
          <div className="mx-auto max-w-6xl">{children}</div>
        </motion.div>
        <PortalFooter aboveTabBar={hasTabs} />
      </div>

      {hasTabs && (
        <nav
          aria-label={title}
          className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden dark:border-slate-800 dark:bg-slate-950"
        >
          {links.map((link) => {
            const active = pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-center text-xs font-medium leading-tight ${
                  active
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {active && <motion.span layoutId="tab-active" transition={GLIDE} className="absolute inset-x-3 top-0 h-1 rounded-b-full bg-blue-600" />}
                {link.icon}
                {link.name}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
