'use client'

import { useState, useEffect, useRef } from 'react'
import { Task } from '@/lib/supabase'
import { X, ArrowRight, Check, Loader2 } from 'lucide-react'
import { socraticAgent } from '@/agents/socratic'
import { mckinseyAgent } from '@/agents/mckinsey'
import {
    GenerateQuestionOutput,
    ExtractInsightsOutput,
    CalculateValueScoreOutput,
    McKinseyAnalysisState,
    QuestionPhase
} from '@/agents/types'

interface AnalysisDialogueProps {
    isOpen: boolean
    onClose: () => void
    task: Task
    mode: 'socratic' | 'mckinsey'
    onAnalysisComplete?: (result: AnalysisResult) => void
}

interface AnalysisResult {
    taskId: string
    mode: 'socratic' | 'mckinsey'
    priorityScore?: number
    valueScore?: number
    insights?: ExtractInsightsOutput
    mckinseyAnalysis?: McKinseyAnalysisState
}

type DialogueState = 'questioning' | 'analyzing' | 'complete'

export default function AnalysisDialogue({
    isOpen,
    onClose,
    task,
    mode,
    onAnalysisComplete
}: AnalysisDialogueProps) {
    // State
    const [dialogueState, setDialogueState] = useState<DialogueState>('questioning')
    const [currentQuestion, setCurrentQuestion] = useState<GenerateQuestionOutput | null>(null)
    const [inputValue, setInputValue] = useState('')
    const [isAnimating, setIsAnimating] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [currentPhase, setCurrentPhase] = useState<QuestionPhase>('purpose')
    const [phaseName, setPhaseName] = useState('목적 탐색')
    const [questionCount, setQuestionCount] = useState(0)

    // Results
    const [insights, setInsights] = useState<ExtractInsightsOutput | null>(null)
    const [valueScore, setValueScore] = useState<CalculateValueScoreOutput | null>(null)
    const [mckinseyResult, setMckinseyResult] = useState<McKinseyAnalysisState | null>(null)
    const [error, setError] = useState<string | null>(null)

    // Ref to track initialization
    const hasInitialized = useRef(false)
    const onAnalysisCompleteRef = useRef(onAnalysisComplete)

    // Keep ref updated
    useEffect(() => {
        onAnalysisCompleteRef.current = onAnalysisComplete
    }, [onAnalysisComplete])

    // Initialize session when dialogue opens
    useEffect(() => {
        if (!isOpen) {
            hasInitialized.current = false
            return
        }

        if (hasInitialized.current) return
        hasInitialized.current = true

        // cleanup을 위한 플래그
        let cancelled = false

        const initializeSession = async () => {
            console.log('[AnalysisDialogue] initializeSession 시작', { mode, taskId: task.id })
            setDialogueState('questioning')
            setInputValue('')
            setError(null)
            setQuestionCount(0)
            setInsights(null)
            setValueScore(null)
            setMckinseyResult(null)
            setIsLoading(true)

            try {
                if (mode === 'socratic') {
                    // Start Socratic session
                    console.log('[AnalysisDialogue] Socratic 세션 시작')
                    socraticAgent.startSession(task)

                    // Generate first question
                    console.log('[AnalysisDialogue] 첫 질문 생성 중...')
                    const result = await socraticAgent.generateQuestion({
                        task,
                        previousAnswers: [],
                        questionPhase: 'purpose'
                    })
                    console.log('[AnalysisDialogue] 질문 생성 결과:', result)

                    // cleanup 체크
                    if (cancelled) return

                    if (result.success && result.data) {
                        console.log('[AnalysisDialogue] 질문 설정:', result.data)
                        setCurrentQuestion(result.data)
                        setCurrentPhase(result.data.phase)
                        setPhaseName(getPhaseDisplayName(result.data.phase))
                    } else {
                        console.error('[AnalysisDialogue] 질문 생성 실패:', result.error)
                        setError('질문 생성에 실패했습니다.')
                    }
                } else {
                    // McKinsey mode - run full analysis automatically
                    setDialogueState('analyzing')
                    const result = await mckinseyAgent.runFullAnalysis(task)

                    // cleanup 체크
                    if (cancelled) return

                    if (result.success && result.analysis) {
                        setMckinseyResult(result.analysis)
                        setDialogueState('complete')

                        if (onAnalysisCompleteRef.current) {
                            onAnalysisCompleteRef.current({
                                taskId: task.id,
                                mode: 'mckinsey',
                                priorityScore: result.analysis.priorityScore?.finalScore,
                                mckinseyAnalysis: result.analysis
                            })
                        }
                    } else {
                        setError(result.error || '분석에 실패했습니다.')
                    }
                }
            } catch (err) {
                if (cancelled) return
                setError(err instanceof Error ? err.message : '오류가 발생했습니다.')
            } finally {
                if (!cancelled) {
                    setIsLoading(false)
                }
            }
        }

        initializeSession()

        // cleanup 함수
        return () => {
            cancelled = true
        }
    }, [isOpen, mode, task])

    // Handle answer submission for Socratic mode
    const handleSubmitAnswer = async () => {
        if (!inputValue.trim() || !currentQuestion) return

        setIsAnimating(true)
        setIsLoading(true)

        try {
            const result = await socraticAgent.processAnswer(
                task,
                currentQuestion.questionId,
                currentQuestion.question,
                inputValue
            )

            setQuestionCount(prev => prev + 1)

            if (result.isSessionComplete) {
                // Session complete - show results
                const summary = socraticAgent.getSessionSummary(task.id)
                if (summary) {
                    setInsights(summary.insights || null)
                    setValueScore(summary.valueScore || null)
                }
                setDialogueState('complete')

                if (onAnalysisCompleteRef.current && summary?.valueScore) {
                    onAnalysisCompleteRef.current({
                        taskId: task.id,
                        mode: 'socratic',
                        valueScore: summary.valueScore.totalValueScore,
                        insights: summary.insights
                    })
                }
            } else if (result.nextQuestion) {
                // Continue with next question - 값을 미리 캡처
                const nextQ = result.nextQuestion
                const nextPhase = result.currentPhase
                const nextPhaseName = result.phaseName
                setTimeout(() => {
                    setCurrentQuestion(nextQ)
                    setCurrentPhase(nextPhase)
                    setPhaseName(nextPhaseName)
                    setInputValue('')
                    setIsAnimating(false)
                }, 300)
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : '답변 처리 중 오류가 발생했습니다.')
        } finally {
            setIsLoading(false)
        }
    }

    const getPhaseDisplayName = (phase: QuestionPhase): string => {
        const names: Record<QuestionPhase, string> = {
            purpose: '목적 탐색',
            consequence: '결과 예측',
            value: '가치 발견',
            priority: '우선순위 결정'
        }
        return names[phase]
    }

    const getQuadrantDisplayInfo = (quadrant?: string): { name: string, description: string, color: string } => {
        const info: Record<string, { name: string, description: string, color: string }> = {
            do_first: { name: '즉시 실행', description: '중요하고 긴급합니다. 지금 바로 시작하세요.', color: 'bg-red-100 text-red-800' },
            schedule: { name: '일정 계획', description: '중요하지만 급하지 않습니다. 시간을 정해 집중하세요.', color: 'bg-blue-100 text-blue-800' },
            delegate: { name: '위임 고려', description: '긴급하지만 꼭 직접 할 필요는 없습니다.', color: 'bg-yellow-100 text-yellow-800' },
            eliminate: { name: '재검토 필요', description: '중요도와 긴급도가 낮습니다. 정말 필요한지 고민하세요.', color: 'bg-gray-100 text-gray-600' }
        }
        return info[quadrant || ''] || { name: '분석 중', description: '', color: 'bg-gray-100' }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/80 backdrop-blur-sm transition-all duration-300">
            <div className="bg-[#F9F8F6] w-full max-w-2xl rounded-2xl shadow-xl border border-[#E5E5E5] overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-[#E5E5E5]">
                    <div className="flex items-center space-x-3">
                        <span className="text-xs font-semibold tracking-widest text-[#595959] uppercase">
                            {mode === 'socratic' ? 'Socratic Questioning' : 'McKinsey Analysis'}
                        </span>
                        {mode === 'socratic' && dialogueState === 'questioning' && (
                            <>
                                <div className="h-4 w-px bg-[#E5E5E5]" />
                                <span className="text-xs text-[#595959] px-2 py-1 bg-[#E5E5E5] rounded-full">
                                    {phaseName}
                                </span>
                            </>
                        )}
                        <div className="h-4 w-px bg-[#E5E5E5]" />
                        <span className="text-sm text-[#2C2C2C] font-medium truncate max-w-[200px]">
                            {task.title}
                        </span>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-[#595959] hover:text-[#2C2C2C] transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 p-8 md:p-12 overflow-y-auto">
                    {/* Error State */}
                    {error && (
                        <div className="text-center py-8">
                            <p className="text-red-500 mb-4">{error}</p>
                            <button
                                onClick={() => {
                                    hasInitialized.current = false
                                    setError(null)
                                }}
                                className="px-4 py-2 bg-[#2C2C2C] text-white rounded-lg"
                            >
                                다시 시도
                            </button>
                        </div>
                    )}

                    {/* Loading State - 초기 로딩 또는 맥킨지 분석 중 */}
                    {isLoading && !currentQuestion && !error && (
                        <div className="flex flex-col items-center justify-center py-16 space-y-4">
                            <Loader2 className="w-8 h-8 animate-spin text-[#595959]" />
                            <p className="text-[#595959] font-serif italic">
                                {mode === 'mckinsey' ? '체계적으로 분석 중입니다...' : '질문을 준비하고 있습니다...'}
                            </p>
                        </div>
                    )}

                    {/* Socratic Questioning */}
                    {mode === 'socratic' && dialogueState === 'questioning' && currentQuestion && !error && (
                        <div className={`transition-all duration-300 transform ${isAnimating ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>
                            <h2 className="text-2xl md:text-3xl font-serif text-[#2C2C2C] mb-4 leading-tight">
                                {currentQuestion.question}
                            </h2>
                            <p className="text-[#595959] text-sm mb-8">
                                깊이 {currentQuestion.depth} · {getPhaseDisplayName(currentQuestion.phase)}
                            </p>

                            <textarea
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder="당신의 생각을 자유롭게 적어주세요..."
                                className="w-full bg-transparent border-b border-[#E5E5E5] text-xl text-[#2C2C2C] placeholder-gray-300 focus:outline-none focus:border-[#6B7280] transition-colors py-2 min-h-[120px] resize-none leading-relaxed"
                                autoFocus
                                disabled={isLoading}
                            />
                        </div>
                    )}

                    {/* Complete - Socratic Results */}
                    {mode === 'socratic' && dialogueState === 'complete' && !error && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="text-center">
                                <h2 className="text-2xl font-serif text-[#2C2C2C] mb-2">분석이 완료되었습니다</h2>
                                <p className="text-[#595959]">{questionCount}개의 질문을 통해 발견한 통찰</p>
                            </div>

                            {valueScore && (
                                <div className="bg-white rounded-xl p-6 border border-[#E5E5E5] space-y-4">
                                    <h3 className="text-sm font-semibold text-[#595959] uppercase tracking-widest">가치 점수</h3>
                                    <div className="flex items-center justify-center">
                                        <div className="text-5xl font-serif text-[#2C2C2C]">
                                            {valueScore.totalValueScore.toFixed(1)}
                                            <span className="text-xl text-[#595959]">/10</span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#E5E5E5]">
                                        <div className="text-center">
                                            <p className="text-xs text-[#595959]">내재적 가치</p>
                                            <p className="text-lg font-medium">{valueScore.intrinsicValue}</p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-[#595959]">가치 정렬도</p>
                                            <p className="text-lg font-medium">{valueScore.alignmentScore}</p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-[#595959]">감정적 무게</p>
                                            <p className="text-lg font-medium">{valueScore.emotionalWeight}</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {insights && (
                                <div className="bg-white rounded-xl p-6 border border-[#E5E5E5] space-y-4">
                                    <h3 className="text-sm font-semibold text-[#595959] uppercase tracking-widest">핵심 통찰</h3>
                                    <p className="text-[#2C2C2C] font-serif text-lg leading-relaxed">
                                        {insights.coreMotivation}
                                    </p>

                                    {insights.trueValues.length > 0 && (
                                        <div className="pt-4">
                                            <p className="text-xs text-[#595959] mb-2">발견된 가치</p>
                                            <div className="flex flex-wrap gap-2">
                                                {insights.trueValues.map((value, idx) => (
                                                    <span key={idx} className="px-3 py-1 bg-[#F0F0F0] rounded-full text-sm text-[#2C2C2C]">
                                                        {value}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {insights.recommendation && (
                                        <div className="pt-4 border-t border-[#E5E5E5]">
                                            <p className="text-xs text-[#595959] mb-2">추천</p>
                                            <p className="text-[#2C2C2C] italic">{insights.recommendation}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Complete - McKinsey Results */}
                    {mode === 'mckinsey' && dialogueState === 'complete' && mckinseyResult && !error && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="text-center">
                                <h2 className="text-2xl font-serif text-[#2C2C2C] mb-2">분석이 완료되었습니다</h2>
                            </div>

                            {/* Priority Matrix Result */}
                            {mckinseyResult.priorityMatrix && (
                                <div className="bg-white rounded-xl p-6 border border-[#E5E5E5] space-y-4">
                                    <h3 className="text-sm font-semibold text-[#595959] uppercase tracking-widest">우선순위 매트릭스</h3>

                                    <div className="flex items-center justify-between">
                                        <div className={`px-4 py-2 rounded-lg ${getQuadrantDisplayInfo(mckinseyResult.priorityMatrix.quadrant).color}`}>
                                            {getQuadrantDisplayInfo(mckinseyResult.priorityMatrix.quadrant).name}
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-[#595959]">중요도</p>
                                            <p className="text-lg font-medium">{mckinseyResult.priorityMatrix.importance}/10</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-[#595959]">긴급도</p>
                                            <p className="text-lg font-medium">{mckinseyResult.priorityMatrix.urgency}/10</p>
                                        </div>
                                    </div>

                                    <p className="text-[#595959] text-sm italic">
                                        {getQuadrantDisplayInfo(mckinseyResult.priorityMatrix.quadrant).description}
                                    </p>
                                </div>
                            )}

                            {/* Priority Score */}
                            {mckinseyResult.priorityScore && (
                                <div className="bg-white rounded-xl p-6 border border-[#E5E5E5] space-y-4">
                                    <h3 className="text-sm font-semibold text-[#595959] uppercase tracking-widest">우선순위 점수</h3>

                                    <div className="flex items-center justify-center">
                                        <div className="text-5xl font-serif text-[#2C2C2C]">
                                            {mckinseyResult.priorityScore.finalScore}
                                            <span className="text-xl text-[#595959]">/100</span>
                                        </div>
                                    </div>

                                    <div className="flex justify-center">
                                        <span className="text-sm text-[#595959]">
                                            신뢰도: {mckinseyResult.priorityScore.confidence}%
                                        </span>
                                    </div>

                                    {mckinseyResult.priorityScore.recommendation && (
                                        <div className="pt-4 border-t border-[#E5E5E5]">
                                            <p className="text-[#2C2C2C] font-serif italic">
                                                "{mckinseyResult.priorityScore.recommendation}"
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Root Cause */}
                            {mckinseyResult.rootCause && (
                                <div className="bg-white rounded-xl p-6 border border-[#E5E5E5] space-y-4">
                                    <h3 className="text-sm font-semibold text-[#595959] uppercase tracking-widest">근본 원인</h3>
                                    <p className="text-[#2C2C2C] font-serif">{mckinseyResult.rootCause.rootCause}</p>

                                    {mckinseyResult.rootCause.actionableInsights.length > 0 && (
                                        <div className="pt-4">
                                            <p className="text-xs text-[#595959] mb-2">실행 가능한 인사이트</p>
                                            <ul className="space-y-2">
                                                {mckinseyResult.rootCause.actionableInsights.map((insight, idx) => (
                                                    <li key={idx} className="flex items-start gap-2">
                                                        <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                                                        <span className="text-[#2C2C2C] text-sm">{insight}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-[#E5E5E5] bg-[#F9F8F6] flex justify-between items-center">
                    {/* Progress indicator for Socratic mode */}
                    {mode === 'socratic' && dialogueState === 'questioning' && (
                        <div className="flex items-center space-x-2">
                            {['purpose', 'consequence', 'value', 'priority'].map((phase) => (
                                <div
                                    key={phase}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${
                                        phase === currentPhase
                                            ? 'w-8 bg-[#2C2C2C]'
                                            : ['purpose', 'consequence', 'value', 'priority'].indexOf(phase) <
                                              ['purpose', 'consequence', 'value', 'priority'].indexOf(currentPhase)
                                                ? 'w-4 bg-[#6B7280]'
                                                : 'w-1.5 bg-[#E5E5E5]'
                                    }`}
                                />
                            ))}
                        </div>
                    )}

                    {dialogueState === 'complete' && <div />}

                    {/* Action button */}
                    {mode === 'socratic' && dialogueState === 'questioning' && (
                        <button
                            onClick={handleSubmitAnswer}
                            disabled={!inputValue.trim() || isLoading}
                            className={`flex items-center space-x-2 px-6 py-3 rounded-full font-medium transition-all duration-300 ${
                                inputValue.trim() && !isLoading
                                    ? 'bg-[#2C2C2C] text-white shadow-lg hover:scale-105'
                                    : 'bg-[#E5E5E5] text-[#999999] cursor-not-allowed'
                            }`}
                        >
                            {isLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <>
                                    <span>다음</span>
                                    <ArrowRight className="w-4 h-4" />
                                </>
                            )}
                        </button>
                    )}

                    {dialogueState === 'complete' && (
                        <button
                            onClick={onClose}
                            className="flex items-center space-x-2 px-6 py-3 rounded-full font-medium bg-[#2C2C2C] text-white shadow-lg hover:scale-105 transition-all duration-300"
                        >
                            <span>완료</span>
                            <Check className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
