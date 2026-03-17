"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await login(email, senha);
      router.push("/dashboard");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao fazer login");
    } finally {
      setLoading(false);
    }
  };

  const waves = [
    { y: 80, dur: 7, del: 0, amp: 18, op: 0.1 },
    { y: 190, dur: 9, del: 1.2, amp: 24, op: 0.08 },
    { y: 300, dur: 6.5, del: 2, amp: 16, op: 0.12 },
    { y: 400, dur: 11, del: 0.5, amp: 22, op: 0.07 },
    { y: 510, dur: 8, del: 1.7, amp: 20, op: 0.09 },
    { y: 620, dur: 10, del: 3, amp: 18, op: 0.11 },
    { y: 730, dur: 7.5, del: 0.8, amp: 26, op: 0.08 },
    { y: 840, dur: 9.5, del: 2.3, amp: 15, op: 0.1 },
  ];

  const wavePath = (y: number, a: number) =>
    `M 0,${y} Q 200,${y - a} 400,${y} T 800,${y} T 1200,${y} T 1600,${y} T 2000,${y}`;

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-background overflow-hidden p-4">
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {waves.map((w, i) => (
          <path
            key={i}
            d={wavePath(w.y, w.amp)}
            fill="none"
            stroke="hsl(142.1 70.6% 45.3%)"
            strokeWidth="1.5"
            opacity={w.op}
            style={{
              animation: `auth-wave ${w.dur}s ease-in-out ${w.del}s infinite alternate`,
            }}
          />
        ))}
      </svg>

      <Card className="w-full max-w-md relative z-10">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-28 w-[26rem] items-center justify-center rounded-2xl bg-primary shadow-sm px-6">
            <img
              src="/brand/logo_full.svg"
              alt="Logo Pagae"
              className="h-20 w-auto"
            />
          </div>
          <CardDescription>Entre na sua conta</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {erro && (
              <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">
                {erro}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="senha">Senha</Label>
              <Input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Entrando..." : "Entrar"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Não tem conta?{" "}
              <Link href="/register" className="text-primary hover:underline">
                Cadastre-se
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
