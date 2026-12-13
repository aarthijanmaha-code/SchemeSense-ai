# SchemeSense AI — Government Exam Finder, Scholarship Discovery & Personalized Learning Platform

SchemeSense AI is a full-stack web application built with **React.js + Tailwind CSS**, **Node.js + Express.js**, **MongoDB + Mongoose**, and the **Google Gemini API** (`@google/genai`).

## Core Modules

1. **Deterministic Eligibility Engine + Gemini Explanations**: Evaluates Indian Central & State Government Exams (UPSC, SSC, IBPS, RRB, Defence, Teaching, TNPSC, State PSC, Police) and Scholarships (Central, State, Merit, Need, Category, College) using deterministic JavaScript age, category-relaxation, income, domicile, and qualification rules, paired with Gemini plain-language explanations.
2. **Personalized Study Planner**: Generates a 7-day study and revision timetable based on verified exam syllabus, daily study hours, and preparation level.
3. **Daily Learning & Daily Quiz Loop**: Students read topic notes, use Gemini to explain or summarize concepts, log study minutes, mark topics completed to unlock the Daily Quiz, attempt timed MCQs, view detailed solutions, and update topic mastery.
4. **Adaptive Learning & Spaced Revision Calendar**: Classifies topics (`<40% Needs Revision`, `40-70% Practice More`, `>70% Good Progress`) and schedules spaced revision across Day 1, 2, 4, 7, 15, and 30.
5. **PYQs, Mock Tests & Performance Analytics**: Strictly separates official Previous-Year Questions, Admin-Verified Questions, and AI-Generated Practice Questions, with negative-marking mock tests and interactive Recharts analytics.
6. **Live Official Notification Tracker & Application Tracker**: Tracks verified alerts from UPSC, SSC, IBPS, RRB, TNPSC, and NSP with source links, checklists, and renewal reminders.
7. **Admin Console**: Manage exams, eligibility rules, scholarships, question banks, AI content review queue, verified notifications, and audit logs.

## Architecture & Folder Structure

- `server.ts` — Express + Vite full-stack entry point
- `backend/`
  - `config/db.ts` — Mongoose MongoDB connection manager
  - `models/schemas.ts` — All 24 MongoDB Mongoose schemas with references, indexes, and timestamps
  - `services/` — `geminiService.ts`, `eligibilityService.ts`, `examService.ts`, `scholarshipService.ts`, `studyPlanService.ts`, `quizService.ts`, `notificationService.ts`
  - `controllers/` — `authController.ts`, `profileController.ts`, `opportunityController.ts`, `learningController.ts`, `adminController.ts`
  - `middleware/` — `auth.ts`, `rateLimit.ts`, `upload.ts`
  - `routes/api.ts` — Complete REST API routes (`/api/*`)
  - `seed/seedData.ts` — Verified Indian exams, scholarships, syllabus topics, PYQs, mock tests, and official notifications
- `src/` — React + Tailwind CSS frontend covering all 28 pages (`Landing`, `Register`, `Login`, `Onboarding`, `Dashboard`, `Profile`, `ExamFinder`, `ExamDetails`, `ExamCompare`, `ScholarshipFinder`, `ScholarshipDetails`, `ScholarshipCompare`, `Documents`, `StudyPlanner`, `DailyLearning`, `DailyQuiz`, `QuizResults`, `PYQs`, `MockTests`, `Analytics`, `RevisionCalendar`, `Notifications`, `ApplicationTracker`, and 5 `Admin` pages)

## MongoDB Collections (Inspectable in MongoDB Compass)

`users`, `student_profiles`, `exams`, `exam_notifications`, `exam_eligibility_rules`, `scholarships`, `scholarship_eligibility_rules`, `documents`, `eligibility_assessments`, `saved_opportunities`, `applications`, `study_plans`, `study_sessions`, `subjects`, `syllabus_topics`, `study_materials`, `question_bank`, `quiz_attempts`, `quiz_results`, `topic_mastery`, `revision_schedule`, `mock_tests`, `notifications`, `admin_audit_logs`.

## Localhost Execution (Windows + MongoDB Compass)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` from `.env.example`:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/schemesense_ai
   JWT_SECRET=replace_with_a_long_random_secret_string
   GEMINI_API_KEY=your_google_gemini_api_key
   ```
3. Start MongoDB locally and connect **MongoDB Compass** to `mongodb://127.0.0.1:27017/schemesense_ai`.
4. Run the full-stack server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000` in your browser.
   - **Demo Student**: Click *"Sign In with Demo Student (Arjun Sharma)"* on `/login`, or register a new student account.
   - **Admin Portal**: Open the *Admin Portal* tab on `/login` and claim the initial admin credential on first run (or configure `ADMIN_PASSCODE` in `.env`).
