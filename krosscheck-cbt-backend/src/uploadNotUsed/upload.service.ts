import { Injectable } from '@nestjs/common';
import { Express } from 'express';
import { UPLOAD_DIR } from './upload.constants';
import { join } from 'path';
import { promises as fs } from 'fs';

@Injectable()
export class UploadService {
  async saveFile(file: Express.Multer.File): Promise<string> {
    // Make sure uploads dir exists
    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    // Return public URL (assuming static serving)
    return `/uploads/${file.filename}`;
  }
}
