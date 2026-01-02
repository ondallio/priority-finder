// ============================================
// 스킬: 할 일 순위 매기기
// ============================================

import { Task } from '@/lib/supabase'
import {
  RankTasksInput,
  RankTasksOutput,
  RankedTask,
  TierGroup,
  TaskTier,
  SkillResult,
  AggregateAnalysisOutput
} from '../../types'

/**
 * 할 일 하이라이트 생성
 */
function generateHighlights(
  task: Task,
  analysis?: AggregateAnalysisOutput
): string[] {
  const highlights: string[] = []
  
  // 분석 기반 하이라이트
  if (analysis) {
    // 상위 2개 강점
    highlights.push(...analysis.strengthAreas.slice(0, 2))
  }
  
  // 태스크 속성 기반 하이라이트
  if (task.deadline) {
    const daysLeft = Math.ceil(
      (new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    if (daysLeft <= 3) {
      highlights.push(`⏰ ${daysLeft}일 이내 마감`)
    }
  }
  
  if (task.is_one_thing) {
    highlights.push('⭐ 현재 One Thing')
  }
  
  if (task.category === 'want_to_do') {
    highlights.push('💡 하고 싶은 일')
  }
  
  return highlights.slice(0, 3) // 최대 3개
}

/**
 * 티어 결정
 */
function determineTier(score: number): TaskTier {
  if (score >= 75) return 'critical'
  if (score >= 55) return 'high'
  if (score >= 35) return 'medium'
  return 'low'
}

/**
 * 할 일 순위 매기기 스킬
 */
export async function rankTasks(
  input: RankTasksInput
): Promise<SkillResult<RankTasksOutput>> {
  try {
    const { tasks, analyses } = input
    
    if (tasks.length === 0) {
      return {
        success: true,
        data: {
          rankedTasks: [],
          tierGroups: []
        }
      }
    }
    
    // 1. 각 태스크에 점수 및 분석 매핑
    const tasksWithScores = tasks.map(task => {
      const analysis = analyses.get(task.id)
      const score = analysis?.combinedScore ?? task.priority_score * 10 // 분석이 없으면 기존 점수 사용
      
      return {
        task,
        score,
        analysis,
        highlights: generateHighlights(task, analysis)
      }
    })
    
    // 2. 점수순 정렬
    tasksWithScores.sort((a, b) => b.score - a.score)
    
    // 3. 순위 및 갭 계산
    const rankedTasks: RankedTask[] = tasksWithScores.map((item, index) => {
      const nextScore = tasksWithScores[index + 1]?.score ?? 0
      return {
        task: item.task,
        rank: index + 1,
        score: item.score,
        gap: item.score - nextScore,
        highlights: item.highlights
      }
    })
    
    // 4. 티어 그룹 생성
    const tierGroups: TierGroup[] = [
      { tier: 'critical', tasks: [] },
      { tier: 'high', tasks: [] },
      { tier: 'medium', tasks: [] },
      { tier: 'low', tasks: [] }
    ]
    
    for (const ranked of rankedTasks) {
      const tier = determineTier(ranked.score)
      const group = tierGroups.find(g => g.tier === tier)
      if (group) {
        group.tasks.push(ranked.task)
      }
    }
    
    // 빈 티어 그룹 제거
    const nonEmptyTierGroups = tierGroups.filter(g => g.tasks.length > 0)
    
    return {
      success: true,
      data: {
        rankedTasks,
        tierGroups: nonEmptyTierGroups
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '순위 매기기 중 오류가 발생했습니다.'
    }
  }
}

/**
 * 티어 설명 (한국어)
 */
export const tierDescriptions: Record<TaskTier, { name: string; description: string; color: string }> = {
  critical: {
    name: '최우선',
    description: '즉시 집중해야 할 작업입니다',
    color: 'red'
  },
  high: {
    name: '높음',
    description: '중요한 작업입니다. 계획을 세워 진행하세요',
    color: 'orange'
  },
  medium: {
    name: '보통',
    description: '여유가 있을 때 처리하세요',
    color: 'yellow'
  },
  low: {
    name: '낮음',
    description: '필요성을 재검토하거나 나중으로 미루세요',
    color: 'gray'
  }
}

