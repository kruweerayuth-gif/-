import React, { useEffect, useState } from 'react';
import { Download, FileText, Plus, Printer, User } from 'lucide-react';
import {
  AttendanceLog,
  calculateStudentGPA,
  Classroom,
  formatGradePoint,
  getGradeLabel,
  GradeRecord,
  Student,
  STUDENT_STATUS_LABELS,
  Subject,
  TeacherProfile,
} from '../types/academic';

interface ReportsTabProps {
  teacherProfile: TeacherProfile | null;
  activeClassroom: Classroom | null;
  students: Student[];
  subjects: Subject[];
  gradeRecords: GradeRecord[];
  attendanceLogs: AttendanceLog[];
  onCreateClassroomClick: () => void;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  teacherProfile,
  activeClassroom,
  students,
  subjects,
  gradeRecords,
  attendanceLogs,
  onCreateClassroomClick,
}) => {
  const [reportMode, setReportMode] = useState<'classroom' | 'individual'>('classroom');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  useEffect(() => {
    if (students.length === 0) {
      setSelectedStudentId('');
      return;
    }
    if (!students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  if (!activeClassroom) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          กรุณาสร้างห้องเรียนก่อนจึงจะสามารถออกรายงานสรุปผลการเรียนได้
        </p>
        <button
          type="button"
          onClick={onCreateClassroomClick}
          className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          สร้างห้องเรียนใหม่
        </button>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCSV = () => {
    const headers = [
      'เลขที่',
      'รหัสนักเรียน',
      'คำนำหน้า',
      'ชื่อ',
      'นามสกุล',
      'สถานะ',
      ...subjects.flatMap((sub) => [`${sub.code} (${sub.name}) คะแนน`, `${sub.code} เกรด`]),
      'หน่วยกิตรวม',
      'เกรดเฉลี่ย (GPA)',
      'มาเรียน',
      'มาสาย',
      'ขาดเรียน',
      'ลา',
    ];

    const rows = students.map((student) => {
      const gpaStats = calculateStudentGPA(student.id, gradeRecords, subjects);
      const stuLogs = attendanceLogs.filter((l) => l.studentId === student.id);
      const present = stuLogs.filter((l) => l.status === 'present').length;
      const late = stuLogs.filter((l) => l.status === 'late').length;
      const absent = stuLogs.filter((l) => l.status === 'absent').length;
      const leave = stuLogs.filter((l) => l.status === 'leave').length;

      const subjectCells = subjects.flatMap((sub) => {
        const g = gradeRecords.find((r) => r.studentId === student.id && r.subjectId === sub.id);
        return g ? [g.totalScore, formatGradePoint(g.gradePoint)] : ['-', '-'];
      });

      return [
        student.seatNumber,
        student.studentCode,
        student.prefix,
        student.firstName,
        student.lastName,
        STUDENT_STATUS_LABELS[student.status],
        ...subjectCells,
        gpaStats.totalCredits,
        gpaStats.recordedCount > 0 ? gpaStats.gpa.toFixed(2) : '-',
        present,
        late,
        absent,
        leave,
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `รายงานผลการเรียน_${activeClassroom.name}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedStudent = students.find((s) => s.id === selectedStudentId) || null;
  const todayFormatted = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-5">
      {/* Report Toolbar */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
          <button
            type="button"
            onClick={() => setReportMode('classroom')}
            className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              reportMode === 'classroom'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <FileText className="h-4 w-4" />
            สรุปรายห้องเรียน
          </button>
          <button
            type="button"
            onClick={() => setReportMode('individual')}
            className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              reportMode === 'individual'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <User className="h-4 w-4" />
            ใบรายงานรายบุคคล
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {reportMode === 'individual' && students.length > 0 && (
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-800 dark:text-slate-200"
              aria-label="เลือกนักเรียน"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  เลขที่ {s.seatNumber} · {s.prefix}
                  {s.firstName} {s.lastName}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleDownloadCSV}
            disabled={students.length === 0}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            ส่งออก CSV
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={students.length === 0}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-800 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            พิมพ์ / บันทึก PDF
          </button>
        </div>
      </div>

      {/* Report Sheet */}
      {students.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            ยังไม่มีข้อมูลนักเรียนในห้องเรียนนี้สำหรับออกรายงาน
          </p>
        </div>
      ) : reportMode === 'classroom' ? (
        <article className="print-only-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
          <header className="border-b border-slate-200 dark:border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
                {teacherProfile?.schoolName || 'สถานศึกษา'}
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                รายงานสรุปผลการเรียนประจำห้องเรียน {activeClassroom.name}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {activeClassroom.academicTerm} · ครูผู้รับผิดชอบ: {teacherProfile?.displayName || 'คุณครูผู้สอน'}
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-slate-500 dark:text-slate-400">
              <p>วันที่ออกรายงาน: {todayFormatted}</p>
              <p className="mt-0.5 font-mono-num">
                นักเรียน {students.length} คน · {subjects.length} รายวิชา
              </p>
            </div>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-3 text-right w-14">เลขที่</th>
                  <th className="py-2.5 px-3 w-24">รหัส</th>
                  <th className="py-2.5 px-3 min-w-[160px]">ชื่อ - นามสกุล</th>
                  {subjects.map((sub) => (
                    <th key={sub.id} className="py-2.5 px-3 text-right whitespace-nowrap">
                      {sub.code}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right">มา/ขาด</th>
                  <th className="py-2.5 px-3 text-right">GPA</th>
                  <th className="py-2.5 px-3">ผลการประเมิน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {students.map((student) => {
                  const gpaStats = calculateStudentGPA(student.id, gradeRecords, subjects);
                  const stuLogs = attendanceLogs.filter((l) => l.studentId === student.id);
                  const presentCount = stuLogs.filter(
                    (l) => l.status === 'present' || l.status === 'late'
                  ).length;
                  const absentCount = stuLogs.filter((l) => l.status === 'absent').length;

                  const standingLabel =
                    gpaStats.recordedCount === 0
                      ? 'รอผลคะแนน'
                      : gpaStats.gpa >= 3.5
                        ? 'ดีเยี่ยม'
                        : gpaStats.gpa >= 2.5
                          ? 'ดี'
                          : gpaStats.gpa >= 2.0
                            ? 'ผ่านเกณฑ์'
                            : 'ควรติดตาม';

                  return (
                    <tr key={student.id}>
                      <td className="py-2.5 px-3 text-right font-mono-num">{student.seatNumber}</td>
                      <td className="py-2.5 px-3 font-mono-num text-slate-600 dark:text-slate-400">
                        {student.studentCode}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                        {student.prefix}
                        {student.firstName} {student.lastName}
                      </td>
                      {subjects.map((sub) => {
                        const g = gradeRecords.find(
                          (r) => r.studentId === student.id && r.subjectId === sub.id
                        );
                        return (
                          <td key={sub.id} className="py-2.5 px-3 text-right font-mono-num">
                            {g ? `${g.totalScore} (${formatGradePoint(g.gradePoint)})` : '—'}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-600 dark:text-slate-400">
                        {stuLogs.length > 0 ? `${presentCount}/${absentCount}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold text-indigo-800 dark:text-indigo-300">
                        {gpaStats.recordedCount > 0 ? gpaStats.gpa.toFixed(2) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-medium">
                        <span
                          className={
                            gpaStats.recordedCount === 0
                              ? 'text-slate-400'
                              : gpaStats.gpa >= 2.0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                          }
                        >
                          {standingLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      ) : (
        selectedStudent && (
          <article className="print-only-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            {(() => {
              const gpaStats = calculateStudentGPA(selectedStudent.id, gradeRecords, subjects);
              const stuLogs = attendanceLogs.filter((l) => l.studentId === selectedStudent.id);
              const present = stuLogs.filter((l) => l.status === 'present').length;
              const late = stuLogs.filter((l) => l.status === 'late').length;
              const absent = stuLogs.filter((l) => l.status === 'absent').length;
              const leave = stuLogs.filter((l) => l.status === 'leave').length;

              return (
                <>
                  <header className="border-b border-slate-200 dark:border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
                        {teacherProfile?.schoolName || 'สถานศึกษา'}
                      </p>
                      <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                        ใบรายงานผลการเรียนรายบุคคล
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        ห้องเรียน {activeClassroom.name} · {activeClassroom.academicTerm}
                      </p>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      วันที่ออกเอกสาร: {todayFormatted}
                    </p>
                  </header>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 p-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">ชื่อ - นามสกุล</p>
                      <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                        {selectedStudent.prefix}
                        {selectedStudent.firstName} {selectedStudent.lastName}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">รหัสประจำตัว / เลขที่</p>
                      <p className="mt-0.5 font-mono-num font-medium text-slate-900 dark:text-slate-100">
                        {selectedStudent.studentCode} · เลขที่ {selectedStudent.seatNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">เกรดเฉลี่ยสะสม (GPA)</p>
                      <p className="mt-0.5 font-mono-num text-lg font-bold text-indigo-800 dark:text-indigo-300">
                        {gpaStats.recordedCount > 0 ? gpaStats.gpa.toFixed(2) : '—'}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs font-medium text-slate-600 dark:text-slate-300">
                          <th className="py-2.5 px-3">รหัสวิชา</th>
                          <th className="py-2.5 px-3">ชื่อรายวิชา</th>
                          <th className="py-2.5 px-3 text-right">หน่วยกิต</th>
                          <th className="py-2.5 px-3 text-right">เก็บ</th>
                          <th className="py-2.5 px-3 text-right">กลางภาค</th>
                          <th className="py-2.5 px-3 text-right">ปลายภาค</th>
                          <th className="py-2.5 px-3 text-right">รวม</th>
                          <th className="py-2.5 px-3 text-right">เกรด</th>
                          <th className="py-2.5 px-3">ข้อเสนอแนะ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {subjects.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="py-6 text-center text-xs text-slate-500">
                              ยังไม่มีรายวิชาในห้องเรียนนี้
                            </td>
                          </tr>
                        ) : (
                          subjects.map((sub) => {
                            const g = gradeRecords.find(
                              (r) => r.studentId === selectedStudent.id && r.subjectId === sub.id
                            );
                            return (
                              <tr key={sub.id}>
                                <td className="py-2.5 px-3 font-mono-num">{sub.code}</td>
                                <td className="py-2.5 px-3 font-medium">{sub.name}</td>
                                <td className="py-2.5 px-3 text-right font-mono-num">{sub.credits}</td>
                                <td className="py-2.5 px-3 text-right font-mono-num">
                                  {g ? g.workScore : '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-num">
                                  {g ? g.midtermScore : '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-num">
                                  {g ? g.finalScore : '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-num font-semibold">
                                  {g ? g.totalScore : '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-num font-bold text-indigo-800 dark:text-indigo-300">
                                  {g ? `${formatGradePoint(g.gradePoint)} (${getGradeLabel(g.gradePoint)})` : '—'}
                                </td>
                                <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-400">
                                  {g?.teacherComment || '—'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        สถิติการเข้าเรียน (รวม {stuLogs.length} ครั้ง)
                      </p>
                      <p className="mt-1 font-mono-num">
                        มาเรียน {present} · มาสาย {late} · ขาดเรียน {absent} · ลา {leave}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        หมายเหตุประจำตัวนักเรียน
                      </p>
                      <p className="mt-1">{selectedStudent.notes || 'ไม่มีบันทึกเพิ่มเติม'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs text-slate-600 dark:text-slate-400">
                    <div>
                      <div className="mx-auto w-48 border-b border-slate-300 dark:border-slate-700 pb-6" />
                      <p className="mt-2">({teacherProfile?.displayName || 'ครูประจำชั้น'})</p>
                      <p>ครูผู้สอน / ครูประจำชั้น</p>
                    </div>
                    <div>
                      <div className="mx-auto w-48 border-b border-slate-300 dark:border-slate-700 pb-6" />
                      <p className="mt-2">({selectedStudent.guardianName || 'ผู้ปกครอง'})</p>
                      <p>ผู้ปกครองรับทราบ</p>
                    </div>
                  </div>
                </>
              );
            })()}
          </article>
        )
      )}
    </div>
  );
};
