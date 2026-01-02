// ============================================
// 스킬: 통찰 추출
// ============================================

import {
  ExtractInsightsInput,
  ExtractInsightsOutput,
  SkillResult
} from '../../types'
import { valueKeywords, emotionKeywords } from '../questions'

/**
 * 핵심 동기 분석
 */
function findCoreMotivation(answers: { answer: string }[]): string {
  const allText = answers.map(a => a.answer).join(' ')
  
  // 동기 패턴 찾기
  const motivationPatterns = [
    { pattern: /(성장|발전|배움)/g, motivation: '자기 성장과 발전에 대한 욕구' },
    { pattern: /(인정|칭찬|존경)/g, motivation: '타인으로부터의 인정과 존경에 대한 욕구' },
    { pattern: /(안정|안전|보장)/g, motivation: '안정과 확실성에 대한 욕구' },
    { pattern: /(자유|자율|독립)/g, motivation: '자유와 자율성에 대한 욕구' },
    { pattern: /(성취|달성|완수)/g, motivation: '목표 달성과 성취에 대한 욕구' },
    { pattern: /(관계|사람|가족)/g, motivation: '관계와 연결에 대한 욕구' },
    { pattern: /(의미|가치|기여)/g, motivation: '의미 있는 삶에 대한 욕구' },
    { pattern: /(돈|수입|경제)/g, motivation: '경제적 안정에 대한 욕구' }
  ]
  
  let maxCount = 0
  let dominantMotivation = '아직 명확한 동기가 드러나지 않았습니다'
  
  for (const { pattern, motivation } of motivationPatterns) {
    const matches = allText.match(pattern)
    const count = matches ? matches.length : 0
    if (count > maxCount) {
      maxCount = count
      dominantMotivation = motivation
    }
  }
  
  return dominantMotivation
}

/**
 * 숨겨진 두려움 찾기
 */
function findHiddenFears(answers: { answer: string }[]): string[] {
  const allText = answers.map(a => a.answer).join(' ')
  const fears: string[] = []
  
  const fearPatterns = [
    { pattern: /(실패|망|못)/g, fear: '실패에 대한 두려움' },
    { pattern: /(거절|비난|비판)/g, fear: '거절과 비판에 대한 두려움' },
    { pattern: /(혼자|외로|고립)/g, fear: '고립에 대한 두려움' },
    { pattern: /(시간|늦|못 따라)/g, fear: '시간 부족에 대한 두려움' },
    { pattern: /(능력|자격|부족)/g, fear: '능력 부족에 대한 두려움' },
    { pattern: /(변화|새로운|익숙하지)/g, fear: '변화에 대한 두려움' },
    { pattern: /(후회|놓치|기회)/g, fear: '기회를 놓칠까 하는 두려움' }
  ]
  
  for (const { pattern, fear } of fearPatterns) {
    if (pattern.test(allText)) {
      fears.push(fear)
    }
  }
  
  return fears.length > 0 ? fears : ['명확한 두려움이 드러나지 않았습니다']
}

/**
 * 진정한 가치 찾기
 */
function findTrueValues(answers: { answer: string }[]): string[] {
  const allText = answers.map(a => a.answer).join(' ')
  const foundValues: string[] = []
  
  const valueTranslations: Record<string, string> = {
    growth: '성장',
    stability: '안정',
    recognition: '인정',
    freedom: '자유',
    connection: '관계',
    achievement: '성취',
    creativity: '창의성',
    impact: '영향력'
  }
  
  for (const [value, keywords] of Object.entries(valueKeywords)) {
    let count = 0
    for (const keyword of keywords) {
      const regex = new RegExp(keyword, 'g')
      const matches = allText.match(regex)
      count += matches ? matches.length : 0
    }
    if (count >= 1) {
      foundValues.push(valueTranslations[value] || value)
    }
  }
  
  return foundValues.length > 0 ? foundValues : ['가치가 아직 명확하지 않습니다']
}

/**
 * 갈등하는 욕구 찾기
 */
function findConflictingDesires(answers: { answer: string }[]): string[] {
  const allText = answers.map(a => a.answer).join(' ')
  const conflicts: string[] = []
  
  const conflictPairs = [
    { a: '안정', b: '도전', conflict: '안정 vs 도전' },
    { a: '자유', b: '책임', conflict: '자유 vs 책임' },
    { a: '혼자', b: '함께', conflict: '독립 vs 협력' },
    { a: '지금', b: '나중', conflict: '현재 vs 미래' },
    { a: '해야', b: '하고 싶', conflict: '의무 vs 욕구' },
    { a: '나', b: '다른 사람', conflict: '자기 vs 타인' }
  ]
  
  for (const { a, b, conflict } of conflictPairs) {
    if (allText.includes(a) && allText.includes(b)) {
      conflicts.push(conflict)
    }
  }
  
  // 문장에서 '하지만', '그런데', '반면' 등의 갈등 표현 찾기
  if (/하지만|그런데|반면|그렇지만|그러나/.test(allText)) {
    if (conflicts.length === 0) {
      conflicts.push('내면의 갈등이 감지됨')
    }
  }
  
  return conflicts
}

/**
 * 종합 추천 생성
 */
function generateRecommendation(
  motivation: string,
  fears: string[],
  values: string[],
  conflicts: string[]
): string {
  let recommendation = ''
  
  // 핵심 동기 기반 추천
  recommendation += `당신의 핵심 동기는 "${motivation}"로 보입니다. `
  
  // 가치 기반 추천
  if (values.length > 0 && values[0] !== '가치가 아직 명확하지 않습니다') {
    recommendation += `특히 "${values.slice(0, 2).join(', ')}"을(를) 중요하게 여기시네요. `
  }
  
  // 두려움 고려
  if (fears.length > 0 && fears[0] !== '명확한 두려움이 드러나지 않았습니다') {
    recommendation += `"${fears[0]}"이(가) 의사결정에 영향을 줄 수 있습니다. `
  }
  
  // 갈등 고려
  if (conflicts.length > 0) {
    recommendation += `"${conflicts[0]}" 사이에서 균형을 찾는 것이 중요해 보입니다.`
  }
  
  return recommendation || '더 많은 답변을 통해 깊은 통찰을 얻을 수 있습니다.'
}

/**
 * 통찰 추출 스킬
 */
export async function extractInsights(
  input: ExtractInsightsInput
): Promise<SkillResult<ExtractInsightsOutput>> {
  try {
    const { allAnswers } = input
    
    if (allAnswers.length === 0) {
      return {
        success: false,
        error: '분석할 답변이 없습니다.'
      }
    }
    
    // 1. 핵심 동기 찾기
    const coreMotivation = findCoreMotivation(allAnswers)
    
    // 2. 숨겨진 두려움 찾기
    const hiddenFears = findHiddenFears(allAnswers)
    
    // 3. 진정한 가치 찾기
    const trueValues = findTrueValues(allAnswers)
    
    // 4. 갈등하는 욕구 찾기
    const conflictingDesires = findConflictingDesires(allAnswers)
    
    // 5. 종합 추천 생성
    const recommendation = generateRecommendation(
      coreMotivation,
      hiddenFears,
      trueValues,
      conflictingDesires
    )
    
    return {
      success: true,
      data: {
        coreMotivation,
        hiddenFears,
        trueValues,
        conflictingDesires,
        recommendation
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '통찰 추출 중 오류가 발생했습니다.'
    }
  }
}

