// ============================================
// One Thing 추천 에이전트
// ============================================

import { Task } from '@/lib/supabase'
import {
  PriorityAgent as IPriorityAgent,
  AggregateAnalysisInput,
  AggregateAnalysisOutput,
  RankTasksInput,
  RankTasksOutput,
  IdentifyOneThingInput,
  IdentifyOneThingOutput,
  GenerateRecommendationInput,
  GenerateRecommendationOutput,
  SkillResult,
  CalculateValueScoreOutput,
  ExtractInsightsOutput,
  CalculatePriorityScoreOutput,
  CreatePriorityMatrixOutput,
  UserPreferences
} from '../types'
import { aggregateAnalysis } from './skills/aggregateAnalysis'
import { rankTasks, tierDescriptions } from './skills/rankTasks'
import { identifyOneThing } from './skills/identifyOneThing'
import { generateRecommendation } from './skills/generateRecommendation'

/**
 * One Thing 추천 에이전트 클래스
 * 소크라테스/맥킨지 분석 결과를 통합하여 가장 중요한 작업 추천
 */
export class PriorityAgentImpl implements IPriorityAgent {
  private analysisCache: Map<string, AggregateAnalysisOutput> = new Map()
  
  /**
   * 분석 통합
   */
  async aggregateAnalysis(input: AggregateAnalysisInput): Promise<SkillResult<AggregateAnalysisOutput>> {
    const result = await aggregateAnalysis(input)
    
    // 캐시에 저장
    if (result.success && result.data) {
      this.analysisCache.set(input.task.id, result.data)
    }
    
    return result
  }
  
  /**
   * 할 일 순위 매기기
   */
  async rankTasks(input: RankTasksInput): Promise<SkillResult<RankTasksOutput>> {
    return rankTasks(input)
  }
  
  /**
   * One Thing 특정
   */
  async identifyOneThing(input: IdentifyOneThingInput): Promise<SkillResult<IdentifyOneThingOutput>> {
    return identifyOneThing(input)
  }
  
  /**
   * 추천 이유 생성
   */
  async generateRecommendation(input: GenerateRecommendationInput): Promise<SkillResult<GenerateRecommendationOutput>> {
    return generateRecommendation(input)
  }
  
  /**
   * 전체 One Thing 추천 프로세스 실행
   */
  async findOneThing(
    tasks: Task[],
    analysisResults: Map<string, {
      socratic?: {
        valueScore: CalculateValueScoreOutput
        insights: ExtractInsightsOutput
      }
      mckinsey?: {
        priorityScore: CalculatePriorityScoreOutput
        matrix: CreatePriorityMatrixOutput
      }
    }>,
    userPreferences?: UserPreferences
  ): Promise<{
    success: boolean
    oneThing?: Task
    recommendation?: GenerateRecommendationOutput
    rankedTasks?: RankTasksOutput
    error?: string
  }> {
    try {
      if (tasks.length === 0) {
        return { success: false, error: '분석할 작업이 없습니다.' }
      }
      
      // 1. 각 태스크의 분석 결과 통합
      const aggregatedAnalyses = new Map<string, AggregateAnalysisOutput>()
      
      for (const task of tasks) {
        const results = analysisResults.get(task.id)
        
        const aggregateResult = await this.aggregateAnalysis({
          task,
          socraticResult: results?.socratic,
          mckinseyResult: results?.mckinsey
        })
        
        if (aggregateResult.success && aggregateResult.data) {
          aggregatedAnalyses.set(task.id, aggregateResult.data)
        }
      }
      
      // 2. 할 일 순위 매기기
      const rankResult = await this.rankTasks({
        tasks,
        analyses: aggregatedAnalyses
      })
      
      if (!rankResult.success || !rankResult.data) {
        return { success: false, error: rankResult.error }
      }
      
      // 3. One Thing 특정
      const oneThingResult = await this.identifyOneThing({
        rankedTasks: rankResult.data,
        userPreferences
      })
      
      if (!oneThingResult.success || !oneThingResult.data) {
        return { success: false, error: oneThingResult.error }
      }
      
      // 4. 추천 이유 생성
      const taskAnalysis = analysisResults.get(oneThingResult.data.oneThing.id)
      
      const recommendationResult = await this.generateRecommendation({
        oneThing: oneThingResult.data,
        originalTask: oneThingResult.data.oneThing,
        allInsights: {
          socratic: taskAnalysis?.socratic?.insights,
          mckinsey: taskAnalysis?.mckinsey?.priorityScore
        }
      })
      
      if (!recommendationResult.success || !recommendationResult.data) {
        return { success: false, error: recommendationResult.error }
      }
      
      return {
        success: true,
        oneThing: oneThingResult.data.oneThing,
        recommendation: recommendationResult.data,
        rankedTasks: rankResult.data
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'One Thing 추천 중 오류가 발생했습니다.'
      }
    }
  }
  
  /**
   * 빠른 One Thing 추천 (분석 없이 기존 점수만 사용)
   */
  async quickFindOneThing(
    tasks: Task[],
    userPreferences?: UserPreferences
  ): Promise<{
    success: boolean
    oneThing?: Task
    rankedTasks?: RankTasksOutput
    error?: string
  }> {
    try {
      if (tasks.length === 0) {
        return { success: false, error: '분석할 작업이 없습니다.' }
      }
      
      // 기존 priority_score를 기반으로 간단한 분석 생성
      const simpleAnalyses = new Map<string, AggregateAnalysisOutput>()
      
      for (const task of tasks) {
        const score = task.priority_score * 10 || 50
        simpleAnalyses.set(task.id, {
          combinedScore: score,
          scoreBreakdown: {
            socraticWeight: 0,
            mckinseyWeight: 1,
            socraticScore: 0,
            mckinseyScore: score
          },
          strengthAreas: [],
          concernAreas: ['상세 분석이 필요합니다'],
          overallAssessment: '기존 점수 기반 평가'
        })
      }
      
      // 순위 매기기
      const rankResult = await this.rankTasks({
        tasks,
        analyses: simpleAnalyses
      })
      
      if (!rankResult.success || !rankResult.data) {
        return { success: false, error: rankResult.error }
      }
      
      // One Thing 특정
      const oneThingResult = await this.identifyOneThing({
        rankedTasks: rankResult.data,
        userPreferences
      })
      
      if (!oneThingResult.success || !oneThingResult.data) {
        return { success: false, error: oneThingResult.error }
      }
      
      return {
        success: true,
        oneThing: oneThingResult.data.oneThing,
        rankedTasks: rankResult.data
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '빠른 추천 중 오류가 발생했습니다.'
      }
    }
  }
  
  /**
   * 캐시된 분석 가져오기
   */
  getCachedAnalysis(taskId: string): AggregateAnalysisOutput | undefined {
    return this.analysisCache.get(taskId)
  }
  
  /**
   * 캐시 초기화
   */
  clearCache(): void {
    this.analysisCache.clear()
  }
}

// 싱글톤 인스턴스
export const priorityAgent = new PriorityAgentImpl()

// 티어 설명 re-export
export { tierDescriptions }

