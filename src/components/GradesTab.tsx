import React, { useEffect, useState } from 'react';
import { BookPlus, Check, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import {
  calculateGradePoint,
  clampNumber,
  Classroom,
  FIELD_LIMITS,
  formatGradePoint,
  getGradeLabel,
  GradeRecord,
  Student,
  Subject,
} from '../types/academic';

interface GradesTabProps {
  activeClassroom: Classroom | null;
  students: Student[];
  subjects: Subject[];
  gradeRecords: GradeRecord[];
  onCreateSubject: (data: {
    classroomId: string;
    code: string;
    name: string;
    credits: number;
    maxWork: number;
    maxMidterm: number;
    maxFinal: number;
  }) => Promise<Subject>;
  onUpdateSubject: (
    id: string,
    data: {
      code: string;
      name: string;
      credits: number;
      maxWork: number;
      maxMidterm: number;
      maxFinal: number;
    }
  ) => Promise<void>;
  onDeleteSubject: (id: string) => Promise<void>;
  onSaveGrade: (data: {
    existingId?: string;
    classroomId: string;
    studentId: string;
    subject: Subject;
    workScore: number;
    midtermScore: number;
    finalScore: number;
    teacherComment: string;
  }) => Promise<void>;
  onCreateClassroomClick: () => void;
}

interface DraftScore {
  workScore: number;
  midtermScore: number;
  finalScore: number;
  teacherComment: string;
}

export const GradesTab: React.FC<GradesTabProps> = ({
  activeClassroom,
  students,
  subjects,
  gradeRecords,
  onCreateSubject,
  onUpdateSubject,
  onDeleteSubject,
  onSaveGrade,
  onCreateClassroomClick,
}) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);

  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subCredits, setSubCredits] = useState(1.5);
  const [subMaxWork, setSubMaxWork] = useState(50);
  const [subMaxMidterm, setSubMaxMidterm] = useState(20);
  const [subMaxFinal, setSubMaxFinal] = useState(30);
  const [subError, setSubError] = useState<string | null>(null);
  const [isSavingSubject, setIsSavingSubject] = useState(false);

  const [drafts, setDrafts] = useState<Record<string, DraftScore>>({});
  const [savingStudentId, setSavingStudentId] = useState<string | null>(null);
  const [savedStudentId, setSavedStudentId] = useState<string | null>(null);

  useEffect(() => {
    if (subjects.length === 0) {
      setSelectedSubjectId('');
      return;
    }
    if (!subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) || null;
  const activeStudents = students.filter((s) => s.status === 'active');

  useEffect(() => {
    if (!activeSubject) return;
    const nextDrafts: Record<string, DraftScore> = {};
    for (const student of activeStudents) {
      const existing = gradeRecords.find(
        (g) => g.studentId === student.id && g.subjectId === activeSubject.id
      );
      nextDrafts[student.id] = {
        workScore: existing ? existing.workScore : 0,
        midtermScore: existing ? existing.midtermScore : 0,
        finalScore: existing ? existing.finalScore : 0,
        teacherComment: existing ? existing.teacherComment : '',
      };
    }
    setDrafts(nextDrafts);
  }, [activeSubject?.id, gradeRecords, students]);

  const openCreateSubject = () => {
    setEditingSubject(null);
    setSubCode('');
    setSubName('');
    setSubCredits(1.5);
    setSubMaxWork(50);
    setSubMaxMidterm(20);
    setSubMaxFinal(30);
    setSubError(null);
    setConfirmDeleteSubId(null);
    setSubjectModalOpen(true);
  };

  const openEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setSubCode(subject.code);
    setSubName(subject.name);
    setSubCredits(subject.credits);
    setSubMaxWork(subject.maxWork);
    setSubMaxMidterm(subject.maxMidterm);
    setSubMaxFinal(subject.maxFinal);
    setSubError(null);
    setConfirmDeleteSubId(null);
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClassroom) return;
    const weightSum = Number(subMaxWork) + Number(subMaxMidterm) + Number(subMaxFinal);
    if (weightSum !== 100) {
      setSubError(`สัดส่วนคะแนนเต็มรวมกันต้องเท่ากับ 100 (ปัจจุบันรวมได้ ${weightSum})`);
      return;
    }
    if (!subCode.trim() || !subName.trim()) {
      setSubError('กรุณากรอกรหัสวิชาและชื่อรายวิชา');
      return;
    }

    setIsSavingSubject(true);
    setSubError(null);
    try {
      if (editingSubject) {
        await onUpdateSubject(editingSubject.id, {
          code: subCode,
          name: subName,
          credits: subCredits,
          maxWork: subMaxWork,
          maxMidterm: subMaxMidterm,
          maxFinal: subMaxFinal,
        });
      } else {
        const created = await onCreateSubject({
          classroomId: activeClassroom.id,
          code: subCode,
          name: subName,
          credits: subCredits,
          maxWork: subMaxWork,
          maxMidterm: subMaxMidterm,
          maxFinal: subMaxFinal,
        });
        setSelectedSubjectId(created.id);
      }
      setSubjectModalOpen(false);
    } catch (err) {
      setSubError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกรายวิชาได้');
    } finally {
      setIsSavingSubject(false);
    }
  };

  const handleDeleteSubject = async (id: string) => {
    setIsSavingSubject(true);
    try {
      await onDeleteSubject(id);
      setSubjectModalOpen(false);
    } finally {
      setIsSavingSubject(false);
      setConfirmDeleteSubId(null);
    }
  };

  const updateDraftField = (studentId: string, field: keyof DraftScore, value: number | string) => {
    setDrafts((prev) => {
      const current = prev[studentId] || {
        workScore: 0,
        midtermScore: 0,
        finalScore: 0,
        teacherComment: '',
      };
      return {
        ...prev,
        [studentId]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const handleSaveRow = async (student: Student) => {
    if (!activeClassroom || !activeSubject) return;
    const draft = drafts[student.id];
    if (!draft) return;

    const existing = gradeRecords.find(
      (g) => g.studentId === student.id && g.subjectId === activeSubject.id
    );

    setSavingStudentId(student.id);
    try {
      await onSaveGrade({
        existingId: existing?.id,
        classroomId: activeClassroom.id,
        studentId: student.id,
        subject: activeSubject,
        workScore: draft.workScore,
        midtermScore: draft.midtermScore,
        finalScore: draft.finalScore,
        teacherComment: draft.teacherComment,
      });
      setSavedStudentId(student.id);
      setTimeout(() => {
        setSavedStudentId((curr) => (curr === student.id ? null : curr));
      }, 2000);
    } finally {
      setSavingStudentId(null);
    }
  };

  if (!activeClassroom) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          กรุณาสร้างห้องเรียนก่อนจึงจะสามารถเพิ่มรายวิชาและบันทึกคะแนนได้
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

  return (
    <div className="space-y-4">
      {/* Subject Selector Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {subjects.length === 0 ? (
            <span className="text-sm text-slate-500 dark:text-slate-400">
              ยังไม่มีรายวิชาในห้องเรียน {activeClassroom.name}
            </span>
          ) : (
            subjects.map((sub) => {
              const isSelected = sub.id === activeSubject?.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(sub.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-800 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {sub.code} · {sub.name}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeSubject && (
            <button
              type="button"
              onClick={() => openEditSubject(activeSubject)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
              ตั้งค่ารายวิชา
            </button>
          )}
          <button
            type="button"
            onClick={openCreateSubject}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookPlus className="h-4 w-4" />
            เพิ่มรายวิชา
          </button>
        </div>
      </div>

      {/* Grade Entry Grid */}
      {!activeSubject ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            เริ่มต้นด้วยการเพิ่มรายวิชา
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            กำหนดสัดส่วนคะแนนเก็บ กลางภาค และปลายภาค (รวม 100 คะแนน) แล้วจึงบันทึกคะแนนนักเรียน
          </p>
        </div>
      ) : activeStudents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            ยังไม่มีนักเรียนที่กำลังศึกษาในห้องนี้ กรุณาเพิ่มข้อมูลนักเรียนในแท็บ "ข้อมูลนักเรียน"
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400">
            <span>
              วิชา {activeSubject.code} {activeSubject.name} · {activeSubject.credits} หน่วยกิต
            </span>
            <span className="font-mono-num">
              คะแนนเต็ม: เก็บ {activeSubject.maxWork} / กลางภาค {activeSubject.maxMidterm} / ปลายภาค {activeSubject.maxFinal}
            </span>
          </div>

          {/* Desktop Grade Table */}
          <div className="hidden lg:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 w-14 text-right">เลขที่</th>
                    <th className="py-3 px-4 min-w-[180px]">ชื่อ - นามสกุล</th>
                    <th className="py-3 px-3 text-right w-28">เก็บ ({activeSubject.maxWork})</th>
                    <th className="py-3 px-3 text-right w-28">กลางภาค ({activeSubject.maxMidterm})</th>
                    <th className="py-3 px-3 text-right w-28">ปลายภาค ({activeSubject.maxFinal})</th>
                    <th className="py-3 px-3 text-right w-20">รวม</th>
                    <th className="py-3 px-3 text-right w-24">เกรด</th>
                    <th className="py-3 px-3 min-w-[160px]">ข้อเสนอแนะ</th>
                    <th className="py-3 px-4 text-right w-28">บันทึก</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {activeStudents.map((student) => {
                    const draft = drafts[student.id] || {
                      workScore: 0,
                      midtermScore: 0,
                      finalScore: 0,
                      teacherComment: '',
                    };
                    const total = clampNumber(
                      Number(draft.workScore) + Number(draft.midtermScore) + Number(draft.finalScore),
                      0,
                      100
                    );
                    const grade = calculateGradePoint(total);
                    const isSaving = savingStudentId === student.id;
                    const isSaved = savedStudentId === student.id;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        <td className="py-2.5 px-4 text-right font-mono-num text-slate-600 dark:text-slate-400">
                          {student.seatNumber}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {student.prefix}
                          {student.firstName} {student.lastName}
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min={0}
                            max={activeSubject.maxWork}
                            step="0.5"
                            value={draft.workScore}
                            onChange={(e) =>
                              updateDraftField(
                                student.id,
                                'workScore',
                                clampNumber(Number(e.target.value), 0, activeSubject.maxWork)
                              )
                            }
                            className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-right font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min={0}
                            max={activeSubject.maxMidterm}
                            step="0.5"
                            value={draft.midtermScore}
                            onChange={(e) =>
                              updateDraftField(
                                student.id,
                                'midtermScore',
                                clampNumber(Number(e.target.value), 0, activeSubject.maxMidterm)
                              )
                            }
                            className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-right font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min={0}
                            max={activeSubject.maxFinal}
                            step="0.5"
                            value={draft.finalScore}
                            onChange={(e) =>
                              updateDraftField(
                                student.id,
                                'finalScore',
                                clampNumber(Number(e.target.value), 0, activeSubject.maxFinal)
                              )
                            }
                            className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-right font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                          {total}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span
                            className={`font-mono-num font-semibold ${
                              grade >= 3
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : grade >= 1.5
                                  ? 'text-slate-900 dark:text-slate-100'
                                  : grade >= 1
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {formatGradePoint(grade)}
                          </span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                            {getGradeLabel(grade)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            maxLength={FIELD_LIMITS.teacherComment}
                            value={draft.teacherComment}
                            onChange={(e) => updateDraftField(student.id, 'teacherComment', e.target.value)}
                            placeholder="หมายเหตุ..."
                            className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleSaveRow(student)}
                            disabled={isSaving}
                            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              isSaved
                                ? 'bg-emerald-600 text-white'
                                : 'bg-indigo-800 text-white hover:bg-indigo-700'
                            }`}
                          >
                            {isSaved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                            {isSaving ? 'บันทึก...' : isSaved ? 'สำเร็จ' : 'บันทึก'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / Tablet Touch Grade Cards */}
          <div className="lg:hidden space-y-3">
            {activeStudents.map((student) => {
              const draft = drafts[student.id] || {
                workScore: 0,
                midtermScore: 0,
                finalScore: 0,
                teacherComment: '',
              };
              const total = clampNumber(
                Number(draft.workScore) + Number(draft.midtermScore) + Number(draft.finalScore),
                0,
                100
              );
              const grade = calculateGradePoint(total);
              const isSaving = savingStudentId === student.id;
              const isSaved = savedStudentId === student.id;

              return (
                <div
                  key={student.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        เลขที่ {student.seatNumber} · {student.prefix}
                        {student.firstName} {student.lastName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        รหัส {student.studentCode}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-bold font-mono-num text-indigo-800 dark:text-indigo-300">
                        {total} คะแนน · เกรด {formatGradePoint(grade)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{getGradeLabel(grade)}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        เก็บ ({activeSubject.maxWork})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={activeSubject.maxWork}
                        step="0.5"
                        value={draft.workScore}
                        onChange={(e) =>
                          updateDraftField(
                            student.id,
                            'workScore',
                            clampNumber(Number(e.target.value), 0, activeSubject.maxWork)
                          )
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-center font-mono-num text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        กลางภาค ({activeSubject.maxMidterm})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={activeSubject.maxMidterm}
                        step="0.5"
                        value={draft.midtermScore}
                        onChange={(e) =>
                          updateDraftField(
                            student.id,
                            'midtermScore',
                            clampNumber(Number(e.target.value), 0, activeSubject.maxMidterm)
                          )
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-center font-mono-num text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        ปลายภาค ({activeSubject.maxFinal})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={activeSubject.maxFinal}
                        step="0.5"
                        value={draft.finalScore}
                        onChange={(e) =>
                          updateDraftField(
                            student.id,
                            'finalScore',
                            clampNumber(Number(e.target.value), 0, activeSubject.maxFinal)
                          )
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-center font-mono-num text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.teacherComment}
                      value={draft.teacherComment}
                      onChange={(e) => updateDraftField(student.id, 'teacherComment', e.target.value)}
                      placeholder="ข้อเสนอแนะจากครูผู้สอน..."
                      className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveRow(student)}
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
        </>
      )}

      {/* Subject Modal */}
      {subjectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="subject-modal-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between gap-4">
              <h3 id="subject-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editingSubject ? 'ตั้งค่ารายวิชา' : 'เพิ่มรายวิชาใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setSubjectModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="mt-4 space-y-4">
              {subError && (
                <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
                  {subError}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    รหัสวิชา *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.subjectCode}
                    value={subCode}
                    onChange={(e) => setSubCode(e.target.value)}
                    placeholder="ค23101"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono-num"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อรายวิชา *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.subjectName}
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="คณิตศาสตร์พื้นฐาน"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  หน่วยกิต (0.5 – 10)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={10}
                  required
                  value={subCredits}
                  onChange={(e) => setSubCredits(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono-num"
                />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  สัดส่วนคะแนนเต็ม (รวมกันต้องเท่ากับ 100)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">คะแนนเก็บ</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={subMaxWork}
                      onChange={(e) => setSubMaxWork(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-center font-mono-num text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">กลางภาค</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={subMaxMidterm}
                      onChange={(e) => setSubMaxMidterm(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-center font-mono-num text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">ปลายภาค</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={subMaxFinal}
                      onChange={(e) => setSubMaxFinal(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-center font-mono-num text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                {editingSubject ? (
                  confirmDeleteSubId === editingSubject.id ? (
                    <button
                      type="button"
                      onClick={() => handleDeleteSubject(editingSubject.id)}
                      disabled={isSavingSubject}
                      className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                    >
                      ยืนยันลบวิชา
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSubId(editingSubject.id)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      ลบวิชา
                    </button>
                  )
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSubjectModalOpen(false)}
                    className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingSubject}
                    className="min-h-[44px] rounded-xl bg-indigo-800 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    {isSavingSubject ? 'กำลังบันทึก...' : 'บันทึกรายวิชา'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
