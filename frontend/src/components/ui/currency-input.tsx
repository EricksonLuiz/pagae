"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface CurrencyInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value" | "type"
> {
  value: number; // valor em centavos (inteiro)
  onChange: (cents: number) => void;
}

/**
 * Input de moeda BRL.
 * `value` é o valor em centavos (ex: 4291 = R$ 42,91).
 * `onChange` devolve o novo valor em centavos.
 */
export const CurrencyInput = React.forwardRef<
  HTMLInputElement,
  CurrencyInputProps
>(({ className, value, onChange, ...props }, ref) => {
  const formatted = (value / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      onChange(Math.floor(value / 10));
    }
  };

  const handleInput = (e: React.FormEvent<HTMLInputElement>) => {
    const raw = (e.nativeEvent as InputEvent).data;
    if (!raw) return;
    const digit = raw.replace(/\D/g, "");
    if (!digit) return;
    const next = value * 10 + Number(digit);
    // Limite: R$ 999.999,99
    if (next > 99999999) return;
    onChange(next);
  };

  return (
    <input
      ref={ref}
      inputMode="numeric"
      value={formatted}
      onInput={handleInput}
      onKeyDown={handleKeyDown}
      onChange={() => {}} // controlado via onInput/onKeyDown
      className={cn(
        "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});

CurrencyInput.displayName = "CurrencyInput";
