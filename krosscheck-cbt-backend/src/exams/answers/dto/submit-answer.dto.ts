import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class SubmitAnswerDto {
  @IsString()
  @IsNotEmpty()
  questionId: string;

  // answer payload - string or serialized JSON; we'll store as JSON in DB
  @IsNotEmpty()
  response: any;

  @IsOptional()
  @IsString()
  note?: string; // optional note
}
