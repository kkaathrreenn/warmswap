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
    "Создайте тёплую новогоднюю открытку с помощью ИИ: зимняя иллюстрация и душевное пожелание на 2027 год. Поделитесь теплом с близкими.",
  applicationName: "Warmswap",
  keywords: [
    "Warmswap",
    "новогодние открытки",
    "ИИ открытки",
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
      "Зимняя иллюстрация и душевное пожелание, созданные ИИ. Поделитесь теплом с близкими.",
    type: "website",
    locale: "ru_RU",
    siteName: "Warmswap",
  },
  twitter: {
    card: "summary_large_image",
    title: "Warmswap — тёплые новогодние открытки",
    description:
      "Зимняя иллюстрация и душевное пожелание, созданные ИИ. Поделитесь теплом с близкими.",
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
