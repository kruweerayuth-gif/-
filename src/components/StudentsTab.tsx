import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import {
  calculateStudentGPA,
  Classroom,
  FIELD_LIMITS,
  GradeRecord,
  Student,
  STUDENT_PREFIXES,
  STUDENT_STATUS_LABELS,
  StudentPrefix,
  StudentStatus,
  Subject,
} from '../types/academic';

interface StudentsTabProps {
  activeClassroom: Classroom | null;
  students: Student[];
  subjects: Subject[];
  gradeRecords: GradeRecord[];
  onCreateStudent: (data: {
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
  }) => Promise<void>;
  onUpdateStudent: (
    id: string,
    data: {
      studentCode: string;
      prefix: StudentPrefix;
      firstName: string;
      lastName: string;
      seatNumber: number;
      guardianName: string;
      guardianPhone: string;
      status: StudentStatus;
      notes: string;
    }
  ) => Promise<void>;
  onDeleteStudent: (id: string) => Promise<void>;
  onCreateClassroomClick: () => void;
}

export const StudentsTab: React.FC<StudentsTabProps> = ({
  activeClassroom,
  students,
  subjects,
  gradeRecords,
  onCreateStudent,
  onUpdateStudent,
  onDeleteStudent,
  onCreateClassroomClick,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StudentStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [studentCode, setStudentCode] = useState('');
  const [prefix, setPrefix] = useState<StudentPrefix>('เด็กชาย');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [seatNumber, setSeatNumber] = useState(1);
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [status, setStatus] = useState<StudentStatus>('active');
  const [notes, setNotes] = useState('');

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      const fullName = `${s.prefix}${s.firstName} ${s.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        String(s.seatNumber).includes(q)
      );
    });
  }, [students, searchQuery, statusFilter]);

  const openCreateModal = () => {
    const nextSeat = students.length > 0 ? Math.max(...students.map((s) => s.seatNumber)) + 1 : 1;
    setEditingStudent(null);
    setStudentCode('');
    setPrefix('เด็กชาย');
    setFirstName('');
    setLastName('');
    setSeatNumber(Math.min(200, nextSeat));
    setGuardianName('');
    setGuardianPhone('');
    setStatus('active');
    setNotes('');
    setFormError(null);
    setConfirmDeleteId(null);
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setStudentCode(student.studentCode);
    setPrefix(student.prefix);
    setFirstName(student.firstName);
    setLastName(student.lastName);
    setSeatNumber(student.seatNumber);
    setGuardianName(student.guardianName);
    setGuardianPhone(student.guardianPhone);
    setStatus(student.status);
    setNotes(student.notes);
    setFormError(null);
    setConfirmDeleteId(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClassroom) return;

    if (!studentCode.trim() || !firstName.trim() || !lastName.trim()) {
      setFormError('กรุณากรอกรหัสนักเรียน ชื่อ และนามสกุลให้ครบถ้วน');
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      if (editingStudent) {
        await onUpdateStudent(editingStudent.id, {
          studentCode,
          prefix,
          firstName,
          lastName,
          seatNumber,
          guardianName,
          guardianPhone,
          status,
          notes,
        });
      } else {
        await onCreateStudent({
          classroomId: activeClassroom.id,
          studentCode,
          prefix,
          firstName,
          lastName,
          seatNumber,
          guardianName,
          guardianPhone,
          status,
          notes,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsSaving(true);
    try {
      await onDeleteStudent(id);
      setModalOpen(false);
    } finally {
      setIsSaving(false);
      setConfirmDeleteId(null);
    }
  };

  if (!activeClassroom) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          กรุณาสร้างห้องเรียนก่อนจึงจะสามารถเพิ่มรายชื่อนักเรียนได้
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
      {/* Controls bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาชื่อ นามสกุล รหัส หรือเลขที่..."
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(
              [
                { key: 'all', label: 'ทั้งหมด' },
                { key: 'active', label: 'กำลังศึกษา' },
                { key: 'transferred', label: 'ย้าย' },
                { key: 'graduated', label: 'จบ' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === item.key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-800 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            เพิ่มนักเรียน
          </button>
        </div>
      </div>

      {/* Empty state */}
      {filteredStudents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {students.length === 0 ? 'ยังไม่มีรายชื่อนักเรียนในห้องนี้' : 'ไม่พบนักเรียนที่ตรงกับการค้นหา'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {students.length === 0
              ? 'กดปุ่ม "เพิ่มนักเรียน" เพื่อบันทึกข้อมูลนักเรียนคนแรก'
              : 'ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองสถานะ'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 text-right w-16">เลขที่</th>
                    <th className="py-3 px-4 w-28">รหัส</th>
                    <th className="py-3 px-4">ชื่อ - นามสกุล</th>
                    <th className="py-3 px-4">ผู้ปกครอง / ติดต่อ</th>
                    <th className="py-3 px-4">สถานะ</th>
                    <th className="py-3 px-4 text-right">GPA สะสม</th>
                    <th className="py-3 px-4 text-right w-24">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredStudents.map((student) => {
                    const gpaStats = calculateStudentGPA(student.id, gradeRecords, subjects);
                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                          {student.seatNumber}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-400">
                          {student.studentCode}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                          <div>
                            {student.prefix}
                            {student.firstName} {student.lastName}
                          </div>
                          {student.notes && (
                            <p className="text-xs font-normal text-slate-500 dark:text-slate-400 truncate max-w-xs">
                              {student.notes}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                          <span>{student.guardianName || '—'}</span>
                          {student.guardianPhone && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono-num">{student.guardianPhone}</span>
                            </>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <span
                            className={
                              student.status === 'active'
                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                : student.status === 'transferred'
                                  ? 'text-amber-700 dark:text-amber-400 font-medium'
                                  : 'text-slate-500 dark:text-slate-400 font-medium'
                            }
                          >
                            {STUDENT_STATUS_LABELS[student.status]}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                          {gpaStats.recordedCount > 0 ? gpaStats.gpa.toFixed(2) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-indigo-700 dark:hover:text-indigo-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label={`แก้ไขข้อมูล ${student.firstName}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Touch Card List */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {filteredStudents.map((student) => {
              const gpaStats = calculateStudentGPA(student.id, gradeRecords, subjects);
              return (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => openEditModal(student)}
                  className="w-full min-h-[64px] px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-mono-num text-sm font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                      {student.seatNumber}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {student.prefix}
                        {student.firstName} {student.lastName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        รหัส {student.studentCode} · {STUDENT_STATUS_LABELS[student.status]}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold font-mono-num text-indigo-800 dark:text-indigo-300">
                      {gpaStats.recordedCount > 0 ? gpaStats.gpa.toFixed(2) : '—'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">GPA</p>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Add/Edit Student Bottom Sheet / Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-modal-title"
        >
          <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl">
            <div className="px-6 pt-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
              <div className="flex items-center justify-between gap-4">
                <h3 id="student-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {editingStudent ? 'แก้ไขข้อมูลนักเรียน' : 'เพิ่มข้อมูลนักเรียน'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
              {formError && (
                <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    รหัสนักเรียน *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.studentCode}
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    placeholder="เช่น 69001"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    เลขที่ *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={200}
                    value={seatNumber}
                    onChange={(e) => setSeatNumber(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    คำนำหน้า
                  </label>
                  <select
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value as StudentPrefix)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  >
                    {STUDENT_PREFIXES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อจริง *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.firstName}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    นามสกุล *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.lastName}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อผู้ปกครอง
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.guardianName}
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    เบอร์โทรศัพท์ติดต่อ
                  </label>
                  <input
                    type="tel"
                    maxLength={FIELD_LIMITS.guardianPhone}
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="08X-XXX-XXXX"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  สถานะการศึกษา
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StudentStatus)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  <option value="active">กำลังศึกษา</option>
                  <option value="transferred">ย้ายสถานศึกษา</option>
                  <option value="graduated">สำเร็จการศึกษา</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  บันทึกเพิ่มเติม / พฤติกรรม / สุขภาพ
                </label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.notes}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                {editingStudent ? (
                  confirmDeleteId === editingStudent.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(editingStudent.id)}
                        disabled={isSaving}
                        className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                      >
                        ยืนยันลบข้อมูล
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(editingStudent.id)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      ลบนักเรียน
                    </button>
                  )
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="min-h-[44px] rounded-xl bg-indigo-800 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                  >
                    {isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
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
