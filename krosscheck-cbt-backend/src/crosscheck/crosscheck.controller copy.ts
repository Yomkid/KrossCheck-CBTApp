import { Controller, Post, Body, Req, Get, Param } from '@nestjs/common';
import { RunCrosscheckDto } from "./dto/run-crosscheck.dto";
import { CrosscheckService } from './crosscheck.service';
import { PublicService } from './public/public.service';

@Controller('crosscheck')
export class CrosscheckController {
  constructor(
    private readonly crosscheckService: CrosscheckService,
    private readonly publicService: PublicService, // ✅ Inject it
  ) { }

  @Get('results/:id')
  async getCrosscheckResult(@Param('id') id: string) {
    return this.publicService.getCrosscheckResult(id);
  }


  @Post('run')
  run(
    @Req() req,
    @Body() dto: RunCrosscheckDto,
  ) {
    return this.crosscheckService.run(req.user.id, dto);
  }
}

