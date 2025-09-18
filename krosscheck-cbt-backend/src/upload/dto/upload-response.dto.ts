export class UploadResponseDto {
  success: number; // EditorJS expects this
  file: {
    url: string;
  };

  constructor(url: string) {
    this.success = 1;
    this.file = { url };
  }
}
