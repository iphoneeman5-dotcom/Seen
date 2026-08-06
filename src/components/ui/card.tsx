import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const cardVariants = cva("rounded-2xl text-card-foreground transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]", {
  variants: {
    variant: {
      default: "border border-border bg-card shadow-sm",
      elevated: "border border-border bg-card shadow-lg shadow-black/[0.03]",
      glass: "glass text-foreground",
      outline: "border border-border bg-transparent",
      ghost: "border-0 bg-transparent",
    },
    interactive: {
      true: "cursor-pointer hover:-translate-y-1 hover:shadow-xl hover:shadow-black/[0.06] hover:border-foreground/15",
      false: "",
    },
  },
  defaultVariants: { variant: "default", interactive: false },
});

function Card({
  className,
  variant,
  interactive,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return <div data-slot="card" className={cn(cardVariants({ variant, interactive }), className)} {...props} />;
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex flex-col gap-1.5 p-6", className)} {...props} />;
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-title" className={cn("font-semibold leading-none tracking-tight", className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("p-6 pt-0", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center p-6 pt-0", className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardVariants };
