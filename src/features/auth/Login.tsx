import { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Loader2, Mail } from 'lucide-react';
import { login, verifyOtp } from './authService';
import type { Session } from '../../types/domain';

export default function Login({ onSignedIn }: { onSignedIn: (s: Session) => void }) {
  const [email, setEmail] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [step, setStep] = useState<'credentials' | 'code'>('credentials');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (step === 'credentials') {
        const result = await login(email.trim().toLowerCase(), password);
        if ('token' in result) {
          onSignedIn(result);
        } else {
          setEmployeeId(result.employee_id ?? '');
          setChallengeId(result.challenge_id ?? '');
          setStep('code');
        }
      } else {
        onSignedIn(await verifyOtp(employeeId, code.trim(), challengeId));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const backToCredentials = () => {
    setStep('credentials');
    setCode('');
    setChallengeId('');
    setEmployeeId('');
    setError('');
  };

  return (
    <div className="min-h-screen w-full bg-[#0a1128] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#131d42] via-[#0a1128] to-[#050917] flex items-center justify-center p-4 sm:p-6 lg:p-10 font-['Poppins',sans-serif]">
      <div className="w-full max-w-[430px] sm:max-w-[490px] lg:max-w-[530px] bg-white rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)] border border-slate-100 p-6 sm:p-10 lg:p-12 transition-all">
        {/* Brand Logo & Subtitle */}
        <div className="flex flex-col items-center mb-7 sm:mb-9">
          <img
            src="/logo.png"
            alt="Archon Nell Incorporated"
            className="h-14 sm:h-20 lg:h-22 w-auto max-w-[280px] sm:max-w-[340px] lg:max-w-[380px] object-contain drop-shadow-sm"
          />
          <p className="mt-3 text-[13px] sm:text-[14.5px] font-medium text-slate-500 tracking-tight text-center">
            Performance &amp; Development Management
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={submit} noValidate className="space-y-4 sm:space-y-5">
          {step === 'credentials' ? (
            <>
              <div>
                <label htmlFor="email" className="block text-[13px] sm:text-[14px] font-semibold text-slate-700 mb-1.5 sm:mb-2">
                  Email
                </label>
                <div className="relative flex items-center">
                  <Mail size={19} className="absolute left-3.5 sm:left-4 text-slate-400 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    autoFocus
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    className="w-full pl-10 sm:pl-11 pr-4 py-2.5 sm:py-3.5 bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-[14px] sm:text-[15px] placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-[13px] sm:text-[14px] font-semibold text-slate-700 mb-1.5 sm:mb-2">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock size={19} className="absolute left-3.5 sm:left-4 text-slate-400 pointer-events-none" />
                  <input
                    id="password"
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 sm:pl-11 pr-11 py-2.5 sm:py-3.5 bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-[14px] sm:text-[15px] placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 outline-none transition-all"
                  />
                  <button
                    type="button"
                    className="absolute right-3 grid h-8 w-8 place-items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    onClick={() => setShow(v => !v)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    {show ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div>
                <label htmlFor="code" className="block text-[13px] sm:text-[14px] font-semibold text-slate-700 mb-1">
                  Verification code <span className="text-red-500">*</span>
                </label>
                <p className="text-[12.5px] sm:text-[13.5px] text-slate-500 mb-3">
                  We sent a 6-digit verification code to <strong>{email}</strong>.
                </p>
                <input
                  id="code"
                  autoFocus
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder="Enter 6-digit code"
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  className="w-full px-4 py-3 sm:py-3.5 bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900 text-[16px] sm:text-[18px] font-semibold tracking-widest text-center placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 outline-none transition-all"
                />
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13.5px] font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                onClick={backToCredentials}
              >
                <ArrowLeft size={14} />
                Use a different email
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-100 p-3.5 text-[13px] text-red-700" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || (step === 'credentials' ? (!email || !password) : code.length !== 6)}
            className="w-full mt-2 sm:mt-3 py-3 sm:py-3.5 px-5 bg-[#0a1128] hover:bg-[#121c3d] text-white text-[14px] sm:text-[15px] font-semibold rounded-xl shadow-md hover:shadow-lg flex items-center justify-center gap-2.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Please wait…</span>
              </>
            ) : (
              <>
                <span>{step === 'credentials' ? 'Sign In' : 'Verify & Sign In'}</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        {/* Footer Copyright */}
        <p className="mt-8 sm:mt-10 text-center text-[11.5px] sm:text-[12.5px] text-slate-400">
          &copy; 2026 Archon Nell. All rights reserved.
        </p>
      </div>
    </div>
  );
}
