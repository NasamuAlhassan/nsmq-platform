import type { RoundType, Subject } from "@/types/database";

export type SubjectStats = {
  correct: number;
  total: number;
  accuracy: number;
};

export type RoundStats = {
  correct: number;
  total: number;
  score: number;
};

export type StudentAnalytics = {
  studentId: string;
  name: string;
  accuracyPercent: number;
  avgResponseTimeMs: number;
  totalScore: number;
  finalScore: number | null;
  subjects: Record<Subject, SubjectStats>;
  rounds: Record<RoundType, RoundStats>;
};

export type SpeedRaceRanking = {
  studentId: string;
  studentName: string;
  rank: number;
  points: number;
  answeredAt: string | null;
  isCorrect: boolean;
};

export type SpeedRaceQuestion = {
  questionId: string;
  body: string;
  rankings: SpeedRaceRanking[];
};

export type ClueDistribution = {
  clueIndex: number;
  label: string;
  count: number;
};

export type ContestAnalytics = {
  contestId: string;
  contestTitle: string;
  sessionCode: string;
  status: string;
  students: StudentAnalytics[];
  speedRace: SpeedRaceQuestion[];
  riddlesClues: ClueDistribution[];
  computedAt: string | null;
};