# Security Specification (Phase 0)

## 1. Data Invariants
1. **Teacher Profile Isolation**: A `teachers/{teacherId}` document may only be read, created, or updated by the verified user whose `request.auth.uid == teacherId`. Listing `/teachers` is strictly forbidden.
2. **Classroom Ownership**: Every `classrooms/{classroomId}` document is bound to `ownerId == request.auth.uid`. Non-owners cannot read, list, update, or delete another teacher's classrooms.
3. **Referential Integrity on Create**: A `students/{studentId}` or `subjects/{subjectId}` document cannot be created unless the referenced `classroomId` exists (or is created in the same atomic batch) and belongs to `request.auth.uid`.
4. **Grade & Attendance Relational Integrity**: A `gradeRecords/{gradeId}` document requires both `studentId` and `subjectId` to exist (or be created in the same batch) and belong to `request.auth.uid`. An `attendanceLogs/{logId}` document requires `studentId` to exist and belong to `request.auth.uid`.
5. **Immutable Identity & Timestamps**: `ownerId`, `uid`, `createdAt`, `classroomId` (on child entities), `studentId`, and `subjectId` are immutable once created. `createdAt` and `updatedAt` must equal `request.time`.
6. **Strict Schema & Size Bounds**: Every write validates exact required and allowed keys (`hasAll` + `hasOnly`), string `.size()` limits, numeric ranges (`0..100`, `gradePoint in [0, 1, 1.5, 2, 2.5, 3, 3.5, 4]`), and `isValidId()` path checks.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `request.auth == null` reading `/students` -> Denied.
2. **Unverified Email Spoof**: `request.auth.token.email_verified == false` creating a classroom -> Denied.
3. **Identity Spoofing on Create**: User A sets `ownerId: "user_B"` in `/students/s1` -> Denied.
4. **Cross-Tenant List Scraping**: User A runs `getDocs(collection(db, 'students'))` without `where('ownerId', '==', uid)` -> Denied by `allow list`.
5. **Shadow Ghost Field Injection**: User A includes `{ ..., isAdmin: true }` in `/teachers/{uid}` -> Denied by `hasOnly`.
6. **Path ID Poisoning**: User A writes to `/classrooms/bad$id_with_1500_chars...` -> Denied by `isValidId`.
7. **Orphaned Student Create**: User A creates `/students/s1` referencing a non-existent or User B's `classroomId` -> Denied by `existsAfter`/`getAfter`.
8. **Owner Reassignment on Update**: User A updates `/classrooms/c1` changing `ownerId` to `"user_B"` -> Denied by `incoming().ownerId == existing().ownerId` and `affectedKeys().hasOnly(...)`.
9. **Client Timestamp Tampering**: User A creates `/gradeRecords/g1` with backdated `createdAt` -> Denied by `incoming().createdAt == request.time`.
10. **Invalid Grade Point Injection**: User A writes `gradePoint: 9.9` or `totalScore: 500` in `/gradeRecords/g1` -> Denied by `isValidGradeRecord`.
11. **Subject Weight Tampering**: User A creates `/subjects/sub1` with `maxWork + maxMidterm + maxFinal = 150` -> Denied by `(data.maxWork + data.maxMidterm + data.maxFinal) == 100`.
12. **PII Leak via Teacher List**: User A attempts `list` on `/teachers` -> Denied (`allow list: if false;`).
