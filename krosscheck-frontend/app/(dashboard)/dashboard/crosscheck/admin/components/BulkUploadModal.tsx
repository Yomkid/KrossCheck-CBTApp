// /app/(dashboard)/dashboard/crosscheck/admin/components/BulkUploadModal.tsx

'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X, Upload, Download, FileSpreadsheet, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { crosscheckService } from '@/lib/services/crosscheck.service';
import { useAdmissionYears } from '@/hooks/use-crosscheck';
import { toast } from 'sonner';


interface BulkUploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    entity: 'subjects' | 'courses' | 'schools' | 'cutoffs';
    onSuccess?: () => void;
}

interface UploadResult {
    total: number;
    created?: number;
    upserted?: number;
    skipped: number;
    errors: string[];
}

export function BulkUploadModal({ isOpen, onClose, entity, onSuccess }: BulkUploadModalProps) {
    const queryClient = useQueryClient();
    const { data: years } = useAdmissionYears();
    const [file, setFile] = useState<File | null>(null);
    const [admissionYearId, setAdmissionYearId] = useState<string>('');
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState<UploadResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const entityLabels = {
        subjects: { title: 'Upload Subjects', icon: '📚', successMsg: 'Subjects uploaded successfully' },
        courses: { title: 'Upload Courses', icon: '📖', successMsg: 'Courses uploaded successfully' },
        schools: { title: 'Upload Schools', icon: '🏫', successMsg: 'Schools uploaded successfully' },
        cutoffs: { title: 'Upload Cutoffs', icon: '📊', successMsg: 'Cutoffs uploaded successfully' },
    };

    const label = entityLabels[entity];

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
            await crosscheckService.bulk.downloadTemplate(entity);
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

        if (entity === 'cutoffs' && !admissionYearId) {
            setError('Please select an admission year for cutoffs');
            return;
        }

        setUploading(true);
        setError(null);
        setResult(null);

        try {
            let response;
            switch (entity) {
                case 'subjects':
                    response = await crosscheckService.bulk.uploadSubjects(file);
                    break;
                case 'courses':
                    response = await crosscheckService.bulk.uploadCourses(file);
                    break;
                case 'schools':
                    response = await crosscheckService.bulk.uploadSchools(file);
                    break;
                case 'cutoffs':
                    response = await crosscheckService.bulk.uploadCutoffs(file, admissionYearId);
                    break;
            }

            setResult(response);

            // Show toast based on result
            const successCount = response.created || response.upserted || 0;
            if (successCount > 0) {
                toast.success(`${successCount} ${entity} uploaded successfully`);
            }
            if (response.skipped > 0) {
                toast.warning(`${response.skipped} items were skipped`);
            }

            // Invalidate relevant queries
            queryClient.invalidateQueries({ queryKey: [entity] });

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
            setAdmissionYearId('');
            setResult(null);
            setError(null);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-white rounded-sm w-full max-w-lg mx-4 shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
                    <div className="flex items-center gap-2">
                        <span className="text-xl">{label.icon}</span>
                        <h2 className="text-[15px] font-semibold text-stone-900">{label.title}</h2>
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
                    <div className="bg-stone-50 border border-stone-200 rounded-sm p-3">
                        <div className="text-[11px] font-medium text-stone-500 uppercase tracking-wider mb-2">
                            Instructions
                        </div>
                        <ul className="text-[12px] text-stone-600 space-y-1 list-disc list-inside">
                            <li>Supported formats: CSV, Excel (.xlsx, .xls), JSON</li>
                            <li>First row must contain column headers</li>
                            <li>Download template below for correct format</li>
                            {entity === 'cutoffs' && (
                                <li>Select admission year first (can override year in file)</li>
                            )}
                        </ul>
                    </div>

                    {/* Admission Year (only for cutoffs) */}
                    {entity === 'cutoffs' && (
                        <div>
                            <label className="block text-[12px] font-medium text-stone-700 mb-1.5">
                                Admission Year <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={admissionYearId}
                                onChange={(e) => setAdmissionYearId(e.target.value)}
                                className="w-full h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
                                disabled={uploading}
                            >
                                <option value="">Select admission year...</option>
                                {years?.map((year) => (
                                    <option key={year.id} value={year.id}>
                                        {year.year} {year.isActive ? '(Active)' : ''}
                                    </option>
                                ))}
                            </select>
                            <p className="text-[11px] text-stone-400 mt-1">
                                If your file has an 'admissionYear' column, this selection will override it.
                            </p>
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
                    <button
                        onClick={handleDownloadTemplate}
                        className="inline-flex items-center gap-2 text-[12px] text-blue-600 hover:text-blue-700 transition-colors"
                    >
                        <Download size={12} />
                        Download template file
                    </button>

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
                                    <div className="text-[18px] font-semibold text-stone-900">
                                        {result.created || result.upserted || 0}
                                    </div>
                                    <div className="text-[10px] text-stone-500">
                                        {entity === 'cutoffs' ? 'Upserted' : 'Created'}
                                    </div>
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
                            {result.errors.length > 0 && (
                                <details className="mt-2">
                                    <summary className="text-[11px] text-stone-500 cursor-pointer">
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
                <div className="flex justify-end gap-2 px-5 py-4 border-t border-stone-200">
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
                                Upload
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}