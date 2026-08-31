# INTERVET

### AI-Powered Interview Practice & Video Analysis Platform

INTERVET is an AI-powered interview preparation platform designed to make interview practice more realistic, interactive, and useful.

Instead of practicing with a simple text chatbot, INTERVET provides an interactive interview experience with AI interviewer characters, live camera-based attention signals, voice interaction, conversational feedback, and a generated interview report.

INTERVET also provides a separate uploaded-video analysis system that analyzes recorded interview videos for posture, eye contact, body language, facial expression, head movement, hand gestures, and other performance signals.

---

## Features

### AI Interview Practice

- AI-powered interactive interview session
- Human-like interviewer characters
- Male and female interviewer options
- Conversational question-and-answer experience
- AI-generated interview questions
- Voice-based interaction
- Text input support
- AI interviewer voice responses
- Dynamic interviewer responses based on the conversation

### Interview Flow

The interview experience follows a structured flow:

```text
Start
  ↓
5 Setup Questions
  ↓
Review
  ↓
Select Interviewer
  ↓
Interview Starts
  ↓
Initial Face Detection
  ↓
Attention / Eye Contact Monitoring
  ↓
1-Minute Interview
  ↓
Final AI Message
  ↓
View Interview Report

The interview session is designed to run for approximately one minute.

Live Interview Monitoring

During the live interview, INTERVET uses the user's camera to detect basic visual attention signals.

Face Detection

INTERVET checks whether the user's face is visible during the interview.

If the face is not detected for the configured period, the application provides an attention warning.

Attention / Looking-Away Detection

INTERVET also monitors visual attention during the interview.

If the user appears to look away for the configured period, an attention warning can be displayed.

The live interview camera is used for real-time detection and interaction. The interview session itself is not recorded as a video for generating the interview report.

Interview Report

After the one-minute interview finishes:

Interview Complete
      ↓
Final AI Message
      ↓
View Interview Report

The report is generated from the interview conversation and available interview signals.

The report includes information such as:

Overall performance
Confidence
Body Language
Posture
Eye Contact
Facial Expression
Communication
Strengths
Areas for improvement
Key observations
Final takeaway
Uploaded Video Analysis

INTERVET contains a separate video-analysis workflow.

Users can upload an interview video and run the video-analysis pipeline.

Supported video analysis can include:

Posture
Body language
Eye contact
Facial expression
Head movement
Hand gestures
Confidence signals
Communication signals
Repeated behavioral patterns

The uploaded-video analysis system is separate from the live one-minute interview experience.

Moments That Need Attention

The video-analysis report can surface important moments from the uploaded video.

For example:

Moments that need attention

Moment 01
    ↓
Evidence Frame
    ↓
What happened
    ↓
Why it matters
    ↓
How to improve
    ↓
Expected posture / body language

When evidence frames are returned by the analysis backend, INTERVET displays the relevant visual evidence together with practical guidance.

If the backend does not return individual evidence frames, the application gracefully displays:

No specific frame observations returned

This means the backend completed the analysis but did not return individual evidence moments.

Video Performance Signals

The uploaded-video report can display backend-generated performance signals such as:

Confidence
Body Language
Posture
Eye Contact
Facial Expression
Communication
Head Movement
Hand Gestures

These values are taken from the video-analysis backend rather than being fixed frontend percentages.

Key Patterns

The video-analysis report can also identify repeated patterns found throughout the uploaded video.

Each returned issue can contain:

Issue title
Severity
Description
Recommendation

Example:

Key Patterns

Repeated signals found in the video

Issue
  ↓
Severity
  ↓
Description
  ↓
Recommendation
Technology Stack
Frontend
Next.js
React
TypeScript
Tailwind CSS
AI
AI-powered conversational interview generation
AI-generated interviewer responses
Speech / voice interaction
AI-powered interview report generation
3D / Visual Experience
Interactive interviewer characters
Browser-based camera interaction
Real-time visual attention detection
Backend
FastAPI
Uvicorn
Python
Video Analysis
Backend video processing
Frame-based analysis
Visual evidence extraction
Behavioral signal analysis
Project Architecture

The project consists of a frontend application and a backend service.

                    INTERVET
                       |
          +------------+------------+
          |                         |
       Frontend                  Backend
          |                         |
      Next.js                   FastAPI
          |                         |
          |              +----------+----------+
          |              |                     |
          |          AI / Interview       Video Analysis
          |              |                     |
          |              |              Frame Analysis
          |              |                     |
          +--------------+---------------------+
                         |
                     Reports
Project Structure

A typical project structure looks like:

intervet/
│
├── app/
│   ├── api/
│   │   └── ...
│   │
│   ├── page.tsx
│   ├── layout.tsx
│   └── globals.css
│
├── public/
│   ├── characters/
│   │   ├── male.png
│   │   └── female.png
│   │
│   └── ...
│
├── backend/
│   ├── app.py
│   ├── ...
│   └── requirements.txt
│
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
├── .gitignore
└── README.md

The exact structure may vary depending on the current project configuration.

Prerequisites

Before running INTERVET locally, install:

Node.js
npm
Python
pip
Git

Recommended modern versions of Node.js and Python should be used according to the dependencies in the project.

Installation
1. Clone the Repository
git clone YOUR_REPOSITORY_URL

Move into the project:

cd intervet
2. Install Frontend Dependencies
npm install
3. Install Backend Dependencies

Open a terminal in the backend directory:

cd backend

Create a virtual environment if required:

Windows
python -m venv venv

Activate it:

venv\Scripts\activate

Install dependencies:

pip install -r requirements.txt
Running INTERVET Locally

INTERVET requires the frontend and backend to run separately.

Terminal 1 — Backend

From the backend directory:

uvicorn app:app --reload

The backend will normally be available at:

http://127.0.0.1:8000

FastAPI documentation:

http://127.0.0.1:8000/docs
Terminal 2 — Frontend

From the main project directory:

npm run dev

The Next.js application will normally be available at:

http://localhost:3000
Environment Variables

Sensitive credentials must not be committed to GitHub.

Create a local environment file:

.env.local

Example:

AI_API_KEY=your_api_key
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000

Use the actual environment variable names required by the current application.

Security

Never commit secrets to the repository.

Do NOT upload:

.env
.env.local
.env.production

API keys, database credentials, tokens, passwords, and private credentials should always be stored using environment variables.

For production deployment, configure environment variables through the hosting platform.

Browser Permissions

The live interview experience requires browser access to:

Camera
Microphone

When the browser asks for permission:

Camera → Allow
Microphone → Allow

INTERVET uses these permissions for the live interview experience and real-time interaction.

Camera & Microphone

The live interview uses the browser's media APIs for real-time interaction.

The live interview flow is:

Browser Camera
      ↓
Real-Time Face / Attention Detection
      ↓
Interview Interaction
      ↓
Conversation
      ↓
AI Report

The live interview is not treated as a recorded video session for report generation.

Video Analysis Flow

Uploaded-video analysis follows a different pipeline:

Upload Video
      ↓
Backend
      ↓
Extract / Analyze Frames
      ↓
Behavioral Analysis
      ↓
Evidence Frames
      ↓
Performance Signals
      ↓
Key Patterns
      ↓
Video Analysis Report

This workflow is independent from the live one-minute interview.

Deployment

INTERVET can be deployed as a web application so users do not need the project installed on their laptops.

Recommended deployment architecture:

                  GitHub
                     |
                     ↓
                  Vercel
                     |
              Next.js Frontend
                     |
          +----------+----------+
          |                     |
          ↓                     ↓
     Interview APIs       Backend Service
                                |
                       +--------+--------+
                       |                 |
                       ↓                 ↓
                  AI Services      Video Analysis

The frontend can be deployed using Vercel.

The Python/FastAPI backend should be deployed on a server/container platform capable of running the required video-analysis workloads.

Production Environment Variables

When deploying to production, configure the required environment variables in the hosting platform.

Do not hard-code API keys inside:

page.tsx
route.ts
backend source files

Production configuration should use environment variables.

GitHub Workflow

Recommended development workflow:

Local Development
      ↓
Test Application
      ↓
Git Commit
      ↓
GitHub
      ↓
Vercel Deployment
      ↓
Production

Example:

git add .
git commit -m "Update INTERVET"
git push

If Vercel is connected to the GitHub repository, new commits can automatically trigger a new deployment.

Important Files
Frontend
app/page.tsx

Main INTERVET interface and application flow.

API Routes
app/api/

Application API endpoints used by the frontend.

Public Assets
public/

Contains public assets such as interviewer character images and other UI resources.

Backend
backend/

Contains the FastAPI / Python backend and video-analysis functionality.

Important Separation

INTERVET has two major experiences.

1. Live AI Interview
5 Questions
   ↓
Review
   ↓
Interviewer Selection
   ↓
Face Detection
   ↓
Attention Detection
   ↓
1-Minute Interview
   ↓
Final AI Message
   ↓
Interview Report
2. Uploaded Video Analysis
Upload Video
   ↓
Video Processing
   ↓
Frame Analysis
   ↓
Moments That Need Attention
   ↓
Performance Signals
   ↓
Key Patterns
   ↓
Detailed Video Report

These workflows should remain logically independent.

Error Handling

INTERVET is designed to handle situations such as:

Camera permission denied
Microphone permission denied
Face not detected
User looking away
AI request failure
Backend unavailable
Video analysis failure
Missing evidence frames
Invalid video upload
Network errors

The application should provide a user-friendly error state instead of crashing.

Development

Start the frontend:

npm run dev

Start the backend:

uvicorn app:app --reload

Build the frontend:

npm run build

Start the production frontend:

npm start
Production Checklist

Before making the application publicly available:

 Frontend builds successfully
 Backend starts successfully
 AI APIs work
 Environment variables are configured
 No API keys are committed to GitHub
 Camera permission works
 Microphone permission works
 Five-question setup works
 Review screen works
 Interviewer selection works
 7-second face detection behavior works
 Attention detection works
 One-minute interview works
 Final AI message works
 View Interview Report works
 Uploaded video analysis works
 Evidence frames work when returned by backend
 "Moments that need attention" works
 Performance signals work
 Key patterns work
 Production backend URL is configured
 HTTPS is enabled
 Production environment variables are configured
Vision

INTERVET aims to make interview preparation more realistic and useful by combining:

Artificial Intelligence
        +
Real-Time Interaction
        +
Human-Like Interview Experience
        +
Visual Attention Signals
        +
Conversation Analysis
        +
Video Analysis
        +
Personalized Feedback

The goal is to help users understand not only what they answer, but also how they present themselves during an interview.

License

This project is currently intended for development, demonstration, and hackathon/project purposes.

Add an appropriate open-source license here if the project is later released under one.

Author
INTERVET

AI-Powered Interview Practice & Analysis Platform

Built with:

Next.js
React
TypeScript
Tailwind CSS
FastAPI
Python
AI Services