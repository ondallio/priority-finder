// ============================================
// 스킬: One Thing 특정
// ============================================

import { Task } from '@/lib/supabase'
import {
  IdentifyOneThingInput,
  IdentifyOneThingOutput,
  DecisionFactor,
  SkillResult
} from '../../types'

/**
 * 사용자 선호도 기반 조정
 */
function applyUserPreferences(
  tasks: IdentifyOneThingInput['rankedTasks']['rankedTasks'],
  preferences?: IdentifyOneThingInput['userPreferences']
): { task: Task; adjustedScore: number; adjustments: string[] }[] {
  if (!preferences) {
    return tasks.map(t => ({
      task: t.task,
      adjustedScore: t.score,
      adjustments: []
    }))
  }
  
  return tasks.map(ranked => {
    let adjustedScore = ranked.score
    const adjustments: string[] = []
    
    // 위험 감수도 기반 조정
    if (preferences.riskTolerance === 'low') {
      // 안전한 선택 선호 - 해야 할 일에 보너스
      if (ranked.task.category === 'have_to_do') {
        adjustedScore += 5
        adjustments.push('안전한 선택 선호')
      }
    } else if (preferences.riskTolerance === 'high') {
      // 도전적인 선택 선호 - 하고 싶은 일에 보너스
      if (ranked.task.category === 'want_to_do') {
        adjustedScore += 5
        adjustments.push('도전적인 선택 선호')
      }
    }
    
    // 시간 지평 기반 조정
    if (preferences.timeHorizon === 'short') {
      // 단기 집중 - 마감일이 가까운 것에 보너스
      if (ranked.task.deadline) {
        const daysLeft = Math.ceil(
          (new Date(ranked.task.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        )
        if (daysLeft <= 7) {
          adjustedScore += 10
          adjustments.push('단기 마감 우선')
        }
      }
    } else if (preferences.timeHorizon === 'long') {
      // 장기 관점 - 중요도가 높은 것에 보너스
      if (ranked.task.importance_score >= 7) {
        adjustedScore += 5
        adjustments.push('장기적 중요성 고려')
      }
    }
    
    // 에너지 레벨 기반 조정
    if (preferences.energyLevel === 'low') {
      // 낮은 에너지 - 긴급한 것만 집중
      if (ranked.task.urgency_score >= 8) {
        adjustedScore += 5
        adjustments.push('에너지 보존 모드')
      }
    } else if (preferences.energyLevel === 'high') {
      // 높은 에너지 - 도전적인 작업에 보너스
      if (ranked.task.importance_score >= 7 && ranked.task.category === 'want_to_do') {
        adjustedScore += 5
        adjustments.push('높은 에너지 활용')
      }
    }
    
    return {
      task: ranked.task,
      adjustedScore,
      adjustments
    }
  })
}

/**
 * 결정 요인 분석
 */
function analyzeDecisionFactors(
  topTask: Task,
  rankedTasks: IdentifyOneThingInput['rankedTasks']['rankedTasks'],
  adjustments: string[]
): DecisionFactor[] {
  const factors: DecisionFactor[] = []
  
  // 1. 점수 기반 요인
  const topRanked = rankedTasks[0]
  if (topRanked.gap >= 10) {
    factors.push({
      factor: '명확한 점수 차이',
      weight: 0.3,
      reasoning: `다음 작업보다 ${topRanked.gap}점 높습니다`
    })
  }
  
  // 2. 마감일 요인
  if (topTask.deadline) {
    const daysLeft = Math.ceil(
      (new Date(topTask.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    if (daysLeft <= 3) {
      factors.push({
        factor: '임박한 마감',
        weight: 0.25,
        reasoning: `${daysLeft}일 이내에 마감입니다`
      })
    }
  }
  
  // 3. 중요도 요인
  if (topTask.importance_score >= 8) {
    factors.push({
      factor: '높은 중요도',
      weight: 0.2,
      reasoning: '핵심적인 영향을 미치는 작업입니다'
    })
  }
  
  // 4. 카테고리 요인
  if (topTask.category === 'have_to_do') {
    factors.push({
      factor: '의무 사항',
      weight: 0.15,
      reasoning: '외부 기대가 있는 필수 작업입니다'
    })
  } else {
    factors.push({
      factor: '내적 동기',
      weight: 0.15,
      reasoning: '개인적으로 원하는 작업입니다'
    })
  }
  
  // 5. 사용자 선호도 조정 요인
  if (adjustments.length > 0) {
    factors.push({
      factor: '사용자 선호도 반영',
      weight: 0.1,
      reasoning: adjustments.join(', ')
    })
  }
  
  return factors
}

/**
 * 타이밍 조언 생성
 */
function generateTimingAdvice(task: Task): string {
  if (task.deadline) {
    const daysLeft = Math.ceil(
      (new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    
    if (daysLeft <= 0) return '지금 즉시 시작하세요!'
    if (daysLeft <= 1) return '오늘 안에 완료하세요'
    if (daysLeft <= 3) return '오늘 시작하여 마감 전 완료하세요'
    if (daysLeft <= 7) return '이번 주 내에 집중하세요'
    return '계획을 세워 차근차근 진행하세요'
  }
  
  if (task.urgency_score >= 8) {
    return '가능한 빨리 시작하세요'
  }
  
  if (task.importance_score >= 8) {
    return '충분한 시간을 확보하여 집중하세요'
  }
  
  return '여유 있을 때 시작하세요'
}

/**
 * 확신도 계산
 */
function calculateConfidence(
  rankedTasks: IdentifyOneThingInput['rankedTasks']['rankedTasks'],
  adjustments: string[]
): number {
  let confidence = 70 // 기본 확신도
  
  // 1등과 2등의 점수 차이가 크면 확신도 증가
  if (rankedTasks.length >= 2) {
    const gap = rankedTasks[0].score - rankedTasks[1].score
    if (gap >= 20) confidence += 15
    else if (gap >= 10) confidence += 10
    else if (gap >= 5) confidence += 5
    else confidence -= 10 // 차이가 작으면 확신도 감소
  }
  
  // 분석이 충분하면 확신도 증가
  if (rankedTasks[0]?.highlights.length >= 2) {
    confidence += 5
  }
  
  // 사용자 선호도가 반영되었으면 확신도 증가
  if (adjustments.length > 0) {
    confidence += 5
  }
  
  return Math.min(100, Math.max(30, confidence))
}

/**
 * One Thing 특정 스킬
 */
export async function identifyOneThing(
  input: IdentifyOneThingInput
): Promise<SkillResult<IdentifyOneThingOutput>> {
  try {
    const { rankedTasks, userPreferences } = input
    
    if (rankedTasks.rankedTasks.length === 0) {
      return {
        success: false,
        error: '분석할 작업이 없습니다.'
      }
    }
    
    // 1. 사용자 선호도 기반 점수 조정
    const adjustedTasks = applyUserPreferences(
      rankedTasks.rankedTasks,
      userPreferences
    )
    
    // 2. 조정된 점수로 재정렬
    adjustedTasks.sort((a, b) => b.adjustedScore - a.adjustedScore)
    
    // 3. One Thing 선택
    const topTask = adjustedTasks[0]
    const oneThing = topTask.task
    
    // 4. 대안 옵션 (2, 3순위)
    const alternativeOptions = adjustedTasks
      .slice(1, 3)
      .map(t => t.task)
    
    // 5. 결정 요인 분석
    const decisionFactors = analyzeDecisionFactors(
      oneThing,
      rankedTasks.rankedTasks,
      topTask.adjustments
    )
    
    // 6. 타이밍 조언 생성
    const timingAdvice = generateTimingAdvice(oneThing)
    
    // 7. 확신도 계산
    const confidence = calculateConfidence(
      rankedTasks.rankedTasks,
      topTask.adjustments
    )
    
    return {
      success: true,
      data: {
        oneThing,
        confidence,
        alternativeOptions,
        decisionFactors,
        timingAdvice
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'One Thing 특정 중 오류가 발생했습니다.'
    }
  }
}

