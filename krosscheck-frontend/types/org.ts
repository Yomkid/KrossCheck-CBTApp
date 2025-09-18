// types/org.ts
export interface Organization {
  id: any
  orgId: string
  name: string
  slug?: string
  role?: string
  isDefault?: boolean
  description?: string
  image?: string
  createdAt?: string
  updatedAt?: string
}

export interface OrgsMeResponse {
  // possible shapes your backend may return
  orgs?: Organization[]
  items?: Organization[]
  memberships?: Array<{
    id: string
    isDefault?: boolean
    role?: { name?: string }
    org: {
      orgId: any
      createdAt: any
      updatedAt: any
      image: any
      description: any
      id: string
      name: string
      slug?: string
    }
  }>
  activeOrgId?: string
  active?: { id: string }
}
