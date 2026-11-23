# QUILL-AI

> **Words captured. Intelligence applied. Stories created.**

QUILL AI is an AI-powered voice-to-writing platform that turns spoken words into useful, editable documents. It is designed to capture conversations, lectures, meetings, and creative ideas, then help transform transcripts into structured, context-aware writing.

## Project vision

QUILL AI brings voice capture, transcription, and specialized AI writing workflows into one workspace. Transcription is the starting point—not the final output.

## Planned modes

| Mode | Purpose |
| --- | --- |
| **Rita** | Interview transcription, speaker-labelled conversations, and interview-based writing |
| **Hermione** | Lecture notes, study summaries, definitions, and revision material |
| **Lockhart** | Creative writing, stories, blogs, and essays from spoken ideas |
| **Arthur** | Meeting minutes, decisions, and action items |
| **McGonagall** | Editing, grammar correction, and tone refinement |
| **Dumbledore** | Searching and connecting information across saved sessions |

These are specialized workflows powered by one shared QUILL Core.

## Planned technology stack

- **Frontend:** Next.js, TypeScript, and Tailwind CSS
- **Backend:** Python and FastAPI
- **AI:** Gemini API
- **Speech-to-text:** Whisper-based transcription
- **Database:** PostgreSQL with SQLAlchemy
- **Real-time communication:** WebSockets

Technology choices may evolve during implementation.

## Planned MVP

- Central dashboard for accessing writing modes
- Audio recording and audio-file upload
- Speech-to-text transcription
- Transcript review and editing
- AI-assisted document generation
- Saving transcripts and generated documents
- PDF export

Advanced speaker diarization and desktop/mobile packaging are planned for later stages.

## Development roadmap

1. **Foundation** — repository, application structure, and initial UI
2. **Recording engine** — microphone access and audio capture
3. **Live transcription** — progressive speech-to-text and timestamps
4. **AI intelligence** — specialized writing workflows
5. **Data and archive** — persistence, authentication, and search
6. **Advanced intelligence** — speaker separation and meeting insights
7. **Testing and deployment** — quality, privacy, and release preparation
8. **Cross-platform expansion** — PWA and desktop exploration

## Privacy and responsible use

- Recording should always be visible to the user.
- Obtain consent before recording other participants.
- Keep API keys and secrets on the backend; never commit them.
- Give users control over stored recordings and transcripts.
- Preserve original transcripts when generating edited documents.
- Do not fabricate quotations or present paraphrases as exact quotes.

## Project status

**Early development — Week 1: Foundation.**

Features and architecture described above are planned and may not yet be implemented.

## Note on character-inspired mode names

The mode names are working names inspired by fictional characters. QUILL AI is an independent project and is not affiliated with or endorsed by the creators or rights holders of those characters or franchises. Rebranding or appropriate licensing may be required before public or commercial release.
