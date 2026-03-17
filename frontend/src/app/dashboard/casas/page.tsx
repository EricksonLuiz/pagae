"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Home,
  Users,
  Copy,
  Check,
  LayoutDashboard,
  Crown,
  Plus,
  UserPlus,
} from "lucide-react";

interface Casa {
  id: string;
  nome: string;
  descricao?: string;
  membros?: { id: string; nome: string; chave_pix?: string; role: string }[];
}

const AVATAR_COLORS = [
  "bg-emerald-100 text-emerald-700",
  "bg-blue-100 text-blue-700",
  "bg-violet-100 text-violet-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-sky-100 text-sky-700",
  "bg-orange-100 text-orange-700",
];

function MemberAvatar({ nome }: { nome: string }) {
  const initials = nome
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const colorClass = AVATAR_COLORS[nome.charCodeAt(0) % AVATAR_COLORS.length];
  return (
    <div
      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${colorClass}`}
    >
      {initials}
    </div>
  );
}

function CopyPixButton({ chave_pix }: { chave_pix: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(chave_pix);
      setCopied(true);
      toast({
        variant: "success",
        title: "PIX copiado!",
        description: chave_pix,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        variant: "destructive",
        title: "Erro ao copiar",
        description: "Não foi possível copiar a chave PIX.",
      });
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-slate-500 font-medium shrink-0"
      title={`Copiar chave PIX: ${chave_pix}`}
    >
      {copied ? (
        <Check className="h-3 w-3 text-emerald-600" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
      PIX
    </button>
  );
}

function AddMembroDialog({
  casaId,
  onSuccess,
}: {
  casaId: string;
  onSuccess: () => void;
}) {
  const [email, setEmail] = useState("");
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const { toast } = useToast();
  const mutation = useMutation({
    mutationFn: (data: { email: string; nome?: string }) =>
      api(`/casas/${casaId}/membros`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      onSuccess();
      setEmail("");
      setNome("");
      setErro("");
      toast({
        variant: "success",
        title: "Membro adicionado",
        description: "O membro foi convidado para a casa.",
      });
    },
    onError: (err: Error) => {
      setErro(err.message);
      toast({
        variant: "destructive",
        title: "Erro",
        description: err.message || "Não foi possível convidar o membro.",
      });
    },
  });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors text-slate-600 font-medium shadow-sm"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Convidar
        </button>
      </DialogTrigger>
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate({ email, nome: nome || undefined });
          }}
        >
          <DialogHeader>
            <DialogTitle>Convidar membro</DialogTitle>
            <DialogDescription>
              Informe o email do usuário para adicionar à casa
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Nome (opcional)</Label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Nome de exibição"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Enviando..." : "Convidar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function CasasPage() {
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: casas } = useQuery({
    queryKey: ["casas"],
    queryFn: () => api<Casa[]>("/casas"),
  });

  const createMutation = useMutation({
    mutationFn: (data: { nome: string; descricao?: string }) =>
      api("/casas", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["casas"] });
      setNome("");
      setDescricao("");
      toast({
        variant: "success",
        title: "Casa criada",
        description: "Sua nova casa foi criada com sucesso.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Não foi possível criar a casa.",
      });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ nome, descricao: descricao || undefined });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Cabeçalho */}
      <div className="flex flex-col items-center sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold text-slate-800">Minhas Casas</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie suas casas e membros
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="gap-2 mt-4 sm:mt-0">
              <Plus className="h-4 w-4" />
              Nova Casa
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleCreate}>
              <DialogHeader>
                <DialogTitle>Nova Casa</DialogTitle>
                <DialogDescription>
                  Crie uma nova casa para dividir despesas
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome</Label>
                  <Input
                    id="nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Apartamento 101"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="descricao">Descrição</Label>
                  <Input
                    id="descricao"
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Opcional"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Criando..." : "Criar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Lista de casas */}
      <div className="grid gap-5 md:grid-cols-2">
        {casas?.map((casa) => (
          <Card
            key={casa.id}
            className="overflow-hidden border-slate-200 shadow-sm hover:shadow-md transition-shadow"
          >
            {/* Faixa de cor no topo */}
            <div className="h-1.5 bg-primary" />

            <CardContent className="p-5">
              {/* Header do card */}
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                    <Home className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-semibold text-slate-800 leading-tight truncate">
                      {casa.nome}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {casa.descricao || "Sem descrição"}
                    </p>
                  </div>
                </div>
                <AddMembroDialog
                  casaId={casa.id}
                  onSuccess={() =>
                    queryClient.invalidateQueries({ queryKey: ["casas"] })
                  }
                />
              </div>

              {/* Divisor */}
              <div className="border-t border-slate-100 mb-4" />

              {/* Membros */}
              <div className="mb-5">
                <div className="flex items-center gap-1.5 mb-3">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Membros{" "}
                    <span className="text-slate-400 font-normal">
                      ({(casa.membros || []).length})
                    </span>
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {(casa.membros || []).map((m) => (
                    <li key={m.id} className="flex items-center gap-2.5">
                      <MemberAvatar nome={m.nome} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-medium text-slate-700 truncate">
                            {m.nome}
                          </span>
                          {m.role === "admin" && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold border border-amber-200 shrink-0">
                              <Crown className="h-2.5 w-2.5" />
                              admin
                            </span>
                          )}
                        </div>
                      </div>
                      {m.chave_pix && <CopyPixButton chave_pix={m.chave_pix} />}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Botão dashboard */}
              <a href={`/dashboard?casaId=${casa.id}`}>
                <Button className="w-full gap-2" size="sm">
                  <LayoutDashboard className="h-4 w-4" />
                  Ver Dashboard
                </Button>
              </a>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!casas || casas.length === 0) && (
        <Card className="border-dashed border-slate-200">
          <CardContent className="py-16 flex flex-col items-center gap-3 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
              <Home className="h-7 w-7 text-slate-400" />
            </div>
            <div>
              <p className="font-medium text-slate-700">
                Nenhuma casa cadastrada
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Crie sua primeira casa para começar a dividir despesas.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
