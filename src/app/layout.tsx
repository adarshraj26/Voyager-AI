import type { Metadata } from "next";
import "./globals.css";
import { M3ThemeProvider } from "@/theme/ThemeProvider";
import { AuthSessionProvider } from "@/components/layout/AuthSessionProvider";
import { NotificationProvider } from "@/components/ui/NotificationProvider";
import { CommandPalette } from "@/components/layout/CommandPalette";

export const metadata: Metadata = {
  title: {
    default: "Voyager AI — Intelligent Travel Planning Platform",
    template: "%s | Voyager AI",
  },
  description:
    "Plan realistic, personalized day-by-day trips powered by Google Gemini AI, Google Maps & Routes, live weather forecasts, and smart budget tracking.",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('voyager-ai-color-mode');
    var mode = (saved === 'light' || saved === 'dark')
      ? saved
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var palette = localStorage.getItem('voyager-ai-color-palette') || 'teal';
    var valid = ['teal', 'saffron', 'royal', 'ocean', 'forest', 'rose'];
    if (valid.indexOf(palette) === -1) palette = 'teal';
    document.documentElement.dataset.theme = mode;
    document.documentElement.dataset.palette = palette;
    if (mode === 'dark') document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Playfair+Display:ital,wght@0,700;1,600;1,700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <AuthSessionProvider>
          <M3ThemeProvider>
            <NotificationProvider>
              <CommandPalette />
              {children}
            </NotificationProvider>
          </M3ThemeProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
