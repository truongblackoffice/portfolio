import { Suspense } from "react";
import { headers } from "next/headers";
import { Inter, Outfit, Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { SiteProvider } from "@/lib/SiteContext";
import ScrollToTop from "@/components/ScrollToTop";
import ConsoleProtector from "@/components/ConsoleProtector";
import ToastContainer from "@/components/Toast";
import SiteExperience from "@/components/SiteExperience";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  display: "swap",
  variable: "--font-inter",
});

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-bevietnam",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-jetbrains",
});

export const metadata = {
  metadataBase: new URL("https://manhtruong.io.vn"),
  title: {
    default: "Nguyễn Mạnh Trường | Portfolio & Kho kiến thức",
    template: "%s | Nguyễn Mạnh Trường",
  },
  description: "Trang cá nhân, blog chia sẻ kiến thức công nghệ, lập trình và thư viện tài liệu trực tuyến của Nguyễn Mạnh Trường.",
  keywords: ["Nguyễn Mạnh Trường", "Portfolio", "Lập trình viên", "Full-stack Developer", "Next.js", "Blog công nghệ", "Tài liệu lập trình"],
  authors: [{ name: "Nguyễn Mạnh Trường" }],
  creator: "Nguyễn Mạnh Trường",
  openGraph: {
    title: "Nguyễn Mạnh Trường | Portfolio & Kho kiến thức",
    description: "Trang cá nhân, blog chia sẻ kiến thức công nghệ và thư viện tài liệu trực tuyến.",
    url: "https://manhtruong.io.vn",
    siteName: "Nguyễn Mạnh Trường",
    locale: "vi_VN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nguyễn Mạnh Trường | Portfolio & Kho kiến thức",
    description: "Trang cá nhân, blog chia sẻ kiến thức công nghệ và thư viện tài liệu trực tuyến.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://manhtruong.io.vn/#website",
      "url": "https://manhtruong.io.vn",
      "name": "Nguyễn Mạnh Trường - Portfolio & Kho kiến thức",
      "description": "Trang cá nhân, blog chia sẻ kiến thức công nghệ, lập trình và thư viện tài liệu trực tuyến.",
      "inLanguage": "vi-VN",
    },
    {
      "@type": "Person",
      "@id": "https://manhtruong.io.vn/#person",
      "name": "Nguyễn Mạnh Trường",
      "url": "https://manhtruong.io.vn",
      "jobTitle": "Full-stack Developer",
      "description": "Lập trình viên Full-stack chuyên về Next.js, React, Node.js và Firebase.",
    },
  ],
};

export default async function RootLayout({ children }) {
  const nonce = (await headers()).get("x-nonce") || undefined;

  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://firestore.googleapis.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://firestore.googleapis.com" />
        <link rel="preconnect" href="https://identitytoolkit.googleapis.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://identitytoolkit.googleapis.com" />
        <link rel="preconnect" href="https://api.iconify.design" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.iconify.design" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.jsdelivr.net" />
        <script
          nonce={nonce}
          src="https://cdn.jsdelivr.net/npm/iconify-icon@2.3.0/dist/iconify-icon.min.js"
          integrity="sha384-63H0EhkXL6M4HAjkA3bbnT+mkm0SbHKtxxj4Iv1hXtM6FDH+c6XqvuXgDKBJdJNG"
          crossOrigin="anonymous"
          async
        ></script>
        <script
          nonce={nonce}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${inter.variable} ${outfit.variable} ${beVietnam.variable} ${jetbrains.variable}`} suppressHydrationWarning>
        <SiteProvider>
          <ConsoleProtector />
          <Suspense fallback={null}><SiteExperience /></Suspense>
          <Suspense fallback={null}><Navbar /></Suspense>
          <main><Suspense fallback={<div className="empty">Đang tải...</div>}>{children}</Suspense></main>
          <Footer />
          <ScrollToTop />
          <ToastContainer />
        </SiteProvider>
      </body>
    </html>
  );
}
