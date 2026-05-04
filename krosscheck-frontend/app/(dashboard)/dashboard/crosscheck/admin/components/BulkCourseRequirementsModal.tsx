// /app/(dashboard)/dashboard/crosscheck/admin/components/BulkCourseRequirementsModal.tsx

'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X, Upload, Download, FileSpreadsheet, CheckCircle, AlertCircle, Loader2, Info } from 'lucide-react';
import { crosscheckService } from '@/lib/services/crosscheck.service';
import { toast } from 'sonner';

interface BulkCourseRequirementsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

interface UploadResult {
    total: number;
    processed: number;
    skipped: number;
    errors: string[];
    details: {
        courseName: string;
        action: string;
        warnings?: string[];
    }[];
}

export function BulkCourseRequirementsModal({ isOpen, onClose, onSuccess }: BulkCourseRequirementsModalProps) {
    const queryClient = useQueryClient();
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState<UploadResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [showExample, setShowExample] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            const ext = selectedFile.name.split('.').pop()?.toLowerCase();
            if (['csv', 'xlsx', 'xls', 'json'].includes(ext || '')) {
                setFile(selectedFile);
                setError(null);
                setResult(null);
            } else {
                setError('Invalid file type. Please upload CSV, Excel, or JSON file.');
                setFile(null);
            }
        }
    };

    const handleDownloadTemplate = async () => {
        try {
            await crosscheckService.bulk.downloadCourseRequirementsTemplate();
            toast.success('Template downloaded');
        } catch (err) {
            toast.error('Failed to download template');
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Please select a file to upload');
            return;
        }

        setUploading(true);
        setError(null);
        setResult(null);

        try {
            const response = await crosscheckService.bulk.uploadCourseRequirements(file);
            setResult(response);

            // Show toast based on result
            if (response.processed > 0) {
                toast.success(`${response.processed} course requirements uploaded/updated`);
            }
            if (response.skipped > 0) {
                toast.warning(`${response.skipped} courses were skipped`);
            }

            // Invalidate course queries
            queryClient.invalidateQueries({ queryKey: ['crosscheckCourses'] });
            queryClient.invalidateQueries({ queryKey: ['courses'] });

            if (onSuccess) onSuccess();
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Upload failed. Please check your file format.');
            toast.error('Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const handleClose = () => {
        if (!uploading) {
            setFile(null);
            setResult(null);
            setError(null);
            setShowExample(false);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white rounded-sm w-full max-w-2xl mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 sticky top-0 bg-white">
                    <div className="flex items-center gap-2">
                        <span className="text-xl">📋</span>
                        <h2 className="text-[15px] font-semibold text-stone-900">Upload Course Requirements</h2>
                    </div>
                    <button
                        onClick={handleClose}
                        disabled={uploading}
                        className="text-stone-400 hover:text-stone-600 transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4">
                    {/* Instructions */}
                    <div className="bg-blue-50 border border-blue-200 rounded-sm p-3">
                        <div className="flex items-start gap-2">
                            <Info size={14} className="text-blue-600 mt-0.5 shrink-0" />
                            <div>
                                <div className="text-[11px] font-medium text-blue-800 uppercase tracking-wider mb-2">
                                    Important Notes
                                </div>
                                <ul className="text-[12px] text-blue-700 space-y-1 list-disc list-inside">
                                    <li>Each row represents ONE course with its O'Level and UTME requirements</li>
                                    <li>Course will be created automatically if it doesn't exist</li>
                                    <li>Existing requirements will be REPLACED (not merged)</li>
                                    <li>For slashed subjects (e.g., Biology/Agricultural Science), use the <code className="bg-blue-100 px-1 rounded">olevelGroups</code> JSON column</li>
                                    <li>UTME elective count defaults to 2, O'Level elective count defaults to 3</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Show/Hide Example */}
                    <button
                        onClick={() => setShowExample(!showExample)}
                        className="text-[12px] text-blue-600 hover:text-blue-700 flex items-center gap-1"
                    >
                        {showExample ? 'Hide example' : 'Show example'} JSON format
                    </button>

                    {showExample && (
                        <div className="bg-stone-900 text-stone-200 rounded-sm p-3 overflow-x-auto">
                            <pre className="text-[10px] font-mono whitespace-pre-wrap">
                                {`{
  "courseName": "ACCOUNTANCY",
  "courseCategory": "Management",
  "olevelCompulsory": ["English Language", "Mathematics"],
  "olevelElective": ["Economics", "Commerce", "Biology", "Physics"],
  "olevelElectiveCount": 3,
  "olevelMinGrade": "C6",
  "olevelGroups": [
    {
      "groupKey": "ANY_1_SCIENCE",
      "subjects": ["Biology", "Agricultural Science"],
      "minGrade": "C6"
    }
  ],
  "utmeCompulsory": ["English Language", "Mathematics"],
  "utmeElective": ["Economics", "Commerce", "Geography"],
  "utmeElectiveCount": 2
}`}
                            </pre>
                        </div>
                    )}

                    {/* File Upload */}
                    <div>
                        <label className="block text-[12px] font-medium text-stone-700 mb-1.5">
                            File <span className="text-red-500">*</span>
                        </label>
                        <div className="border-2 border-dashed border-stone-300 rounded-sm p-4 text-center hover:border-blue-400 transition-colors">
                            <input
                                type="file"
                                accept=".csv,.xlsx,.xls,.json"
                                onChange={handleFileChange}
                                disabled={uploading}
                                className="hidden"
                                id="file-upload"
                            />
                            <label
                                htmlFor="file-upload"
                                className="cursor-pointer flex flex-col items-center gap-2"
                            >
                                <FileSpreadsheet size={32} className="text-stone-400" />
                                <span className="text-[13px] text-stone-600">
                                    {file ? file.name : 'Click to select or drag and drop'}
                                </span>
                                <span className="text-[11px] text-stone-400">
                                    CSV, Excel, or JSON up to 10MB
                                </span>
                            </label>
                        </div>
                    </div>

                    {/* Template Download */}
                    <div className="flex items-center justify-between">
                        <button
                            onClick={handleDownloadTemplate}
                            className="inline-flex items-center gap-2 text-[12px] text-blue-600 hover:text-blue-700 transition-colors"
                        >
                            <Download size={12} />
                            Download CSV template
                        </button>
                        <span className="text-[10px] text-stone-400">
                            Template includes example for Accountancy
                        </span>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-sm p-3 flex items-start gap-2">
                            <AlertCircle size={14} className="text-red-500 mt-0.5 shrink-0" />
                            <span className="text-[12px] text-red-700">{error}</span>
                        </div>
                    )}

                    {/* Result Preview */}
                    {result && (
                        <div className="bg-stone-50 border border-stone-200 rounded-sm p-3 space-y-2">
                            <div className="flex items-center gap-2">
                                <CheckCircle size={14} className="text-green-600" />
                                <span className="text-[12px] font-medium text-stone-900">Upload Complete</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center">
                                <div>
                                    <div className="text-[18px] font-semibold text-stone-900">{result.processed}</div>
                                    <div className="text-[10px] text-stone-500">Processed</div>
                                </div>
                                <div>
                                    <div className="text-[18px] font-semibold text-amber-600">{result.skipped}</div>
                                    <div className="text-[10px] text-stone-500">Skipped</div>
                                </div>
                                <div>
                                    <div className="text-[18px] font-semibold text-stone-900">{result.total}</div>
                                    <div className="text-[10px] text-stone-500">Total</div>
                                </div>
                            </div>

                            {/* Show details */}
                            {result.details && result.details.length > 0 && (
                                <details className="mt-2">
                                    <summary className="text-[11px] text-stone-500 cursor-pointer">
                                        View details ({result.details.length} courses)
                                    </summary>
                                    <div className="mt-2 max-h-48 overflow-y-auto space-y-1">
                                        {result.details.map((detail, i) => (
                                            <div key={i} className="text-[11px] border-b border-stone-200 pb-1">
                                                <span className="font-medium">{detail.courseName}</span>
                                                <span className="text-stone-400"> - {detail.action}</span>
                                                {detail.warnings && detail.warnings.length > 0 && (
                                                    <div className="text-amber-600 text-[10px] mt-0.5">
                                                        ⚠️ {detail.warnings[0]}
                                                        {detail.warnings.length > 1 && ` +${detail.warnings.length - 1} more`}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </details>
                            )}

                            {result.errors.length > 0 && (
                                <details className="mt-2">
                                    <summary className="text-[11px] text-red-500 cursor-pointer">
                                        {result.errors.length} error(s) occurred
                                    </summary>
                                    <div className="mt-2 max-h-32 overflow-y-auto space-y-1">
                                        {result.errors.slice(0, 10).map((err, i) => (
                                            <div key={i} className="text-[11px] text-red-600 break-words">
                                                • {err}
                                            </div>
                                        ))}
                                        {result.errors.length > 10 && (
                                            <div className="text-[11px] text-stone-500">
                                                +{result.errors.length - 10} more errors
                                            </div>
                                        )}
                                    </div>
                                </details>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 px-5 py-4 border-t border-stone-200 sticky bottom-0 bg-white">
                    <button
                        onClick={handleClose}
                        disabled={uploading}
                        className="px-3 py-1.5 border border-stone-200 rounded-sm text-[12px] text-stone-700 hover:border-stone-400 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={uploading || !file}
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[12px] font-medium rounded-sm transition-colors"
                    >
                        {uploading ? (
                            <>
                                <Loader2 size={14} className="animate-spin" />
                                Uploading...
                            </>
                        ) : (
                            <>
                                <Upload size={12} />
                                Upload Requirements
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}