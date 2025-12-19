import { Controller, Post, Body, Req } from '@nestjs/common';
import { RunCrosscheckDto } from "./dto/run-crosscheck.dto";
import { CrosscheckService } from './crosscheck.service';

@Controller('crosscheck')
export class CrosscheckController {
  constructor(private readonly crosscheckService: CrosscheckService) {}

  @Post('run')
  run(
    @Req() req,
    @Body() dto: RunCrosscheckDto,
  ) {
    return this.crosscheckService.run(req.user.id, dto);
  }
}

