'use client'

import { Task, Category } from '@/lib/supabase'
import { BarChart3, TrendingUp, Clock, Target, Flame, Zap } from 'lucide-react'
import { useMemo } from 'react'

interface ProductivityDashboardProps {
    tasks: Task[]
    categories: Category[]
}

interface ProductivityStats {
    totalTasks: number
    completedTasks: number
    activeTasks: number
    completionRate: number
    focusTimeMinutes: number
    currentStreak: number
    longestStreak: number
    categoryBreakdown: CategoryStats[]
    dailyCompletion: DailyStats[]
    weeklyTrend: WeeklyStats[]
}

interface CategoryStats {
    categoryId: string
    categoryName: string
    color: string
    total: number
    completed: number
    completionRate: number
}

interface DailyStats {
    date: string
    completed: number
    created: number
}

interface WeeklyStats {
    week: string
    completed: number
    created: number
}

export default function ProductivityDashboard({ tasks, categories }: ProductivityDashboardProps) {
    const stats = useMemo(() => calculateStats(tasks, categories), [tasks, categories])

    const formatTime = (minutes: number) => {
        const hours = Math.floor(minutes / 60)
        const mins = minutes % 60
        if (hours === 0) return `${mins}m`
        return `${hours}h ${mins}m`
    }

    const getCompletionRateColor = (rate: number) => {
        if (rate >= 80) return 'text-green-600'
        if (rate >= 60) return 'text-yellow-600'
        return 'text-red-600'
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-700">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <BarChart3 className="w-5 h-5 text-[var(--v2-text-ink)]" />
                    <h2 className="text-xl font-serif text-[var(--v2-text-ink)]">생산성 분석</h2>
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                    icon={<Target className="w-4 h-4" />}
                    label="완료율"
                    value={`${Math.round(stats.completionRate)}%`}
                    color={getCompletionRateColor(stats.completionRate)}
                />
                <StatCard
                    icon={<TrendingUp className="w-4 h-4" />}
                    label="완료 태스크"
                    value={stats.completedTasks}
                    color="text-[var(--v2-text-ink)]"
                />
                <StatCard
                    icon={<Clock className="w-4 h-4" />}
                    label="집중 시간"
                    value={formatTime(stats.focusTimeMinutes)}
                    color="text-[var(--v2-text-ink)]"
                />
                <StatCard
                    icon={<Flame className="w-4 h-4" />}
                    label="연속 완료"
                    value={stats.currentStreak}
                    color={stats.currentStreak >= 5 ? 'text-orange-500' : 'text-[var(--v2-text-ink)]'}
                />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                <CategoryBreakdown stats={stats.categoryBreakdown} />
                <DailyCompletionChart stats={stats.dailyCompletion} />
            </div>

            <WeeklyTrend stats={stats.weeklyTrend} />
        </div>
    )
}

interface StatCardProps {
    icon: React.ReactNode
    label: string
    value: string | number
    color: string
}

function StatCard({ icon, label, value, color }: StatCardProps) {
    return (
        <div className="bg-[var(--v2-bg-card)] rounded-xl p-4 border border-[var(--v2-border-wash)]">
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[var(--v2-text-muted)] v2-conn-sans">{label}</span>
                <div className={`text-[var(--v2-text-muted)]`}>{icon}</div>
            </div>
            <div className={`text-2xl font-serif ${color}`}>{value}</div>
        </div>
    )
}

interface CategoryBreakdownProps {
    stats: CategoryStats[]
}

function CategoryBreakdown({ stats }: CategoryBreakdownProps) {
    const sortedStats = [...stats].sort((a, b) => b.completed - a.completed)

    return (
        <div className="bg-[var(--v2-bg-card)] rounded-xl p-6 border border-[var(--v2-border-wash)]">
            <h3 className="text-sm font-semibold text-[var(--v2-text-muted)] uppercase tracking-widest mb-4">
                카테고리별 완료
            </h3>
            <div className="space-y-3">
                {sortedStats.map((stat) => (
                    <div key={stat.categoryId} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-[var(--v2-text-ink)]">{stat.categoryName}</span>
                            <span className="text-[var(--v2-text-muted)] v2-conn-sans">
                                {stat.completed} / {stat.total}
                            </span>
                        </div>
                        <div className="h-2 bg-[var(--v2-bg-paper)] rounded-full overflow-hidden">
                            <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                    width: `${stat.completionRate}%`,
                                    backgroundColor: stat.color
                                }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

interface DailyCompletionChartProps {
    stats: DailyStats[]
}

function DailyCompletionChart({ stats }: DailyCompletionChartProps) {
    const recentStats = stats.slice(-7)
    const maxCompleted = Math.max(...recentStats.map(s => s.completed), 1)

    return (
        <div className="bg-[var(--v2-bg-card)] rounded-xl p-6 border border-[var(--v2-border-wash)]">
            <h3 className="text-sm font-semibold text-[var(--v2-text-muted)] uppercase tracking-widest mb-4">
                일일 완료 현황
            </h3>
            <div className="flex items-end space-x-2 h-32">
                {recentStats.map((stat, idx) => (
                    <div key={stat.date} className="flex-1 flex flex-col items-center">
                        <div
                            className="w-full bg-[var(--v2-text-ink)] rounded-t transition-all duration-300 hover:opacity-80 cursor-pointer"
                            style={{
                                height: `${(stat.completed / maxCompleted) * 100}%`,
                                opacity: stat.completed === 0 ? 0.2 : 1
                            }}
                            title={`${stat.date}: ${stat.completed} 완료`}
                        />
                        <span className="text-xs text-[var(--v2-text-muted)] mt-2 v2-conn-sans">
                            {new Date(stat.date).toLocaleDateString('ko-KR', { weekday: 'short' })}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}

interface WeeklyTrendProps {
    stats: WeeklyStats[]
}

function WeeklyTrend({ stats }: WeeklyTrendProps) {
    const recentStats = stats.slice(-4)
    const maxCompleted = Math.max(...recentStats.map(s => s.completed), 1)

    return (
        <div className="bg-[var(--v2-bg-card)] rounded-xl p-6 border border-[var(--v2-border-wash)]">
            <h3 className="text-sm font-semibold text-[var(--v2-text-muted)] uppercase tracking-widest mb-4">
                주간 추이
            </h3>
            <div className="flex items-end space-x-4 h-24">
                {recentStats.map((stat, idx) => (
                    <div key={stat.week} className="flex-1 flex flex-col items-center">
                        <div
                            className="w-full bg-gradient-to-t from-[var(--v2-text-ink)] to-[var(--v2-accent-sage)] rounded-t transition-all duration-300 hover:opacity-80 cursor-pointer"
                            style={{
                                height: `${(stat.completed / maxCompleted) * 100}%`,
                                opacity: stat.completed === 0 ? 0.2 : 1
                            }}
                            title={`${stat.week}: ${stat.completed} 완료`}
                        />
                        <span className="text-xs text-[var(--v2-text-muted)] mt-2 v2-conn-sans">
                            {stat.week}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}

function calculateStats(tasks: Task[], categories: Category[]): ProductivityStats {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const recentTasks = tasks.filter(t => new Date(t.created_at) >= thirtyDaysAgo)
    const completedTasks = recentTasks.filter(t => t.status === 'completed')
    const activeTasks = recentTasks.filter(t => t.status === 'active')

    const completionRate = recentTasks.length > 0
        ? (completedTasks.length / recentTasks.length) * 100
        : 0

    const categoryMap = new Map(categories.map(c => [c.id, c]))
    const categoryStats: CategoryStats[] = categories.map(cat => {
        const catTasks = recentTasks.filter(t => t.category === cat.id)
        const catCompleted = catTasks.filter(t => t.status === 'completed').length
        return {
            categoryId: cat.id,
            categoryName: cat.name,
            color: cat.color,
            total: catTasks.length,
            completed: catCompleted,
            completionRate: catTasks.length > 0 ? (catCompleted / catTasks.length) * 100 : 0
        }
    }).filter(stat => stat.total > 0)

    const dailyStats: DailyStats[] = []
    for (let i = 30; i >= 0; i--) {
        const date = new Date(today)
        date.setDate(date.getDate() - i)
        const dateStr = date.toISOString().split('T')[0]
        const dayTasks = tasks.filter(t => t.logs?.some(l => 
            l.action === 'completed' && l.timestamp.startsWith(dateStr)
        ))
        const dayCreated = tasks.filter(t => t.created_at.startsWith(dateStr))
        dailyStats.push({
            date: dateStr,
            completed: dayTasks.length,
            created: dayCreated.length
        })
    }

    const weeklyStats: WeeklyStats[] = []
    for (let i = 4; i >= 0; i--) {
        const weekStart = new Date(today)
        weekStart.setDate(weekStart.getDate() - (i * 7))
        const weekEnd = new Date(weekStart)
        weekEnd.setDate(weekEnd.getDate() + 6)
        const weekLabel = `${weekStart.getMonth() + 1}/${weekStart.getDate()}`
        const weekCompleted = tasks.filter(t => t.logs?.some(l => {
            const logDate = new Date(l.timestamp)
            return l.action === 'completed' && logDate >= weekStart && logDate <= weekEnd
        })).length
        const weekCreated = tasks.filter(t => {
            const createdDate = new Date(t.created_at)
            return createdDate >= weekStart && createdDate <= weekEnd
        }).length
        weeklyStats.push({
            week: weekLabel,
            completed: weekCompleted,
            created: weekCreated
        })
    }

    let currentStreak = 0
    let longestStreak = 0
    let tempStreak = 0

    for (let i = dailyStats.length - 1; i >= 0; i--) {
        if (dailyStats[i].completed > 0) {
            tempStreak++
            if (tempStreak > longestStreak) {
                longestStreak = tempStreak
            }
        } else {
            if (tempStreak > 0) {
                if (currentStreak === 0 && i < dailyStats.length - 1) {
                    currentStreak = tempStreak
                }
            }
            tempStreak = 0
        }
    }

    if (tempStreak > 0 && currentStreak === 0) {
        currentStreak = tempStreak
    }

    const focusTimeMinutes = recentTasks.reduce((sum, task) => {
        const timerLogs = task.logs?.filter(l => l.action === 'started' || l.action === 'paused')
        if (!timerLogs || timerLogs.length === 0) return sum

        let totalMinutes = 0
        for (let i = 0; i < timerLogs.length; i += 2) {
            const startLog = timerLogs[i]
            const endLog = timerLogs[i + 1]

            if (startLog && endLog) {
                const start = new Date(startLog.timestamp).getTime()
                const end = new Date(endLog.timestamp).getTime()
                const minutes = (end - start) / (1000 * 60)
                if (minutes > 0 && minutes < 60) {
                    totalMinutes += minutes
                }
            }
        }
        return sum + totalMinutes
    }, 0)

    return {
        totalTasks: recentTasks.length,
        completedTasks: completedTasks.length,
        activeTasks: activeTasks.length,
        completionRate,
        focusTimeMinutes,
        currentStreak,
        longestStreak,
        categoryBreakdown: categoryStats,
        dailyCompletion: dailyStats,
        weeklyTrend: weeklyStats
    }
}
