'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Building2, Search, Filter } from 'lucide-react';
import { Sector } from '../../../../types/sector';
import { getSectors, removeSector } from '@/lib/services/sectors';
import { SectorCard } from './components/SectorCard';
import { SectorForm } from './components/SectorForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function SectorsPage() {
    const [sectors, setSectors] = useState<Sector[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingSector, setEditingSector] = useState<Sector | null>(null);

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
    // Add this function to your SectorsPage component
    const handleSubscriptionChange = () => {
        // Refresh sectors to get updated subscriber counts
        fetchSectors();
    };


    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this sector? This action cannot be undone.')) return;
        try {
            await removeSector(id);
            setSectors(sectors.filter((s) => s.id !== id));
            // You might want to add a toast notification here
        } catch (error) {
            console.error('Failed to delete sector:', error);
            // Handle error (show toast, etc.)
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
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="animate-pulse">
                        <div className="h-8 bg-gray-200 rounded w-64 mb-6"></div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header Section */}
                <div className="mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                                <Building2 className="h-8 w-8 text-blue-600" />
                                Sectors
                            </h1>
                            <p className="text-gray-600 mt-2">
                                Manage and organize different business sectors in your organization
                            </p>
                        </div>

                        <Button
                            onClick={() => setIsFormOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Add Sector
                        </Button>
                    </div>

                    {/* Stats and Search */}
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <Badge variant="secondary" className="text-sm">
                                        {sectors.length} {sectors.length === 1 ? 'Sector' : 'Sectors'}
                                    </Badge>
                                    <Badge variant="outline" className="text-sm">
                                        {filteredSectors.length} Displayed
                                    </Badge>
                                </div>

                                <div className="flex gap-3 w-full sm:w-auto">
                                    <div className="relative flex-1 sm:w-80">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                        <Input
                                            placeholder="Search sectors..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="pl-10"
                                        />
                                    </div>
                                    <Button variant="outline" className="flex items-center gap-2">
                                        <Filter className="h-4 w-4" />
                                        Filter
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Sectors Grid */}
                {filteredSectors.length === 0 ? (
                    <Card>
                        <CardContent className="p-12 text-center">
                            <Building2 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                {searchTerm ? 'No sectors found' : 'No sectors yet'}
                            </h3>
                            <p className="text-gray-600 mb-6 max-w-md mx-auto">
                                {searchTerm
                                    ? 'Try adjusting your search terms to find what you\'re looking for.'
                                    : 'Get started by creating your first sector to organize your business areas.'
                                }
                            </p>
                            {!searchTerm && (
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredSectors.map((sector) => (
                            // Update the SectorCard usage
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

                {/* Modal Form */}
                {isFormOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-xl font-semibold text-gray-900">
                                        {editingSector ? 'Edit Sector' : 'Create New Sector'}
                                    </h2>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={handleFormClose}
                                        className="h-6 w-6 rounded-full"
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
        </div>
    );
}