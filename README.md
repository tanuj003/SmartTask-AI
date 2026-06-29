# SmartTask AI

SmartTask AI is a full-stack productivity web application that leverages the power of Google's Gemini AI to help you manage your tasks, prioritize your workflow, and stay on top of your schedule. 

## Features

- **Secure Login**: Access your productivity dashboard securely. (Demo mode enabled)
- **Task Management**: Create, edit, delete, and manage tasks with ease.
- **AI Task Prioritization**: Use Gemini 3.5 Flash to automatically prioritize your tasks based on urgency and importance.
- **AI Productivity Chatbot**: Get advice, organization tips, and motivation directly from your personal AI assistant.
- **AI Schedule Generator**: Automatically generate a daily schedule that intelligently blocks out time for your tasks.
- **Dashboard Analytics**: Get visual insights into your productivity, completed tasks, and priority distribution.
- **Voice-to-Task Input**: Quickly add tasks using your voice via the Web Speech API.
- **Dark/Light Mode**: Seamlessly switch between dark and light themes for optimal viewing.

## Tech Stack

- **Frontend**: React 19, Tailwind CSS v4, Recharts, Lucide Icons, Vite
- **Backend**: Node.js, Express
- **AI Integration**: `@google/genai` (Gemini 3.5 Flash)

## Getting Started

1. Set your Gemini API key in the `.env` file (or via the UI in AI Studio):
   ```env
   GEMINI_API_KEY="your_api_key_here"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```

## Deployment

This application is deployment-ready for Google Cloud Run. The build script uses `esbuild` to bundle the Express server and Vite to bundle the React frontend, serving everything statically via the Express server in production.

Simply deploy to Cloud Run using the standard buildpack or Dockerfile workflow.
