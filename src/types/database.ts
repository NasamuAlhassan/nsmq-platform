export type UserRole = "admin" | "student";

export type RoundType =
  | "fundamentals"
  | "speed_race"
  | "potd"
  | "true_false"
  | "riddles";

export type Subject = "biology" | "chemistry" | "physics" | "maths";

export type ContestStatus = "draft" | "published" | "active" | "ended";

export type ContestStudentStatus = "waiting" | "active" | "completed";

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string | null;
  username: string | null;
  created_at: string;
}

export interface Contest {
  id: string;
  title: string;
  session_code: string;
  status: ContestStatus;
  current_round: RoundType | null;
  current_question_index: number;
  started_at: string | null;
  ended_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface ContestStudent {
  id: string;
  contest_id: string;
  student_id: string;
  joined_at: string;
  status: ContestStudentStatus;
  final_score: number | null;
}

export interface StudentSession {
  studentId: string;
  studentName: string;
  contestId: string;
  contestStudentId: string;
  sessionCode: string;
}

export interface Question {
  id: string;
  round_type: RoundType;
  subject: Subject;
  body: string;
  answer: string;
  accepted_answers: string[] | null;
  time_limit: 10 | 30;
  clues: string[] | null;
  image_url: string | null;
  created_at: string;
  created_by: string | null;
}

export interface ContestQuestion {
  id: string;
  contest_id: string;
  question_id: string;
  round_order: number;
}

export type QuestionInput = {
  round_type: RoundType;
  subject: Subject;
  body: string;
  answer: string;
  time_limit: 10 | 30;
  clues?: string[] | null;
  accepted_answers?: string[] | null;
  image_url?: string | null;
};