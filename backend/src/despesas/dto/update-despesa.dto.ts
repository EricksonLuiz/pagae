import { IsString, IsNumber, IsOptional, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateDespesaDto {
  @IsOptional()
  @IsString()
  descricao?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  valor?: number;

  @IsOptional()
  @IsString()
  categoria?: string;

  @IsOptional()
  @IsDateString()
  data_vencimento?: string;

  @IsOptional()
  @IsString()
  quem_pagou?: string;

  @IsOptional()
  @IsString()
  status?: string;
}
