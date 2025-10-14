import { Controller, Get, Post, Body, Param, Patch, Delete, Query, UseGuards, Req } from '@nestjs/common';
import { SectorsService } from './sectors.service';
import { CreateSectorDto } from './dto/create-sector.dto';
import { UpdateSectorDto } from './dto/update-sector.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // or your auth guard

@Controller('sectors')
export class SectorsController {
    constructor(private readonly sectorsService: SectorsService) { }

    @Post()
    create(@Body() dto: CreateSectorDto) {
        return this.sectorsService.create(dto);
    }

    @Get()
    findAll() {
        return this.sectorsService.findAll();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.sectorsService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() dto: UpdateSectorDto) {
        return this.sectorsService.update(id, dto);
    }

    @Delete(':id')
    remove(@Param('id') id: string) {
        return this.sectorsService.remove(id);
    }

    // 🔹 NEW: Get premium sectors
    @Get('type/premium')
    findPremiumSectors() {
        return this.sectorsService.findPremiumSectors();
    }

    // 🔹 NEW: Get free sectors  
    @Get('type/free')
    findFreeSectors() {
        return this.sectorsService.findFreeSectors();
    }

    // 🔹 NEW: Get sectors by access type
    @Get('access/:type')
    findByAccessType(@Param('type') type: 'free' | 'premium' | 'restricted') {
        return this.sectorsService.findByAccessType(type);
    }

    // 🔹 NEW: Get accessible sectors for authenticated user
    @UseGuards(JwtAuthGuard)
    @Get('user/accessible')
    findAccessibleSectors(@Req() req) {
        const user = req.user;
        const isOrgUser = !!user.orgId;

        return this.sectorsService.findAccessibleSectors(
            isOrgUser ? undefined : user.id,
            isOrgUser ? user.orgId : undefined
        );
    }
}