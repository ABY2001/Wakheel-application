import express from "express";
import { protect, requireAdmin, requireTeacherOrAdmin } from "../middleware/auth.js";
import {
  getBooks,
  getBookById,
  createBook,
  incrementBookDownload,
  deleteBook,
  getAssignments,
  createAssignment,
  deleteAssignment,
  getSubmissions,
  submitHomework,
  gradeSubmission,
  getLectures,
  createLecture,
  incrementLectureListens,
  deleteLecture,
  getNotes,
  saveNote,
  deleteNote,
  toggleBookmarkNote,
  getMootRecords,
  saveMootRecord,
  getAcademyStats,
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  requestTuitionAccess,
  getTuitionRequests,
  getTuitionStatus,
  reviewTuitionRequest,
  getMockTestPacks,
  createMockTestPack,
  submitMockExamResult,
  getMockExamResults,
  getMockLeaderboard,
  getAdminOverview,
  getAdminUsers,
  createAdminUser,
  updateAdminUserStatus,
  deleteAdminUser,
  deleteMockTestPack,
  getLiveBatches,
  createLiveBatch,
  updateLiveBatch,
  deleteLiveBatch,
  getQuestions,
  createQuestion,
  deleteQuestion,
  getLessonPlans,
  createLessonPlan,
  deleteLessonPlan,
  getFacultyUploads,
  createFacultyUpload,
  deleteFacultyUpload,
  getFacultyTasks,
  createFacultyTask,
  toggleFacultyTask,
  deleteFacultyTask,
  getFacultyDoubts,
  createFacultyDoubt,
  replyFacultyDoubt,
} from "../controllers/academyController.js";

const router = express.Router();

// 1. Digital Law Books & Reader Hub (/api/academy/books)
router.route("/books").get(protect, getBooks).post(protect, requireTeacherOrAdmin, createBook);
router.route("/books/:id").get(protect, getBookById).delete(protect, requireTeacherOrAdmin, deleteBook);
router.route("/books/:id/download").post(protect, incrementBookDownload);

// 2. Homework Assignments (/api/academy/assignments)
router.route("/assignments").get(protect, getAssignments).post(protect, requireTeacherOrAdmin, createAssignment);
router.route("/assignments/:id").delete(protect, requireTeacherOrAdmin, deleteAssignment);

// 3. Homework Submissions & Rubric Grading (/api/academy/submissions)
router.route("/submissions").get(protect, getSubmissions).post(protect, submitHomework);
router.route("/submissions/:id/grade").put(protect, requireTeacherOrAdmin, gradeSubmission);

// 4. Faculty Lecture Audio Studio (/api/academy/lectures)
router.route("/lectures").get(protect, getLectures).post(protect, requireTeacherOrAdmin, createLecture);
router.route("/lectures/:id").delete(protect, requireTeacherOrAdmin, deleteLecture);
router.route("/lectures/:id/listen").post(protect, incrementLectureListens);

// 5. Cornell Legal Notebooks (/api/academy/notes)
router.route("/notes").get(protect, getNotes).post(protect, saveNote);
router.route("/notes/:id").delete(protect, deleteNote);
router.route("/notes/:id/bookmark").post(protect, toggleBookmarkNote);

// 6. 3D Courtroom Lab & Moot Simulation (/api/academy/courtroom)
router.route("/courtroom/moot").get(protect, getMootRecords).post(protect, saveMootRecord);

// 7. Academy Top-Level Stats (/api/academy/stats)
router.route("/stats").get(protect, getAcademyStats);

// 8. Masterclass Law Courses & Curricula (/api/academy/courses)
router.route("/courses").get(protect, getCourses).post(protect, requireTeacherOrAdmin, createCourse);
router.route("/courses/:id").get(protect, getCourseById).put(protect, requireTeacherOrAdmin, updateCourse).delete(protect, requireTeacherOrAdmin, deleteCourse);

// 9. Centralized Tuition Access & Chamber Requests (/api/academy/tuition)
router.route("/tuition/request").post(protect, requestTuitionAccess);
router.route("/tuition/requests").get(protect, requireTeacherOrAdmin, getTuitionRequests);
router.route("/tuition/status/:email").get(protect, getTuitionStatus);
router.route("/tuition/requests/:id/review").put(protect, requireTeacherOrAdmin, reviewTuitionRequest);

// 10. CBT Mock Test Packs, Scorecards & Leaderboard (/api/academy/mock-exams)
router.route("/mock-exams").get(protect, getMockTestPacks).post(protect, requireTeacherOrAdmin, createMockTestPack);
router.route("/mock-exams/:id").delete(protect, requireTeacherOrAdmin, deleteMockTestPack);
router.route("/mock-exams/results").get(protect, getMockExamResults).post(protect, submitMockExamResult);
router.route("/mock-exams/leaderboard").get(protect, getMockLeaderboard);

// 13. Faculty CBT Question Bank (/api/academy/questions)
router.route("/questions").get(protect, getQuestions).post(protect, requireTeacherOrAdmin, createQuestion);
router.route("/questions/:id").delete(protect, requireTeacherOrAdmin, deleteQuestion);

// 14. Faculty Studio Persistence (/api/academy/lesson-plans, /uploads, /tasks, /doubts)
router.route("/lesson-plans").get(protect, getLessonPlans).post(protect, requireTeacherOrAdmin, createLessonPlan);
router.route("/lesson-plans/:id").delete(protect, requireTeacherOrAdmin, deleteLessonPlan);
router.route("/uploads").get(protect, getFacultyUploads).post(protect, requireTeacherOrAdmin, createFacultyUpload);
router.route("/uploads/:id").delete(protect, requireTeacherOrAdmin, deleteFacultyUpload);
router.route("/tasks").get(protect, getFacultyTasks).post(protect, requireTeacherOrAdmin, createFacultyTask);
router.route("/tasks/:id/toggle").put(protect, requireTeacherOrAdmin, toggleFacultyTask);
router.route("/tasks/:id").delete(protect, requireTeacherOrAdmin, deleteFacultyTask);
router.route("/doubts").get(protect, getFacultyDoubts).post(protect, createFacultyDoubt);
router.route("/doubts/:id/reply").put(protect, requireTeacherOrAdmin, replyFacultyDoubt);

// 11. Academy Admin Control Module (/api/academy/admin)
router.route("/admin/overview").get(protect, requireAdmin, getAdminOverview);
router.route("/admin/users").get(protect, requireAdmin, getAdminUsers).post(protect, requireAdmin, createAdminUser);
router.route("/admin/users/:id/status").put(protect, requireAdmin, updateAdminUserStatus);
router.route("/admin/users/:id").delete(protect, requireAdmin, deleteAdminUser);

// 12. Live Cohort Batches (/api/academy/batches)
router.route("/batches").get(protect, getLiveBatches).post(protect, requireTeacherOrAdmin, createLiveBatch);
router.route("/batches/:id").put(protect, requireTeacherOrAdmin, updateLiveBatch).delete(protect, requireTeacherOrAdmin, deleteLiveBatch);

export default router;
