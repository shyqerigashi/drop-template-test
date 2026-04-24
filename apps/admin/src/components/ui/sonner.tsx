import { type CSSProperties, use } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { ThemeContext } from "@/context/theme-provider.tsx";

export function Toaster({ ...props }: ToasterProps) {
  const { theme } = use(ThemeContext);

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group [&_div[data-content]]:w-full"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-border": "var(--border)",
          "--normal-text": "var(--popover-foreground)",
        } as CSSProperties
      }
      {...props}
    />
  );
}
