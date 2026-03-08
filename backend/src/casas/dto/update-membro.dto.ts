import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateMembroDto {
  @IsOptional()
  @IsString()
  nome?: string;

  @IsOptional()
  @IsString()
  chave_pix?: string;

  @IsOptional()
  @IsString()
  role?: 'admin' | 'membro';

  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
