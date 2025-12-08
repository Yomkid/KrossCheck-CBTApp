import { IsOptional, IsPositive, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class PaginationDto {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @IsPositive()
    limit?: number = 10;

    get skip(): number {
        const pageNum = this.page ?? 1;
        const limitNum = this.limit ?? 10;
        return (pageNum - 1) * limitNum;
    }
}