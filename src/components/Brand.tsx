import { useTranslation } from 'react-i18next';

export default function Brand({ onDark = false }: { onDark?: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-2.5">
      <img src="/nazar-eye.png" alt="" className="h-8 w-auto" />
      <span className={`font-display text-2xl font-bold leading-none ${onDark ? 'text-white' : 'text-blue-700 dark:text-white'}`}>
        {t('app_name')}
      </span>
    </span>
  );
}
