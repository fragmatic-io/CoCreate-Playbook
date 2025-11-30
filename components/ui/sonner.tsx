import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      toastOptions={{
        style: { background: "hsl(var(--background))", color: "hsl(var(--foreground))" },
      }}
    />
  );
}
