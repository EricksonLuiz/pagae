import { IsString, IsNumber, IsOptional, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateContaPessoalDto {
  @IsString()
  descricao: string;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  valor_total: number;

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  parcelas: number;

  @IsString()
  mes_referencia: string;

  @IsOptional()
  @IsDateString()
  data_vencimento?: string;
}
