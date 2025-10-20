// src/uploads/utils/file-utils.ts

/**
 * Utility functions for file handling and URL resolution
 */

/**
 * Resolve absolute file URL for frontend display
 */
export function resolveFileUrl(path: string): string {
  if (!path) return '';

  // If it's already an absolute URL, return as-is
  if (path.startsWith('http')) return path;

  const baseURL = process.env.BACKEND_URL || 'http://localhost:5000';
  const cleanBase = baseURL.replace(/\/+$/, '');

  // If it starts with a known directory, use it as-is
  if (path.startsWith('/uploads/') || path.startsWith('/files/')) {
    return `${cleanBase}${path}`;
  }

  // For any other relative paths, default to /uploads
  return `${cleanBase}/uploads/${path.replace(/^\/+/, '')}`;
}

/**
 * Extract filename from path or URL
 */
export function getFilenameFromPath(path: string): string {
  if (!path) return '';
  return path.split('/').pop() || '';
}

/**
 * Check if a string is a valid URL
 */
export function isValidUrl(string: string): boolean {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Generate a secure filename with timestamp
 */
export function generateSecureFilename(originalName: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  const extension = originalName.split('.').pop() || '';
  const nameWithoutExtension = originalName.replace(/\.[^/.]+$/, "");
  
  // Remove special characters and spaces
  const cleanName = nameWithoutExtension
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return `${timestamp}-${random}-${cleanName}.${extension}`;
}