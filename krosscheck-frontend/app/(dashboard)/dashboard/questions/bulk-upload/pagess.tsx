'use client'

import { useState } from "react"
import { questionsService } from "@/lib/services/questions.service"
import { useAuth } from "@/contexts/AuthContext"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { 
  FileText, FileSpreadsheet, Code, Upload, Download, 
  CheckCircle, AlertCircle, FileWarning, FileArchive 
} from "lucide-react"
import * as XLSX from "xlsx"

interface QuestionRow {
  text?: string
  type?: string
  answer?: string
  difficulty?: string
  explanation?: string
  tags?: string
  [key: string]: any
}

export default function BulkUploadQuestionsPage() {
  const { org: activeOrg } = useAuth()
  const [file, setFile] = useState<File | null>(null)
  const [zipFile, setZipFile] = useState<File | null>(null)
  const [jsonInput, setJsonInput] = useState("")
  const [preview, setPreview] = useState<QuestionRow[]>([])
  const [loading, setLoading] = useState(false)
  const [uploadResult, setUploadResult] = useState<any | null>(null)
  const [activeTab, setActiveTab] = useState("file")

  // --- JSON ---
  const handlePreviewJson = () => {
    try {
      const parsed = JSON.parse(jsonInput)
      if (Array.isArray(parsed)) setPreview(parsed)
      else alert("JSON must be an array of questions")
    } catch {
      alert("Invalid JSON")
    }
  }

  const handleUploadJson = async () => {
    if (!activeOrg?.id) return
    setLoading(true)
    try {
      const result = await questionsService.bulkUpload(activeOrg.id, preview)
      setUploadResult(result)
    } finally {
      setLoading(false)
    }
  }

  // --- File Upload ---
  const handleFileChange = (f: File | null) => {
    setFile(f)
    setPreview([])
  }

  const handleUploadFile = async () => {
    if (!activeOrg?.id || !file) return
    setLoading(true)
    try {
      const result = await questionsService.bulkUploadFile(activeOrg.id, file)
      setUploadResult(result)
    } finally {
      setLoading(false)
    }
  }

  // --- ZIP Upload ---
  const handleZipChange = (f: File | null) => setZipFile(f)
  const handleUploadZip = async () => {
    if (!activeOrg?.id || !zipFile) return
    setLoading(true)
    try {
      const result = await questionsService.bulkUploadZip(activeOrg.id, zipFile)
      setUploadResult(result)
    } finally {
      setLoading(false)
    }
  }

  // --- Template & Export Downloads ---
  const downloadTemplate = async (type: "csv" | "xlsx") => {
    const blob = await questionsService[type === "csv" ? "downloadTemplate" : "downloadTemplateXlsx"](activeOrg!.id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `questions-template.${type}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportFile = async (type: "csv" | "xlsx") => {
    const blob = await questionsService[type === "csv" ? "exportCsv" : "exportXlsx"](activeOrg!.id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `questions-export.${type}`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="container max-w-5xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Bulk Upload Questions</h1>
        <p className="text-gray-600">Upload or download multiple questions at once</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-5 w-full max-w-3xl">
          <TabsTrigger value="file"><FileSpreadsheet className="h-4 w-4" /> CSV/Excel</TabsTrigger>
          <TabsTrigger value="json"><Code className="h-4 w-4" /> JSON</TabsTrigger>
          <TabsTrigger value="zip"><FileArchive className="h-4 w-4" /> ZIP</TabsTrigger>
          <TabsTrigger value="templates"><Download className="h-4 w-4" /> Templates</TabsTrigger>
          <TabsTrigger value="export"><FileText className="h-4 w-4" /> Export</TabsTrigger>
        </TabsList>

        {/* File Upload */}
        <TabsContent value="file">
          <Card>
            <CardHeader>
              <CardTitle>Upload CSV/Excel</CardTitle>
              <CardDescription>Upload a spreadsheet with question data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input type="file" accept=".csv,.xlsx,.xls" onChange={e => handleFileChange(e.target.files?.[0] || null)} />
              {file && (
                <Button onClick={handleUploadFile} disabled={loading}><Upload className="h-4 w-4" /> {loading ? "Uploading..." : "Upload File"}</Button>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* JSON Upload */}
        <TabsContent value="json">
          <Card>
            <CardHeader>
              <CardTitle>Upload JSON</CardTitle>
              <CardDescription>Paste an array of question objects</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea rows={8} value={jsonInput} onChange={e => setJsonInput(e.target.value)} placeholder='[{"text":"What is 2+2?","type":"MULTIPLE_CHOICE"}]' />
              <div className="flex gap-3">
                <Button onClick={handlePreviewJson}>Preview</Button>
                {preview.length > 0 && <Button onClick={handleUploadJson}><Upload className="h-4 w-4" /> Upload</Button>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ZIP Upload */}
        <TabsContent value="zip">
          <Card>
            <CardHeader><CardTitle>Upload ZIP</CardTitle></CardHeader>
            <CardContent>
              <Input type="file" accept=".zip" onChange={e => handleZipChange(e.target.files?.[0] || null)} />
              {zipFile && <Button onClick={handleUploadZip}><Upload className="h-4 w-4" /> Upload ZIP</Button>}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates */}
        <TabsContent value="templates">
          <Card>
            <CardHeader><CardTitle>Download Templates</CardTitle></CardHeader>
            <CardContent className="flex gap-3">
              <Button onClick={() => downloadTemplate("csv")}><FileText className="h-4 w-4" /> CSV Template</Button>
              <Button onClick={() => downloadTemplate("xlsx")}><FileSpreadsheet className="h-4 w-4" /> Excel Template</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Export */}
        <TabsContent value="export">
          <Card>
            <CardHeader><CardTitle>Export Questions</CardTitle></CardHeader>
            <CardContent className="flex gap-3">
              <Button onClick={() => exportFile("csv")}><FileText className="h-4 w-4" /> Export CSV</Button>
              <Button onClick={() => exportFile("xlsx")}><FileSpreadsheet className="h-4 w-4" /> Export Excel</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {uploadResult && (
        <Alert className="mt-4">
          {uploadResult.errors?.length ? <FileWarning className="h-5 w-5 text-amber-600" /> : <CheckCircle className="h-5 w-5 text-green-600" />}
          <AlertTitle>{uploadResult.errors?.length ? "Upload Completed with Errors" : "Upload Successful"}</AlertTitle>
          <AlertDescription>
            Created {uploadResult.created} of {uploadResult.total} questions
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
