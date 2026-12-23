import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    className={cn('flex h-12 w-full rounded border-2 border-ink-soft bg-white px-3 pt-0.5 text-lg caret-ink hover:border-ink disabled:opacity-60', className)}
    ref={ref}
    {...props}
  />
));
Input.displayName = 'Input';

export { Input };
