'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import {
  ArrowLeft,
  Crown,
  Info,
  CheckCircle2,
} from 'lucide-react';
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
  onSubscribe,
}: {
  sector: Sector;
  hasSubscription: boolean;
  onSubscribe: () => void;
}) => {
  const [showFullAbout, setShowFullAbout] = useState(false);

  /* ─────────────────────────────────────────────
     Sector image
  ───────────────────────────────────────────── */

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

  /* ─────────────────────────────────────────────
     Description
  ───────────────────────────────────────────── */

  const description = sector.description?.trim() || '';

  const previewLength = 95;

  const isDescriptionLong =
    description.length > previewLength;

  const descriptionPreview = isDescriptionLong
    ? description
        .substring(0, previewLength)
        .trim()
    : description;

  return (
    <Card
      className="
        relative
        w-full
        mx-auto
        border-0
        overflow-hidden
        shadow-xl
        sm:shadow-2xl
        bg-gradient-to-br
        from-gray-900
        via-gray-800
        to-rose-900
      "
    >
      {/* Background decoration */}
      <div
        className="
          pointer-events-none
          absolute
          -right-16
          -top-16
          h-48
          w-48
          rounded-full
          bg-white/5
          blur-3xl
        "
      />

      <div
        className="
          pointer-events-none
          absolute
          -left-20
          -bottom-24
          h-56
          w-56
          rounded-full
          bg-rose-500/10
          blur-3xl
        "
      />

      <CardContent
        className="
          relative
          p-4
          sm:p-6
          md:p-7
          min-h-0
          sm:min-h-[220px]
          md:min-h-[240px]
        "
      >
        {/* ─────────────────────────────────────────
            Main content
        ───────────────────────────────────────── */}

        <div
          className="
            relative
            z-10
            w-full
            sm:max-w-[calc(100%-7.5rem)]
            md:max-w-[calc(100%-10rem)]
            lg:max-w-[calc(100%-12rem)]
          "
        >
          {/* Back link */}

          <Link
            href="/dashboard/simulator/new"
            className="
              inline-flex
              items-center
              gap-1.5
              text-xs
              sm:text-sm
              text-white/70
              hover:text-white
              transition-colors
              mb-4
            "
          >
            <ArrowLeft className="h-4 w-4" />

            Back to Sectors
          </Link>

          {/* ─────────────────────────────────────
              Mobile sector image
          ───────────────────────────────────── */}

          <div
            className="
              sm:hidden
              mb-4
              w-16
              h-16
              rounded-xl
              bg-white/10
              border
              border-white/10
              backdrop-blur-sm
              overflow-hidden
              flex
              items-center
              justify-center
            "
          >
            <img
              src={getSectorImageUrl()}
              alt={sector.name}
              className="
                w-full
                h-full
                object-contain
                p-2
              "
            />
          </div>

          {/* ─────────────────────────────────────
              Title
          ───────────────────────────────────── */}

          <h1
            className="
              text-lg
              sm:text-2xl
              md:text-[28px]
              font-bold
              text-white
              leading-snug
              sm:leading-tight
              tracking-tight
              mb-2
            "
          >
            {sector.name} Simulator
          </h1>

          {/* ─────────────────────────────────────
              Description
          ───────────────────────────────────── */}

          <div className="mb-4">
            {description ? (
              <div
                className="
                  text-sm
                  sm:text-base
                  text-gray-300
                  leading-relaxed
                  max-w-2xl
                "
              >
                {isDescriptionLong ? (
                  <div>
                    <span>
                      {descriptionPreview}
                    </span>

                    <span>...</span>

                    <Dialog
                      open={showFullAbout}
                      onOpenChange={setShowFullAbout}
                    >
                      <DialogTrigger asChild>
                        <button
                          type="button"
                          className="
                            inline-flex
                            items-center
                            gap-1
                            ml-1.5
                            text-xs
                            sm:text-sm
                            font-medium
                            text-white/80
                            hover:text-white
                            underline
                            underline-offset-2
                            transition-colors
                          "
                        >
                          <Info className="h-3.5 w-3.5" />

                          Learn more
                        </button>
                      </DialogTrigger>

                      <DialogContent
                        className="
                          w-[calc(100%-2rem)]
                          sm:max-w-[520px]
                          md:max-w-[620px]
                          bg-gray-900
                          text-white
                          border-gray-700
                        "
                      >
                        <DialogHeader>
                          <DialogTitle
                            className="
                              text-white
                              text-lg
                              sm:text-xl
                              pr-6
                            "
                          >
                            About {sector.name}
                          </DialogTitle>
                        </DialogHeader>

                        <div
                          className="
                            mt-2
                            max-h-[65vh]
                            overflow-y-auto
                            pr-2
                          "
                        >
                          <p
                            className="
                              text-sm
                              sm:text-base
                              text-gray-300
                              leading-relaxed
                              whitespace-pre-wrap
                            "
                          >
                            {description}
                          </p>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                ) : (
                  <p>{description}</p>
                )}
              </div>
            ) : (
              <p
                className="
                  text-sm
                  sm:text-base
                  text-gray-300
                  leading-relaxed
                "
              >
                Practice real {sector.code} CBT
                exams and prepare with realistic
                simulator sessions.
              </p>
            )}
          </div>

          {/* ─────────────────────────────────────
              Badges
          ───────────────────────────────────── */}

          <div
            className="
              flex
              flex-wrap
              items-center
              gap-2
              mb-4
            "
          >
            <Badge
              className="
                bg-white/15
                hover:bg-white/15
                text-white
                border
                border-white/10
                text-[11px]
                sm:text-xs
                px-2.5
                py-1
              "
            >
              {sector.examCount || 'Multiple'} Exams
            </Badge>

            {sector.isPremium && (
              <Badge
                className="
                  bg-yellow-500
                  hover:bg-yellow-500
                  text-white
                  border-0
                  text-[11px]
                  sm:text-xs
                  px-2.5
                  py-1
                "
              >
                <Crown className="h-3 w-3 mr-1" />

                Premium
              </Badge>
            )}

            <Badge
              variant="outline"
              className="
                border-white/30
                text-white
                text-[11px]
                sm:text-xs
                px-2.5
                py-1
              "
            >
              {sector.code}
            </Badge>
          </div>

          {/* ─────────────────────────────────────
              CTA / Subscription state
          ───────────────────────────────────── */}

          {sector.isPremium &&
          !hasSubscription ? (
            <Button
              onClick={onSubscribe}
              className="
                h-10
                sm:h-11
                rounded-full
                bg-white
                hover:bg-gray-100
                text-gray-900
                font-semibold
                text-sm
                px-5
                sm:px-6
                shadow-lg
              "
            >
              <Crown className="h-4 w-4 mr-2" />

              Subscribe to Access
            </Button>
          ) : (
            <div
              className="
                inline-flex
                items-center
                gap-1.5
                rounded-full
                bg-emerald-500
                text-white
                text-xs
                sm:text-sm
                font-semibold
                px-3
                sm:px-4
                py-2
                shadow-sm
              "
            >
              <CheckCircle2 className="h-4 w-4" />

              {sector.isPremium
                ? 'Subscribed'
                : 'Free Access'}
            </div>
          )}
        </div>

        {/* ─────────────────────────────────────────
            Tablet / Desktop sector image
        ───────────────────────────────────────── */}

        <div
          className="
            hidden
            sm:flex

            absolute
            right-5
            top-5

            w-24
            h-24

            md:w-32
            md:h-32

            lg:w-40
            lg:h-40

            items-center
            justify-center

            rounded-2xl

            bg-white/5
            border
            border-white/10

            backdrop-blur-sm

            overflow-hidden
          "
        >
          <img
            src={getSectorImageUrl()}
            alt={sector.name}
            className="
              w-full
              h-full
              object-contain
              p-3
              md:p-4
            "
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default SectorHero;