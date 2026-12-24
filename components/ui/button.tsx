import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const variants = cva(
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50",
  { variants: { variant: {
      default: "bg-secondary text-white hover:bg-secondary/90",
      primary: "bg-primary text-white hover:bg-primary/90",
      outline: "border border-primary text-primary hover:bg-primary hover:text-white",
      ghost: "text-primary hover:bg-surface",
      destructive: "bg-red-600 text-white hover:bg-red-700" } },
    defaultVariants: { variant: "default" } }
);
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof variants> {}
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, ...p }, ref) => (
  <button ref={ref} className={cn(variants({ variant }), className)} {...p} />
));
Button.displayName = "Button";
