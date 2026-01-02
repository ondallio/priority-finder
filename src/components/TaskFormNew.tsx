'use client'

import { useState } from 'react'
import { Task } from '@/lib/supabase'
import { Calendar, ArrowRight } from 'lucide-react'

interface TaskFormProps {
    onTaskAdded: (task: Task) => void
}

export default function TaskFormNew({ onTaskAdded }: TaskFormProps) {
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [category, setCategory] = useState<'have_to_do' | 'want_to_do'>('have_to_do')
    const [deadline, setDeadline] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isFocused, setIsFocused] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) return

        setIsSubmitting(true)
        try {
            // 완전한 Task 객체 생성 (타입 안전성 보장)
            const taskWithId: Task = {
                id: crypto.randomUUID(),
                title: title.trim(),
                description: description.trim() || undefined,
                category,
                deadline: deadline || undefined,
                priority_score: 0,
                importance_score: 5,
                urgency_score: 5,
                status: 'active',
                is_one_thing: false,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }

            onTaskAdded(taskWithId)

            // Reset form
            setTitle('')
            setDescription('')
            setDeadline('')
            // Keep category as is

        } catch (error) {
            console.error('Error adding task:', error)
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div
            className={`v2-card p-8 md:p-10 transition-all duration-500 ${isFocused ? 'ring-1 ring-gray-200 shadow-lg' : ''}`}
            onFocus={() => setIsFocused(true)}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                    setIsFocused(false)
                }
            }}
        >
            <form onSubmit={handleSubmit} className="space-y-8">
                <div>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="무엇을 기록하고 싶으신가요?"
                        className="v2-input-chromeless text-2xl md:text-3xl font-medium text-[var(--v2-text-ink)] placeholder-gray-300"
                        required
                        autoFocus
                    />
                </div>

                <div className="space-y-6 animate-in fade-in duration-700 slide-in-from-top-4">
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="생각나는 세부 내용이 있다면 적어주세요."
                        className="v2-input-chromeless resize-none text-lg text-[var(--v2-text-muted)] min-h-[80px]"
                        rows={1}
                        onInput={(e) => {
                            e.currentTarget.style.height = 'auto'
                            e.currentTarget.style.height = e.currentTarget.scrollHeight + 'px'
                        }}
                    />

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-4 border-t border-[var(--v2-border-wash)]">
                        <div className="flex flex-wrap items-center gap-6">
                            <div className="flex items-center space-x-4">
                                <label className="flex items-center space-x-2 cursor-pointer group">
                                    <div className={`w-2 h-2 rounded-full transition-colors ${category === 'have_to_do' ? 'bg-[var(--v2-text-ink)]' : 'bg-gray-200 group-hover:bg-gray-300'}`} />
                                    <input
                                        type="radio"
                                        name="category"
                                        value="have_to_do"
                                        checked={category === 'have_to_do'}
                                        onChange={() => setCategory('have_to_do')}
                                        className="hidden"
                                    />
                                    <span className={`text-sm transition-colors ${category === 'have_to_do' ? 'text-[var(--v2-text-ink)] font-medium' : 'text-gray-400 group-hover:text-gray-500'}`}>
                                        해야 할 일
                                    </span>
                                </label>
                                <label className="flex items-center space-x-2 cursor-pointer group">
                                    <div className={`w-2 h-2 rounded-full transition-colors ${category === 'want_to_do' ? 'bg-[var(--v2-text-ink)]' : 'bg-gray-200 group-hover:bg-gray-300'}`} />
                                    <input
                                        type="radio"
                                        name="category"
                                        value="want_to_do"
                                        checked={category === 'want_to_do'}
                                        onChange={() => setCategory('want_to_do')}
                                        className="hidden"
                                    />
                                    <span className={`text-sm transition-colors ${category === 'want_to_do' ? 'text-[var(--v2-text-ink)] font-medium' : 'text-gray-400 group-hover:text-gray-500'}`}>
                                        하고 싶은 일
                                    </span>
                                </label>
                            </div>

                            <div className="h-4 w-px bg-gray-200 hidden md:block" />

                            <div className="flex items-center space-x-2 group cursor-pointer relative">
                                <Calendar className="w-4 h-4 text-gray-400 group-hover:text-[var(--v2-accent-sage)] transition-colors" />
                                <input
                                    type="date"
                                    value={deadline}
                                    onChange={(e) => setDeadline(e.target.value)}
                                    className="v2-conn-sans text-sm text-gray-400 focus:text-[var(--v2-text-ink)] bg-transparent outline-none cursor-pointer"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={!title.trim() || isSubmitting}
                            className={`v2-btn-calm flex items-center space-x-2 ${(!title.trim() || isSubmitting) ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            <span>기록하기</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </form>
        </div>
    )
}
