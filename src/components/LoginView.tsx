import React from 'react';
import { BookOpenCheck, FileSpreadsheet, ShieldCheck, Smartphone } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginViewProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  authError: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({ onSignIn, isSigningIn, authError }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-8 px-6 py-4">
        <span className="text-xl font-bold tracking-tight text-indigo-900 dark:text-indigo-300 whitespace-nowrap shrink-0">
          KruTrack
        </span>
        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <section className="lg:col-span-7 flex flex-col justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10">
            <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
              สำหรับครูผู้สอนและครูประจำชั้น
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              ระบบบันทึกข้อมูลนักเรียน ติดตามผลการเรียน และออกรายงานสรุป
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              จัดการทะเบียนนักเรียน บันทึกคะแนนเก็บ กลางภาค ปลายภาค คำนวณเกรด GPA อัตโนมัติ พร้อมเช็คชื่อและออกใบสรุปผลการเรียนได้ทุกที่ทั้ง Android, iOS และคอมพิวเตอร์
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm text-red-700 dark:text-red-300"
              >
                {authError}
              </div>
            )}

            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl bg-indigo-800 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                {isSigningIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
              </button>
            </div>
          </section>

          <aside className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                ความสามารถหลักของระบบ
              </h2>
              <div className="mt-5 space-y-5">
                <div className="flex items-start gap-3.5">
                  <BookOpenCheck className="h-5 w-5 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      คำนวณเกรดและ GPA มาตรฐาน 8 ระดับ
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      แยกคะแนนเก็บ กลางภาค ปลายภาค พร้อมปรับสัดส่วนคะแนนตามรายวิชา
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <FileSpreadsheet className="h-5 w-5 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      ออกรายงานสรุป PDF และ CSV
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      พิมพ์รายงานรายห้องเรียนและใบรายงานผลการเรียนรายบุคคลได้ทันที
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Smartphone className="h-5 w-5 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      ใช้งานได้ทั้ง Android, iOS และเว็บ
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      รองรับการติดตั้งลงหน้าจอโฮมและบันทึกข้อมูลคลาวด์อัตโนมัติ
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <ShieldCheck className="h-5 w-5 text-indigo-700 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      ข้อมูลแยกเป็นส่วนตัวตามบัญชีผู้สอน
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      เข้ารหัสการเชื่อมต่อและจำกัดสิทธิ์เข้าถึงเฉพาะเจ้าของข้อมูลเท่านั้น
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
