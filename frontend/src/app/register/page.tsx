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
  CardTitle,
} from "@/components/ui/card";

export default function RegisterPage() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [chavePix, setChavePix] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      await register(nome, email, senha, chavePix || undefined);
      router.push("/dashboard");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao cadastrar");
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
          <CardTitle className="text-2xl text-primary">Pagaê</CardTitle>
          <CardDescription>Crie sua conta</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {erro && (
              <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">
                {erro}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="nome">Nome</Label>
              <Input
                id="nome"
                type="text"
                placeholder="Seu nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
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
              <Label htmlFor="senha">Senha (mín. 6 caracteres)</Label>
              <Input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                minLength={6}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="chavePix">
                Chave PIX{" "}
                <span className="text-slate-400 font-normal">(opcional)</span>
              </Label>
              <Input
                id="chavePix"
                type="text"
                placeholder="CPF, email, telefone ou chave aleatória"
                value={chavePix}
                onChange={(e) => setChavePix(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Será exibida para outros membros da casa realizarem pagamentos.
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Cadastrando..." : "Cadastrar"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Já tem conta?{" "}
              <Link href="/login" className="text-primary hover:underline">
                Entrar
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
