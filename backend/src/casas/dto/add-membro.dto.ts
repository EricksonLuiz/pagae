import { IsEmail, IsString, IsOptional } from 'class-validator';

export class AddMembroDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  nome?: string;

  @IsOptional()
  @IsString()
  role?: 'admin' | 'membro';
}
