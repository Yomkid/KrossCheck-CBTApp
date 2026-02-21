import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { ArrowLeft, Crown } from 'lucide-react';
import { Sector } from '@/types/sector';

const SectorHero = ({
  sector,
  hasSubscription,
  onSubscribe
}: {
  sector: Sector;
  hasSubscription: boolean;
  onSubscribe: () => void;
}) => {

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

  return (
    <Card className="w-full mx-auto border-0 shadow-2xl overflow-hidden relative bg-gradient-to-br from-gray-900 via-gray-800 to-rose-900">
      <CardContent className="relative p-5 sm:p-6">

        {/* Sector Image (Responsive & Always Visible) */}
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

        <div className="relative z-10 max-w-xl pr-24 sm:pr-32 md:pr-40 lg:pr-48">

          {/* Back link */}
          <Link
            href="/dashboard/simulator/new"
            className="text-white/80 hover:text-white flex items-center gap-1 text-sm mb-3"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sectors
          </Link>

          {/* Title */}
          <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight mb-2">
            {sector.name} Simulator
          </h1>

          {/* Subtitle */}
          <p className="text-gray-300 text-base md:text-lg mb-4">
            {sector.description || `Practice real ${sector.code} CBT exams`}
          </p>

          {/* Badges */}
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <Badge className="bg-white/20 text-white border-0">
              {sector.examCount || 'Multiple'} Exams
            </Badge>

            {sector.isPremium && (
              <Badge className="bg-yellow-500 text-white border-0">
                <Crown className="h-3 w-3 mr-1" />
                Premium
              </Badge>
            )}

            <Badge variant="outline" className="text-white border-white/50">
              {sector.code}
            </Badge>
          </div>

          {/* CTA */}
          {sector.isPremium && !hasSubscription ? (
            <Button
              onClick={onSubscribe}
              className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-7 py-5 rounded-full shadow-lg"
            >
              <Crown className="h-5 w-5 mr-2" />
              Subscribe to Access
            </Button>
          ) : (
            <Badge className="bg-green-500 text-white px-4 py-2">
              ✓ {sector.isPremium ? 'Subscribed' : 'Free Access'}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default SectorHero;
