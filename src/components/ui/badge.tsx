import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-tag border px-2 py-0.5 text-xs font-semibold leading-tight',
  {
    variants: {
      variant: {
        organik: 'border-ingub-organik-border bg-ingub-organik-tint text-ingub-organik',
        anorganik: 'border-ingub-anorganik-border bg-ingub-anorganik-tint text-ingub-anorganik-ink',
        b3: 'border-ingub-b3-border bg-ingub-b3-tint text-ingub-b3',
        residu: 'border-ingub-residu-border bg-ingub-residu-tint text-ingub-residu',
        canal: 'border-canal-border bg-canal-tint text-canal',
        neutral: 'border-border bg-subtle text-ink-secondary',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
