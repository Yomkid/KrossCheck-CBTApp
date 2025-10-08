import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateSectorExamDto {
  @IsUUID()
  @IsNotEmpty()
  sectorId: string;

  @IsUUID()
  @IsNotEmpty()
  examId: string;
}
