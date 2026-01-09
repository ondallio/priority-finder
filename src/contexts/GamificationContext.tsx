'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { Task } from '@/lib/supabase'

interface GamificationState {
    level: number
    xp: number
    xpToNextLevel: number
    currentStreak: number
    longestStreak: number
    totalCompleted: number
    badges: Badge[]
}

interface Badge {
    id: string
    name: string
    description: string
    icon: string
    unlockedAt?: string
}

interface GamificationContextType {
    state: GamificationState
    addXP: (amount: number) => void
    addStreak: () => void
    resetStreak: () => void
    unlockBadge: (badgeId: string) => void
}

const GamificationContext = createContext<GamificationContextType | undefined>(undefined)

const BADGES: Badge[] = [
    { id: 'first_task', name: '첫 도전', description: '첫 번째 태스크 완료', icon: '🎯' },
    { id: 'streak_3', name: '3연속', description: '3일 연속 완료', icon: '🔥' },
    { id: 'streak_7', name: '1주 연속', description: '7일 연속 완료', icon: '💪' },
    { id: 'streak_30', name: '한 달의 승리', description: '30일 연속 완료', icon: '🏆' },
    { id: 'level_5', name: '5단계', description: '5레벨 달성', icon: '⭐' },
    { id: 'level_10', name: '10단계', description: '10레벨 달성', icon: '🌟' },
    { id: 'level_25', name: '25단계', description: '25레벨 달성', icon: '💎' },
    { id: 'completed_10', name: '10개 완료', description: '10개 태스크 완료', icon: '📝' },
    { id: 'completed_50', name: '50개 완료', description: '50개 태스크 완료', icon: '📚' },
    { id: 'completed_100', name: '100개 완료', description: '100개 태스크 완료', icon: '🎓' },
]

export function GamificationProvider({ children, tasks }: { children: ReactNode; tasks: Task[] }) {
    const [state, setState] = useState<GamificationState>({
        level: 1,
        xp: 0,
        xpToNextLevel: 100,
        currentStreak: 0,
        longestStreak: 0,
        totalCompleted: 0,
        badges: BADGES.map(b => ({ ...b }))
    })

    useEffect(() => {
        const savedState = localStorage.getItem('gamification_state')
        if (savedState) {
            setState(JSON.parse(savedState))
        }
    }, [])

    useEffect(() => {
        localStorage.setItem('gamification_state', JSON.stringify(state))
    }, [state])

    useEffect(() => {
        const today = new Date().toISOString().split('T')[0]
        const completedToday = tasks.filter(t => 
            t.status === 'completed' && 
            t.logs?.some(l => l.action === 'completed' && l.timestamp.startsWith(today))
        ).length

        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        const yesterdayStr = yesterday.toISOString().split('T')[0]
        const completedYesterday = tasks.filter(t => 
            t.status === 'completed' && 
            t.logs?.some(l => l.action === 'completed' && l.timestamp.startsWith(yesterdayStr))
        ).length

        if (completedYesterday > 0 && completedToday > 0) {
            setState(prev => ({ ...prev, currentStreak: prev.currentStreak + 1 }))
        } else if (completedYesterday > 0 && completedToday === 0) {
            setState(prev => ({ ...prev, currentStreak: 0 }))
        }

        const totalCompleted = tasks.filter(t => t.status === 'completed').length
        setState(prev => ({ ...prev, totalCompleted }))
    }, [tasks])

    const addXP = (amount: number) => {
        setState(prev => {
            let newXP = prev.xp + amount
            let newLevel = prev.level

            while (newXP >= prev.xpToNextLevel) {
                newXP -= prev.xpToNextLevel
                newLevel++
            }

            return {
                ...prev,
                xp: newXP,
                level: newLevel,
                xpToNextLevel: Math.floor(100 * Math.pow(1.5, newLevel - 1))
            }
        })
    }

    const addStreak = () => {
        setState(prev => {
            const newStreak = prev.currentStreak + 1
            return {
                ...prev,
                currentStreak: newStreak,
                longestStreak: Math.max(prev.longestStreak, newStreak)
            }
        })
    }

    const resetStreak = () => {
        setState(prev => ({ ...prev, currentStreak: 0 }))
    }

    const unlockBadge = (badgeId: string) => {
        setState(prev => ({
            ...prev,
            badges: prev.badges.map(b => 
                b.id === badgeId && !b.unlockedAt 
                    ? { ...b, unlockedAt: new Date().toISOString() }
                    : b
            )
        }))
    }

    return (
        <GamificationContext.Provider value={{ state, addXP, addStreak, resetStreak, unlockBadge }}>
            {children}
        </GamificationContext.Provider>
    )
}

export function useGamification() {
    const context = useContext(GamificationContext)
    if (context === undefined) {
        throw new Error('useGamification must be used within a GamificationProvider')
    }
    return context
}
