import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center rounded-control transition-all duration-120 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent-text)] disabled:opacity-40 disabled:cursor-not-allowed select-none active:scale-[0.985]';

  const sizeStyles = {
    sm: 'text-xs px-3 h-8 gap-1.5 font-medium',
    md: 'font-label text-label-lg px-4 h-[40px] gap-2',
    lg: 'font-label text-label-lg px-5 h-[48px] gap-2.5 shadow-sm',
  };

  const variantStyles = {
    primary: 'bg-[var(--primary)] text-[var(--primary-fg)] font-semibold hover:bg-[var(--primary-hover)] border border-transparent shadow-sm',
    secondary: 'bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-1)] hover:bg-[var(--bg-hover)] font-semibold',
    outline: 'border border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-[var(--text-1)] font-medium',
    ghost: 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--bg-hover)] font-medium',
    danger: 'bg-[var(--danger-fg)] text-[var(--danger-on)] hover:opacity-90 active:opacity-100 font-semibold shadow-sm',
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        leftIcon
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
};
