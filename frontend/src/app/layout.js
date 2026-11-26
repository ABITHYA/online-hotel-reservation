import "./globals.css";
import Header from "@/components/layout/Header";
import BottomNav from "@/components/layout/BottomNav";
import { UserProvider } from "@/context/UserContext";

export const metadata = {
  title: "Staylane · Heritage Forts, Luxury Stays & Transparent Pricing",
  description: "Curated Indian heritage palaces, quiet coastal retreats, and architectural international stays with transparent upfront pricing in Indian Rupees (₹).",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Serif:ital,wght@0,600;1,600&display=swap"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        />
      </head>
      <body className="bg-surface-base font-sans text-on-surface antialiased flex flex-col min-h-screen">
        <UserProvider>
          <Header />
          <main className="flex-1 flex flex-col w-full pt-16 pb-20 md:pb-8">
            {children}
          </main>
          <BottomNav />
        </UserProvider>
      </body>
    </html>
  );
}
