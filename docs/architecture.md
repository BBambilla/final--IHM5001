# Architecture Overview

## 1. System Design
The application is a **Single Page Application (SPA)** built with React. It avoids heavy build steps by using ES Modules, making it lightweight and easy to deploy or prototype.

### Core Components
*   **`index.html`**: The entry point. It injects the Tailwind CSS script with the custom "Arden" theme configuration and loads the React application.
*   **`index.tsx`**: Contains the entire application logic (for this MVP phase).
*   **`AppContext`**: A Global Store using React Context API to manage the simulation state across different views.

## 2. State Management (`AppState`)
The application state is monolithic and accessible via `useContext`.

```typescript
interface AppState {
  currentView: 'intro' | 'mission1' | 'mission2' | 'mission3' | 'summary';
  mission1: {
    mapLabels: Record<string, string>; // State of Leiper's map
    chatHistory: Array;                // Chat with "Londoner"
    draft: string;                     // Student's written answer
    feedback: string;                  // AI feedback
  };
  mission2: {
    // ... similar structure for Boardroom debate
    evidenceUsed: string[];            // Tracking which clues were used
  };
  mission3: {
    // ... Innovation pitch data
    evaluation: { innovationScore: number, feasibilityScore: number, analysis: string };
  };
  survey: {
    answers: Record<string, string>;   // User survey responses
    isSubmitted: boolean;              // Logic flag to unlock report download
  };
}
```

## 3. AI Service Layer (`AIService` Class)
A dedicated class handles all interactions with the Google Gemini API.

### Key Methods
1.  **`getPersonaResponse`**:
    *   **Purpose**: Simulates characters (CEO, Tourist).
    *   **Mechanism**: Uses `chat.sendMessage` with a specific `systemInstruction` to define the persona's personality (e.g., "obsessed with cost-cutting").
2.  **`getFeedback`**:
    *   **Purpose**: Provides formative assessment.
    *   **Mechanism**: Sends the student's draft + the specific Grading Rubric (LOs) to the model and requests 3 bullet points of constructive feedback.
3.  **`evaluatePitch`**:
    *   **Purpose**: Scores the Mission 3 proposal.
    *   **Mechanism**: Uses `responseSchema` to force the AI to return a structured JSON object containing numerical scores (0-100) for Innovation and Feasibility.

## 4. UI/UX Strategy
*   **Modals**:
    *   **`TheoryModal`**: "Just-in-Time" learning allowing students to check academic concepts without leaving the simulation flow.
    *   **`SurveyModal`**: A mandatory full-screen overlay that captures feedback before the user can access the final print/PDF function.
*   **Optimistic UI**: Chat interfaces update immediately with the user's message while waiting for the AI response to ensure fluidity.
*   **Visual Feedback**: The interface uses the Arden palette (Navy/Teal/Yellow) to guide attention (e.g., Teal for actions, Yellow for critical simulation results).
