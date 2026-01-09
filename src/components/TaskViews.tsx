'use client'

import { Task, Category } from '@/lib/supabase'
import { getIconComponent } from './CategoryManager'
import { Brain } from 'lucide-react'
import { TaskCard, TaskCardProps } from './TaskListNew'

type ViewMode = 'list' | 'kanban' | 'timeline' | 'calendar'

interface TaskViewsProps {
    tasks: Task[]
    categories: Category[]
    viewMode: ViewMode
    setViewMode: (mode: ViewMode) => void
    onAnalyze: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate: (task: Task) => void
    onStatusChange: (task: Task, action: 'completed' | 'postponed' | 'cancelled' | 'resumed') => void
    cardSize: 'small' | 'medium' | 'large'
}

export function TaskViews({
    tasks,
    categories,
    viewMode,
    setViewMode,
    onAnalyze,
    onTaskUpdate,
    onStatusChange,
    cardSize
}: TaskViewsProps) {
    const categoryMap = new Map(categories.map(c => [c.id, c]))

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <ViewToggle currentMode={viewMode} setMode={setViewMode} />
                <CardSizeToggle currentSize={cardSize} setCardSize={(window as any).setCardSize} />
            </div>
            
            {viewMode === 'list' && (
                <ListView
                    tasks={tasks}
                    categories={categories}
                    categoryMap={categoryMap}
                    onAnalyze={onAnalyze}
                    onTaskUpdate={onTaskUpdate}
                    onStatusChange={onStatusChange}
                    cardSize={cardSize}
                />
            )}
            
            {viewMode === 'kanban' && (
                <KanbanView
                    tasks={tasks}
                    categoryMap={categoryMap}
                    onAnalyze={onAnalyze}
                    onTaskUpdate={onTaskUpdate}
                    onStatusChange={onStatusChange}
                    cardSize={cardSize}
                />
            )}
            
            {viewMode === 'timeline' && (
                <TimelineView
                    tasks={tasks}
                    categoryMap={categoryMap}
                    onAnalyze={onAnalyze}
                    onTaskUpdate={onTaskUpdate}
                    onStatusChange={onStatusChange}
                    cardSize={cardSize}
                />
            )}
            
            {viewMode === 'calendar' && (
                <CalendarView
                    tasks={tasks}
                    categoryMap={categoryMap}
                    onAnalyze={onAnalyze}
                    onTaskUpdate={onTaskUpdate}
                    onStatusChange={onStatusChange}
                />
            )}
        </div>
    )
}

interface ViewToggleProps {
    currentMode: ViewMode
    setMode: (mode: ViewMode) => void
}

interface CardSizeToggleProps {
    currentSize: 'small' | 'medium' | 'large'
    setCardSize: (size: 'small' | 'medium' | 'large') => void
}

function CardSizeToggle({ currentSize, setCardSize }: CardSizeToggleProps) {
    const sizes: { size: 'small' | 'medium' | 'large'; label: string }[] = [
        { size: 'small', label: '작게' },
        { size: 'medium', label: '중간' },
        { size: 'large', label: '크게' },
    ]

    return (
        <div className="flex items-center space-x-1 bg-[var(--v2-bg-paper)] p-1 rounded-lg border border-[var(--v2-border-wash)]">
            {sizes.map(({ size, label }) => (
                <button
                    key={size}
                    onClick={() => setCardSize(size)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                        currentSize === size
                            ? 'bg-white text-[var(--v2-text-ink)] shadow-sm'
                            : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)]'
                    }`}
                >
                    {label}
                </button>
            ))}
        </div>
    )
}

function ViewToggle({ currentMode, setMode }: ViewToggleProps) {
    const modes: { mode: ViewMode; label: string; icon: string }[] = [
        { mode: 'list', label: '리스트', icon: 'List' },
        { mode: 'kanban', label: '칸반', icon: 'Columns' },
        { mode: 'timeline', label: '타임라인', icon: 'Clock' },
        { mode: 'calendar', label: '캘린더', icon: 'Calendar' },
    ]

    return (
        <div className="flex items-center space-x-2 bg-[var(--v2-bg-paper)] p-1.5 rounded-xl border border-[var(--v2-border-wash)]">
            {modes.map(({ mode, label, icon }) => {
                const Icon = getIconComponent(icon)
                return (
                    <button
                        key={mode}
                        onClick={() => setMode(mode)}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            currentMode === mode
                                ? 'bg-white text-[var(--v2-text-ink)] shadow-sm'
                                : 'text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-white/50'
                        }`}
                    >
                        <Icon className="w-4 h-4" />
                        <span>{label}</span>
                    </button>
                )
            })}
        </div>
    )
}

interface ListViewProps {
    tasks: Task[]
    categories: Category[]
    categoryMap: Map<string, Category>
    onAnalyze: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate: (task: Task) => void
    onStatusChange: (task: Task, action: 'completed' | 'postponed' | 'cancelled' | 'resumed') => void
    cardSize: 'small' | 'medium' | 'large'
}

function ListView({
    tasks,
    categories,
    categoryMap,
    onAnalyze,
    onTaskUpdate,
    onStatusChange,
    cardSize
}: ListViewProps) {
    const groupedTasks = {
        focus: tasks.filter(t => t.priority_score >= 8).sort((a, b) => b.priority_score - a.priority_score),
        upcoming: tasks.filter(t => t.priority_score < 8).sort((a, b) => b.priority_score - a.priority_score)
    }

    return (
        <div className="space-y-8">
            {groupedTasks.focus.length > 0 && (
                <TaskGroup
                    label="Today's Focus"
                    tasks={groupedTasks.focus}
                    categoryMap={categoryMap}
                    isFocus
                    onAnalyze={onAnalyze}
                    onTaskUpdate={onTaskUpdate}
                    onStatusChange={onStatusChange}
                    cardSize={cardSize}
                />
            )}
            {groupedTasks.upcoming.length > 0 && (
                <TaskGroup
                    label="Upcoming"
                    tasks={groupedTasks.upcoming}
                    categoryMap={categoryMap}
                    isFocus={false}
                    onAnalyze={onAnalyze}
                    onTaskUpdate={onTaskUpdate}
                    onStatusChange={onStatusChange}
                    cardSize={cardSize}
                />
            )}
        </div>
    )
}

interface TaskGroupProps {
    label: string
    tasks: Task[]
    categoryMap: Map<string, Category>
    isFocus: boolean
    onAnalyze: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate: (task: Task) => void
    onStatusChange: (task: Task, action: 'completed' | 'postponed' | 'cancelled' | 'resumed') => void
    cardSize: 'small' | 'medium' | 'large'
}

function TaskGroup({ label, tasks, categoryMap, isFocus, onAnalyze, onTaskUpdate, onStatusChange, cardSize }: TaskGroupProps) {
    const sizeClasses = {
        small: 'p-3',
        medium: 'p-4',
        large: 'p-6'
    }

    const fontSizeClasses = {
        small: 'text-sm',
        medium: 'text-base',
        large: 'text-xl'
    }

    return (
        <div className="space-y-4">
            <h2 className="text-sm font-semibold text-[var(--v2-text-muted)] uppercase tracking-widest">
                {label} · {tasks.length}
            </h2>
            <div className={`grid ${isFocus ? 'gap-4' : 'gap-3'}`}>
                {tasks.map(task => (
                    <div
                        key={task.id}
                        className={`bg-[var(--v2-bg-card)] rounded-xl transition-all duration-300 hover:shadow-md ${sizeClasses[cardSize]}`}
                    >
                        <TaskCard
                            task={task}
                            category={categoryMap.get(task.category)}
                            isFocus={isFocus}
                            onAnalyze={onAnalyze}
                            onTaskUpdate={onTaskUpdate}
                            onStatusChange={onStatusChange}
                            isTimerActive={false}
                            isTimerRunning={false}
                            timerProgress={0}
                            timeLeft={25 * 60}
                            onStartTimer={() => {}}
                            onResetTimer={() => {}}
                        />
                    </div>
                ))}
            </div>
        </div>
    )
}

interface KanbanViewProps {
    tasks: Task[]
    categoryMap: Map<string, Category>
    onAnalyze: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate: (task: Task) => void
    onStatusChange: (task: Task, action: 'completed' | 'postponed' | 'cancelled' | 'resumed') => void
    cardSize: 'small' | 'medium' | 'large'
}

function KanbanView({ tasks, categoryMap, onAnalyze, onTaskUpdate, onStatusChange, cardSize }: KanbanViewProps) {
    const columns = [
        { status: 'active', label: '진행 중', color: 'bg-blue-100 text-blue-700' },
        { status: 'postponed', label: '보류', color: 'bg-amber-100 text-amber-700' },
        { status: 'completed', label: '완료', color: 'bg-green-100 text-green-700' }
    ] as const

    return (
        <div className="grid grid-cols-3 gap-4">
            {columns.map(column => (
                <div key={column.status} className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className={`px-3 py-1 rounded-full text-sm font-medium ${column.color}`}>
                            {column.label}
                        </h3>
                        <span className="text-sm text-[var(--v2-text-muted)]">
                            {tasks.filter(t => t.status === column.status).length}
                        </span>
                    </div>
                    <div className="space-y-3 min-h-[200px]">
                        {tasks.filter(t => t.status === column.status).map(task => (
                            <KanbanCard
                                key={task.id}
                                task={task}
                                category={categoryMap.get(task.category)}
                                onAnalyze={onAnalyze}
                                onStatusChange={onStatusChange}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    )
}

interface KanbanCardProps {
    task: Task
    category?: Category
    onAnalyze: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onStatusChange: (task: Task, action: 'completed' | 'postponed' | 'cancelled' | 'resumed') => void
}

function KanbanCard({ task, category, onAnalyze, onStatusChange }: KanbanCardProps) {
    const CategoryIcon = category ? getIconComponent(category.icon) : null

    return (
        <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all cursor-move border border-[var(--v2-border-wash)]">
            <h4 className="text-[var(--v2-text-ink)] font-medium mb-2">{task.title}</h4>
            <div className="flex items-center justify-between">
                {category && CategoryIcon && (
                    <div className="flex items-center space-x-1">
                        <CategoryIcon className="w-3 h-3" style={{ color: category.color }} />
                        <span className="text-xs text-[var(--v2-text-muted)]">{category.name}</span>
                    </div>
                )}
                <div className="flex items-center space-x-1">
                    <button
                        onClick={() => onAnalyze(task, 'socratic')}
                        className="p-1.5 text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] rounded hover:bg-[var(--v2-bg-paper)] transition-colors"
                    >
                        <Brain className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>
            {task.deadline && (
                <div className="mt-2 text-xs text-[var(--v2-text-muted)] v2-conn-sans">
                    {new Date(task.deadline).toLocaleDateString('ko-KR')}
                </div>
            )}
        </div>
    )
}

interface TimelineViewProps {
    tasks: Task[]
    categoryMap: Map<string, Category>
    onAnalyze: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate: (task: Task) => void
    onStatusChange: (task: Task, action: 'completed' | 'postponed' | 'cancelled' | 'resumed') => void
    cardSize: 'small' | 'medium' | 'large'
}

function TimelineView({ tasks, categoryMap, onAnalyze, onTaskUpdate, onStatusChange, cardSize }: TimelineViewProps) {
    const sortedTasks = [...tasks]
        .filter(t => t.deadline || t.created_at)
        .sort((a, b) => {
            const dateA = new Date(a.deadline || a.created_at)
            const dateB = new Date(b.deadline || b.created_at)
            return dateA.getTime() - dateB.getTime()
        })

    const groupedByDate = sortedTasks.reduce((acc, task) => {
        const date = new Date(task.deadline || task.created_at).toISOString().split('T')[0]
        if (!acc[date]) acc[date] = []
        acc[date].push(task)
        return acc
    }, {} as Record<string, Task[]>)

    return (
        <div className="space-y-6">
            {Object.entries(groupedByDate).map(([date, dateTasks]) => (
                <TimelineDay
                    key={date}
                    date={date}
                    tasks={dateTasks}
                    categoryMap={categoryMap}
                    onAnalyze={onAnalyze}
                    onTaskUpdate={onTaskUpdate}
                    onStatusChange={onStatusChange}
                />
            ))}
        </div>
    )
}

interface TimelineDayProps {
    date: string
    tasks: Task[]
    categoryMap: Map<string, Category>
    onAnalyze: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate: (task: Task) => void
    onStatusChange: (task: Task, action: 'completed' | 'postponed' | 'cancelled' | 'resumed') => void
}

function TimelineDay({ date, tasks, categoryMap, onAnalyze, onTaskUpdate, onStatusChange }: TimelineDayProps) {
    const dateObj = new Date(date)
    const isToday = date === new Date().toISOString().split('T')[0]

    return (
        <div className="flex space-x-4">
            <div className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                    isToday ? 'bg-[var(--v2-text-ink)] text-white' : 'bg-[var(--v2-bg-paper)] text-[var(--v2-text-ink)]'
                }`}>
                    {dateObj.getDate()}
                </div>
                <div className={`w-0.5 flex-1 ${isToday ? 'bg-[var(--v2-text-ink)]' : 'bg-[var(--v2-border-wash)]'}`} />
            </div>
            <div className="flex-1 space-y-3">
                {tasks.map(task => (
                    <div
                        key={task.id}
                        className={`bg-[var(--v2-bg-card)] rounded-xl p-4 border border-[var(--v2-border-wash)] hover:shadow-md transition-all ${
                            task.status === 'completed' ? 'opacity-60' : ''
                        }`}
                    >
                        <TaskCard
                            task={task}
                            category={categoryMap.get(task.category)}
                            isFocus={false}
                            onAnalyze={onAnalyze}
                            onTaskUpdate={onTaskUpdate}
                            onStatusChange={onStatusChange}
                            isTimerActive={false}
                            isTimerRunning={false}
                            timerProgress={0}
                            timeLeft={25 * 60}
                            onStartTimer={() => {}}
                            onResetTimer={() => {}}
                        />
                    </div>
                ))}
            </div>
        </div>
    )
}

interface CalendarViewProps {
    tasks: Task[]
    categoryMap: Map<string, Category>
    onAnalyze: (task: Task, mode: 'socratic' | 'mckinsey') => void
    onTaskUpdate: (task: Task) => void
    onStatusChange: (task: Task, action: 'completed' | 'postponed' | 'cancelled' | 'resumed') => void
}

function CalendarView({ tasks, categoryMap, onAnalyze, onTaskUpdate, onStatusChange }: CalendarViewProps) {
    const today = new Date()
    const currentMonth = today.getMonth()
    const currentYear = today.getFullYear()

    const firstDay = new Date(currentYear, currentMonth, 1)
    const lastDay = new Date(currentYear, currentMonth + 1, 0)
    const startDate = new Date(firstDay)
    startDate.setDate(startDate.getDate() - firstDay.getDay())

    const days = []
    let currentDate = new Date(startDate)
    
    while (currentDate <= lastDay || currentDate.getDay() !== 0) {
        days.push(new Date(currentDate))
        currentDate.setDate(currentDate.getDate() + 1)
    }

    const getTasksForDate = (date: Date) => {
        const dateStr = date.toISOString().split('T')[0]
        return tasks.filter(t => 
            (t.deadline && t.deadline.startsWith(dateStr)) ||
            (t.created_at && t.created_at.startsWith(dateStr))
        )
    }

    const monthNames = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월']

    return (
        <div className="bg-[var(--v2-bg-card)] rounded-xl border border-[var(--v2-border-wash)] p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-serif text-[var(--v2-text-ink)]">
                    {currentYear}년 {monthNames[currentMonth]}
                </h2>
            </div>

            <div className="grid grid-cols-7 gap-2">
                {['일', '월', '화', '수', '목', '금', '토'].map(day => (
                    <div key={day} className="text-center text-sm font-medium text-[var(--v2-text-muted)] py-2">
                        {day}
                    </div>
                ))}
                
                {days.map((date, idx) => {
                    const isCurrentMonth = date.getMonth() === currentMonth
                    const isToday = date.toDateString() === today.toDateString()
                    const dayTasks = getTasksForDate(date)
                    const isOtherMonth = !isCurrentMonth

                    return (
                        <div
                            key={idx}
                            className={`aspect-square rounded-lg p-1 border ${
                                isToday ? 'border-[var(--v2-text-ink)] bg-[var(--v2-text-ink)] text-white' :
                                isOtherMonth ? 'border-transparent opacity-30' :
                                'border-[var(--v2-border-wash)] bg-white'
                            }`}
                        >
                            <div className={`text-xs font-medium ${isToday ? 'text-white' : ''}`}>
                                {date.getDate()}
                            </div>
                            <div className="space-y-1 mt-1">
                                {dayTasks.slice(0, 2).map(task => (
                                    <div
                                        key={task.id}
                                        className={`text-xs truncate rounded px-1 ${
                                            task.status === 'completed' ? 'bg-green-100 text-green-700' :
                                            task.priority_score >= 8 ? 'bg-red-100 text-red-700' :
                                            'bg-gray-100 text-gray-700'
                                        }`}
                                        title={task.title}
                                    >
                                        {task.title}
                                    </div>
                                ))}
                                {dayTasks.length > 2 && (
                                    <div className="text-xs text-[var(--v2-text-muted)]">
                                        +{dayTasks.length - 2}
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
