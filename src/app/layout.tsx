import type { Metadata } from "next";
import "./globals.css";
import { M3ThemeProvider } from "@/theme/ThemeProvider";
import { AuthSessionProvider } from "@/components/layout/AuthSessionProvider";
import { NotificationProvider } from "@/components/ui/NotificationProvider";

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
    document.documentElement.dataset.theme = mode;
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
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <AuthSessionProvider>
          <M3ThemeProvider>
            <NotificationProvider>{children}</NotificationProvider>
          </M3ThemeProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
