"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { CurrencyInput } from "@/components/ui/currency-input";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";

const CATEGORIAS = ["Alimentação", "Contas", "Compras", "Lazer", "Outros"];

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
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

function formatarMes(ym: string) {
  const [ano, mes] = ym.split("-");
  return `${MESES_PT[Number(mes) - 1]} ${ano}`;
}

function somarMes(ym: string, delta: number) {
  const [ano, mes] = ym.split("-").map(Number);
  const d = new Date(ano, mes - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

interface Casa {
  id: string;
  nome: string;
  membros: { id: string; usuarioId: string; nome: string; role: string }[];
}

const CORES_MEMBRO = [
  { borda: "border-l-4 border-l-blue-400", legenda: "bg-blue-400" },
  { borda: "border-l-4 border-l-orange-400", legenda: "bg-orange-400" },
  { borda: "border-l-4 border-l-violet-400", legenda: "bg-violet-400" },
  { borda: "border-l-4 border-l-rose-400", legenda: "bg-rose-400" },
  { borda: "border-l-4 border-l-teal-400", legenda: "bg-teal-400" },
];

interface Despesa {
  id: string;
  descricao: string;
  valor: number;
  quantidade_parcelas?: number;
  categoria: string;
  mes_referencia: string;
  status: string;
  quem_pagou: string;
  data_vencimento?: string;
  created_at?: string;
}

export default function DespesasPage() {
  const mesAtual = new Date().toISOString().slice(0, 7);
  const { usuario } = useAuth();

  const [casaId, setCasaId] = useState("");
  const [mesSelecionado, setMesSelecionado] = useState(mesAtual);
  const [modalAberto, setModalAberto] = useState(false);
  const [descricao, setDescricao] = useState("");
  const [valorCents, setValorCents] = useState(0);
  const [categoria, setCategoria] = useState("");
  const [quemPagou, setQuemPagou] = useState("");
  const [parcelas, setParcelas] = useState("");
  const [dataVencimento, setDataVencimento] = useState("");
  const [mostrarParcela, setMostrarParcela] = useState(false);
  const [ordenarPorNome, setOrdenarPorNome] = useState(false);
  const [casaModal, setCasaModal] = useState("");
  const [modalEdicaoAberto, setModalEdicaoAberto] = useState(false);
  const [despesaEditando, setDespesaEditando] = useState<Despesa | null>(null);
  const [valorEdicaoCents, setValorEdicaoCents] = useState(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Quando o usuário troca a data, sincroniza o mesSelecionado
  const handleDataVencimento = (value: string) => {
    setDataVencimento(value);
    if (value) {
      const mesData = value.slice(0, 7); // "YYYY-MM"
      setMesSelecionado(mesData);
    }
  };

  const { data: casas } = useQuery({
    queryKey: ["casas"],
    queryFn: () => api<Casa[]>("/casas"),
  });

  const casaSelecionada = casaId || casas?.[0]?.id;
  const casa = casas?.find((c) => c.id === casaSelecionada);
  const primeiroMembro = casa?.membros?.[0];
  const membroAtual = casa?.membros?.find((m) => m.usuarioId === usuario?.id);
  const casaModalId = casaModal || casaSelecionada;
  const casaDoModal = casas?.find((c) => c.id === casaModalId);
  const primeiroMembroModal = casaDoModal?.membros?.[0];
  const isAdmin = membroAtual?.role === "admin";
  const mePassado = mesSelecionado < mesAtual;
  const podeAdicionarDespesa = !mePassado || isAdmin;

  const { data: despesas } = useQuery({
    queryKey: ["despesas", casaSelecionada, mesSelecionado],
    queryFn: () =>
      api<Despesa[]>(
        `/casas/${casaSelecionada}/despesas?mes=${mesSelecionado}`,
      ),
    enabled: !!casaSelecionada,
  });

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api(`/casas/${casaModalId}/despesas`, {
        method: "POST",
        body: JSON.stringify({
          descricao: data.descricao,
          valor: Number(data.valor),
          categoria: data.categoria,
          quem_pagou: data.quem_pagou,
          mes_referencia: mesSelecionado,
          data_vencimento: data.data_vencimento || undefined,
          quantidade_parcelas: data.parcelas
            ? Number(data.parcelas)
            : undefined,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["despesas", casaModalId],
      });
      setDescricao("");
      setValorCents(0);
      setCategoria("");
      setParcelas("");
      setDataVencimento("");
      setModalAberto(false);
      toast({
        variant: "success",
        title: "Despesa cadastrada",
        description: "A despesa foi adicionada com sucesso.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Nao foi possivel cadastrar a despesa.",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, valor }: { id: string; valor: number }) =>
      api(`/casas/${casaSelecionada}/despesas/${id}`, {
        method: "PUT",
        body: JSON.stringify({ valor }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["despesas", casaSelecionada, mesSelecionado],
      });
      setModalEdicaoAberto(false);
      setDespesaEditando(null);
      toast({
        variant: "success",
        title: "Despesa atualizada",
        description: "O valor da despesa foi atualizado com sucesso.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Nao foi possivel atualizar a despesa.",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      api(`/casas/${casaSelecionada}/despesas/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["despesas", casaSelecionada, mesSelecionado],
      });
      toast({
        variant: "success",
        title: "Despesa excluida",
        description: "A despesa foi removida com sucesso.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Nao foi possivel excluir a despesa.",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      descricao,
      valor: valorCents / 100,
      categoria: categoria || "Outros",
      quem_pagou: quemPagou || primeiroMembroModal?.id,
      parcelas: parcelas || undefined,
      data_vencimento: dataVencimento || undefined,
    });
  };

  const avisarSemPermissao = () => {
    toast({
      variant: "destructive",
      title: "Acesso negado",
      description: "Somente administradores podem excluir ou alterar despesas.",
    });
  };

  const handleEditarClick = (despesa: Despesa) => {
    if (!isAdmin) {
      avisarSemPermissao();
      return;
    }
    setDespesaEditando(despesa);
    setValorEdicaoCents(Math.round(despesa.valor * 100));
    setModalEdicaoAberto(true);
  };

  const handleSalvarEdicao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!despesaEditando) return;
    updateMutation.mutate({
      id: despesaEditando.id,
      valor: valorEdicaoCents / 100,
    });
  };

  const handleExcluirClick = (despesa: Despesa) => {
    if (!isAdmin) {
      avisarSemPermissao();
      return;
    }

    const confirmou = window.confirm(
      `Deseja realmente excluir a despesa \"${despesa.descricao}\"?`,
    );
    if (!confirmou) return;
    deleteMutation.mutate(despesa.id);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col items-center sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold text-slate-800">Despesas</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie as despesas da casa
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setMesSelecionado((m) => somarMes(m, -1))}
            className="px-3 py-2 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-slate-500"
            aria-label="Mês anterior"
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
            aria-label="Próximo mês"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {casas?.map((c) => (
          <Button
            key={c.id}
            variant={casaSelecionada === c.id ? "default" : "outline"}
            size="sm"
            onClick={() => setCasaId(c.id)}
          >
            {c.nome}
          </Button>
        ))}
      </div>

      <div className="flex justify-end">
        <div className="flex flex-col items-end gap-1">
          <Button
            disabled={!casaSelecionada || !podeAdicionarDespesa}
            onClick={() => {
              setCasaModal(casaSelecionada || "");
              setQuemPagou("");
              setModalAberto(true);
            }}
          >
            Nova Despesa
          </Button>
          {mePassado && !isAdmin && (
            <p className="text-xs text-slate-500">
              Apenas administradores podem adicionar despesas em meses passados.
            </p>
          )}
        </div>

        <Modal
          open={modalAberto}
          onClose={() => setModalAberto(false)}
          title="Nova Despesa"
        >
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Residência</Label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {casas?.map((c) => (
                    <label
                      key={c.id}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                        casaModalId === c.id
                          ? "border-green-600 bg-green-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:border-green-400"
                      }`}
                    >
                      <input
                        type="radio"
                        name="residencia"
                        value={c.id}
                        checked={casaModalId === c.id}
                        onChange={() => {
                          setCasaModal(c.id);
                          setQuemPagou("");
                        }}
                        className="sr-only"
                      />
                      {c.nome}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Input
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: Mercado"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Valor (R$)</Label>
                <CurrencyInput
                  value={valorCents}
                  onChange={setValorCents}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {CATEGORIAS.map((cat) => (
                    <label
                      key={cat}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                        (categoria || "Outros") === cat
                          ? "border-green-600 bg-green-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:border-green-400"
                      }`}
                    >
                      <input
                        type="radio"
                        name="categoria"
                        value={cat}
                        checked={(categoria || "Outros") === cat}
                        onChange={() => setCategoria(cat)}
                        className="sr-only"
                      />
                      {cat}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Quem pagou</Label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {casaDoModal?.membros?.map((m) => (
                    <label
                      key={m.id}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                        (quemPagou || primeiroMembroModal?.id) === m.id
                          ? "border-green-600 bg-green-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:border-green-400"
                      }`}
                    >
                      <input
                        type="radio"
                        name="quemPagou"
                        value={m.id}
                        checked={
                          (quemPagou || primeiroMembroModal?.id) === m.id
                        }
                        onChange={() => setQuemPagou(m.id)}
                        className="sr-only"
                      />
                      {m.nome}
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Data da despesa</Label>
                <Input
                  type="date"
                  value={dataVencimento}
                  onChange={(e) => handleDataVencimento(e.target.value)}
                />
                {dataVencimento && (
                  <p className="text-xs text-slate-500">
                    Registrará em:{" "}
                    <strong>{formatarMes(mesSelecionado)}</strong>
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Parcelas (opcional)</Label>
                <Input
                  type="number"
                  min="2"
                  value={parcelas}
                  onChange={(e) => setParcelas(e.target.value)}
                  placeholder="Ex: 3 para 3x"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Modal>

        <Modal
          open={modalEdicaoAberto}
          onClose={() => {
            setModalEdicaoAberto(false);
            setDespesaEditando(null);
          }}
          title="Editar valor da despesa"
        >
          <form onSubmit={handleSalvarEdicao}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Input value={despesaEditando?.descricao || ""} disabled />
              </div>
              <div className="space-y-2">
                <Label>Novo valor (R$)</Label>
                <CurrencyInput
                  value={valorEdicaoCents}
                  onChange={setValorEdicaoCents}
                  required
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>

      {despesas && despesas.length > 0 ? (
        <div className="rounded-lg border overflow-hidden">
          {/* Legenda de cores + toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50 border-b">
            <div className="flex flex-wrap gap-3">
              {casa?.membros?.map((m, i) => (
                <span
                  key={m.id}
                  className="flex items-center gap-1.5 text-xs text-slate-600"
                >
                  <span
                    className={`inline-block w-3 h-3 rounded-sm ${CORES_MEMBRO[i % CORES_MEMBRO.length].legenda}`}
                  />
                  {m.nome}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMostrarParcela((v) => !v)}
              className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                mostrarParcela
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white text-slate-600 border-slate-300 hover:border-slate-400"
              }`}
            >
              {mostrarParcela
                ? "Mostrando: parcela mensal"
                : "Mostrando: valor total"}
            </button>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="text-left px-2 py-3 font-medium text-slate-600 w-[72px]">
                  Ações
                </th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">
                  Data
                </th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">
                  Descrição
                </th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">
                  Categoria
                </th>
                <th
                  className="text-left px-4 py-3 font-medium text-slate-600 cursor-pointer select-none hover:text-slate-900 group"
                  onClick={() => setOrdenarPorNome((v) => !v)}
                  title="Ordenar por nome"
                >
                  Quem pagou{" "}
                  <span className="text-slate-400 group-hover:text-slate-600">
                    {ordenarPorNome ? "↑" : "↕"}
                  </span>
                </th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">
                  Valor
                </th>
              </tr>
            </thead>
            <tbody>
              {[...despesas]
                .sort((a, b) => {
                  if (ordenarPorNome) {
                    const na =
                      casa?.membros?.find((m) => m.id === a.quem_pagou)?.nome ??
                      "";
                    const nb =
                      casa?.membros?.find((m) => m.id === b.quem_pagou)?.nome ??
                      "";
                    return na.localeCompare(nb, "pt-BR");
                  }
                  const da = a.data_vencimento ?? a.created_at ?? "";
                  const db = b.data_vencimento ?? b.created_at ?? "";
                  return da.localeCompare(db);
                })
                .map((d, idx) => {
                  const membroIdx =
                    casa?.membros?.findIndex((m) => m.id === d.quem_pagou) ??
                    -1;
                  const bgLinha = idx % 2 === 0 ? "bg-white" : "bg-slate-50/50";
                  const bordaLinha =
                    membroIdx >= 0
                      ? CORES_MEMBRO[membroIdx % CORES_MEMBRO.length].borda
                      : "";
                  const nomeQuemPagou =
                    casa?.membros?.find((m) => m.id === d.quem_pagou)?.nome ??
                    d.quem_pagou;
                  const dataExibir = d.data_vencimento
                    ? new Date(d.data_vencimento).toLocaleDateString("pt-BR")
                    : d.created_at
                      ? new Date(d.created_at).toLocaleDateString("pt-BR")
                      : "—";
                  const parcelas =
                    d.quantidade_parcelas && d.quantidade_parcelas > 1
                      ? d.quantidade_parcelas
                      : null;
                  const valorExibir =
                    mostrarParcela && parcelas ? d.valor / parcelas : d.valor;
                  return (
                    <tr key={d.id} className={`${bgLinha} ${bordaLinha}`}>
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditarClick(d)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                            title="Editar valor"
                            aria-label="Editar valor"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExcluirClick(d)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Excluir despesa"
                            aria-label="Excluir despesa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {dataExibir}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {d.descricao}
                        {parcelas && (
                          <span className="ml-1.5 text-xs text-slate-400 font-normal">
                            {parcelas}x
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {d.categoria}
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-medium">
                        {nomeQuemPagou}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">
                        R$ {valorExibir.toFixed(2)}
                        {mostrarParcela && parcelas && (
                          <span className="block text-xs text-slate-400 font-normal">
                            total R$ {d.valor.toFixed(2)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
            <tfoot>
              <tr className="border-t bg-slate-50">
                <td
                  colSpan={5}
                  className="px-4 py-3 font-medium text-slate-600"
                >
                  Total
                </td>
                <td className="px-4 py-3 text-right font-bold text-slate-800">
                  R${" "}
                  {despesas
                    .reduce((s, d) => {
                      const parc =
                        d.quantidade_parcelas && d.quantidade_parcelas > 1
                          ? d.quantidade_parcelas
                          : null;
                      return (
                        s + (mostrarParcela && parc ? d.valor / parc : d.valor)
                      );
                    }, 0)
                    .toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <div className="rounded-lg border py-12 text-center text-muted-foreground">
          Nenhuma despesa neste mês.
        </div>
      )}
    </div>
  );
}
