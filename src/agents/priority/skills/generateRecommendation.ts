// ============================================
// 스킬: 추천 이유 생성
// ============================================

import {
  GenerateRecommendationInput,
  GenerateRecommendationOutput,
  ReasoningPoint,
  ActionStep,
  SkillResult
} from '../../types'

/**
 * 헤드라인 생성
 */
function generateHeadline(confidence: number): string {
  if (confidence >= 85) {
    return '🎯 지금 당신이 집중해야 할 단 하나의 일'
  } else if (confidence >= 70) {
    return '✨ 가장 높은 우선순위로 추천합니다'
  } else {
    return '💡 이 일에 먼저 집중해보세요'
  }
}

/**
 * 요약 생성
 */
function generateSummary(
  input: GenerateRecommendationInput
): string {
  const { oneThing, originalTask } = input
  const { confidence, timingAdvice } = oneThing
  
  let summary = `"${originalTask.title}"이(가) 지금 가장 중요한 일입니다. `
  
  if (confidence >= 80) {
    summary += '분석 결과가 명확하게 이 작업을 가리킵니다. '
  }
  
  summary += timingAdvice
  
  return summary
}

/**
 * 추론 포인트 생성
 */
function generateReasoningPoints(
  input: GenerateRecommendationInput
): ReasoningPoint[] {
  const { oneThing, originalTask, allInsights } = input
  const points: ReasoningPoint[] = []
  
  // 소크라테스 인사이트 기반 이유
  if (allInsights.socratic) {
    const { coreMotivation, trueValues } = allInsights.socratic
    
    points.push({
      point: '내면의 동기',
      explanation: `이 일은 당신의 "${coreMotivation}"와 연결되어 있습니다.`
    })
    
    if (trueValues.length > 0 && !trueValues[0].includes('명확하지')) {
      points.push({
        point: '핵심 가치 정렬',
        explanation: `당신이 중요하게 여기는 ${trueValues.slice(0, 2).join(', ')}과(와) 맞닿아 있습니다.`
      })
    }
  }
  
  // 맥킨지 인사이트 기반 이유
  if (allInsights.mckinsey) {
    const { finalScore, recommendation } = allInsights.mckinsey
    
    if (finalScore >= 70) {
      points.push({
        point: '객관적 우선순위',
        explanation: `체계적 분석 결과 ${finalScore}점의 높은 우선순위를 기록했습니다.`
      })
    }
    
    points.push({
      point: '전략적 판단',
      explanation: recommendation.replace(/[🔴🟡🟢⚪]/g, '').trim()
    })
  }
  
  // 결정 요인 기반 이유
  for (const factor of oneThing.decisionFactors.slice(0, 2)) {
    points.push({
      point: factor.factor,
      explanation: factor.reasoning
    })
  }
  
  // 기본 이유 (포인트가 부족한 경우)
  if (points.length < 2) {
    points.push({
      point: '종합적 판단',
      explanation: '여러 분석 요소를 종합했을 때 이 작업이 가장 높은 점수를 받았습니다.'
    })
  }
  
  return points.slice(0, 4) // 최대 4개
}

/**
 * 액션 스텝 생성
 */
function generateActionSteps(
  input: GenerateRecommendationInput
): ActionStep[] {
  const { originalTask } = input
  const steps: ActionStep[] = []
  
  // 1단계: 시작
  steps.push({
    step: 1,
    action: `"${originalTask.title}" 시작을 위한 환경 정리`,
    timeEstimate: '5분'
  })
  
  // 2단계: 집중
  if (originalTask.deadline) {
    const daysLeft = Math.ceil(
      (new Date(originalTask.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    
    if (daysLeft <= 1) {
      steps.push({
        step: 2,
        action: '방해 요소 차단 후 집중 모드 돌입',
        timeEstimate: '즉시'
      })
    } else {
      steps.push({
        step: 2,
        action: '25분 집중 + 5분 휴식 (포모도로) 시작',
        timeEstimate: '30분 사이클'
      })
    }
  } else {
    steps.push({
      step: 2,
      action: '첫 번째 작은 단계부터 시작',
      timeEstimate: '15-30분'
    })
  }
  
  // 3단계: 진행
  if (originalTask.category === 'have_to_do') {
    steps.push({
      step: 3,
      action: '요구사항 충족 여부 중간 점검',
      timeEstimate: '중간 지점'
    })
  } else {
    steps.push({
      step: 3,
      action: '진행 상황 기록 및 자기 피드백',
      timeEstimate: '중간 지점'
    })
  }
  
  // 4단계: 완료
  steps.push({
    step: 4,
    action: '완료 후 결과물 점검 및 상태 업데이트',
    timeEstimate: '10분'
  })
  
  return steps
}

/**
 * 동기 부여 메시지 생성
 */
function generateMotivationalMessage(
  input: GenerateRecommendationInput
): string {
  const { oneThing, allInsights } = input
  
  const messages = [
    '지금 시작하면 내일의 당신이 감사할 것입니다.',
    '완벽한 시작은 없습니다. 지금 바로 시작하세요.',
    '한 가지에 집중하면, 모든 것이 달라집니다.',
    '가장 중요한 일을 먼저 하면, 나머지는 자연스럽게 따라옵니다.',
    '지금 이 순간의 선택이 미래를 만듭니다.'
  ]
  
  // 소크라테스 인사이트가 있으면 맞춤 메시지
  if (allInsights.socratic) {
    const { coreMotivation } = allInsights.socratic
    if (coreMotivation.includes('성장')) {
      return '이 일을 통해 당신은 한 단계 더 성장할 것입니다. 시작하세요!'
    }
    if (coreMotivation.includes('인정')) {
      return '당신의 노력은 반드시 인정받을 것입니다. 지금 시작하세요!'
    }
  }
  
  // 확신도 기반 메시지
  if (oneThing.confidence >= 85) {
    return '분석이 명확합니다. 망설이지 말고 지금 바로 시작하세요!'
  }
  
  // 랜덤 메시지
  return messages[Math.floor(Math.random() * messages.length)]
}

/**
 * 경고 노트 생성
 */
function generateWarningNotes(
  input: GenerateRecommendationInput
): string[] | undefined {
  const { oneThing, originalTask, allInsights } = input
  const warnings: string[] = []
  
  // 확신도가 낮으면 경고
  if (oneThing.confidence < 60) {
    warnings.push('분석 데이터가 부족합니다. 더 많은 정보를 입력하면 정확도가 높아집니다.')
  }
  
  // 마감일 관련 경고
  if (originalTask.deadline) {
    const daysLeft = Math.ceil(
      (new Date(originalTask.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    if (daysLeft <= 0) {
      warnings.push('⚠️ 마감일이 지났습니다! 즉시 조치가 필요합니다.')
    } else if (daysLeft === 1) {
      warnings.push('⏰ 마감일이 내일입니다. 오늘 집중하세요.')
    }
  }
  
  // 내면 갈등 경고
  if (allInsights.socratic?.conflictingDesires?.length && 
      allInsights.socratic.conflictingDesires.length >= 2) {
    warnings.push('내면의 갈등이 감지되었습니다. 명확한 의도를 가지고 시작하세요.')
  }
  
  return warnings.length > 0 ? warnings : undefined
}

/**
 * 추천 이유 생성 스킬
 */
export async function generateRecommendation(
  input: GenerateRecommendationInput
): Promise<SkillResult<GenerateRecommendationOutput>> {
  try {
    const { oneThing } = input
    
    // 1. 헤드라인 생성
    const headline = generateHeadline(oneThing.confidence)
    
    // 2. 요약 생성
    const summary = generateSummary(input)
    
    // 3. 추론 포인트 생성
    const reasoning = generateReasoningPoints(input)
    
    // 4. 액션 스텝 생성
    const actionSteps = generateActionSteps(input)
    
    // 5. 동기 부여 메시지 생성
    const motivationalMessage = generateMotivationalMessage(input)
    
    // 6. 경고 노트 생성
    const warningNotes = generateWarningNotes(input)
    
    return {
      success: true,
      data: {
        headline,
        summary,
        reasoning,
        actionSteps,
        motivationalMessage,
        warningNotes
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '추천 생성 중 오류가 발생했습니다.'
    }
  }
}

