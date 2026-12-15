export type StudentPrefix = 'เด็กชาย' | 'เด็กหญิง' | 'นาย' | 'นางสาว' | 'อื่นๆ';
export type StudentStatus = 'active' | 'transferred' | 'graduated';
export type AttendanceStatus = 'present' | 'late' | 'absent' | 'leave';
export type GradePoint = 0 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4;

export const STUDENT_PREFIXES: StudentPrefix[] = [
  'เด็กชาย',
  'เด็กหญิง',
  'นาย',
  'นางสาว',
  'อื่นๆ',
];

export const STUDENT_STATUS_LABELS: Record<StudentStatus, string> = {
  active: 'กำลังศึกษา',
  transferred: 'ย้ายสถานศึกษา',
  graduated: 'สำเร็จการศึกษา',
};

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'มาเรียน',
  late: 'มาสาย',
  absent: 'ขาดเรียน',
  leave: 'ลา',
};

export interface TeacherProfile {
  uid: string;
  displayName: string;
  schoolName: string;
  academicYear: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Classroom {
  id: string;
  ownerId: string;
  name: string;
  academicTerm: string;
  homeroomNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  ownerId: string;
  classroomId: string;
  studentCode: string;
  prefix: StudentPrefix;
  firstName: string;
  lastName: string;
  seatNumber: number;
  guardianName: string;
  guardianPhone: string;
  status: StudentStatus;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  ownerId: string;
  classroomId: string;
  code: string;
  name: string;
  credits: number;
  maxWork: number;
  maxMidterm: number;
  maxFinal: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GradeRecord {
  id: string;
  ownerId: string;
  classroomId: string;
  studentId: string;
  subjectId: string;
  workScore: number;
  midtermScore: number;
  finalScore: number;
  totalScore: number;
  gradePoint: GradePoint;
  teacherComment: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceLog {
  id: string;
  ownerId: string;
  classroomId: string;
  studentId: string;
  date: string;
  status: AttendanceStatus;
  behaviorNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const FIELD_LIMITS = {
  displayName: 120,
  schoolName: 160,
  academicYear: 20,
  classroomName: 80,
  academicTerm: 30,
  homeroomNote: 300,
  studentCode: 30,
  firstName: 80,
  lastName: 80,
  guardianName: 120,
  guardianPhone: 30,
  notes: 500,
  subjectCode: 20,
  subjectName: 100,
  teacherComment: 300,
  behaviorNote: 300,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function calculateGradePoint(totalScore: number): GradePoint {
  if (totalScore >= 80) return 4;
  if (totalScore >= 75) return 3.5;
  if (totalScore >= 70) return 3;
  if (totalScore >= 65) return 2.5;
  if (totalScore >= 60) return 2;
  if (totalScore >= 55) return 1.5;
  if (totalScore >= 50) return 1;
  return 0;
}

export function formatGradePoint(grade: number): string {
  return Number.isInteger(grade) ? `${grade}.0` : `${grade}`;
}

export function getGradeLabel(grade: number): string {
  if (grade >= 3.5) return 'ดีเยี่ยม';
  if (grade >= 2.5) return 'ดี';
  if (grade >= 1.5) return 'พอใช้';
  if (grade >= 1) return 'ผ่านเกณฑ์';
  return 'ไม่ผ่านเกณฑ์';
}

export function calculateStudentGPA(
  studentId: string,
  grades: GradeRecord[],
  subjects: Subject[]
): { gpa: number; totalCredits: number; recordedCount: number; averageScore: number } {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const studentGrades = grades.filter((g) => g.studentId === studentId && subjectMap.has(g.subjectId));

  if (studentGrades.length === 0) {
    return { gpa: 0, totalCredits: 0, recordedCount: 0, averageScore: 0 };
  }

  let weightedPoints = 0;
  let totalCredits = 0;
  let scoreSum = 0;

  for (const record of studentGrades) {
    const subject = subjectMap.get(record.subjectId);
    if (!subject) continue;
    weightedPoints += record.gradePoint * subject.credits;
    totalCredits += subject.credits;
    scoreSum += record.totalScore;
  }

  const gpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : 0;
  const averageScore = Number((scoreSum / studentGrades.length).toFixed(1));

  return {
    gpa,
    totalCredits,
    recordedCount: studentGrades.length,
    averageScore,
  };
}
