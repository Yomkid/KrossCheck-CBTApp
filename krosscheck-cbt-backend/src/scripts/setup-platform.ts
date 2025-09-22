import { PrismaClient, OrgStatus, SubscriptionStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}

async function setupPlatform() {
  try {
    console.log('🚀 Setting up platform...');
    
    // 1. Create System Organization
    const systemOrg = await prisma.organization.upsert({
      where: { slug: 'system' },
      update: {},
      create: {
        name: 'System Platform',
        slug: 'system',
        description: 'Platform administration and system management',
        status: OrgStatus.ACTIVE,
        subscriptionStatus: SubscriptionStatus.ACTIVE,
        isSystem: true,
      },
    });
    console.log('✅ System Organization created');
    
    // 2. Get ALL permissions (both system and org-specific)
    const allPermissions = await prisma.permission.findMany();
    
    // 3. Create System Admin Role
    const systemAdminRole = await prisma.role.create({
      data: {
        name: 'System Administrator',
        description: 'Full platform access with system-level privileges',
        isSystem: true,
        orgId: systemOrg.id,
      }
    });
    console.log('✅ System Admin Role created');
    
    // 4. Connect ALL permissions to the system admin role through RolePermission
    for (const permission of allPermissions) {
      await prisma.rolePermission.create({
        data: {
          roleId: systemAdminRole.id,
          permissionId: permission.id,
        }
      });
    }
    console.log('✅ All permissions granted to System Admin Role');
    
    // 5. Create Super Admin User
    const superAdmin = await prisma.user.create({
      data: {
        email: 'admin@krosscheckapp.com',
        firstName: 'System',
        lastName: 'Administrator',
        password: await hashPassword('Kr0ssCh3ck'),
        emailVerified: true, // ← Changed from Date to boolean to match your schema
        memberships: {
          create: {
            orgId: systemOrg.id,
            roleId: systemAdminRole.id,
            isDefault: true,
            status: 'ACTIVE'
          }
        }
      }
    });
    console.log('✅ Super Admin User created');
    
    // 6. Create System Menus (owned by System Org)
    await prisma.menu.createMany({
      data: [
        {
          title: 'Platform Dashboard',
          path: '/system/dashboard',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 0,
          isVisible: true
        },
        {
          title: 'Organization Management',
          path: '/system/organizations',
          icon: 'Building',
          orgId: systemOrg.id,
          order: 1,
          isVisible: true
        },
        {
          title: 'Menu Management',
          path: '/system/menus',
          icon: 'Menu',
          orgId: systemOrg.id,
          order: 2,
          isVisible: true
        },
        {
          title: 'System Settings',
          path: '/system/settings',
          icon: 'Settings',
          orgId: systemOrg.id,
          order: 3,
          isVisible: true
        }
      ]
    });
    console.log('✅ System Menus created');
    
    // 7. Create Global Menus (orgId: null for all organizations)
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
          path: '/exams',
          icon: 'FileText',
          orgId: null,
          order: 1,
          isVisible: true
        },
        {
          title: 'Question Bank',
          path: '/questions',
          icon: 'HelpCircle',
          orgId: null,
          order: 2,
          isVisible: true
        },
        {
          title: 'Analytics',
          path: '/analytics',
          icon: 'BarChart3',
          orgId: null,
          order: 3,
          isVisible: true
        }
      ]
    });
    console.log('✅ Global Menus created');
    
    console.log('🎉 Platform setup complete!');
    console.log('📧 Login email: admin@yourplatform.com');
    console.log('🔑 Password: secure-password-123');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the setup
setupPlatform();