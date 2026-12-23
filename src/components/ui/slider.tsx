import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';

/** A position pin on whatever is passed as children, normally the kilometre dashes. */
const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & { thumbRef?: React.Ref<HTMLSpanElement> }
>(({ className, children, thumbRef, 'aria-label': label, 'aria-valuetext': valueText, ...props }, ref) => (
  <SliderPrimitive.Root ref={ref} className={cn('relative flex h-12 w-full cursor-pointer touch-none select-none items-center', className)} {...props}>
    <SliderPrimitive.Track className="relative h-full w-full grow">{children}</SliderPrimitive.Track>
    <SliderPrimitive.Thumb ref={thumbRef} aria-label={label} aria-valuetext={valueText}
      className="relative block h-11 w-1.5 cursor-grab rounded-full bg-white before:absolute before:-inset-x-3.5 before:inset-y-0 active:cursor-grabbing" />
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
