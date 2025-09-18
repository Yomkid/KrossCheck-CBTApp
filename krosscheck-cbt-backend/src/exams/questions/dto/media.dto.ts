import { IsString, IsIn } from 'class-validator';

export class MediaDto {
  @IsString()
  @IsIn(['image', 'audio', 'video'])
  type: 'image' | 'audio' | 'video';

  @IsString()
  url: string; // relative or absolute path
}