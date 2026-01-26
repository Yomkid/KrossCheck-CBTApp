'use client';

import React, { act, useEffect, useState } from 'react';
import { Plus, Building2, Search, Filter, Book, BookOpen, FileText, FolderOpen, Play, BookCheckIcon, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Sector } from '../../../types/sector';
import { getSectors, removeSector } from '@/lib/services/sectors';
import { SectorCard } from './sectors/components/SectorCard';
import { SectorForm } from './sectors/components/SectorForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import ElegantHeroBanner from './sectors/components/ElegantHeroBanner';
import { WalletBalanceCard, WalletBalanceCompact } from '@/components/wallet/WalletBalance';
import { AgentHomeCTA } from '@/components/agent/AgentHomeCTA';
import Link from 'next/link';

export default function SectorsPage() {
  const { user, org: activeOrg, role, memberships } = useAuth();
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSector, setEditingSector] = useState<Sector | null>(null);

  const isSystemUser = role?.isSystem;

  const fetchSectors = async () => {
    setLoading(true);
    try {
      const data = await getSectors();
      setSectors(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscriptionChange = () => {
    fetchSectors();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this sector? This action cannot be undone.')) return;
    try {
      await removeSector(id);
      setSectors(sectors.filter((s) => s.id !== id));
    } catch (error) {
      console.error('Failed to delete sector:', error);
    }
  };

  const handleEdit = (sector: Sector) => {
    setEditingSector(sector);
    setIsFormOpen(true);
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingSector(null);
  };

  const handleFormSuccess = () => {
    fetchSectors();
    handleFormClose();
  };

  // Filter sectors based on search term
  const filteredSectors = sectors.filter(sector =>
    sector.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sector.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    fetchSectors();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="w-full px-4 py-4">
          <div className="animate-pulse">
            {/* Hero Banner Skeleton */}
            <div className="h-24 bg-gray-200 rounded-xl mb-4"></div>

            {/* Quick Actions Skeleton */}
            <div className="flex gap-2 mb-6">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-10 bg-gray-200 rounded-lg flex-1"></div>
              ))}
            </div>

            {/* Cards Skeleton */}
            <div className="grid grid-cols-1 gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg shadow p-4 h-28">
                  <div className="flex gap-3">
                    <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-full"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Full-width container */}
      <div className="w-full">
        <div className="px-4 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-slate-800">Hi, {user?.firstName}!</h1>
          {/* <p className="text-slate-600 mt-2">Here's what's happening with your exams today.</p>
          <p>Role: {role?.name}</p> */}
          <Link href={'/dashboard/wallet'}>
            <WalletBalanceCompact
              hideBalanceInitially={true}
              showRefresh={false}
            />
          </Link>

          {/* <WalletBalanceCard
            hideBalanceInitially={false}
            autoRefresh={30000} // Auto-refresh every 30 seconds
          /> */}
        </div>

        {/* Hero Banner - full width with mobile padding */}
        <div className="px-4 pt-4">
          <ElegantHeroBanner />
        </div>

        {/* Main Content Area */}
        <div className="px-4 py-4">

          {/* Add Sector Button - Mobile Optimized */}
          {/* {isSystemUser && (
            <div className="mb-4">
              <Button
                onClick={() => setIsFormOpen(true)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2 py-3 text-base font-medium"
                size="lg"
              >
                <Plus className="h-5 w-5" />
                Add New Sector
              </Button>
            </div>
          )} */}

          {/* Quick Actions - Mobile Optimized */}
          {/* <Card className="w-full mb-4 border-0 shadow-sm">
            <CardContent className="p-3">
              <div className="flex gap-1 overflow-x-auto hide-scrollbar">
                <Button variant="ghost" className="flex items-center gap-2 bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2">
                  <BookOpen className="h-4 w-4" />
                  Exams
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-green-50 text-green-600 hover:bg-green-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2">
                  <FileText className="h-4 w-4" />
                  Past Questions
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-purple-50 text-purple-600 hover:bg-purple-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2">
                  <Play className="h-4 w-4" />
                  Tutorial Videos
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-orange-50 text-orange-600 hover:bg-orange-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2">
                  <FolderOpen className="h-4 w-4" />
                  Project Materials
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2">
                  <Book className="h-4 w-4" />
                  Novels
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-teal-50 text-teal-600 hover:bg-teal-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2">
                  <Search className="h-4 w-4" />
                  Research Papers
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-gray-50 text-gray-600 hover:bg-gray-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2">
                  <BookCheckIcon className="h-4 w-4" />
                  Notes
                </Button>

              </div>
            </CardContent>
          </Card> */}

          <Card className="w-full mb-4 border-0 shadow-sm">
            <CardContent className="p-3">
              <div className="flex gap-1 overflow-x-auto hide-scrollbar">
                {/* Buy JAMB Pin Button with Badge */}
                <Link href="/dashboard/services">
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2 bg-gradient-to-r from-red-50 to-orange-50 text-red-600 hover:bg-gradient-to-r hover:from-red-100 hover:to-orange-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2 relative cursor-pointer group"
                  >
                    {/* Badge Indicator */}
                    <span className="absolute -top-1 -right-1 flex h-3 w-3 zoom-out-150">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>

                    {/* JAMB Icon */}
                    <div className="h-4 w-4 relative">
                      <img
                        src="/assets/img/services/jamb.png"
                        alt="JAMB"
                        className="h-full w-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                          ((e.target as HTMLElement).nextSibling as HTMLElement).style.display = 'block';
                        }}
                      />
                      {/* Fallback if image doesn't load */}
                      <div className="h-4 w-4 bg-red-600 text-white text-[10px] font-bold flex items-center justify-center rounded hidden">
                        JAMB
                      </div>
                    </div>

                    Buy JAMB Pin
                  </Button>
                </Link>

                <Link href="/dashboard/sectors">
                  <Button variant="ghost" className="flex items-center gap-2 bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2 cursor-pointer">
                    <BookOpen className="h-4 w-4" />
                    Exams
                  </Button>
                </Link>
                <Button variant="ghost" className="flex items-center gap-2 bg-green-50 text-green-600 hover:bg-green-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2 cursor-pointer">
                  <FileText className="h-4 w-4" />
                  Past Questions
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-purple-50 text-purple-600 hover:bg-purple-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2 cursor-pointer">
                  <Play className="h-4 w-4" />
                  Tutorial Videos
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-orange-50 text-orange-600 hover:bg-orange-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2 cursor-pointer">
                  <FolderOpen className="h-4 w-4" />
                  Project Materials
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2 cursor-pointer">
                  <Book className="h-4 w-4" />
                  Novels
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-teal-50 text-teal-600 hover:bg-teal-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2 cursor-pointer">
                  <Search className="h-4 w-4" />
                  Research Papers
                </Button>
                <Button variant="ghost" className="flex items-center gap-2 bg-gray-50 text-gray-600 hover:bg-gray-100 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 py-2 cursor-pointer">
                  <BookCheckIcon className="h-4 w-4" />
                  Notes
                </Button>
              </div>
            </CardContent>
          </Card>
          <AgentHomeCTA />

          {/* Sectors Grid - Mobile Optimized */}
          {/* Sectors Grid - Responsive */}
          {filteredSectors.length === 0 ? (
            <Card className="w-full border-0 shadow-sm">
              <CardContent className="p-6 text-center">
                <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-gray-900 mb-2">
                  {searchTerm ? 'No sectors found' : 'No sectors yet'}
                </h3>
                <p className="text-gray-600 mb-4 text-sm">
                  {searchTerm
                    ? 'Try adjusting your search terms to find what you\'re looking for.'
                    : 'Get started by creating your first sector to organize your business areas.'
                  }
                </p>
                {!searchTerm && isSystemUser && (
                  <Button
                    onClick={() => setIsFormOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 mx-auto"
                  >
                    <Plus className="h-4 w-4" />
                    Create Your First Sector
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {filteredSectors.map((sector) => (
                <SectorCard
                  key={sector.id}
                  sector={sector}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                  onSubscriptionChange={handleSubscriptionChange}
                />
              ))}
            </div>
          )}
        </div>

        {/* Modal Form - Mobile Optimized */}
        {isFormOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center p-0 z-50 sm:items-center sm:p-4">
            <div className="bg-white rounded-t-2xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto sm:rounded-2xl animate-slide-up">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {editingSector ? 'Edit Sector' : 'Create New Sector'}
                  </h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleFormClose}
                    className="h-8 w-8 rounded-full"
                  >
                    ×
                  </Button>
                </div>

                <SectorForm
                  onCreated={handleFormSuccess}
                  onUpdated={handleFormSuccess}
                  editingSector={editingSector}
                  onCancel={handleFormClose}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add custom styles for mobile optimization */}
      <style jsx>{`
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}