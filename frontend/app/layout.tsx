import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import { Preloader } from "@/components/Preloader";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CommerceOS — Multi-Agent AI Control Plane",
  description: "Team Irregulars | Hackathon 2026",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var params = new URLSearchParams(window.location.search);
                  var force = params.get('preloader') === '1';
                  var no = params.get('nopreloader') === '1';
                  var seen = sessionStorage.getItem('cos_intro_seen');
                  if (force) {
                    sessionStorage.removeItem('cos_intro_seen');
                    document.documentElement.setAttribute('data-preloader', 'on');
                  } else if (!seen && !no) {
                    document.documentElement.setAttribute('data-preloader', 'on');
                  } else {
                    document.documentElement.setAttribute('data-preloader', 'off');
                  }
                } catch(e) {
                  document.documentElement.setAttribute('data-preloader', 'off');
                }
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#07080C] text-white">
        <div className="film-grain" />
        <Preloader />
        {children}
      </body>
    </html>
  );
}
