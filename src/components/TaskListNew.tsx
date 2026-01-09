'use client'

import { Task, Category } from '@/lib/supabase'
import { Check, Brain, BarChart3, Calendar as CalendarIcon, Play, Pause, RotateCcw, Layers, Tag, Clock, Settings, MoreHorizontal, FileText, ChevronDown, ChevronUp } from 'lucide-react'
import { useState, useEffect, useMemo } from 'react'
import { getIconComponent } from './CategoryManager'

type GroupBy = 'priority' | 'category' | 'deadline'
type StatusAction = 'completed' | 'postponed' | 'cancelled' | 'resumed'

interface TaskListProps {
    tasks: Task[]
    categories: Category[]
    onTaskUpdate?: (task: Task) => void
    onAnalyze?: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onOpenCategoryManager?: () => void
    onStatusChange?: (task: Task, action: StatusAction) => void
}

// 25분 기본 타이머
const DEFAULT_TIMER_SECONDS = 25 * 60

// 그룹핑 유틸리티 함수들
function getDeadlineGroup(deadline?: string): 'overdue' | 'today' | 'this_week' | 'later' | 'no_deadline' {
    if (!deadline) return 'no_deadline'

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const deadlineDate = new Date(deadline)
    deadlineDate.setHours(0, 0, 0, 0)

    const diffDays = Math.floor((deadlineDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return 'overdue'
    if (diffDays === 0) return 'today'
    if (diffDays <= 7) return 'this_week'
    return 'later'
}

const deadlineGroupLabels: Record<ReturnType<typeof getDeadlineGroup>, string> = {
    overdue: '기한 초과',
    today: '오늘',
    this_week: '이번 주',
    later: '이후',
    no_deadline: '마감일 없음'
}

export default function TaskListNew({ tasks, categories, onTaskUpdate, onAnalyze, onOpenCategoryManager, onStatusChange }: TaskListProps) {
    // 그룹핑 상태
    const [groupBy, setGroupBy] = useState<GroupBy>('priority')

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

    // 카테고리 맵 생성
    const categoryMap = useMemo(() => {
        const map = new Map<string, Category>()
        categories.forEach(cat => map.set(cat.id, cat))
        return map
    }, [categories])

    // 그룹핑된 태스크 계산
    const groupedTasks = useMemo(() => {
        const sortedTasks = [...tasks].sort((a, b) => b.priority_score - a.priority_score)

        if (groupBy === 'priority') {
            // 기존 로직: Top 3 Focus, 나머지 Upcoming
            return {
                type: 'priority' as const,
                groups: [
                    { key: 'focus', label: "Today's Focus", tasks: sortedTasks.slice(0, 3), isFocus: true, color: undefined },
                    { key: 'upcoming', label: 'Upcoming', tasks: sortedTasks.slice(3), isFocus: false, color: undefined }
                ].filter(g => g.tasks.length > 0)
            }
        }

        if (groupBy === 'category') {
            // 카테고리별 그룹핑
            const grouped: Record<string, Task[]> = {}
            categories.forEach(cat => {
                grouped[cat.id] = []
            })
            // 알 수 없는 카테고리를 위한 기타
            grouped['_other'] = []

            sortedTasks.forEach(task => {
                if (grouped[task.category]) {
                    grouped[task.category].push(task)
                } else {
                    grouped['_other'].push(task)
                }
            })

            const groups = categories
                .filter(cat => grouped[cat.id]?.length > 0)
                .map(cat => ({
                    key: cat.id,
                    label: cat.name,
                    tasks: grouped[cat.id],
                    isFocus: cat.id === 'urgent',
                    color: cat.color
                }))

            // 기타 카테고리 추가
            if (grouped['_other'].length > 0) {
                groups.push({
                    key: '_other',
                    label: '기타',
                    tasks: grouped['_other'],
                    isFocus: false,
                    color: '#9ca3af'
                })
            }

            return {
                type: 'category' as const,
                groups
            }
        }

        // groupBy === 'deadline'
        const grouped: Record<ReturnType<typeof getDeadlineGroup>, Task[]> = {
            overdue: [],
            today: [],
            this_week: [],
            later: [],
            no_deadline: []
        }
        sortedTasks.forEach(task => {
            const group = getDeadlineGroup(task.deadline)
            grouped[group].push(task)
        })
        return {
            type: 'deadline' as const,
            groups: (['overdue', 'today', 'this_week', 'later', 'no_deadline'] as const)
                .map(key => ({
                    key,
                    label: deadlineGroupLabels[key],
                    tasks: grouped[key],
                    isFocus: key === 'overdue' || key === 'today',
                    color: key === 'overdue' ? '#ef4444' : key === 'today' ? '#f59e0b' : undefined
                }))
                .filter(g => g.tasks.length > 0)
        }
    }, [tasks, groupBy, categories])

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
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* 그룹핑 토글 */}
            <div className="flex items-center justify-between">
                <p className="text-sm text-[var(--v2-text-muted)] v2-conn-sans">
                    {tasks.length}개의 기록
                </p>
                <div className="flex items-center space-x-2">
                    <div className="flex items-center space-x-1 p-1 bg-[var(--v2-bg-paper)] rounded-lg border border-[var(--v2-border-wash)]">
                        <button
                            onClick={() => setGroupBy('priority')}
                            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-sm transition-all ${
                                groupBy === 'priority'
                                    ? 'bg-white text-[var(--v2-text-ink)] shadow-sm'
                                    : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)]'
                            }`}
                            title="우선순위별"
                        >
                            <Layers className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">우선순위</span>
                        </button>
                        <button
                            onClick={() => setGroupBy('category')}
                            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-sm transition-all ${
                                groupBy === 'category'
                                    ? 'bg-white text-[var(--v2-text-ink)] shadow-sm'
                                    : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)]'
                            }`}
                            title="카테고리별"
                        >
                            <Tag className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">카테고리</span>
                        </button>
                        <button
                            onClick={() => setGroupBy('deadline')}
                            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-sm transition-all ${
                                groupBy === 'deadline'
                                    ? 'bg-white text-[var(--v2-text-ink)] shadow-sm'
                                    : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)]'
                            }`}
                            title="마감일별"
                        >
                            <Clock className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">마감일</span>
                        </button>
                    </div>

                    {/* 카테고리 관리 버튼 */}
                    <button
                        onClick={onOpenCategoryManager}
                        className="p-2 text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)] rounded-lg transition-colors border border-transparent hover:border-[var(--v2-border-wash)]"
                        title="카테고리 관리"
                    >
                        <Settings className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* 그룹별 섹션 렌더링 */}
            <div className="space-y-12">
                {groupedTasks.groups.map((group, index) => (
                    <section key={group.key}>
                        <div className="flex items-center space-x-4 mb-6">
                            {group.color && (
                                <div
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: group.color }}
                                />
                            )}
                            <h2
                                className={`text-sm font-medium tracking-widest uppercase v2-conn-sans ${
                                    group.isFocus ? 'text-[var(--v2-text-ink)]' : 'text-[var(--v2-text-muted)]'
                                }`}
                                style={group.color ? { color: group.color } : undefined}
                            >
                                {group.label}
                            </h2>
                            <span
                                className="text-xs px-2 py-0.5 rounded"
                                style={group.color ? {
                                    backgroundColor: `${group.color}15`,
                                    color: group.color
                                } : {
                                    backgroundColor: 'var(--v2-bg-paper)',
                                    color: 'var(--v2-text-muted)'
                                }}
                            >
                                {group.tasks.length}
                            </span>
                            {index > 0 && <div className="h-px bg-[var(--v2-border-wash)] flex-1" />}
                        </div>
                        <div className={`grid ${group.isFocus ? 'gap-6' : 'gap-4'} ${
                            !group.isFocus ? 'opacity-80 hover:opacity-100 transition-opacity duration-300' : ''
                        }`}>
                            {group.tasks.map((task) => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    category={categoryMap.get(task.category)}
                                    isFocus={group.isFocus}
                                    onAnalyze={onAnalyze}
                                    onTaskUpdate={onTaskUpdate}
                                    onStatusChange={onStatusChange}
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
                ))}
            </div>
        </div>
    )
}

export interface TaskCardProps {
    task: Task
    category?: Category
    isFocus: boolean
    onAnalyze?: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate?: (task: Task) => void
    onStatusChange?: (task: Task, action: StatusAction) => void
    isTimerActive: boolean
    isTimerRunning: boolean
    timerProgress: number
    timeLeft: number
    onStartTimer: () => void
    onResetTimer: () => void
}

export function TaskCard({
    task,
    category,
    isFocus,
    onAnalyze,
    onTaskUpdate,
    onStatusChange,
    isTimerActive,
    isTimerRunning,
    timerProgress,
    timeLeft,
    onStartTimer,
    onResetTimer
}: TaskCardProps) {
    const [showMenu, setShowMenu] = useState(false)
    const [showLogs, setShowLogs] = useState(false)
    const CategoryIcon = getIconComponent(category?.icon)

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    const hasLogs = task.logs && task.logs.length > 0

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
                        {category ? (
                            <span
                                className="flex items-center space-x-1 text-xs px-2 py-0.5 rounded"
                                style={{
                                    backgroundColor: `${category.color}15`,
                                    color: category.color
                                }}
                            >
                                <CategoryIcon className="w-3 h-3" />
                                <span>{category.name}</span>
                            </span>
                        ) : (
                            <span className="text-xs px-2 py-0.5 rounded bg-[var(--v2-bg-paper)] text-[var(--v2-text-muted)] border border-[var(--v2-border-wash)]">
                                {task.category}
                            </span>
                        )}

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

                    {/* Status change button with menu */}
                    <div className="relative">
                        <button
                            onClick={() => {
                                if (task.status === 'active') {
                                    onStatusChange?.(task, 'completed')
                                } else {
                                    onStatusChange?.(task, 'resumed')
                                }
                            }}
                            onContextMenu={(e) => {
                                e.preventDefault()
                                setShowMenu(!showMenu)
                            }}
                            className={`p-2 rounded-full transition-colors ${
                                task.status === 'completed'
                                    ? 'bg-green-500 text-white'
                                    : task.status === 'postponed'
                                    ? 'bg-amber-500 text-white'
                                    : task.status === 'cancelled'
                                    ? 'bg-red-500 text-white'
                                    : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)]'
                            }`}
                            title="상태 변경 (우클릭: 더 많은 옵션)"
                        >
                            <Check className="w-4 h-4" />
                        </button>

                        {/* More options button */}
                        <button
                            onClick={() => setShowMenu(!showMenu)}
                            className="absolute -right-1 -bottom-1 w-4 h-4 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 shadow-sm"
                        >
                            <ChevronDown className="w-3 h-3" />
                        </button>

                        {/* Status menu */}
                        {showMenu && (
                            <div className="absolute right-0 top-full mt-2 py-2 bg-white rounded-xl shadow-lg border border-gray-100 min-w-[140px] z-20 animate-in fade-in slide-in-from-top-2 duration-150">
                                {task.status !== 'completed' && (
                                    <button
                                        onClick={() => {
                                            onStatusChange?.(task, 'completed')
                                            setShowMenu(false)
                                        }}
                                        className="w-full flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                    >
                                        <Check className="w-4 h-4 text-green-500" />
                                        <span>완료</span>
                                    </button>
                                )}
                                {task.status !== 'postponed' && task.status !== 'completed' && (
                                    <button
                                        onClick={() => {
                                            onStatusChange?.(task, 'postponed')
                                            setShowMenu(false)
                                        }}
                                        className="w-full flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                    >
                                        <Pause className="w-4 h-4 text-amber-500" />
                                        <span>보류</span>
                                    </button>
                                )}
                                {task.status !== 'active' && (
                                    <button
                                        onClick={() => {
                                            onStatusChange?.(task, 'resumed')
                                            setShowMenu(false)
                                        }}
                                        className="w-full flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                                    >
                                        <RotateCcw className="w-4 h-4 text-blue-500" />
                                        <span>다시 시작</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <button
                        onClick={() => onAnalyze?.(task, 'socratic')}
                        className={`p-2 rounded-full transition-colors ${
                            task.analysis_completed
                                ? 'text-indigo-500 bg-indigo-50'
                                : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)]'
                        }`}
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

                    {/* Log history toggle */}
                    {hasLogs && (
                        <button
                            onClick={() => setShowLogs(!showLogs)}
                            className={`p-2 rounded-full transition-colors ${
                                showLogs
                                    ? 'text-[var(--v2-text-ink)] bg-[var(--v2-bg-paper)]'
                                    : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-[var(--v2-bg-paper)]'
                            }`}
                            title="활동 기록 보기"
                        >
                            <FileText className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Status reason display */}
            {task.status_reason && task.status !== 'active' && (
                <div className="mt-3 pl-4 pt-3 border-t border-[var(--v2-border-wash)]">
                    <p className="text-xs text-[var(--v2-text-muted)] italic">
                        "{task.status_reason}"
                    </p>
                </div>
            )}

            {/* Log history */}
            {showLogs && hasLogs && (
                <div className="mt-3 pl-4 pt-3 border-t border-[var(--v2-border-wash)]">
                    <div className="space-y-2">
                        {task.logs!.slice(-5).map(log => (
                            <div key={log.id} className="flex items-start space-x-2 text-xs">
                                <span className="text-gray-400 whitespace-nowrap">
                                    {new Date(log.timestamp).toLocaleDateString('ko-KR', {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    })}
                                </span>
                                <span className={`font-medium ${
                                    log.action === 'completed' ? 'text-green-600' :
                                    log.action === 'postponed' ? 'text-amber-600' :
                                    log.action === 'cancelled' ? 'text-red-600' :
                                    'text-gray-600'
                                }`}>
                                    {log.action === 'created' ? '생성' :
                                     log.action === 'completed' ? '완료' :
                                     log.action === 'postponed' ? '보류' :
                                     log.action === 'cancelled' ? '취소' :
                                     log.action === 'resumed' ? '재개' :
                                     log.action}
                                </span>
                                {log.reason && (
                                    <span className="text-gray-500 truncate">- {log.reason}</span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
