import { File, FileImage, FileText, FileArchive, FileAudio, FileVideo } from "lucide-react"

export function getFileIcon(mimetype?: string) {
  if (!mimetype) return { Icon: File, color: "text-gray-400" }

  if (mimetype.startsWith("image/"))
    return { Icon: FileImage, color: "text-blue-500" }
  if (mimetype.startsWith("video/"))
    return { Icon: FileVideo, color: "text-purple-500" }
  if (mimetype.startsWith("audio/"))
    return { Icon: FileAudio, color: "text-green-500" }
  if (mimetype.includes("pdf"))
    return { Icon: FileText, color: "text-red-500" }
  if (mimetype.includes("zip") || mimetype.includes("rar"))
    return { Icon: FileArchive, color: "text-yellow-500" }
  if (
    mimetype.includes("msword") ||
    mimetype.includes("officedocument.wordprocessingml")
  )
    return { Icon: FileText, color: "text-blue-700" }
  if (mimetype.includes("spreadsheet"))
    return { Icon: FileText, color: "text-green-600" }
  if (mimetype.includes("presentation"))
    return { Icon: FileText, color: "text-orange-600" }

  return { Icon: File, color: "text-gray-400" }
}