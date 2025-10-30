// components/MiniHeroBanner.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const MiniHeroBanner = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    "Over 60,000 Real Exam Questions & Answers",
    "JAMB CBT Computer Based Test Practice", 
    "WAEC SSCE Complete Subject Coverage",
    "24/7 Access Learn Anytime, Anywhere"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
    }, 3000);
    return () => clearInterval(interval);
  }, [slides.length]);

  return (
    <Card className="w-full bg-gradient-to-r from-blue-600 to-purple-700 border-0 shadow-lg">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          {/* Left side - Branding */}
          <div className="flex items-center gap-2">
            <div className="w-1 h-4 bg-yellow-400 rounded-full"></div>
            <span className="text-xs font-medium text-white">
              JAMB + WAEC
            </span>
          </div>

          {/* Middle - Sliding Text */}
          <div className="flex-1 mx-4">
            <div className="relative h-6 overflow-hidden">
              {slides.map((slide, index) => (
                <div
                  key={index}
                  className={`absolute top-0 left-0 w-full text-center transition-all duration-500 ${
                    index === currentSlide
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 -translate-y-4'
                  }`}
                >
                  <span className="text-sm font-medium text-white">
                    {slide}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right side - CTA */}
          <Button className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-4 py-1 text-xs rounded-md">
            Activate
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default MiniHeroBanner;