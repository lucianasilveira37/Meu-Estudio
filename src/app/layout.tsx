
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meu Estúdio | Convites Digitais",
  description: "Estúdio privado de criação de convites digitais",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
