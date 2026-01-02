// ============================================
// 스킬: 문제 정의 (MECE)
// ============================================

import { Task } from '@/lib/supabase'
import {
  DefineProblemInput,
  DefineProblemOutput,
  SkillResult
} from '../../types'

/**
 * 문제 진술문 생성
 */
function createProblemStatement(task: Task, userContext?: string): string {
  const deadline = task.deadline 
    ? `${new Date(task.deadline).toLocaleDateString('ko-KR')}까지` 
    : '적절한 시기에'
  
  const category = task.category === 'have_to_do' ? '필수적으로' : '자발적으로'
  
  let statement = `"${task.title}"을(를) ${deadline} ${category} 완료해야 함`
  
  if (task.description) {
    statement += ` - ${task.description}`
  }
  
  return statement
}

/**
 * 범위 분석 (MECE 원칙 적용)
 */
function analyzeScope(task: Task): { inScope: string[]; outOfScope: string[] } {
  const inScope: string[] = []
  const outOfScope: string[] = []
  
  // 기본 범위 내 항목
  inScope.push(`${task.title} 완료에 직접 필요한 작업`)
  inScope.push('필수 리소스 확보')
  inScope.push('핵심 이해관계자 조율')
  
  if (task.deadline) {
    inScope.push('마감일 내 완료')
  }
  
  // 범위 외 항목
  outOfScope.push('관련 없는 부가 작업')
  outOfScope.push('완벽주의적 추가 작업')
  outOfScope.push('현재 단계에서 불필요한 최적화')
  
  // 카테고리별 추가
  if (task.category === 'have_to_do') {
    inScope.push('필수 요구사항 충족')
    outOfScope.push('선택적 개선 사항')
  } else {
    inScope.push('핵심 목표 달성')
    outOfScope.push('과도한 범위 확장')
  }
  
  return { inScope, outOfScope }
}

/**
 * 성공 기준 정의
 */
function defineSuccessCriteria(task: Task): string[] {
  const criteria: string[] = []
  
  // 기본 성공 기준
  criteria.push('작업 완료 여부')
  
  if (task.deadline) {
    criteria.push(`${new Date(task.deadline).toLocaleDateString('ko-KR')}까지 완료`)
  }
  
  // 카테고리별 기준
  if (task.category === 'have_to_do') {
    criteria.push('필수 요구사항 100% 충족')
    criteria.push('품질 기준 통과')
  } else {
    criteria.push('기대한 결과물 달성')
    criteria.push('만족스러운 경험')
  }
  
  // 우선순위 기반 기준
  if (task.importance_score >= 8) {
    criteria.push('높은 품질 수준 달성')
  }
  
  return criteria
}

/**
 * 제약 조건 식별
 */
function identifyConstraints(task: Task): string[] {
  const constraints: string[] = []
  
  // 시간 제약
  if (task.deadline) {
    const daysLeft = Math.ceil(
      (new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    if (daysLeft <= 7) {
      constraints.push(`시간 제약: ${daysLeft}일 이내 완료 필요`)
    } else {
      constraints.push(`마감일: ${new Date(task.deadline).toLocaleDateString('ko-KR')}`)
    }
  }
  
  // 일반적 제약
  constraints.push('가용 시간 및 에너지')
  constraints.push('필요 리소스 및 도구')
  
  // 카테고리별 제약
  if (task.category === 'have_to_do') {
    constraints.push('외부 요구사항 및 기대')
  }
  
  return constraints
}

/**
 * 가정 사항 정리
 */
function listAssumptions(task: Task): string[] {
  const assumptions: string[] = []
  
  // 기본 가정
  assumptions.push('필요한 기본 역량을 보유하고 있음')
  assumptions.push('핵심 리소스에 접근 가능함')
  
  // 마감일 관련 가정
  if (task.deadline) {
    assumptions.push('마감일까지 충분한 시간을 확보할 수 있음')
  }
  
  // 우선순위 관련 가정
  if (task.priority_score > 0) {
    assumptions.push('다른 작업보다 이 작업을 우선할 수 있음')
  }
  
  // 카테고리별 가정
  if (task.category === 'have_to_do') {
    assumptions.push('요구사항이 명확하게 정의되어 있음')
  } else {
    assumptions.push('목표와 기대가 현실적임')
  }
  
  return assumptions
}

/**
 * 문제 정의 스킬
 */
export async function defineProblem(
  input: DefineProblemInput
): Promise<SkillResult<DefineProblemOutput>> {
  try {
    const { task, userContext } = input
    
    // 1. 문제 진술문 생성
    const problemStatement = createProblemStatement(task, userContext)
    
    // 2. 범위 분석
    const scope = analyzeScope(task)
    
    // 3. 성공 기준 정의
    const successCriteria = defineSuccessCriteria(task)
    
    // 4. 제약 조건 식별
    const constraints = identifyConstraints(task)
    
    // 5. 가정 사항 정리
    const assumptions = listAssumptions(task)
    
    return {
      success: true,
      data: {
        problemStatement,
        scope,
        successCriteria,
        constraints,
        assumptions
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '문제 정의 중 오류가 발생했습니다.'
    }
  }
}

