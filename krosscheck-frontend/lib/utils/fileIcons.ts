import { File, FileImage, FileText, FileArchive, FileAudio, FileVideo } from "lucide-react"

export function getFileIcon(mimetype?: string) {
  if (!mimetype) return { icon: File, color: "text-gray-400" }

  if (mimetype.startsWith("image/"))
    return { icon: FileImage, color: "text-blue-500" }
  if (mimetype.startsWith("video/"))
    return { icon: FileVideo, color: "text-purple-500" }
  if (mimetype.startsWith("audio/"))
    return { icon: FileAudio, color: "text-green-500" }
  if (mimetype.includes("pdf"))
    return { icon: FileText, color: "text-red-500" }
  if (mimetype.includes("zip") || mimetype.includes("rar"))
    return { icon: FileArchive, color: "text-yellow-500" }
  if (
    mimetype.includes("msword") ||
    mimetype.includes("officedocument.wordprocessingml")
  )
    return { icon: FileText, color: "text-blue-700" }
  if (mimetype.includes("spreadsheet"))
    return { icon: FileText, color: "text-green-600" }
  if (mimetype.includes("presentation"))
    return { icon: FileText, color: "text-orange-600" }

  return { icon: File, color: "text-gray-400" }
}
