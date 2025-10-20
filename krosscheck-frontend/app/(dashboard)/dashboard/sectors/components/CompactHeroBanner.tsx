// components/CompactHeroBanner.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const CompactHeroBanner = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: "Over 60,000",
      subtitle: "Real Exam Questions & Answers",
      description: "Largest collection of past questions with detailed solutions"
    },
    {
      title: "JAMB CBT",
      subtitle: "Computer Based Test Practice",
      description: "Simulate real exam conditions with our CBT platform"
    },
    {
      title: "WAEC SSCE",
      subtitle: "Complete Subject Coverage",
      description: "All subjects covered with updated syllabus"
    },
    {
      title: "24/7 Access",
      subtitle: "Learn Anytime, Anywhere",
      description: "Mobile-friendly platform accessible on all devices"
    }
  ];

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  // Auto-rotate slides
  useEffect(() => {
    const interval = setInterval(nextSlide, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card className="w-full bg-gradient-to-r from-blue-600 to-purple-700 border-0 shadow-lg">
      <CardContent className="p-4">
        <div className="flex flex-col items-center text-center">
          {/* Badge */}
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-4 bg-yellow-400 rounded-full"></div>
            <span className="text-xs font-medium text-blue-100 bg-white/10 px-2 py-1 rounded-full">
              JAMB CBT + WAEC Past Questions
            </span>
          </div>

          {/* Slides Container - Compact */}
          <div className="relative h-20 mb-4 w-full max-w-2xl">
            {slides.map((slide, index) => (
              <div
                key={index}
                className={`absolute top-0 left-0 w-full transition-all duration-500 ease-in-out ${
                  index === currentSlide
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 -translate-y-4'
                }`}
              >
                <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">
                  {slide.title}
                </h1>
                <h2 className="text-lg md:text-xl font-semibold text-blue-100 mb-1">
                  {slide.subtitle}
                </h2>
                <p className="text-sm text-blue-100 opacity-90">
                  {slide.description}
                </p>
              </div>
            ))}
          </div>

          {/* Compact Controls */}
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={prevSlide}
              className="p-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <ChevronLeft className="h-4 w-4 text-white" />
            </button>
            
            <div className="flex gap-1">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentSlide ? 'bg-white' : 'bg-white/30'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={nextSlide}
              className="p-1 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <ChevronRight className="h-4 w-4 text-white" />
            </button>
          </div>

          {/* Single CTA Button */}
          <Button className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-6 py-2 text-sm rounded-lg">
            Activate Now
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default CompactHeroBanner;