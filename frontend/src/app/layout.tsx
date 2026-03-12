import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth-context";
import { QueryProvider } from "@/components/providers/query-provider";
import { ToastContextProvider } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Pagaê - Divisão de Despesas",
  description: "Divida despesas entre moradores e controle suas contas",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <QueryProvider>
          <ToastContextProvider>
            <AuthProvider>
              {children}
              <Toaster />
            </AuthProvider>
          </ToastContextProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
