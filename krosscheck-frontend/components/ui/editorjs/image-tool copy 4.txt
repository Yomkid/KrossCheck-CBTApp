// lib/editor/image-tool.ts
import { resolveFileUrl, UploadListItem } from '@/lib/services/uploadService'


export const createImageTool = (
  uploadImage: (file: File) => Promise<string>,
  listImages: (orgId: string) => Promise<UploadListItem[]>, // Update type,
  orgId: string
) => {
  return {
    class: class CustomImageTool {
      private readOnly: boolean
      private data: any

      constructor({ data, api, readOnly }: any) {
        this.readOnly = readOnly
        this.data = data || {}
      }

      static get toolbox() {
        return {
          title: "Image",
          icon: `<svg width="17" height="15" viewBox="0 0 17 15" fill="none">...</svg>`
        }
      }

      render() {
        const wrapper = document.createElement('div')
        wrapper.className = 'cdx-input image-tool'

        const imageWrapper = document.createElement('div')
        imageWrapper.className = 'image-tool__image'
        if (this.data?.url) {
          const img = document.createElement('img')
          img.src = resolveFileUrl(this.data.url)
          img.style.maxWidth = '100%'
          img.style.maxHeight = '300px'
          imageWrapper.appendChild(img)
        } else {
          const placeholder = document.createElement('div')
          placeholder.className = 'image-tool__placeholder'
          placeholder.textContent = 'Click to upload image'
          imageWrapper.appendChild(placeholder)
        }

        const fileInput = document.createElement('input')
        fileInput.type = 'file'
        fileInput.accept = 'image/*'
        fileInput.hidden = true

        const removeBtn = document.createElement('button')
        removeBtn.type = 'button'
        removeBtn.className = 'cdx-button image-tool__remove'
        removeBtn.textContent = 'Remove'
        removeBtn.style.display = this.data?.url ? 'block' : 'none'

        const galleryBtn = document.createElement('button')
        galleryBtn.type = 'button'
        galleryBtn.className = 'cdx-button image-tool__gallery'
        galleryBtn.textContent = 'Choose from Gallery'

        wrapper.appendChild(imageWrapper)
        wrapper.appendChild(fileInput)
        wrapper.appendChild(removeBtn)
        wrapper.appendChild(galleryBtn)

        if (!this.readOnly) {
          imageWrapper.addEventListener('click', () => fileInput.click())

          fileInput.addEventListener('change', async (e: Event) => {
            const file = (e.target as HTMLInputElement).files?.[0]
            if (!file) return
            imageWrapper.innerHTML = '<div>Uploading...</div>'
            try {
              const url = await uploadImage(file)
              this.data = { url }
              this.renderImage(imageWrapper, url, removeBtn)
            } catch (err) {
              console.error('Image upload failed', err)
              imageWrapper.innerHTML = '<div>Upload failed. Try again.</div>'
            }
          })

          removeBtn.addEventListener('click', () => {
            this.data = {}
            imageWrapper.innerHTML = '<div class="image-tool__placeholder">Click to upload image</div>'
            removeBtn.style.display = 'none'
          })

          galleryBtn.addEventListener('click', async () => {
            const modal = document.createElement('div')
            modal.className = 'image-tool__modal'
            modal.style.cssText = `
              position: fixed;
              top: 0; left: 0; right: 0; bottom: 0;
              background: rgba(0,0,0,0.5);
              display: flex; align-items: center; justify-content: center;
              z-index: 9999;
            `
            const gallery = document.createElement('div')
            gallery.style.cssText = `
              background: white;
              padding: 20px;
              border-radius: 8px;
              max-width: 600px;
              max-height: 400px;
              overflow-y: auto;
              display: grid;
              grid-template-columns: repeat(auto-fill, 120px);
              gap: 10px;
            `
            modal.appendChild(gallery)
            document.body.appendChild(modal)

            const uploads = await listImages(orgId) // Pass orgId
            uploads.forEach(img => {
              const thumb = document.createElement('img')
              thumb.src = resolveFileUrl(img.url) // Use the resolved URL
              thumb.style.width = '100%'
              thumb.style.cursor = 'pointer'
              thumb.onclick = () => {
                this.data = { url: img.url }
                this.renderImage(imageWrapper, img.url, removeBtn)
                document.body.removeChild(modal)
              }
              gallery.appendChild(thumb)
            })

            modal.addEventListener('click', (e) => {
              if (e.target === modal) document.body.removeChild(modal)
            })
          })
        }

        return wrapper
      }

      private renderImage(container: HTMLElement, url: string, removeBtn: HTMLButtonElement) {
        container.innerHTML = ''
        const img = document.createElement('img')
        img.src = resolveFileUrl(url)
        img.style.maxWidth = '100%'
        img.style.maxHeight = '300px'
        container.appendChild(img)
        removeBtn.style.display = 'block'
      }

      save() {
        return this.data || {}
      }

      static get isReadOnlySupported() {
        return true
      }
    }
  }
}
