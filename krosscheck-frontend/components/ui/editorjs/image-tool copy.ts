// lib/editor/image-tool.ts
import { resolveFileUrl } from '@/lib/services/uploadService'

export const createImageTool = (
  uploadImage: (file: File) => Promise<string>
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
          title: 'Image',
          icon: `<svg width="17" height="15" viewBox="0 0 17 15" fill="none">...</svg>`,
        }
      }

      render() {
        const wrapper = document.createElement('div')
        wrapper.className = 'cdx-input image-tool'

        const imageWrapper = document.createElement('div')
        imageWrapper.className = 'image-tool__image'

        // ✅ When displaying, resolve relative -> absolute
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

        wrapper.appendChild(imageWrapper)
        wrapper.appendChild(fileInput)
        wrapper.appendChild(removeBtn)

        if (!this.readOnly) {
          imageWrapper.addEventListener('click', () => fileInput.click())

          fileInput.addEventListener('change', async (e: Event) => {
            const file = (e.target as HTMLInputElement).files?.[0]
            if (!file) return
            imageWrapper.innerHTML = '<div>Uploading...</div>'
            try {
              // ✅ uploadImage should return RELATIVE URL
              const relativeUrl = await uploadImage(file)
              this.data = { url: relativeUrl }

              // Display with absolute
              imageWrapper.innerHTML = ''
              const img = document.createElement('img')
              img.src = resolveFileUrl(relativeUrl)
              img.style.maxWidth = '100%'
              img.style.maxHeight = '300px'
              imageWrapper.appendChild(img)
              removeBtn.style.display = 'block'
            } catch (err) {
              console.error('Image upload failed', err)
              imageWrapper.innerHTML =
                '<div>Upload failed. Try again.</div>'
            }
          })

          removeBtn.addEventListener('click', () => {
            this.data = {}
            imageWrapper.innerHTML =
              '<div class="image-tool__placeholder">Click to upload image</div>'
            removeBtn.style.display = 'none'
          })
        }

        return wrapper
      }

      save() {
        // ✅ Save only relative URL in EditorJS JSON
        return this.data || {}
      }

      static get isReadOnlySupported() {
        return true
      }
    },
  }
}
