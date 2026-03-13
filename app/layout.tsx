import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import ChatInterface from "@/components/ChatInterface";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Shop Apple Lab 3",
  description: "Bài Lab 3 Next.js Shopping Cart",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={inter.className}>
        <CartProvider>
          {children}
          <ChatInterface />
        </CartProvider>
      </body>
    </html>
  );
}