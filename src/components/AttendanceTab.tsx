import React, { useEffect, useState } from 'react';
import { Calendar, Check, Plus, Save } from 'lucide-react';
import {
  ATTENDANCE_STATUS_LABELS,
  AttendanceLog,
  AttendanceStatus,
  Classroom,
  FIELD_LIMITS,
  Student,
} from '../types/academic';

interface AttendanceTabProps {
  activeClassroom: Classroom | null;
  students: Student[];
  attendanceLogs: AttendanceLog[];
  onSaveAttendance: (data: {
    existingId?: string;
    classroomId: string;
    studentId: string;
    date: string;
    status: AttendanceStatus;
    behaviorNote: string;
  }) => Promise<void>;
  onCreateClassroomClick: () => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AttendanceTab: React.FC<AttendanceTabProps> = ({
  activeClassroom,
  students,
  attendanceLogs,
  onSaveAttendance,
  onCreateClassroomClick,
}) => {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [drafts, setDrafts] = useState<
    Record<string, { status: AttendanceStatus; behaviorNote: string }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const activeStudents = students.filter((s) => s.status === 'active');

  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus; behaviorNote: string }> = {};
    for (const student of activeStudents) {
      const existing = attendanceLogs.find(
        (log) => log.studentId === student.id && log.date === selectedDate
      );
      next[student.id] = {
        status: existing ? existing.status : 'present',
        behaviorNote: existing ? existing.behaviorNote : '',
      };
    }
    setDrafts(next);
  }, [selectedDate, attendanceLogs, students]);

  if (!activeClassroom) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          กรุณาสร้างห้องเรียนก่อนจึงจะสามารถบันทึกการเข้าเรียนได้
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

  const handleSave = async (student: Student) => {
    const draft = drafts[student.id];
    if (!draft) return;
    const existing = attendanceLogs.find(
      (log) => log.studentId === student.id && log.date === selectedDate
    );

    setSavingId(student.id);
    try {
      await onSaveAttendance({
        existingId: existing?.id,
        classroomId: activeClassroom.id,
        studentId: student.id,
        date: selectedDate,
        status: draft.status,
        behaviorNote: draft.behaviorNote,
      });
      setSavedId(student.id);
      setTimeout(() => {
        setSavedId((curr) => (curr === student.id ? null : curr));
      }, 2000);
    } finally {
      setSavingId(null);
    }
  };

  const dayCounts = activeStudents.reduce(
    (acc, stu) => {
      const status = drafts[stu.id]?.status || 'present';
      acc[status] += 1;
      return acc;
    },
    { present: 0, late: 0, absent: 0, leave: 0 }
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Calendar className="h-5 w-5 text-indigo-700 dark:text-indigo-400 shrink-0" />
          <div>
            <label htmlFor="attendance-date" className="block text-xs text-slate-500 dark:text-slate-400">
              วันที่บันทึกการเข้าเรียน
            </label>
            <input
              id="attendance-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="mt-0.5 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono-num text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300 font-mono-num">
          <span>มาเรียน {dayCounts.present}</span>
          <span aria-hidden="true">·</span>
          <span>มาสาย {dayCounts.late}</span>
          <span aria-hidden="true">·</span>
          <span>ขาด {dayCounts.absent}</span>
          <span aria-hidden="true">·</span>
          <span>ลา {dayCounts.leave}</span>
        </div>
      </div>

      {activeStudents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            ยังไม่มีรายชื่อนักเรียนที่กำลังศึกษาในห้องนี้
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeStudents.map((student) => {
            const draft = drafts[student.id] || { status: 'present' as AttendanceStatus, behaviorNote: '' };
            const isSaving = savingId === student.id;
            const isSaved = savedId === student.id;

            return (
              <div
                key={student.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    เลขที่ {student.seatNumber} · {student.prefix}
                    {student.firstName} {student.lastName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    รหัส {student.studentCode}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['present', 'late', 'absent', 'leave'] as AttendanceStatus[]).map((statusKey) => {
                    const active = draft.status === statusKey;
                    const activeColor =
                      statusKey === 'present'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : statusKey === 'late'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : statusKey === 'absent'
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-slate-700 text-white border-slate-700';

                    return (
                      <button
                        key={statusKey}
                        type="button"
                        onClick={() =>
                          setDrafts((prev) => ({
                            ...prev,
                            [student.id]: { ...draft, status: statusKey },
                          }))
                        }
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? activeColor
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {ATTENDANCE_STATUS_LABELS[statusKey]}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 flex-1 lg:max-w-sm">
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.behaviorNote}
                    value={draft.behaviorNote}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [student.id]: { ...draft, behaviorNote: e.target.value },
                      }))
                    }
                    placeholder="บันทึกพฤติกรรม / เหตุผลการลา..."
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleSave(student)}
                    disabled={isSaving}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      isSaved
                        ? 'bg-emerald-600 text-white'
                        : 'bg-indigo-800 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {isSaved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                    {isSaving ? 'บันทึก...' : isSaved ? 'สำเร็จ' : 'บันทึก'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
