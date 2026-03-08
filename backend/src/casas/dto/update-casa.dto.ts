import { IsString, IsOptional } from 'class-validator';

export class UpdateCasaDto {
  @IsOptional()
  @IsString()
  nome?: string;

  @IsOptional()
  @IsString()
  descricao?: string;
}
