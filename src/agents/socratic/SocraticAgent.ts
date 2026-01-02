// ============================================
// 소크라테스 에이전트
// ============================================

import { Task } from '@/lib/supabase'
import {
  SocraticAgent as ISocraticAgent,
  SocraticSessionState,
  GenerateQuestionInput,
  GenerateQuestionOutput,
  AnalyzeAnswerInput,
  AnalyzeAnswerOutput,
  ExtractInsightsInput,
  ExtractInsightsOutput,
  CalculateValueScoreInput,
  CalculateValueScoreOutput,
  SkillResult,
  Answer,
  QuestionPhase
} from '../types'
import { generateQuestion } from './skills/generateQuestion'
import { analyzeAnswer } from './skills/analyzeAnswer'
import { extractInsights } from './skills/extractInsights'
import { calculateValueScore } from './skills/calculateValueScore'
import { getNextPhase, phaseNames } from './questions'

// 캐시 항목에 타임스탬프 추가
interface CachedSession {
  data: SocraticSessionState
  createdAt: number
}

// 캐시 설정
const CACHE_MAX_SIZE = 30 // 최대 캐시 항목 수
const CACHE_TTL_MS = 60 * 60 * 1000 // 1시간 (세션은 더 오래 유지)

/**
 * 소크라테스 에이전트 클래스
 * 소크라테스식 질문을 통해 사용자의 진정한 가치와 우선순위를 탐색
 */
export class SocraticAgentImpl implements ISocraticAgent {
  private sessions: Map<string, CachedSession> = new Map()
  
  /**
   * 캐시 정리 - 만료된 항목 및 크기 초과 시 오래된 항목 제거
   */
  private cleanupCache(): void {
    const now = Date.now()
    
    // 만료된 항목 제거 (완료된 세션만)
    for (const [key, value] of this.sessions) {
      if (value.data.isCompleted && now - value.createdAt > CACHE_TTL_MS) {
        this.sessions.delete(key)
      }
    }
    
    // 크기 초과 시 가장 오래된 완료된 항목 제거
    if (this.sessions.size > CACHE_MAX_SIZE) {
      const completedEntries = Array.from(this.sessions.entries())
        .filter(([, v]) => v.data.isCompleted)
        .sort((a, b) => a[1].createdAt - b[1].createdAt)
      
      const toRemove = completedEntries.slice(0, Math.max(0, this.sessions.size - CACHE_MAX_SIZE))
      toRemove.forEach(([key]) => this.sessions.delete(key))
    }
  }
  
  /**
   * 새 세션 시작
   */
  startSession(task: Task): SocraticSessionState {
    this.cleanupCache()
    
    const session: SocraticSessionState = {
      taskId: task.id,
      currentPhase: 'purpose',
      currentQuestionIndex: 0,
      answers: [],
      isCompleted: false
    }
    this.sessions.set(task.id, { data: session, createdAt: Date.now() })
    return session
  }
  
  /**
   * 세션 가져오기
   */
  getSession(taskId: string): SocraticSessionState | undefined {
    const cached = this.sessions.get(taskId)
    if (!cached) return undefined
    
    // 완료된 세션의 만료 체크
    if (cached.data.isCompleted && Date.now() - cached.createdAt > CACHE_TTL_MS) {
      this.sessions.delete(taskId)
      return undefined
    }
    
    return cached.data
  }
  
  /**
   * 세션 업데이트
   */
  updateSession(taskId: string, updates: Partial<SocraticSessionState>): void {
    const cached = this.sessions.get(taskId)
    if (cached) {
      this.sessions.set(taskId, { 
        data: { ...cached.data, ...updates },
        createdAt: cached.createdAt
      })
    }
  }
  
  /**
   * 질문 생성
   */
  async generateQuestion(input: GenerateQuestionInput): Promise<SkillResult<GenerateQuestionOutput>> {
    return generateQuestion(input)
  }
  
  /**
   * 답변 분석
   */
  async analyzeAnswer(input: AnalyzeAnswerInput): Promise<SkillResult<AnalyzeAnswerOutput>> {
    return analyzeAnswer(input)
  }
  
  /**
   * 통찰 추출
   */
  async extractInsights(input: ExtractInsightsInput): Promise<SkillResult<ExtractInsightsOutput>> {
    return extractInsights(input)
  }
  
  /**
   * 가치 점수 계산
   */
  async calculateValueScore(input: CalculateValueScoreInput): Promise<SkillResult<CalculateValueScoreOutput>> {
    return calculateValueScore(input)
  }
  
  /**
   * 답변 처리 및 다음 질문 결정
   */
  async processAnswer(
    task: Task,
    questionId: string,
    question: string,
    answer: string
  ): Promise<{
    analysis: AnalyzeAnswerOutput
    nextQuestion?: GenerateQuestionOutput
    shouldMoveToNextPhase: boolean
    isSessionComplete: boolean
    currentPhase: QuestionPhase
    phaseName: string
  }> {
    const cached = this.sessions.get(task.id)
    if (!cached) {
      throw new Error('세션을 찾을 수 없습니다.')
    }
    
    const session = cached.data
    
    // 1. 답변 저장
    const newAnswer: Answer = {
      questionId,
      question,
      answer,
      timestamp: new Date().toISOString()
    }
    session.answers.push(newAnswer)
    session.currentQuestionIndex++
    
    // 2. 답변 분석
    const analysisResult = await this.analyzeAnswer({ question, answer, task })
    if (!analysisResult.success || !analysisResult.data) {
      throw new Error(analysisResult.error || '답변 분석 실패')
    }
    
    // 3. 다음 단계 결정
    let shouldMoveToNextPhase = false
    let isSessionComplete = false
    
    // 현재 단계에서 2개 이상의 질문을 했거나, 분석 결과가 'move_next'면 다음 단계로
    const phaseAnswers = session.answers.filter((a: Answer) => {
      // 현재 단계의 질문인지 확인 (간단한 체크)
      return a.questionId.startsWith(session.currentPhase)
    })
    
    if (
      phaseAnswers.length >= 2 || 
      analysisResult.data.suggestedFollowUp === 'move_next'
    ) {
      const nextPhase = getNextPhase(session.currentPhase)
      if (nextPhase) {
        session.currentPhase = nextPhase
        shouldMoveToNextPhase = true
      } else {
        // 모든 단계 완료
        isSessionComplete = true
        session.isCompleted = true
        
        // 최종 통찰 및 점수 계산
        const insightsResult = await this.extractInsights({ task, allAnswers: session.answers })
        if (insightsResult.success && insightsResult.data) {
          session.insights = insightsResult.data
          
          const scoreResult = await this.calculateValueScore({ 
            insights: insightsResult.data, 
            task 
          })
          if (scoreResult.success && scoreResult.data) {
            session.valueScore = scoreResult.data
          }
        }
      }
    }
    
    // 4. 다음 질문 생성 (세션이 완료되지 않았으면)
    let nextQuestion: GenerateQuestionOutput | undefined
    if (!isSessionComplete) {
      const questionResult = await this.generateQuestion({
        task,
        previousAnswers: session.answers,
        questionPhase: session.currentPhase
      })
      if (questionResult.success && questionResult.data) {
        nextQuestion = questionResult.data
      }
    }
    
    // 세션 저장
    this.sessions.set(task.id, { data: session, createdAt: cached.createdAt })
    
    return {
      analysis: analysisResult.data,
      nextQuestion,
      shouldMoveToNextPhase,
      isSessionComplete,
      currentPhase: session.currentPhase,
      phaseName: phaseNames[session.currentPhase]
    }
  }
  
  /**
   * 세션 결과 요약
   */
  getSessionSummary(taskId: string): {
    insights?: ExtractInsightsOutput
    valueScore?: CalculateValueScoreOutput
    totalQuestions: number
    phases: string[]
  } | null {
    const session = this.getSession(taskId)
    if (!session) return null
    
    const completedPhases = [...new Set(
      session.answers.map((a: Answer) => a.questionId.split('_')[0])
    )]
    
    return {
      insights: session.insights,
      valueScore: session.valueScore,
      totalQuestions: session.answers.length,
      phases: completedPhases.map(p => phaseNames[p as QuestionPhase] || p)
    }
  }
  
  /**
   * 전체 캐시 초기화
   */
  clearCache(): void {
    this.sessions.clear()
  }
}

// 싱글톤 인스턴스
export const socraticAgent = new SocraticAgentImpl()

