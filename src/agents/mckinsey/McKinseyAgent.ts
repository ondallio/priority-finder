// ============================================
// 맥킨지 에이전트
// ============================================

import { Task } from '@/lib/supabase'
import {
  McKinseyAgent as IMcKinseyAgent,
  McKinseyAnalysisState,
  DefineProblemInput,
  DefineProblemOutput,
  AnalyzeContextInput,
  AnalyzeContextOutput,
  IdentifyStakeholdersInput,
  IdentifyStakeholdersOutput,
  FindRootCauseInput,
  FindRootCauseOutput,
  CreatePriorityMatrixInput,
  CreatePriorityMatrixOutput,
  CalculatePriorityScoreInput,
  CalculatePriorityScoreOutput,
  SkillResult
} from '../types'
import { defineProblem } from './skills/defineProblem'
import { analyzeContext } from './skills/analyzeContext'
import { identifyStakeholders } from './skills/identifyStakeholders'
import { findRootCause } from './skills/findRootCause'
import { createPriorityMatrix, quadrantDescriptions } from './skills/createPriorityMatrix'
import { calculatePriorityScore } from './skills/calculatePriorityScore'

// 캐시 항목에 타임스탬프 추가
interface CachedAnalysis {
  data: McKinseyAnalysisState
  createdAt: number
}

// 캐시 설정
const CACHE_MAX_SIZE = 50 // 최대 캐시 항목 수
const CACHE_TTL_MS = 30 * 60 * 1000 // 30분

/**
 * 맥킨지 에이전트 클래스
 * 구조화된 문제해결 프레임워크로 체계적 분석 수행
 */
export class McKinseyAgentImpl implements IMcKinseyAgent {
  private analyses: Map<string, CachedAnalysis> = new Map()
  
  /**
   * 캐시 정리 - 만료된 항목 및 크기 초과 시 오래된 항목 제거
   */
  private cleanupCache(): void {
    const now = Date.now()
    
    // 만료된 항목 제거
    for (const [key, value] of this.analyses) {
      if (now - value.createdAt > CACHE_TTL_MS) {
        this.analyses.delete(key)
      }
    }
    
    // 크기 초과 시 가장 오래된 항목 제거
    if (this.analyses.size > CACHE_MAX_SIZE) {
      const entries = Array.from(this.analyses.entries())
        .sort((a, b) => a[1].createdAt - b[1].createdAt)
      
      const toRemove = entries.slice(0, entries.length - CACHE_MAX_SIZE)
      toRemove.forEach(([key]) => this.analyses.delete(key))
    }
  }
  
  /**
   * 새 분석 시작
   */
  startAnalysis(task: Task): McKinseyAnalysisState {
    this.cleanupCache()
    
    const analysis: McKinseyAnalysisState = {
      taskId: task.id,
      isCompleted: false
    }
    this.analyses.set(task.id, { data: analysis, createdAt: Date.now() })
    return analysis
  }
  
  /**
   * 분석 상태 가져오기
   */
  getAnalysis(taskId: string): McKinseyAnalysisState | undefined {
    const cached = this.analyses.get(taskId)
    if (!cached) return undefined
    
    // 만료 체크
    if (Date.now() - cached.createdAt > CACHE_TTL_MS) {
      this.analyses.delete(taskId)
      return undefined
    }
    
    return cached.data
  }
  
  /**
   * 분석 상태 업데이트
   */
  updateAnalysis(taskId: string, updates: Partial<McKinseyAnalysisState>): void {
    const cached = this.analyses.get(taskId)
    if (cached) {
      this.analyses.set(taskId, { 
        data: { ...cached.data, ...updates },
        createdAt: cached.createdAt
      })
    }
  }
  
  /**
   * 문제 정의
   */
  async defineProblem(input: DefineProblemInput): Promise<SkillResult<DefineProblemOutput>> {
    return defineProblem(input)
  }
  
  /**
   * 상황 분석
   */
  async analyzeContext(input: AnalyzeContextInput): Promise<SkillResult<AnalyzeContextOutput>> {
    return analyzeContext(input)
  }
  
  /**
   * 이해관계자 분석
   */
  async identifyStakeholders(input: IdentifyStakeholdersInput): Promise<SkillResult<IdentifyStakeholdersOutput>> {
    return identifyStakeholders(input)
  }
  
  /**
   * 근본 원인 분석
   */
  async findRootCause(input: FindRootCauseInput): Promise<SkillResult<FindRootCauseOutput>> {
    return findRootCause(input)
  }
  
  /**
   * 우선순위 매트릭스 생성
   */
  async createPriorityMatrix(input: CreatePriorityMatrixInput): Promise<SkillResult<CreatePriorityMatrixOutput>> {
    return createPriorityMatrix(input)
  }
  
  /**
   * 우선순위 점수 계산
   */
  async calculatePriorityScore(input: CalculatePriorityScoreInput): Promise<SkillResult<CalculatePriorityScoreOutput>> {
    return calculatePriorityScore(input)
  }
  
  /**
   * 전체 맥킨지 분석 실행
   */
  async runFullAnalysis(task: Task, userContext?: string): Promise<{
    success: boolean
    analysis?: McKinseyAnalysisState
    error?: string
  }> {
    try {
      // 분석 시작
      const analysis = this.startAnalysis(task)
      
      // 1. 문제 정의
      const problemResult = await this.defineProblem({ task, userContext })
      if (!problemResult.success || !problemResult.data) {
        return { success: false, error: problemResult.error }
      }
      analysis.problemDefinition = problemResult.data
      
      // 2. 상황 분석
      const contextResult = await this.analyzeContext({
        task,
        problemDefinition: problemResult.data
      })
      if (!contextResult.success || !contextResult.data) {
        return { success: false, error: contextResult.error }
      }
      analysis.contextAnalysis = contextResult.data
      
      // 3. 이해관계자 분석
      const stakeholderResult = await this.identifyStakeholders({
        task,
        context: contextResult.data
      })
      if (!stakeholderResult.success || !stakeholderResult.data) {
        return { success: false, error: stakeholderResult.error }
      }
      analysis.stakeholders = stakeholderResult.data
      
      // 4. 근본 원인 분석
      const rootCauseResult = await this.findRootCause({
        task,
        problemDefinition: problemResult.data
      })
      if (!rootCauseResult.success || !rootCauseResult.data) {
        return { success: false, error: rootCauseResult.error }
      }
      analysis.rootCause = rootCauseResult.data
      
      // 5. 우선순위 매트릭스 생성
      const matrixResult = await this.createPriorityMatrix({
        task,
        allAnalysis: {
          problem: problemResult.data,
          context: contextResult.data,
          rootCause: rootCauseResult.data
        }
      })
      if (!matrixResult.success || !matrixResult.data) {
        return { success: false, error: matrixResult.error }
      }
      analysis.priorityMatrix = matrixResult.data
      
      // 6. 우선순위 점수 계산
      const scoreResult = await this.calculatePriorityScore({
        task,
        matrix: matrixResult.data,
        stakeholders: stakeholderResult.data
      })
      if (!scoreResult.success || !scoreResult.data) {
        return { success: false, error: scoreResult.error }
      }
      analysis.priorityScore = scoreResult.data
      
      // 분석 완료
      analysis.isCompleted = true
      this.analyses.set(task.id, { data: analysis, createdAt: Date.now() })
      
      return { success: true, analysis }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '분석 중 오류가 발생했습니다.'
      }
    }
  }
  
  /**
   * 분석 결과 요약
   */
  getAnalysisSummary(taskId: string): {
    problemStatement?: string
    quadrant?: string
    quadrantName?: string
    priorityScore?: number
    confidence?: number
    recommendation?: string
    isCompleted: boolean
  } | null {
    const analysis = this.getAnalysis(taskId)
    if (!analysis) return null
    
    const quadrantInfo = analysis.priorityMatrix?.quadrant
      ? quadrantDescriptions[analysis.priorityMatrix.quadrant]
      : undefined
    
    return {
      problemStatement: analysis.problemDefinition?.problemStatement,
      quadrant: analysis.priorityMatrix?.quadrant,
      quadrantName: quadrantInfo?.name,
      priorityScore: analysis.priorityScore?.finalScore,
      confidence: analysis.priorityScore?.confidence,
      recommendation: analysis.priorityScore?.recommendation,
      isCompleted: analysis.isCompleted
    }
  }
  
  /**
   * 전체 캐시 초기화
   */
  clearCache(): void {
    this.analyses.clear()
  }
}

// 싱글톤 인스턴스
export const mckinseyAgent = new McKinseyAgentImpl()

