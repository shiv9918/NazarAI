import PortalHero from '../components/PortalHero';
import { useTranslation } from 'react-i18next';
import { MapPinned, Construction } from 'lucide-react';

export default function CityMap() {
  const { t } = useTranslation();

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
      <PortalHero
        title={t('city_map')}
        subtitle="Explore city-wide issue markers and track civic activity by area."
        aside={<MapPinned className="h-10 w-10 text-marigold" />}
      />

      <div className="viewfinder rounded-3xl bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900/50">
        <Construction className="mx-auto h-8 w-8 text-amber-500" />
        <p className="mt-3 text-base font-medium text-slate-800 dark:text-slate-200">
          Map view is being prepared.
        </p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          This placeholder keeps routing stable for production builds while the interactive map module is integrated.
        </p>
      </div>
    </section>
  );
}
