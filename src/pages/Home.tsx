import { ArrowDown, ArrowRight, Camera, CheckCircle, Construction, Droplets, Gauge, Lightbulb, Route, ScanEye, Search, Shield, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Suspense, lazy, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { CountUp, LitText } from '../components/motion';

const CityFilm = lazy(() => import('../components/city/CityFilm'));

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const services = [
    { icon: Droplets, label: t('landing.water_leakage') },
    { icon: Route, label: t('landing.road_repair') },
    { icon: Lightbulb, label: t('landing.street_light') },
    { icon: Sparkles, label: t('landing.sanitation') },
    { icon: Construction, label: t('landing.pothole_fix') },
  ];

  const steps = [
    { icon: Camera, title: t('landing.citizen_report'), description: t('landing.upload_photo_location') },
    { icon: ScanEye, title: t('landing.ai_detection'), description: t('landing.auto_categorize_score') },
    { icon: Gauge, title: t('landing.severity_scoring'), description: t('landing.prioritize_critical') },
    { icon: Route, title: t('landing.dept_routing'), description: t('landing.assign_relevant_team') },
    { icon: CheckCircle, title: t('landing.resolution'), description: t('landing.track_verify_fix') },
  ];

  const promises = [
    { icon: CheckCircle, title: t('landing.transparency'), description: t('landing.track_entire_lifecycle') },
    { icon: Shield, title: t('landing.secure'), description: t('landing.data_protected_end_to_end') },
    { icon: Zap, title: t('landing.fast_processing'), description: t('landing.issues_resolved_quickly') },
    { icon: TrendingUp, title: t('landing.continuous_improvement'), description: t('landing.data_driven_decisions') },
  ];

  const officials = [
    { name: 'Hon. Bansi Joshi', title: 'City Municipal Commissioner', phone: '98******10' },
    { name: 'Dr. Meera Sharma', title: 'Chief Officer, Public Works', phone: '98******50' },
    { name: 'Eliza Rodriguez', title: 'Citizen Relation Head', phone: '98******70' },
  ];

  const updates = [
    { title: t('landing.update_1_title'), time: '3 min ago' },
    { title: t('landing.update_2_title'), time: '10 min ago' },
    { title: t('landing.update_3_title'), time: '30 min ago' },
  ];

  const reviews = [
    { name: 'Aditi Sharma', role: t('landing.resident_city'), review: t('landing.review_1_text') },
    { name: 'Rahul Verma', role: t('landing.local_shopkeeper'), review: t('landing.review_2_text') },
    { name: 'Nisha Jain', role: t('landing.college_student'), review: t('landing.review_3_text') },
  ];

  const film = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: film, offset: ['start start', 'end end'] });
  const progressBar = useTransform(scrollYProgress, [0.12, 1], [0, 1]);
  const progressOpacity = useTransform(scrollYProgress, [0.08, 0.16, 0.96, 1], [0, 1, 1, 0]);
  const shade = useTransform(scrollYProgress, [0.06, 0.18], [1, 0]);
  const [active, setActive] = useState(0);

  const container = 'mx-auto max-w-[88rem] px-4 sm:px-6 lg:px-10';
  const spring = { type: 'spring', stiffness: 380, damping: 34 } as const;

  return (
    <div className="bg-white text-slate-900">
      {/* Emergency strip */}
      <div className="bg-[#061a2d] text-sm text-white">
        <div className={`${container} flex flex-wrap items-center justify-between gap-x-6 py-2`}>
          <p className="flex flex-wrap gap-x-6">
            <span>{t('landing.emergency')}: <strong>112</strong></span>
            <span>{t('landing.citizens_helpline')}: <strong>1800-123-456</strong></span>
          </p>
          <p className="hidden md:block">{t('landing.support_24x7')}. {t('landing.fast_secure')}</p>
        </div>
      </div>

      {/* The film: one city, followed from a report to its repair */}
      <section ref={film} className="relative bg-[#0a2743]">
        <div className="sticky top-16 h-[calc(100svh-4rem)] overflow-hidden">
          <Suspense fallback={null}>
            <CityFilm track={film} />
          </Suspense>
          <motion.div style={{ opacity: shade }} className="film-shade pointer-events-none absolute inset-0" />
          <motion.div aria-hidden="true" style={{ opacity: progressOpacity }} className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
            <motion.div style={{ scaleX: progressBar }} className="h-full origin-left bg-sky" />
          </motion.div>
        </div>

        <div className="pointer-events-none relative -mt-[calc(100svh-4rem)]">
          <div className={`${container} relative flex min-h-[calc(100svh-4rem)] flex-col pb-20 pt-10 sm:pt-14 lg:justify-center lg:py-10`}>
            <div className="pointer-events-auto max-w-3xl text-white">
              <motion.h1
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className="hero-title"
              >
                {t('hero_title')}
              </motion.h1>
              <p className="mt-4 max-w-lg text-base text-blue-50 sm:text-lg">{t('hero_subtitle')}</p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button onClick={() => navigate(isAuthenticated ? '/report' : '/login')} className="cta">
                  <Camera size={22} />
                  {t('report_issue')}
                  <ArrowRight size={20} className="cta-arrow" />
                </button>
                <button onClick={() => navigate(isAuthenticated ? '/track' : '/login')} className="cta cta-ghost">
                  <Search size={20} />
                  {t('citizen_layout.track_application')}
                </button>
              </div>
            </div>
            {/* Sits high enough to clear the fold: the emergency strip pushes this first screen down. */}
            <p className="mt-auto flex items-center gap-2 pt-8 text-white lg:absolute lg:bottom-20">
              <ArrowDown size={18} className="nudge" />
              {t('landing.how_it_works_title')}
            </p>
          </div>

          <h2 className="sr-only">{t('landing.how_it_works_title')}</h2>
          <ol>
            {steps.map((step, idx) => (
              <li key={step.title} className={`${container} flex min-h-[calc(100svh-4rem)] items-end pb-10 lg:items-center lg:pb-0`}>
                <motion.div
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ amount: 0.6 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-auto w-full rounded-3xl bg-white p-6 sm:max-w-md sm:p-8"
                >
                  <div className="flex items-center justify-between">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${idx === steps.length - 1 ? 'bg-emerald-500 text-white' : 'bg-blue-600 text-white'}`}>
                      <step.icon size={24} />
                    </span>
                    <span className="flex gap-1.5" aria-hidden="true">
                      {steps.map((s, dot) => (
                        <span key={s.title} className={`h-2 rounded-full ${dot === idx ? 'w-7 bg-blue-600' : dot < idx ? 'w-2 bg-blue-300' : 'w-2 bg-slate-200'}`} />
                      ))}
                    </span>
                  </div>
                  <h3 className="mt-5 text-2xl font-bold leading-tight sm:text-[1.75rem]">{step.title}</h3>
                  <p className="mt-2 text-base text-slate-600 sm:text-lg">{step.description}</p>
                </motion.div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Record */}
      <section className="overflow-hidden py-14 sm:py-20">
        <div className={container}>
          <LitText text={`${t('landing.seamless_integration')} ${t('landing.issues_solved_text')}`} className="font-display max-w-3xl text-2xl font-bold leading-snug text-blue-800 sm:text-3xl lg:text-4xl" />
          <h2 className="sr-only">{t('landing.issue_success')}</h2>
          <dl className="mt-10 grid gap-8 border-t border-slate-300 pt-8 sm:mt-12 md:grid-cols-3 md:items-end">
            <div className="flex flex-col-reverse">
              <dt className="text-lg text-slate-600">{t('landing.issue_solved')}</dt>
              <dd className="stat-figure text-blue-600"><CountUp value="15k+" /></dd>
            </div>
            <div className="flex flex-col-reverse">
              <dt className="text-lg text-slate-600">{t('landing.success_rate')}</dt>
              <dd className="stat-figure text-emerald-500"><CountUp value="98%" /></dd>
            </div>
            <div className="md:pb-1">
              <dt className="flex items-center gap-3 text-lg font-bold">
                <span className="live-dot" />
                {t('landing.status_live')}
              </dt>
              <dd className="mt-1 text-lg text-slate-600">{t('landing.make_city_smart')}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Services: the gaze moves to whatever you point at */}
      <section className="bg-blue-50 py-14 sm:py-20">
        <div className={container}>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="section-title">{t('landing.public_services')}</h2>
              <p className="mt-2 text-lg text-slate-600">{t('landing.explore_more')}</p>
            </div>
            <div className="relative w-full md:max-w-md">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                aria-label={t('landing.public_services')}
                placeholder={t('landing.search_services')}
                className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-12 pr-4 text-base text-slate-900 placeholder:text-slate-500"
              />
            </div>
          </div>
          <div className="mt-8 sm:mt-10">
            {services.map((service, idx) => (
              <button
                key={service.label}
                onMouseEnter={() => setActive(idx)}
                onFocus={() => setActive(idx)}
                onClick={() => setActive(idx)}
                className="relative flex w-full items-center justify-between gap-4 px-5 py-3 text-left sm:px-7 sm:py-4"
              >
                {active === idx && (
                  <motion.span layoutId="service-gaze" transition={spring} className="viewfinder absolute inset-0" />
                )}
                <span className={`font-display text-xl font-bold leading-tight transition-transform duration-500 sm:text-[1.75rem] ${active === idx ? 'translate-x-1 text-blue-700 sm:translate-x-2' : 'text-slate-700'}`}>
                  {service.label}
                </span>
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-all duration-500 sm:h-14 sm:w-14 ${active === idx ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>
                  <service.icon className="h-6 w-6 sm:h-7 sm:w-7" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Promises: signboards that stack as you read */}
      <section className="py-14 sm:py-20">
        <div className={`${container} space-y-4`}>
          {promises.map((item, idx) => (
            <div
              key={item.title}
              className={`sticky flex min-h-48 flex-col justify-between gap-8 rounded-3xl p-6 sm:min-h-56 sm:p-9 ${['bg-blue-600 text-white', 'bg-emerald-600 text-white', 'bg-blue-100 text-slate-900', 'bg-blue-900 text-white'][idx]}`}
              style={{ top: `${5.5 + idx * 1}rem` }}
            >
              <item.icon className="h-9 w-9 sm:h-11 sm:w-11" strokeWidth={1.75} />
              <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
                <h2 className="section-title">{item.title}</h2>
                <p className="max-w-md text-base sm:text-lg">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section className="overflow-hidden bg-blue-50 py-14 sm:py-20">
        <div className={container}>
          <h2 className="section-title">{t('landing.citizen_reviews')}</h2>
          <p className="mt-2 text-lg text-slate-600">{t('landing.real_feedback_community')}</p>
        </div>
        <div tabIndex={0} role="group" aria-label={t('landing.citizen_reviews')} className="review-rail mt-10">
          {reviews.map((item) => (
            <figure key={item.name} className="flex w-[84vw] shrink-0 snap-start flex-col justify-between gap-8 rounded-3xl bg-white p-6 sm:w-[26rem] sm:p-8">
              <blockquote className="font-display text-lg font-semibold leading-snug sm:text-[1.375rem]">“{item.review}”</blockquote>
              <figcaption className="flex items-end justify-between gap-4 text-base">
                <span>
                  <span className="block font-bold">{item.name}</span>
                  <span className="text-slate-600">{item.role}</span>
                </span>
                <span className="text-blue-600" role="img" aria-label="5 / 5">★★★★★</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Officials and updates */}
      <section className="py-14 sm:py-20">
        <div className={`${container} grid gap-14 lg:grid-cols-2 lg:gap-24`}>
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">{t('landing.government_officials')}</h2>
            <p className="mt-1 text-base text-slate-600">{t('landing.meet_city_leaders')}</p>
            <ul className="mt-6 divide-y divide-slate-300 border-y border-slate-300">
              {officials.map((person) => (
                <li key={person.name} className="flex items-center justify-between gap-4 py-5">
                  <div>
                    <p className="text-lg font-bold">{person.name}</p>
                    <p className="text-base text-slate-600">{person.title}</p>
                  </div>
                  <p className="shrink-0 text-slate-500">{person.phone}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">{t('landing.updates')}</h2>
            <ul className="mt-6 divide-y divide-slate-300 border-y border-slate-300 lg:mt-[3.25rem]">
              {updates.map((update) => (
                <li key={update.title} className="py-5">
                  <p className="text-lg font-bold">{update.title}</p>
                  <p className="text-base text-slate-600">{update.time}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Help */}
      <section className="bg-blue-600 py-14 text-white sm:py-20">
        <div className={container}>
          <h2 className="text-2xl font-bold sm:text-3xl">{t('landing.citizen_assistance')}</h2>
          <p className="mt-1 text-lg text-blue-50">{t('landing.need_help_call')}</p>
          <div className="mt-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <p><span className="block text-lg text-blue-50">{t('landing.citizens_helpline')}</span><span className="help-figure">1800-123-456</span></p>
            <p><span className="block text-lg text-blue-50">{t('landing.emergency')}</span><span className="help-figure">112</span></p>
          </div>
        </div>
      </section>
    </div>
  );
}
