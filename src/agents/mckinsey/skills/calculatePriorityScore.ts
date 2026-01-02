// ============================================
// 스킬: 우선순위 점수 계산
// ============================================

import { Task } from '@/lib/supabase'
import {
  CalculatePriorityScoreInput,
  CalculatePriorityScoreOutput,
  PriorityScoreBreakdown,
  SkillResult
} from '../../types'
import { quadrantDescriptions } from './createPriorityMatrix'

/**
 * 매트릭스 점수 계산
 */
function calculateMatrixScore(importance: number, urgency: number): number {
  // 중요도와 긴급도의 가중 평균 (중요도에 더 높은 가중치)
  const weightedScore = (importance * 0.6 + urgency * 0.4)
  // 0-10 점수를 0-100으로 변환
  return Math.round(weightedScore * 10)
}

/**
 * 이해관계자 영향 점수 계산
 */
function calculateStakeholderScore(
  stakeholders: CalculatePriorityScoreInput['stakeholders']
): number {
  let score = 50 // 기본 점수
  
  // 고영향 이해관계자 수에 따른 점수
  const highImpact = stakeholders.stakeholders.filter(s => s.impact === 'high').length
  score += highImpact * 10
  
  // Blocker가 있으면 점수 감소
  const blockers = stakeholders.stakeholders.filter(s => s.role === 'blocker').length
  score -= blockers * 5
  
  // Supporter가 있으면 점수 증가
  const supporters = stakeholders.stakeholders.filter(s => s.role === 'supporter').length
  score += supporters * 3
  
  return Math.max(0, Math.min(100, score))
}

/**
 * 사분면 보정 점수
 */
function getQuadrantBonus(quadrant: string): number {
  switch (quadrant) {
    case 'do_first': return 20
    case 'schedule': return 10
    case 'delegate': return 0
    case 'eliminate': return -10
    default: return 0
  }
}

/**
 * 신뢰도 계산
 */
function calculateConfidence(
  task: Task,
  hasDeadline: boolean,
  stakeholderCount: number
): number {
  let confidence = 70 // 기본 신뢰도
  
  // 마감일이 있으면 신뢰도 증가
  if (hasDeadline) confidence += 10
  
  // 중요도/긴급도가 설정되어 있으면 신뢰도 증가
  if (task.importance_score !== 5) confidence += 5
  if (task.urgency_score !== 5) confidence += 5
  
  // 이해관계자 분석이 충분하면 신뢰도 증가
  if (stakeholderCount >= 3) confidence += 5
  
  // 설명이 있으면 신뢰도 증가
  if (task.description && task.description.length > 20) confidence += 5
  
  return Math.min(100, confidence)
}

/**
 * 추천 메시지 생성
 */
function generateRecommendation(
  finalScore: number,
  quadrant: string,
  confidence: number
): string {
  const quadrantInfo = quadrantDescriptions[quadrant as keyof typeof quadrantDescriptions]
  
  let recommendation = ''
  
  // 점수 기반 메시지
  if (finalScore >= 80) {
    recommendation = `🔴 최우선 순위입니다. ${quadrantInfo.action}`
  } else if (finalScore >= 60) {
    recommendation = `🟡 높은 우선순위입니다. ${quadrantInfo.action}`
  } else if (finalScore >= 40) {
    recommendation = `🟢 보통 우선순위입니다. ${quadrantInfo.action}`
  } else {
    recommendation = `⚪ 낮은 우선순위입니다. ${quadrantInfo.action}`
  }
  
  // 신뢰도 기반 추가 메시지
  if (confidence < 70) {
    recommendation += ' (더 많은 정보가 있으면 정확도가 높아집니다)'
  }
  
  return recommendation
}

/**
 * 우선순위 점수 계산 스킬
 */
export async function calculatePriorityScore(
  input: CalculatePriorityScoreInput
): Promise<SkillResult<CalculatePriorityScoreOutput>> {
  try {
    const { task, matrix, stakeholders } = input
    
    // 1. 매트릭스 점수 계산
    const matrixScore = calculateMatrixScore(matrix.importance, matrix.urgency)
    
    // 2. 이해관계자 영향 점수 계산
    const stakeholderScore = calculateStakeholderScore(stakeholders)
    
    // 3. 사분면 보정
    const quadrantBonus = getQuadrantBonus(matrix.quadrant)
    
    // 4. 최종 점수 계산
    const breakdown: PriorityScoreBreakdown[] = [
      {
        category: '중요도-긴급도 매트릭스',
        weight: 0.5,
        score: matrixScore,
        contribution: matrixScore * 0.5
      },
      {
        category: '이해관계자 영향',
        weight: 0.3,
        score: stakeholderScore,
        contribution: stakeholderScore * 0.3
      },
      {
        category: '사분면 보정',
        weight: 0.2,
        score: 50 + quadrantBonus, // 기본 50에 보정
        contribution: (50 + quadrantBonus) * 0.2
      }
    ]
    
    const finalScore = Math.round(
      breakdown.reduce((sum, b) => sum + b.contribution, 0)
    )
    
    // 5. 신뢰도 계산
    const confidence = calculateConfidence(
      task,
      !!task.deadline,
      stakeholders.stakeholders.length
    )
    
    // 6. 추천 메시지 생성
    const recommendation = generateRecommendation(finalScore, matrix.quadrant, confidence)
    
    return {
      success: true,
      data: {
        finalScore: Math.max(0, Math.min(100, finalScore)),
        confidence,
        breakdown,
        recommendation
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '우선순위 점수 계산 중 오류가 발생했습니다.'
    }
  }
}

