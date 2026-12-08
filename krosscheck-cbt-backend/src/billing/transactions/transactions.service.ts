import { SYSTEM_ADMIN_PERMISSION } from '../../config/system-permissions.config';
// src/billing/transactions/transactions.service.ts
import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  async list(orgId: string, query: any, req: any) {
    const { activeRole, user } = req;
    
    // Build where clause based on role and filters
    const where = this.buildWhereClause(orgId, query, req, 'TRANSACTION_READ');
    
    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        include: {
          subscription: {
            include: {
              plan: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true
                }
              },
              org: {
                select: {
                  id: true,
                  name: true,
                  slug: true
                }
              }
            }
          },
          payment: {
            orderBy: { createdAt: 'desc' },
            take: 1 // Get latest payment
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: query.skip || 0,
        take: query.take || 50
      }),
      this.prisma.invoice.count({ where })
    ]);

    // Transform invoices to transactions format
    const transactions = invoices.map(invoice => this.transformToTransaction(invoice));

    return { items: transactions, total };
  }

  async getStats(orgId: string, query: any, req: any) {
    const { activeRole, user } = req;
    const where = this.buildWhereClause(orgId, query, req, 'TRANSACTION_STATS_VIEW');

    const [
      totalInvoices,
      totalRevenue,
      paidInvoices,
      pendingInvoices,
      failedInvoices
    ] = await Promise.all([
      this.prisma.invoice.count({ where }),
      
      this.prisma.invoice.aggregate({
        where: { ...where, status: 'PAID' },
        _sum: { amount: true }
      }),
      
      this.prisma.invoice.count({
        where: { ...where, status: 'PAID' }
      }),
      
      this.prisma.invoice.count({
        where: { ...where, status: 'PENDING' }
      }),
      
      this.prisma.invoice.count({
        where: { ...where, status: 'FAILED' }
      })
    ]);

    const revenue = Number(totalRevenue._sum.amount || 0);
    const averageTransactionValue = totalInvoices > 0 ? revenue / totalInvoices : 0;

    return {
      totalRevenue: Number(revenue),
      totalTransactions: totalInvoices,
      successfulTransactions: paidInvoices,
      pendingTransactions: pendingInvoices,
      failedTransactions: failedInvoices,
      averageTransactionValue: Number(averageTransactionValue),
      revenueTrend: 0 // Implement your trend calculation
    };
  }

  async getOne(orgId: string, invoiceId: string, req: any) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        subscription: {
          include: {
            plan: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            },
            org: {
              select: {
                id: true,
                name: true,
                slug: true
              }
            }
          }
        },
        payment: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!invoice) {
      throw new Error('Transaction not found');
    }

    // Check access based on role - SYSTEM users have full access
    this.checkTransactionAccess(invoice, orgId, req, 'TRANSACTION_READ');

    return this.transformToTransaction(invoice);
  }

  async exportCsv(orgId: string, query: any, req: any) {
    const { activeRole, user } = req;
    const where = this.buildWhereClause(orgId, query, req, 'TRANSACTION_EXPORT');

    const invoices = await this.prisma.invoice.findMany({
      where,
      include: {
        subscription: {
          include: {
            plan: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            },
            org: {
              select: {
                name: true
              }
            }
          }
        },
        payment: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const transactions = invoices.map(invoice => this.transformToTransaction(invoice));

    const headers = ['Invoice Number', 'Type', 'Amount', 'Currency', 'Status', 'User', 'Organization', 'Plan', 'Description', 'Due Date', 'Payment Date', 'Payment Method', 'Payment Reference'];
    const rows = transactions.map(t => [
      t.invoiceNumber,
      t.type,
      t.amount,
      t.currency,
      t.status,
      t.user ? `${t.user.firstName} ${t.user.lastName}` : '',
      t.organization?.name || '',
      t.planName,
      t.description,
      t.dueDate,
      t.paymentDate || '',
      t.paymentMethod || '',
      t.paymentReference || ''
    ]);

    const csvContent = [headers, ...rows].map(row => 
      row.map(field => `"${field}"`).join(',')
    ).join('\n');
    
    const filename = `transactions-${orgId}-${new Date().toISOString().split('T')[0]}.csv`;

    return { data: csvContent, filename };
  }

  async exportXlsx(orgId: string, query: any, req: any) {
    const { activeRole, user } = req;
    const where = this.buildWhereClause(orgId, query, req, 'TRANSACTION_EXPORT');

    const invoices = await this.prisma.invoice.findMany({
      where,
      include: {
        subscription: {
          include: {
            plan: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            },
            org: {
              select: {
                name: true
              }
            }
          }
        },
        payment: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const transactions = invoices.map(invoice => this.transformToTransaction(invoice));

    const xlsx = await import('xlsx');
    const worksheet = xlsx.utils.json_to_sheet(transactions.map(t => ({
      'Invoice Number': t.invoiceNumber,
      'Type': t.type,
      'Amount': t.amount,
      'Currency': t.currency,
      'Status': t.status,
      'User': t.user ? `${t.user.firstName} ${t.user.lastName}` : '',
      'Organization': t.organization?.name || '',
      'Plan': t.planName,
      'Description': t.description,
      'Due Date': t.dueDate,
      'Payment Date': t.paymentDate || '',
      'Payment Method': t.paymentMethod || '',
      'Payment Reference': t.paymentReference || ''
    })));

    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Transactions');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const filename = `transactions-${orgId}-${new Date().toISOString().split('T')[0]}.xlsx`;

    return { data: buffer, filename };
  }

  private isSystemAdminForOrg(orgId: string, req: any): boolean {
    const membership = req?.membership;
    const org = req?.activeOrg;
    const role = req?.activeRole;

    return Boolean(
      req?.user?.id &&
      membership &&
      membership.userId === req.user.id &&
      membership.status === 'ACTIVE' &&
      membership.orgId === orgId &&
      org?.id === orgId &&
      org.isSystem === true &&
      membership.orgId === org.id &&
      membership.role?.id === role?.id &&
      role?.orgId === org.id &&
      role.rolePermissions?.some(
        (rp: any) =>
          rp.permission?.name === SYSTEM_ADMIN_PERMISSION &&
          rp.permission?.orgId === null,
      ),
    );
  }

  private assertRequestOrganization(orgId: string, req: any) {
    const membership = req?.membership;
    const org = req?.activeOrg;
    const role = req?.activeRole;

    if (
      !req?.user?.id ||
      !membership ||
      membership.userId !== req.user.id ||
      membership.status !== 'ACTIVE' ||
      membership.orgId !== orgId ||
      org?.id !== orgId ||
      membership.orgId !== org.id ||
      !role ||
      membership.role?.id !== role.id ||
      role.orgId !== orgId
    ) {
      throw new ForbiddenException('Invalid organisation access context');
    }
  }

  private hasOrgWideTransactionAccess(
    orgId: string,
    req: any,
    permissionName: string,
  ): boolean {
    const role = req?.activeRole;

    if (role?.orgId !== orgId || !Array.isArray(role.rolePermissions)) {
      return false;
    }

    return role.rolePermissions.some(
      (rp: any) =>
        rp.permission?.name === permissionName &&
        (rp.permission.orgId === null ||
          rp.permission.orgId === orgId),
    );
  }

  private buildWhereClause(
    orgId: string,
    query: any,
    req: any,
    permissionName: string,
  ) {
    this.assertRequestOrganization(orgId, req);

    const userId = req.user.id;
    const activeRole = req.activeRole;
    const isSystemAdmin = this.isSystemAdminForOrg(orgId, req);

    if (req.activeOrg.isSystem && !isSystemAdmin) {
      throw new ForbiddenException('System Administrator access required');
    }

    const hasOrgWideAccess = this.hasOrgWideTransactionAccess(
      orgId,
      req,
      permissionName,
    );
    const where: any = {};

    if (!isSystemAdmin) {
      where.subscription = hasOrgWideAccess
        ? { OR: [{ orgId }, { userId }] }
        : { userId };
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.type) {
      where.subscription = {
        ...(where.subscription || {}),
        plan: { code: query.type },
      };
    }

    if (query.search) {
      where.OR = [
        { invoiceNumber: { contains: query.search, mode: 'insensitive' } },
        {
          subscription: {
            OR: [
              {
                user: {
                  OR: [
                    { firstName: { contains: query.search, mode: 'insensitive' } },
                    { lastName: { contains: query.search, mode: 'insensitive' } },
                    { email: { contains: query.search, mode: 'insensitive' } },
                  ],
                },
              },
              { org: { name: { contains: query.search, mode: 'insensitive' } } },
              { plan: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          },
        },
      ];
    }

    if (query.startDate && query.endDate) {
      where.createdAt = {
        gte: new Date(query.startDate),
        lte: new Date(query.endDate),
      };
    }

    return where;
  }

  private checkTransactionAccess(
    invoice: any,
    orgId: string,
    req: any,
    permissionName: string,
  ) {
    this.assertRequestOrganization(orgId, req);

    const isSystemAdmin = this.isSystemAdminForOrg(orgId, req);

    if (req.activeOrg.isSystem && !isSystemAdmin) {
      throw new ForbiddenException('System Administrator access required');
    }

    if (isSystemAdmin) return;

    const subscription = invoice.subscription;
    if (!subscription) {
      throw new ForbiddenException('Access denied to this transaction');
    }

    const hasOrgWideAccess = this.hasOrgWideTransactionAccess(
      orgId,
      req,
      permissionName,
    );

    if (
      !hasOrgWideAccess &&
      subscription.userId !== req.user.id
    ) {
      throw new ForbiddenException('Access denied to this transaction');
    }

    if (
      hasOrgWideAccess &&
      subscription.orgId !== orgId &&
      subscription.userId !== req.user.id
    ) {
      throw new ForbiddenException(
        'Transaction not found in this organisation',
      );
    }
  }

  private transformToTransaction(invoice: any) {
    const subscription = invoice.subscription;
    const latestPayment = invoice.payment?.[0];
    const user = subscription?.user;
    const organization = subscription?.org;
    const plan = subscription?.plan;

    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      type: 'INVOICE', // Since we're using invoices as transactions
      amount: Number(invoice.amount),
      currency: invoice.currency,
      status: invoice.status,
      description: `Invoice for ${plan?.name} plan`,
      reference: invoice.invoiceNumber,
      
      // User/Organization info
      user: user ? {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email
      } : null,
      
      organization: organization ? {
        id: organization.id,
        name: organization.name,
        slug: organization.slug
      } : null,

      // Plan info
      planName: plan?.name,
      planCode: plan?.code,

      // Dates
      dueDate: invoice.dueDate,
      createdAt: invoice.createdAt,
      paidAt: invoice.paidAt,

      // Payment info (from latest payment)
      paymentDate: latestPayment?.paidAt,
      paymentMethod: latestPayment?.method,
      paymentReference: latestPayment?.reference,
      paymentStatus: latestPayment?.status,

      // Metadata for filtering
      metadata: {
        invoiceId: invoice.id,
        subscriptionId: subscription?.id,
        userId: user?.id,
        orgId: organization?.id,
        planName: plan?.name
      }
    };
  }
}