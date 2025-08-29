import { Controller, Get, Post, Body, Param, Put, Delete, UseGuards, Req } from '@nestjs/common';
import { MenusService } from './menus.service';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // or your auth guard


@Controller('menus')
@UseGuards(JwtAuthGuard)
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Post()
  create(@Body() dto: CreateMenuDto, @Req() req: any) {
    return this.menusService.create(dto, {
      ...req.user,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('my')
  getMyMenus(@Req() req: any) {
    return this.menusService.getMenusForUser(req.user);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.menusService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateMenuDto, @Req() req: any) {
    return this.menusService.update(id, dto, {
      ...req.user,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.menusService.remove(id, {
      ...req.user,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
