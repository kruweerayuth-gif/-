import React from 'react';
import { BookOpen, Plus, Sparkles, Users } from 'lucide-react';
import {
  AttendanceLog,
  calculateStudentGPA,
  Classroom,
  formatGradePoint,
  GradeRecord,
  Student,
  Subject,
} from '../types/academic';

interface OverviewTabProps {
  activeClassroom: Classroom | null;
  students: Student[];
  subjects: Subject[];
  gradeRecords: GradeRecord[];
  attendanceLogs: AttendanceLog[];
  onCreateClassroomClick: () => void;
  onSeedSampleClick: () => void;
  isSeeding: boolean;
  onNavigateTab: (tab: 'students' | 'grades' | 'attendance' | 'reports') => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  activeClassroom,
  students,
  subjects,
  gradeRecords,
  attendanceLogs,
  onCreateClassroomClick,
  onSeedSampleClick,
  isSeeding,
  onNavigateTab,
}) => {
  if (!activeClassroom) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
          <BookOpen className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
          เริ่มต้นสร้างห้องเรียนแรกของคุณ
        </h2>
        <p className="mt-2 mx-auto max-w-md text-sm text-slate-600 dark:text-slate-400">
          สร้างห้องเรียนเพื่อเพิ่มรายชื่อนักเรียน รายวิชา บันทึกคะแนน และออกรายงานสรุปผลการเรียน หรือทดลองสร้างห้องเรียนตัวอย่างเพื่อดูโครงสร้างการทำงานทันที
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCreateClassroomClick}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            สร้างห้องเรียนใหม่
          </button>
          <button
            type="button"
            onClick={onSeedSampleClick}
            disabled={isSeeding}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-indigo-700 dark:text-indigo-400" />
            {isSeeding ? 'กำลังสร้างข้อมูลตัวอย่าง...' : 'สร้างข้อมูลตัวอย่าง (ม.3/1)'}
          </button>
        </div>
      </div>
    );
  }

  const activeStudents = students.filter((s) => s.status === 'active');
  const studentGPAs = activeStudents.map((student) => ({
    student,
    ...calculateStudentGPA(student.id, gradeRecords, subjects),
  }));

  const gradedStudents = studentGPAs.filter((item) => item.recordedCount > 0);
  const classAverageGPA =
    gradedStudents.length > 0
      ? Number(
          (gradedStudents.reduce((acc, item) => acc + item.gpa, 0) / gradedStudents.length).toFixed(2)
        )
      : 0;

  const presentOrLateCount = attendanceLogs.filter(
    (log) => log.status === 'present' || log.status === 'late'
  ).length;
  const attendanceRate =
    attendanceLogs.length > 0 ? Math.round((presentOrLateCount / attendanceLogs.length) * 100) : null;

  const distribution = [
    {
      label: 'เกรด 4.0 (ดีเยี่ยม)',
      count: gradeRecords.filter((g) => g.gradePoint === 4).length,
      barClass: 'bg-emerald-600',
    },
    {
      label: 'เกรด 3.0 – 3.5 (ดี)',
      count: gradeRecords.filter((g) => g.gradePoint >= 3 && g.gradePoint < 4).length,
      barClass: 'bg-indigo-600',
    },
    {
      label: 'เกรด 2.0 – 2.5 (ปานกลาง)',
      count: gradeRecords.filter((g) => g.gradePoint >= 2 && g.gradePoint < 3).length,
      barClass: 'bg-sky-600',
    },
    {
      label: 'เกรด 1.0 – 1.5 (พอใช้)',
      count: gradeRecords.filter((g) => g.gradePoint >= 1 && g.gradePoint < 2).length,
      barClass: 'bg-amber-500',
    },
    {
      label: 'เกรด 0.0 (ไม่ผ่านเกณฑ์)',
      count: gradeRecords.filter((g) => g.gradePoint === 0).length,
      barClass: 'bg-red-600',
    },
  ];
  const totalGradeEntries = gradeRecords.length;

  const studentsNeedingSupport = studentGPAs
    .filter((item) => item.recordedCount > 0 && item.gpa < 2.0)
    .sort((a, b) => a.gpa - b.gpa);

  return (
    <div className="space-y-6">
      {/* 4-column KPI strip */}
      <section aria-label="สรุปตัวชี้วัดห้องเรียน" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">นักเรียนทั้งหมด</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {students.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            กำลังศึกษา {activeStudents.length} คน
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">รายวิชาที่เปิดสอน</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {subjects.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            บันทึกคะแนนแล้ว {gradeRecords.length} รายการ
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">GPA เฉลี่ยห้อง</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono-num text-indigo-800 dark:text-indigo-300">
            {gradedStudents.length > 0 ? classAverageGPA.toFixed(2) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            ประเมินแล้ว {gradedStudents.length} คน
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">อัตราการเข้าเรียน</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold font-mono-num text-slate-900 dark:text-slate-100">
            {attendanceRate !== null ? `${attendanceRate}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            บันทึกเช็คชื่อ {attendanceLogs.length} ครั้ง
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Grade Distribution */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                สัดส่วนระดับผลการเรียน
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {activeClassroom.name} · {activeClassroom.academicTerm}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('grades')}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              จัดการคะแนน
            </button>
          </div>

          {totalGradeEntries === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                ยังไม่มีข้อมูลการบันทึกคะแนนในห้องเรียนนี้
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('grades')}
                className="mt-3 min-h-[40px] rounded-lg bg-indigo-800 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                เพิ่มรายวิชาและบันทึกคะแนน
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {distribution.map((row) => {
                const percent = totalGradeEntries > 0 ? Math.round((row.count / totalGradeEntries) * 100) : 0;
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{row.label}</span>
                      <span className="font-mono-num text-slate-600 dark:text-slate-400">
                        {row.count} รายการ ({percent}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Follow-up & Quick Actions */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                นักเรียนที่ควรติดตามผลการเรียน
              </h3>
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                GPA &lt; 2.00
              </span>
            </div>

            {studentsNeedingSupport.length === 0 ? (
              <div className="mt-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-5 text-sm text-slate-600 dark:text-slate-400">
                {gradedStudents.length === 0
                  ? 'เมื่อบันทึกคะแนนแล้ว ระบบจะแสดงรายชื่อนักเรียนที่เกรดเฉลี่ยต่ำกว่า 2.00 ที่นี่'
                  : 'ขณะนี้ยังไม่มีนักเรียนที่เกรดเฉลี่ยต่ำกว่า 2.00'}
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {studentsNeedingSupport.slice(0, 5).map(({ student, gpa, averageScore }) => (
                  <li key={student.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {student.prefix}
                        {student.firstName} {student.lastName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        เลขที่ {student.seatNumber} · รหัส {student.studentCode}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold font-mono-num text-red-600 dark:text-red-400">
                        GPA {gpa.toFixed(2)}
                      </p>
                      <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                        เฉลี่ย {averageScore}%
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('students')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Users className="h-4 w-4" />
              รายชื่อนักเรียน
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-800 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              ออกรายงานสรุป ({formatGradePoint(classAverageGPA)})
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
