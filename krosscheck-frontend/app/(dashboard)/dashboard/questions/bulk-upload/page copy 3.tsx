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
    const [jsonInput, setJsonInput] = useState("")
    const [preview, setPreview] = useState<QuestionRow[]>([])
    const [filePreview, setFilePreview] = useState<QuestionRow[]>([])
    const [zipFile, setZipFile] = useState<File | null>(null)
    const [loading, setLoading] = useState(false)
    const [uploadResult, setUploadResult] = useState<any | null>(null)
    const [errors, setErrors] = useState<Record<number, string[]>>({})
    const [fileErrors, setFileErrors] = useState<Record<number, string[]>>({})
    const [activeTab, setActiveTab] = useState("file")

    const requiredFields = ["text", "type", "answer"]


    // --- Helpers ---
    // Normalize media paths so CSV can use "123.png", "files/123.png", or "/files/123.png"
    const normalizeMediaPath = (val?: string) => {
        if (!val) return ""
        let v = val.trim()
        if (v.startsWith("/files/")) return v
        if (v.startsWith("files/")) return "/" + v
        return "/files/" + v
    }

    // Convert CSV/Excel headers -> expected frontend fields
    const normalizeRows = (rows: any[]): QuestionRow[] => {
        return rows.map((row) => ({
            text: row.QuestionText || "",
            type: row.Type || "",
            answer: row.CorrectAnswer || "",
            explanation: row.Explanation || "",
            difficulty: row.Difficulty || "",
            tags: row.Tags || "",
            media: normalizeMediaPath(row.QuestionMedia),
            options: [
                { key: "A", text: row.OptionA || "", media: normalizeMediaPath(row.OptionAMedia) },
                { key: "B", text: row.OptionB || "", media: normalizeMediaPath(row.OptionBMedia) },
                { key: "C", text: row.OptionC || "", media: normalizeMediaPath(row.OptionCMedia) },
                { key: "D", text: row.OptionD || "", media: normalizeMediaPath(row.OptionDMedia) },
            ],
        }))
    }

    // --- Validation ---
    const validateRows = (rows: QuestionRow[]): Record<number, string[]> => {
        const errs: Record<number, string[]> = {}
        const validTypes = ["MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER", "ESSAY", "CODE"]
        const validDifficulties = ["EASY", "MEDIUM", "HARD"]

        rows.forEach((row, idx) => {
            const rowErrors: string[] = []

            if (!row.text || row.text.trim() === "")
                rowErrors.push("Question text is required")

            if (!row.type || !validTypes.includes(row.type.toUpperCase()))
                rowErrors.push(`Type must be one of: ${validTypes.join(", ")}`)

            if (!row.answer || row.answer.trim() === "")
                rowErrors.push("Answer is required")

            if (row.difficulty && !validDifficulties.includes(row.difficulty.toUpperCase()))
                rowErrors.push(`Difficulty must be one of: ${validDifficulties.join(", ")}`)

            if (rowErrors.length > 0) errs[idx] = rowErrors
        })
        return errs
    }

    // --- JSON ---
    const handlePreviewJson = () => {
        try {
            const parsed = JSON.parse(jsonInput)
            if (Array.isArray(parsed)) {
                setPreview(parsed)
                setErrors(validateRows(parsed))
            } else {
                alert("JSON must be an array of questions")
            }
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

    // --- CSV / Excel ---
    const handleFileChange = async (f: File | null) => {
        setFile(f)
        setFilePreview([])
        setFileErrors({})
        if (!f) return

        const buffer = await f.arrayBuffer()
        const workbook = XLSX.read(buffer, { type: "buffer" })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rawRows: any[] = XLSX.utils.sheet_to_json(sheet)

        const normalized = normalizeRows(rawRows) // ✅ normalize
        setFilePreview(normalized.slice(0, 5))
        setFileErrors(validateRows(normalized.slice(0, 5)))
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
    const handleZipChange = (f: File | null) => {
        setZipFile(f)
    }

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


    // Download template functions
    const downloadTemplate = async (type: 'csv' | 'xlsx' | 'zip') => {
        if (!activeOrg?.id) return
        try {
            let blob: Blob

            if (type === "csv") {
                blob = await questionsService.downloadTemplate(activeOrg.id)
            } else if (type === "xlsx") {
                blob = await questionsService.downloadTemplateXlsx(activeOrg.id)
            } else {
                blob = await questionsService.downloadTemplateZip(activeOrg.id)
            }

            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `questions-bulk-template.${type}`
            document.body.appendChild(a)
            a.click()
            URL.revokeObjectURL(url)
            document.body.removeChild(a)
        } catch (error) {
            console.error('Download error:', error)
            alert('Failed to download template')
        }
    }




    return (
        <div className="container max-w-4xl mx-auto p-6 space-y-6">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold text-gray-900">Bulk Upload Questions</h1>
                <p className="text-gray-600">
                    Upload multiple questions at once using CSV/Excel files or JSON format
                </p>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid grid-cols-3 w-full max-w-md">
                    <TabsTrigger value="file" className="flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4" />
                        CSV/Excel
                    </TabsTrigger>
                    <TabsTrigger value="json" className="flex items-center gap-2">
                        <Code className="h-4 w-4" />
                        JSON
                    </TabsTrigger>
                    <TabsTrigger value="zip" className="flex items-center gap-2">
                        <FileArchive className="h-4 w-4" />
                        ZIP
                    </TabsTrigger>
                </TabsList>

                {/* File Upload */}
                <TabsContent value="file" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileSpreadsheet className="h-5 w-5" />
                                Upload via CSV or Excel
                            </CardTitle>
                            <CardDescription>
                                Upload a spreadsheet file with question data. Supported formats: CSV, XLSX, XLS
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <Input
                                        type="file"
                                        accept=".csv,.xlsx,.xls"
                                        onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                                        className="flex-1"
                                    />
                                    {file && (
                                        <Badge variant={Object.keys(fileErrors).length === 0 ? "success" : "destructive"}>
                                            {file.name}
                                        </Badge>
                                    )}
                                </div>

                                {filePreview.length > 0 && (
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-medium text-sm">Preview ({filePreview.length} rows)</h3>
                                            {Object.keys(fileErrors).length === 0 && (
                                                <Button
                                                    onClick={handleUploadFile}
                                                    disabled={loading}
                                                    className="flex items-center gap-2"
                                                >
                                                    <Upload className="h-4 w-4" />
                                                    {loading ? "Uploading..." : "Upload File"}
                                                </Button>
                                            )}
                                        </div>

                                        <div className="border rounded-lg overflow-hidden">
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            {Object.keys(filePreview[0]).map((key) => (
                                                                <th key={key} className="px-4 py-3 text-left font-medium text-gray-700">
                                                                    {key}
                                                                    {requiredFields.includes(key) && (
                                                                        <span className="text-red-500 ml-1">*</span>
                                                                    )}
                                                                </th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y">
                                                        {filePreview.map((row, idx) => (
                                                            <tr key={idx} className={fileErrors[idx] ? "bg-red-50" : "hover:bg-gray-50"}>
                                                                {Object.keys(filePreview[0]).map((key) => (
                                                                    <td
                                                                        key={key}
                                                                        className={`px-4 py-3 ${fileErrors[idx] ? "text-red-600" : ""}`}
                                                                    >
                                                                        {String(row[key] ?? "-")}
                                                                    </td>
                                                                ))}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        {Object.keys(fileErrors).length > 0 && (
                                            <Alert variant="destructive">
                                                <AlertCircle className="h-4 w-4" />
                                                <AlertTitle>Validation Errors</AlertTitle>
                                                <AlertDescription>
                                                    Please fix the errors in your file before uploading.
                                                </AlertDescription>
                                            </Alert>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="border-t pt-4">
                                <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                                    <Download className="h-4 w-4" />
                                    Download Templates
                                </h4>
                                <div className="flex gap-4">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => downloadTemplate('csv')}
                                        className="flex items-center gap-2"
                                    >
                                        <FileText className="h-4 w-4" />
                                        CSV Template
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => downloadTemplate('xlsx')}
                                        className="flex items-center gap-2"
                                    >
                                        <FileSpreadsheet className="h-4 w-4" />
                                        Excel Template
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* JSON Upload */}
                <TabsContent value="json" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Code className="h-5 w-5" />
                                Upload via JSON
                            </CardTitle>
                            <CardDescription>
                                Paste JSON array containing question objects
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Textarea
                                rows={8}
                                value={jsonInput}
                                onChange={(e) => setJsonInput(e.target.value)}
                                placeholder={`[\n  {\n    "text": "What is 2+2?",\n    "type": "MULTIPLE_CHOICE",\n    "answer": "4",\n    "difficulty": "EASY",\n    "explanation": "Basic arithmetic",\n    "tags": "math, arithmetic"\n  }\n]`}
                                className="font-mono text-sm"
                            />

                            <div className="flex gap-3">
                                <Button
                                    onClick={handlePreviewJson}
                                    variant="outline"
                                    disabled={!jsonInput.trim()}
                                >
                                    Preview JSON
                                </Button>
                                {preview.length > 0 && Object.keys(errors).length === 0 && (
                                    <Button
                                        onClick={handleUploadJson}
                                        disabled={loading}
                                        className="flex items-center gap-2"
                                    >
                                        <Upload className="h-4 w-4" />
                                        {loading ? "Uploading..." : "Upload JSON"}
                                    </Button>
                                )}
                            </div>

                            {preview.length > 0 && (
                                <div className="space-y-3">
                                    <h3 className="font-medium text-sm">
                                        Preview ({preview.length} question{preview.length !== 1 ? 's' : ''})
                                    </h3>

                                    <div className="border rounded-lg overflow-hidden">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-sm">
                                                <thead className="bg-gray-50">
                                                    <tr>
                                                        {requiredFields.map((key) => (
                                                            <th key={key} className="px-4 py-3 text-left font-medium text-gray-700">
                                                                {key}
                                                                <span className="text-red-500 ml-1">*</span>
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y">
                                                    {preview.map((row, idx) => (
                                                        <tr key={idx} className={errors[idx] ? "bg-red-50" : "hover:bg-gray-50"}>
                                                            {requiredFields.map((key) => (
                                                                <td
                                                                    key={key}
                                                                    className={`px-4 py-3 ${errors[idx] ? "text-red-600" : ""}`}
                                                                >
                                                                    {String(row[key] ?? "-")}
                                                                </td>
                                                            ))}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {Object.keys(errors).length > 0 && (
                                        <Alert variant="destructive">
                                            <AlertCircle className="h-4 w-4" />
                                            <AlertTitle>Validation Errors</AlertTitle>
                                            <AlertDescription>
                                                Please fix the errors in your JSON before uploading.
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* ZIP Upload */}
                {/* ZIP Upload */}
                <TabsContent value="zip" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileArchive className="h-5 w-5" />
                                Upload via ZIP
                            </CardTitle>
                            <CardDescription>
                                Upload a ZIP file containing questions and media files
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <Input
                                        type="file"
                                        accept=".zip"
                                        onChange={(e) => handleZipChange(e.target.files?.[0] || null)}
                                        className="flex-1"
                                    />
                                    {zipFile && (
                                        <Badge>
                                            {zipFile.name}
                                        </Badge>
                                    )}
                                </div>

                                {zipFile && (
                                    <Button
                                        onClick={handleUploadZip}
                                        disabled={loading}
                                        className="flex items-center gap-2"
                                    >
                                        <Upload className="h-4 w-4" />
                                        {loading ? "Uploading..." : "Upload ZIP"}
                                    </Button>
                                )}
                            </div>

                            <div className="border-t pt-4">
                                <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                                    <Download className="h-4 w-4" />
                                    Download ZIP Template
                                </h4>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => downloadTemplate('zip')}
                                    className="flex items-center gap-2"
                                >
                                    <FileArchive className="h-4 w-4" />
                                    ZIP Template
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

            </Tabs>

            {/* Upload Results */}
            {uploadResult && (
                <Alert
                    variant={uploadResult.errors?.length > 0 ? "default" : "default"}
                    className={`border-l-4 ${uploadResult.errors?.length > 0 ? "" : "border-green-400 bg-green-50"}`}
                >
                    {uploadResult.errors?.length > 0 ? (
                        <FileWarning className="h-5 w-5 text-amber-600" />
                    ) : (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                    )}
                    <AlertTitle>
                        {uploadResult.errors?.length > 0 ? "Upload Completed with Errors" : "Upload Successful"}
                    </AlertTitle>
                    <AlertDescription>
                        <p className="mb-2">
                            Created {uploadResult.created} of {uploadResult.total} questions
                        </p>
                        {uploadResult.errors?.length > 0 && (
                            <div className="mt-2">
                                <p className="font-medium text-sm mb-1">Errors:</p>
                                <ul className="text-sm space-y-1">
                                    {uploadResult.errors.slice(0, 5).map((err: any, idx: number) => (
                                        <li key={idx} className="text-amber-700">
                                            • Row {err.row}: {err.error}
                                        </li>
                                    ))}
                                    {uploadResult.errors.length > 5 && (
                                        <li className="text-gray-500">
                                            ...and {uploadResult.errors.length - 5} more errors
                                        </li>
                                    )}
                                </ul>
                            </div>
                        )}
                    </AlertDescription>
                </Alert>
            )}
        </div>
    )
}