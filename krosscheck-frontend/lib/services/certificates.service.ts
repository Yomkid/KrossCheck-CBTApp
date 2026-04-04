import apiClient from '@/lib/api/client'

export enum CertificateStatus {
  ACTIVE  = 'ACTIVE',
  REVOKED = 'REVOKED',
  EXPIRED = 'EXPIRED',
}

export interface CertificateTemplate {
  id: string
  orgId: string
  name: string
  description?: string
  templateUrl?: string
  variables?: any
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface IssuedCertificate {
  id: string
  userId: string
  courseId?: string
  pathId?: string
  certificateCode: string
  templateId?: string
  issuedAt: string
  expiresAt?: string
  status: CertificateStatus
  revokedReason?: string
  user: {
    id: string
    email: string
    firstName?: string
    lastName?: string
  }
  course?: { id: string; title: string }
  path?: { id: string; title: string }
  template?: { id: string; name: string; templateUrl?: string }
}

export interface CreateCertificateTemplateDto {
  title: string
  description?: string
  templateUrl?: string
  issuedBy?: string
}

export interface UpdateCertificateTemplateDto extends Partial<CreateCertificateTemplateDto> {}

export interface IssueCertificateDto {
  userId: string
  courseId?: string
  pathId?: string
  templateId?: string
  expiresAt?: string
  customFields?: string[]
}

export interface RevokeCertificateDto {
  reason?: string
}

export interface CertificateFilterDto {
  userId?: string
  courseId?: string
  pathId?: string
  certificateCode?: string
  status?: CertificateStatus
}

export const certificatesService = {
  // ── Templates ────────────────────────────────────────────────────────

  async listTemplates(orgId: string): Promise<CertificateTemplate[]> {
    const res = await apiClient.get(`/orgs/${orgId}/certificates/templates`)
    return res.data
  },

  async getTemplate(templateId: string, orgId: string): Promise<CertificateTemplate> {
    const res = await apiClient.get(`/orgs/${orgId}/certificates/templates/${templateId}`)
    return res.data
  },

  async createTemplate(orgId: string, dto: CreateCertificateTemplateDto): Promise<CertificateTemplate> {
    const res = await apiClient.post(`/orgs/${orgId}/certificates/templates`, dto)
    return res.data
  },

  async updateTemplate(
    templateId: string,
    orgId: string,
    dto: UpdateCertificateTemplateDto,
  ): Promise<CertificateTemplate> {
    const res = await apiClient.put(`/orgs/${orgId}/certificates/templates/${templateId}`, dto)
    return res.data
  },

  async deleteTemplate(templateId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/certificates/templates/${templateId}`)
  },

  // ── Issued Certificates ──────────────────────────────────────────────

  async listIssued(orgId: string, filter: CertificateFilterDto = {}): Promise<IssuedCertificate[]> {
    const res = await apiClient.get(`/orgs/${orgId}/certificates/issued`, { params: filter })
    return res.data
  },

  async getIssued(certId: string, orgId: string): Promise<IssuedCertificate> {
    const res = await apiClient.get(`/orgs/${orgId}/certificates/issued/${certId}`)
    return res.data
  },

  async issue(orgId: string, dto: IssueCertificateDto): Promise<IssuedCertificate> {
    const res = await apiClient.post(`/orgs/${orgId}/certificates/issue`, dto)
    return res.data
  },

  async revoke(certId: string, orgId: string, dto: RevokeCertificateDto): Promise<IssuedCertificate> {
    const res = await apiClient.put(`/orgs/${orgId}/certificates/issued/${certId}/revoke`, dto)
    return res.data
  },

  // ── Student-facing ───────────────────────────────────────────────────

  async getMyCertificates(orgId: string): Promise<IssuedCertificate[]> {
    const res = await apiClient.get(`/orgs/${orgId}/certificates/student/my-certificates`)
    return res.data
  },

  async requestCertificate(courseId: string, orgId: string): Promise<IssuedCertificate> {
    const res = await apiClient.get(`/orgs/${orgId}/certificates/request/${courseId}`)
    return res.data
  },

  // ── Public ───────────────────────────────────────────────────────────

  getVerifyUrl(code: string): string {
    const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
    return `${base}/certificates/verify/${code}`
  },

  getDownloadUrl(code: string): string {
    const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
    return `${base}/certificates/download/${code}`
  },
}