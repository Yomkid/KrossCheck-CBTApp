// utils/exam-filters.ts
import { Prisma } from "@prisma/client"

export function buildExamWhere(orgId: string, query: any): Prisma.ExamWhereInput {
  const where: Prisma.ExamWhereInput = { orgId }

  if (query.status) {
    where.status = query.status
  }

  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
    ]
  }

  return where
}
