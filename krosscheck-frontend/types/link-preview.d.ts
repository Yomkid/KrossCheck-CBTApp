// types/link-preview.d.ts

export interface LinkPreviewResponse {
  url: string
  title?: string
  siteName?: string
  description?: string
  mediaType?: string
  contentType?: string
  images?: string[]
  videos?: {
    url: string
    secureUrl?: string
    type?: string
    width?: string
    height?: string
  }[]
  favicons: string[]
}
