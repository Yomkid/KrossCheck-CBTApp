// components/simulator/SimulatorHero.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Play, Sparkles, TrendingUp, Award } from 'lucide-react';

interface SimulatorHeroProps {
  onStartNew: () => void;
  stats?: {
    totalSimulators: number;
    averageScore: number;
    recentImprovement?: number;
  };
}

export function SimulatorHero({ onStartNew, stats }: SimulatorHeroProps) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-gray-900 via-black to-red-900 shadow-xl">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.3'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      {/* Gradient Overlay for Image Side */}
      <div className="absolute right-0 top-0 bottom-0 w-1/2 hidden md:block">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-l from-transparent via-black/70 to-black" />
      </div>

      {/* Content */}
      <div className="relative px-5 py-6 md:py-7">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-6 items-center">
            {/* Left Side - Text Content */}
            <div className="space-y-3 md:space-y-4 relative z-10">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
                <Sparkles className="h-3.5 w-3.5 text-red-400" />
                <span className="text-xs font-medium text-white">
                  Practice Makes Perfect
                </span>
              </div>

              {/* Heading */}
              <div className="space-y-1">
                <h1 className="text-2xl md:text-3xl font-bold text-white">
                  Exam Simulators
                </h1>
                <p className="text-gray-300 text-sm max-w-md">
                  Master your exams with realistic practice sessions. Track progress, identify weaknesses, and achieve excellence.
                </p>
              </div>

              {/* Quick Stats */}
              {stats && (
                <div className="flex flex-wrap gap-3 md:gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 bg-white/10 backdrop-blur-sm rounded-lg flex items-center justify-center">
                      <Award className="h-4.5 w-4.5 text-red-400" />
                    </div>
                    <div>
                      <p className="text-xl font-bold text-white">{stats.totalSimulators}</p>
                      <p className="text-xs text-gray-300">Completed</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 bg-white/10 backdrop-blur-sm rounded-lg flex items-center justify-center">
                      <TrendingUp className="h-4.5 w-4.5 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-xl font-bold text-white">{stats.averageScore.toFixed(0)}%</p>
                      <p className="text-xs text-gray-300">Avg Score</p>
                    </div>
                  </div>
                </div>
              )}

              {/* CTA Button */}
              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  onClick={onStartNew}
                  size="lg"
                  className="bg-red-600 hover:bg-red-700 text-white shadow-lg hover:shadow-red-500/25 transition-all duration-200 border border-red-500/30"
                >
                  <Play className="h-4.5 w-4.5 mr-2" />
                  Start New Simulator
                </Button>
                
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/30 text-white hover:bg-white/10 hover:text-white backdrop-blur-sm"
                >
                  View All Sectors
                </Button>
              </div>
            </div>

            {/* Right Side - Floating Stats Card */}
            <div className="hidden md:block relative z-10">
              <div className="flex items-center justify-center">
                {stats?.recentImprovement !== undefined && stats.recentImprovement !== 0 && (
                  <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 shadow-xl">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        stats.recentImprovement > 0 ? 'bg-emerald-900/30' : 'bg-red-900/30'
                      } border ${stats.recentImprovement > 0 ? 'border-emerald-500/20' : 'border-red-500/20'}`}>
                        <TrendingUp className={`h-5 w-5 ${
                          stats.recentImprovement > 0 ? 'text-emerald-400' : 'text-red-400'
                        }`} />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Recent Trend</p>
                        <p className={`text-lg font-bold ${
                          stats.recentImprovement > 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}>
                          {stats.recentImprovement > 0 ? '+' : ''}{stats.recentImprovement.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-red-500/20 to-transparent" />
    </div>
  );
}