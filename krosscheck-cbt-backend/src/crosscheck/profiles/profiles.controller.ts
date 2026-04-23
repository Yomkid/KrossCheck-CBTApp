// /src/crosscheck/profiles/profiles.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { ProfilesService } from './profiles.service';
import { CreateProfileDto } from '../dto/create-profile.dto';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('crosscheck/profiles')
@UseGuards(JwtAuthGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get()
  async list(@Query() query: any, @Req() req: any) {
    // Try different property names
    const userId = req.user?.id || req.user?.sub || req.user?.userId;
    console.log('Extracted userId for list:', userId);
    return this.profilesService.list(query, userId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: any) {
    const userId = req.user?.id || req.user?.sub || req.user?.userId;
    return this.profilesService.findOne(id, userId);
  }

  @Post()
  async create(@Body() dto: CreateProfileDto, @Req() req: any) {
    // Debug: Log what's in req.user
    console.log('req.user:', JSON.stringify(req.user, null, 2));
    
    // Try different property names
    const userId = req.user?.id || req.user?.sub || req.user?.userId;
    console.log('Extracted userId:', userId);
    
    if (!userId) {
      throw new UnauthorizedException('User ID not found in token');
    }
    
    return this.profilesService.create(dto, userId);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateProfileDto, @Req() req: any) {
    const userId = req.user?.id || req.user?.sub || req.user?.userId;
    return this.profilesService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: any) {
    const userId = req.user?.id || req.user?.sub || req.user?.userId;
    return this.profilesService.remove(id);
  }
}