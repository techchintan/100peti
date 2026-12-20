import type {Metadata, Viewport} from "next";
import {cookies} from "next/headers";

import {AppShell} from "@/components/app-shell";
import {RefreshOnFocus} from "@/components/refresh-on-focus";
import {ThemeProvider} from "@/components/theme-provider";
import {Toaster} from "@/components/ui/sonner";
import {requireSession} from "@/lib/auth";
import {PRIVATE_COOKIE} from "@/lib/preferences";
import type {Settings as SettingsType} from "@/sanity.types";
import {fetchCached} from "@/sanity/lib/fetch";
import {SETTINGS} from "@/sanity/queries";

import "../globals.css";

export const metadata: Metadata = {
  title: {default: "100 Peti", template: "%s | 100 Peti"},
  description: "Private family finance: cash, notes, investments and gold.",
  robots: {index: false, follow: false},
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    {media: "(prefers-color-scheme: light)", color: "#ffffff"},
    {media: "(prefers-color-scheme: dark)", color: "#15211d"},
  ],
};

export default async function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  await requireSession();
  const [settings, cookieStore] = await Promise.all([
    fetchCached<SettingsType | null>(SETTINGS),
    cookies(),
  ]);
  const hidden = cookieStore.get(PRIVATE_COOKIE)?.value === "on";

  return (
    <html lang="en-IN" data-private={hidden ? "on" : "off"} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AppShell brandName={settings?.brand?.name || "Sudani Family"} initialPrivate={hidden}>
            {children}
          </AppShell>
          <Toaster position="top-center" />
        </ThemeProvider>
        <RefreshOnFocus />
      </body>
    </html>
  );
}
