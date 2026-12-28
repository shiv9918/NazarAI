import React, { useState, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Shield, Mail, Lock, ArrowRight, Loader2, Eye, ArrowLeft, CheckCircle, AlertCircle, Phone, EyeOff } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

interface AuthResponse {
  token: string;
  user: {
    uid: string;
    name: string;
    email: string;
    phone?: string;
    role: 'citizen' | 'municipal' | 'department' | 'admin';
    avatar: string;
    points?: number;
    department?: string;
  };
}

async function postAuth<T>(endpoint: string, payload: unknown): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.message || 'Request failed.');
  }

  return data as T;
}

const CityFilm = lazy(() => import('../components/city/CityFilm'));

export default function Login() {
  const [isLaptop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'citizen' | 'municipal' | 'department'>('citizen');
  const [selectedDept, setSelectedDept] = useState('');
  const [staffCode, setStaffCode] = useState('');
  const [view, setView] = useState<'login' | 'forgot' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotStep, setForgotStep] = useState<'request' | 'verify'>('request');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user, setSession } = useAuth();

  const forcedPortal: 'citizen' | 'municipal' | 'department' | null = (() => {
    if (typeof window === 'undefined') return null;
    const host = window.location.hostname.toLowerCase();

    if (host.startsWith('admin.')) return 'municipal';
    if (host.startsWith('dept.')) return 'department';
    if (
      host === 'nazarai.live' ||
      host === 'www.nazarai.live' ||
      host === 'nazarar.live' ||
      host === 'www.nazarar.live'
    ) {
      return 'citizen';
    }

    return null;
  })();

  const portalTab = forcedPortal || activeTab;

  React.useEffect(() => {
    if (forcedPortal && activeTab !== forcedPortal) {
      setActiveTab(forcedPortal);
    }
  }, [forcedPortal, activeTab]);

  const normalizeRole = (role?: string) => (role || '').trim().toLowerCase();

  const resolveDashboardPath = (role?: string) => {
    const normalizedRole = normalizeRole(role);
    if (normalizedRole === 'citizen') return '/citizen-dashboard';
    if (normalizedRole === 'department') return '/dept-dashboard';
    return '/dashboard';
  };

  const roleMatchesPortal = (portal: 'citizen' | 'municipal' | 'department', role?: string) => {
    const normalizedRole = normalizeRole(role);
    if (portal === 'municipal') return normalizedRole === 'municipal' || normalizedRole === 'admin';
    return portal === normalizedRole;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await postAuth<AuthResponse>('/api/auth/login', {
        email,
        password,
        portalRole: portalTab,
        department: portalTab === 'department' ? selectedDept : null,
      });

      if (!roleMatchesPortal(portalTab, response.user.role)) {
        setError('Portal mismatch. Please choose the correct login portal for your role.');
        setIsLoading(false);
        return;
      }

      setSession(response.token, response.user);
      setIsLoading(false);
      navigate(resolveDashboardPath(response.user.role));
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err?.message || 'Failed to login. Please try again.');
      setIsLoading(false);
    }
  };

  // Redirect after successful login when user profile is loaded
  React.useEffect(() => {
    if (user) {
      navigate(resolveDashboardPath(user.role));
    }
  }, [user, navigate]);

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await postAuth<{ message: string; devOtp?: string }>('/api/auth/forgot-password', {
        email,
      });

      setDevOtpHint(response.devOtp || null);
      setForgotStep('verify');
      setIsSuccess(true);
      setIsLoading(false);
    } catch (err: any) {
      setError(err?.message || 'Unable to send OTP. Please try again.');
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    if (newPassword !== confirmNewPassword) {
      setError('New password and confirm password do not match.');
      setIsLoading(false);
      return;
    }

    try {
      await postAuth<{ message: string }>('/api/auth/reset-password', {
        email,
        otp: otpCode,
        newPassword,
      });

      setIsLoading(false);
      setIsSuccess(true);
      setView('login');
      setForgotStep('request');
      setOtpCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setDevOtpHint(null);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Unable to reset password.');
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const role = portalTab === 'municipal' ? 'municipal' : portalTab;

      if (role === 'department' && !selectedDept) {
        setError('Please select a department.');
        setIsLoading(false);
        return;
      }

      const response = await postAuth<AuthResponse>('/api/auth/signup', {
        firstName,
        lastName,
        email,
        phone: phone.trim() || null,
        password,
        role,
        staffCode: role === 'citizen' ? null : staffCode.trim(),
        department: role === 'department' ? selectedDept : null,
      });

      setSession(response.token, response.user);
      setIsLoading(false);
      setIsSuccess(true);
      
      navigate(resolveDashboardPath(response.user.role));
    } catch (err: any) {
      console.error('Signup error:', err);
      setError(err?.message || 'Failed to create account. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 flex items-center justify-center p-4 sm:py-12 dark:bg-slate-950">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
        
        {/* Left Side: Visual/Info */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0a2743] p-12 text-white lg:flex">
          {isLaptop && <Suspense fallback={null}><CityFilm /></Suspense>}
          <div className="film-shade absolute inset-0" style={{ background: 'linear-gradient(180deg, rgb(6 26 45 / 0.85), transparent 65%)' }} />
          <div className="relative z-10">
            <Link to="/" className="flex items-center gap-2 mb-12">
              <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                <Eye size={24} />
              </div>
              <span className="text-2xl font-black tracking-tight">{t('app_name')}</span>
            </Link>
            
            <motion.div
              key={portalTab}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h1 className="text-5xl font-black leading-tight mb-6">
                {portalTab === 'citizen' 
                  ? t('citizen_empower')
                  : portalTab === 'municipal'
                  ? t('municipal_manage')
                  : t('department_manage')}
              </h1>
              <p className="text-lg text-white/90 leading-relaxed max-w-md">
                {portalTab === 'citizen'
                  ? t('citizen_desc')
                  : portalTab === 'municipal'
                  ? t('municipal_desc')
                  : t('municipal_desc')}
              </p>
            </motion.div>
          </div>

          <div className="relative z-10 flex items-center gap-4">
            <p className="text-sm font-medium text-white/90">
              Joined by <span className="text-white font-bold">12,000+</span> active users
            </p>
          </div>

        </div>

        {/* Right Side: Form Area */}
        <div className="p-5 sm:p-10 md:p-14 flex flex-col justify-center dark:bg-slate-900">
          <AnimatePresence mode="wait">
            {view === 'login' && (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="mb-10">
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white">{t('login')}</h2>
                  <p className="mt-2 text-slate-500 dark:text-slate-400">{t('welcome_back')}</p>
                </div>

                {/* Role Selector */}
                <div className="mb-8 flex rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
                  {(!forcedPortal || forcedPortal === 'citizen') && (
                    <button
                      onClick={() => setActiveTab('citizen')}
                      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-3 text-base sm:flex-row sm:gap-2 font-bold transition-all ${
                        portalTab === 'citizen'
                          ? 'bg-white text-blue-600 shadow-lg dark:bg-slate-700 dark:text-blue-400 dark:shadow-none'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                      }`}
                    >
                      <User size={18} />
                      {t('citizen')}
                    </button>
                  )}
                  {(!forcedPortal || forcedPortal === 'municipal') && (
                    <button
                      onClick={() => setActiveTab('municipal')}
                      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-3 text-base sm:flex-row sm:gap-2 font-bold transition-all ${
                        portalTab === 'municipal'
                          ? 'bg-white text-blue-800 shadow-lg dark:bg-slate-700 dark:text-rose-400 dark:shadow-none'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                      }`}
                    >
                      <Shield size={18} />
                      {t('municipal')}
                    </button>
                  )}
                  {(!forcedPortal || forcedPortal === 'department') && (
                    <button
                      onClick={() => setActiveTab('department')}
                      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-3 text-base sm:flex-row sm:gap-2 font-bold transition-all ${
                        portalTab === 'department'
                          ? 'bg-white text-emerald-600 shadow-lg dark:bg-slate-700 dark:text-emerald-400 dark:shadow-none'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                      }`}
                    >
                      <Shield size={18} />
                      {t('department')}
                    </button>
                  )}
                </div>

                {error && (
                  <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-400">
                    <AlertCircle size={20} />
                    <p className="text-sm font-medium">{error}</p>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-6">
                  {portalTab === 'department' && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="space-y-2 overflow-hidden"
                    >
                      <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('select_department')}</label>
                      <select
                        required
                        value={selectedDept}
                        onChange={(e) => setSelectedDept(e.target.value)}
                        className="w-full rounded-2xl border-none bg-slate-50 py-4.5 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-emerald-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-emerald-400"
                      >
                        <option value="" disabled>{t('select_department')}</option>
                        <option value="pwd">{t('pwd_dept')}</option>
                        <option value="bses">{t('bses_dept')}</option>
                        <option value="djb">{t('djb_dept')}</option>
                        <option value="traffic_police">{t('traffic_police_dept')}</option>
                        <option value="forest_dept">{t('forest_dept')}</option>
                        <option value="fire_services">{t('fire_services_dept')}</option>
                        <option value="sanitation">{t('sanitation_dept')}</option>
                      </select>
                    </motion.div>
                  )}
                  <div className="space-y-2">
                    <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('email')}</label>
                    <div className="relative group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors dark:text-slate-500 dark:group-focus-within:text-blue-400" size={20} />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={portalTab === 'citizen' ? "citizen@example.com" : "officer@example.com"}
                        className="w-full rounded-2xl border-none bg-slate-50 py-4.5 pl-12 pr-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('password')}</label>
                    <div className="relative group">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors dark:text-slate-500 dark:group-focus-within:text-blue-400" size={20} />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-2xl border-none bg-slate-50 py-4.5 pl-12 pr-12 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                      />
                      <button
                        type="button"
                        aria-label={t('password')}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-1">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800" />
                      <span className="text-sm font-medium text-slate-500 group-hover:text-slate-700 transition-colors dark:text-slate-400 dark:group-hover:text-slate-300">{t('keep_signed_in')}</span>
                    </label>
                    <button 
                      type="button" 
                      onClick={() => setView('forgot')}
                      className="text-sm font-bold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {t('forgot_password')}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`mt-4 flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-lg font-bold text-white shadow-xl transition-all ${
                      portalTab === 'citizen'
                        ? 'bg-blue-600 hover:bg-blue-700 dark:shadow-none'
                        : portalTab === 'municipal'
                        ? 'bg-blue-800 hover:bg-blue-900 dark:shadow-none'
                        : 'bg-emerald-600 hover:bg-emerald-700 dark:shadow-none'
                    } disabled:opacity-70`}
                  >
                    {isLoading ? (
                      <Loader2 className="animate-spin" size={24} />
                    ) : (
                      <>
                        {t('login')}
                        <ArrowRight size={20} />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-10 text-center">
                  <p className="text-slate-500 dark:text-slate-400">
                    {t('dont_have_account')}{' '}
                    <button 
                      onClick={() => setView('signup')}
                      className="font-bold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {t('create_account')}
                    </button>
                  </p>
                </div>
              </motion.div>
            )}

            {view === 'forgot' && (
              <motion.div
                key="forgot"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <button 
                  onClick={() => {
                    setView('login');
                    setForgotStep('request');
                    setOtpCode('');
                    setNewPassword('');
                    setConfirmNewPassword('');
                    setDevOtpHint(null);
                    setError(null);
                    setIsSuccess(false);
                  }}
                  className="flex items-center gap-2 text-slate-500 hover:text-slate-900 mb-8 font-bold transition-colors dark:text-slate-400 dark:hover:text-white"
                >
                  <ArrowLeft size={20} />
                  {t('back_to_login')}
                </button>
                <div className="mb-10">
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white">{t('reset_password_title')}</h2>
                  <p className="mt-2 text-slate-500 dark:text-slate-400">{t('reset_password_subtitle')}</p>
                </div>

                {error && (
                  <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-400">
                    <AlertCircle size={20} />
                    <p className="text-sm font-medium">{error}</p>
                  </div>
                )}

                {forgotStep === 'request' ? (
                  <form onSubmit={handleForgot} className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('email')}</label>
                      <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={20} />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="your@email.com"
                          className="w-full rounded-2xl border-none bg-slate-50 py-4.5 pl-12 pr-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-lg font-bold text-white bg-blue-600 shadow-xl hover:bg-blue-700 transition-all dark:shadow-none"
                    >
                      {isLoading ? <Loader2 className="animate-spin" size={24} /> : t('send_reset_link')}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-6">
                    <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-3xl text-center dark:bg-emerald-900/20 dark:border-emerald-800">
                      <CheckCircle className="mx-auto text-emerald-500 mb-4" size={48} />
                      <h3 className="text-xl font-bold text-emerald-900 dark:text-emerald-400">OTP Sent</h3>
                      <p className="text-emerald-700 dark:text-emerald-500 mt-2">Please check your registered mobile number.</p>
                      {devOtpHint && (
                        <p className="mt-3 text-sm font-bold text-emerald-700 dark:text-emerald-400">Dev OTP: {devOtpHint}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">OTP</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="Enter 6-digit OTP"
                        className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">New Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">Confirm New Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-lg font-bold text-white bg-blue-600 shadow-xl hover:bg-blue-700 transition-all dark:shadow-none"
                    >
                      {isLoading ? <Loader2 className="animate-spin" size={24} /> : 'Reset Password'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('request');
                        setOtpCode('');
                        setNewPassword('');
                        setConfirmNewPassword('');
                        setDevOtpHint(null);
                        setError(null);
                        setIsSuccess(false);
                      }}
                      className="w-full rounded-2xl py-3 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Resend OTP
                    </button>
                  </form>
                )}
              </motion.div>
            )}

            {view === 'signup' && (
              <motion.div
                key="signup"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <button 
                  onClick={() => setView('login')}
                  className="flex items-center gap-2 text-slate-500 hover:text-slate-900 mb-8 font-bold transition-colors dark:text-slate-400 dark:hover:text-white"
                >
                  <ArrowLeft size={20} />
                  {t('back_to_login')}
                </button>
                <div className="mb-10">
                  <h2 className="text-3xl font-black text-slate-900 dark:text-white">{t('create_account_title')}</h2>
                  <p className="mt-2 text-slate-500 dark:text-slate-400">{t('create_account_subtitle')}</p>
                </div>

                {/* Role Selector in Signup */}
                <div className="mb-8 flex rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
                  {(!forcedPortal || forcedPortal === 'citizen') && (
                    <button
                      onClick={() => setActiveTab('citizen')}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-all ${
                        portalTab === 'citizen'
                          ? 'bg-white text-blue-600 shadow-lg dark:bg-slate-700 dark:text-blue-400'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                      }`}
                    >
                      <User size={16} />
                      {t('citizen_portal')}
                    </button>
                  )}
                  {(!forcedPortal || forcedPortal === 'municipal') && (
                    <button
                      onClick={() => setActiveTab('municipal')}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-all ${
                        portalTab === 'municipal'
                          ? 'bg-white text-rose-600 shadow-lg dark:bg-slate-700 dark:text-rose-400'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                      }`}
                    >
                      <Shield size={16} />
                      {t('municipal_dashboard')}
                    </button>
                  )}
                  {(!forcedPortal || forcedPortal === 'department') && (
                    <button
                      onClick={() => setActiveTab('department')}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-all ${
                        portalTab === 'department'
                          ? 'bg-white text-emerald-600 shadow-lg dark:bg-slate-700 dark:text-emerald-400'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                      }`}
                    >
                      <Shield size={16} />
                      {t('departments_login')}
                    </button>
                  )}
                </div>

                {error && (
                  <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-400">
                    <AlertCircle size={20} />
                    <p className="text-sm font-medium">{error}</p>
                  </div>
                )}

                {isSuccess ? (
                  <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-3xl text-center dark:bg-emerald-900/20 dark:border-emerald-800">
                    <CheckCircle className="mx-auto text-emerald-500 mb-4" size={48} />
                    <h3 className="text-xl font-bold text-emerald-900 dark:text-emerald-400">{t('success_title')}</h3>
                    <p className="text-emerald-700 dark:text-emerald-500 mt-2">{t('account_created_desc')}</p>
                  </div>
                ) : (
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('first_name')}</label>
                        <input
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('last_name')}</label>
                        <input
                          type="text"
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('email')}</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">Mobile Number</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91XXXXXXXXXX"
                        className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('password')}</label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 pr-12 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                        />
                        <button
                          type="button"
                          aria-label={t('password')}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                        >
                          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                    </div>

                    {portalTab === 'department' && (
                      <div className="space-y-2">
                        <label className="text-xs font-bold capitalize text-slate-400 ml-1 dark:text-slate-500">{t('select_department')}</label>
                        <select
                          required
                          value={selectedDept}
                          onChange={(e) => setSelectedDept(e.target.value)}
                          className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-emerald-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-emerald-400"
                        >
                          <option value="" disabled>{t('select_department')}</option>
                          <option value="pwd">{t('pwd_dept')}</option>
                          <option value="bses">{t('bses_dept')}</option>
                          <option value="djb">{t('djb_dept')}</option>
                          <option value="traffic_police">{t('traffic_police_dept')}</option>
                          <option value="forest_dept">{t('forest_dept')}</option>
                          <option value="fire_services">{t('fire_services_dept')}</option>
                          <option value="sanitation">{t('sanitation_dept')}</option>
                        </select>
                      </div>
                    )}

                    {portalTab !== 'citizen' && (
                      <div className="space-y-2">
                        <label htmlFor="staff-code" className="text-xs font-bold text-slate-400 ml-1 dark:text-slate-500">{t('staff_code')}</label>
                        <input
                          id="staff-code"
                          type="password"
                          required
                          autoComplete="off"
                          value={staffCode}
                          onChange={(e) => setStaffCode(e.target.value)}
                          className="w-full rounded-2xl border-none bg-slate-50 py-4 px-4 text-slate-900 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500 transition-all outline-none dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:focus:ring-blue-400"
                        />
                        <p className="ml-1 text-xs text-slate-500 dark:text-slate-400">{t('staff_code_hint')}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="mt-4 flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-lg font-bold text-white bg-blue-600 shadow-xl hover:bg-blue-700 transition-all dark:shadow-none"
                    >
                      {isLoading ? <Loader2 className="animate-spin" size={24} /> : t('create_account_button')}
                    </button>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

