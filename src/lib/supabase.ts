import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// 환경변수 검증 및 안전한 클라이언트 생성
function createSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase 환경변수가 설정되지 않았습니다. 로컬 모드로 동작합니다.')
    return null
  }
  return createClient(supabaseUrl, supabaseAnonKey)
}

export const supabase = createSupabaseClient()

// Types
export interface Category {
  id: string
  name: string
  color: string // hex color
  icon?: string // optional icon name
  isDefault?: boolean // 기본 카테고리 여부
}

// 기본 카테고리들
export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'personal', name: '개인', color: '#6366f1', icon: 'User', isDefault: true },
  { id: 'work', name: '업무', color: '#f59e0b', icon: 'Briefcase', isDefault: true },
  { id: 'study', name: '학습', color: '#10b981', icon: 'BookOpen', isDefault: true },
  { id: 'urgent', name: '긴급', color: '#ef4444', icon: 'AlertTriangle', isDefault: true },
  { id: 'health', name: '건강', color: '#ec4899', icon: 'Heart', isDefault: true },
]

export interface TaskLog {
  id: string
  timestamp: string
  action: 'created' | 'started' | 'paused' | 'completed' | 'postponed' | 'cancelled' | 'resumed'
  reason?: string
  note?: string
}

export interface Task {
  id: string
  title: string
  description?: string
  category: string // 이제 문자열 ID로 참조
  priority_score: number
  importance_score: number
  urgency_score: number
  deadline?: string
  status: 'active' | 'completed' | 'postponed' | 'cancelled'
  is_one_thing: boolean
  created_at: string
  updated_at: string
  // 분석 관련
  analysis_completed?: boolean
  // 상태 변경 사유
  status_reason?: string
  // 일정 관리 로그
  logs?: TaskLog[]
}

export interface QuestionSession {
  id: string
  task_id: string
  session_type: 'socratic' | 'mckinsey'
  current_question_index: number
  answers: any[]
  is_completed: boolean
  created_at: string
  updated_at: string
}

export interface McKinseyAnalysis {
  id: string
  task_id: string
  problem_definition?: string
  context_analysis?: string
  stakeholder_analysis?: string
  root_cause_analysis?: string
  final_priority_score: number
  created_at: string
}

// Local UI Types
export interface DialogueStep {
  id: string
  question: string
  helperText?: string
  type: 'text' | 'rating' | 'choice'
  options?: { value: any; label: string }[]
}