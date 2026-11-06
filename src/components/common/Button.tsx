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
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-[8px] transition-all duration-120 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-mac-accent disabled:opacity-40 disabled:cursor-not-allowed select-none text-[13px]';

  const sizeStyles = {
    sm: 'text-xs px-3 h-8 gap-1.5',
    md: 'text-[13px] px-4 h-[34px] gap-2',
    lg: 'text-[13px] px-5 h-9 gap-2 shadow-sm font-medium',
  };

  const variantStyles = {
    primary: 'bg-gradient-to-b from-[#007AFF] to-[#0066D6] dark:from-[#0A84FF] dark:to-[#0071E3] hover:brightness-105 active:brightness-95 text-white shadow-sm border border-black/10 dark:border-white/10',
    secondary: 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-mac-text border border-black/10 dark:border-white/15 shadow-xs',
    outline: 'border border-mac-separator-strong hover:bg-black/5 dark:hover:bg-white/10 text-mac-text',
    ghost: 'text-mac-secondary hover:text-mac-text hover:bg-black/5 dark:hover:bg-white/10',
    danger: 'bg-danger hover:opacity-90 active:opacity-100 text-white shadow-sm border border-black/10',
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        leftIcon
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
};
