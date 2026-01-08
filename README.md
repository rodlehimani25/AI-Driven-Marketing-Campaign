# Agentic Marketing Campaign Analytics Platform

An AI-driven co-pilot for digital marketing that moves beyond static dashboards to autonomous optimization.

## Features
- **Agentic AI**: Backend agents (Stubbed) for data analysis and strategy recommendation.
- **Real-time Dashboard**: Monitor revenue, conversions, and ROI.
- **Campaign Management**: Launch, pause, and track multi-channel campaigns.
- **AI Assistant**: Wizard-style campaign creation and actionable insights with voice integration.
- **Voice Integration**: Multi-language voice input/output with 18+ supported languages including regional Indian languages.
- **Premium UI**: Glassmorphism design with responsive layouts.

## Tech Stack
- **Frontend**: React, Vite, Tailwind CSS, Recharts, Lucide React.   
- **Backend**: Python, FastAPI (Mocked for Demo).

## Getting Started

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)

### running the Frontend
1. Navigate to `frontend/`:
   cd frontend
   
2. Install dependencies:
   npm install
   
3. Set up environment variables:
   cp .env.example .env
   
4. Start the development server:
   npm run dev
   
5. Open [http://localhost:5173](http://localhost:5173).

### Running the Backend
1. Navigate to `backend/`:
   cd backend
   
2. Install dependencies:
   pip install -r requirements.txt
   
3. Start the server:
   uvicorn main:app --reload
   
4. API docs available at [http://localhost:8000/docs](http://localhost:8000/docs).


## Voice Integration Features

### Supported Languages
The AI Assistant now supports voice input and output in 18+ languages:
- **English** (US)
- **Hindi** (हिंदी)
- **Spanish** (Español)
- **French** (Français)
- **German** (Deutsch)
- **Japanese** (日本語)
- **Korean** (한국어)
- **Chinese** (中文)
- **Portuguese** (Português)
- **Russian** (Русский)
- **Arabic** (العربية)
- **Regional Indian Languages**: Tamil, Telugu, Bengali, Gujarati, Marathi, Kannada, Malayalam, Punjabi

### Voice Features
- **Voice Input**: Ask questions using voice in your preferred language
- **Voice Output**: AI responds with speech in the selected language
- **Auto-Speak**: Automatically speak AI responses (can be toggled)
- **Language Switching**: Easy language selection with visual flags
- **Keyboard Shortcuts**: 
  - `Ctrl+Shift+V`: Start/stop voice input
  - `Esc`: Stop AI speech
- **Voice Settings**: Configure auto-speak and voice preferences
- **Real-time Feedback**: Visual indicators for listening and speaking states

### How to Use Voice Features
1. Click the language button (🌐) in the AI Assistant header
2. Select your preferred language from the dropdown
3. Use the microphone button or `Ctrl+Shift+V` to start voice input
4. Toggle auto-speak in the language settings for automatic AI responses
5. Use the speaker button to replay the last AI response

## Deep Analytics
**Initiate Deep Analytics** - Advanced AI-powered analysis engine that performs comprehensive campaign performance evaluation, predictive modeling, and automated optimization recommendations across all marketing channels in real-time.




# Site is live on
http://54.205.54.158:8085/
