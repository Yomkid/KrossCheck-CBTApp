// dto/bulk-create-exam.dto.ts
import { Type } from 'class-transformer'
import { ValidateNested, ArrayMinSize } from 'class-validator'
import { CreateExamDto } from './create-exam.dto'

export class BulkCreateExamDto {
  @ValidateNested({ each: true })
  @Type(() => CreateExamDto)
  @ArrayMinSize(1)
  exams: CreateExamDto[]
}
