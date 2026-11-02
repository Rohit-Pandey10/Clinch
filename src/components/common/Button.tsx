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
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-control transition-all duration-120 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-mac-accent disabled:opacity-40 disabled:cursor-not-allowed select-none text-[13px]';

  const sizeStyles = {
    sm: 'text-xs px-2.5 py-1 gap-1.5 h-7',
    md: 'text-[13px] px-3.5 py-1.5 gap-2 h-9',
    lg: 'text-[14px] px-5 py-2 gap-2.5 h-10 shadow-sm font-semibold',
  };

  const variantStyles = {
    primary: 'bg-mac-accent hover:bg-mac-accent-hover active:bg-mac-accent-active text-white shadow-sm border border-black/10 dark:border-white/15',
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
