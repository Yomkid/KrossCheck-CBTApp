// components/HeroBanner.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Clock, BarChart3, BookOpen, Users, Award } from 'lucide-react';

const HeroBanner = () => {
    const [currentCarouselIndex, setCurrentCarouselIndex] = useState(0);

    const carouselItems = [
        {
            icon: Check,
            color: "bg-green-500",
            text: "Latest Curriculum Covered"
        },
        {
            icon: Clock,
            color: "bg-orange-500",
            text: "Timed Practice Sessions"
        },
        {
            icon: BarChart3,
            color: "bg-red-500",
            text: "Performance Analytics"
        },
        {
            icon: BookOpen,
            color: "bg-purple-500",
            text: "Detailed Explanations"
        },
        {
            icon: Users,
            color: "bg-blue-500",
            text: "Community Support"
        },
        {
            icon: Award,
            color: "bg-yellow-500",
            text: "Certified Content"
        }
    ];

    // Auto-rotate carousel
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentCarouselIndex((prev) =>
                prev === carouselItems.length - 1 ? 0 : prev + 1
            );
        }, 3000);

        return () => clearInterval(interval);
    }, [carouselItems.length]);

    return (
        <div className="mb-1">
            <Card className="w-full bg-gradient-to-r from-blue-600 to-purple-700 border-0 shadow-lg">
                <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        {/* Left Content */}
                        <div className="flex-1 text-white">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-6 bg-yellow-400 rounded-full"></div>
                                <span className="text-sm font-medium text-blue-100">
                                    JAMB CBT + WAEC Past Questions
                                </span>
                            </div>

                            <h2 className="text-2xl md:text-3xl font-bold mb-3 leading-tight">
                                Over 60,000 Real Exam <br />Questions & Answers
                            </h2>

                           
                            <div className="flex flex-col sm:flex-row gap-3">
                                <Button className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-6 py-2">
                                    Activate Now
                                </Button>
                              
                            </div>
                        </div>

                        {/* Right Content - Carousel */}
                        <div className="flex-1 max-w-md w-full">
                            <div className="relative overflow-hidden bg-white/10 backdrop-blur-sm rounded-lg p-4 h-32">
                                <div className="h-full flex items-center">
                                    {carouselItems.map((item, index) => (
                                        <div
                                            key={index}
                                            className={`flex items-center gap-3 text-white transition-all duration-500 absolute w-full ${index === currentCarouselIndex
                                                    ? 'opacity-100 translate-x-0'
                                                    : 'opacity-0 translate-x-4'
                                                }`}
                                        >
                                            <div className={`w-10 h-10 ${item.color} rounded-full flex items-center justify-center flex-shrink-0`}>
                                                <item.icon className="h-5 w-5" />
                                            </div>
                                            <span className="text-sm font-medium">{item.text}</span>
                                        </div>
                                    ))}
                                </div>

                                {/* Carousel Indicator */}
                                <div className="flex justify-center gap-1 absolute bottom-3 left-0 right-0">
                                    {carouselItems.map((_, index) => (
                                        <button
                                            key={index}
                                            onClick={() => setCurrentCarouselIndex(index)}
                                            className={`w-2 h-2 rounded-full transition-all ${index === currentCarouselIndex ? 'bg-white' : 'bg-white/50'
                                                }`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default HeroBanner;