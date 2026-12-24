import type { ComponentProps, ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardProps<T extends ElementType> = {
  as?: T;
  strong?: boolean;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentProps<T>, "as" | "className" | "children">;

/** Contentor tonal. Com strong: vidro, para o que flutua por cima do conteúdo. */
export function Card<T extends ElementType = "div">({
  as,
  strong,
  className,
  children,
  ...props
}: CardProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag className={cn("glass", strong && "glass--strong", className)} {...props}>
      {children}
    </Tag>
  );
}
