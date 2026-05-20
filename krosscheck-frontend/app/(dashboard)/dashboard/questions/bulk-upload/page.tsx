'use client'

import { useState } from "react"
import { questionsService } from "@/lib/services/questions.service"
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
    FileText, FileSpreadsheet, Code, Upload, Download,
    CheckCircle, AlertCircle, FileWarning, FileArchive, Loader2, FileJson
} from "lucide-react"
import * as XLSX from "xlsx"

interface QuestionRow {
    text?: string
    type?: string
    answer?: string | string[]
    difficulty?: string
    explanation?: string
    tags?: string | string[]
    media?: any
    options?: any[]
    [key: string]: any
}

interface UploadResult {
    created: number
    updated: number
    skipped: number
    errors: number
    total?: number
}

export default function BulkUploadQuestionsPage() {
    const { org: activeOrg, user } = useAuth()
    const [file, setFile] = useState<File | null>(null)
    const [jsonInput, setJsonInput] = useState("")
    const [preview, setPreview] = useState<QuestionRow[]>([])
    const [filePreview, setFilePreview] = useState<QuestionRow[]>([])
    const [zipFile, setZipFile] = useState<File | null>(null)
    const [loading, setLoading] = useState(false)
    const [uploadResult, setUploadResult] = useState<UploadResult | null>(null)
    const [errors, setErrors] = useState<Record<number, string[]>>({})
    const [fileErrors, setFileErrors] = useState<Record<number, string[]>>({})
    const [activeTab, setActiveTab] = useState("file")

    const requiredFields = ["text", "type", "answer"]

    // --- Helpers ---
    const normalizeMediaPath = (val?: string) => {
        if (!val) return ""
        return val.trim()
    }

    const normalizeRows = (rows: any[]): QuestionRow[] => {
        return rows.map((row) => {
            // Check if options already exist (from JSON upload)
            const hasExistingOptions = row.options && Array.isArray(row.options) && row.options.length > 0;

            // Check if media already exists (from JSON upload)  
            const hasExistingMedia = row.media && typeof row.media === 'object';

            // Handle answer format - ensure it's always an array
            let answer = row.CorrectAnswer || row.answer || "";
            if (typeof answer === 'string') {
                answer = answer.includes(',') ? answer.split(',').map((a: string) => a.trim()) : [answer];
            }

            // Handle tags format - ensure it's always an array
            let tags = row.Tags || row.tags || "";
            if (typeof tags === 'string') {
                tags = tags.includes(',') ? tags.split(',').map((t: string) => t.trim()) : [tags];
            } else if (!Array.isArray(tags)) {
                tags = [];
            }

            return {
                text: row.QuestionText || row.text || "",
                type: row.Type || row.type || "MULTIPLE_CHOICE",
                answer: answer,
                explanation: row.Explanation || row.explanation || "",
                difficulty: row.Difficulty || row.difficulty || "",
                tags: tags,

                // ✅ PRESERVE existing options from JSON, only create new ones for CSV/Excel
                options: hasExistingOptions ? row.options.map((opt: any) => ({
                    key: opt.key,
                    text: opt.text,
                    media: opt.media ? (typeof opt.media === 'string' ?
                        { type: 'image', url: normalizeMediaPath(opt.media) } : opt.media) : null
                })) : [
                    { key: "A", text: row.OptionA || "", media: row.OptionAMedia ? { type: 'image', url: normalizeMediaPath(row.OptionAMedia) } : null },
                    { key: "B", text: row.OptionB || "", media: row.OptionBMedia ? { type: 'image', url: normalizeMediaPath(row.OptionBMedia) } : null },
                    { key: "C", text: row.OptionC || "", media: row.OptionCMedia ? { type: 'image', url: normalizeMediaPath(row.OptionCMedia) } : null },
                    { key: "D", text: row.OptionD || "", media: row.OptionDMedia ? { type: 'image', url: normalizeMediaPath(row.OptionDMedia) } : null },
                ].filter(opt => opt.text),

                // ✅ PRESERVE existing media from JSON, only create new for CSV/Excel
                media: hasExistingMedia ? row.media : (row.QuestionMedia ? {
                    type: 'image',
                    url: normalizeMediaPath(row.QuestionMedia)
                } : null),
            };
        });
    }

    // --- Validation ---
    const validateRows = (rows: QuestionRow[]): Record<number, string[]> => {
        const errs: Record<number, string[]> = {}
        const validTypes = [
            "MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER", "ESSAY", "CODE",
            "MULTI_SELECT", "MULTIPLE_RESPONSE", "NUMERICAL", "ORDERING",
            "MATCHING", "FILL_IN_THE_BLANK", "DESCRIPTIVE", "FILE_UPLOAD"
        ]
        const validDifficulties = ["EASY", "MEDIUM", "HARD"]

        rows.forEach((row, idx) => {
            const rowErrors: string[] = []

            if (!row.text?.trim()) rowErrors.push("Question text is required")
            if (!row.type || !validTypes.includes(row.type.toUpperCase())) {
                rowErrors.push(`Type must be one of: ${validTypes.join(", ")}`)
            }
            if (!row.answer) rowErrors.push("Answer is required")
            if (row.difficulty && !validDifficulties.includes(row.difficulty.toUpperCase())) {
                rowErrors.push(`Difficulty must be one of: ${validDifficulties.join(", ")}`)
            }

            if (rowErrors.length > 0) errs[idx] = rowErrors
        })
        return errs
    }

    // --- JSON ---
    const handlePreviewJson = () => {
        try {
            const parsed = JSON.parse(jsonInput)
            if (Array.isArray(parsed)) {
                const normalized = normalizeRows(parsed)
                console.log("Normalized data:", normalized) // ← Check this!
                console.log("First question options:", normalized[0]?.options)
                console.log("First question media:", normalized[0]?.media)
                setPreview(normalized)
                setErrors(validateRows(normalized))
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
            setJsonInput("")
            setPreview([])
        } catch (error: any) {
            alert(error.message || "Upload failed")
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

        try {
            const buffer = await f.arrayBuffer()
            const workbook = XLSX.read(buffer, { type: "buffer" })
            const sheet = workbook.Sheets[workbook.SheetNames[0]]
            const rawRows: any[] = XLSX.utils.sheet_to_json(sheet)

            const normalized = normalizeRows(rawRows)
            setFilePreview(normalized.slice(0, 5))
            setFileErrors(validateRows(normalized))
        } catch (error) {
            alert("Failed to parse file. Please check the format.")
        }
    }

    const handleUploadFile = async () => {
        if (!activeOrg?.id || !file) return
        setLoading(true)
        try {
            const result = await questionsService.bulkUploadFile(activeOrg.id, file)
            setUploadResult(result)
            setFile(null)
            setFilePreview([])
        } catch (error: any) {
            alert(error.message || "Upload failed")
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
            setZipFile(null)
        } catch (error: any) {
            alert(error.message || "ZIP upload failed")
        } finally {
            setLoading(false)
        }
    }

    // Download template functions - UPDATED
    const downloadTemplate = async (type: 'csv' | 'xlsx' | 'zip' | 'json') => {
        if (!activeOrg?.id) return
        try {
            let blob: Blob
            let filename: string

            if (type === "csv") {
                blob = await questionsService.downloadTemplate(activeOrg.id)
                filename = `questions-template.csv`
            } else if (type === "xlsx") {
                blob = await questionsService.downloadTemplateXlsx(activeOrg.id)
                filename = `questions-template.xlsx`
            } else if (type === "json") {
                blob = await questionsService.downloadTemplateJson(activeOrg.id)
                filename = `questions-template.json`
            } else {
                blob = await questionsService.downloadTemplateZip(activeOrg.id)
                filename = `questions-bulk-template.zip`
            }

            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = filename
            document.body.appendChild(a)
            a.click()
            URL.revokeObjectURL(url)
            document.body.removeChild(a)
        } catch (error: any) {
            alert(error.message || "Failed to download template")
        }
    }

    // Pre-fill JSON template in the textarea
    const loadJsonTemplate = async () => {
        try {
            const blob = await questionsService.downloadTemplateJson(activeOrg!.id)
            const text = await blob.text()
            setJsonInput(text)
        } catch (error: any) {
            alert(error.message || "Failed to load JSON template")
        }
    }

    // Reset form
    const resetForm = () => {
        setUploadResult(null)
        setErrors({})
        setFileErrors({})
    }

    return (
        <div className="container max-w-4xl mx-auto p-6 space-y-6">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold text-gray-900">Bulk Upload Questions</h1>
                <p className="text-gray-600">
                    Upload multiple questions at once using CSV/Excel files, JSON, or ZIP packages
                </p>
            </div>

            {uploadResult && (
                <Alert variant={uploadResult.errors > 0 ? "destructive" : "default"} className="mb-6">
                    {uploadResult.errors > 0 ? (
                        <AlertCircle className="h-4 w-4" />
                    ) : (
                        <CheckCircle className="h-4 w-4" />
                    )}
                    <AlertTitle>
                        {uploadResult.errors > 0 ? "Upload Completed with Errors" : "Upload Successful!"}
                    </AlertTitle>
                    <AlertDescription>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                            <div className="text-sm">Created: <strong>{uploadResult.created}</strong></div>
                            <div className="text-sm">Updated: <strong>{uploadResult.updated}</strong></div>
                            <div className="text-sm">Skipped: <strong>{uploadResult.skipped}</strong></div>
                            <div className="text-sm">Errors: <strong className={uploadResult.errors > 0 ? "text-red-600" : ""}>{uploadResult.errors}</strong></div>
                        </div>
                        {uploadResult.errors > 0 && (
                            <p className="mt-2 text-sm text-muted-foreground">
                                Some questions failed to process. Check your data and try again.
                            </p>
                        )}
                    </AlertDescription>
                </Alert>
            )}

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
                                        disabled={loading}
                                    />
                                    {file && (
                                        <Badge variant={Object.keys(fileErrors).length === 0 ? "default" : "destructive"}>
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
                                                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                                    {loading ? "Uploading..." : "Upload File"}
                                                </Button>
                                            )}
                                        </div>

                                        <div className="border rounded-lg overflow-hidden">
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            <th className="px-4 py-3 text-left font-medium text-gray-700">Question</th>
                                                            <th className="px-4 py-3 text-left font-medium text-gray-700">Type</th>
                                                            <th className="px-4 py-3 text-left font-medium text-gray-700">Answer</th>
                                                            <th className="px-4 py-3 text-left font-medium text-gray-700">Difficulty</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y">
                                                        {filePreview.map((row, idx) => (
                                                            <tr key={idx} className={fileErrors[idx] ? "bg-red-50" : "hover:bg-gray-50"}>
                                                                <td className={`px-4 py-3 ${fileErrors[idx] ? "text-red-600" : ""}`}>
                                                                    {row.text || "-"}
                                                                </td>
                                                                <td className={`px-4 py-3 ${fileErrors[idx] ? "text-red-600" : ""}`}>
                                                                    {row.type || "-"}
                                                                </td>
                                                                <td className={`px-4 py-3 ${fileErrors[idx] ? "text-red-600" : ""}`}>
                                                                    {Array.isArray(row.answer) ? row.answer.join(", ") : row.answer || "-"}
                                                                </td>
                                                                <td className={`px-4 py-3 ${fileErrors[idx] ? "text-red-600" : ""}`}>
                                                                    {row.difficulty || "-"}
                                                                </td>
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
                                                    {Object.entries(fileErrors).slice(0, 3).map(([idx, errors]) => (
                                                        <div key={idx} className="mt-1 text-sm">
                                                            Row {Number(idx) + 1}: {errors.join(", ")}
                                                        </div>
                                                    ))}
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

                {/* JSON Upload - ENHANCED */}
                <TabsContent value="json" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Code className="h-5 w-5" />
                                Upload via JSON
                            </CardTitle>
                            <CardDescription>
                                Paste JSON array containing question objects or use our template
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex gap-3">
                                <Button
                                    onClick={loadJsonTemplate}
                                    variant="outline"
                                    size="sm"
                                    className="flex items-center gap-2"
                                    disabled={loading}
                                >
                                    <FileJson className="h-4 w-4" />
                                    Load JSON Template
                                </Button>
                                <Button
                                    onClick={() => downloadTemplate('json')}
                                    variant="outline"
                                    size="sm"
                                    className="flex items-center gap-2"
                                    disabled={loading}
                                >
                                    <Download className="h-4 w-4" />
                                    Download JSON Template
                                </Button>
                            </div>

                            <Textarea
                                rows={12}
                                value={jsonInput}
                                onChange={(e) => setJsonInput(e.target.value)}
                                placeholder={`[\n  {\n    "text": "What is 2+2?",\n    "type": "MULTIPLE_CHOICE",\n    "options": [\n      { "key": "A", "text": "4", "media": null },\n      { "key": "B", "text": "3", "media": null },\n      { "key": "C", "text": "5", "media": null },\n      { "key": "D", "text": "6", "media": null }\n    ],\n    "answer": ["A"],\n    "explanation": "Basic arithmetic",\n    "difficulty": "EASY",\n    "tags": ["math", "arithmetic"],\n    "media": { "type": "image", "url": "/files/math1.png" }\n  }\n]`}
                                className="font-mono text-sm"
                                disabled={loading}
                            />

                            <div className="flex gap-3">
                                <Button
                                    onClick={handlePreviewJson}
                                    variant="outline"
                                    disabled={!jsonInput.trim() || loading}
                                >
                                    Preview JSON
                                </Button>
                                {preview.length > 0 && Object.keys(errors).length === 0 && (
                                    <Button
                                        onClick={handleUploadJson}
                                        disabled={loading}
                                        className="flex items-center gap-2"
                                    >
                                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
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
                                                        <th className="px-4 py-3 text-left font-medium text-gray-700">Question</th>
                                                        <th className="px-4 py-3 text-left font-medium text-gray-700">Type</th>
                                                        <th className="px-4 py-3 text-left font-medium text-gray-700">Answer</th>
                                                        <th className="px-4 py-3 text-left font-medium text-gray-700">Difficulty</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y">
                                                    {preview.map((row, idx) => (
                                                        <tr key={idx} className={errors[idx] ? "bg-red-50" : "hover:bg-gray-50"}>
                                                            <td className={`px-4 py-3 ${errors[idx] ? "text-red-600" : ""}`}>
                                                                {row.text || "-"}
                                                            </td>
                                                            <td className={`px-4 py-3 ${errors[idx] ? "text-red-600" : ""}`}>
                                                                {row.type || "-"}
                                                            </td>
                                                            <td className={`px-4 py-3 ${errors[idx] ? "text-red-600" : ""}`}>
                                                                {Array.isArray(row.answer) ? row.answer.join(", ") : row.answer || "-"}
                                                            </td>
                                                            <td className={`px-4 py-3 ${errors[idx] ? "text-red-600" : ""}`}>
                                                                {row.difficulty || "-"}
                                                            </td>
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
                                                {Object.entries(errors).slice(0, 3).map(([idx, errors]) => (
                                                    <div key={idx} className="mt-1 text-sm">
                                                        Question {Number(idx) + 1}: {errors.join(", ")}
                                                    </div>
                                                ))}
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* ZIP Upload */}
                <TabsContent value="zip" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileArchive className="h-5 w-5" />
                                Upload via ZIP
                            </CardTitle>
                            <CardDescription>
                                Upload a ZIP file containing questions and media files. The ZIP should include a CSV/Excel file and a media folder.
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
                                        disabled={loading}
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
                                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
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
        </div>
    )
}