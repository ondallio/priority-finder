// ============================================
// 스킬: 상황 분석 (5W1H)
// ============================================

import { Task } from '@/lib/supabase'
import {
  AnalyzeContextInput,
  AnalyzeContextOutput,
  SkillResult
} from '../../types'

/**
 * What: 무엇을 해야 하는가
 */
function analyzeWhat(task: Task): string {
  let what = task.title
  
  if (task.description) {
    what += ` - ${task.description}`
  }
  
  return what
}

/**
 * Why: 왜 해야 하는가
 */
function analyzeWhy(task: Task, constraints: string[]): string {
  const reasons: string[] = []
  
  if (task.category === 'have_to_do') {
    reasons.push('필수적인 의무 또는 책임')
  } else {
    reasons.push('개인적 목표 또는 욕구 달성')
  }
  
  if (task.deadline) {
    reasons.push('정해진 마감일 준수 필요')
  }
  
  if (task.importance_score >= 7) {
    reasons.push('높은 중요도를 가진 작업')
  }
  
  if (task.urgency_score >= 7) {
    reasons.push('시급한 처리가 필요한 작업')
  }
  
  // 제약 조건이 있는 경우 추가
  if (constraints.length > 0) {
    reasons.push(`제약 사항: ${constraints.slice(0, 2).join(', ')}`)
  }
  
  return reasons.join('; ')
}

/**
 * Who: 누가 관련되어 있는가
 */
function analyzeWho(task: Task): string[] {
  const who: string[] = ['나 (작업 수행자)']
  
  if (task.category === 'have_to_do') {
    who.push('작업 요청자/의뢰인')
    who.push('결과물 수혜자')
  }
  
  // 일반적인 이해관계자
  who.push('영향을 받는 관계자')
  
  return who
}

/**
 * When: 언제까지 해야 하는가
 */
function analyzeWhen(task: Task): string {
  if (task.deadline) {
    const deadline = new Date(task.deadline)
    const now = new Date()
    const daysLeft = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysLeft < 0) {
      return `마감일 초과 (${deadline.toLocaleDateString('ko-KR')})`
    } else if (daysLeft === 0) {
      return '오늘까지 (긴급)'
    } else if (daysLeft <= 3) {
      return `${daysLeft}일 이내 (긴급)`
    } else if (daysLeft <= 7) {
      return `${daysLeft}일 이내 (이번 주)`
    } else {
      return `${deadline.toLocaleDateString('ko-KR')}까지 (${daysLeft}일 남음)`
    }
  }
  
  return '명확한 마감일 없음 - 자체 설정 필요'
}

/**
 * Where: 어디서 수행하는가
 */
function analyzeWhere(task: Task): string {
  // 태스크 제목/설명에서 장소 힌트 찾기
  const locationKeywords = {
    '회사': '회사/사무실',
    '사무실': '회사/사무실',
    '집': '집/재택',
    '재택': '집/재택',
    '온라인': '온라인/원격',
    '미팅': '회의실/미팅 장소',
    '회의': '회의실/미팅 장소',
    '외부': '외부 장소',
    '현장': '현장'
  }
  
  const text = `${task.title} ${task.description || ''}`
  
  for (const [keyword, location] of Object.entries(locationKeywords)) {
    if (text.includes(keyword)) {
      return location
    }
  }
  
  return '특정 장소 제한 없음'
}

/**
 * How: 어떻게 수행할 것인가
 */
function analyzeHow(task: Task): string {
  const approaches: string[] = []
  
  // 카테고리별 접근법
  if (task.category === 'have_to_do') {
    approaches.push('요구사항 확인 후 체계적 진행')
  } else {
    approaches.push('목표 설정 후 단계별 실행')
  }
  
  // 긴급도별 접근법
  if (task.urgency_score >= 8) {
    approaches.push('즉시 착수, 집중 모드')
  } else if (task.urgency_score >= 5) {
    approaches.push('계획 수립 후 순차적 진행')
  } else {
    approaches.push('여유 있게 점진적 진행')
  }
  
  // 중요도별 접근법
  if (task.importance_score >= 8) {
    approaches.push('품질에 집중, 꼼꼼한 검토')
  }
  
  return approaches.join('; ')
}

/**
 * 리소스 분석
 */
function analyzeResources(task: Task): { available: string[]; needed: string[] } {
  const available: string[] = [
    '개인 시간 및 노력',
    '기본 도구 및 장비',
    '기존 지식 및 경험'
  ]
  
  const needed: string[] = []
  
  // 복잡도에 따른 필요 리소스
  if (task.importance_score >= 7 || task.urgency_score >= 7) {
    needed.push('집중할 수 있는 시간 블록')
  }
  
  if (task.category === 'have_to_do') {
    needed.push('명확한 요구사항 정의')
    needed.push('필요시 협력자/지원')
  }
  
  // 마감일이 촉박하면
  if (task.deadline) {
    const daysLeft = Math.ceil(
      (new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    if (daysLeft <= 3) {
      needed.push('다른 일정 조정/우선순위 재배치')
    }
  }
  
  if (needed.length === 0) {
    needed.push('특별히 추가로 필요한 리소스 없음')
  }
  
  return { available, needed }
}

/**
 * 상황 분석 스킬 (5W1H)
 */
export async function analyzeContext(
  input: AnalyzeContextInput
): Promise<SkillResult<AnalyzeContextOutput>> {
  try {
    const { task, problemDefinition } = input
    
    return {
      success: true,
      data: {
        what: analyzeWhat(task),
        why: analyzeWhy(task, problemDefinition.constraints),
        who: analyzeWho(task),
        when: analyzeWhen(task),
        where: analyzeWhere(task),
        how: analyzeHow(task),
        resources: analyzeResources(task)
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '상황 분석 중 오류가 발생했습니다.'
    }
  }
}

