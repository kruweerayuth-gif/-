import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Classroom, FIELD_LIMITS, TeacherProfile } from '../types/academic';

interface ClassroomModalProps {
  open: boolean;
  editingClassroom: Classroom | null;
  onClose: () => void;
  onCreate: (data: { name: string; academicTerm: string; homeroomNote: string }) => Promise<void>;
  onUpdate: (
    id: string,
    data: { name: string; academicTerm: string; homeroomNote: string }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const ClassroomModal: React.FC<ClassroomModalProps> = ({
  open,
  editingClassroom,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [academicTerm, setAcademicTerm] = useState('ภาคเรียนที่ 1/2569');
  const [homeroomNote, setHomeroomNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingClassroom) {
      setName(editingClassroom.name);
      setAcademicTerm(editingClassroom.academicTerm);
      setHomeroomNote(editingClassroom.homeroomNote);
    } else {
      setName('');
      setAcademicTerm('ภาคเรียนที่ 1/2569');
      setHomeroomNote('');
    }
    setConfirmDelete(false);
    setError(null);
  }, [open, editingClassroom]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !academicTerm.trim()) {
      setError('กรุณากรอกชื่อห้องเรียนและภาคเรียน');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      if (editingClassroom) {
        await onUpdate(editingClassroom.id, { name, academicTerm, homeroomNote });
      } else {
        await onCreate({ name, academicTerm, homeroomNote });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกห้องเรียนได้');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingClassroom) return;
    setIsSaving(true);
    try {
      await onDelete(editingClassroom.id);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="classroom-modal-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          <h3 id="classroom-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {editingClassroom ? 'แก้ไขข้อมูลห้องเรียน' : 'สร้างห้องเรียนใหม่'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              ชื่อห้องเรียน / ระดับชั้น *
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.classroomName}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น ม.3/1 หรือ ป.6/2"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              ภาคเรียน / ปีการศึกษา *
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.academicTerm}
              value={academicTerm}
              onChange={(e) => setAcademicTerm(e.target.value)}
              placeholder="เช่น ภาคเรียนที่ 1/2569"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              หมายเหตุห้องเรียน
            </label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.homeroomNote}
              value={homeroomNote}
              onChange={(e) => setHomeroomNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm"
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            {editingClassroom ? (
              confirmDelete ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isSaving}
                  className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 cursor-pointer"
                >
                  ยืนยันลบห้องเรียน
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  ลบห้อง
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-[44px] rounded-xl bg-indigo-800 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
              >
                {isSaving ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ProfileModalProps {
  open: boolean;
  profile: TeacherProfile | null;
  onClose: () => void;
  onSave: (data: { displayName: string; schoolName: string; academicYear: string }) => Promise<void>;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, profile, onClose, onSave }) => {
  const [displayName, setDisplayName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [academicYear, setAcademicYear] = useState('2569');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open || !profile) return;
    setDisplayName(profile.displayName);
    setSchoolName(profile.schoolName);
    setAcademicYear(profile.academicYear);
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave({ displayName, schoolName, academicYear });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          <h3 id="profile-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            ข้อมูลผู้สอนและสถานศึกษา
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              ชื่อ-นามสกุลผู้สอน (แสดงบนหัวรายงาน) *
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.displayName}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              ชื่อโรงเรียน / สถานศึกษา
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.schoolName}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              ปีการศึกษา
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.academicYear}
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono-num"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] rounded-xl bg-indigo-800 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
            >
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
