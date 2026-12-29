import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-semibold transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-150 ease-civic active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ingub-organik focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-ingub-organik text-white shadow-[0_1px_2px_rgba(15,23,42,0.10)] hover:bg-ingub-organik-hover',
        secondary:
          'border border-border-strong bg-surface text-ink-primary hover:border-ink-muted/60 hover:bg-ingub-residu-tint',
        destructive: 'bg-ingub-b3 text-white hover:bg-ingub-b3-hover',
        outlineDestructive:
          'border border-[#FCA5A5] bg-surface text-ingub-b3 hover:bg-ingub-b3-tint',
        ghost: 'text-ink-secondary hover:bg-subtle hover:text-ink-primary',
      },
      size: {
        default: 'h-11 px-4 md:h-9',
        mobile: 'h-11 px-4',
        sm: 'h-9 px-3 text-xs',
        icon: 'h-11 w-11 md:h-9 md:w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
export { buttonVariants };
