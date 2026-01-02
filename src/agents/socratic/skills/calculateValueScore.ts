// ============================================
// 스킬: 가치 점수 계산
// ============================================

import {
  CalculateValueScoreInput,
  CalculateValueScoreOutput,
  SkillResult,
  ValueScoreBreakdown
} from '../../types'

/**
 * 내재적 가치 점수 계산
 * - 동기의 깊이와 진정성 평가
 */
function calculateIntrinsicValue(
  coreMotivation: string,
  trueValues: string[]
): { score: number; reason: string } {
  let score = 5 // 기본 점수
  let reason = ''
  
  // 성장 관련 동기 (높은 내재적 가치)
  if (coreMotivation.includes('성장') || coreMotivation.includes('발전')) {
    score += 2
    reason = '성장 지향적 동기가 강함'
  }
  
  // 의미 관련 동기
  if (coreMotivation.includes('의미') || coreMotivation.includes('가치')) {
    score += 2
    reason = '의미 추구 동기가 강함'
  }
  
  // 외부 동기 (낮은 내재적 가치)
  if (coreMotivation.includes('인정') || coreMotivation.includes('경제')) {
    score -= 1
    reason = reason || '외부적 동기 요소가 있음'
  }
  
  // 가치가 많이 발견되면 추가 점수
  if (trueValues.length >= 3) {
    score += 1
  }
  
  return { 
    score: Math.max(1, Math.min(10, score)), 
    reason: reason || '보통 수준의 내재적 가치'
  }
}

/**
 * 가치 정렬도 점수 계산
 * - 발견된 가치들이 일관성 있는지 평가
 */
function calculateAlignmentScore(
  trueValues: string[],
  conflictingDesires: string[]
): { score: number; reason: string } {
  let score = 7 // 기본 점수
  let reason = ''
  
  // 갈등이 많으면 정렬도 낮음
  if (conflictingDesires.length >= 3) {
    score -= 3
    reason = '내면의 갈등이 많음'
  } else if (conflictingDesires.length >= 1) {
    score -= 1
    reason = '약간의 내면 갈등이 있음'
  }
  
  // 가치가 명확하면 정렬도 높음
  if (trueValues.length >= 2 && !trueValues[0].includes('명확하지')) {
    score += 2
    reason = reason || '가치가 명확하게 드러남'
  }
  
  // 가치가 불명확하면 정렬도 낮음
  if (trueValues[0]?.includes('명확하지')) {
    score -= 2
    reason = '가치가 아직 불명확함'
  }
  
  return { 
    score: Math.max(1, Math.min(10, score)), 
    reason: reason || '보통 수준의 가치 정렬'
  }
}

/**
 * 감정적 무게 점수 계산
 * - 두려움과 동기의 감정적 강도 평가
 */
function calculateEmotionalWeight(
  hiddenFears: string[],
  coreMotivation: string
): { score: number; reason: string } {
  let score = 5 // 기본 점수
  let reason = ''
  
  // 두려움이 많으면 감정적 무게 높음
  if (hiddenFears.length >= 3) {
    score += 3
    reason = '강한 감정적 투자가 있음'
  } else if (hiddenFears.length >= 1 && !hiddenFears[0].includes('드러나지')) {
    score += 2
    reason = '적절한 감정적 연결이 있음'
  }
  
  // 동기가 강하면 감정적 무게 높음
  if (coreMotivation.includes('욕구') || coreMotivation.includes('열망')) {
    score += 1
  }
  
  // 두려움이 없으면 감정적 연결이 약할 수 있음
  if (hiddenFears[0]?.includes('드러나지')) {
    score -= 1
    reason = reason || '감정적 연결이 약할 수 있음'
  }
  
  return { 
    score: Math.max(1, Math.min(10, score)), 
    reason: reason || '보통 수준의 감정적 무게'
  }
}

/**
 * 가치 점수 계산 스킬
 */
export async function calculateValueScore(
  input: CalculateValueScoreInput
): Promise<SkillResult<CalculateValueScoreOutput>> {
  try {
    const { insights, task } = input
    const { coreMotivation, hiddenFears, trueValues, conflictingDesires } = insights
    
    // 1. 내재적 가치 계산
    const intrinsic = calculateIntrinsicValue(coreMotivation, trueValues)
    
    // 2. 가치 정렬도 계산
    const alignment = calculateAlignmentScore(trueValues, conflictingDesires)
    
    // 3. 감정적 무게 계산
    const emotional = calculateEmotionalWeight(hiddenFears, coreMotivation)
    
    // 4. 종합 점수 계산 (가중 평균)
    const weights = {
      intrinsic: 0.4,
      alignment: 0.3,
      emotional: 0.3
    }
    
    const totalValueScore = Number((
      intrinsic.score * weights.intrinsic +
      alignment.score * weights.alignment +
      emotional.score * weights.emotional
    ).toFixed(1))
    
    // 5. 상세 분석 구성
    const breakdown: ValueScoreBreakdown[] = [
      {
        factor: '내재적 가치',
        score: intrinsic.score,
        reason: intrinsic.reason
      },
      {
        factor: '가치 정렬도',
        score: alignment.score,
        reason: alignment.reason
      },
      {
        factor: '감정적 무게',
        score: emotional.score,
        reason: emotional.reason
      }
    ]
    
    // 태스크 카테고리 보너스
    if (task.category === 'want_to_do') {
      // '하고 싶은 일'은 내재적 가치가 높을 가능성
      breakdown.push({
        factor: '카테고리 보너스',
        score: 1,
        reason: '하고 싶은 일로 분류됨'
      })
    }
    
    return {
      success: true,
      data: {
        intrinsicValue: intrinsic.score,
        alignmentScore: alignment.score,
        emotionalWeight: emotional.score,
        totalValueScore: Math.min(10, totalValueScore),
        breakdown
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '가치 점수 계산 중 오류가 발생했습니다.'
    }
  }
}

