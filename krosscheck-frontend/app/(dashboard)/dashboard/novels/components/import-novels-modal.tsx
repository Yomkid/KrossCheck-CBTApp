// components/import-novels-modal.tsx
'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Upload, Download, FileText } from 'lucide-react';

interface ImportNovelsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ImportNovelsModal({ isOpen, onClose, onSuccess }: ImportNovelsModalProps) {
  const [loading, setLoading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    
    // Parse CSV and create novels
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const csv = e.target?.result as string;
        // Parse CSV and create novels
        console.log('CSV content:', csv);
        // Implement CSV parsing logic here
        
        onSuccess();
        onClose();
      } catch (error) {
        console.error('Failed to import novels:', error);
      } finally {
        setLoading(false);
      }
    };
    
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const template = `title,author,description,genre,status,tags
The Lost Kingdom,Sarah Johnson,A fantasy adventure,fantasy,ongoing,"adventure,magic,royalty"
Echoes of Tomorrow,Marcus Chen,A sci-fi mystery,sci-fi,completed,"mystery,technology"`;
    
    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'novels-template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Import Novels</DialogTitle>
          <DialogDescription>
            Upload a CSV file to add multiple novels at once.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <Label htmlFor="csv-upload" className="cursor-pointer">
              <div className="space-y-2">
                <p className="font-semibold">Upload CSV File</p>
                <p className="text-sm text-gray-500">
                  Supported format: CSV with title, author, description, genre, status, tags
                </p>
                <Button type="button" variant="outline" className="mt-2">
                  <Upload className="h-4 w-4 mr-2" />
                  Choose File
                </Button>
              </div>
            </Label>
            <input
              id="csv-upload"
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          <div className="text-center">
            <Button variant="link" onClick={downloadTemplate}>
              <Download className="h-4 w-4 mr-2" />
              Download CSV Template
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}