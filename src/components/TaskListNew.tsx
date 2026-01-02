'use client'

import { Task } from '@/lib/supabase'
import { Check, Brain, BarChart3, Calendar as CalendarIcon, Play, Pause, RotateCcw } from 'lucide-react'
import { useState, useEffect } from 'react'

interface TaskListProps {
    tasks: Task[]
    onTaskUpdate?: (task: Task) => void
    onAnalyze?: (task: Task, mode: 'socratic' | 'mckinsey') => void
}

// 25분 기본 타이머
const DEFAULT_TIMER_SECONDS = 25 * 60

export default function TaskListNew({ tasks, onTaskUpdate, onAnalyze }: TaskListProps) {
    // 현재 타이머가 활성화된 task ID
    const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null)
    const [timeLeft, setTimeLeft] = useState(DEFAULT_TIMER_SECONDS)
    const [isTimerRunning, setIsTimerRunning] = useState(false)

    // 타이머 로직 - timeLeft를 의존성에서 제거하여 매 초 effect 재실행 방지
    useEffect(() => {
        let interval: NodeJS.Timeout | null = null

        if (isTimerRunning) {
            interval = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        setIsTimerRunning(false)
                        // 타이머 완료 시 알림 (Web Notification API 사용 가능)
                        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                            new Notification('집중 시간 완료!', {
                                body: '25분 집중 세션이 완료되었습니다.',
                            })
                        }
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)
        }

        return () => {
            if (interval) clearInterval(interval)
        }
    }, [isTimerRunning])

    const startTimer = (taskId: string) => {
        if (activeTimerTaskId === taskId) {
            // 같은 카드 클릭 시 토글
            setIsTimerRunning(!isTimerRunning)
        } else {
            // 다른 카드 클릭 시 새로 시작
            setActiveTimerTaskId(taskId)
            setTimeLeft(DEFAULT_TIMER_SECONDS)
            setIsTimerRunning(true)
        }
    }

    const resetTimer = (taskId: string) => {
        if (activeTimerTaskId === taskId) {
            setTimeLeft(DEFAULT_TIMER_SECONDS)
            setIsTimerRunning(false)
        }
    }

    const progress = activeTimerTaskId
        ? ((DEFAULT_TIMER_SECONDS - timeLeft) / DEFAULT_TIMER_SECONDS) * 100
        : 0

    // Sort by priority_score desc
    const sortedTasks = [...tasks].sort((a, b) => b.priority_score - a.priority_score)

    // Spatial Zoning: Top 3 are "Focus", rest are "Upcoming"
    const focusTasks = sortedTasks.slice(0, 3)
    const upcomingTasks = sortedTasks.slice(3)

    if (tasks.length === 0) {
        return (
            <div className="text-center py-24 animate-in fade-in duration-1000">
                <p className="text-[var(--v2-text-muted)] font-serif text-lg">
                    아직 기록된 궤적이 없습니다.<br />
                    당신의 첫 번째 생각을 남겨보세요.
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-16 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* Focus Section */}
            <section>
                <h2 className="text-sm font-medium text-[var(--v2-text-muted)] tracking-widest uppercase mb-6 v2-conn-sans">
                    Today's Focus
                </h2>
                <div className="grid gap-6">
                    {focusTasks.map((task) => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            isFocus={true}
                            onAnalyze={onAnalyze}
                            onTaskUpdate={onTaskUpdate}
                            isTimerActive={activeTimerTaskId === task.id}
                            isTimerRunning={activeTimerTaskId === task.id && isTimerRunning}
                            timerProgress={activeTimerTaskId === task.id ? progress : 0}
                            timeLeft={activeTimerTaskId === task.id ? timeLeft : DEFAULT_TIMER_SECONDS}
                            onStartTimer={() => startTimer(task.id)}
                            onResetTimer={() => resetTimer(task.id)}
                        />
                    ))}
                </div>
            </section>

            {/* Upcoming Section */}
            {upcomingTasks.length > 0 && (
                <section>
                    <div className="flex items-center space-x-4 mb-6">
                        <h2 className="text-sm font-medium text-[var(--v2-text-muted)] tracking-widest uppercase v2-conn-sans">
                            Upcoming
                        </h2>
                        <div className="h-px bg-[var(--v2-border-wash)] flex-1" />
                    </div>
                    <div className="grid gap-4 opacity-80 hover:opacity-100 transition-opacity duration-300">
                        {upcomingTasks.map((task) => (
                            <TaskCard
                                key={task.id}
                                task={task}
                                isFocus={false}
                                onAnalyze={onAnalyze}
                                onTaskUpdate={onTaskUpdate}
                                isTimerActive={activeTimerTaskId === task.id}
                                isTimerRunning={activeTimerTaskId === task.id && isTimerRunning}
                                timerProgress={activeTimerTaskId === task.id ? progress : 0}
                                timeLeft={activeTimerTaskId === task.id ? timeLeft : DEFAULT_TIMER_SECONDS}
                                onStartTimer={() => startTimer(task.id)}
                                onResetTimer={() => resetTimer(task.id)}
                            />
                        ))}
                    </div>
                </section>
            )}
        </div>
    )
}

interface TaskCardProps {
    task: Task
    isFocus: boolean
    onAnalyze?: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate?: (task: Task) => void
    isTimerActive: boolean
    isTimerRunning: boolean
    timerProgress: number
    timeLeft: number
    onStartTimer: () => void
    onResetTimer: () => void
}

function TaskCard({
    task,
    isFocus,
    onAnalyze,
    onTaskUpdate,
    isTimerActive,
    isTimerRunning,
    timerProgress,
    timeLeft,
    onStartTimer,
    onResetTimer
}: TaskCardProps) {
    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    return (
        <div
            className={`group relative bg-[var(--v2-bg-card)] rounded-xl transition-all duration-300 overflow-hidden ${isFocus
                ? 'p-6 shadow-[var(--v2-shadow-soft)] hover:shadow-lg hover:-translate-y-1'
                : 'p-4 hover:bg-white hover:shadow-md'
                }`}
            style={{
                // 테두리 그라데이션으로 타이머 진행률 표시
                background: isTimerActive
                    ? `linear-gradient(white, white) padding-box,
                       conic-gradient(from 0deg, var(--v2-text-ink) ${timerProgress}%, var(--v2-border-wash) ${timerProgress}%) border-box`
                    : undefined,
                border: isTimerActive ? '2px solid transparent' : '1px solid var(--v2-border-wash)',
            }}
        >
            {/* Status Indicator Bar */}
            <div className={`absolute left-0 top-6 bottom-6 w-1 rounded-r ${task.status === 'completed' ? 'bg-green-500/30' :
                task.priority_score >= 8 ? 'bg-[var(--v2-text-ink)]' : 'bg-transparent'
                }`} />

            <div className="flex items-start justify-between pl-4">
                <div className="flex-1 space-y-2">
                    <div className="flex items-baseline space-x-3">
                        <h3 className={`font-medium text-[var(--v2-text-ink)] ${isFocus ? 'text-xl' : 'text-base'}`}>
                            {task.title}
                        </h3>
                        {task.deadline && (
                            <div className="flex items-center space-x-1 text-[var(--v2-text-muted)] text-xs v2-conn-sans">
                                <CalendarIcon className="w-3 h-3" />
                                <span>{new Date(task.deadline).toLocaleDateString('ko-KR')}</span>
                            </div>
                        )}
                    </div>

                    {isFocus && task.description && (
                        <p className="text-[var(--v2-text-muted)] text-sm leading-relaxed line-clamp-2">
                            {task.description}
                        </p>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs px-2 py-0.5 rounded bg-[var(--v2-bg-paper)] text-[var(--v2-text-muted)] border border-[var(--v2-border-wash)]">
                            {task.category === 'have_to_do' ? 'Must' : 'Want'}
                        </span>

                        {/* Timer Display */}
                        {isTimerActive && (
                            <span className={`text-xs px-2 py-0.5 rounded font-mono v2-conn-sans ${
                                isTimerRunning
                                    ? 'bg-[var(--v2-text-ink)] text-white'
                                    : 'bg-[var(--v2-bg-paper)] text-[var(--v2-text-ink)] border border-[var(--v2-border-wash)]'
                            }`}>
                                {formatTime(timeLeft)}
                            </span>
                        )}
                    </div>
                </div>

                {/* Actions - Always Visible */}
                <div className="flex items-center space-x-2">
                    {/* Timer Controls */}
                    <button
                        onClick={onStartTimer}
                        className={`p-2 rounded-full transition-colors ${
                            isTimerRunning
                                ? 'bg-[var(--v2-text-ink)] text-white'
                                : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)]'
                        }`}
                        title={isTimerRunning ? "일시정지" : "집중 시작"}
                    >
                        {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>

                    {isTimerActive && (
                        <button
                            onClick={onResetTimer}
                            className="p-2 text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)] rounded-full transition-colors"
                            title="타이머 리셋"
                        >
                            <RotateCcw className="w-4 h-4" />
                        </button>
                    )}

                    <div className="w-px h-4 bg-[var(--v2-border-wash)]" />

                    <button
                        onClick={() => {
                            const newStatus = task.status === 'completed' ? 'active' : 'completed'
                            onTaskUpdate?.({ ...task, status: newStatus, updated_at: new Date().toISOString() })
                        }}
                        className={`p-2 rounded-full transition-colors ${
                            task.status === 'completed'
                                ? 'bg-green-500 text-white'
                                : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)]'
                        }`}
                        title={task.status === 'completed' ? "미완료로 변경" : "완료"}
                    >
                        <Check className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => onAnalyze?.(task, 'socratic')}
                        className="p-2 text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)] rounded-full transition-colors"
                        title="소크라테스 분석"
                    >
                        <Brain className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => onAnalyze?.(task, 'mckinsey')}
                        className="p-2 text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)] rounded-full transition-colors"
                        title="맥킨지 분석"
                    >
                        <BarChart3 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    )
}
