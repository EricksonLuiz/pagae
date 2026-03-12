"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

function ExportButtons({ casaId, mes }: { casaId: string; mes: string }) {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const download = async (format: "csv" | "excel") => {
    if (!token) return;
    const res = await fetch(
      `${API_URL}/casas/${casaId}/exportar/${format}?mes=${mes}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `despesas.${format === "csv" ? "csv" : "xlsx"}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={() => download("csv")}>
        Exportar CSV
      </Button>
      <Button variant="outline" onClick={() => download("excel")}>
        Exportar Excel
      </Button>
    </div>
  );
}

interface Casa {
  id: string;
  nome: string;
}

interface Despesa {
  id: string;
  descricao: string;
  valor: number;
  categoria: string;
  mes_referencia: string;
  criado_em: string;
  rateios: { status: string }[];
}

export default function HistoricoPage() {
  const [casaId, setCasaId] = useState("");
  const [mes, setMes] = useState(new Date().toISOString().slice(0, 7));

  const { data: casas } = useQuery({
    queryKey: ["casas"],
    queryFn: () => api<Casa[]>("/casas"),
  });

  const casaSelecionada = casaId || casas?.[0]?.id;

  const { data: despesas } = useQuery({
    queryKey: ["despesas-historico", casaSelecionada, mes],
    queryFn: () =>
      api<Despesa[]>(`/casas/${casaSelecionada}/despesas?mes=${mes}`),
    enabled: !!casaSelecionada,
  });

  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return d.toISOString().slice(0, 7);
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Histórico</h1>
          <p className="text-muted-foreground mt-1">Despesas por mês</p>
        </div>
        {casaSelecionada && (
          <ExportButtons casaId={casaSelecionada} mes={mes} />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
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

      <div className="flex gap-2 flex-wrap">
        {meses.map((m) => (
          <Button
            key={m}
            variant={mes === m ? "default" : "outline"}
            size="sm"
            onClick={() => setMes(m)}
          >
            {m}
          </Button>
        ))}
      </div>

      <div className="rounded-lg border overflow-hidden">
        {despesas && despesas.length > 0 ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b">
                <th className="text-left px-4 py-3 font-medium text-slate-600">
                  Data
                </th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">
                  Descrição
                </th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">
                  Categoria
                </th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">
                  Valor
                </th>
              </tr>
            </thead>
            <tbody>
              {[...despesas]
                .sort((a, b) => a.criado_em.localeCompare(b.criado_em))
                .map((d, i) => (
                  <tr
                    key={d.id}
                    className={i % 2 === 0 ? "bg-white" : "bg-slate-50/50"}
                  >
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {new Date(d.criado_em).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {d.descricao}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{d.categoria}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      R$ {d.valor.toFixed(2)}
                    </td>
                  </tr>
                ))}
            </tbody>
            <tfoot>
              <tr className="border-t bg-slate-50">
                <td
                  colSpan={3}
                  className="px-4 py-3 font-medium text-slate-600"
                >
                  Total
                </td>
                <td className="px-4 py-3 text-right font-bold text-slate-800">
                  R$ {despesas.reduce((s, d) => s + d.valor, 0).toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <div className="py-12 text-center text-muted-foreground">
            Nenhuma despesa neste período.
          </div>
        )}
      </div>
    </div>
  );
}
