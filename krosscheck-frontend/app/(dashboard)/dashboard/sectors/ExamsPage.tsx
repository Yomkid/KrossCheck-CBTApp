'use client';

import React, { useEffect, useState } from 'react';
import { Plus, BookOpen, Search, Filter, X } from 'lucide-react';
import { Sector } from '../../../../types/sector';
import { getSectors, removeSector } from '@/lib/services/sectors';
import { SectorCard } from './components/SectorCard';
import { SectorForm } from './components/SectorForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';

// JSON-LD Structured Data for Exams Page
const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'CBT Practice Exams - KrossCheck',
  description: 'Browse and access all CBT practice exam categories on KrossCheck. Find exam simulators, practice tests, and assessment materials.',
  provider: {
    '@type': 'Organization',
    name: 'KrossCheck',
    founder: {
      '@type': 'Person',
      name: 'Odewaye Mayomi P.',
    },
  },
  about: {
    '@type': 'Thing',
    name: 'CBT Practice Exams',
    description: 'Computer-based test practice exams for academic preparation',
  },
  educationalUse: 'Exam Preparation',
  typicalAgeRange: '16+',
  url: 'https://krosscheckapp.com/dashboard/exams',
};

export default function ExamsPage() {
    const { org, role, memberships } = useAuth();
    const [sectors, setSectors] = useState<Sector[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingSector, setEditingSector] = useState<Sector | null>(null);
    const [showMobileSearch, setShowMobileSearch] = useState(false);

    // Check if user can create exams
    // Method 1: Check by permission (most secure)
    const hasCreatePermission = role?.permissions?.some(
        (p: any) => p.name === 'CREATE_SECTOR' || p.name === 'MANAGE_SECTORS'
    ) || false;

    // Method 2: Check by role name (simpler, if you use standard role names)
    const hasAdminRole = role?.name === 'ADMIN' || role?.name === 'System Administrator';

    // Method 3: Check if org is system org by name pattern
    const isSystemOrg = org?.name?.toLowerCase().includes('system') || org?.name === 'Admin';

    // Combine checks - user can create if they have permission OR are admin OR in system org
    const canCreateExam = hasCreatePermission || hasAdminRole || isSystemOrg;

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
        if (!confirm('Are you sure you want to delete this exam? This action cannot be undone.')) return;
        try {
            await removeSector(id);
            setSectors(sectors.filter((s) => s.id !== id));
        } catch (error) {
            console.error('Failed to delete exam:', error);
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
            <div className="min-h-screen bg-gray-50 px-4 py-6 sm:p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="animate-pulse">
                        <div className="h-8 bg-gray-200 rounded w-32 sm:w-64 mb-6"></div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="bg-white rounded-lg shadow p-6">
                                    <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
                                    <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <>
            {/* JSON-LD Structured Data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />
            
            <div className="min-h-screen bg-gray-50 px-4 py-6 sm:p-6">
                <div className="max-w-7xl mx-auto">
                    {/* Header Section */}
                    <div className="mb-6 sm:mb-8">
                        <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
                            <div className="flex-1 min-w-0">
                                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2 sm:gap-3">
                                    <BookOpen className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0" />
                                    <span className="truncate">Exams</span>
                                </h1>
                                <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2 hidden sm:block">
                                    {canCreateExam 
                                        ? 'Manage and organize different exam categories in your organization'
                                        : 'Browse and access available exam categories'
                                    }
                                </p>
                            </div>

                            {/* Desktop Add Button */}
                            {canCreateExam && (
                                <Button
                                    onClick={() => setIsFormOpen(true)}
                                    className="hidden sm:flex bg-blue-600 hover:bg-blue-700 text-white items-center gap-2 flex-shrink-0"
                                >
                                    <Plus className="h-4 w-4" />
                                    <span className="hidden lg:inline">Add Exam</span>
                                    <span className="lg:hidden">Add</span>
                                </Button>
                            )}

                            {/* Mobile Search Toggle */}
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => setShowMobileSearch(!showMobileSearch)}
                                className="sm:hidden flex-shrink-0"
                            >
                                <Search className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Mobile Search Bar (Expandable) */}
                        {showMobileSearch && (
                            <div className="sm:hidden mb-4 animate-in slide-in-from-top-2 duration-200">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                    <Input
                                        placeholder="Search exams..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10 pr-10"
                                        autoFocus
                                    />
                                    <button
                                        onClick={() => {
                                            setSearchTerm('');
                                            setShowMobileSearch(false);
                                        }}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Stats and Search Card - Desktop */}
                        <Card className="hidden sm:block">
                            <CardContent className="p-4 sm:p-6">
                                <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                                        <Badge variant="secondary" className="text-xs sm:text-sm">
                                            {sectors.length} {sectors.length === 1 ? 'Exam' : 'Exams'}
                                        </Badge>
                                        <Badge variant="outline" className="text-xs sm:text-sm">
                                            {filteredSectors.length} Displayed
                                        </Badge>
                                    </div>

                                    <div className="flex gap-3 w-full lg:w-auto">
                                        <div className="relative flex-1 lg:w-80">
                                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                            <Input
                                                placeholder="Search exams..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                className="pl-10"
                                            />
                                        </div>
                                        <Button variant="outline" className="flex items-center gap-2 flex-shrink-0">
                                            <Filter className="h-4 w-4" />
                                            <span className="hidden md:inline">Filter</span>
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Mobile Stats Bar */}
                        <div className="sm:hidden flex items-center gap-2 mb-4">
                            <Badge variant="secondary" className="text-xs">
                                {sectors.length} {sectors.length === 1 ? 'Exam' : 'Exams'}
                            </Badge>
                            {searchTerm && (
                                <Badge variant="outline" className="text-xs">
                                    {filteredSectors.length} Found
                                </Badge>
                            )}
                        </div>
                    </div>

                    {/* Exams Grid */}
                    {filteredSectors.length === 0 ? (
                        <Card>
                            <CardContent className="p-8 sm:p-12 text-center">
                                <BookOpen className="h-12 w-12 sm:h-16 sm:w-16 text-gray-300 mx-auto mb-4" />
                                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
                                    {searchTerm ? 'No exams found' : canCreateExam ? 'No exams yet' : 'No exams available'}
                                </h3>
                                <p className="text-sm sm:text-base text-gray-600 mb-6 max-w-md mx-auto px-4">
                                    {searchTerm
                                        ? 'Try adjusting your search terms to find what you\'re looking for.'
                                        : canCreateExam 
                                        ? 'Get started by creating your first exam category to organize your assessments.'
                                        : 'There are currently no exam categories available. Please check back later or contact your administrator.'
                                    }
                                </p>
                                {!searchTerm && canCreateExam && (
                                    <Button
                                        onClick={() => setIsFormOpen(true)}
                                        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 mx-auto"
                                        size="sm"
                                    >
                                        <Plus className="h-4 w-4" />
                                        Create Your First Exam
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

                    {/* Mobile Floating Action Button - Only for users with create permission */}
                    {canCreateExam && (
                        <Button
                            onClick={() => setIsFormOpen(true)}
                            className="sm:hidden fixed bottom-6 right-6 z-40 bg-blue-600 hover:bg-blue-700 text-white w-14 h-14 rounded-full shadow-lg flex items-center justify-center active:scale-95 transition-transform"
                        >
                            <Plus className="h-6 w-6" />
                        </Button>
                    )}

                    {/* Modal Form */}
                    {isFormOpen && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                                <div className="p-5 sm:p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                                            {editingSector ? 'Edit Exam' : 'Create New Exam'}
                                        </h2>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={handleFormClose}
                                            className="h-8 w-8 rounded-full hover:bg-gray-100"
                                        >
                                            <X className="h-5 w-5" />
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
            </div>
        </>
    );
}