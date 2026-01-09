'use client'

import { useState } from 'react'
import { Task, TaskLog } from '@/lib/supabase'
import { X, Check, Pause, Ban, RotateCcw, Clock, FileText } from 'lucide-react'

type StatusAction = 'completed' | 'postponed' | 'cancelled' | 'resumed'

interface StatusChangeModalProps {
    isOpen: boolean
    onClose: () => void
    task: Task
    action: StatusAction
    onConfirm: (updatedTask: Task) => void
}

const actionConfig: Record<StatusAction, {
    title: string
    subtitle: string
    placeholder: string
    icon: typeof Check
    color: string
    buttonText: string
}> = {
    completed: {
        title: '완료',
        subtitle: '이 일을 마무리하며 느낀 점이 있나요?',
        placeholder: '완료 소감, 배운 점, 다음에 참고할 사항 등...',
        icon: Check,
        color: '#22c55e',
        buttonText: '완료로 표시'
    },
    postponed: {
        title: '보류',
        subtitle: '어떤 이유로 보류하게 되었나요?',
        placeholder: '우선순위 변경, 외부 요인, 정보 부족, 에너지 부족...',
        icon: Pause,
        color: '#f59e0b',
        buttonText: '보류로 변경'
    },
    cancelled: {
        title: '취소',
        subtitle: '이 일을 취소하는 이유는 무엇인가요?',
        placeholder: '더 이상 필요하지 않음, 다른 방식으로 해결됨...',
        icon: Ban,
        color: '#ef4444',
        buttonText: '취소로 변경'
    },
    resumed: {
        title: '다시 시작',
        subtitle: '다시 시작하게 된 계기가 있나요?',
        placeholder: '상황 변화, 새로운 동기 부여, 우선순위 재조정...',
        icon: RotateCcw,
        color: '#3b82f6',
        buttonText: '다시 활성화'
    }
}

export default function StatusChangeModal({
    isOpen,
    onClose,
    task,
    action,
    onConfirm
}: StatusChangeModalProps) {
    const [reason, setReason] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    if (!isOpen) return null

    const config = actionConfig[action]
    const Icon = config.icon

    const handleSubmit = () => {
        setIsSubmitting(true)

        const newLog: TaskLog = {
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            action: action,
            reason: reason.trim() || undefined
        }

        const newStatus = action === 'resumed' ? 'active' : action

        const updatedTask: Task = {
            ...task,
            status: newStatus as Task['status'],
            status_reason: reason.trim() || undefined,
            updated_at: new Date().toISOString(),
            logs: [...(task.logs || []), newLog]
        }

        onConfirm(updatedTask)
        setReason('')
        setIsSubmitting(false)
        onClose()
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/20 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="p-6 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center"
                                style={{ backgroundColor: `${config.color}15` }}
                            >
                                <Icon className="w-5 h-5" style={{ color: config.color }} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">{config.title}</h2>
                                <p className="text-sm text-gray-500">{task.title}</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-4">
                    <p className="text-gray-600 font-serif">{config.subtitle}</p>

                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={config.placeholder}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none text-gray-700"
                        rows={4}
                        autoFocus
                    />

                    {/* Previous logs preview */}
                    {task.logs && task.logs.length > 0 && (
                        <div className="pt-4 border-t border-gray-100">
                            <div className="flex items-center space-x-2 text-xs text-gray-400 mb-2">
                                <Clock className="w-3 h-3" />
                                <span>이전 기록</span>
                            </div>
                            <div className="space-y-2 max-h-32 overflow-y-auto">
                                {task.logs.slice(-3).map(log => (
                                    <div key={log.id} className="text-xs text-gray-500 flex items-start space-x-2">
                                        <span className="text-gray-400 whitespace-nowrap">
                                            {new Date(log.timestamp).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}
                                        </span>
                                        <span className="font-medium">{log.action}</span>
                                        {log.reason && <span className="text-gray-400">- {log.reason}</span>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-100 bg-gray-50 flex space-x-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-2.5 text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
                    >
                        취소
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="flex-1 py-2.5 text-white rounded-xl transition-colors flex items-center justify-center space-x-2"
                        style={{ backgroundColor: config.color }}
                    >
                        <Icon className="w-4 h-4" />
                        <span>{config.buttonText}</span>
                    </button>
                </div>
            </div>
        </div>
    )
}

// 로그 히스토리 보기 컴포넌트
export function TaskLogHistory({ logs }: { logs: TaskLog[] }) {
    if (!logs || logs.length === 0) return null

    const actionLabels: Record<TaskLog['action'], string> = {
        created: '생성',
        started: '시작',
        paused: '일시정지',
        completed: '완료',
        postponed: '보류',
        cancelled: '취소',
        resumed: '재개'
    }

    const actionColors: Record<TaskLog['action'], string> = {
        created: '#6366f1',
        started: '#3b82f6',
        paused: '#f59e0b',
        completed: '#22c55e',
        postponed: '#f59e0b',
        cancelled: '#ef4444',
        resumed: '#3b82f6'
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center space-x-2 text-sm text-gray-500">
                <FileText className="w-4 h-4" />
                <span>활동 기록</span>
            </div>
            <div className="space-y-2 pl-2 border-l-2 border-gray-100">
                {logs.map(log => (
                    <div key={log.id} className="pl-4 py-1">
                        <div className="flex items-center space-x-2">
                            <div
                                className="w-2 h-2 rounded-full -ml-5"
                                style={{ backgroundColor: actionColors[log.action] }}
                            />
                            <span
                                className="text-xs font-medium px-2 py-0.5 rounded"
                                style={{
                                    backgroundColor: `${actionColors[log.action]}15`,
                                    color: actionColors[log.action]
                                }}
                            >
                                {actionLabels[log.action]}
                            </span>
                            <span className="text-xs text-gray-400">
                                {new Date(log.timestamp).toLocaleDateString('ko-KR', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })}
                            </span>
                        </div>
                        {log.reason && (
                            <p className="text-sm text-gray-600 mt-1 ml-1">{log.reason}</p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}
