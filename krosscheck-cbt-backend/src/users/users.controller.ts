import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgContextGuard } from '../auth/guards/org-context.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@UseGuards(JwtAuthGuard, OrgContextGuard)
@Controller('orgs/:orgId/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @UseGuards(PermissionsGuard)
  @Permissions('MEMBER_MANAGE')
  @Get()
  async list(@Param('orgId') orgId: string, @Query() query: QueryUsersDto, @Req() req: any) {
    return this.usersService.list(orgId, query, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('MEMBER_INVITE')
  @Post()
  async create(@Param('orgId') orgId: string, @Body() dto: CreateUserDto, @Req() req: any) {
    return this.usersService.create(orgId, dto, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('MEMBER_MANAGE')
  @Get(':userId')
  async getOne(@Param('orgId') orgId: string, @Param('userId') userId: string) {
    return this.usersService.getOne(orgId, userId);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('MEMBER_MANAGE')
  @Patch(':userId')
  async update(
    @Param('orgId') orgId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateUserDto,
    @Req() req: any,
  ) {
    return this.usersService.update(orgId, userId, dto, req);
  }

  @UseGuards(PermissionsGuard)
  @Permissions('MEMBER_MANAGE')
  @Delete(':userId')
  async remove(@Param('orgId') orgId: string, @Param('userId') userId: string, @Req() req: any) {
    return this.usersService.remove(orgId, userId, req);
  }
}