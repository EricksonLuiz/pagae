import { IsString, IsOptional } from 'class-validator';

export class CreateCasaDto {
  @IsString()
  nome: string;

  @IsOptional()
  @IsString()
  descricao?: string;

  @IsOptional()
  @IsString()
  nomeAdmin?: string;
}
