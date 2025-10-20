// components/EnhancedHeroBanner.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Play, BookOpen, Users, Award, Star, CheckCircle } from 'lucide-react';

const EnhancedHeroBanner = () => {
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

  const features = [
    { icon: CheckCircle, text: "Updated Curriculum", color: "text-green-400" },
    { icon: BookOpen, text: "Detailed Solutions", color: "text-blue-400" },
    { icon: Users, text: "Expert Tutors", color: "text-purple-400" },
    { icon: Award, text: "Performance Tracking", color: "text-yellow-400" },
    { icon: Star, text: "Quality Content", color: "text-orange-400" },
    { icon: Play, text: "Video Explanations", color: "text-red-400" }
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
    <Card className="w-full bg-gradient-to-r from-blue-600 via-purple-600 to-blue-700 border-0 shadow-xl">
      <CardContent className="p-6">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
          {/* Left Content - Text Slides */}
          <div className="flex-1 text-white">
            {/* Badge */}
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-6 bg-yellow-400 rounded-full"></div>
              <span className="text-sm font-medium text-blue-100 bg-white/10 px-3 py-1 rounded-full">
                JAMB CBT + WAEC Past Questions
              </span>
            </div>

            {/* Slides Container */}
            <div className="relative h-48 mb-6">
              {slides.map((slide, index) => (
                <div
                  key={index}
                  className={`absolute top-0 left-0 w-full transition-all duration-500 ease-in-out ${
                    index === currentSlide
                      ? 'opacity-100 translate-x-0'
                      : index < currentSlide
                      ? 'opacity-0 -translate-x-8'
                      : 'opacity-0 translate-x-8'
                  }`}
                >
                  <h1 className="text-4xl lg:text-5xl font-bold mb-2 leading-tight">
                    {slide.title}
                  </h1>
                  <h2 className="text-2xl lg:text-3xl font-semibold mb-3 text-blue-100">
                    {slide.subtitle}
                  </h2>
                  <p className="text-lg text-blue-100 opacity-90 max-w-md">
                    {slide.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Slide Controls */}
            <div className="flex items-center gap-4 mb-6">
              <button
                onClick={prevSlide}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              
              <div className="flex gap-1">
                {slides.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentSlide(index)}
                    className={`w-3 h-3 rounded-full transition-all ${
                      index === currentSlide ? 'bg-white' : 'bg-white/30'
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={nextSlide}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-8 py-3 text-lg rounded-lg shadow-lg">
                Activate Now
              </Button>
              <Button variant="outline" className="border-white text-white hover:bg-white/10 font-semibold px-8 py-3 text-lg rounded-lg">
                Free Demo
              </Button>
            </div>
          </div>

          {/* Right Content - Features Grid */}
          <div className="flex-1 max-w-lg w-full">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center hover:bg-white/15 transition-all duration-300 hover:scale-105"
                >
                  <div className={`${feature.color} mb-2 flex justify-center`}>
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <span className="text-white text-sm font-medium leading-tight">
                    {feature.text}
                  </span>
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="mt-6 grid grid-cols-3 gap-4 text-center">
              <div className="bg-white/5 rounded-lg p-3">
                <div className="text-2xl font-bold text-white">98%</div>
                <div className="text-xs text-blue-100">Success Rate</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="text-2xl font-bold text-white">10K+</div>
                <div className="text-xs text-blue-100">Students</div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="text-2xl font-bold text-white">24/7</div>
                <div className="text-xs text-blue-100">Support</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EnhancedHeroBanner;