import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-sm hover:shadow-md hover:opacity-90 active:scale-[0.97]",
        brand: "bg-brand text-brand-foreground shadow-sm shadow-brand/20 hover:shadow-lg hover:shadow-brand/25 hover:opacity-95 active:scale-[0.97]",
        outline: "border border-border bg-background/60 hover:bg-accent hover:border-accent active:scale-[0.97]",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/70 active:scale-[0.97]",
        ghost: "hover:bg-accent hover:text-accent-foreground active:scale-[0.97]",
        link: "text-foreground underline-offset-4 hover:underline",
        destructive: "bg-destructive text-white hover:opacity-90 active:scale-[0.97]",
        glass: "glass text-foreground hover:shadow-lg active:scale-[0.97]",
      },
      size: {
        default: "h-10 px-5 py-2 has-[>svg]:px-4",
        sm: "h-8 rounded-full px-3.5 text-xs has-[>svg]:px-3",
        lg: "h-12 rounded-full px-7 text-base has-[>svg]:px-6",
        xl: "h-14 rounded-full px-9 text-base has-[>svg]:px-7",
        icon: "size-9 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
