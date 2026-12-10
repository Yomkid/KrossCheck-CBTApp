// components/services/ServiceIcon.tsx
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { servicesService } from '@/lib/services/services.service';
import type { ServiceIconConfig } from '@/lib/types/services';
import { cn } from '@/lib/utils';

interface ServiceIconProps {
  serviceCode: string;
  imageUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showBackground?: boolean;
}

const sizeMap = {
  sm: { container: 'w-8 h-8', icon: 'w-4 h-4', image: 32 },
  md: { container: 'w-12 h-12', icon: 'w-6 h-6', image: 48 },
  lg: { container: 'w-16 h-16', icon: 'w-8 h-8', image: 64 },
  xl: { container: 'w-24 h-24', icon: 'w-12 h-12', image: 96 },
};

export function ServiceIcon({
  serviceCode,
  imageUrl,
  size = 'md',
  className,
  showBackground = true,
}: ServiceIconProps) {
  const [imageError, setImageError] = useState(false);
  const config: ServiceIconConfig = servicesService.getServiceIconConfig(serviceCode, imageUrl);
  const Icon = config.icon;
  const sizes = sizeMap[size];

  // If we have an image and it hasn't errored, show the image
  const shouldShowImage = config.image && !imageError;

  return (
    <div
      className={cn(
        'flex items-center justify-center flex-shrink-0 rounded-xl',
        sizes.container,
        showBackground && 'bg-gray-100',
        className
      )}
    >
      {shouldShowImage ? (
        <Image
          src={config.image!}
          alt={serviceCode}
          width={sizes.image}
          height={sizes.image}
          className="object-contain p-1"
          onError={() => setImageError(true)}
        />
      ) : (
        <Icon className={cn(sizes.icon, config.color)} />
      )}
    </div>
  );
}