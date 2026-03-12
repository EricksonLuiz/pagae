"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  className,
}: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  // Fechar com Escape
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  // Bloquear scroll do body
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    // Backdrop — usa flexbox para centralizar, sem transforms no conteúdo
    <div
      ref={overlayRef}
      className="fixed inset-0 flex items-center justify-center bg-black/60"
      style={{ zIndex: 9000 }}
      onMouseDown={(e) => {
        // Fechar ao clicar no backdrop
        if (e.target === overlayRef.current) onClose();
      }}
    >
      {/* Conteúdo do modal — sem CSS transform, sem overflow:hidden */}
      <div
        className={cn(
          "relative w-full max-w-lg rounded-lg border bg-white shadow-xl p-6",
          className,
        )}
        style={{ zIndex: 9001 }}
      >
        {/* Cabeçalho */}
        {title && (
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold leading-none tracking-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {children}
      </div>
    </div>,
    document.body,
  );
}
