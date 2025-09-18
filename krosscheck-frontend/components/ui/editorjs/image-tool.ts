// components/ui/editorjs/image-tool.ts
import { resolveFileUrl } from '@/lib/services/uploadService';

export const createImageTool = (
  uploadImage: (file: File) => Promise<string>,
  listImages: (orgId: string) => Promise<{ url: string }[]>,
  orgId: string
) => {
  return {
    class: class CustomImageTool {
      private readOnly: boolean;
      private data: any;
      private api: any;
      private galleryContainer: HTMLElement | null = null;
      private imageWrapper: HTMLElement;

      constructor({ data, api, readOnly }: any) {
        this.readOnly = readOnly;
        this.data = data || {};
        this.api = api;
        this.imageWrapper = document.createElement('div'); // Initialize with empty div
      }

      static get toolbox() {
        return {
          title: "Image",
          icon: `<svg width="17" height="15" viewBox="0 0 17 15" fill="none">...</svg>`
        };
      }

      render() {
        const wrapper = document.createElement('div');
        wrapper.className = 'cdx-input image-tool';

        // Create and store reference to image wrapper
        this.imageWrapper = document.createElement('div');
        this.imageWrapper.className = 'image-tool__image';

        if (this.data?.url) {
          this.renderImage(this.imageWrapper, this.data.url);
        } else {
          const placeholder = document.createElement('div');
          placeholder.className = 'image-tool__placeholder';
          placeholder.textContent = 'Click to upload image';
          this.imageWrapper.appendChild(placeholder);
        }

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.hidden = true;

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'cdx-button image-tool__remove';
        removeBtn.textContent = 'Remove';
        removeBtn.style.display = this.data?.url ? 'block' : 'none';

        const galleryBtn = document.createElement('button');
        galleryBtn.type = 'button';
        galleryBtn.className = 'cdx-button image-tool__gallery';
        galleryBtn.textContent = 'Choose from Gallery';

        wrapper.appendChild(this.imageWrapper);
        wrapper.appendChild(fileInput);
        wrapper.appendChild(removeBtn);
        wrapper.appendChild(galleryBtn);

        if (!this.readOnly) {
          this.imageWrapper.addEventListener('click', () => fileInput.click());

          fileInput.addEventListener('change', async (e: Event) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;

            const loadingDiv = document.createElement('div');
            loadingDiv.textContent = 'Uploading...';
            this.imageWrapper.innerHTML = '';
            this.imageWrapper.appendChild(loadingDiv);

            try {
              const url = await uploadImage(file);
              this.data = { url };
              this.renderImage(this.imageWrapper, url);
              removeBtn.style.display = 'block';
            } catch (err) {
              console.error('Image upload failed', err);
              this.imageWrapper.innerHTML = '<div>Upload failed. Try again.</div>';
            }
          });

          removeBtn.addEventListener('click', () => {
            this.data = {};
            this.imageWrapper.innerHTML = '<div class="image-tool__placeholder">Click to upload image</div>';
            removeBtn.style.display = 'none';
          });

          galleryBtn.addEventListener('click', () => {
            this.openGallery(wrapper);
          });
        }

        return wrapper;
      }

      private openGallery(container: HTMLElement) {
        // Create gallery container
        this.galleryContainer = document.createElement('div');
        this.galleryContainer.style.cssText = `
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex; align-items: center; justify-content: center;
          z-index: 9999;
        `;
        document.body.appendChild(this.galleryContainer);

        // Create modal content
        const modal = document.createElement('div');
        modal.style.cssText = `
          background: white;
          padding: 20px;
          border-radius: 8px;
          max-width: 600px;
          max-height: 400px;
          overflow-y: auto;
        `;

        const header = document.createElement('div');
        header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;';
        
        const title = document.createElement('h3');
        title.textContent = 'Choose from Gallery';
        title.style.margin = '0';
        
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '×';
        closeBtn.style.cssText = 'background: none; border: none; font-size: 20px; cursor: pointer;';
        closeBtn.onclick = () => this.closeGallery();
        
        header.appendChild(title);
        header.appendChild(closeBtn);

        const content = document.createElement('div');
        content.innerHTML = '<div>Loading gallery...</div>';

        modal.appendChild(header);
        modal.appendChild(content);
        this.galleryContainer.appendChild(modal);

        // Load images
        this.loadGalleryImages(content);
      }

      private async loadGalleryImages(container: HTMLElement) {
        try {
          const uploads = await listImages(orgId);
          container.innerHTML = '';

          if (uploads.length === 0) {
            container.innerHTML = '<div>No images found in gallery</div>';
            return;
          }

          const grid = document.createElement('div');
          grid.style.cssText = `
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-bottom: 15px;
          `;

          uploads.forEach(img => {
            const imgContainer = document.createElement('div');
            imgContainer.style.cssText = `
              cursor: pointer;
              border: 1px solid #ddd;
              padding: 5px;
              border-radius: 4px;
              transition: transform 0.2s;
            `;
            imgContainer.onmouseover = () => imgContainer.style.transform = 'scale(1.05)';
            imgContainer.onmouseout = () => imgContainer.style.transform = 'scale(1)';

            const thumb = document.createElement('img');
            thumb.src = resolveFileUrl(img.url);
            thumb.style.width = '100%';
            thumb.style.height = '80px';
            thumb.style.objectFit = 'cover';
            thumb.style.borderRadius = '3px';
            
            thumb.onclick = () => {
              this.data = { url: img.url };
              this.renderImage(this.getImageWrapper(), img.url);
              this.closeGallery();
            };

            const filename = document.createElement('div');
            filename.textContent = img.url.split('/').pop() || 'Image';
            filename.style.fontSize = '10px';
            filename.style.marginTop = '5px';
            filename.style.overflow = 'hidden';
            filename.style.textOverflow = 'ellipsis';
            filename.style.whiteSpace = 'nowrap';

            imgContainer.appendChild(thumb);
            imgContainer.appendChild(filename);
            grid.appendChild(imgContainer);
          });

          const closeButton = document.createElement('button');
          closeButton.textContent = 'Close Gallery';
          closeButton.style.cssText = 'padding: 8px 16px; background: #f0f0f0; border: none; border-radius: 4px; cursor: pointer;';
          closeButton.onclick = () => this.closeGallery();

          container.appendChild(grid);
          container.appendChild(closeButton);

        } catch (error) {
          console.error('Error loading gallery:', error);
          container.innerHTML = '<div>Error loading gallery. Please try again.</div>';
        }
      }

      private closeGallery() {
        if (this.galleryContainer) {
          this.galleryContainer.remove();
          this.galleryContainer = null;
        }
      }

      private getImageWrapper(): HTMLElement {
        // Always return the stored image wrapper
        return this.imageWrapper;
      }

      private renderImage(container: HTMLElement, url: string) {
        container.innerHTML = '';
        const img = document.createElement('img');
        img.src = resolveFileUrl(url);
        img.style.maxWidth = '100%';
        img.style.maxHeight = '300px';
        img.style.borderRadius = '4px';
        container.appendChild(img);
      }

      save() {
        return this.data || {};
      }

      static get isReadOnlySupported() {
        return true;
      }
    }
  };
};