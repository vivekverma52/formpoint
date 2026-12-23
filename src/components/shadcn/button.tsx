import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /* The three button types (signed-in area and landing page): primary = the main action, secondary = everything
           else, ghost = quiet toolbar/icon actions. The variants after these are older ones other areas still use. */
        primary: "rounded-full bg-primary text-primary-foreground shadow-sm hover:brightness-110 hover:shadow-md hover:shadow-primary/25",
        secondary: "rounded-full border border-input bg-card text-foreground shadow-xs hover:border-primary/50 hover:bg-muted",
        default: "bg-primary text-primary-foreground shadow-sm hover:brightness-110 hover:shadow-md hover:shadow-primary/25",
        brand: "bg-brand text-white shadow-md shadow-brand-violet/25 hover:shadow-lg hover:shadow-brand-violet/35 hover:brightness-110",
        destructive: "bg-destructive text-white shadow-sm hover:brightness-110",
        outline: "border border-input bg-card text-foreground shadow-xs hover:border-primary/50 hover:bg-muted",
        ghost: "text-soft hover:bg-muted hover:text-foreground",
        link: "h-auto px-0 text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        default: "h-10 px-4",
        lg: "h-11 rounded-xl px-6 text-[15px]",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type Variants = VariantProps<typeof buttonVariants>;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Variants {
  /** Render the child element (e.g. a link) with button styles. */
  asChild?: boolean;
  /** Spinner + disabled + aria-busy. */
  loading?: boolean;
}

export function Button({ className, variant, size, asChild, loading, disabled, children, type = "button", ...props }: ButtonProps) {
  if (asChild) return <Slot className={cn(buttonVariants({ variant, size }), className)} {...props}>{children}</Slot>;
  return (
    <button type={type} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/** A Next link styled as a button. */
export function ButtonLink({ href, className, variant, size, children, ...rest }: Variants & { href: string; className?: string; children: ReactNode; prefetch?: boolean; download?: string | boolean }) {
  return <Link href={href} className={cn(buttonVariants({ variant, size }), className)} {...rest}>{children}</Link>;
}
