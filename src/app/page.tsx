'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import TaskFormNew from '@/components/TaskFormNew'
import TaskListNew from '@/components/TaskListNew'
import AnalysisDialogue from '@/components/AnalysisDialogue'
import WhiteNoisePlayer from '@/components/WhiteNoisePlayer'
import ClosingRitual from '@/components/ClosingRitual'
import CategoryManager from '@/components/CategoryManager'
import StatusChangeModal from '@/components/StatusChangeModal'
import ProductivityDashboard from '@/components/ProductivityDashboard'
import { GamificationProvider, useGamification } from '@/contexts/GamificationContext'
import { Confetti } from '@/components/GamificationEffects'
import { Task, Category, DEFAULT_CATEGORIES } from '@/lib/supabase'
import { ExtractInsightsOutput, McKinseyAnalysisState } from '@/agents/types'
import { BarChart3 } from 'lucide-react'

interface AnalysisResult {
    taskId: string
    mode: 'socratic' | 'mckinsey'
    priorityScore?: number
    valueScore?: number
    insights?: ExtractInsightsOutput
    mckinseyAnalysis?: McKinseyAnalysisState
}

type StatusAction = 'completed' | 'postponed' | 'cancelled' | 'resumed'

const FIXED_DATE = '2025-01-04T00:00:00.000Z'

const initialTasks: Task[] = [
    {
        id: '1',
        title: '디자인 시스템 리팩토링',
        description: '새로운 Warm Paper 톤앤매너를 적용하여 전체적인 분위기를 개선합니다.',
        category: 'work',
        priority_score: 9,
        importance_score: 5,
        urgency_score: 4,
        status: 'active',
        is_one_thing: true,
        created_at: FIXED_DATE,
        updated_at: FIXED_DATE,
        logs: [{ id: '1-1', timestamp: FIXED_DATE, action: 'created' as const }]
    },
    {
        id: '2',
        title: '사용자 인터뷰 정리',
        description: '지난 주 진행한 5명의 사용자 피드백을 기능 정의서에 반영하기.',
        category: 'work',
        priority_score: 8,
        importance_score: 4,
        urgency_score: 4,
        status: 'active',
        is_one_thing: false,
        created_at: FIXED_DATE,
        updated_at: FIXED_DATE,
        deadline: '2025-01-06T00:00:00.000Z',
        logs: [{ id: '2-1', timestamp: FIXED_DATE, action: 'created' as const }]
    },
    {
        id: '3',
        title: '영감 수집하기',
        category: 'personal',
        priority_score: 7,
        importance_score: 3,
        urgency_score: 2,
        status: 'active',
        is_one_thing: false,
        created_at: FIXED_DATE,
        updated_at: FIXED_DATE,
        logs: [{ id: '3-1', timestamp: FIXED_DATE, action: 'created' as const }]
    },
    {
        id: '4',
        title: '타입스크립트 공부',
        description: '제네릭 부분 다시 복습하기',
        category: 'study',
        priority_score: 4,
        importance_score: 4,
        urgency_score: 1,
        status: 'active',
        is_one_thing: false,
        created_at: FIXED_DATE,
        updated_at: FIXED_DATE,
        deadline: '2025-01-09T00:00:00.000Z',
        logs: [{ id: '4-1', timestamp: FIXED_DATE, action: 'created' as const }]
    }
]

export default function Home() {
    const [selectedTask, setSelectedTask] = useState<Task | null>(null)
    const [analysisMode, setAnalysisMode] = useState<'socratic' | 'mckinsey'>('socratic')
    const [isDialogueOpen, setIsDialogueOpen] = useState(false)
    const [tasks, setTasks] = useState<Task[]>(initialTasks)
    const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES)
    const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false)
    const [statusChangeTask, setStatusChangeTask] = useState<Task | null>(null)
    const [statusChangeAction, setStatusChangeAction] = useState<StatusAction>('completed')
    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false)
    const [showDashboard, setShowDashboard] = useState(false)
    const [showConfetti, setShowConfetti] = useState(false)
    const [isMounted, setIsMounted] = useState(false)

    useEffect(() => {
        setIsMounted(true)
    }, [])

    const handleTaskAdded = (newTask: Task) => {
        const taskWithLog: Task = {
            ...newTask,
            logs: [{
                id: crypto.randomUUID(),
                timestamp: new Date().toISOString(),
                action: 'created'
            }]
        }
        setTasks(prev => [taskWithLog, ...prev])
        setSelectedTask(taskWithLog)
        setAnalysisMode('socratic')
        setIsDialogueOpen(true)
    }

    const handleTaskUpdate = (updatedTask: Task) => {
        setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t))
    }

    const handleAnalyze = (task: Task, mode: 'socratic' | 'mckinsey') => {
        setSelectedTask(task)
        setAnalysisMode(mode)
        setIsDialogueOpen(true)
    }

    const handleAnalysisComplete = (result: AnalysisResult) => {
        setTasks(prev => prev.map(t => {
            if (t.id !== result.taskId) return t

            const updates: Partial<Task> = {
                updated_at: new Date().toISOString(),
                analysis_completed: true
            }

            if (result.mode === 'mckinsey' && result.mckinseyAnalysis?.priorityScore) {
                updates.priority_score = result.mckinseyAnalysis.priorityScore.finalScore / 10
                if (result.mckinseyAnalysis.priorityMatrix) {
                    updates.importance_score = result.mckinseyAnalysis.priorityMatrix.importance
                    updates.urgency_score = result.mckinseyAnalysis.priorityMatrix.urgency
                }
            } else if (result.mode === 'socratic' && result.valueScore) {
                const currentPriority = t.priority_score || 5
                updates.priority_score = Math.round((currentPriority + result.valueScore) / 2 * 10) / 10
            }

            return { ...t, ...updates }
        }))
    }

    const handleCategoriesChange = (newCategories: Category[]) => {
        setCategories(newCategories)
    }

    const handleStatusChange = (task: Task, action: StatusAction) => {
        setStatusChangeTask(task)
        setStatusChangeAction(action)
        setIsStatusModalOpen(true)
    }

    const handleStatusConfirm = (updatedTask: Task) => {
        setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t))
    }

    if (!isMounted) {
        return (
            <Layout>
                <div className="min-h-screen flex items-center justify-center">
                    <div className="text-center">
                        <div className="animate-spin w-8 h-8 border-2 border-gray-300 border-t-[var(--v2-text-ink)] rounded-full mx-auto mb-4"></div>
                        <p className="text-[var(--v2-text-muted)]">로딩 중...</p>
                    </div>
                </div>
            </Layout>
        )
    }

    return (
        <GamificationProvider tasks={tasks}>
            <AppBody 
                selectedTask={selectedTask}
                setSelectedTask={setSelectedTask}
                analysisMode={analysisMode}
                setAnalysisMode={setAnalysisMode}
                isDialogueOpen={isDialogueOpen}
                setIsDialogueOpen={setIsDialogueOpen}
                tasks={tasks}
                setTasks={setTasks}
                categories={categories}
                setCategories={setCategories}
                isCategoryManagerOpen={isCategoryManagerOpen}
                setIsCategoryManagerOpen={setIsCategoryManagerOpen}
                statusChangeTask={statusChangeTask}
                setStatusChangeTask={setStatusChangeTask}
                statusChangeAction={statusChangeAction}
                setStatusChangeAction={setStatusChangeAction}
                isStatusModalOpen={isStatusModalOpen}
                setIsStatusModalOpen={setIsStatusModalOpen}
                showDashboard={showDashboard}
                setShowDashboard={setShowDashboard}
                showConfetti={showConfetti}
                setShowConfetti={setShowConfetti}
                handleTaskAdded={handleTaskAdded}
                handleTaskUpdate={handleTaskUpdate}
                handleAnalyze={handleAnalyze}
                handleAnalysisComplete={handleAnalysisComplete}
                handleCategoriesChange={handleCategoriesChange}
                handleStatusChange={handleStatusChange}
                handleStatusConfirm={handleStatusConfirm}
            />
        </GamificationProvider>
    )
}

function AppBody({
    selectedTask,
    setSelectedTask,
    analysisMode,
    setAnalysisMode,
    isDialogueOpen,
    setIsDialogueOpen,
    tasks,
    setTasks,
    categories,
    setCategories,
    isCategoryManagerOpen,
    setIsCategoryManagerOpen,
    statusChangeTask,
    setStatusChangeTask,
    statusChangeAction,
    setStatusChangeAction,
    isStatusModalOpen,
    setIsStatusModalOpen,
    showDashboard,
    setShowDashboard,
    showConfetti,
    setShowConfetti,
    handleTaskAdded,
    handleTaskUpdate,
    handleAnalyze,
    handleAnalysisComplete,
    handleCategoriesChange,
    handleStatusChange,
    handleStatusConfirm
}: any) {
    const { addXP } = useGamification()

    const handleTaskComplete = (task: Task) => {
        addXP(25)
        setShowConfetti(true)
        setTimeout(() => setShowConfetti(false), 2000)
    }

    const handleStatusConfirmWithXP = (updatedTask: Task) => {
        if (updatedTask.status === 'completed') {
            handleTaskComplete(updatedTask)
        }
        handleStatusConfirm(updatedTask)
    }

    return (
        <Layout>
            <Confetti isActive={showConfetti} />
            <HomeHeader 
                showDashboard={showDashboard}
                setShowDashboard={setShowDashboard}
            />
            
            {showDashboard && (
                <section className="mb-8 pb-8 border-b border-[var(--v2-border-wash)] animate-in fade-in slide-in-from-top-4 duration-300">
                    <ProductivityDashboard tasks={tasks} categories={categories} />
                </section>
            )}

            <section>
                <TaskFormNew onTaskAdded={handleTaskAdded} categories={categories} />
            </section>

            <section className="pt-8">
                <TaskListNew
                    tasks={tasks}
                    categories={categories}
                    onAnalyze={handleAnalyze}
                    onTaskUpdate={handleTaskUpdate}
                    onOpenCategoryManager={() => setIsCategoryManagerOpen(true)}
                    onStatusChange={handleStatusChange}
                />
            </section>

            {selectedTask && (
                <AnalysisDialogue
                    isOpen={isDialogueOpen}
                    onClose={() => setIsDialogueOpen(false)}
                    task={selectedTask}
                    mode={analysisMode}
                    onAnalysisComplete={handleAnalysisComplete}
                />
            )}

            <CategoryManager
                categories={categories}
                onCategoriesChange={handleCategoriesChange}
                isOpen={isCategoryManagerOpen}
                onClose={() => setIsCategoryManagerOpen(false)}
            />

            {statusChangeTask && (
                <StatusChangeModal
                    isOpen={isStatusModalOpen}
                    onClose={() => setIsStatusModalOpen(false)}
                    task={statusChangeTask}
                    action={statusChangeAction}
                    onConfirm={handleStatusConfirmWithXP}
                />
            )}

            <div className="animate-in fade-in duration-1000 delay-500">
                <WhiteNoisePlayer />
                <ClosingRitual tasks={tasks} />
            </div>
        </Layout>
    )
}

function HomeHeader({ showDashboard, setShowDashboard }: { showDashboard: boolean; setShowDashboard: (show: boolean) => void }) {
    const { state: gamificationState } = useGamification()

    return (
        <header className="mb-12 text-center animate-in fade-in duration-1000">
            <div className="flex items-center justify-between mb-3">
                <div className="flex-1" />
                <h1 className="text-4xl font-serif text-[var(--v2-text-ink)] flex-1 text-center">
                    Deep Workflow
                </h1>
                <div className="flex-1 flex items-center justify-end space-x-2">
                    <div className="bg-[var(--v2-bg-paper)] px-3 py-1.5 rounded-lg border border-[var(--v2-border-wash)]">
                        <span className="text-xs text-[var(--v2-text-muted)]">LV.</span>
                        <span className="text-sm font-bold text-[var(--v2-text-ink)]">{gamificationState.level}</span>
                    </div>
                    <button
                        onClick={() => setShowDashboard(!showDashboard)}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                            showDashboard 
                                ? 'bg-[var(--v2-text-ink)] text-white' 
                                : 'bg-[var(--v2-bg-paper)] text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)]'
                        }`}
                    >
                        <BarChart3 className="w-4 h-4" />
                        <span className="text-sm">통계</span>
                    </button>
                </div>
            </div>
            <p className="text-[var(--v2-text-muted)] font-serif italic text-sm">
                복잡함 속에 질서를, 소음 속에 고요를.
            </p>
        </header>
    )
}
