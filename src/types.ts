export type YearGroup = 7 | 8 | 9 | 10 | 11 | 12 | 13;

export interface Student {
  id: string;
  name: string;
  yearGroup: YearGroup;
  class: string;
  email?: string;
}

export interface GradeBoundary {
  grade: string;
  minMark: number;
}

export interface Assessment {
  id: string;
  title: string;
  date: string;
  yearGroup: YearGroup;
  description?: string;
  maxMark?: number;
  gradeBoundaries?: GradeBoundary[];
}

export interface Mark {
  id: string;
  studentId: string;
  assessmentId: string;
  score?: number;
  grade: string;
  comment?: string;
  teacherId: string;
  createdAt: string;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'teacher';
}

export const GRADES_7_9 = ['Outstanding', 'Significantly above', 'Above', 'At', 'Below', 'Significantly below'];
export const GRADES_10_11 = ['9', '8', '7', '6', '5', '4', '3', '2', '1'];
export const GRADES_12_13 = ['7', '6', '5', '4', '3', '2', '1'];

export function getGradesForYear(year: YearGroup): string[] {
  if (year >= 7 && year <= 9) return GRADES_7_9;
  if (year >= 10 && year <= 11) return GRADES_10_11;
  return GRADES_12_13;
}
