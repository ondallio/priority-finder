// ============================================
// 스킬: 우선순위 매트릭스 생성 (아이젠하워)
// ============================================

import { Task } from '@/lib/supabase'
import {
  CreatePriorityMatrixInput,
  CreatePriorityMatrixOutput,
  PriorityFactor,
  Quadrant,
  SkillResult
} from '../../types'

/**
 * 중요도 요인 분석
 */
function analyzeImportanceFactors(
  task: Task,
  problem: CreatePriorityMatrixInput['allAnalysis']['problem'],
  rootCause: CreatePriorityMatrixInput['allAnalysis']['rootCause']
): PriorityFactor[] {
  const factors: PriorityFactor[] = []
  
  // 1. 목표 연결성 (가중치: 0.25)
  const goalAlignment = rootCause.rootCause.includes('핵심') ? 8 : 
                        rootCause.rootCause.includes('높은 가치') ? 7 : 5
  factors.push({
    factor: '목표 연결성',
    weight: 0.25,
    score: goalAlignment
  })
  
  // 2. 결과의 영향력 (가중치: 0.25)
  const impactScore = problem.successCriteria.length >= 3 ? 8 :
                      problem.successCriteria.length >= 2 ? 6 : 4
  factors.push({
    factor: '결과의 영향력',
    weight: 0.25,
    score: impactScore
  })
  
  // 3. 대체 불가능성 (가중치: 0.2)
  const irreplaceability = task.category === 'have_to_do' ? 7 : 5
  factors.push({
    factor: '대체 불가능성',
    weight: 0.2,
    score: irreplaceability
  })
  
  // 4. 장기적 가치 (가중치: 0.15)
  const longTermValue = rootCause.actionableInsights.some(i => i.includes('우선순위를 높게')) ? 8 : 5
  factors.push({
    factor: '장기적 가치',
    weight: 0.15,
    score: longTermValue
  })
  
  // 5. 기존 중요도 점수 (가중치: 0.15)
  factors.push({
    factor: '사용자 평가 중요도',
    weight: 0.15,
    score: task.importance_score
  })
  
  return factors
}

/**
 * 긴급도 요인 분석
 */
function analyzeUrgencyFactors(
  task: Task,
  context: CreatePriorityMatrixInput['allAnalysis']['context']
): PriorityFactor[] {
  const factors: PriorityFactor[] = []
  
  // 1. 마감일 근접성 (가중치: 0.35)
  let deadlineScore = 3
  if (task.deadline) {
    const daysLeft = Math.ceil(
      (new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    if (daysLeft <= 0) deadlineScore = 10
    else if (daysLeft <= 1) deadlineScore = 9
    else if (daysLeft <= 3) deadlineScore = 8
    else if (daysLeft <= 7) deadlineScore = 6
    else if (daysLeft <= 14) deadlineScore = 4
    else deadlineScore = 2
  }
  factors.push({
    factor: '마감일 근접성',
    weight: 0.35,
    score: deadlineScore
  })
  
  // 2. 지연 비용 (가중치: 0.25)
  const delayScore = task.category === 'have_to_do' ? 7 : 4
  factors.push({
    factor: '지연 비용',
    weight: 0.25,
    score: delayScore
  })
  
  // 3. 의존성 (가중치: 0.2)
  const dependencyScore = context.who.length > 2 ? 7 : 4
  factors.push({
    factor: '의존성/영향 범위',
    weight: 0.2,
    score: dependencyScore
  })
  
  // 4. 기존 긴급도 점수 (가중치: 0.2)
  factors.push({
    factor: '사용자 평가 긴급도',
    weight: 0.2,
    score: task.urgency_score
  })
  
  return factors
}

/**
 * 가중 점수 계산
 */
function calculateWeightedScore(factors: PriorityFactor[]): number {
  const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0)
  
  // 0으로 나누기 방지
  if (totalWeight === 0) {
    return 0
  }
  
  const weightedSum = factors.reduce((sum, f) => sum + (f.score * f.weight), 0)
  return Number((weightedSum / totalWeight).toFixed(1))
}

/**
 * 사분면 결정
 */
function determineQuadrant(importance: number, urgency: number): Quadrant {
  const importanceThreshold = 6
  const urgencyThreshold = 6
  
  if (importance >= importanceThreshold && urgency >= urgencyThreshold) {
    return 'do_first' // 1사분면: 중요하고 긴급함
  } else if (importance >= importanceThreshold && urgency < urgencyThreshold) {
    return 'schedule' // 2사분면: 중요하지만 긴급하지 않음
  } else if (importance < importanceThreshold && urgency >= urgencyThreshold) {
    return 'delegate' // 3사분면: 긴급하지만 중요하지 않음
  } else {
    return 'eliminate' // 4사분면: 중요하지도 긴급하지도 않음
  }
}

/**
 * 우선순위 매트릭스 생성 스킬
 */
export async function createPriorityMatrix(
  input: CreatePriorityMatrixInput
): Promise<SkillResult<CreatePriorityMatrixOutput>> {
  try {
    const { task, allAnalysis } = input
    const { problem, context, rootCause } = allAnalysis
    
    // 1. 중요도 요인 분석
    const importanceFactors = analyzeImportanceFactors(task, problem, rootCause)
    
    // 2. 긴급도 요인 분석
    const urgencyFactors = analyzeUrgencyFactors(task, context)
    
    // 3. 가중 점수 계산
    const importance = calculateWeightedScore(importanceFactors)
    const urgency = calculateWeightedScore(urgencyFactors)
    
    // 4. 사분면 결정
    const quadrant = determineQuadrant(importance, urgency)
    
    return {
      success: true,
      data: {
        importance,
        urgency,
        quadrant,
        importanceFactors,
        urgencyFactors
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '우선순위 매트릭스 생성 중 오류가 발생했습니다.'
    }
  }
}

/**
 * 사분면 설명 (한국어)
 */
export const quadrantDescriptions: Record<Quadrant, { name: string; action: string; color: string }> = {
  do_first: {
    name: '즉시 실행',
    action: '지금 바로 착수하세요. 다른 모든 것보다 우선합니다.',
    color: 'red'
  },
  schedule: {
    name: '계획 수립',
    action: '중요한 일입니다. 충분한 시간을 확보하여 계획적으로 진행하세요.',
    color: 'blue'
  },
  delegate: {
    name: '위임/신속 처리',
    action: '빠르게 처리하되 과도한 시간을 투자하지 마세요. 가능하면 위임하세요.',
    color: 'yellow'
  },
  eliminate: {
    name: '제거/보류',
    action: '정말 필요한지 재검토하세요. 제거하거나 나중으로 미룰 수 있습니다.',
    color: 'gray'
  }
}

