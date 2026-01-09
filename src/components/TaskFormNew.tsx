'use client'

import { useState, useEffect } from 'react'
import { Task, Category } from '@/lib/supabase'
import { Calendar, ArrowRight, ChevronDown, Clock, AlertCircle } from 'lucide-react'
import { getIconComponent } from './CategoryManager'
import { parseTaskInput, formatDeadline } from '@/lib/naturalLanguageParser'

interface TaskFormProps {
    onTaskAdded: (task: Task) => void
    categories: Category[]
}

export default function TaskFormNew({ onTaskAdded, categories }: TaskFormProps) {
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [category, setCategory] = useState(categories[0]?.id || 'personal')
    const [deadline, setDeadline] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isFocused, setIsFocused] = useState(false)
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
    const [parsedInfo, setParsedInfo] = useState<{ deadline?: string; priority?: number; timeString?: string }>({})

    const selectedCategory = categories.find(c => c.id === category) || categories[0]
    const SelectedIcon = getIconComponent(selectedCategory?.icon)

    useEffect(() => {
        const fullText = `${title} ${description}`.trim()
        if (fullText) {
            const parsed = parseTaskInput(fullText)
            setParsedInfo({
                deadline: parsed.deadline && !deadline ? parsed.deadline : undefined,
                priority: parsed.priority,
                timeString: parsed.timeString
            })
        } else {
            setParsedInfo({})
        }
    }, [title, description, deadline])

    useEffect(() => {
        if (parsedInfo.deadline && !deadline) {
            setDeadline(parsedInfo.deadline.split('T')[0])
        }
    }, [parsedInfo.deadline])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) return

        setIsSubmitting(true)
        try {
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
                    setShowCategoryDropdown(false)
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
                        {(parsedInfo.deadline || parsedInfo.priority || parsedInfo.timeString) && (
                            <div className="bg-[var(--v2-bg-paper)] rounded-lg p-3 border border-[var(--v2-border-wash)] space-y-2 animate-in fade-in slide-in-from-top-2">
                                <div className="flex items-center space-x-2 text-xs text-[var(--v2-text-muted)]">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    <span>자동 감지된 정보</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {parsedInfo.deadline && (
                                        <span className="flex items-center space-x-1 px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">
                                            <Calendar className="w-3 h-3" />
                                            <span>{formatDeadline(parsedInfo.deadline)}</span>
                                        </span>
                                    )}
                                    {parsedInfo.priority && (
                                        <span className="flex items-center space-x-1 px-2 py-1 bg-red-50 text-red-700 rounded text-xs">
                                            <span>우선순위: {parsedInfo.priority}</span>
                                        </span>
                                    )}
                                    {parsedInfo.timeString && (
                                        <span className="flex items-center space-x-1 px-2 py-1 bg-green-50 text-green-700 rounded text-xs">
                                            <Clock className="w-3 h-3" />
                                            <span>{parsedInfo.timeString}</span>
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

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
                        <div className="flex flex-wrap items-center gap-4">
                            {/* Category Dropdown */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                                    className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
                                    style={{ backgroundColor: `${selectedCategory?.color}10` }}
                                >
                                    <SelectedIcon
                                        className="w-4 h-4"
                                        style={{ color: selectedCategory?.color }}
                                    />
                                    <span
                                        className="text-sm font-medium"
                                        style={{ color: selectedCategory?.color }}
                                    >
                                        {selectedCategory?.name}
                                    </span>
                                    <ChevronDown className="w-4 h-4 text-gray-400" />
                                </button>

                                {showCategoryDropdown && (
                                    <div className="absolute top-full left-0 mt-2 py-2 bg-white rounded-xl shadow-lg border border-gray-100 min-w-[160px] z-10 animate-in fade-in slide-in-from-top-2 duration-150">
                                        {categories.map(cat => {
                                            const CatIcon = getIconComponent(cat.icon)
                                            return (
                                                <button
                                                    key={cat.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setCategory(cat.id)
                                                        setShowCategoryDropdown(false)
                                                    }}
                                                    className={`w-full flex items-center space-x-3 px-4 py-2 hover:bg-gray-50 transition-colors ${
                                                        category === cat.id ? 'bg-gray-50' : ''
                                                    }`}
                                                >
                                                    <div
                                                        className="w-6 h-6 rounded-md flex items-center justify-center"
                                                        style={{ backgroundColor: `${cat.color}20` }}
                                                    >
                                                        <CatIcon
                                                            className="w-3.5 h-3.5"
                                                            style={{ color: cat.color }}
                                                        />
                                                    </div>
                                                    <span className="text-sm text-gray-700">{cat.name}</span>
                                                    {category === cat.id && (
                                                        <div
                                                            className="ml-auto w-1.5 h-1.5 rounded-full"
                                                            style={{ backgroundColor: cat.color }}
                                                        />
                                                    )}
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="h-4 w-px bg-gray-200 hidden md:block" />

                            {/* Deadline */}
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
