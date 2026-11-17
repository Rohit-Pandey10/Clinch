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
  const baseStyles = 'inline-flex items-center justify-center rounded-btn transition-all duration-120 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-accent disabled:opacity-40 disabled:cursor-not-allowed select-none active:scale-[0.985]';

  const sizeStyles = {
    sm: 'text-xs px-3 h-8 gap-1.5 font-medium',
    md: 'text-base px-4 h-[36px] sm:h-[36px] gap-2 font-medium',
    lg: 'text-base px-5 h-[48px] sm:h-[40px] gap-2 shadow-sm font-semibold',
  };

  const variantStyles = {
    primary: 'bg-accent hover:brightness-105 active:brightness-95 text-white shadow-[0_1px_2px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.25)] border border-transparent font-semibold',
    secondary: 'bg-bg-inset hover:bg-black/10 dark:hover:bg-white/10 text-text-1 border border-border shadow-xs font-medium',
    outline: 'border border-border-strong hover:bg-bg-inset text-text-1 font-medium',
    ghost: 'text-text-2 hover:text-text-1 hover:bg-bg-inset font-medium',
    danger: 'bg-danger hover:opacity-90 active:opacity-100 text-white shadow-sm border border-black/10 font-semibold',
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
