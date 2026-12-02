import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Sparkles, UserCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';

export function AuthPage() {
  const { user, login, register } = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';

  const [mode, setMode] = useState<'login' | 'register'>(
    searchParams.get('mode') === 'register' ? 'register' : 'login'
  );
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      navigate(redirect, { replace: true });
    }
  }, [user, navigate, redirect]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && !consentAccepted) {
      setError('Please accept our Terms & Conditions and Privacy Policy to create an account.');
      return;
    }

    setSubmitting(true);

    const res =
      mode === 'login'
        ? await login(email, password)
        : await register({
            fullName,
            email,
            phone,
            password,
            consentAccepted,
            marketingOptIn,
          });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
      return;
    }
    navigate(redirect, { replace: true });
  };

  const fillDemoCredentials = () => {
    setMode('login');
    setEmail('ayesha@example.pk');
    setPassword('Treasure2026!');
    setError('');
  };

  return (
    <div className="section-py-compact px-4">
      <SeoHead
        title={mode === 'login' ? 'Sign In — Ash & Treasures' : 'Create Account — Ash & Treasures'}
        description="Sign in to your Ash & Treasures account to save your shopping bag, delivery addresses, and preferred payment methods."
      />

      <div className="max-w-md mx-auto bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-5 sm:space-y-6 boutique-shadow">
        <div className="text-center space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C]">
            Ash &amp; Treasures Client Account
          </p>
          <h1 className="fluid-section-title font-medium text-[#263B32]">
            {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
          </h1>
          <p className="text-xs text-[#57534E]">
            Keep your shopping bag synced, save delivery addresses, and store preferred payment
            methods for effortless checkout.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 p-1 bg-[#F8F5EF] border border-[#E8DDCC] rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[40px] py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'login'
                ? 'bg-[#263B32] text-white'
                : 'text-[#57534E] hover:text-[#263B32]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[40px] py-2 text-xs font-semibold rounded-md transition-colors ${
              mode === 'register'
                ? 'bg-[#263B32] text-white'
                : 'text-[#57534E] hover:text-[#263B32]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ayesha Siddiqui"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                />
              </div>

              <div>
                <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#263B32] mb-1.5">
                  Phone / WhatsApp Number
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#263B32] mb-1.5">
              Email Address *
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-[#263B32] mb-1.5">
              Password *
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="w-11 h-11 flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#263B32]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div className="p-4 rounded-xl bg-[#FCF9F3] border border-[#E8DDCC] space-y-3.5">
              <label className="flex items-start gap-2.5 text-xs text-[#57534E] leading-relaxed cursor-pointer">
                <input
                  id="auth-consent"
                  type="checkbox"
                  required
                  checked={consentAccepted}
                  onChange={(e) => {
                    setConsentAccepted(e.target.checked);
                    if (e.target.checked && error) setError('');
                  }}
                  className="mt-0.5 accent-[#263B32] w-4 h-4 shrink-0"
                />
                <span>
                  I accept the{' '}
                  <Link
                    to="/terms"
                    target="_blank"
                    className="text-[#263B32] font-semibold underline underline-offset-2"
                  >
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy-policy"
                    target="_blank"
                    className="text-[#263B32] font-semibold underline underline-offset-2"
                  >
                    Privacy Policy
                  </Link>
                  , which serves as my consent to create and maintain my Ash &amp; Treasures account.{' '}
                  <span className="text-[#93000a] font-semibold">*</span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 pt-3 border-t border-[#E8DDCC]/80 text-xs text-[#57534E] leading-relaxed cursor-pointer">
                <input
                  id="auth-marketing-opt-in"
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-0.5 accent-[#263B32] w-4 h-4 shrink-0"
                />
                <span>
                  I agree to receive marketing emails and messages regarding latest product listings
                  and discount offers.
                </span>
              </label>

              {!consentAccepted && (
                <p className="text-[11px] text-[#725B2C] font-medium">
                  Please accept the Terms &amp; Conditions and Privacy Policy above before creating
                  your account.
                </p>
              )}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-[#ffdad6] text-[#93000a] text-xs font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || (mode === 'register' && !consentAccepted)}
            className="w-full h-12 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4 text-[#B69A65]" />
            {submitting
              ? mode === 'login'
                ? 'Signing In...'
                : 'Creating Account...'
              : mode === 'login'
              ? 'Sign In & Sync Bag'
              : 'Create Account'}
          </button>
        </form>

        {/* Demo Account Convenience Box */}
        <div className="pt-4 border-t border-[#E8DDCC] space-y-2.5">
          <div className="flex flex-col min-[360px]:flex-row items-start min-[360px]:items-center justify-between gap-3 bg-[#FCF9F3] border border-[#E8DDCC] rounded-xl p-3.5">
            <div className="text-xs text-[#57534E] min-w-0">
              <div className="font-semibold text-[#263B32] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                Demo Customer Account
              </div>
              <div className="mt-0.5 break-all">ayesha@example.pk · Saved address &amp; JazzCash</div>
            </div>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32] hover:bg-[#E8DDCC]/40 whitespace-nowrap shrink-0 inline-flex items-center gap-1 self-end min-[360px]:self-auto"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Use Demo
            </button>
          </div>
          <p className="text-center text-xs text-[#57534E]">
            Prefer guest checkout?{' '}
            <Link to="/shop" className="text-[#263B32] font-semibold underline underline-offset-4">
              Continue browsing
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
