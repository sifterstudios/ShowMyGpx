import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// The extra top padding centres Overpass, which sits high in its line box.
const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded font-extrabold leading-none transition-colors disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      variant: {
        default: 'bg-line text-ink hover:bg-line-light',
        tar: 'bg-tar text-white hover:bg-tar-light',
        quiet: 'bg-chalk text-ink hover:bg-chalk-dark',
        onTar: 'bg-tar-light text-white hover:bg-white hover:text-ink',
        danger: 'text-stop hover:bg-stop hover:text-white',
      },
      size: {
        default: 'h-12 px-5 pt-0.5',
        lg: 'h-14 px-7 pt-0.5 text-xl',
        icon: 'h-12 w-12',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = 'Button';

export { Button };
