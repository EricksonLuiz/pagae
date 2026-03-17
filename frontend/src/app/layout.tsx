import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth-context";
import { QueryProvider } from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToastContextProvider } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Pagaê - Divisão de Despesas",
  description: "Divida despesas entre moradores e controle suas contas",
  icons: {
    icon: "/brand/icone.svg",
    shortcut: "/brand/icone.svg",
    apple: "/brand/icone.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <QueryProvider>
            <ToastContextProvider>
              <AuthProvider>
                {children}
                <Toaster />
              </AuthProvider>
            </ToastContextProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
