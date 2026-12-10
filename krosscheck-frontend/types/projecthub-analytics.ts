export interface AnalyticsData {
    summary: {
        totalRevenue: number
        platformFees: number
        totalOrders: number
        completedOrders: number
        totalCreators: number
        verifiedCreators: number
        totalProjects: number
        publishedProjects: number
        totalRequests: number
        openRequests: number
        totalBids: number
        activeBids: number
        totalDisputes: number
        openDisputes: number
        averageOrderValue: number
        conversionRate: number
        growthRate: number
    }
    revenue: {
        daily: Array<{ date: string; amount: number; fees: number }>
        weekly: Array<{ week: string; amount: number; fees: number }>
        monthly: Array<{ month: string; amount: number; fees: number }>
        yearly: Array<{ year: string; amount: number; fees: number }>
    }
    categories: {
        projectTypes: Array<{ name: string; count: number; revenue: number }>
        institutionLevels: Array<{ name: string; count: number }>
        techStack: Array<{ name: string; count: number }>
    }
    creators: {
        topEarners: Array<{
            id: string
            name: string
            avatar: string | null
            earnings: number
            orders: number
            rating: number
            isVerified: boolean
        }>
        verificationTrend: Array<{ month: string; verified: number; pending: number }>
        distribution: {
            verified: number
            unverified: number
            pending: number
        }
    }
    orders: {
        statusDistribution: Array<{ status: string; count: number }>
        timeline: Array<{ date: string; created: number; completed: number }>
        averageCompletionTime: number
        peakHours: Array<{ hour: number; orders: number }>
    }
    marketplace: {
        popularProjects: Array<{
            id: string
            title: string
            price: number
            sales: number
            rating: number | null
            views: number
        }>
        topCategories: Array<{ name: string; count: number; revenue: number }>
        priceDistribution: {
            min: number
            max: number
            average: number
            median: number
        }
    }
    disputes: {
        commonReasons: Array<{ reason: string; count: number }>
        resolutionTime: number
        outcomes: Array<{ outcome: string; count: number }>
    }
    growth: {
        monthOverMonth: Array<{
            month: string
            users: number
            orders: number
            revenue: number
        }>
        projectedGrowth: number
    }
}
