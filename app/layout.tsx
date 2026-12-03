import type { Metadata, Viewport } from "next";
import { Montserrat, Rubik_Scribble } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-montserrat",
  display: "swap",
});

const rubikScribble = Rubik_Scribble({
  subsets: ["cyrillic", "latin"],
  weight: "400",
  variable: "--font-rubik-scribble",
  display: "swap",
});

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
  const fontVariables = `${montserrat.variable} ${rubikScribble.variable}`;

  return (
    <html
      lang="ru"
      className={`${fontVariables} ${montserrat.className}`}
    >
      <body
        className={`${fontVariables} ${montserrat.className} font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
