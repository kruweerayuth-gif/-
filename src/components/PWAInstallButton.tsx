import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="ติดตั้งแอปลงบนมือถือหรือคอมพิวเตอร์"
      >
        {isInstallable ? <Download className="h-4 w-4 text-indigo-700 dark:text-indigo-400" /> : <Smartphone className="h-4 w-4 text-indigo-700 dark:text-indigo-400" />}
        <span className="hidden sm:inline">{isIOS ? 'เพิ่มลง iPhone/iPad' : 'ติดตั้งแอป'}</span>
        <span className="sm:hidden">ติดตั้ง</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                ติดตั้ง KruTrack ลงในอุปกรณ์
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              ใช้งานแบบเต็มหน้าจอเหมือนแอปพลิเคชัน และซิงก์ข้อมูลนักเรียนผ่านคลาวด์ได้ทุกอุปกรณ์
            </p>

            <div className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  iOS (iPhone / iPad บน Safari)
                </p>
                <ol className="mt-1.5 list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-400">
                  <li>เปิดเว็บนี้ด้วยเบราว์เซอร์ Safari</li>
                  <li>แตะปุ่ม <strong>แชร์ (Share)</strong> ที่แถบด้านล่าง</li>
                  <li>เลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong></li>
                </ol>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Android (Chrome) และ Desktop (Chrome / Edge)
                </p>
                <ol className="mt-1.5 list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-400">
                  <li>เปิดเมนูมุมขวาบนของเบราว์เซอร์ (จุด 3 จุด)</li>
                  <li>เลือก <strong>ติดตั้งแอป (Install App)</strong> หรือ <strong>เพิ่มลงในหน้าจอหลัก</strong></li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-indigo-800 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-100 shadow-md"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>โหมดออฟไลน์ — แสดงข้อมูลที่บันทึกไว้ในเครื่องและจะซิงก์เมื่อเชื่อมต่ออีกครั้ง</span>
    </div>
  );
};
