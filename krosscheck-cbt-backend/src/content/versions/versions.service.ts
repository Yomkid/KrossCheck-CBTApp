// src/content/versions/versions.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class VersionsService {
  constructor(private readonly prisma: PrismaService) {}

  async createVersion(contentId: string, data: any, userId: string, changes?: string) {
    const latestVersion = await this.prisma.contentVersion.findFirst({
      where: { contentId },
      orderBy: { version: 'desc' },
    });

    const nextVersion = (latestVersion?.version || 0) + 1;

    return this.prisma.contentVersion.create({
      data: {
        contentId,
        version: nextVersion,
        data: data as any, // Cast to Json
        changes: changes || null, // ✅ changes field exists now
        createdBy: userId,
      },
    });
  }

  async getVersions(contentId: string, orgId: string) {
    // Verify content belongs to org
    const content = await this.prisma.content.findFirst({
      where: { id: contentId, orgId },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    return this.prisma.contentVersion.findMany({
      where: { contentId },
      orderBy: { version: 'desc' },
    });
  }

  async getVersion(contentId: string, versionNumber: number, orgId: string) {
    const content = await this.prisma.content.findFirst({
      where: { id: contentId, orgId },
    });

    if (!content) {
      throw new NotFoundException('Content not found');
    }

    const version = await this.prisma.contentVersion.findFirst({
      where: {
        contentId,
        version: versionNumber,
      },
    });

    if (!version) {
      throw new NotFoundException(`Version ${versionNumber} not found`);
    }

    return version;
  }

  async restoreVersion(contentId: string, versionNumber: number, userId: string, orgId: string) {
    const version = await this.getVersion(contentId, versionNumber, orgId);
    
    // Update content with old version data
    const updated = await this.prisma.content.update({
      where: { id: contentId },
      data: {
        body: version.data as any, // ✅ Cast to any for Prisma
        updatedBy: userId,
      },
    });

    // Create a new version representing this restore
    await this.createVersion(
      contentId,
      version.data,
      userId,
      `Restored from version ${versionNumber}`
    );

    return updated;
  }

  async compareVersions(contentId: string, version1: number, version2: number, orgId: string) {
    const v1 = await this.getVersion(contentId, version1, orgId);
    const v2 = await this.getVersion(contentId, version2, orgId);

    return {
      version1: { number: version1, data: v1.data, createdAt: v1.createdAt },
      version2: { number: version2, data: v2.data, createdAt: v2.createdAt },
      diff: this.computeDiff(v1.data, v2.data),
    };
  }

  private computeDiff(data1: any, data2: any) {
    return { hasChanges: JSON.stringify(data1) !== JSON.stringify(data2) };
  }
}