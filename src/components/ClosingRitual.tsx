'use client'

import { useState } from 'react'
import { Task } from '@/lib/supabase'
import { LogOut, Sun, Moon, CheckCircle } from 'lucide-react'

interface ClosingRitualProps {
    tasks: Task[]
}

export default function ClosingRitual({ tasks }: ClosingRitualProps) {
    const [isClosing, setIsClosing] = useState(false)
    const [step, setStep] = useState<'confirm' | 'summary' | 'done'>('confirm')

    const completedTasks = tasks.filter(t => t.status === 'completed')
    const activeTasks = tasks.filter(t => t.status === 'active')

    const startRitual = () => {
        setIsClosing(true)
        setStep('summary')
    }

    const finishDay = () => {
        setStep('done')
        // In a real app, this would trigger a logout or state reset
        // For now, it stays in the 'done' state to show the effect
    }

    const cancelRitual = () => {
        setIsClosing(false)
        setStep('confirm')
    }

    if (!isClosing) {
        return (
            <button
                onClick={startRitual}
                className="fixed top-6 right-6 z-40 bg-white/50 backdrop-blur border border-[var(--v2-border-wash)] text-[var(--v2-text-muted)] hover:text-[var(--v2-text-ink)] hover:bg-white px-4 py-2 rounded-full text-sm font-medium transition-all shadow-sm flex items-center space-x-2"
            >
                <LogOut className="w-4 h-4" />
                <span>Finish Day</span>
            </button>
        )
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1a1a] text-white transition-opacity duration-1000 animate-in fade-in">
            <div className="max-w-2xl w-full p-8 text-center space-y-12">

                {/* Step: Summary */}
                {step === 'summary' && (
                    <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-700">
                        <div className="space-y-4">
                            <Sun className="w-16 h-16 mx-auto text-orange-200 opacity-80" />
                            <h2 className="text-3xl md:text-4xl font-serif">오늘 하루도 수고 많으셨습니다.</h2>
                            <p className="text-gray-400 text-lg">잠시 멈추고, 오늘 이룬 것들을 바라봅니다.</p>
                        </div>

                        <div className="bg-white/5 rounded-2xl p-8 border border-white/10 text-left space-y-6">
                            <div>
                                <h3 className="text-sm font-medium text-gray-400 uppercase tracking-widest mb-4">Completed ({completedTasks.length})</h3>
                                {completedTasks.length > 0 ? (
                                    <ul className="space-y-3">
                                        {completedTasks.map(task => (
                                            <li key={task.id} className="flex items-start space-x-3 text-gray-200">
                                                <CheckCircle className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                                                <span className="font-serif text-lg">{task.title}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-gray-500 italic">완료된 작업이 없어도 괜찮습니다. 고민한 흔적도 성과입니다.</p>
                                )}
                            </div>

                            {activeTasks.length > 0 && (
                                <div className="pt-6 border-t border-white/10">
                                    <p className="text-gray-500 text-sm">
                                        남은 {activeTasks.length}개의 일들은 내일의 나에게 맡기세요.
                                        <br />지금은 온전히 쉴 시간입니다.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-center space-x-6 pt-4">
                            <button
                                onClick={cancelRitual}
                                className="px-6 py-3 rounded-full text-gray-400 hover:text-white transition-colors"
                            >
                                돌아가기
                            </button>
                            <button
                                onClick={finishDay}
                                className="px-8 py-3 bg-white text-black rounded-full font-medium hover:bg-gray-200 transition-all transform hover:scale-105"
                            >
                                퇴근하기
                            </button>
                        </div>
                    </div>
                )}

                {/* Step: Done */}
                {step === 'done' && (
                    <div className="space-y-8 animate-in zoom-in duration-1000">
                        <Moon className="w-24 h-24 mx-auto text-blue-200/80 mb-8" />
                        <h2 className="text-4xl md:text-5xl font-serif leading-tight">
                            고요한 저녁 되세요.
                        </h2>
                        <div className="pt-12">
                            <button
                                onClick={cancelRitual}
                                className="text-sm text-gray-600 hover:text-gray-400 transition-colors"
                            >
                                (화면으로 돌아가기)
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
