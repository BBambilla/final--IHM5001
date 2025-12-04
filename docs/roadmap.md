# Product Roadmap

## ✅ Phase 1: MVP (Current Status)
*   **Core Simulations**:
    *   Mission 1: Leiper's Model Map (Click-to-cycle) & Persona Chat.
    *   Mission 2: Boardroom Debate with Evidence Cards & Emoji-enhanced CEO responses.
    *   Mission 3: Trend Selector & JSON-based Pitch Evaluation.
*   **Assessment Features**:
    *   Drafting text areas for all missions.
    *   AI-driven formative feedback based on a rubric CSV.
    *   **Mandatory Feedback Survey**: Integrated survey module that must be completed to unlock the final report.
    *   Print-to-PDF Summary Report (includes student drafts, AI feedback, and survey results).
*   **UX/UI**:
    *   Implementation of the "Arden" vibrant color palette.
    *   Theory Refresher modals for academic scaffolding.

## 🚧 Phase 2: User Experience Enhancements
*   **Map Interaction**: Upgrade Mission 1 from "click-to-label" to a true **Drag-and-Drop** interface using a library like `dnd-kit`.
*   **Rich Text Editor**: Allow students to format their drafts (bold, bullet points) within the tool.
*   **Visual Progress**: Add a progress bar or "Mission Control" dashboard to visualize completion status more clearly.
*   **Accessibility**: Ensure full keyboard navigation and screen reader support for the map and chat interfaces.

## 🔭 Phase 3: Instructor & Data Features
*   **Persistence**: Implement `localStorage` or a backend database (Firebase/Supabase) to save student progress if they refresh the page.
*   **Instructor Dashboard**:
    *   View class-wide performance on the "Feasibility vs. Innovation" matrix.
    *   Analyze common bottlenecks identified in Mission 1.
*   **Custom Rubrics**: Allow instructors to upload their own CSV rubrics to customize the feedback logic.

## 🎮 Phase 4: Gamification
*   **Badges**: Award badges for specific achievements (e.g., "Negotiator" for winning the CEO debate using only 1 evidence card).
*   **Leaderboard**: Optional leaderboard for the highest "Innovation Scores" in Mission 3.
*   **Branching Narratives**: Make the outcome of Mission 2 affect the budget available in Mission 3.
