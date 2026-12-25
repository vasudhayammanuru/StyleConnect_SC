import React, { useState } from 'react';
import { ChevronLeft, Scissors, X } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'rose';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap shrink-0 rounded-2xl transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#681E2B]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-[#681E2B] text-[#FAF7F2] hover:bg-[#4E141F] shadow-sm shadow-[#681E2B]/15',
    secondary: 'bg-[#F2ECE3] text-[#241C19] hover:bg-[#E8DFD3]',
    rose: 'bg-[#F3E8E6] text-[#681E2B] hover:bg-[#EAD8D5]',
    outline: 'bg-transparent text-[#241C19] border border-[#D8CCBC] hover:bg-[#F2ECE3]/60',
    ghost: 'bg-transparent text-[#4F423B] hover:bg-[#F2ECE3]/70 hover:text-[#241C19]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[40px] px-4 text-xs',
    md: 'min-h-[46px] px-5 text-sm',
    lg: 'min-h-[52px] px-6 text-sm',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function InputField({ label, error, className = '', id, ...props }: InputFieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-xs font-medium text-[#4F423B]">
        {label}
      </label>
      <input
        id={inputId}
        className={`w-full min-h-[48px] px-4 rounded-2xl bg-[#FFFDF9] border text-sm text-[#241C19] placeholder:text-[#9C8D84] transition-colors focus:outline-none focus:ring-2 focus:ring-[#681E2B]/20 focus:border-[#681E2B] ${
          error ? 'border-[#9B2C2C]' : 'border-[#DFD5C7]'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[#9B2C2C]">{error}</p>}
    </div>
  );
}

interface TextAreaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export function TextAreaField({ label, error, className = '', id, ...props }: TextAreaFieldProps) {
  const fieldId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-xs font-medium text-[#4F423B]">
        {label}
      </label>
      <textarea
        id={fieldId}
        className={`w-full min-h-[96px] p-4 rounded-2xl bg-[#FFFDF9] border text-sm text-[#241C19] placeholder:text-[#9C8D84] transition-colors resize-y focus:outline-none focus:ring-2 focus:ring-[#681E2B]/20 focus:border-[#681E2B] ${
          error ? 'border-[#9B2C2C]' : 'border-[#DFD5C7]'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[#9B2C2C]">{error}</p>}
    </div>
  );
}

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  fallbackGradient?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSubtitle,
  fallbackGradient = 'from-[#E8DFD3] via-[#F2ECE3] to-[#E6D4D1]',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br ${fallbackGradient} text-center p-5 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-full bg-[#FFFDF9]/80 flex items-center justify-center text-[#681E2B] mb-2.5 shadow-sm">
          <Scissors className="w-5 h-5 stroke-[1.5]" />
        </div>
        {fallbackTitle && (
          <p className="font-display text-lg font-semibold text-[#241C19] leading-snug max-w-[180px]">
            {fallbackTitle}
          </p>
        )}
        {fallbackSubtitle && (
          <p className="text-xs text-[#6E5F57] mt-1">{fallbackSubtitle}</p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function Avatar({
  name,
  src,
  size = 'md',
  className = '',
}: {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const sizes = {
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
  };

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizes[size]} rounded-full object-cover object-top shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size]} rounded-full bg-[#EBDAD7] text-[#681E2B] font-display font-semibold flex items-center justify-center shrink-0 ${className}`}
      aria-label={name}
    >
      {initials || 'SC'}
    </div>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close sheet"
        className="absolute inset-0 bg-[#241C19]/45 backdrop-blur-[2px] animate-sc-fade-in cursor-pointer"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full max-w-xl max-h-[90vh] flex flex-col bg-[#FAF7F2] rounded-t-3xl lg:rounded-3xl shadow-2xl shadow-[#241C19]/20 animate-sc-slide-up overflow-hidden"
      >
        <div className="lg:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-[#D8CCBC]" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 pt-3 pb-4 border-b border-[#E8DFD3] shrink-0">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#241C19] leading-tight">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-[#6E5F57] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-[#4F423B] hover:bg-[#F2ECE3] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 pb-8">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8]">
      <div className="w-12 h-12 rounded-2xl bg-[#F2ECE3] text-[#681E2B] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-display text-2xl font-semibold text-[#241C19]">{title}</h3>
      <p className="text-sm text-[#6E5F57] max-w-sm mt-1.5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="mt-5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-24 rounded-3xl bg-[#EFE7DC] animate-sc-skeleton"
        />
      ))}
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[60] pointer-events-none px-4">
      <div className="bg-[#241C19] text-[#FAF7F2] px-5 py-3 rounded-2xl text-sm font-medium shadow-lg shadow-[#241C19]/20 whitespace-nowrap animate-sc-fade-up">
        {message}
      </div>
    </div>
  );
}

export function BrandAppIcon({
  size = 'md',
  className = '',
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const sizes = {
    xs: 'w-7 h-7',
    sm: 'w-9 h-9',
    md: 'w-14 h-14',
    lg: 'w-24 h-24',
    xl: 'w-28 h-28 sm:w-32 sm:h-32',
  };
  return (
    <span
      className={`inline-block shrink-0 overflow-hidden rounded-[23%] bg-[#FFF4E8] shadow-sm shadow-[#241C19]/10 ${sizes[size]} ${className}`}
    >
      <img
        src="/assets/aistudio/Elegant_Blush_SC_Shopping_Bag_Icon_b8e36933.png"
        alt="StyleConnect app icon"
        className="w-full h-full object-cover scale-[1.05]"
      />
    </span>
  );
}

export function BrandLogoEmblem({
  size = 'lg',
  className = '',
}: {
  size?: 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const sizes = {
    md: 'w-32 h-32',
    lg: 'w-56 h-56 sm:w-64 sm:h-64',
    xl: 'w-64 h-64 sm:w-72 sm:h-72',
  };
  return (
    <span
      className={`inline-block shrink-0 overflow-hidden rounded-[24%] bg-[#FFF4E8] shadow-lg shadow-[#681E2B]/10 ${sizes[size]} ${className}`}
    >
      <img
        src="/assets/aistudio/StyleConnect_Fashion_Emblem_cb3514e8.png"
        alt="StyleConnect emblem logo"
        className="w-full h-full object-cover scale-[1.05]"
      />
    </span>
  );
}

export function BrandWordmark({
  light = false,
  size = 'md',
  showIcon = false,
}: {
  light?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}) {
  const sizes = {
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-4xl sm:text-5xl',
  };
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0">
      {showIcon && <BrandAppIcon size={size === 'lg' ? 'md' : 'xs'} />}
      <span
        className={`font-display font-semibold tracking-tight whitespace-nowrap shrink-0 ${sizes[size]} ${
          light ? 'text-[#FAF7F2]' : 'text-[#241C19]'
        }`}
      >
        Style<span className={light ? 'text-[#E3B7B2]' : 'text-[#681E2B]'}>Connect</span>
      </span>
    </span>
  );
}

export function BackButton({ onClick, label = 'Back' }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 min-h-[44px] pr-3 -ml-1.5 text-sm font-medium text-[#4F423B] hover:text-[#241C19] transition-colors cursor-pointer whitespace-nowrap shrink-0"
    >
      <ChevronLeft className="w-5 h-5" />
      <span>{label}</span>
    </button>
  );
}
