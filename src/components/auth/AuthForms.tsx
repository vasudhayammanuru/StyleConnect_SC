import React, { useState } from 'react';
import { SPECIALIZATIONS } from '../../data/seed';
import { validateLogin, validateRegister, type LoginInput, type RegisterInput } from '../../services/authService';
import type { Specialization, UserRole } from '../../types/models';
import { BackButton, BrandWordmark, Button, InputField } from '../ui/primitives';

interface LoginScreenProps {
  defaultRole: UserRole;
  onSubmit: (input: LoginInput) => Promise<void>;
  onGoRegister: () => void;
  onBack: () => void;
}

export function LoginScreen({ defaultRole, onSubmit, onGoRegister, onBack }: LoginScreenProps) {
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [email, setEmail] = useState(
    defaultRole === 'designer' ? 'ananya@raoatelier.in' : 'priya.sharma@example.com'
  );
  const [password, setPassword] = useState('style2026');
  const [error, setError] = useState<{ field: string; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRoleToggle = (nextRole: UserRole) => {
    setRole(nextRole);
    setEmail(nextRole === 'designer' ? 'ananya@raoatelier.in' : 'priya.sharma@example.com');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateLogin({ email, password, role });
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ email, password, role });
    } catch (err) {
      setError({
        field: 'form',
        message: err instanceof Error ? err.message : 'Unable to sign in right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] px-5 sm:px-8 py-6 flex flex-col">
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <BackButton onClick={onBack} />
        <BrandWordmark size="sm" showIcon />
      </div>

      <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-center py-8 animate-sc-fade-up">
        <div className="space-y-2 mb-7">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19]">
            Welcome back
          </h1>
          <p className="text-sm text-[#6E5F57]">
            Sign in to continue your consultations and lookboards.
          </p>
        </div>

        {/* Role segmented control */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2ECE3] rounded-2xl mb-6">
          {(['customer', 'designer'] as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => handleRoleToggle(r)}
              className={`min-h-[42px] rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                role === r
                  ? 'bg-[#FFFDF9] text-[#241C19] shadow-sm'
                  : 'text-[#6E5F57] hover:text-[#241C19]'
              }`}
            >
              {r === 'customer' ? 'Customer' : 'Designer'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <InputField
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            error={error?.field === 'email' ? error.message : undefined}
            autoComplete="email"
          />
          <InputField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            error={error?.field === 'password' ? error.message : undefined}
            autoComplete="current-password"
          />

          {error?.field === 'form' && (
            <p className="text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#F2CCCC] rounded-xl px-3.5 py-2.5">
              {error.message}
            </p>
          )}

          <Button type="submit" fullWidth size="lg" disabled={submitting} className="mt-2">
            {submitting ? 'Signing in…' : `Log in as ${role === 'designer' ? 'Designer' : 'Customer'}`}
          </Button>
        </form>

        <p className="text-center text-sm text-[#6E5F57] mt-7">
          New to StyleConnect?{' '}
          <button
            type="button"
            onClick={onGoRegister}
            className="text-[#681E2B] font-medium hover:underline cursor-pointer"
          >
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}

interface RegisterScreenProps {
  defaultRole: UserRole;
  onSubmit: (input: RegisterInput) => Promise<void>;
  onGoLogin: () => void;
  onBack: () => void;
}

export function RegisterScreen({
  defaultRole,
  onSubmit,
  onGoLogin,
  onBack,
}: RegisterScreenProps) {
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [studioName, setStudioName] = useState('');
  const [preferredStyles, setPreferredStyles] = useState<Specialization[]>(['Ethnic Wear']);
  const [error, setError] = useState<{ field: string; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleStyle = (spec: Specialization) => {
    setPreferredStyles((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateRegister({
      name,
      email,
      password,
      city,
      role,
      studioName,
      preferredStyles,
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        name,
        email,
        password,
        city,
        role,
        studioName,
        preferredStyles,
      });
    } catch (err) {
      setError({
        field: 'form',
        message: err instanceof Error ? err.message : 'Unable to create account right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] px-5 sm:px-8 py-6 flex flex-col">
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <BackButton onClick={onBack} />
        <BrandWordmark size="sm" showIcon />
      </div>

      <div className="max-w-md w-full mx-auto py-8 animate-sc-fade-up">
        <div className="space-y-2 mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19]">
            {role === 'designer' ? 'Create designer profile' : 'Create your account'}
          </h1>
          <p className="text-sm text-[#6E5F57]">
            {role === 'designer'
              ? 'Join independent designers and students offering personalized styling.'
              : 'Get matched with personal fashion designers for any occasion.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2ECE3] rounded-2xl mb-6">
          {(['customer', 'designer'] as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`min-h-[42px] rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                role === r
                  ? 'bg-[#FFFDF9] text-[#241C19] shadow-sm'
                  : 'text-[#6E5F57] hover:text-[#241C19]'
              }`}
            >
              {r === 'customer' ? 'Customer' : 'Designer'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <InputField
            label="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={role === 'designer' ? 'e.g. Kavya Menon' : 'e.g. Priya Sharma'}
            error={error?.field === 'name' ? error.message : undefined}
          />
          {role === 'designer' && (
            <InputField
              label="Studio or label name (optional)"
              value={studioName}
              onChange={(e) => setStudioName(e.target.value)}
              placeholder="e.g. Menon Atelier"
            />
          )}
          <InputField
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            error={error?.field === 'email' ? error.message : undefined}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Mumbai"
              error={error?.field === 'city' ? error.message : undefined}
            />
            <InputField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6+ characters"
              error={error?.field === 'password' ? error.message : undefined}
            />
          </div>

          <div className="space-y-2 pt-1">
            <span className="block text-xs font-medium text-[#4F423B]">
              {role === 'designer' ? 'Your specializations' : 'Styles you love'}
            </span>
            <div className="flex flex-wrap gap-2">
              {SPECIALIZATIONS.map((spec) => {
                const selected = preferredStyles.includes(spec);
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => toggleStyle(spec)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[#681E2B] text-[#FAF7F2]'
                        : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
                    }`}
                  >
                    {spec}
                  </button>
                );
              })}
            </div>
          </div>

          {error?.field === 'form' && (
            <p className="text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#F2CCCC] rounded-xl px-3.5 py-2.5">
              {error.message}
            </p>
          )}

          <Button type="submit" fullWidth size="lg" disabled={submitting} className="mt-2">
            {submitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <p className="text-center text-sm text-[#6E5F57] mt-6">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onGoLogin}
            className="text-[#681E2B] font-medium hover:underline cursor-pointer"
          >
            Log in
          </button>
        </p>
      </div>
    </div>
  );
}
