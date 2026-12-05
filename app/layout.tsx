import type { Metadata, Viewport } from "next";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import "@fontsource/montserrat/400-italic.css";
import "@fontsource/montserrat/500-italic.css";
import "@fontsource/montserrat/600-italic.css";
import "@fontsource/montserrat/700-italic.css";
import "@fontsource/rubik-scribble/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Warmswap — тёплые новогодние открытки",
  description:
    "Зимняя акварельная иллюстрация и душевное новогоднее пожелание. Поделитесь теплом с близкими.",
  applicationName: "Warmswap",
  keywords: [
    "Warmswap",
    "новогодние открытки",
    "акварельные открытки",
    "поздравление 2027",
    "поделиться теплом",
  ],
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "Warmswap — тёплые новогодние открытки",
    description:
      "Зимняя акварельная иллюстрация и душевное новогоднее пожелание. Поделитесь теплом с близкими.",
    type: "website",
    locale: "ru_RU",
    siteName: "Warmswap",
  },
  twitter: {
    card: "summary_large_image",
    title: "Warmswap — тёплые новогодние открытки",
    description:
      "Зимняя акварельная иллюстрация и душевное новогоднее пожелание. Поделитесь теплом с близкими.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#200045",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
