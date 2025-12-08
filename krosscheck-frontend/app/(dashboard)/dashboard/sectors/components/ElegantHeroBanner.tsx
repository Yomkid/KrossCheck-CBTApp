import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const ElegantHeroBanner = () => {
    const [currentSlide, setCurrentSlide] = useState(0);

    const slides = [
        {
            title: "JAMB CBT + WAEC Past Questions",
            subtitle: "Over 60,000 Real Exam Questions & Answers"
        },
        {
            title: "JAMB CBT Practice Platform",
            subtitle: "Simulate real exam conditions with our CBT platform"
        },
        {
            title: "WAEC SSCE Complete Coverage",
            subtitle: "All subjects covered with updated syllabus"
        },
        {
            title: "Learn Anytime, Anywhere",
            subtitle: "Mobile-friendly platform accessible 24/7 on all devices"
        }
    ];

    const nextSlide = () => {
        setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
    };

    // Auto-rotate slides every 5 seconds
    useEffect(() => {
        const interval = setInterval(nextSlide, 5000);
        return () => clearInterval(interval);
    }, [currentSlide]);

    return (
        <Card className="w-full sm:px-6 mx-auto bg-gradient-to-br from-gray-900 via-gray-800 to-purple-900 border-0 shadow-2xl overflow-hidden">
            <CardContent className="p-8 relative">
                {/* Decorative circle */}
                <div className="absolute right-8 top-1/2 -translate-y-1/2 w-32 h-32 bg-purple-500/20 rounded-full flex items-center justify-center">
                    <div className="w-20 h-20 bg-purple-500/30 rounded-full flex items-center justify-center">
                        <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                </div>

                <div className="relative z-10 max-w-xl">
                    {/* Carousel Content */}
                    <div className="relative h-28 mb-6 overflow-hidden">
                        {slides.map((slide, index) => (
                            <div
                                key={index}
                                className={`absolute top-0 left-0 w-full transition-all duration-700 ease-in-out ${
                                    index === currentSlide
                                        ? 'opacity-100 translate-x-0'
                                        : index < currentSlide
                                        ? 'opacity-0 -translate-x-full'
                                        : 'opacity-0 translate-x-full'
                                }`}
                            >
                                <h1 className="text-2xl md:text-3xl font-bold text-white mb-2 leading-tight">
                                    {slide.title}
                                </h1>
                                <p className="text-base md:text-lg text-gray-300">
                                    {slide.subtitle}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* CTA Button */}
                    <Button className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-8 py-6 text-base rounded-full shadow-lg hover:shadow-xl transition-all">
                        Subscribe
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

export default ElegantHeroBanner;