import { Controller, Get, Post, Body, Param, Delete } from '@nestjs/common';
import { SectorExamsService } from './sector-exams.service';
import { CreateSectorExamDto } from './dto/create-sector-exam.dto';

@Controller('sector-exams')
export class SectorExamsController {
  constructor(private readonly sectorExamsService: SectorExamsService) {}

  @Post()
  create(@Body() dto: CreateSectorExamDto) {
    return this.sectorExamsService.create(dto);
  }

  @Get()
  findAll() {
    return this.sectorExamsService.findAll();
  }

  @Get('sector/:sectorId')
  findBySector(@Param('sectorId') sectorId: string) {
    return this.sectorExamsService.findBySector(sectorId);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.sectorExamsService.remove(id);
  }
}
