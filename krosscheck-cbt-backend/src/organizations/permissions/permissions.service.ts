// src/permissions/permissions.service.ts
import {
    Injectable,
    BadRequestException,
    NotFoundException,
    ForbiddenException,
    OnModuleInit,
    Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import {
    SYSTEM_PERMISSIONS,
    DEFAULT_ROLE_PERMISSION_GRANTS,
    PLATFORM_ONLY_PERMISSION_NAMES,
    SYSTEM_ADMIN_PERMISSION,
} from '../../config/system-permissions.config';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@Injectable()
export class PermissionsService implements OnModuleInit {
    private readonly logger = new Logger(PermissionsService.name);

    constructor(
        private prisma: PrismaService,
        private auditLogs: AuditLogsService,
    ) { }

    // async onModuleInit() {
    //     try {
    //         this.logger.log('Starting permission initialization...');

    //         // 1) Ensure system permissions exist (orgId = null)
    //         for (const p of SYSTEM_PERMISSIONS) {
    //             await this.upsertSystemPermission(p);
    //         }
    //         this.logger.log(`Seeded ${SYSTEM_PERMISSIONS.length} system permissions.`);

    //         // 2) Grant defaults to Owner/Admin in every org
    //         const orgs = await this.prisma.organization.findMany({
    //             select: { id: true, name: true }
    //         });
    //         const allSystemPerms = await this.prisma.permission.findMany({
    //             where: { orgId: null },
    //         });

    //         this.logger.log(`Processing ${orgs.length} organizations...`);

    //         for (const org of orgs) {
    //             const roles = await this.prisma.role.findMany({
    //                 where: {
    //                     orgId: org.id,
    //                     name: { in: Object.keys(DEFAULT_ROLE_PERMISSION_GRANTS) }
    //                 },
    //             });

    //             this.logger.log(`Processing ${roles.length} roles for org ${org.name}...`);

    //             for (const role of roles) {
    //                 const grants = DEFAULT_ROLE_PERMISSION_GRANTS[role.name];
    //                 let permsToGrant = allSystemPerms;

    //                 // Handle the grants logic properly
    //                 if (grants === '*') {
    //                     // Grant all permissions
    //                     this.logger.log(`Granting ALL permissions to role ${role.name}`);
    //                 } else if (Array.isArray(grants)) {
    //                     // Grant specific permissions
    //                     permsToGrant = allSystemPerms.filter(p => grants.includes(p.name));
    //                     this.logger.log(`Granting ${permsToGrant.length} specific permissions to role ${role.name}`);
    //                 }

    //                 for (const perm of permsToGrant) {
    //                     // create if missing
    //                     await this.prisma.rolePermission.upsert({
    //                         where: {
    //                             roleId_permissionId: {
    //                                 roleId: role.id,
    //                                 permissionId: perm.id
    //                             }
    //                         },
    //                         update: {},
    //                         create: {
    //                             roleId: role.id,
    //                             permissionId: perm.id
    //                         },
    //                     });
    //                 }
    //             }
    //         }

    //         this.logger.log('Default role permission grants ensured for all orgs.');
    //     } catch (error) {
    //         this.logger.error('Failed to initialize permissions:', error);
    //         throw error;
    //     }
    // }

    // Also update the onModuleInit to ensure System Admin has ALL existing permissions
    async onModuleInit() {
        try {
            this.logger.log('Starting permission initialization...');

            // 1) Ensure system permissions exist (orgId = null)
            for (const p of SYSTEM_PERMISSIONS) {
                await this.upsertSystemPermission(p);
            }
            this.logger.log(`Seeded ${SYSTEM_PERMISSIONS.length} system permissions.`);

            // 2) Grant ALL permissions to System Administrator role
            await this.grantAllPermissionsToSystemAdmin();

            // 3) Grant defaults to Owner/Admin in every org
            const orgs = await this.prisma.organization.findMany({
                where: { isSystem: false },
                select: { id: true, name: true }
            });
            const allSystemPerms = await this.prisma.permission.findMany({
                where: { orgId: null },
            });

            // These permissions are reserved for platform administration.
            const tenantAssignableSystemPerms = allSystemPerms.filter(
                permission =>
!PLATFORM_ONLY_PERMISSION_NAMES.has(permission.name),
            );

            this.logger.log(`Processing ${orgs.length} organizations...`);

            for (const org of orgs) {
                const roles = await this.prisma.role.findMany({
                    where: {
                        orgId: org.id,
                        name: { in: Object.keys(DEFAULT_ROLE_PERMISSION_GRANTS) }
                    },
                });

                this.logger.log(`Processing ${roles.length} roles for org ${org.name}...`);

                for (const role of roles) {
                    const grants = DEFAULT_ROLE_PERMISSION_GRANTS[role.name];
                    let permsToGrant = tenantAssignableSystemPerms;

                    if (grants === '*') {
                        // Grant all tenant-assignable permissions, never platform-only permissions.
                        this.logger.log(
                            `Granting ${permsToGrant.length} tenant-assignable permissions to role ${role.name}`,
                        );
                    } else if (Array.isArray(grants)) {
                        permsToGrant = tenantAssignableSystemPerms.filter(
                            permission => grants.includes(permission.name),
                        );
                        this.logger.log(
                            `Granting ${permsToGrant.length} specific permissions to role ${role.name}`,
                        );
                    }

                    for (const perm of permsToGrant) {
                        await this.prisma.rolePermission.upsert({
                            where: {
                                roleId_permissionId: {
                                    roleId: role.id,
                                    permissionId: perm.id
                                }
                            },
                            update: {},
                            create: {
                                roleId: role.id,
                                permissionId: perm.id
                            },
                        });
                    }
                }
            }

            this.logger.log('Default role permission grants ensured for all orgs.');
        } catch (error) {
            this.logger.error('Failed to initialize permissions:', error);
            throw error;
        }
    }

    // Helper method to handle system permissions
    private async upsertSystemPermission(p: { name: string; description?: string }) {
        // First try to find existing system permission
        const existing = await this.prisma.permission.findFirst({
            where: {
                orgId: null,
                name: p.name
            }
        });

        if (existing) {
            // Update if description changed or was not set
            if (p.description !== undefined && existing.description !== p.description) {
                return this.prisma.permission.update({
                    where: { id: existing.id },
                    data: { description: p.description }
                });
            }
            return existing;
        } else {
            // Create new system permission
            return this.prisma.permission.create({
                data: {
                    name: p.name,
                    description: p.description ?? null,
                    orgId: null
                }
            });
        }
    }



    // ===== System + Org permissions =====

    listSystemPermissions() {
        return this.prisma.permission.findMany({
            where: { orgId: null },
            orderBy: { name: 'asc' },
        });
    }

    listOrgPermissions(orgId: string) {
        return this.prisma.permission.findMany({
            where: { orgId },
            orderBy: { name: 'asc' },
        });
    }

    // src/permissions/permissions.service.ts
    // Add this method to automatically grant new permissions to System Admin

    private async findSystemAdminRole() {
        const systemOrg = await this.prisma.organization.findUnique({
            where: { slug: 'system' },
            select: { id: true, isSystem: true },
        });

        if (!systemOrg?.isSystem) {
            this.logger.warn('Verified System Platform organization not found.');
            return null;
        }

        const roles = await this.prisma.role.findMany({
            where: { orgId: systemOrg.id },
            include: {
                rolePermissions: {
                    include: { permission: true },
                },
            },
        });

        const candidates = roles.filter(
            role =>
                role.orgId === systemOrg.id &&
                role.rolePermissions.some(
                    rp =>
                        rp.permission.name === SYSTEM_ADMIN_PERMISSION &&
                        rp.permission.orgId === null,
                ),
        );

        if (candidates.length !== 1) {
            this.logger.error(
                `Expected exactly one verified System Admin role; found ${candidates.length}. Skipping permission assignment.`,
            );
            return null;
        }

        return candidates[0];
    }

    async assignPermissionToSystemAdmin(permissionId: string, req?: any) {
        const permission = await this.prisma.permission.findUnique({
            where: { id: permissionId },
            select: { id: true, orgId: true },
        });

        if (!permission || permission.orgId !== null) {
            this.logger.debug(
                'Skipping System Admin assignment for missing or organization-specific permission.',
            );
            return;
        }

        const systemAdminRole = await this.findSystemAdminRole();

        if (!systemAdminRole) {
            this.logger.warn('Verified System Admin role not found; skipping auto-assignment.');
            return;
        }

        await this.prisma.rolePermission.upsert({
            where: {
                roleId_permissionId: {
                    roleId: systemAdminRole.id,
                    permissionId: permission.id,
                },
            },
            update: {},
            create: {
                roleId: systemAdminRole.id,
                permissionId: permission.id,
            },
        });

        this.logger.log(`Auto-assigned global permission ${permissionId} to System Admin.`);
    }

    // Update the createOrgPermission method to auto-assign to System Admin
    async createOrgPermission(orgId: string, userId: string, dto: CreatePermissionDto, req?: any) {
        try {
            this.logger.debug(`Creating permission with data: ${JSON.stringify(dto)}`);

            if (typeof dto.name === 'function' && dto.name === String) {
                throw new BadRequestException('Invalid permission name format. Name must contain only uppercase letters, numbers, and underscores.');
            }

            // prevent duplicate name within org
            const exists = await this.prisma.permission.findUnique({
                where: {
                    orgId_name: {
                        orgId: orgId,
                        name: dto.name
                    }
                },
            });

            if (exists) {
                throw new BadRequestException('Permission with that name already exists in this org');
            }

            const created = await this.prisma.permission.create({
                data: {
                    orgId,
                    name: dto.name,
                    description: dto.description ?? '',
                },
            });

            // ✅ Auto-assign this permission to System Administrator
            await this.assignPermissionToSystemAdmin(created.id, req);

            await this.auditLogs.log({
                orgId,
                userId,
                action: 'PERMISSION_CREATED',
                entityType: 'Permission',
                entityId: created.id,
                entityName: created.name,
                metadata: { description: created.description, autoAssignedToSystemAdmin: false },
                ipAddress: req?.ip ?? undefined,
                userAgent: req?.headers?.['user-agent'] ?? undefined,
                notify: false,
                mail: false,
            });

            return created;
        } catch (error) {
            if (error instanceof BadRequestException) {
                throw error;
            }
            this.logger.error(`Error creating permission: ${error.message}`, error.stack);
            throw new BadRequestException('Failed to create permission');
        }
    }



    // Add this new method to grant all permissions to System Admin
    private async grantAllPermissionsToSystemAdmin() {
        const systemAdminRole = await this.findSystemAdminRole();

        if (!systemAdminRole) {
            this.logger.warn('Verified System Admin role not found; skipping global permission grant.');
            return;
        }

        // Only global permissions belong on the platform administrator role.
        const allPermissions = await this.prisma.permission.findMany({
            where: { orgId: null },
        });

        this.logger.log(
            `Granting ${allPermissions.length} global permissions to System Admin...`,
        );

        for (const perm of allPermissions) {
            await this.prisma.rolePermission.upsert({
                where: {
                    roleId_permissionId: {
                        roleId: systemAdminRole.id,
                        permissionId: perm.id,
                    },
                },
                update: {},
                create: {
                    roleId: systemAdminRole.id,
                    permissionId: perm.id,
                },
            });
        }

        this.logger.log(
            `Granted ${allPermissions.length} global permissions to System Admin.`,
        );
    }

    // async createOrgPermission(orgId: string, userId: string, dto: CreatePermissionDto, req?: any) {
    //     try {
    //         // Debug: check what we're actually receiving
    //         this.logger.debug(`Creating permission with data: ${JSON.stringify(dto)}`);
    //         this.logger.debug(`dto.name type: ${typeof dto.name}, value: ${dto.name}`);

    //         // Check if dto.name is actually the String constructor
    //         if (typeof dto.name === 'function' && dto.name === String) {
    //             throw new BadRequestException('Invalid permission name format. Name must contain only uppercase letters, numbers, and underscores.');
    //         }

    //         // prevent duplicate name within org
    //         const exists = await this.prisma.permission.findUnique({
    //             where: {
    //                 orgId_name: {
    //                     orgId: orgId,
    //                     name: dto.name
    //                 }
    //             },
    //         });

    //         if (exists) {
    //             throw new BadRequestException('Permission with that name already exists in this org');
    //         }

    //         const created = await this.prisma.permission.create({
    //             data: {
    //                 orgId,
    //                 name: dto.name,
    //                 description: dto.description ?? '',
    //             },
    //         });

    //         await this.auditLogs.log({
    //             orgId,
    //             userId,
    //             action: 'PERMISSION_CREATED',
    //             entityType: 'Permission',
    //             entityId: created.id,
    //             entityName: created.name,
    //             metadata: { description: created.description },
    //             ipAddress: req?.ip ?? undefined,
    //             userAgent: req?.headers?.['user-agent'] ?? undefined,
    //             notify: false,
    //             mail: false,
    //         });

    //         return created;
    //     } catch (error) {
    //         if (error instanceof BadRequestException) {
    //             throw error;
    //         }
    //         this.logger.error(`Error creating permission: ${error.message}`, error.stack);
    //         throw new BadRequestException('Failed to create permission');
    //     }
    // }

    async updateOrgPermission(orgId: string, permissionId: string, userId: string, dto: UpdatePermissionDto, req?: any) {
        const perm = await this.prisma.permission.findUnique({ where: { id: permissionId } });
        if (!perm) throw new NotFoundException('Permission not found');

        // only edit org-scoped permissions here
        if (perm.orgId !== orgId) {
            throw new ForbiddenException('Cannot update system permissions via org endpoint');
        }

        const updated = await this.prisma.permission.update({
            where: { id: permissionId },
            data: {
                description: dto.description ?? perm.description,
            },
        });

        await this.auditLogs.log({
            orgId,
            userId,
            action: 'PERMISSION_UPDATED',
            entityType: 'Permission',
            entityId: updated.id,
            entityName: updated.name,
            metadata: { description: updated.description },
            ipAddress: req?.ip ?? undefined,
            userAgent: req?.headers?.['user-agent'] ?? undefined,
            notify: false,
            mail: false,
        });

        return updated;
    }

    async deleteOrgPermission(orgId: string, permissionId: string, userId: string, req?: any) {
        const perm = await this.prisma.permission.findUnique({
            where: { id: permissionId },
            include: { rolePermissions: true },
        });
        if (!perm) throw new NotFoundException('Permission not found');
        if (perm.orgId !== orgId) {
            throw new ForbiddenException('Cannot delete system permissions via org endpoint');
        }
        if (perm.rolePermissions.length > 0) {
            throw new BadRequestException('Cannot delete a permission that is still assigned to roles');
        }

        const deleted = await this.prisma.permission.delete({ where: { id: permissionId } });

        await this.auditLogs.log({
            orgId,
            userId,
            action: 'PERMISSION_DELETED',
            entityType: 'Permission',
            entityId: deleted.id,
            entityName: deleted.name,
            metadata: {},
            ipAddress: req?.ip ?? undefined,
            userAgent: req?.headers?.['user-agent'] ?? undefined,
            notify: false,
            mail: false,
        });

        return { success: true };
    }

    // ===== Assign / Remove on roles =====

    async listRolePermissions(orgId: string, roleId: string) {
        // ensure role belongs to org
        const role = await this.prisma.role.findUnique({ where: { id: roleId } });
        if (!role || role.orgId !== orgId) throw new NotFoundException('Role not found in this org');

        const rps = await this.prisma.rolePermission.findMany({
            where: { roleId },
            include: { permission: true },
            orderBy: [{ permission: { name: 'asc' } }],
        });

        return rps.map(rp => rp.permission);
    }

    async assignPermissionToRole(orgId: string, roleId: string, permissionId: string, userId: string, req?: any) {
        const org = await this.prisma.organization.findUnique({
            where: { id: orgId },
            select: { id: true, isSystem: true },
        });
        if (!org) throw new NotFoundException('Organization not found');
        if (org.isSystem) {
            throw new ForbiddenException('Use the dedicated platform administration workflow');
        }

        const role = await this.prisma.role.findUnique({ where: { id: roleId } });
        if (!role || role.orgId !== orgId) {
            throw new NotFoundException('Role not found in this org');
        }

        const perm = await this.prisma.permission.findUnique({ where: { id: permissionId } });
        if (!perm) throw new NotFoundException('Permission not found');

        if (perm.orgId !== null && perm.orgId !== orgId) {
            throw new ForbiddenException('Permission does not belong to this org');
        }

        if (PLATFORM_ONLY_PERMISSION_NAMES.has(perm.name)) {
            throw new ForbiddenException(
                'This permission is reserved for platform administration',
            );
        }

        if (perm.name === 'OWNER' && role.name !== 'Owner') {
            throw new ForbiddenException(
                'The OWNER permission can only be assigned to the Owner role',
            );
        }

        await this.prisma.rolePermission.upsert({
            where: { roleId_permissionId: { roleId, permissionId } },
            update: {},
            create: { roleId, permissionId },
        });

        await this.auditLogs.log({
            orgId,
            userId,
            action: 'PERMISSION_ASSIGNED_TO_ROLE',
            entityType: 'Role',
            entityId: role.id,
            entityName: role.name,
            metadata: { permissionId, permissionName: perm.name },
            ipAddress: req?.ip ?? undefined,
            userAgent: req?.headers?.['user-agent'] ?? undefined,
            notify: false,
            mail: false,
        });

        return { success: true };
    }

    async removePermissionFromRole(orgId: string, roleId: string, permissionId: string, userId: string, req?: any) {
        const org = await this.prisma.organization.findUnique({
            where: { id: orgId },
            select: { id: true, isSystem: true },
        });
        if (!org) throw new NotFoundException('Organization not found');
        if (org.isSystem) {
            throw new ForbiddenException('System role permissions cannot be changed here');
        }

        const role = await this.prisma.role.findUnique({ where: { id: roleId } });
        if (!role || role.orgId !== orgId) {
            throw new NotFoundException('Role not found in this org');
        }

        const rp = await this.prisma.rolePermission.findUnique({
            where: { roleId_permissionId: { roleId, permissionId } },
        });
        if (!rp) return { success: true }; // idempotent

        await this.prisma.rolePermission.delete({
            where: { roleId_permissionId: { roleId, permissionId } },
        });

        await this.auditLogs.log({
            orgId,
            userId,
            action: 'PERMISSION_REMOVED_FROM_ROLE',
            entityType: 'Role',
            entityId: role.id,
            entityName: role.name,
            metadata: { permissionId },
            ipAddress: req?.ip ?? undefined,
            userAgent: req?.headers?.['user-agent'] ?? undefined,
            notify: false,
            mail: false,
        });

        return { success: true };
    }
}
