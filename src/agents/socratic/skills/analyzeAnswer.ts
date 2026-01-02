// ============================================
// 스킬: 답변 분석
// ============================================

import {
  AnalyzeAnswerInput,
  AnalyzeAnswerOutput,
  SkillResult,
  Sentiment,
  FollowUpSuggestion
} from '../../types'
import { valueKeywords, emotionKeywords } from '../questions'

/**
 * 텍스트에서 키워드 추출
 */
function extractKeyPhrases(text: string): string[] {
  // 한국어 명사/키워드 패턴 (간단한 버전)
  const phrases: string[] = []
  
  // 주요 패턴 찾기
  const patterns = [
    /(\w+)(을|를|이|가)\s*(원|하고|싶|필요)/g,
    /(\w+)(때문|위해|위한)/g,
    /(중요|필요|원하|바라|기대|걱정|두려|불안)/g
  ]
  
  for (const pattern of patterns) {
    const matches = text.match(pattern)
    if (matches) {
      phrases.push(...matches)
    }
  }
  
  // 중복 제거 및 정리
  return [...new Set(phrases)].slice(0, 5)
}

/**
 * 감정 분석
 */
function analyzeSentiment(text: string): { sentiment: Sentiment; intensity: number } {
  let positiveCount = 0
  let negativeCount = 0
  
  // 긍정 키워드 체크
  for (const keyword of emotionKeywords.positive) {
    if (text.includes(keyword)) positiveCount++
  }
  
  // 부정 키워드 체크
  for (const keyword of emotionKeywords.negative) {
    if (text.includes(keyword)) negativeCount++
  }
  
  // 감정 결정
  let sentiment: Sentiment
  if (positiveCount > 0 && negativeCount > 0) {
    sentiment = 'conflicted'
  } else if (positiveCount > negativeCount) {
    sentiment = 'positive'
  } else if (negativeCount > positiveCount) {
    sentiment = 'negative'
  } else {
    sentiment = 'neutral'
  }
  
  // 강도 계산 (0-10)
  const totalEmotions = positiveCount + negativeCount
  const intensity = Math.min(totalEmotions * 2, 10)
  
  return { sentiment, intensity }
}

/**
 * 가치 추출
 */
function extractValues(text: string): string[] {
  const foundValues: string[] = []
  
  for (const [value, keywords] of Object.entries(valueKeywords)) {
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        foundValues.push(value)
        break
      }
    }
  }
  
  return foundValues
}

/**
 * 다음 질문 방향 결정
 */
function determineFollowUp(
  text: string,
  sentiment: Sentiment,
  values: string[]
): FollowUpSuggestion {
  // 짧은 답변이면 더 깊이 파기
  if (text.length < 20) {
    return 'deeper'
  }
  
  // 갈등이 있으면 다른 각도로
  if (sentiment === 'conflicted') {
    return 'different_angle'
  }
  
  // 가치가 명확히 드러나면 다음 단계로
  if (values.length >= 2) {
    return 'move_next'
  }
  
  // 중립적이면 더 깊이
  if (sentiment === 'neutral') {
    return 'deeper'
  }
  
  // 기본: 다음 단계
  return 'move_next'
}

/**
 * 답변 분석 스킬
 */
export async function analyzeAnswer(
  input: AnalyzeAnswerInput
): Promise<SkillResult<AnalyzeAnswerOutput>> {
  try {
    const { answer } = input
    
    // 1. 키 프레이즈 추출
    const keyPhrases = extractKeyPhrases(answer)
    
    // 2. 감정 분석
    const { sentiment, intensity } = analyzeSentiment(answer)
    
    // 3. 가치 추출
    const extractedValues = extractValues(answer)
    
    // 4. 다음 질문 방향 결정
    const suggestedFollowUp = determineFollowUp(answer, sentiment, extractedValues)
    
    return {
      success: true,
      data: {
        sentiment,
        keyPhrases,
        emotionalIntensity: intensity,
        suggestedFollowUp,
        extractedValues
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '답변 분석 중 오류가 발생했습니다.'
    }
  }
}

