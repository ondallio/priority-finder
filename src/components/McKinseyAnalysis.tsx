'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Task } from '@/lib/supabase'
import { koreanClasses } from '@/lib/utils'
import { 
  Target, 
  CheckCircle,
  FileText,
  Users,
  Search,
  Grid3X3,
  BarChart3,
  Loader2
} from 'lucide-react'
import { mckinseyAgent } from '@/agents/mckinsey'
import { quadrantDescriptions } from '@/agents/mckinsey/skills/createPriorityMatrix'
import type { 
  McKinseyAnalysisState,
  Quadrant
} from '@/agents/types'

interface McKinseyAnalysisProps {
  task: Task
  onComplete?: (result: McKinseyAnalysisState) => void
  onClose?: () => void
}

type AnalysisStep = 'problem' | 'context' | 'stakeholders' | 'rootcause' | 'matrix' | 'score' | 'complete'

const stepNames: Record<AnalysisStep, string> = {
  problem: '문제 정의',
  context: '상황 분석',
  stakeholders: '이해관계자',
  rootcause: '근본 원인',
  matrix: '우선순위 매트릭스',
  score: '점수 계산',
  complete: '완료'
}

const stepIcons: Record<AnalysisStep, React.ReactNode> = {
  problem: <FileText className="w-4 h-4" />,
  context: <Search className="w-4 h-4" />,
  stakeholders: <Users className="w-4 h-4" />,
  rootcause: <Search className="w-4 h-4" />,
  matrix: <Grid3X3 className="w-4 h-4" />,
  score: <BarChart3 className="w-4 h-4" />,
  complete: <CheckCircle className="w-4 h-4" />
}

export default function McKinseyAnalysis({ task, onComplete, onClose }: McKinseyAnalysisProps) {
  const [currentStep, setCurrentStep] = useState<AnalysisStep>('problem')
  const [isLoading, setIsLoading] = useState(false)
  const [analysis, setAnalysis] = useState<McKinseyAnalysisState | null>(null)
  const [error, setError] = useState<string | null>(null)
  
  // cleanup을 위한 ref
  const isMountedRef = useRef(true)

  const runAnalysis = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      // 단계별로 진행하며 UI 업데이트
      const steps: AnalysisStep[] = ['problem', 'context', 'stakeholders', 'rootcause', 'matrix', 'score']
      
      for (const step of steps) {
        if (!isMountedRef.current) return // cleanup 체크
        setCurrentStep(step)
        await new Promise(resolve => setTimeout(resolve, 500)) // 시각적 피드백을 위한 지연
      }
      
      // 전체 분석 실행
      const result = await mckinseyAgent.runFullAnalysis(task)
      
      // 컴포넌트가 언마운트되었으면 상태 업데이트 스킵
      if (!isMountedRef.current) return
      
      if (result.success && result.analysis) {
        setAnalysis(result.analysis)
        setCurrentStep('complete')
        onComplete?.(result.analysis)
      } else {
        setError(result.error || '분석 중 오류가 발생했습니다.')
      }
    } catch (err) {
      if (!isMountedRef.current) return
      setError(err instanceof Error ? err.message : '분석 중 오류가 발생했습니다.')
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false)
      }
    }
  }, [task, onComplete])

  // 마운트/언마운트 처리
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // 분석 실행
  useEffect(() => {
    runAnalysis()
  }, [runAnalysis])

  const renderProgress = () => {
    const steps: AnalysisStep[] = ['problem', 'context', 'stakeholders', 'rootcause', 'matrix', 'score']
    const currentIndex = steps.indexOf(currentStep)
    
    return (
      <div className="mb-8">
        <div className="flex justify-between">
          {steps.map((step, index) => (
            <div key={step} className="flex flex-col items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full mb-2
                ${index < currentIndex ? 'bg-gray-900 text-white' : 
                  index === currentIndex ? 'bg-gray-700 text-white animate-pulse' : 
                  'bg-gray-200 text-gray-500'}`}
              >
                {index < currentIndex ? <CheckCircle className="w-5 h-5" /> : stepIcons[step]}
              </div>
              <span className={`text-xs text-center ${index <= currentIndex ? 'text-gray-900' : 'text-gray-400'}`}>
                {stepNames[step]}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const getQuadrantStyle = (quadrant: Quadrant) => {
    switch (quadrant) {
      case 'do_first':
        return 'bg-red-100 border-red-500 text-red-900'
      case 'schedule':
        return 'bg-blue-100 border-blue-500 text-blue-900'
      case 'delegate':
        return 'bg-yellow-100 border-yellow-500 text-yellow-900'
      case 'eliminate':
        return 'bg-gray-100 border-gray-500 text-gray-900'
    }
  }

  const renderResults = () => {
    if (!analysis) return null
    
    return (
      <div className="space-y-6">
        {/* 문제 정의 */}
        {analysis.problemDefinition && (
          <div className="bg-gray-50 border border-gray-200 p-6">
            <div className="flex items-center space-x-2 mb-4">
              <FileText className="w-5 h-5 text-gray-700" />
              <h3 className={`${koreanClasses.heading} text-lg`}>문제 정의</h3>
            </div>
            <p className={koreanClasses.body}>{analysis.problemDefinition.problemStatement}</p>
            
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <p className={koreanClasses.caption}>범위 내</p>
                <ul className="list-disc list-inside text-sm">
                  {analysis.problemDefinition.scope.inScope.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className={koreanClasses.caption}>범위 외</p>
                <ul className="list-disc list-inside text-sm text-gray-500">
                  {analysis.problemDefinition.scope.outOfScope.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
        
        {/* 5W1H 분석 */}
        {analysis.contextAnalysis && (
          <div className="bg-gray-50 border border-gray-200 p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Search className="w-5 h-5 text-gray-700" />
              <h3 className={`${koreanClasses.heading} text-lg`}>상황 분석 (5W1H)</h3>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className={koreanClasses.caption}>What (무엇)</p>
                <p className="text-sm">{analysis.contextAnalysis.what}</p>
              </div>
              <div>
                <p className={koreanClasses.caption}>Why (왜)</p>
                <p className="text-sm">{analysis.contextAnalysis.why}</p>
              </div>
              <div>
                <p className={koreanClasses.caption}>When (언제)</p>
                <p className="text-sm">{analysis.contextAnalysis.when}</p>
              </div>
              <div>
                <p className={koreanClasses.caption}>Where (어디)</p>
                <p className="text-sm">{analysis.contextAnalysis.where}</p>
              </div>
              <div>
                <p className={koreanClasses.caption}>Who (누구)</p>
                <p className="text-sm">{analysis.contextAnalysis.who.join(', ')}</p>
              </div>
              <div>
                <p className={koreanClasses.caption}>How (어떻게)</p>
                <p className="text-sm">{analysis.contextAnalysis.how}</p>
              </div>
            </div>
          </div>
        )}
        
        {/* 근본 원인 분석 */}
        {analysis.rootCause && (
          <div className="bg-gray-50 border border-gray-200 p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Search className="w-5 h-5 text-gray-700" />
              <h3 className={`${koreanClasses.heading} text-lg`}>근본 원인 (5 Whys)</h3>
            </div>
            
            <div className="space-y-2 mb-4">
              {analysis.rootCause.whyChain.slice(0, 3).map((item, i) => (
                <div key={i} className="flex items-start space-x-3">
                  <span className="bg-gray-900 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm flex-shrink-0">
                    {item.level}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{item.question}</p>
                    <p className="text-sm text-gray-600">{item.answer}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="bg-gray-900 text-white p-4">
              <p className={`${koreanClasses.caption} text-gray-400`}>근본 원인</p>
              <p className="text-sm">{analysis.rootCause.rootCause}</p>
            </div>
          </div>
        )}
        
        {/* 우선순위 매트릭스 */}
        {analysis.priorityMatrix && (
          <div className={`border-2 p-6 ${getQuadrantStyle(analysis.priorityMatrix.quadrant)}`}>
            <div className="flex items-center space-x-2 mb-4">
              <Grid3X3 className="w-5 h-5" />
              <h3 className={`${koreanClasses.heading} text-lg`}>우선순위 매트릭스</h3>
            </div>
            
            <div className="flex items-center justify-center mb-4">
              <div className="text-center">
                <div className="text-3xl font-bold">
                  {quadrantDescriptions[analysis.priorityMatrix.quadrant].name}
                </div>
                <p className="text-sm mt-1">
                  {quadrantDescriptions[analysis.priorityMatrix.quadrant].action}
                </p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <p className={koreanClasses.caption}>중요도</p>
                <p className="text-2xl font-bold">{analysis.priorityMatrix.importance}</p>
              </div>
              <div>
                <p className={koreanClasses.caption}>긴급도</p>
                <p className="text-2xl font-bold">{analysis.priorityMatrix.urgency}</p>
              </div>
            </div>
          </div>
        )}
        
        {/* 최종 점수 */}
        {analysis.priorityScore && (
          <div className="bg-gray-900 text-white p-6">
            <div className="flex items-center space-x-2 mb-4">
              <BarChart3 className="w-5 h-5" />
              <h3 className={`${koreanClasses.heading} text-lg text-white`}>최종 우선순위 점수</h3>
            </div>
            
            <div className="text-center mb-6">
              <div className="text-6xl font-bold">{analysis.priorityScore.finalScore}</div>
              <div className="text-gray-400">/ 100</div>
              <div className="mt-2 text-sm text-gray-400">
                신뢰도: {analysis.priorityScore.confidence}%
              </div>
            </div>
            
            <div className="space-y-2">
              {analysis.priorityScore.breakdown.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">{item.category}</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-32 bg-gray-700 h-2 rounded">
                      <div 
                        className="bg-white h-2 rounded"
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                    <span className="w-12 text-right">{item.score.toFixed(0)}</span>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-white/10 rounded">
              <p className="text-sm">{analysis.priorityScore.recommendation}</p>
            </div>
          </div>
        )}
        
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

  return (
    <div className={koreanClasses.card}>
      {/* 헤더 */}
      <div className="flex items-center space-x-3 mb-6">
        <Target className="w-6 h-6 text-gray-700" />
        <div>
          <h2 className={`${koreanClasses.heading} text-xl`}>
            맥킨지 문제해결 분석
          </h2>
          <p className={koreanClasses.caption}>
            "{task.title}"에 대한 구조화된 분석
          </p>
        </div>
      </div>
      
      {/* 진행 상태 */}
      {!analysis && renderProgress()}
      
      {/* 로딩 */}
      {isLoading && (
        <div className="text-center py-8">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-gray-700" />
          <p className={koreanClasses.body}>
            {stepNames[currentStep]} 분석 중...
          </p>
        </div>
      )}
      
      {/* 에러 */}
      {error && (
        <div className="bg-red-50 border border-red-200 p-4 text-red-800">
          <p>{error}</p>
          <button
            onClick={runAnalysis}
            className="mt-2 text-sm underline"
          >
            다시 시도
          </button>
        </div>
      )}
      
      {/* 결과 */}
      {analysis && renderResults()}
    </div>
  )
}

