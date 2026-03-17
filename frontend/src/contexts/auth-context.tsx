"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Usuario {
  id: string;
  nome: string;
  email: string;
}

interface AuthContextType {
  usuario: Usuario | null;
  token: string | null;
  login: (email: string, senha: string) => Promise<void>;
  register: (
    nome: string,
    email: string,
    senha: string,
    chave_pix?: string,
  ) => Promise<void>;
  logout: () => void;
  atualizarUsuario: (dados: Partial<Usuario>) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem("token");
    const u = localStorage.getItem("usuario");
    if (t && u) {
      setToken(t);
      setUsuario(JSON.parse(u));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, senha: string) => {
    const res = await api<{ access_token: string; usuario: Usuario }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, senha }),
      },
    );
    localStorage.setItem("token", res.access_token);
    localStorage.setItem("usuario", JSON.stringify(res.usuario));
    setToken(res.access_token);
    setUsuario(res.usuario);
  };

  const register = async (
    nome: string,
    email: string,
    senha: string,
    chave_pix?: string,
  ) => {
    const res = await api<{ access_token: string; usuario: Usuario }>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ nome, email, senha, chave_pix }),
      },
    );
    localStorage.setItem("token", res.access_token);
    localStorage.setItem("usuario", JSON.stringify(res.usuario));
    setToken(res.access_token);
    setUsuario(res.usuario);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    setToken(null);
    setUsuario(null);
  };

  const atualizarUsuario = (dados: Partial<Usuario>) => {
    setUsuario((prev) => {
      if (!prev) return prev;
      const atualizado = { ...prev, ...dados };
      localStorage.setItem("usuario", JSON.stringify(atualizado));
      return atualizado;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        login,
        register,
        logout,
        atualizarUsuario,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
