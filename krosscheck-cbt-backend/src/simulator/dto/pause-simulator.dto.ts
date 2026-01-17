// src/simulator/dto/pause-simulator.dto.ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class PauseSimulatorDto {
    @ApiPropertyOptional({ 
        example: 'Taking a short break',
        description: 'Optional reason for pausing'
    })
    @IsOptional()
    @IsString()
    reason?: string;
}