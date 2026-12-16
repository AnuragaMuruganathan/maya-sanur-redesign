import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const magical = localFont({
  src: "../public/fonts/magical-regular.woff2",
  variable: "--font-magical",
  display: "swap",
  fallback: ["Trebuchet MS", "Helvetica", "sans-serif"],
});
const magicalLight = localFont({
  src: "../public/fonts/magical-extralight.woff2",
  variable: "--font-magical-light",
  display: "swap",
  fallback: ["Trebuchet MS", "Helvetica", "sans-serif"],
});

// share images load from wherever this build is hosted; the canonical page stays the official one
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3010"),
  title: "Luxury Beach Hotel in Bali | Maya Sanur Resort & Spa",
  description:
    "Step from lush tropical gardens onto white-sand beach and feel the gentle caress of the sea breeze as you tread the boardwalk of this former fishing village.",
  alternates: { canonical: "https://mayaresorts.com/sanur" },
  openGraph: {
    title: "Maya Sanur Resort & Spa",
    description: "Relax where the sun rises. Beachfront resort in Sanur, Bali.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Aerial view of Maya Sanur and Sanur Beach" }],
    type: "website",
  },
};
export const viewport: Viewport = { themeColor: "#2d5068", width: "device-width", initialScale: 1, viewportFit: "cover" };

const ld = {
  "@context": "https://schema.org",
  "@type": "Resort",
  name: "Maya Sanur Resort & Spa",
  url: "https://mayaresorts.com/sanur",
  telephone: "+62 361 849 7800",
  email: "info@mayasanur.com",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Jalan Danau Tamblingan 89M",
    addressLocality: "Sanur",
    addressRegion: "Bali",
    postalCode: "80228",
    addressCountry: "ID",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${magical.variable} ${magicalLight.variable}`}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </body>
    </html>
  );
}
