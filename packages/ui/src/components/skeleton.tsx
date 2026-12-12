import type { ComponentProps } from "react";

import { cn } from "../lib/cn.js";

export function Skeleton({
  className,
  "aria-hidden": ariaHidden = true,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden={ariaHidden}
      className={cn("animate-pulse rounded-base bg-muted", className)}
      {...props}
    />
  );
}
