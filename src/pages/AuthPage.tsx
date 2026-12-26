import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Camera, CheckCircle2, KeyRound, Mail, Sparkles } from 'lucide-react';
import { authApi, backendMode, uploadsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ACCOUNT_IDENTITIES } from '../utils/constants';
import { Avatar, Badge, BrandLogo, Button, Card, TagInput, ThemeToggle } from '../components/ui/Primitives';
import { ImageCropperModal } from '../components/ui/ImageCropperModal';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset' | 'verify';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = (searchParams.get('mode') as AuthMode) || 'login';
  const redirect = searchParams.get('redirect') || '/feed';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [accountIdentity, setAccountIdentity] = useState('developer');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [country, setCountry] = useState('India');
  const [education, setEducation] = useState('');
  const [profession, setProfession] = useState('');
  const [skills, setSkills] = useState<string[]>(['React', 'TypeScript']);
  const [interests, setInterests] = useState<string[]>(['Startups', 'AI']);

  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devNotice, setDevNotice] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState('');

  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.login(identifier, password);
      await refreshUser();
      showToast('Welcome back to BUILDNEST.', 'success');
      navigate(redirect);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!fullName.trim() || !username.trim() || !email.trim() || signupPassword.length < 8) {
        showToast('Please fill name, username, email, and a password (min 8 chars).', 'error');
        return;
      }
      setStep(2);
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.signup({
        full_name: fullName,
        username: username.toLowerCase().trim(),
        email,
        password: signupPassword,
        avatar_url: avatarUrl,
        city,
        state: stateName,
        country,
        education,
        profession,
        skills,
        interests,
        account_identity: accountIdentity,
      });
      await refreshUser();
      if (res.dev_verification_code) {
        setDevNotice(`Local verification code: ${res.dev_verification_code}`);
        setVerifyCode(res.dev_verification_code);
        setMode('verify');
        showToast('Account created! Verify your email or continue to onboarding.', 'success');
      } else {
        showToast('Account created! Welcome to BUILDNEST.', 'success');
        navigate('/onboarding');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(resetEmail);
      showToast(res.message, 'info');
      if (res.dev_reset_code) {
        setDevNotice(`Local dev reset code: ${res.dev_reset_code}`);
        setResetCode(res.dev_reset_code);
      }
      setMode('reset');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to request reset', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.resetPassword(resetCode, newPassword);
      showToast('Password updated! Please sign in with your new password.', 'success');
      setDevNotice(null);
      setMode('login');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reset password', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.verifyEmail(verifyCode);
      await refreshUser();
      showToast('Email verified successfully!', 'success');
      navigate('/onboarding');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarCropped = async (file: File) => {
    setCropFile(null);
    try {
      const uploaded = await uploadsApi.uploadFile(file);
      setAvatarUrl(uploaded.url);
      showToast('Profile photo ready!', 'success');
    } catch {
      const reader = new FileReader();
      reader.onload = () => setAvatarUrl(String(reader.result));
      reader.readAsDataURL(file);
    }
  };

  const fillDemoAccount = async (demoEmail: string, pass: string) => {
    setLoading(true);
    try {
      await authApi.login(demoEmail, pass);
      await refreshUser();
      showToast('Signed into local demonstration account.', 'info');
      navigate('/feed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Demo login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bn-bg)] text-[var(--bn-text)] flex flex-col lg:flex-row">
      {/* Left Editorial Smoky Black + Olive Drab + Bone Showcase */}
      <div className="lg:w-5/12 p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-gradient-to-br from-[#21221A] via-[#171812] to-[#11120D] text-[#FFFBF4] border-b lg:border-b-0 lg:border-r border-[#D8CFBC]/18 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#D8CFBC]/14 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#565449]/30 blur-[90px]" />
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BrandLogo />
            </div>
            <ThemeToggle compact />
          </div>
          <div className="mt-10 space-y-4">
            <Badge variant="gold">
              <Sparkles className="w-3 h-3" />
              BUILDNEST · Startup & Builder Network
            </Badge>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[#FFFBF4]">
              Where Ideas Meet <span className="font-editorial italic font-normal text-4xl sm:text-5xl text-[#D8CFBC]">Builders.</span>
            </h1>
            <p className="text-sm sm:text-base text-[#9E9B8B] leading-relaxed max-w-md">
              Discover startups, share visual build stories and coding reels, recruit collaborators with transparent
              compensation, and chat live in BUILDNEST WORLD.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-8 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-[#1C1D16]/90 border border-[#D8CFBC]/15 p-3.5">
              <p className="font-semibold text-[#D8CFBC]">Visual Stories & Reels</p>
              <p className="text-[#9E9B8B] mt-1">Showcase MVPs, robotics, AI & student builds.</p>
            </div>
            <div className="rounded-2xl bg-[#1C1D16]/90 border border-[#D8CFBC]/15 p-3.5">
              <p className="font-semibold text-[#FFFBF4]">Open Roles & Teams</p>
              <p className="text-[#9E9B8B] mt-1">Co-founders, interns, paid & equity openings.</p>
            </div>
          </div>

          {backendMode === 'local_sqlite' && (
            <div className="rounded-2xl bg-[#141510]/90 border border-[#D8CFBC]/15 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#FFFBF4]">Local Demo Accounts (Demo Showcase)</p>
                <Badge variant="demo">Local Dev Mode</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoAccount('aarav.demo@buildnest.local', 'BuildNestDemo@2026')}
                  className="text-[11px] px-2.5 py-1.5 rounded-lg bg-[#26271F] hover:bg-[#D8CFBC] hover:text-[#11120D] text-[#FFFBF4] border border-[#565449]/60 transition-colors cursor-pointer"
                >
                  Aarav (Founder · Navi Mumbai)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('rohan.demo@buildnest.local', 'BuildNestDemo@2026')}
                  className="text-[11px] px-2.5 py-1.5 rounded-lg bg-[#26271F] hover:bg-[#D8CFBC] hover:text-[#11120D] text-[#FFFBF4] border border-[#565449]/60 transition-colors cursor-pointer"
                >
                  Rohan (Student · Pune)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('admin@buildnest.local', 'BuildNestAdmin@2026')}
                  className="text-[11px] px-2.5 py-1.5 rounded-lg bg-[#26271F] hover:bg-[#D8CFBC] hover:text-[#11120D] border border-[#D8CFBC]/45 text-[#D8CFBC] transition-colors cursor-pointer"
                >
                  Platform Admin Demo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg">
          <Card className="p-6 sm:p-8 space-y-6">
            {(mode === 'login' || mode === 'signup') && (
              <div className="grid grid-cols-2 p-1 rounded-xl bn-surface-secondary">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setStep(1);
                  }}
                  className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'login' ? 'bn-teal-gradient text-[#F7FAFC]' : 'text-[var(--bn-text-muted)] hover:text-[var(--bn-text)]'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setStep(1);
                  }}
                  className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'signup' ? 'bn-teal-gradient text-[#F7FAFC]' : 'text-[var(--bn-text-muted)] hover:text-[var(--bn-text)]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {devNotice && (
              <div className="rounded-xl bg-[var(--bn-teal-tint)] border border-[var(--bn-teal)]/45 px-4 py-3 text-xs text-[var(--bn-text)]">
                {devNotice}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold">Welcome back</h2>
                  <p className="text-xs text-[var(--bn-text-muted)] mt-0.5">
                    Sign in with your email or username to continue building.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1.5">
                    Email or Username
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="you@domain.com or username"
                    className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-[var(--bn-text-secondary)]">Password</label>
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-xs text-[var(--bn-teal-secondary)] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <Button type="submit" loading={loading} className="w-full py-2.5">
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            )}

            {mode === 'signup' && (
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-xl font-bold">Join BUILDNEST</h2>
                    <p className="text-xs text-[var(--bn-text-muted)]">
                      Step {step} of 2 · {step === 1 ? 'Account credentials & identity' : 'Location, skills & interests'}
                    </p>
                  </div>
                  <Badge variant="gold">Step {step}/2</Badge>
                </div>

                {step === 1 ? (
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-4">
                      <Avatar src={avatarUrl} name={fullName || 'New Builder'} size="lg" />
                      <div>
                        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs font-medium cursor-pointer hover:border-[var(--bn-teal)]">
                          <Camera className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                          Upload & Crop Photo
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) setCropFile(f);
                            }}
                          />
                        </label>
                        <p className="text-[11px] text-[var(--bn-text-muted)] mt-1">Optional · PNG or JPG</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Full Name</label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g., Priya Sharma"
                          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Username</label>
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                          placeholder="priya_builds"
                          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Email</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="priya@example.com"
                        className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
                        Password (min 8 characters)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="Create a strong password"
                        className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1.5">
                        I am joining as a
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {ACCOUNT_IDENTITIES.map((id) => (
                          <button
                            key={id.value}
                            type="button"
                            onClick={() => setAccountIdentity(id.value)}
                            className={`px-2.5 py-2 rounded-xl text-xs font-medium border text-left cursor-pointer transition-colors ${
                              accountIdentity === id.value
                                ? 'bn-teal-gradient border-[var(--bn-teal)] text-[#F7FAFC]'
                                : 'bn-surface-secondary text-[var(--bn-text-secondary)] hover:border-[var(--bn-teal)]'
                            }`}
                          >
                            {id.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Button type="submit" className="w-full py-2.5">
                      Continue to Profile Details
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">City</label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Navi Mumbai"
                          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">State</label>
                        <input
                          type="text"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          placeholder="Maharashtra"
                          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Country</label>
                        <input
                          type="text"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          placeholder="India"
                          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Education</label>
                        <input
                          type="text"
                          value={education}
                          onChange={(e) => setEducation(e.target.value)}
                          placeholder="B.Tech CS / IIT / Self-taught"
                          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
                          Profession / Role
                        </label>
                        <input
                          type="text"
                          value={profession}
                          onChange={(e) => setProfession(e.target.value)}
                          placeholder="Full-Stack Developer"
                          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <TagInput label="Skills" values={skills} onChange={setSkills} placeholder="e.g., Python, Figma, ROS2" />
                    <TagInput label="Interests" values={interests} onChange={setInterests} placeholder="e.g., Robotics, FinTech, Open Source" />

                    <div className="flex gap-2.5 pt-1">
                      <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                        Back
                      </Button>
                      <Button type="submit" loading={loading} className="flex-1">
                        Create BUILDNEST Account
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <div className="flex items-center gap-2 text-[var(--bn-teal-secondary)]">
                  <KeyRound className="w-5 h-5" />
                  <h2 className="font-display text-lg font-bold text-[var(--bn-text)]">Forgot Password</h2>
                </div>
                <p className="text-xs text-[var(--bn-text-muted)]">
                  Enter your registered email address to receive a password reset code.
                </p>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
                />
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" onClick={() => setMode('login')}>
                    Back
                  </Button>
                  <Button type="submit" loading={loading} className="flex-1">
                    Send Reset Code
                  </Button>
                </div>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4">
                <h2 className="font-display text-lg font-bold">Reset Your Password</h2>
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="Reset code"
                  className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm font-mono"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
                />
                <Button type="submit" loading={loading} className="w-full">
                  Update Password
                </Button>
              </form>
            )}

            {mode === 'verify' && (
              <form onSubmit={handleVerifyEmail} className="space-y-4">
                <div className="flex items-center gap-2 text-[var(--bn-teal-secondary)]">
                  <Mail className="w-5 h-5" />
                  <h2 className="font-display text-lg font-bold text-[var(--bn-text)]">Verify Your Email</h2>
                </div>
                <p className="text-xs text-[var(--bn-text-muted)]">
                  Enter the verification code to mark your email as verified, or skip straight to onboarding.
                </p>
                <input
                  type="text"
                  required
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="Verification code"
                  className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm font-mono"
                />
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" onClick={() => navigate('/onboarding')}>
                    Skip for now
                  </Button>
                  <Button type="submit" loading={loading} className="flex-1">
                    <CheckCircle2 className="w-4 h-4" />
                    Verify & Continue
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </motion.div>
      </div>

      <ImageCropperModal
        open={Boolean(cropFile)}
        file={cropFile}
        onClose={() => setCropFile(null)}
        onCropComplete={handleAvatarCropped}
      />
    </div>
  );
}
