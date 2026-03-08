import { IsString, IsNumber, IsOptional, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDespesaDto {
  @IsString()
  descricao: string;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  valor: number;

  @IsString()
  categoria: string;

  @IsOptional()
  @IsDateString()
  data_vencimento?: string;

  @IsString()
  quem_pagou: string; // membroId

  @IsString()
  mes_referencia: string; // formato YYYY-MM

  @IsOptional()
  @Min(2)
  @Type(() => Number)
  quantidade_parcelas?: number;

  @IsOptional()
  @IsString()
  despesa_recorrente_id?: string;
}
