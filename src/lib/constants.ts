import type { ContestStatus, RoundType, Subject } from "@/types/database";

export const ROUND_TYPES: RoundType[] = [
  "fundamentals",
  "speed_race",
  "potd",
  "true_false",
  "riddles",
];

export const SUBJECTS: Subject[] = [
  "biology",
  "chemistry",
  "physics",
  "maths",
];

export const ROUND_LABELS: Record<RoundType, string> = {
  fundamentals: "Fundamentals",
  speed_race: "Speed Race",
  potd: "Problem of the Day",
  true_false: "True or False",
  riddles: "Riddles",
};

export const SUBJECT_LABELS: Record<Subject, string> = {
  biology: "Biology",
  chemistry: "Chemistry",
  physics: "Physics",
  maths: "Maths",
};

export const CONTEST_STATUS_LABELS: Record<ContestStatus, string> = {
  draft: "Draft",
  published: "Published",
  active: "Active",
  ended: "Ended",
};

export const TIME_LIMITS = [10, 30] as const;

export const ROUND_ORDER: RoundType[] = [
  "fundamentals",
  "speed_race",
  "potd",
  "true_false",
  "riddles",
];