// ============================================
// 스킬: 소크라테스식 질문 생성
// ============================================

import { Task } from '@/lib/supabase'
import {
  GenerateQuestionInput,
  GenerateQuestionOutput,
  SkillResult,
  Answer
} from '../../types'
import { getQuestionsByPhase, QuestionTemplate } from '../questions'

/**
 * 이전 답변을 분석하여 적절한 깊이의 질문 선택
 */
function determineQuestionDepth(previousAnswers: Answer[]): number {
  if (previousAnswers.length === 0) return 1
  
  // 답변 길이와 내용을 기반으로 깊이 결정
  const lastAnswers = previousAnswers.slice(-3)
  const avgLength = lastAnswers.reduce((sum, a) => sum + a.answer.length, 0) / lastAnswers.length
  
  if (avgLength > 100) return Math.min(previousAnswers.length + 1, 5)
  if (avgLength > 50) return Math.min(previousAnswers.length, 4)
  return Math.min(previousAnswers.length, 3)
}

/**
 * 아직 사용하지 않은 질문 필터링
 */
function filterUsedQuestions(
  questions: QuestionTemplate[],
  previousAnswers: Answer[]
): QuestionTemplate[] {
  const usedQuestionIds = new Set(previousAnswers.map(a => a.questionId))
  return questions.filter(q => !usedQuestionIds.has(q.id))
}

/**
 * 깊이에 맞는 질문 선택
 */
function selectQuestionByDepth(
  questions: QuestionTemplate[],
  targetDepth: number
): QuestionTemplate | null {
  // 정확한 깊이의 질문 찾기
  let candidates = questions.filter(q => q.depth === targetDepth)
  
  // 없으면 가장 가까운 깊이
  if (candidates.length === 0) {
    candidates = questions.sort((a, b) => 
      Math.abs(a.depth - targetDepth) - Math.abs(b.depth - targetDepth)
    )
  }
  
  if (candidates.length === 0) return null
  
  // 랜덤 선택
  return candidates[Math.floor(Math.random() * candidates.length)]
}

/**
 * 질문 템플릿에 태스크 정보 적용
 */
function applyTemplate(template: string, task: Task): string {
  return template.replace('{task}', task.title)
}

/**
 * 소크라테스식 질문 생성 스킬
 */
export async function generateQuestion(
  input: GenerateQuestionInput
): Promise<SkillResult<GenerateQuestionOutput>> {
  try {
    const { task, previousAnswers, questionPhase } = input
    
    // 1. 해당 단계의 질문들 가져오기
    const phaseQuestions = getQuestionsByPhase(questionPhase)
    
    // 2. 이미 사용한 질문 제외
    const availableQuestions = filterUsedQuestions(phaseQuestions, previousAnswers)
    
    if (availableQuestions.length === 0) {
      return {
        success: false,
        error: `${questionPhase} 단계의 모든 질문을 완료했습니다.`
      }
    }
    
    // 3. 적절한 깊이 결정
    const targetDepth = determineQuestionDepth(previousAnswers)
    
    // 4. 질문 선택
    const selectedQuestion = selectQuestionByDepth(availableQuestions, targetDepth)
    
    if (!selectedQuestion) {
      return {
        success: false,
        error: '적절한 질문을 찾을 수 없습니다.'
      }
    }
    
    // 5. 템플릿 적용
    const questionText = applyTemplate(selectedQuestion.template, task)
    
    return {
      success: true,
      data: {
        questionId: selectedQuestion.id,
        question: questionText,
        questionType: selectedQuestion.type,
        phase: selectedQuestion.phase,
        depth: selectedQuestion.depth
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '질문 생성 중 오류가 발생했습니다.'
    }
  }
}

