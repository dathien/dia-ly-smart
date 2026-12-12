import Dexie, { Table } from 'dexie';
import {
  AssessmentStandard,
  AssignmentRecord,
  ClassroomRecord,
  ExamArchive,
  GameScoreRecord,
  LessonPlanRecord,
  LessonProgressRecord,
  OfflinePackageRecord,
  QuestionItem,
  SubmissionRecord,
} from './types';
import type { MapAuthoringProject, MapLearningLogRecord } from '../mapstudio/types';
import { INITIAL_ASSESSMENT_STANDARDS } from '../data/assessmentStandards';
import { QUESTION_BANK_SEED } from '../data/questionBankSeed';
import { generateSampleExamArchives2026 } from '../data/sampleExams2026';
import { STARTER_MAP_PROJECTS } from '../mapstudio/mapLibraryData';

export class GeoSmartDatabase extends Dexie {
  questions!: Table<QuestionItem, string>;
  examArchives!: Table<ExamArchive, string>;
  standards!: Table<AssessmentStandard, string>;
  lessonProgress!: Table<LessonProgressRecord, string>;
  gameScores!: Table<GameScoreRecord, number>;
  classrooms!: Table<ClassroomRecord, string>;
  assignments!: Table<AssignmentRecord, string>;
  submissions!: Table<SubmissionRecord, string>;
  lessonPlans!: Table<LessonPlanRecord, string>;
  offlinePackages!: Table<OfflinePackageRecord, string>;
  mapProjects!: Table<MapAuthoringProject, string>;
  mapLearningLogs!: Table<MapLearningLogRecord, number>;

  constructor() {
    super('GeoSmart2D3D_DB_v1');
    this.version(1).stores({
      questions: 'id, grade, type, level, chapter, reviewStatus, originType',
      examArchives: 'id, title, updatedAt, isSample',
      standards: 'id, code, status',
      lessonProgress: 'lessonId, grade, completed',
      gameScores: '++id, gameId, difficulty, playedAt',
      classrooms: 'id, grade, joinCode',
      assignments: 'id, classroomId, grade',
      submissions: 'id, assignmentId, classroomId, studentId',
      lessonPlans: 'id, grade, updatedAt',
      offlinePackages: 'id, scope, status',
    });
    this.version(2).stores({
      questions: 'id, grade, type, level, chapter, reviewStatus, originType',
      examArchives: 'id, title, updatedAt, isSample',
      standards: 'id, code, status',
      lessonProgress: 'lessonId, grade, completed',
      gameScores: '++id, gameId, difficulty, playedAt',
      classrooms: 'id, grade, joinCode',
      assignments: 'id, classroomId, grade',
      submissions: 'id, assignmentId, classroomId, studentId',
      lessonPlans: 'id, grade, updatedAt',
      offlinePackages: 'id, scope, status',
      mapProjects: 'id, title, grade, folder, favorite, reviewStatus, updatedAt',
      mapLearningLogs: '++id, mapId, mode, activityType, completedAt',
    });
  }
}

export const db = new GeoSmartDatabase();

let seedPromise: Promise<void> | null = null;

/**
 * Ensures IndexedDB is pre-seeded with verified Question Bank, 2026 Assessment Standards,
 * all 12 2026-2027 Sample Exam Archives + 1 THPT 2026 Graduation Exam, sample local classroom,
 * and offline package inventory so the application NEVER opens empty.
 */
export function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const qCount = await db.questions.count();
      if (qCount === 0) {
        await db.questions.bulkPut(QUESTION_BANK_SEED);
      }

      const stdCount = await db.standards.count();
      if (stdCount === 0) {
        await db.standards.bulkPut(INITIAL_ASSESSMENT_STANDARDS);
      }

      const archiveCount = await db.examArchives.count();
      if (archiveCount === 0) {
        const samples = generateSampleExamArchives2026();
        await db.examArchives.bulkPut(samples);
      }

      const clsCount = await db.classrooms.count();
      if (clsCount === 0) {
        const defaultClass: ClassroomRecord = {
          id: 'cls-12a1-local',
          name: 'Lớp 12A1 (Dữ liệu mẫu cục bộ)',
          grade: 12,
          schoolYear: '2026–2027',
          teacherName: 'Thầy Hồ Nguyễn Đa Thiện',
          joinCode: 'GEO12A1',
          students: [
            { id: 'st-01', studentCode: 'HS1201', fullName: 'Nguyễn Minh Anh', parentCode: 'PH-1201', avgScore: 8.75, completedCount: 4 },
            { id: 'st-02', studentCode: 'HS1202', fullName: 'Trần Hoàng Nam', parentCode: 'PH-1202', avgScore: 8.25, completedCount: 4 },
            { id: 'st-03', studentCode: 'HS1203', fullName: 'Lê Thảo Vy', parentCode: 'PH-1203', avgScore: 9.25, completedCount: 5 },
            { id: 'st-04', studentCode: 'HS1204', fullName: 'Phạm Quốc Bảo', parentCode: 'PH-1204', avgScore: 7.5, completedCount: 3 },
          ],
          createdAt: '2026-08-25T08:00:00.000Z',
        };
        await db.classrooms.put(defaultClass);

        await db.assignments.put({
          id: 'asg-12a1-01',
          classroomId: 'cls-12a1-local',
          title: 'Bài luyện tập định hướng Tốt nghiệp THPT 2026 – Đề số 1',
          examArchiveId: 'sample-thpt-2026-grad',
          grade: 12,
          durationMinutes: 50,
          dueDate: '2026-10-30',
          assignedCodes: ['1001', '1002', '1003', '1004'],
          allowReviewSolution: true,
          allowParentView: true,
          isOfficialExam: false,
          createdAt: '2026-08-25T08:30:00.000Z',
        });
      }

      const offCount = await db.offlinePackages.count();
      if (offCount === 0) {
        const pkgs: OfflinePackageRecord[] = [
          { id: 'pkg-grade-10', scope: 'grade', grade: 10, label: 'Học liệu & Mô phỏng Địa lí 10', status: 'Sẵn sàng offline', sizeKB: 420, updatedAt: new Date().toISOString() },
          { id: 'pkg-grade-11', scope: 'grade', grade: 11, label: 'Học liệu & So sánh Địa lí 11', status: 'Sẵn sàng offline', sizeKB: 380, updatedAt: new Date().toISOString() },
          { id: 'pkg-grade-12', scope: 'grade', grade: 12, label: 'Học liệu, Atlat & Thiên tai Địa lí 12', status: 'Sẵn sàng offline', sizeKB: 510, updatedAt: new Date().toISOString() },
          { id: 'pkg-exams-2026', scope: 'module', label: '13 Hồ sơ đề mẫu 2026–2027 & Ngân hàng câu hỏi', status: 'Sẵn sàng offline', sizeKB: 290, updatedAt: new Date().toISOString() },
          { id: 'pkg-cloud-sync', scope: 'module', label: 'Đồng bộ lớp học đa thiết bị (Trực tuyến)', status: 'Cần kết nối mạng', sizeKB: 0 },
        ];
        await db.offlinePackages.bulkPut(pkgs);
      }

      const mapProjCount = await db.mapProjects.count();
      if (mapProjCount === 0) {
        await db.mapProjects.bulkPut(STARTER_MAP_PROJECTS);
      }
    } catch (err) {
      console.error('IndexedDB seed error:', err);
    }
  })();

  return seedPromise;
}
