// components/ui/editorjs/tools.ts
import Paragraph from "@editorjs/paragraph"
import Header from "@editorjs/header"
import List from "@editorjs/list"
import Quote from "@editorjs/quote"
import Code from "@editorjs/code"
import Embed from "@editorjs/embed"
import Table from "@editorjs/table"
import Delimiter from "@editorjs/delimiter"
import Warning from "@editorjs/warning"
import Marker from "@editorjs/marker"
import InlineCode from "@editorjs/inline-code"
import LinkTool from "@editorjs/link"

import { createImageTool } from "./image-tool"
import { uploadService } from "@/lib/services/uploadService"

export function getTools(
  uploadImage: (file: File) => Promise<string>,
  orgId: string
) {
  return {
    paragraph: { class: Paragraph, inlineToolbar: true },
    header: {
      class: Header,
      config: { placeholder: "Enter a header", levels: [2, 3, 4], defaultLevel: 3 },
    },
    list: { class: List, inlineToolbar: true },
    quote: { class: Quote, inlineToolbar: true },
    code: Code,
    embed: { class: Embed, config: { services: { youtube: true, vimeo: true } } },
    table: { class: Table, inlineToolbar: true },
    delimiter: Delimiter,
    warning: { class: Warning, inlineToolbar: true },
    marker: Marker,
    inlineCode: InlineCode,
    linkTool: {
      class: LinkTool,
      config: {
        endpoint: "/api/link-preview",
      },
    },

    image: createImageTool(
      uploadImage,
      (orgId: string) => uploadService.listUploads(orgId)
        .then(list => list.map(item => ({ url: item.url })))
        .catch(error => {
          console.error('Error loading images from gallery:', error);
          return []; // Return empty array on error
        }),
      orgId
    ),
  }
}