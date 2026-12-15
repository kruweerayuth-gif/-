import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AttendanceLog,
  AttendanceStatus,
  calculateGradePoint,
  clampNumber,
  Classroom,
  FIELD_LIMITS,
  GradeRecord,
  sanitizeText,
  Student,
  StudentPrefix,
  StudentStatus,
  Subject,
  TeacherProfile,
} from '../types/academic';

function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`;
}

function getAuthenticatedUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนดำเนินการ');
  }
  return uid;
}

export async function getOrCreateTeacherProfile(
  uid: string,
  fallbackDisplayName: string
): Promise<TeacherProfile> {
  const path = `teachers/${uid}`;
  try {
    const ref = doc(db, 'teachers', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as TeacherProfile;
    }

    const displayName = sanitizeText(fallbackDisplayName || 'คุณครูผู้สอน', FIELD_LIMITS.displayName) || 'คุณครูผู้สอน';
    const payload: TeacherProfile = {
      uid,
      displayName,
      schoolName: 'โรงเรียนมัธยมศึกษา',
      academicYear: '2569',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateTeacherProfile(
  uid: string,
  input: { displayName: string; schoolName: string; academicYear: string }
): Promise<void> {
  const path = `teachers/${uid}`;
  try {
    await updateDoc(doc(db, 'teachers', uid), {
      displayName: sanitizeText(input.displayName || 'คุณครูผู้สอน', FIELD_LIMITS.displayName) || 'คุณครูผู้สอน',
      schoolName: sanitizeText(input.schoolName, FIELD_LIMITS.schoolName),
      academicYear: sanitizeText(input.academicYear || '2569', FIELD_LIMITS.academicYear) || '2569',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllTeacherData(uid: string): Promise<{
  classrooms: Classroom[];
  students: Student[];
  subjects: Subject[];
  gradeRecords: GradeRecord[];
  attendanceLogs: AttendanceLog[];
}> {
  try {
    const [classroomsSnap, studentsSnap, subjectsSnap, gradesSnap, attendanceSnap] = await Promise.all([
      getDocs(query(collection(db, 'classrooms'), where('ownerId', '==', uid), limit(50))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'classrooms')
      ),
      getDocs(query(collection(db, 'students'), where('ownerId', '==', uid), limit(300))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'students')
      ),
      getDocs(query(collection(db, 'subjects'), where('ownerId', '==', uid), limit(150))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'subjects')
      ),
      getDocs(query(collection(db, 'gradeRecords'), where('ownerId', '==', uid), limit(1000))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'gradeRecords')
      ),
      getDocs(query(collection(db, 'attendanceLogs'), where('ownerId', '==', uid), limit(600))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'attendanceLogs')
      ),
    ]);

    const classrooms = classroomsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Classroom, 'id'>) }));
    const students = studentsSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Student, 'id'>) }))
      .sort((a, b) => a.seatNumber - b.seatNumber);
    const subjects = subjectsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subject, 'id'>) }));
    const gradeRecords = gradesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GradeRecord, 'id'>) }));
    const attendanceLogs = attendanceSnap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceLog, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date));

    return { classrooms, students, subjects, gradeRecords, attendanceLogs };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('{')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.LIST, 'academic_workspace');
  }
}

export async function createClassroom(input: {
  name: string;
  academicTerm: string;
  homeroomNote: string;
}): Promise<Classroom> {
  const uid = getAuthenticatedUid();
  const id = generateSafeId('cls');
  const path = `classrooms/${id}`;
  const cleanData = {
    ownerId: uid,
    name: sanitizeText(input.name, FIELD_LIMITS.classroomName),
    academicTerm: sanitizeText(input.academicTerm, FIELD_LIMITS.academicTerm),
    homeroomNote: sanitizeText(input.homeroomNote, FIELD_LIMITS.homeroomNote),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'classrooms', id), cleanData);
    return { id, ...cleanData };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClassroom(
  id: string,
  input: { name: string; academicTerm: string; homeroomNote: string }
): Promise<void> {
  const path = `classrooms/${id}`;
  try {
    await updateDoc(doc(db, 'classrooms', id), {
      name: sanitizeText(input.name, FIELD_LIMITS.classroomName),
      academicTerm: sanitizeText(input.academicTerm, FIELD_LIMITS.academicTerm),
      homeroomNote: sanitizeText(input.homeroomNote, FIELD_LIMITS.homeroomNote),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClassroom(id: string): Promise<void> {
  const path = `classrooms/${id}`;
  try {
    await deleteDoc(doc(db, 'classrooms', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createStudent(input: {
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
}): Promise<Student> {
  const uid = getAuthenticatedUid();
  const id = generateSafeId('stu');
  const path = `students/${id}`;
  const cleanData = {
    ownerId: uid,
    classroomId: input.classroomId,
    studentCode: sanitizeText(input.studentCode, FIELD_LIMITS.studentCode),
    prefix: input.prefix,
    firstName: sanitizeText(input.firstName, FIELD_LIMITS.firstName),
    lastName: sanitizeText(input.lastName, FIELD_LIMITS.lastName),
    seatNumber: clampNumber(Math.round(input.seatNumber), 1, 200),
    guardianName: sanitizeText(input.guardianName, FIELD_LIMITS.guardianName),
    guardianPhone: sanitizeText(input.guardianPhone, FIELD_LIMITS.guardianPhone),
    status: input.status,
    notes: sanitizeText(input.notes, FIELD_LIMITS.notes),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'students', id), cleanData);
    return { id, ...cleanData };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudent(
  id: string,
  input: {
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
): Promise<void> {
  const path = `students/${id}`;
  try {
    await updateDoc(doc(db, 'students', id), {
      studentCode: sanitizeText(input.studentCode, FIELD_LIMITS.studentCode),
      prefix: input.prefix,
      firstName: sanitizeText(input.firstName, FIELD_LIMITS.firstName),
      lastName: sanitizeText(input.lastName, FIELD_LIMITS.lastName),
      seatNumber: clampNumber(Math.round(input.seatNumber), 1, 200),
      guardianName: sanitizeText(input.guardianName, FIELD_LIMITS.guardianName),
      guardianPhone: sanitizeText(input.guardianPhone, FIELD_LIMITS.guardianPhone),
      status: input.status,
      notes: sanitizeText(input.notes, FIELD_LIMITS.notes),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudent(id: string): Promise<void> {
  const path = `students/${id}`;
  try {
    await deleteDoc(doc(db, 'students', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSubject(input: {
  classroomId: string;
  code: string;
  name: string;
  credits: number;
  maxWork: number;
  maxMidterm: number;
  maxFinal: number;
}): Promise<Subject> {
  const uid = getAuthenticatedUid();
  const id = generateSafeId('sub');
  const path = `subjects/${id}`;
  const maxWork = clampNumber(Math.round(input.maxWork), 0, 100);
  const maxMidterm = clampNumber(Math.round(input.maxMidterm), 0, 100 - maxWork);
  const maxFinal = 100 - maxWork - maxMidterm;

  const cleanData = {
    ownerId: uid,
    classroomId: input.classroomId,
    code: sanitizeText(input.code, FIELD_LIMITS.subjectCode),
    name: sanitizeText(input.name, FIELD_LIMITS.subjectName),
    credits: clampNumber(Number(input.credits), 0.5, 10),
    maxWork,
    maxMidterm,
    maxFinal,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'subjects', id), cleanData);
    return { id, ...cleanData };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubject(
  id: string,
  input: {
    code: string;
    name: string;
    credits: number;
    maxWork: number;
    maxMidterm: number;
    maxFinal: number;
  }
): Promise<void> {
  const path = `subjects/${id}`;
  const maxWork = clampNumber(Math.round(input.maxWork), 0, 100);
  const maxMidterm = clampNumber(Math.round(input.maxMidterm), 0, 100 - maxWork);
  const maxFinal = 100 - maxWork - maxMidterm;

  try {
    await updateDoc(doc(db, 'subjects', id), {
      code: sanitizeText(input.code, FIELD_LIMITS.subjectCode),
      name: sanitizeText(input.name, FIELD_LIMITS.subjectName),
      credits: clampNumber(Number(input.credits), 0.5, 10),
      maxWork,
      maxMidterm,
      maxFinal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubject(id: string): Promise<void> {
  const path = `subjects/${id}`;
  try {
    await deleteDoc(doc(db, 'subjects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveGradeRecord(input: {
  existingId?: string;
  classroomId: string;
  studentId: string;
  subject: Subject;
  workScore: number;
  midtermScore: number;
  finalScore: number;
  teacherComment: string;
}): Promise<GradeRecord> {
  const uid = getAuthenticatedUid();
  const workScore = clampNumber(Number(input.workScore), 0, input.subject.maxWork);
  const midtermScore = clampNumber(Number(input.midtermScore), 0, input.subject.maxMidterm);
  const finalScore = clampNumber(Number(input.finalScore), 0, input.subject.maxFinal);
  const totalScore = clampNumber(Number((workScore + midtermScore + finalScore).toFixed(2)), 0, 100);
  const gradePoint = calculateGradePoint(totalScore);
  const teacherComment = sanitizeText(input.teacherComment, FIELD_LIMITS.teacherComment);

  const id = input.existingId || `grd_${input.studentId}_${input.subject.id}`;
  const path = `gradeRecords/${id}`;

  try {
    if (input.existingId) {
      await updateDoc(doc(db, 'gradeRecords', id), {
        workScore,
        midtermScore,
        finalScore,
        totalScore,
        gradePoint,
        teacherComment,
        updatedAt: serverTimestamp(),
      });
      return {
        id,
        ownerId: uid,
        classroomId: input.classroomId,
        studentId: input.studentId,
        subjectId: input.subject.id,
        workScore,
        midtermScore,
        finalScore,
        totalScore,
        gradePoint,
        teacherComment,
      };
    }

    const payload = {
      ownerId: uid,
      classroomId: input.classroomId,
      studentId: input.studentId,
      subjectId: input.subject.id,
      workScore,
      midtermScore,
      finalScore,
      totalScore,
      gradePoint,
      teacherComment,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'gradeRecords', id), payload);
    return { id, ...payload };
  } catch (error) {
    handleFirestoreError(error, input.existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveAttendanceLog(input: {
  existingId?: string;
  classroomId: string;
  studentId: string;
  date: string;
  status: AttendanceStatus;
  behaviorNote: string;
}): Promise<AttendanceLog> {
  const uid = getAuthenticatedUid();
  const id = input.existingId || `att_${input.studentId}_${input.date}`;
  const path = `attendanceLogs/${id}`;
  const behaviorNote = sanitizeText(input.behaviorNote, FIELD_LIMITS.behaviorNote);

  try {
    if (input.existingId) {
      await updateDoc(doc(db, 'attendanceLogs', id), {
        status: input.status,
        behaviorNote,
        updatedAt: serverTimestamp(),
      });
      return {
        id,
        ownerId: uid,
        classroomId: input.classroomId,
        studentId: input.studentId,
        date: input.date,
        status: input.status,
        behaviorNote,
      };
    }

    const payload = {
      ownerId: uid,
      classroomId: input.classroomId,
      studentId: input.studentId,
      date: input.date,
      status: input.status,
      behaviorNote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'attendanceLogs', id), payload);
    return { id, ...payload };
  } catch (error) {
    handleFirestoreError(error, input.existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function seedSampleClassroom(): Promise<void> {
  const uid = getAuthenticatedUid();
  const batch = writeBatch(db);

  const classroomId = generateSafeId('cls');
  const student1Id = generateSafeId('stu');
  const student2Id = generateSafeId('stu');
  const student3Id = generateSafeId('stu');
  const subject1Id = generateSafeId('sub');
  const subject2Id = generateSafeId('sub');

  // Total 9 documents in one atomic writeBatch (<= 10 docs cap)
  batch.set(doc(db, 'classrooms', classroomId), {
    ownerId: uid,
    name: 'ม.3/1',
    academicTerm: 'ภาคเรียนที่ 1/2569',
    homeroomNote: 'ห้องเรียนโครงการส่งเสริมทักษะคณิตศาสตร์และวิทยาศาสตร์',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const sampleStudents: Array<{
    id: string;
    code: string;
    prefix: StudentPrefix;
    first: string;
    last: string;
    seat: number;
    guardian: string;
    phone: string;
    notes: string;
  }> = [
    {
      id: student1Id,
      code: '69001',
      prefix: 'เด็กชาย',
      first: 'ธนกฤต',
      last: 'วัฒนาสุข',
      seat: 1,
      guardian: 'นางสาวกัลยา วัฒนาสุข',
      phone: '081-452-8890',
      notes: 'ส่งงานครบตรงเวลา มีความรับผิดชอบสูง',
    },
    {
      id: student2Id,
      code: '69002',
      prefix: 'เด็กหญิง',
      first: 'พิชญาภา',
      last: 'เจริญรุ่งเรือง',
      seat: 2,
      guardian: 'นายสมศักดิ์ เจริญรุ่งเรือง',
      phone: '089-231-4402',
      notes: 'ถนัดวิชาภาษาไทยและงานนำเสนอหน้าชั้นเรียน',
    },
    {
      id: student3Id,
      code: '69003',
      prefix: 'เด็กชาย',
      first: 'กิตติพัฒน์',
      last: 'ศรีสุวรรณ',
      seat: 3,
      guardian: 'นางพิมพ์ใจ ศรีสุวรรณ',
      phone: '086-710-5539',
      notes: 'ควรติดตามการส่งแบบฝึกหัดท้ายบทเพิ่มเติม',
    },
  ];

  for (const stu of sampleStudents) {
    batch.set(doc(db, 'students', stu.id), {
      ownerId: uid,
      classroomId,
      studentCode: stu.code,
      prefix: stu.prefix,
      firstName: stu.first,
      lastName: stu.last,
      seatNumber: stu.seat,
      guardianName: stu.guardian,
      guardianPhone: stu.phone,
      status: 'active',
      notes: stu.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'subjects', subject1Id), {
    ownerId: uid,
    classroomId,
    code: 'ค23101',
    name: 'คณิตศาสตร์พื้นฐาน',
    credits: 1.5,
    maxWork: 50,
    maxMidterm: 20,
    maxFinal: 30,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'subjects', subject2Id), {
    ownerId: uid,
    classroomId,
    code: 'ท23101',
    name: 'ภาษาไทย',
    credits: 1.5,
    maxWork: 50,
    maxMidterm: 20,
    maxFinal: 30,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const sampleGrades = [
    { stuId: student1Id, subId: subject1Id, work: 45, mid: 18, fin: 26, comment: 'ทำแบบฝึกหัดและข้อสอบได้ดีมาก' },
    { stuId: student2Id, subId: subject2Id, work: 46, mid: 17, fin: 25, comment: 'ทักษะการเขียนเชิงวิเคราะห์โดดเด่น' },
    { stuId: student3Id, subId: subject1Id, work: 30, mid: 11, fin: 16, comment: 'ผ่านเกณฑ์พื้นฐาน แนะนำทบทวนบทสมการ' },
  ];

  for (const g of sampleGrades) {
    const total = g.work + g.mid + g.fin;
    batch.set(doc(db, 'gradeRecords', `grd_${g.stuId}_${g.subId}`), {
      ownerId: uid,
      classroomId,
      studentId: g.stuId,
      subjectId: g.subId,
      workScore: g.work,
      midtermScore: g.mid,
      finalScore: g.fin,
      totalScore: total,
      gradePoint: calculateGradePoint(total),
      teacherComment: g.comment,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_sample_classroom');
  }
}
