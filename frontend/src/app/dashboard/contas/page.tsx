"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CurrencyInput } from "@/components/ui/currency-input";
import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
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

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Marco",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function somarMes(ym: string, delta: number) {
  const [ano, mes] = ym.split("-").map(Number);
  const d = new Date(ano, mes - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatarMes(ym: string) {
  const [ano, mes] = ym.split("-");
  return `${MESES_PT[Number(mes) - 1]} ${ano}`;
}

interface ContaPessoal {
  id: string;
  descricao: string;
  valor_total: number;
  parcelas: number;
  valor_parcela: number;
  parcela_atual: number;
  mes_referencia: string;
}

export default function ContasPage() {
  const [descricao, setDescricao] = useState("");
  const [valorCents, setValorCents] = useState(0);
  const [parcelas, setParcelas] = useState("");
  const queryClient = useQueryClient();
  const mesAtual = new Date().toISOString().slice(0, 7);
  const [mesSelecionado, setMesSelecionado] = useState(mesAtual);
  const { toast } = useToast();

  // Estado do modal de edição
  const [editando, setEditando] = useState<ContaPessoal | null>(null);
  const [editDescricao, setEditDescricao] = useState("");
  const [editValorCents, setEditValorCents] = useState(0);
  const [editParcelas, setEditParcelas] = useState("");

  function abrirEdicao(c: ContaPessoal) {
    setEditando(c);
    setEditDescricao(c.descricao);
    setEditValorCents(Math.round(c.valor_total * 100));
    setEditParcelas(String(c.parcelas));
  }

  const { data: contas } = useQuery({
    queryKey: ["contas-pessoais", mesSelecionado],
    queryFn: () =>
      api<ContaPessoal[]>(`/contas-pessoais?mes=${mesSelecionado}`),
  });

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api("/contas-pessoais", {
        method: "POST",
        body: JSON.stringify({
          descricao: data.descricao,
          valor_total: Number(data.valor_total),
          parcelas: Number(data.parcelas),
          mes_referencia: mesSelecionado,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contas-pessoais"] });
      setDescricao("");
      setValorCents(0);
      setParcelas("");
      toast({
        variant: "success",
        title: "Conta cadastrada",
        description: "Sua conta pessoal foi adicionada.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Nao foi possivel cadastrar a conta.",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string; descricao: string; valor_total: number; parcelas: number }) =>
      api(`/contas-pessoais/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contas-pessoais"] });
      setEditando(null);
      toast({ variant: "success", title: "Conta atualizada", description: "As alterações foram salvas." });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Erro", description: "Não foi possível atualizar a conta." });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      descricao,
      valor_total: valorCents / 100,
      parcelas,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editando) return;
    updateMutation.mutate({
      id: editando.id,
      descricao: editDescricao,
      valor_total: editValorCents / 100,
      parcelas: Number(editParcelas),
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col items-center sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold text-slate-800">Minhas Contas</h1>
          <p className="text-muted-foreground mt-1">
            Contas pessoais (fora do rateio)
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setMesSelecionado((m) => somarMes(m, -1))}
            className="px-3 py-2 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-slate-500"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-4 py-2 text-sm font-semibold text-slate-700 min-w-[140px] text-center border-x border-slate-200">
            {formatarMes(mesSelecionado)}
          </span>
          <button
            type="button"
            onClick={() => setMesSelecionado((m) => somarMes(m, 1))}
            disabled={mesSelecionado >= mesAtual}
            className="px-3 py-2 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Proximo mes"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="flex justify-end">
        <Dialog>
          <DialogTrigger asChild>
            <Button>Nova Conta</Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Nova Conta Pessoal</DialogTitle>
                <DialogDescription>
                  Cartao de credito, emprestimo, etc.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Descricao</Label>
                  <Input
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Ex: Cartao Nubank"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Valor Total (R$)</Label>
                  <CurrencyInput
                    value={valorCents}
                    onChange={setValorCents}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Parcelas</Label>
                  <Input
                    type="number"
                    min="1"
                    value={parcelas}
                    onChange={(e) => setParcelas(e.target.value)}
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {contas && contas.length > 0 ? (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="text-left px-4 py-3 font-medium text-slate-600">
                  Descricao
                </th>
                <th className="text-center px-4 py-3 font-medium text-slate-600">
                  Parcelas
                </th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">
                  Parcela mensal
                </th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">
                  Total
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {contas.map((c, i) => (
                <tr
                  key={c.id}
                  className={i % 2 === 0 ? "bg-white" : "bg-slate-50/50"}
                >
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {c.descricao}
                  </td>
                  <td className="px-4 py-3 text-center text-slate-500">
                    {c.parcela_atual}/{c.parcelas}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-800">
                    R$ {c.valor_parcela.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-500">
                    R$ {c.valor_total.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(c)}
                      className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
                      title="Editar conta"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t bg-slate-50">
                <td
                  colSpan={2}
                  className="px-4 py-3 font-medium text-slate-600"
                >
                  Total mensal
                </td>
                <td className="px-4 py-3 text-right font-bold text-slate-800">
                  R${" "}
                  {contas.reduce((s, c) => s + c.valor_parcela, 0).toFixed(2)}
                </td>
                <td className="px-4 py-3 text-right font-bold text-slate-500">
                  R$ {contas.reduce((s, c) => s + c.valor_total, 0).toFixed(2)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <div className="rounded-lg border py-12 text-center text-muted-foreground">
          Nenhuma conta pessoal cadastrada.
        </div>
      )}

      {/* Modal de edição */}
      <Dialog open={!!editando} onOpenChange={(open) => !open && setEditando(null)}>
        <DialogContent>
          <form onSubmit={handleEditSubmit}>
            <DialogHeader>
              <DialogTitle>Editar Conta</DialogTitle>
              <DialogDescription>Atualize os dados da conta pessoal</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Input
                  value={editDescricao}
                  onChange={(e) => setEditDescricao(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Valor Total (R$)</Label>
                <CurrencyInput
                  value={editValorCents}
                  onChange={setEditValorCents}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Número de Parcelas</Label>
                <Input
                  type="number"
                  min="1"
                  value={editParcelas}
                  onChange={(e) => setEditParcelas(e.target.value)}
                  required
                />
              </div>
              {editando && (
                <p className="text-xs text-muted-foreground">
                  Parcela mensal: R${" "}
                  {editParcelas && Number(editParcelas) > 0
                    ? (editValorCents / 100 / Number(editParcelas)).toFixed(2)
                    : "0.00"}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditando(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
