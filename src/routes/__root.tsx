import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="brutal-card brutal-shadow max-w-md p-8 text-center">
        <p className="slash-label">// 404</p>
        <h1 className="mt-2 text-5xl font-extrabold">Off the grid.</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          That route doesn't exist in this protocol.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block brutal-border brutal-shadow-sm bg-lime px-4 py-2 mono text-xs font-bold uppercase tracking-wider"
        >
          ← Back to base
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="brutal-card brutal-shadow max-w-md p-8 text-center">
        <p className="slash-label">// system error</p>
        <h1 className="mt-2 text-3xl font-extrabold">Protocol crashed.</h1>
        <p className="mt-3 text-sm text-muted-foreground">{error.message || "Unknown failure."}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="brutal-border brutal-shadow-sm bg-lime px-4 py-2 mono text-xs font-bold uppercase tracking-wider"
          >
            Retry
          </button>
          <a href="/" className="brutal-border bg-card px-4 py-2 mono text-xs font-bold uppercase tracking-wider">
            Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "LifeSaver — Brutalist productivity OS for last-minute ops" },
      { name: "description", content: "An AI productivity OS that plans, prioritizes, nags, and ships. For chronically late students, builders, and professionals." },
      { property: "og:title", content: "LifeSaver — You miss deadlines. Not anymore." },
      { property: "og:description", content: "Brutalist productivity OS with AI prioritization, autonomous task breakdown, voice capture, and habit tracking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&display=swap" },
      { rel: "stylesheet", href: appCss },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster position="top-right" toastOptions={{ style: { border: "2px solid black", borderRadius: 0, fontFamily: "JetBrains Mono, monospace", fontSize: 12 } }} />
    </QueryClientProvider>
  );
}
