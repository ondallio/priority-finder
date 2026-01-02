'use client'

import { useState } from 'react'
import Layout from '@/components/Layout'
import TaskFormNew from '@/components/TaskFormNew'
import TaskListNew from '@/components/TaskListNew'
import AnalysisDialogue from '@/components/AnalysisDialogue'
import WhiteNoisePlayer from '@/components/WhiteNoisePlayer'
import ClosingRitual from '@/components/ClosingRitual'
import { Task } from '@/lib/supabase'
import { ExtractInsightsOutput, McKinseyAnalysisState } from '@/agents/types'

interface AnalysisResult {
    taskId: string
    mode: 'socratic' | 'mckinsey'
    priorityScore?: number
    valueScore?: number
    insights?: ExtractInsightsOutput
    mckinseyAnalysis?: McKinseyAnalysisState
}

// 고정된 날짜 문자열 사용 (Hydration 에러 방지)
const FIXED_DATE = '2025-01-04T00:00:00.000Z'

const initialTasks: Task[] = [
    {
        id: '1',
        title: '디자인 시스템 리팩토링',
        description: '새로운 Warm Paper 톤앤매너를 적용하여 전체적인 분위기를 개선합니다.',
        category: 'have_to_do',
        priority_score: 9,
        importance_score: 5,
        urgency_score: 4,
        status: 'active',
        is_one_thing: true,
        created_at: FIXED_DATE,
        updated_at: FIXED_DATE
    },
    {
        id: '2',
        title: '사용자 인터뷰 정리',
        description: '지난 주 진행한 5명의 사용자 피드백을 기능 정의서에 반영하기.',
        category: 'have_to_do',
        priority_score: 8,
        importance_score: 4,
        urgency_score: 4,
        status: 'active',
        is_one_thing: false,
        created_at: FIXED_DATE,
        updated_at: FIXED_DATE,
        deadline: '2025-01-06T00:00:00.000Z'
    },
    {
        id: '3',
        title: '영감 수집하기',
        category: 'want_to_do',
        priority_score: 7,
        importance_score: 3,
        urgency_score: 2,
        status: 'active',
        is_one_thing: false,
        created_at: FIXED_DATE,
        updated_at: FIXED_DATE
    },
    {
        id: '4',
        title: '타입스크립트 공부',
        description: '제네릭 부분 다시 복습하기',
        category: 'want_to_do',
        priority_score: 4,
        importance_score: 4,
        urgency_score: 1,
        status: 'active',
        is_one_thing: false,
        created_at: FIXED_DATE,
        updated_at: FIXED_DATE,
        deadline: '2025-01-09T00:00:00.000Z'
    }
]

export default function Home() {
    const [selectedTask, setSelectedTask] = useState<Task | null>(null)
    const [analysisMode, setAnalysisMode] = useState<'socratic' | 'mckinsey'>('socratic')
    const [isDialogueOpen, setIsDialogueOpen] = useState(false)
    const [tasks, setTasks] = useState<Task[]>(initialTasks)

    const handleTaskAdded = (newTask: Task) => {
        setTasks(prev => [newTask, ...prev])
        // 새 Task 추가 후 자동으로 소크라테스 분석 시작
        setSelectedTask(newTask)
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
        // Update task with analysis results
        setTasks(prev => prev.map(t => {
            if (t.id !== result.taskId) return t

            const updates: Partial<Task> = {
                updated_at: new Date().toISOString()
            }

            if (result.mode === 'mckinsey' && result.mckinseyAnalysis?.priorityScore) {
                // McKinsey 분석 결과 반영
                updates.priority_score = result.mckinseyAnalysis.priorityScore.finalScore / 10 // 100점 -> 10점 스케일
                if (result.mckinseyAnalysis.priorityMatrix) {
                    updates.importance_score = result.mckinseyAnalysis.priorityMatrix.importance
                    updates.urgency_score = result.mckinseyAnalysis.priorityMatrix.urgency
                }
            } else if (result.mode === 'socratic' && result.valueScore) {
                // Socratic 분석 결과 반영 (가치 점수를 priority에 일부 반영)
                const currentPriority = t.priority_score || 5
                updates.priority_score = Math.round((currentPriority + result.valueScore) / 2 * 10) / 10
            }

            return { ...t, ...updates }
        }))
    }

    return (
        <Layout>
            <header className="mb-12 text-center animate-in fade-in duration-1000">
                <h1 className="text-4xl font-serif text-[var(--v2-text-ink)] mb-3">
                    Deep Workflow
                </h1>
                <p className="text-[var(--v2-text-muted)] font-serif italic text-sm">
                    복잡함 속에 질서를, 소음 속에 고요를.
                </p>
            </header>

            <section>
                <TaskFormNew onTaskAdded={handleTaskAdded} />
            </section>

            <section className="pt-8">
                <TaskListNew tasks={tasks} onAnalyze={handleAnalyze} onTaskUpdate={handleTaskUpdate} />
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

            {/* Floating Widgets */}
            <div className="animate-in fade-in duration-1000 delay-500">
                <WhiteNoisePlayer />
                <ClosingRitual tasks={tasks} />
            </div>
        </Layout>
    )
}
