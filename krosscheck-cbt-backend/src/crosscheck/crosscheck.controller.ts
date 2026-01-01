import { Controller, Post, Body, Req, Get, Param } from '@nestjs/common';
import { RunCrosscheckDto } from "./dto/run-crosscheck.dto";
import { CrosscheckService } from './crosscheck.service';

@Controller('crosscheck')
export class CrosscheckController {
  publicService: any;
  constructor(private readonly crosscheckService: CrosscheckService) {}

  @Post('run')
  run(
    @Req() req,
    @Body() dto: RunCrosscheckDto,
  ) {
    return this.crosscheckService.run(req.user.id, dto);
  }


  @Get('crosscheck/:id')
async getCrosscheckResult(@Param('id') id: string) { // Changed to string
  return this.publicService.getCrosscheckResult(id);
}
}

