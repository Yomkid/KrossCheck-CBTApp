import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { ArrowLeft, Crown, Info } from 'lucide-react';
import { Sector } from '@/types/sector';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useState } from 'react';

const SectorHero = ({
  sector,
  hasSubscription,
  onSubscribe
}: {
  sector: Sector;
  hasSubscription: boolean;
  onSubscribe: () => void;
}) => {
  const [showFullAbout, setShowFullAbout] = useState(false);

  const getSectorImageUrl = () => {
    if (!sector.imageUrl) {
      return sector.isPremium
        ? '/images/sectors/premium-hero.jpg'
        : '/images/sectors/general-hero.jpg';
    }

    if (sector.imageUrl.startsWith('http')) {
      return sector.imageUrl;
    }

    return `${process.env.NEXT_PUBLIC_API_URL}${
      sector.imageUrl.startsWith('/') ? '' : '/'
    }${sector.imageUrl}`;
  };

  // Check if description is long
  const isDescriptionLong = sector.description && sector.description.length > 100;

  return (
    <Card className="w-full mx-auto border-0 shadow-2xl overflow-hidden relative bg-gradient-to-br from-gray-900 via-gray-800 to-rose-900">
      <CardContent className="relative p-5 sm:p-6 min-h-[200px] sm:min-h-[220px] md:min-h-[240px]">
        {/* Sector Image (Fixed at top right) */}
        <div
          className="
            absolute
            right-4 top-4
            w-20 h-20
            sm:w-24 sm:h-24
            md:w-32 md:h-32
            lg:w-40 lg:h-40
            rounded-xl
            bg-white/5
            backdrop-blur-sm
            overflow-hidden
          "
        >
          <img
            src={getSectorImageUrl()}
            alt={sector.name}
            className="w-full h-full object-contain p-2"
          />
        </div>

        <div className="relative z-10 max-w-[calc(100%-6rem)] sm:max-w-[calc(100%-7rem)] md:max-w-[calc(100%-9rem)] lg:max-w-[calc(100%-11rem)]">
          {/* Back link */}
          <Link
            href="/dashboard/simulator/new"
            className="text-white/80 hover:text-white flex items-center gap-1 text-sm mb-2 sm:mb-3"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sectors
          </Link>

          {/* Title */}
          <h1 className="text-xl sm:text-2xl md:text-2xl font-bold text-white leading-tight mb-1 sm:mb-2">
            {sector.name} Simulator
          </h1>

          {/* About Section with Inline Learn More */}
          <div className="mb-2 sm:mb-3">
            {sector.description ? (
              <div className="text-gray-300 text-sm sm:text-base md:text-base">
                {isDescriptionLong ? (
                  <div className="inline">
                    <span>{sector.description.substring(0, 150).trim()}</span>
                    <span>...</span>
                    <Dialog open={showFullAbout} onOpenChange={setShowFullAbout}>
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-white/70 hover:text-white p-0 h-auto inline-flex items-center ml-1"
                        >
                          <Info className="h-4 w-4" />
                          <span className="ml-0.5 text-xs sm:text-sm">Learn more</span>
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[425px] md:max-w-[600px] bg-gray-900 text-white border-gray-700">
                        <DialogHeader>
                          <DialogTitle className="text-white text-xl">
                            About {sector.name}
                          </DialogTitle>
                        </DialogHeader>
                        <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2">
                          <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">
                            {sector.description}
                          </p>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                ) : (
                  <p>{sector.description}</p>
                )}
              </div>
            ) : (
              <p className="text-gray-300 text-sm sm:text-base md:text-lg">
                Practice real {sector.code} CBT exams
              </p>
            )}
          </div>

          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
            <Badge className="bg-white/20 text-white border-0 text-xs sm:text-sm">
              {sector.examCount || 'Multiple'} Exams
            </Badge>

            {sector.isPremium && (
              <Badge className="bg-yellow-500 text-white border-0 text-xs sm:text-sm">
                <Crown className="h-3 w-3 mr-1" />
                Premium
              </Badge>
            )}

            <Badge variant="outline" className="text-white border-white/50 text-xs sm:text-sm">
              {sector.code}
            </Badge>
          </div>

          {/* CTA */}
          {sector.isPremium && !hasSubscription ? (
            <Button
              onClick={onSubscribe}
              className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-5 sm:px-7 py-3 sm:py-5 rounded-full shadow-lg text-sm sm:text-base"
            >
              <Crown className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
              Subscribe to Access
            </Button>
          ) : (
            <Badge className="bg-green-500 text-white px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm">
              ✓ {sector.isPremium ? 'Subscribed' : 'Free Access'}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default SectorHero;