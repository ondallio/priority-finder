// ============================================
// 스킬: 분석 통합
// ============================================

import {
  AggregateAnalysisInput,
  AggregateAnalysisOutput,
  SkillResult
} from '../../types'

/**
 * 소크라테스 점수를 0-100 스케일로 변환
 */
function normalizeSocraticScore(valueScore: number): number {
  // valueScore는 0-10 스케일이므로 10을 곱함
  return valueScore * 10
}

/**
 * 강점 영역 식별
 */
function identifyStrengths(
  socraticResult?: AggregateAnalysisInput['socraticResult'],
  mckinseyResult?: AggregateAnalysisInput['mckinseyResult']
): string[] {
  const strengths: string[] = []
  
  // 소크라테스 분석 기반 강점
  if (socraticResult) {
    const { valueScore, insights } = socraticResult
    
    if (valueScore.intrinsicValue >= 7) {
      strengths.push('높은 내재적 가치: 진정으로 의미 있는 일입니다')
    }
    
    if (valueScore.alignmentScore >= 7) {
      strengths.push('가치 정렬: 핵심 가치와 잘 맞습니다')
    }
    
    if (insights.trueValues.length >= 2) {
      strengths.push(`명확한 가치: ${insights.trueValues.slice(0, 2).join(', ')}`)
    }
    
    if (insights.conflictingDesires.length === 0) {
      strengths.push('내면의 갈등 없음: 명확한 의지가 있습니다')
    }
  }
  
  // 맥킨지 분석 기반 강점
  if (mckinseyResult) {
    const { priorityScore, matrix } = mckinseyResult
    
    if (matrix.importance >= 7) {
      strengths.push('높은 중요도: 핵심적인 작업입니다')
    }
    
    if (matrix.quadrant === 'do_first') {
      strengths.push('최우선 사분면: 즉시 실행이 필요합니다')
    }
    
    if (priorityScore.confidence >= 80) {
      strengths.push('높은 분석 신뢰도: 데이터가 충분합니다')
    }
  }
  
  return strengths.length > 0 ? strengths : ['추가 분석이 필요합니다']
}

/**
 * 우려 영역 식별
 */
function identifyConcerns(
  socraticResult?: AggregateAnalysisInput['socraticResult'],
  mckinseyResult?: AggregateAnalysisInput['mckinseyResult']
): string[] {
  const concerns: string[] = []
  
  // 소크라테스 분석 기반 우려
  if (socraticResult) {
    const { valueScore, insights } = socraticResult
    
    if (valueScore.intrinsicValue < 5) {
      concerns.push('낮은 내재적 가치: 진정한 동기가 불분명합니다')
    }
    
    if (insights.conflictingDesires.length >= 2) {
      concerns.push(`내면 갈등: ${insights.conflictingDesires[0]}`)
    }
    
    if (insights.hiddenFears.length >= 2) {
      concerns.push('다수의 두려움이 의사결정에 영향을 줄 수 있습니다')
    }
  }
  
  // 맥킨지 분석 기반 우려
  if (mckinseyResult) {
    const { priorityScore, matrix } = mckinseyResult
    
    if (matrix.quadrant === 'eliminate') {
      concerns.push('낮은 우선순위: 이 작업의 필요성을 재검토하세요')
    }
    
    if (matrix.importance < 5 && matrix.urgency >= 7) {
      concerns.push('긴급하지만 덜 중요함: 효율적으로 처리하세요')
    }
    
    if (priorityScore.confidence < 60) {
      concerns.push('분석 신뢰도가 낮음: 더 많은 정보가 필요합니다')
    }
  }
  
  // 분석 부족 우려
  if (!socraticResult && !mckinseyResult) {
    concerns.push('분석 데이터가 없습니다')
  } else if (!socraticResult) {
    concerns.push('소크라테스 분석이 없어 가치 평가가 불완전합니다')
  } else if (!mckinseyResult) {
    concerns.push('맥킨지 분석이 없어 객관적 평가가 불완전합니다')
  }
  
  return concerns
}

/**
 * 종합 평가 생성
 */
function generateOverallAssessment(
  combinedScore: number,
  strengths: string[],
  concerns: string[]
): string {
  let assessment = ''
  
  // 점수 기반 평가
  if (combinedScore >= 75) {
    assessment = '🔴 이 작업은 매우 높은 우선순위입니다. '
  } else if (combinedScore >= 55) {
    assessment = '🟡 이 작업은 중요한 우선순위입니다. '
  } else if (combinedScore >= 35) {
    assessment = '🟢 이 작업은 보통 우선순위입니다. '
  } else {
    assessment = '⚪ 이 작업은 낮은 우선순위입니다. '
  }
  
  // 강점/우려 기반 추가 평가
  if (strengths.length >= 3 && concerns.length <= 1) {
    assessment += '전반적으로 긍정적인 신호가 많습니다.'
  } else if (concerns.length >= 3) {
    assessment += '몇 가지 주의할 점이 있습니다.'
  } else {
    assessment += '균형 잡힌 평가가 필요합니다.'
  }
  
  return assessment
}

/**
 * 분석 통합 스킬
 */
export async function aggregateAnalysis(
  input: AggregateAnalysisInput
): Promise<SkillResult<AggregateAnalysisOutput>> {
  try {
    const { socraticResult, mckinseyResult } = input
    
    // 1. 점수 계산
    let socraticScore = 50 // 기본값
    let mckinseyScore = 50 // 기본값
    let socraticWeight = 0.5
    let mckinseyWeight = 0.5
    
    if (socraticResult) {
      socraticScore = normalizeSocraticScore(socraticResult.valueScore.totalValueScore)
    } else {
      socraticWeight = 0
      mckinseyWeight = 1
    }
    
    if (mckinseyResult) {
      mckinseyScore = mckinseyResult.priorityScore.finalScore
    } else {
      mckinseyWeight = 0
      socraticWeight = 1
    }
    
    // 둘 다 없으면 기본 가중치
    if (!socraticResult && !mckinseyResult) {
      socraticWeight = 0.5
      mckinseyWeight = 0.5
    }
    
    // 2. 종합 점수 계산
    const combinedScore = Math.round(
      socraticScore * socraticWeight + mckinseyScore * mckinseyWeight
    )
    
    // 3. 강점 영역 식별
    const strengthAreas = identifyStrengths(socraticResult, mckinseyResult)
    
    // 4. 우려 영역 식별
    const concernAreas = identifyConcerns(socraticResult, mckinseyResult)
    
    // 5. 종합 평가 생성
    const overallAssessment = generateOverallAssessment(
      combinedScore,
      strengthAreas,
      concernAreas
    )
    
    return {
      success: true,
      data: {
        combinedScore,
        scoreBreakdown: {
          socraticWeight,
          mckinseyWeight,
          socraticScore,
          mckinseyScore
        },
        strengthAreas,
        concernAreas,
        overallAssessment
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '분석 통합 중 오류가 발생했습니다.'
    }
  }
}

