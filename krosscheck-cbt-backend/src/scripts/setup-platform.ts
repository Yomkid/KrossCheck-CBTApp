import { PrismaClient, OrgStatus, SubscriptionStatus } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();

// Environment variables with fallbacks
const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'admin@krosscheckapp.com';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || '';
const SUPER_ADMIN_FIRST_NAME = process.env.SUPER_ADMIN_FIRST_NAME || 'System';
const SUPER_ADMIN_LAST_NAME = process.env.SUPER_ADMIN_LAST_NAME || 'Administrator';

async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}

async function setupPlatform() {
  try {
    console.log('🚀 Starting platform setup...');
    
    // Validate required environment variables
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is required');
    }
    if (SUPER_ADMIN_PASSWORD.length < 12) {
      throw new Error('SUPER_ADMIN_PASSWORD must be configured and contain at least 12 characters.');
    }

    console.log('📧 Super Admin Email:', SUPER_ADMIN_EMAIL);

    
    // 1. Create System Organization
    const systemOrg = await prisma.organization.upsert({
      where: { slug: 'system' },
      update: {
        name: 'System Platform',
        description: 'Platform administration and system management',
        status: OrgStatus.ACTIVE,
        subscriptionStatus: SubscriptionStatus.ACTIVE,
        isSystem: true,
      },
      create: {
        name: 'System Platform',
        slug: 'system',
        description: 'Platform administration and system management',
        status: OrgStatus.ACTIVE,
        subscriptionStatus: SubscriptionStatus.ACTIVE,
        isSystem: true,
      },
    });
    console.log('✅ System Organization created/updated');
    
    // 2. Get global system permissions only
    const allPermissions = await prisma.permission.findMany({
      where: { orgId: null },
    });
    
    if (allPermissions.length === 0) {
      console.log('⚠️ No permissions found in database. Please run permission seeding first.');
      return;
    }
    
    console.log(`📋 Found ${allPermissions.length} permissions`);
    
    // 3. Create or Update System Admin Role
    // FIXED: Use correct unique constraint - your schema uses @@index, not @@unique
    const systemAdminRole = await prisma.role.upsert({
      where: {
        id: (await prisma.role.findFirst({
          where: {
            orgId: systemOrg.id,
            name: 'Mayomi Odewaye'
          }
        }))?.id || 'non-existent-id'
      },
      update: {
        description: 'Full platform access with system-level privileges',
        isSystem: true,
      },
      create: {
        name: 'Mayomi Odewaye',
        description: 'Full platform access with system-level privileges',
        isSystem: true,
        orgId: systemOrg.id,
      }
    });
    console.log('✅ System Admin Role created/updated');
    
    // 4. Remove existing permissions and reconnect ALL permissions
    await prisma.rolePermission.deleteMany({
      where: { roleId: systemAdminRole.id }
    });
    
    for (const permission of allPermissions) {
      await prisma.rolePermission.create({
        data: {
          roleId: systemAdminRole.id,
          permissionId: permission.id,
        }
      });
    }
    console.log(`✅ ${allPermissions.length} permissions granted to System Admin Role`);
    
    // 5. Create or Update Super Admin User
    const superAdmin = await prisma.user.upsert({
      where: { email: SUPER_ADMIN_EMAIL },
      update: {
        firstName: SUPER_ADMIN_FIRST_NAME,
        lastName: SUPER_ADMIN_LAST_NAME,
        password: await hashPassword(SUPER_ADMIN_PASSWORD),
        emailVerified: true,
      },
      create: {
        email: SUPER_ADMIN_EMAIL,
        firstName: SUPER_ADMIN_FIRST_NAME,
        lastName: SUPER_ADMIN_LAST_NAME,
        password: await hashPassword(SUPER_ADMIN_PASSWORD),
        emailVerified: true,
      }
    });
    console.log('✅ Super Admin User created/updated');
    
    // 6. Create or Update User Membership
    // FIXED: Your model is called 'Membership' not 'UserOrganizationMembership'
    const userMembership = await prisma.membership.upsert({
      where: {
        userId_orgId: {
          userId: superAdmin.id,
          orgId: systemOrg.id
        }
      },
      update: {
        roleId: systemAdminRole.id,
        isDefault: true,
        status: 'ACTIVE'
      },
      create: {
        userId: superAdmin.id,
        orgId: systemOrg.id,
        roleId: systemAdminRole.id,
        isDefault: true,
        status: 'ACTIVE'
      }
    });
    console.log('✅ User membership created/updated');
    
    // 7. Clean up existing system menus and recreate
    await prisma.menu.deleteMany({
      where: { orgId: systemOrg.id }
    });
    
    // Create System Menus (owned by System Org)
    await prisma.menu.createMany({
      data: [
        {
          title: 'Platform Dashboard',
          path: '/dashboard',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 0,
          isVisible: true
        },
     
        {
          title: 'Menu Management',
          path: '/dashboard/menu',
          icon: 'Menu',
          orgId: systemOrg.id,
          order: 2,
          isVisible: true
        },
        {
          title: 'Member Management',
          path: '/dashboard/members',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 3,
          isVisible: true
        },
        {
          title: 'Organization Settings',
          path: '/dashboard/organization',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 3,
          isVisible: true
        },
        {
          title: 'Exam Management',
          path: '/dashboard/exams',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 3,
          isVisible: true
        },
        {
          title: 'Question Bank',
          path: '/dashboard/questions',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 3,
          isVisible: true
        },
        {
          title: 'Permission Management',
          path: '/dashboard/permissions',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 3,
          isVisible: true
        },
        {
          title: 'System Settings',
          path: '/dashboard/settings',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 3,
          isVisible: true
        }
      ]
    });
    console.log('✅ System Menus created');
    
    // 8. Clean up global menus and recreate (orgId: null for all organizations)
    await prisma.menu.deleteMany({
      where: { orgId: null }
    });
    
    await prisma.menu.createMany({
      data: [
        {
          title: 'Dashboard',
          path: '/dashboard',
          icon: 'Home',
          orgId: null,
          order: 0,
          isVisible: true
        },
        {
          title: 'Exams',
          path: '/dashboard/exams',
          icon: 'FileText',
          orgId: null,
          order: 1,
          isVisible: true
        },
        // {
        //   title: 'Question Bank',
        //   path: '/questions',
        //   icon: 'HelpCircle',
        //   orgId: null,
        //   order: 2,
        //   isVisible: true
        // },
        // {
        //   title: 'Analytics',
        //   path: '/analytics',
        //   icon: 'BarChart3',
        //   orgId: null,
        //   order: 3,
        //   isVisible: true
        // },
        // {
        //   title: 'Settings',
        //   path: '/settings',
        //   icon: 'Settings',
        //   orgId: null,
        //   order: 4,
        //   isVisible: true
        // }
      ]
    });
    console.log('✅ Global Menus created');
    
    console.log('\n🎉 Platform setup complete!');
    console.log('================================');
    console.log('📧 Login email:', SUPER_ADMIN_EMAIL);
    console.log('👤 User:', `${SUPER_ADMIN_FIRST_NAME} ${SUPER_ADMIN_LAST_NAME}`);
    console.log('🏢 Organization: System Platform');
    console.log('👑 Role: Mayomi Odewaye');
    console.log('================================');
    console.log('⚠️  Please change the default password after first login!');
    
  } catch (error) {
    console.error('❌ Setup failed:');
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the setup
setupPlatform();