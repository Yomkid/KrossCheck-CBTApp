// src/simulator/admin/admin.controller.ts
import {
    Controller,
    Get,
    Query,
    UseGuards,
    ParseIntPipe,
    DefaultValuePipe
} from '@nestjs/common';
// Add to src/simulator/admin/admin.controller.ts

import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { Body, Post, Put, Delete, Param, ParseUUIDPipe, Req } from '@nestjs/common';


import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth,
    ApiQuery
} from '@nestjs/swagger';
import { AdminService } from './admin.service';

@ApiTags('Admin - Simulator Analytics')
@ApiBearerAuth()
@Controller('admin/simulator')
// @UseGuards(JwtAuthGuard, AdminGuard) // Add your auth guards
export class AdminController {
    constructor(private readonly adminService: AdminService) { }

    @Get('dashboard')
    @ApiOperation({
        summary: 'Get admin dashboard overview',
        description: 'Returns comprehensive overview of simulator usage, performance, and trends'
    })
    @ApiQuery({ name: 'orgId', required: false, description: 'Filter by organization ID' })
    @ApiResponse({
        status: 200,
        description: 'Dashboard data retrieved',
        schema: {
            example: {
                summary: {
                    totalSimulators: 1250,
                    activeSimulators: 45,
                    completedSimulators: 1100,
                    completionRate: 88.0,
                    averageScore: 75.5,
                    totalUsers: 450,
                    last30Days: 320,
                    last7Days: 85
                },
                trends: {
                    daily: [
                        { date: '2026-01-07', count: 12 },
                        { date: '2026-01-08', count: 15 },
                        { date: '2026-01-09', count: 18 }
                    ],
                    monthly: [
                        { month: 'Aug 2025', count: 150 },
                        { month: 'Sep 2025', count: 200 },
                        { month: 'Oct 2025', count: 180 }
                    ]
                }
            }
        }
    })
    async getDashboard(@Query('orgId') orgId?: string) {
        return this.adminService.getDashboardOverview(orgId);
    }

    @Get('sectors/analytics')
    @ApiOperation({
        summary: 'Get sector-wise analytics',
        description: 'Returns performance metrics for each sector'
    })
    @ApiQuery({ name: 'orgId', required: false })
    @ApiResponse({ status: 200, description: 'Sector analytics retrieved' })
    async getSectorAnalytics(@Query('orgId') orgId?: string) {
        return this.adminService.getSectorAnalytics(orgId);
    }

    @Get('users/performance')
    @ApiOperation({
        summary: 'Get user performance analytics',
        description: 'Returns top performers and most active users'
    })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'orgId', required: false })
    @ApiResponse({ status: 200, description: 'User performance data retrieved' })
    async getUserPerformance(
        @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
        @Query('orgId') orgId?: string
    ) {
        return this.adminService.getUserPerformanceAnalytics(limit, orgId);
    }

    @Get('difficulty/analytics')
    @ApiOperation({
        summary: 'Get difficulty mode analytics',
        description: 'Returns usage and performance stats per difficulty mode'
    })
    @ApiQuery({ name: 'orgId', required: false })
    @ApiResponse({ status: 200, description: 'Difficulty analytics retrieved' })
    async getDifficultyAnalytics(@Query('orgId') orgId?: string) {
        return this.adminService.getDifficultyAnalytics(orgId);
    }

    @Get('activity/recent')
    @ApiOperation({
        summary: 'Get recent simulator activity',
        description: 'Returns latest simulator sessions'
    })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'orgId', required: false })
    @ApiResponse({ status: 200, description: 'Recent activity retrieved' })
    async getRecentActivity(
        @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
        @Query('orgId') orgId?: string
    ) {
        return this.adminService.getRecentActivity(limit, orgId);
    }

    @Get('subscriptions/analytics')
    @ApiOperation({
        summary: 'Get subscription analytics',
        description: 'Returns subscription stats and revenue'
    })
    @ApiQuery({ name: 'orgId', required: false })
    @ApiResponse({ status: 200, description: 'Subscription analytics retrieved' })
    async getSubscriptionAnalytics(@Query('orgId') orgId?: string) {
        return this.adminService.getSubscriptionAnalytics(orgId);
    }


x
@Post('templates')
@ApiOperation({ 
    summary: 'Create simulator template',
    description: 'Create a pre-configured simulator template'
})
@ApiResponse({ status: 201, description: 'Template created successfully' })
async createTemplate(
    @Req() req,
    @Body() dto: CreateTemplateDto
) {
    return this.adminService.createTemplate(dto, req.user.id, req.user.orgId);
}

@Get('templates')
@ApiOperation({ 
    summary: 'Get all templates',
    description: 'Retrieve all simulator templates'
})
@ApiQuery({ name: 'sectorId', required: false })
@ApiQuery({ name: 'orgId', required: false })
@ApiQuery({ name: 'isPublic', required: false, type: Boolean })
@ApiResponse({ status: 200, description: 'Templates retrieved' })
async getTemplates(
    @Query('sectorId') sectorId?: string,
    @Query('orgId') orgId?: string,
    @Query('isPublic') isPublic?: boolean
) {
    return this.adminService.getTemplates(sectorId, orgId, isPublic);
}

@Get('templates/:id')
@ApiOperation({ 
    summary: 'Get template by ID',
    description: 'Retrieve detailed template information'
})
@ApiResponse({ status: 200, description: 'Template retrieved' })
async getTemplateById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getTemplateById(id);
}

@Put('templates/:id')
@ApiOperation({ 
    summary: 'Update template',
    description: 'Update existing simulator template'
})
@ApiResponse({ status: 200, description: 'Template updated' })
async updateTemplate(
    @Req() req,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTemplateDto
) {
    return this.adminService.updateTemplate(id, dto, req.user.id);
}

@Delete('templates/:id')
@ApiOperation({ 
    summary: 'Delete template',
    description: 'Soft delete a simulator template'
})
@ApiResponse({ status: 200, description: 'Template deleted' })
async deleteTemplate(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteTemplate(id);
}

@Get('templates/:id/stats')
@ApiOperation({ 
    summary: 'Get template usage statistics',
    description: 'Retrieve usage stats for a template'
})
@ApiResponse({ status: 200, description: 'Template stats retrieved' })
async getTemplateStats(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getTemplateUsageStats(id);
}
}