import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import Image from 'next/image';
import type { UserProfile } from '@/types/auth';

interface ExamSidebarProps {
    user: UserProfile;
    examTitle: string;
    subject: string;
    isOpen: boolean;
    isMobile?: boolean;
    onToggle: () => void;
    onBack: () => void;
}

export function ExamSidebar({
    user,
    examTitle,
    subject,
    isOpen,
    isMobile = false,
    onToggle,
    onBack,
}: ExamSidebarProps) {
    return (
        <div
            className={`
        fixed inset-0 z-50 bg-white shadow-sm transition-all duration-300 ease-in-out
        ${isMobile ? (isOpen ? 'translate-x-0' : '-translate-x-full') : 'translate-x-0'}
        lg:static lg:translate-x-0 lg:flex lg:flex-col lg:border-r lg:border-slate-200 lg:h-full
        ${isOpen ? 'lg:w-72' : 'lg:w-20'}
      `}
        >
            <div className="flex flex-col flex-1 overflow-hidden relative">
                {/* Sidebar Header */}
                <div className="p-3 border-b border-slate-200 flex items-center justify-center">
                    {isOpen ? <Icons.logo /> : <Icons.logoIcon />}
                </div>

                {/* User Profile */}
                <div className="p-4 border-b border-slate-200">
                    <div
                        className={`flex items-center bg-slate-50 rounded-lg p-3 shadow-sm transition-all duration-300
              ${isOpen ? 'space-x-3 justify-start' : 'justify-center'}
            `}
                    >
                        {user?.avatar ? (
                            <Image
                                src={user.avatar}
                                alt={`${user.firstName ?? ""} ${user.lastName ?? ""}`}
                                width={40}
                                height={40}
                                className="rounded-full object-cover flex-shrink-0"
                            />
                        ) : (
                            <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center flex-shrink-0">
                                <span className="text-white font-medium">
                                    {`${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase()}
                                </span>
                            </div>
                        )}

                        {isOpen && (
                            <div>
                                <h3 className="font-semibold text-slate-800">
                                    {user?.firstName ?? user?.name} {user?.lastName ?? ""}
                                </h3>
                                <p className="text-xs text-slate-600">Email: {user?.email ?? ''}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Organization Info */}
                <div className="p-4 border-b border-slate-200">
                    <div className="flex items-center space-x-3 p-3 bg-violet-50 border border-violet-200 rounded-lg">
                        <div className="h-10 w-10 rounded-lg bg-white flex items-center justify-center shadow">
                            <span className="text-violet-600 font-bold text-sm">ORG</span>
                        </div>

                        {isOpen && (
                            <div>
                                <h3 className="font-semibold text-slate-800">StarLight Academy</h3>
                                <p className="text-xs text-slate-600">Organization ID: ORG-1234</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Exam Info */}
                <div className="p-4 border-b border-slate-200">
                    <div className="flex items-center space-x-2 text-slate-600 mb-2">
                        <BookOpen className="h-5 w-5" />
                        {isOpen && <span className="font-medium">{subject}</span>}
                    </div>
                    {isOpen && <h2 className="text-base font-bold text-slate-800">{examTitle}</h2>}
                </div>

                {/* Spacer */}
                <div className="flex-1" />

                {/* Back Button */}
                <div className="p-4">
                    <Button variant="outline" size="sm" onClick={onBack} className="w-full">
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        {isOpen && 'Back to Dashboard'}
                    </Button>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-slate-200 text-xs text-slate-500">
                    {isOpen ? (
                        <>
                            <p>© 2025 KrossCheckApp</p>
                            <p>Version 1.0.0</p>
                            <p>Last updated: Jan 1, 2025</p>
                        </>
                    ) : (
                        <span className="block text-center">©</span>
                    )}
                </div>
            </div>

            {/* Desktop Toggle Button */}
            {!isMobile && (
                <Button
                    variant="ghost"
                    size="icon"
                    className="absolute -right-3 top-6 bg-white border border-slate-200 shadow-sm hover:bg-slate-50"
                    onClick={onToggle}
                >
                    {isOpen ? (
                        <ChevronLeft className="h-4 w-4 text-slate-600" />
                    ) : (
                        <ChevronRight className="h-4 w-4 text-slate-600" />
                    )}
                </Button>
            )}
        </div>
    );
}