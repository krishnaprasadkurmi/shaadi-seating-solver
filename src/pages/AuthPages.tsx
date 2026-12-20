import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { usePlatformStore } from '../store/usePlatformStore';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = loginSchema.extend({
  fullName: z.string().min(2, 'Enter your full name'),
});

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const login = usePlatformStore((s) => s.login);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'planner@shaadiseatingsolver.app', password: 'password123' },
  });

  const onSubmit = async (vals: z.infer<typeof loginSchema>) => {
    await login(vals.email, vals.password);
    navigate('/dashboard');
  };

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to manage your winter wedding seating plans.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field icon={Mail} label="Email" error={errors.email?.message}>
          <input {...register('email')} type="email" className="w-full rounded-2xl border border-purple-200/80 bg-white/90 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#783CEB]" />
        </Field>
        <Field icon={Lock} label="Password" error={errors.password?.message}>
          <input {...register('password')} type="password" className="w-full rounded-2xl border border-purple-200/80 bg-white/90 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#783CEB]" />
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-xs font-medium text-[#783CEB] hover:underline">
            Forgot password?
          </Link>
        </div>
        <button disabled={isSubmitting} className="btn-purple flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm">
          Sign In <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-[#6B5B78]">
        New planner?{' '}
        <Link to="/register" className="font-semibold text-[#783CEB] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
};

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const registerUser = usePlatformStore((s) => s.register);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (vals: z.infer<typeof registerSchema>) => {
    await registerUser(vals.fullName, vals.email, vals.password);
    navigate('/dashboard');
  };

  return (
    <AuthCard title="Create your planner account" subtitle="Amazon Cognito-ready authentication with instant local mode.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field icon={User} label="Full name" error={errors.fullName?.message}>
          <input {...register('fullName')} placeholder="Priya Sharma" className="w-full rounded-2xl border border-purple-200/80 bg-white/90 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#783CEB]" />
        </Field>
        <Field icon={Mail} label="Email" error={errors.email?.message}>
          <input {...register('email')} type="email" placeholder="priya@example.com" className="w-full rounded-2xl border border-purple-200/80 bg-white/90 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#783CEB]" />
        </Field>
        <Field icon={Lock} label="Password" error={errors.password?.message}>
          <input {...register('password')} type="password" placeholder="Min 6 characters" className="w-full rounded-2xl border border-purple-200/80 bg-white/90 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#783CEB]" />
        </Field>
        <button disabled={isSubmitting} className="btn-purple flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm">
          Create Account <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      <p className="mt-5 text-center text-xs text-[#6B5B78]">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-[#783CEB] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  return (
    <AuthCard title="Reset your password" subtitle="We'll send a recovery link via Amazon Cognito / email.">
      {sent ? (
        <div className="space-y-4 text-center text-sm">
          <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-800">
            Reset instructions sent to <strong>{email}</strong>.
          </div>
          <Link to="/login" className="btn-purple inline-flex rounded-full px-6 py-2.5 text-sm">
            Back to Login
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="space-y-4"
        >
          <Field icon={Mail} label="Account Email">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="planner@shaadiseatingsolver.app"
              className="w-full rounded-2xl border border-purple-200/80 bg-white/90 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#783CEB]"
            />
          </Field>
          <button className="btn-purple w-full rounded-full py-3 text-sm">Send Reset Link</button>
          <div className="text-center">
            <Link to="/login" className="text-xs font-medium text-[#783CEB] hover:underline">
              Return to login
            </Link>
          </div>
        </form>
      )}
    </AuthCard>
  );
};

function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass-card grid w-full max-w-4xl overflow-hidden rounded-[32px] md:grid-cols-2">
        <div className="relative hidden min-h-[460px] md:block">
          <img src="/images/hero-wedding-easel.jpg" alt="Wedding hall" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#25142F]/90 via-[#25142F]/35 to-transparent p-8 flex flex-col justify-between">
            <BrandLogo light />
            <div>
              <h2 className="text-2xl font-bold text-white">Perfect Seating. Happier Celebration.</h2>
              <p className="mt-2 text-xs text-white/80">
                Keep grandparents warm, wheelchair routes clear, and rival uncles happily apart.
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-center p-8 sm:p-10">
          <div className="mb-6 md:hidden">
            <BrandLogo />
          </div>
          <h1 className="text-2xl font-bold text-[#21152E]">{title}</h1>
          <p className="mt-1 mb-6 text-xs text-[#6B5B78]">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

function Field({
  icon: Icon,
  label,
  error,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-[#21152E]">{label}</label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#783CEB]" />
        {children}
      </div>
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
