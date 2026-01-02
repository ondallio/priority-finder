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
export interface Task {
  id: string
  title: string
  description?: string
  category: 'have_to_do' | 'want_to_do'
  priority_score: number
  importance_score: number
  urgency_score: number
  deadline?: string
  status: 'active' | 'completed' | 'postponed' | 'cancelled'
  is_one_thing: boolean
  created_at: string
  updated_at: string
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