// Keep the dashboard/plugin component contract stable while consuming UI 1.x.
// Removed presentation flags are translated here, never forwarded to the DOM.
import { Button as UiButton, type ButtonProps as UiButtonProps } from "@nous-research/ui/ui/components/button/index";
import { Badge as UiBadge } from "@nous-research/ui/ui/components/badge/index";
import { Typography as UiTypography, type TypographyProps as UiTypographyProps } from "@nous-research/ui/ui/components/typography/index";
import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/utils";

export type ButtonProps = Omit<UiButtonProps, "size"> & {
  size?: UiButtonProps["size"] | "default" | "sm" | "xs";
  ghost?: boolean;
  outlined?: boolean;
  destructive?: boolean;
  invert?: boolean;
};

export function Button({ size, ghost, outlined, destructive, invert, hierarchy, className, ...props }: ButtonProps) {
  const resolvedSize = size === "sm" ? "s" : size === "xs" ? "icon" : size === "default" ? "m" : size;
  const resolvedHierarchy = hierarchy ?? (ghost ? "ghost" : outlined ? "outline" : invert ? "secondary" : "primary");
  const danger = !destructive ? undefined : ghost
    ? "bg-transparent text-destructive hover:bg-destructive/10 shadow-none"
    : outlined ? "border border-destructive/40 bg-transparent text-destructive hover:bg-destructive/10 shadow-none"
    : "bg-destructive text-destructive-foreground hover:bg-destructive/90";
  return <UiButton {...props} hierarchy={resolvedHierarchy} size={resolvedSize} className={cn(
    size === "sm" && "px-3 py-1.5 text-[0.7rem] tracking-[0.15em] [&>svg]:size-3",
    size === "xs" && "p-1 aspect-square [&>svg]:size-3",
    danger, className,
  )} />;
}

const badgeTones: Record<string, string> = {
  destructive: "border border-destructive/30 bg-destructive/15 text-destructive",
  outline: "border border-midground/30 bg-transparent text-midground/80",
  secondary: "border border-midground/15 bg-midground/8 text-midground",
  success: "border border-success/30 bg-success/15 text-success",
  warning: "border border-warning/30 bg-warning/15 text-warning",
};

export function Badge({ tone = "default", type, className, ...props }: ComponentProps<typeof UiBadge> & { tone?: string }) {
  return <UiBadge {...props} type={type ?? (tone === "outline" ? "outline" : "secondary")} className={cn(badgeTones[tone], className)} />;
}

type TypographyProps<T extends ElementType = "span"> = Omit<UiTypographyProps<T>, "variant"> & {
  variant?: UiTypographyProps<T>["variant"] | "sm" | "md" | "lg" | "xl";
  mondwest?: boolean;
};

export function Typography<T extends ElementType = "span">({ variant, mondwest, className, ...props }: TypographyProps<T>) {
  const resolved = variant === "sm" ? "caption" : variant === "md" || variant === "lg" ? "h2" : variant === "xl" ? "h1" : variant;
  return <UiTypography<ElementType> {...props} variant={resolved} className={cn(
    variant === "sm" && "text-[.9375rem] leading-[1.4] tracking-[0.1875rem]",
    mondwest && "font-mondwest tracking-[0.1875rem]", className,
  )} />;
}

export function Small(props: TypographyProps<"small">) {
  return <Typography<"small"> as="small" {...props} />;
}

export function H2(props: TypographyProps<"h2">) {
  return <Typography<"h2"> as="h2" variant="lg" {...props} />;
}
