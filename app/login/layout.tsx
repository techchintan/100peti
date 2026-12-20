import type {Metadata} from "next";

import {ThemeProvider} from "@/components/theme-provider";

import "../globals.css";

export const metadata: Metadata = {
  title: "Sign in | 100 Peti",
  robots: {index: false, follow: false},
};

export default function LoginLayout({children}: Readonly<{children: React.ReactNode}>) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
