"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, QrCode, Lock, AlertCircle } from "lucide-react";

interface UsuarioMe {
  id: string;
  nome: string;
  email: string;
  chave_pix: string | null;
}

function getInitials(nome: string) {
  return nome
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 mb-6">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100">
        <Icon className="h-4 w-4 text-slate-600" />
      </div>
      <div>
        <p className="font-semibold text-slate-800">{title}</p>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
    </div>
  );
}

export default function ConfiguracoesPage() {
  const { usuario, atualizarUsuario } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: user, isLoading } = useQuery<UsuarioMe>({
    queryKey: ["usuario-me"],
    queryFn: () => api("/usuarios/me"),
  });

  const [nome, setNome] = useState("");
  const [chavePix, setChavePix] = useState("");
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erroSenha, setErroSenha] = useState("");

  useEffect(() => {
    if (user) {
      setNome(user.nome ?? "");
      setChavePix(user.chave_pix ?? "");
    }
  }, [user]);

  const patchMe = (data: Record<string, unknown>) =>
    api("/usuarios/me", { method: "PATCH", body: JSON.stringify(data) });

  const perfilMutation = useMutation({
    mutationFn: () => patchMe({ nome }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["usuario-me"] });
      atualizarUsuario({ nome });
      toast({
        variant: "success",
        title: "Nome atualizado",
        description: "Seu nome foi salvo com sucesso.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Nao foi possivel salvar o nome.",
      });
    },
  });

  const pixMutation = useMutation({
    mutationFn: () => patchMe({ chave_pix: chavePix || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["usuario-me"] });
      toast({
        variant: "success",
        title: "Chave PIX atualizada",
        description: chavePix
          ? "Sua chave PIX foi salva."
          : "Chave PIX removida.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Nao foi possivel salvar a chave PIX.",
      });
    },
  });

  const senhaMutation = useMutation({
    mutationFn: () =>
      patchMe({ senha_atual: senhaAtual, nova_senha: novaSenha }),
    onSuccess: () => {
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmarSenha("");
      setErroSenha("");
      toast({
        variant: "success",
        title: "Senha alterada",
        description: "Sua senha foi atualizada com sucesso.",
      });
    },
    onError: (err: Error) => {
      const msg = err.message?.includes("incorreta")
        ? "Senha atual incorreta."
        : "Nao foi possivel alterar a senha.";
      setErroSenha(msg);
      toast({
        variant: "destructive",
        title: "Erro ao alterar senha",
        description: msg,
      });
    },
  });

  const handleSenha = (e: React.FormEvent) => {
    e.preventDefault();
    setErroSenha("");
    if (!senhaAtual) {
      setErroSenha("Informe a senha atual.");
      return;
    }
    if (novaSenha.length < 6) {
      setErroSenha("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErroSenha("As senhas nao conferem.");
      return;
    }
    senhaMutation.mutate();
  };

  const emailDisplay = user?.email || usuario?.email || "";
  const nomeDisplay = user?.nome || usuario?.nome || "";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Avatar header */}
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-white text-xl font-bold shadow-sm select-none">
          {isLoading ? "?" : getInitials(nomeDisplay)}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {isLoading ? "Carregando..." : nomeDisplay}
          </h1>
          <p className="text-sm text-slate-500">{emailDisplay}</p>
        </div>
      </div>

      {/* Card: Informacoes pessoais */}
      <Card>
        <CardHeader className="pb-0">
          <SectionHeader
            icon={User}
            title="Informacoes pessoais"
            description="Seu nome de exibicao no aplicativo"
          />
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              perfilMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome</Label>
              <Input
                id="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                value={emailDisplay}
                disabled
                className="bg-slate-50 text-slate-400 cursor-not-allowed"
              />
              <p className="text-xs text-slate-400">
                O email nao pode ser alterado.
              </p>
            </div>
            <Button type="submit" disabled={perfilMutation.isPending}>
              {perfilMutation.isPending ? "Salvando..." : "Salvar nome"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Card: Chave PIX */}
      <Card>
        <CardHeader className="pb-0">
          <SectionHeader
            icon={QrCode}
            title="Chave PIX"
            description="Exibida para outros membros ao realizar pagamentos de rateio"
          />
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              pixMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="chavePix">Chave PIX</Label>
              <Input
                id="chavePix"
                value={chavePix}
                onChange={(e) => setChavePix(e.target.value)}
                placeholder="CPF, email, telefone ou chave aleatoria"
              />
              <p className="text-xs text-slate-400">
                Deixe em branco para remover a chave.
              </p>
            </div>
            <Button type="submit" disabled={pixMutation.isPending}>
              {pixMutation.isPending ? "Salvando..." : "Salvar chave PIX"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Card: Senha */}
      <Card>
        <CardHeader className="pb-0">
          <SectionHeader
            icon={Lock}
            title="Alterar senha"
            description="Use uma senha forte com pelo menos 6 caracteres"
          />
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSenha} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="senhaAtual">Senha atual</Label>
              <Input
                id="senhaAtual"
                type="password"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                placeholder="Digite sua senha atual"
                autoComplete="current-password"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="novaSenha">Nova senha</Label>
                <Input
                  id="novaSenha"
                  type="password"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Minimo 6 caracteres"
                  autoComplete="new-password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmarSenha">Confirmar senha</Label>
                <Input
                  id="confirmarSenha"
                  type="password"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Repita a nova senha"
                  autoComplete="new-password"
                />
              </div>
            </div>
            {erroSenha && (
              <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {erroSenha}
              </div>
            )}
            <Button
              type="submit"
              variant="destructive"
              disabled={senhaMutation.isPending}
            >
              {senhaMutation.isPending ? "Alterando..." : "Alterar senha"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
