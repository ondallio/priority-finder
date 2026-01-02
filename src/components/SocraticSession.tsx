'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Task } from '@/lib/supabase'
import { koreanClasses } from '@/lib/utils'
import { 
  Brain, 
  ChevronRight, 
  CheckCircle, 
  Lightbulb,
  Heart,
  AlertTriangle,
  BarChart3
} from 'lucide-react'
import { socraticAgent } from '@/agents/socratic'
import { phaseNames } from '@/agents/socratic/questions'
import type { 
  GenerateQuestionOutput, 
  AnalyzeAnswerOutput,
  ExtractInsightsOutput,
  CalculateValueScoreOutput,
  QuestionPhase
} from '@/agents/types'

interface SocraticSessionProps {
  task: Task
  onComplete?: (result: {
    insights: ExtractInsightsOutput
    valueScore: CalculateValueScoreOutput
  }) => void
  onClose?: () => void
}

export default function SocraticSession({ task, onComplete, onClose }: SocraticSessionProps) {
  const [currentQuestion, setCurrentQuestion] = useState<GenerateQuestionOutput | null>(null)
  const [userAnswer, setUserAnswer] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [currentPhase, setCurrentPhase] = useState<QuestionPhase>('purpose')
  const [answeredCount, setAnsweredCount] = useState(0)
  const [lastAnalysis, setLastAnalysis] = useState<AnalyzeAnswerOutput | null>(null)
  const [isCompleted, setIsCompleted] = useState(false)
  const [finalInsights, setFinalInsights] = useState<ExtractInsightsOutput | null>(null)
  const [finalScore, setFinalScore] = useState<CalculateValueScoreOutput | null>(null)
  const [error, setError] = useState<string | null>(null)
  
  // cleanup을 위한 ref
  const isMountedRef = useRef(true)

  const startSession = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      socraticAgent.startSession(task)
      
      const result = await socraticAgent.generateQuestion({
        task,
        previousAnswers: [],
        questionPhase: 'purpose'
      })
      
      // 컴포넌트가 언마운트되었으면 상태 업데이트 스킵
      if (!isMountedRef.current) return
      
      if (result.success && result.data) {
        setCurrentQuestion(result.data)
        setCurrentPhase(result.data.phase)
      } else {
        setError('질문 생성에 실패했습니다.')
      }
    } catch (err) {
      if (!isMountedRef.current) return
      const errorMessage = err instanceof Error ? err.message : '세션 시작 중 오류가 발생했습니다.'
      setError(errorMessage)
      console.error('세션 시작 오류:', err)
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false)
      }
    }
  }, [task])

  // 마운트/언마운트 처리
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // 세션 시작
  useEffect(() => {
    startSession()
  }, [startSession])

  const handleSubmitAnswer = async () => {
    if (!userAnswer.trim() || !currentQuestion) return
    
    setIsLoading(true)
    setError(null)
    try {
      const result = await socraticAgent.processAnswer(
        task,
        currentQuestion.questionId,
        currentQuestion.question,
        userAnswer.trim()
      )
      
      // 컴포넌트가 언마운트되었으면 상태 업데이트 스킵
      if (!isMountedRef.current) return
      
      setLastAnalysis(result.analysis)
      setAnsweredCount(prev => prev + 1)
      setUserAnswer('')
      
      if (result.isSessionComplete) {
        // 세션 완료
        setIsCompleted(true)
        const summary = socraticAgent.getSessionSummary(task.id)
        if (summary?.insights && summary?.valueScore) {
          setFinalInsights(summary.insights)
          setFinalScore(summary.valueScore)
          onComplete?.({
            insights: summary.insights,
            valueScore: summary.valueScore
          })
        }
      } else if (result.nextQuestion) {
        // 다음 질문으로
        setCurrentQuestion(result.nextQuestion)
        setCurrentPhase(result.currentPhase)
      }
    } catch (err) {
      if (!isMountedRef.current) return
      const errorMessage = err instanceof Error ? err.message : '답변 처리 중 오류가 발생했습니다.'
      setError(errorMessage)
      console.error('답변 처리 오류:', err)
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false)
      }
    }
  }

  const renderPhaseProgress = () => {
    const phases: QuestionPhase[] = ['purpose', 'consequence', 'value', 'priority']
    const currentIndex = phases.indexOf(currentPhase)
    
    return (
      <div className="flex items-center justify-between mb-6">
        {phases.map((phase, index) => (
          <div key={phase} className="flex items-center">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
              ${index < currentIndex ? 'bg-gray-900 text-white' : 
                index === currentIndex ? 'bg-gray-700 text-white' : 
                'bg-gray-200 text-gray-500'}`}
            >
              {index < currentIndex ? <CheckCircle className="w-4 h-4" /> : index + 1}
            </div>
            <span className={`ml-2 text-xs ${index <= currentIndex ? 'text-gray-900' : 'text-gray-400'}`}>
              {phaseNames[phase]}
            </span>
            {index < phases.length - 1 && (
              <ChevronRight className="w-4 h-4 mx-2 text-gray-300" />
            )}
          </div>
        ))}
      </div>
    )
  }

  const renderInsights = () => {
    if (!finalInsights || !finalScore) return null
    
    return (
      <div className="space-y-6">
        {/* 핵심 통찰 */}
        <div className="bg-gray-50 border border-gray-200 p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Lightbulb className="w-5 h-5 text-gray-700" />
            <h3 className={`${koreanClasses.heading} text-lg`}>핵심 통찰</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <p className={koreanClasses.caption}>핵심 동기</p>
              <p className={koreanClasses.body}>{finalInsights.coreMotivation}</p>
            </div>
            
            <div>
              <p className={koreanClasses.caption}>발견된 가치</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {finalInsights.trueValues.map((value, i) => (
                  <span key={i} className="bg-gray-200 px-3 py-1 text-sm">
                    {value}
                  </span>
                ))}
              </div>
            </div>
            
            {finalInsights.hiddenFears.length > 0 && 
             !finalInsights.hiddenFears[0].includes('드러나지') && (
              <div>
                <p className={koreanClasses.caption}>숨겨진 두려움</p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {finalInsights.hiddenFears.map((fear, i) => (
                    <span key={i} className="bg-red-100 text-red-800 px-3 py-1 text-sm">
                      {fear}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            {finalInsights.conflictingDesires.length > 0 && (
              <div>
                <p className={koreanClasses.caption}>내면의 갈등</p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {finalInsights.conflictingDesires.map((conflict, i) => (
                    <span key={i} className="bg-yellow-100 text-yellow-800 px-3 py-1 text-sm">
                      {conflict}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* 가치 점수 */}
        <div className="bg-gray-900 text-white p-6">
          <div className="flex items-center space-x-2 mb-4">
            <BarChart3 className="w-5 h-5" />
            <h3 className={`${koreanClasses.heading} text-lg text-white`}>가치 점수</h3>
          </div>
          
          <div className="text-center mb-6">
            <div className="text-5xl font-bold">{finalScore.totalValueScore.toFixed(1)}</div>
            <div className="text-gray-400">/ 10</div>
          </div>
          
          <div className="space-y-3">
            {finalScore.breakdown.map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-gray-300">{item.factor}</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-700 h-2 rounded">
                    <div 
                      className="bg-white h-2 rounded"
                      style={{ width: `${item.score * 10}%` }}
                    />
                  </div>
                  <span className="w-8 text-right">{item.score}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* 종합 추천 */}
        <div className="bg-blue-50 border border-blue-200 p-6">
          <div className="flex items-center space-x-2 mb-2">
            <Heart className="w-5 h-5 text-blue-600" />
            <h3 className={`${koreanClasses.heading} text-lg text-blue-900`}>종합 추천</h3>
          </div>
          <p className={`${koreanClasses.body} text-blue-800`}>
            {finalInsights.recommendation}
          </p>
        </div>
        
        {/* 닫기 버튼 */}
        <div className="flex justify-center">
          <button
            onClick={onClose}
            className={koreanClasses.button}
          >
            분석 완료
          </button>
        </div>
      </div>
    )
  }

  if (isCompleted) {
    return (
      <div className={koreanClasses.card}>
        <div className="flex items-center space-x-3 mb-6">
          <Brain className="w-6 h-6 text-gray-700" />
          <h2 className={`${koreanClasses.heading} text-xl`}>
            소크라테스식 분석 완료
          </h2>
        </div>
        {renderInsights()}
      </div>
    )
  }

  return (
    <div className={koreanClasses.card}>
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Brain className="w-6 h-6 text-gray-700" />
          <div>
            <h2 className={`${koreanClasses.heading} text-xl`}>
              소크라테스식 질문
            </h2>
            <p className={koreanClasses.caption}>
              "{task.title}"에 대한 깊은 탐색
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className={koreanClasses.caption}>답변 수</p>
          <p className={`${koreanClasses.body} font-bold`}>{answeredCount}</p>
        </div>
      </div>
      
      {/* 단계 진행률 */}
      {renderPhaseProgress()}
      
      {/* 현재 질문 */}
      {currentQuestion && (
        <div className="mb-6">
          <div className="bg-gray-50 border-l-4 border-gray-900 p-6 mb-4">
            <p className={`${koreanClasses.body} text-lg`}>
              {currentQuestion.question}
            </p>
            <p className={`${koreanClasses.caption} mt-2`}>
              깊이: {currentQuestion.depth} / 5
            </p>
          </div>
          
          {/* 에러 표시 */}
          {error && (
            <div className="bg-red-50 border border-red-200 p-4 mb-4 text-sm">
              <p className="text-red-700">{error}</p>
              <button
                onClick={startSession}
                className="mt-2 text-sm underline text-red-600 hover:text-red-800"
              >
                다시 시도
              </button>
            </div>
          )}
          
          {/* 이전 답변 분석 피드백 */}
          {lastAnalysis && !error && (
            <div className="bg-blue-50 border border-blue-200 p-4 mb-4 text-sm">
              <div className="flex items-center space-x-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-blue-600" />
                <span className="font-medium text-blue-800">이전 답변 분석</span>
              </div>
              <p className="text-blue-700">
                감정: {lastAnalysis.sentiment === 'positive' ? '긍정적' : 
                       lastAnalysis.sentiment === 'negative' ? '부정적' :
                       lastAnalysis.sentiment === 'conflicted' ? '복잡함' : '중립적'}
                {lastAnalysis.extractedValues.length > 0 && (
                  <span> | 감지된 가치: {lastAnalysis.extractedValues.join(', ')}</span>
                )}
              </p>
            </div>
          )}
          
          {/* 답변 입력 */}
          <textarea
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            placeholder="솔직하게 답변해 주세요..."
            className={koreanClasses.textarea}
            rows={4}
            disabled={isLoading}
          />
          
          <div className="flex justify-end mt-4">
            <button
              onClick={handleSubmitAnswer}
              disabled={!userAnswer.trim() || isLoading}
              className={`${koreanClasses.button} disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isLoading ? '처리 중...' : '답변 제출'}
            </button>
          </div>
        </div>
      )}
      
      {isLoading && !currentQuestion && (
        <div className="text-center py-8">
          <div className="animate-spin w-8 h-8 border-2 border-gray-900 border-t-transparent rounded-full mx-auto mb-4" />
          <p className={koreanClasses.body}>질문을 준비하고 있습니다...</p>
        </div>
      )}
    </div>
  )
}

