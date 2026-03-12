import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsObject, IsUUID } from 'class-validator';

// export class SubmitAnswerDto {
//   @IsString()
//   @IsNotEmpty()
//   questionId: string;

//   // answer payload - string or serialized JSON; we'll store as JSON in DB
//   @IsNotEmpty()
//   response: any;

//   @IsOptional()
//   @IsString()
//   note?: string; // optional note
// }

export class SubmitAnswerDto {
    @ApiProperty({ example: 'question-uuid' })
    @IsUUID()
    @IsNotEmpty()
    questionId: string;

    @ApiProperty({ 
        example: { selectedOptions: ['A'] },
        description: 'Answer data - structure depends on question type'
    })
    @IsObject()
    @IsNotEmpty()
    response: any;
}