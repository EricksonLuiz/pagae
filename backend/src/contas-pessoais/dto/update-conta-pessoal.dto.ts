import { IsString, IsNumber, IsOptional, IsDateString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateContaPessoalDto {
  @IsOptional()
  @IsString()
  descricao?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  valor_total?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  parcelas?: number;

  @IsOptional()
  @IsDateString()
  data_vencimento?: string;
}
