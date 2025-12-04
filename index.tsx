import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  Map, Users, Briefcase, TrendingUp, ChevronRight, CheckCircle, 
  AlertCircle, MessageSquare, Save, RotateCcw, Send, BookOpen, 
  BarChart3, ShieldCheck, Zap, HelpCircle, Lightbulb, X, ClipboardCheck
} from 'lucide-react';

// --- DATA & CONSTANTS ---

const RUBRIC_CSV = `Criterion,90-100%,80-89%,70-79%,60-69%,50-59%,40-49%,30-39%,20-29%,0-19%
Marking criterion 1 (LO 1) Apply the main hospitality and tourism concepts...,Demonstrates exceptional knowledge...,Demonstrates outstanding knowledge...,Demonstrates excellent knowledge...,Demonstrates very good knowledge...,Demonstrates good knowledge...,Demonstrates satisfactory knowledge...,Demonstrates limited knowledge...,Demonstrates inadequate knowledge...,Demonstrates irrelevant knowledge...
Marking criterion 2 (LO2) Analyse the influence of a range of intermediaries...,Indicates exceptional knowledge...,Indicates outstanding knowledge...,Indicates excellent knowledge...,Indicates comprehensive knowledge...,Indicates good knowledge...,Indicates satisfactory knowledge...,Indicates limited knowledge...,Indicates inadequate and unsatisfactory knowledge...,Indicates irrelevant and incoherent knowledge...
Marking criterion 3 (LO3) Examine the effect of key trends...,Demonstrates exceptional examination...,Demonstrate sophisticated examination...,Demonstrates excellent systematic examination...,Demonstrates comprehensive thorough...,Demonstrates good and sound examination...,Demonstrates adequate and satisfactory...,Demonstrates limited and weak...,Demonstrates inadequate and unsatisfactory...,Demonstrates irrelevant and incoherent...
Marking Criterion 4 (LO4) Develop innovative responses...,Demonstrate superlative innovation...,Demonstrates sophisticated innovation...,Demonstrates excellent and advanced innovation...,Demonstrates very good and convincing innovation...,Demonstrates good and sound innovation...,Demonstrates adequate but basic innovation...,Demonstrates weak and limited innovation...,Demonstrates minimal or negligible innovation...,Demonstrates irrelevant or absent innovation...`;

const TRENDS = [
  { id: 'eco', title: 'Eco-Luxury', desc: 'Sustainable, low-impact high-end experiences.' },
  { id: 'nomad', title: 'Digital Nomads', desc: 'Remote work facilities combined with leisure.' },
  { id: 'wellness', title: 'Holistic Wellness', desc: 'Mental and physical health retreats.' },
  { id: 'local', title: 'Hyper-Local', desc: 'Authentic community engagement and sourcing.' },
  { id: 'tech', title: 'Contactless Tech', desc: 'Seamless, AI-driven guest experiences.' },
  { id: 'multi', title: 'Multi-Gen Travel', desc: 'Activities catering to whole families (kids to grandparents).' },
];

const MCKINSEY_EVIDENCE_CARDS = [
  { id: 'efficiency', title: 'Card A: Efficiency Stats', text: "Data shows AI chatbots handle 80% of queries instantly, but have a 40% drop-off rate for complex bookings." },
  { id: 'empathy', title: 'Card B: The Human Touch', text: "Luxury travelers spend 3x more when guided by a human storyteller who explains the history." },
  { id: 'trust', title: 'Card C: Demographics', text: "Our core demographic (50+) trusts human voices over screens for transactions over $1,000." }
];

const SURVEY_DATA = [
  {
    category: "General Experience",
    questions: [
      { id: "q1", text: "How would you rate your overall experience using the Heritage Haven app?", type: "choice", options: ["Excellent", "Good", "Neutral", "Poor"] },
      { id: "q2", text: "How easy was it to navigate the app and complete tasks?", type: "choice", options: ["Very easy", "Somewhat easy", "Neutral", "Difficult"] }
    ]
  },
  {
    category: "Mission 1: The Diagnostic",
    questions: [
      { id: "q3", text: "Did you find the diagnostic task (identifying the \"bottleneck\") helpful in understanding tourism concepts?", type: "choice", options: ["Very helpful", "Somewhat helpful", "Not helpful", "Not sure"] },
      { id: "q4", text: "How useful was the feedback you received after completing Mission 1?", type: "choice", options: ["Very useful", "Somewhat useful", "Not useful", "I didn’t receive feedback"] }
    ]
  },
  {
    category: "Mission 2: The Distribution Debate",
    questions: [
      { id: "q5", text: "How effective were the evidence cards in helping you argue your point in Mission 2?", type: "choice", options: ["Very effective", "Somewhat effective", "Not effective", "I didn’t use the evidence cards"] },
      { id: "q6", text: "Did you feel that the boardroom chat with the CEO improved your understanding of intermediaries in the tourism industry?", type: "choice", options: ["Yes, definitely", "Somewhat", "Not really", "Not at all"] }
    ]
  },
  {
    category: "Mission 3: The Innovation Pitch",
    questions: [
      { id: "q7", text: "How engaging did you find the task of selecting trends and proposing an innovation strategy in Mission 3?", type: "choice", options: ["Very engaging", "Somewhat engaging", "Neutral", "Not engaging"] },
      { id: "q8", text: "How clear was the evaluation of your innovation pitch (Innovation & Feasibility scores)?", type: "choice", options: ["Very clear", "Somewhat clear", "Not clear at all", "I didn’t receive an evaluation"] }
    ]
  },
  {
    category: "Learning Outcomes",
    questions: [
      { id: "q9", text: "Do you feel that the app helped you improve your understanding of hospitality and tourism concepts?", type: "choice", options: ["Yes, definitely", "Somewhat", "Not really", "Not at all"] },
      { id: "q10", text: "How confident are you in applying what you learned in the simulation to real-world situations?", type: "choice", options: ["Very confident", "Somewhat confident", "Not confident", "Not sure"] }
    ]
  },
  {
    category: "Overall Experience",
    questions: [
      { id: "q11", text: "What was the most enjoyable part of using the app?", type: "text" },
      { id: "q12", text: "What could be improved to make the app more effective for learning?", type: "text" }
    ]
  }
];

// --- AI SERVICE ---

class AIService {
  private client: GoogleGenAI;

  constructor() {
    this.client = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async getPersonaResponse(modelId: string, history: {role: string, parts: {text: string}[]}[], message: string, systemInstruction: string) {
    try {
      const model = this.client.chats.create({
        model: modelId,
        config: { systemInstruction },
        history: history
      });
      
      const response = await model.sendMessage({ message });
      return response.text;
    } catch (error) {
      console.error("AI Error", error);
      return "Connection error. The simulation is momentarily paused.";
    }
  }

  async getFeedback(text: string, loCriteria: string) {
    try {
      const prompt = `
        You are an academic tutor providing formative feedback. 
        Analyze the following student draft based on the Rubric provided below.
        
        RUBRIC CSV:
        ${RUBRIC_CSV}
        
        FOCUS CRITERIA: ${loCriteria}
        
        STUDENT DRAFT: "${text}"
        
        INSTRUCTIONS:
        1. DO NOT give a grade (e.g. 70%).
        2. Provide 3 bullet points of constructive feedback on how to improve to the next level of the rubric.
        3. Be encouraging but rigorous.
      `;

      const response = await this.client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });
      return response.text;
    } catch (error) {
      return "Unable to generate feedback at this time.";
    }
  }

  async evaluatePitch(trends: string[], solution: string) {
    try {
      const prompt = `
        Evaluate this hospitality business solution based on the selected trends.
        Selected Trends: ${trends.join(', ')}
        Proposed Solution: ${solution}
        
        Assess on two axes: 
        1. Innovation (0-100): How creative is it?
        2. Feasibility (0-100): Can a struggling resort actually afford/do this?
        
        Provide a short 2-sentence analysis.
      `;

      const response = await this.client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              innovationScore: { type: Type.INTEGER },
              feasibilityScore: { type: Type.INTEGER },
              analysis: { type: Type.STRING }
            }
          }
        }
      });
      
      return JSON.parse(response.text);
    } catch (error) {
      console.error(error);
      return { innovationScore: 0, feasibilityScore: 0, analysis: "Error evaluating pitch." };
    }
  }
}

const aiService = new AIService();

// --- STATE MANAGEMENT ---

interface AppState {
  currentView: 'intro' | 'mission1' | 'mission2' | 'mission3' | 'summary';
  mission1: {
    mapLabels: { [key: string]: string }; // regionId -> label
    chatHistory: { role: 'user' | 'model', text: string }[];
    draft: string;
    feedback: string;
    isComplete: boolean;
  };
  mission2: {
    chatHistory: { role: 'user' | 'model', text: string }[];
    draft: string;
    feedback: string;
    evidenceUsed: string[];
    isComplete: boolean;
  };
  mission3: {
    selectedTrends: string[];
    solution: string;
    evaluation: { innovationScore: number, feasibilityScore: number, analysis: string } | null;
    isComplete: boolean;
  };
  survey: {
    answers: Record<string, string>;
    isSubmitted: boolean;
  };
}

const initialState: AppState = {
  currentView: 'intro',
  mission1: { mapLabels: {}, chatHistory: [], draft: '', feedback: '', isComplete: false },
  mission2: { chatHistory: [], draft: '', feedback: '', evidenceUsed: [], isComplete: false },
  mission3: { selectedTrends: [], solution: '', evaluation: null, isComplete: false },
  survey: { answers: {}, isSubmitted: false }
};

const AppContext = createContext<{
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}>({ state: initialState, setState: () => {} });

// --- COMPONENTS ---

const TheoryModal = ({ title, children, color = "teal" }: { title: string, children?: React.ReactNode, color?: "teal" | "navy" | "yellow" }) => {
  const [isOpen, setIsOpen] = useState(false);

  const colorClasses = {
      teal: "text-ardenTeal hover:text-teal-600 decoration-teal-200",
      navy: "text-ardenNavy hover:text-blue-900 decoration-blue-200",
      yellow: "text-yellow-600 hover:text-yellow-700 decoration-yellow-200"
  };

  const iconColors = {
      teal: "text-ardenTeal",
      navy: "text-ardenNavy",
      yellow: "text-ardenYellow"
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className={`mt-1 text-xs font-bold flex items-center gap-1 transition-colors underline underline-offset-2 ${colorClasses[color]}`}
      >
        <BookOpen size={14} /> Theory Refresher: {title}
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-200">
              <div className="bg-ardenBlueGrey p-4 border-b border-slate-100 flex justify-between items-center">
                 <h3 className="font-bold text-ardenNavy flex items-center gap-2">
                    <BookOpen size={18} className={iconColors[color]}/> Theory Guide
                 </h3>
                 <button onClick={() => setIsOpen(false)} className="text-ardenGrey hover:text-ardenNavy transition-colors">
                    <X size={20} />
                 </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[70vh] text-sm text-ardenGrey space-y-4 leading-relaxed">
                 {children}
              </div>
              <div className="p-4 bg-ardenBlueGrey border-t border-slate-100 flex justify-end">
                 <button onClick={() => setIsOpen(false)} className="bg-ardenNavy text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-opacity-90 transition-colors">Close Guide</button>
              </div>
           </div>
        </div>
      )}
    </>
  );
};

const SurveyModal = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const { state, setState } = useContext(AppContext);
  const [localAnswers, setLocalAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    if(isOpen) setLocalAnswers(state.survey.answers);
  }, [isOpen, state.survey.answers]);

  const handleChange = (qId: string, value: string) => {
    setLocalAnswers(prev => ({ ...prev, [qId]: value }));
    setError('');
  };

  const handleSubmit = () => {
    // Check if all questions are answered
    let allAnswered = true;
    for (const section of SURVEY_DATA) {
      for (const q of section.questions) {
        if (!localAnswers[q.id] || localAnswers[q.id].trim() === '') {
          allAnswered = false;
        }
      }
    }

    if (!allAnswered) {
      setError('Please answer all questions before submitting.');
      return;
    }

    setState(prev => ({
      ...prev,
      survey: {
        answers: localAnswers,
        isSubmitted: true
      }
    }));
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full h-[90vh] flex flex-col animate-in fade-in zoom-in duration-200">
        <div className="bg-ardenNavy p-6 border-b border-white/10 flex justify-between items-center rounded-t-xl">
          <div>
            <h3 className="font-bold text-white text-xl flex items-center gap-2">
              <ClipboardCheck size={24} className="text-ardenTeal"/> Heritage Haven Feedback Survey
            </h3>
            <p className="text-ardenBlueGrey text-xs mt-1">Required to unlock your final report.</p>
          </div>
          <button onClick={onClose} className="text-white/50 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>
        
        <div className="p-8 overflow-y-auto flex-1 space-y-8 bg-ardenBlueGrey/30">
          {SURVEY_DATA.map((section, idx) => (
            <div key={idx} className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
              <h4 className="text-ardenNavy font-bold text-lg mb-4 border-b border-slate-100 pb-2">{section.category}</h4>
              <div className="space-y-6">
                {section.questions.map((q) => (
                  <div key={q.id}>
                    <label className="block text-sm font-medium text-ardenGrey mb-2">
                      {q.text} <span className="text-red-500">*</span>
                    </label>
                    {q.type === 'choice' && q.options ? (
                      <div className="space-y-2">
                        {q.options.map((opt) => (
                          <label key={opt} className="flex items-center gap-2 cursor-pointer group">
                            <input 
                              type="radio" 
                              name={q.id} 
                              value={opt}
                              checked={localAnswers[q.id] === opt}
                              onChange={() => handleChange(q.id, opt)}
                              className="w-4 h-4 text-ardenTeal focus:ring-ardenTeal border-slate-300"
                            />
                            <span className="text-sm text-ardenGrey group-hover:text-ardenNavy">{opt}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <textarea 
                        className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ardenTeal"
                        rows={3}
                        value={localAnswers[q.id] || ''}
                        onChange={(e) => handleChange(q.id, e.target.value)}
                        placeholder="Your answer..."
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-2 text-sm font-bold border border-red-100">
              <AlertCircle size={16}/> {error}
            </div>
          )}
        </div>

        <div className="p-6 bg-white border-t border-slate-100 rounded-b-xl flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-ardenGrey font-medium hover:text-ardenNavy transition-colors">Cancel</button>
          <button 
            onClick={handleSubmit} 
            className="bg-ardenNavy text-white px-6 py-2 rounded-lg font-bold hover:bg-opacity-90 transition-colors shadow-lg"
          >
            Submit Feedback
          </button>
        </div>
      </div>
    </div>
  );
};

const Navigation = () => {
  const { state, setState } = useContext(AppContext);
  
  const steps = [
    { id: 'intro', label: 'Briefing', icon: BookOpen },
    { id: 'mission1', label: 'Diagnostic', icon: Map },
    { id: 'mission2', label: 'Distribution', icon: Users },
    { id: 'mission3', label: 'Innovation', icon: TrendingUp },
    { id: 'summary', label: 'Report', icon: Briefcase },
  ];

  return (
    <div className="w-64 bg-ardenNavy text-white h-screen fixed left-0 top-0 flex flex-col shadow-xl z-10">
      <div className="p-6 border-b border-white/10">
        <h1 className="text-xl font-bold text-ardenTeal">Heritage Haven</h1>
        <p className="text-xs text-ardenBlueGrey mt-1">Consultancy Sim v1.0</p>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {steps.map((step) => {
          const isActive = state.currentView === step.id;
          const Icon = step.icon;
          
          // Check completion
          let isDone = false;
          if (step.id === 'mission1' && state.mission1.isComplete) isDone = true;
          if (step.id === 'mission2' && state.mission2.isComplete) isDone = true;
          if (step.id === 'mission3' && state.mission3.isComplete) isDone = true;

          return (
            <button
              key={step.id}
              onClick={() => setState(s => ({ ...s, currentView: step.id as any }))}
              className={`w-full flex items-center justify-between p-3 rounded-lg transition-all ${
                isActive 
                  ? 'bg-ardenTeal text-white shadow-lg' 
                  : 'text-ardenBlueGrey hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon size={18} />
                <span className="text-sm font-medium">{step.label}</span>
              </div>
              {isDone && <CheckCircle size={14} className="text-ardenYellow" />}
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/10">
        <div className="text-xs text-white/50 text-center">
          Powered by Gemini 2.5 Flash
        </div>
      </div>
    </div>
  );
};

const IntroView = () => {
  const { setState } = useContext(AppContext);
  return (
    <div className="max-w-4xl mx-auto pt-10">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-ardenNavy p-12 text-center text-white relative overflow-hidden">
          <div className="relative z-10">
            <h1 className="text-4xl font-bold mb-4">The Destination Revitaliser</h1>
            <p className="text-xl text-ardenBlueGrey max-w-2xl mx-auto">
              Welcome, Junior Consultant. Heritage Haven is losing money. 
              Your job is to interact with stakeholders, gather evidence, and propose a strategy.
              Your work here directly builds your assessment submission.
            </p>
          </div>
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-ardenTeal to-ardenNavy opacity-20"></div>
        </div>
        <div className="p-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 bg-ardenBlueGrey rounded-xl border border-white flex flex-col">
            <Map className="text-ardenTeal mb-4" size={32} />
            <h3 className="font-bold text-ardenNavy mb-2">1. The Diagnostic</h3>
            <p className="text-sm text-ardenGrey flex-1">
              <strong>Goal:</strong> Identify the "Bottleneck". 
              <br/><br/>
              Use Leiper's Model to figure out if the problem is where tourists live (Origin), how they get there (Transit), or the resort itself (Destination).
            </p>
          </div>
          <div className="p-6 bg-ardenBlueGrey rounded-xl border border-white flex flex-col">
            <Users className="text-ardenNavy mb-4" size={32} />
            <h3 className="font-bold text-ardenNavy mb-2">2. The Debate</h3>
            <p className="text-sm text-ardenGrey flex-1">
              <strong>Goal:</strong> Defend the role of intermediaries.
              <br/><br/>
              The CEO wants to fire humans and use AI. You must interview him and use "Evidence Cards" to prove why human storytelling adds value.
            </p>
          </div>
          <div className="p-6 bg-ardenBlueGrey rounded-xl border border-white flex flex-col">
            <TrendingUp className="text-ardenYellow mb-4" size={32} />
            <h3 className="font-bold text-ardenNavy mb-2">3. The Pitch</h3>
            <p className="text-sm text-ardenGrey flex-1">
              <strong>Goal:</strong> Innovate responsibly.
              <br/><br/>
              Select 2 global trends and create a concept that saves the resort without destroying its heritage.
            </p>
          </div>
        </div>
        <div className="p-8 bg-white flex justify-center border-t border-slate-100">
          <button 
            onClick={() => setState(s => ({ ...s, currentView: 'mission1' }))}
            className="bg-ardenTeal text-white px-8 py-3 rounded-full font-semibold hover:bg-teal-500 transition-colors flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all"
          >
            Start Your Consultancy <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

// --- MISSION 1: Leiper's Model ---

const Mission1 = () => {
  const { state, setState } = useContext(AppContext);
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  const correctLabels = {
    'origin': 'Traveller Generating Region',
    'transit': 'Transit Route',
    'destination': 'Destination Region'
  };

  const checkMap = () => {
    const s = state.mission1.mapLabels;
    if (s['origin'] === correctLabels['origin'] && 
        s['transit'] === correctLabels['transit'] && 
        s['destination'] === correctLabels['destination']) {
      return true;
    }
    return false;
  };

  const handleMapClick = (zone: string) => {
    const options = Object.values(correctLabels);
    const current = state.mission1.mapLabels[zone];
    const nextIndex = (options.indexOf(current) + 1) % options.length;
    // If not set, start at 0. If set, cycle.
    const next = current ? options[nextIndex] : options[0];
    
    setState(prev => ({
      ...prev,
      mission1: {
        ...prev.mission1,
        mapLabels: { ...prev.mission1.mapLabels, [zone]: next }
      }
    }));
  };

  const handleChat = async () => {
    if (!chatInput.trim()) return;
    setLoading(true);
    
    const newHistory = [...state.mission1.chatHistory, { role: 'user' as const, text: chatInput }];
    
    // Optimistic Update
    setState(s => ({ ...s, mission1: { ...s.mission1, chatHistory: newHistory } }));
    setChatInput('');

    const formattedHistory = newHistory.map(h => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.text }]
    }));

    const response = await aiService.getPersonaResponse(
      'gemini-2.5-flash',
      formattedHistory.slice(0, -1), // Exclude current message from history param as it's sent in message
      chatInput,
      "You are a stressed corporate lawyer from London (Traveller Generating Region). You have high disposable income but zero time. You want seamless travel. You are currently annoyed because the flight transfer to Heritage Haven was a nightmare (Transit Route issue). You love the resort (Destination) but getting there is too hard. Answer shortly and bluntly."
    );

    setState(s => ({
      ...s,
      mission1: {
        ...s.mission1,
        chatHistory: [...newHistory, { role: 'model', text: response }]
      }
    }));
    setLoading(false);
  };

  const getFeedback = async () => {
    if (state.mission1.draft.length < 10) return;
    setFeedbackLoading(true);
    const feedback = await aiService.getFeedback(state.mission1.draft, "Marking criterion 1 (LO 1) Apply the main hospitality and tourism concepts");
    setState(s => ({ ...s, mission1: { ...s.mission1, feedback, isComplete: true } }));
    setFeedbackLoading(false);
  };

  const mapCorrect = checkMap();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
           <h2 className="text-2xl font-bold text-ardenNavy">Mission 1: The Diagnostic</h2>
           <p className="text-ardenGrey text-sm">Objective: Apply Leiper's Tourism System to identify the root cause of low visitor numbers.</p>
           <TheoryModal title="Leiper's Tourism System (1979)" color="teal">
             <h4 className="font-bold text-ardenNavy mb-1">1. Traveller Generating Region (The Origin)</h4>
             <p className="mb-2">This is where the journey begins (the market). The key concept here is <strong>Push Factors</strong>—the internal motivations that drive a person to leave home (e.g., escaping stress, bad weather).</p>
             
             <h4 className="font-bold text-ardenNavy mb-1">2. Transit Route</h4>
             <p className="mb-2">The path taken to get there. This includes the transport method (flight, train) and any stopovers. A "Bottleneck" here means the destination is great, but getting there is too hard.</p>
             
             <h4 className="font-bold text-ardenNavy mb-1">3. Destination Region</h4>
             <p className="mb-2">The end goal. The key concept here is <strong>Pull Factors</strong>—the specific attractions that draw people in (e.g., beaches, history, events).</p>
           </TheoryModal>
        </div>
        <div className="bg-white text-ardenTeal border border-ardenTeal px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
          LO 1: Concepts
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: MAP & INTERACTION */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10"><Map size={100} className="text-ardenNavy"/></div>
            <h3 className="font-bold text-ardenNavy mb-2 flex items-center gap-2"><div className="bg-ardenNavy text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">1</div> Structure the System</h3>
            <p className="text-sm text-ardenGrey mb-4">
              Before diagnosing the problem, you must define the system. 
              Click the zones below until they correctly match <strong>Leiper's Model</strong> (Origin, Transit, Destination).
            </p>
            
            <div className="relative h-32 bg-ardenBlueGrey rounded-lg overflow-hidden border border-slate-300 flex">
              {/* Origin */}
              <div 
                onClick={() => handleMapClick('origin')}
                className={`flex-1 border-r border-slate-300 flex items-center justify-center cursor-pointer hover:bg-white transition-colors p-2 text-center text-sm font-bold
                ${state.mission1.mapLabels['origin'] === correctLabels['origin'] ? 'bg-ardenTeal text-white' : 'text-ardenGrey'}`}
              >
                {state.mission1.mapLabels['origin'] || "Click to Label"}
              </div>
              {/* Transit */}
              <div 
                onClick={() => handleMapClick('transit')}
                className={`flex-1 border-r border-slate-300 flex items-center justify-center cursor-pointer hover:bg-white transition-colors p-2 text-center text-sm font-bold
                 ${state.mission1.mapLabels['transit'] === correctLabels['transit'] ? 'bg-ardenTeal text-white' : 'text-ardenGrey'}`}
              >
                {state.mission1.mapLabels['transit'] || "Click to Label"}
              </div>
              {/* Destination */}
              <div 
                onClick={() => handleMapClick('destination')}
                className={`flex-1 flex items-center justify-center cursor-pointer hover:bg-white transition-colors p-2 text-center text-sm font-bold
                 ${state.mission1.mapLabels['destination'] === correctLabels['destination'] ? 'bg-ardenTeal text-white' : 'text-ardenGrey'}`}
              >
                {state.mission1.mapLabels['destination'] || "Click to Label"}
              </div>
            </div>
            {mapCorrect && <div className="mt-2 text-xs text-ardenTeal font-bold flex items-center gap-1"><CheckCircle size={12}/> Correct Structure Identified</div>}
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-[500px] flex flex-col">
            <h3 className="font-bold text-ardenNavy mb-2 flex items-center gap-2"><div className="bg-ardenNavy text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">2</div> Interview the Persona</h3>
            <p className="text-sm text-ardenGrey mb-4">
              Chat with "The Londoner" to find the <strong>Push</strong> and <strong>Pull</strong> factors. 
              Is the issue their motivation (Push) or the resort facilities (Pull)?
            </p>
            
            <div className="bg-ardenBlueGrey p-3 rounded-lg border border-slate-200 mb-4 text-xs text-ardenGrey">
               <strong>Suggested Questions:</strong>
               <ul className="list-disc pl-4 mt-1 space-y-1">
                 <li>"What motivated you to consider a holiday?" (Push Factor)</li>
                 <li>"How was your journey to the resort?" (Transit Route)</li>
                 <li>"What specific facilities were you looking forward to?" (Pull Factor)</li>
               </ul>
            </div>

            <div className="flex-1 overflow-y-auto mb-4 space-y-3 p-2 bg-slate-50 rounded-lg border border-slate-100">
              {state.mission1.chatHistory.length === 0 && (
                <div className="text-center text-ardenGrey/60 text-sm italic mt-10">
                   System: Connected to Persona 'Londoner'. <br/> Start by asking about their travel motivation.
                </div>
              )}
              {state.mission1.chatHistory.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-lg p-3 text-sm ${msg.role === 'user' ? 'bg-ardenNavy text-white' : 'bg-white border border-slate-200 text-ardenGrey'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && <div className="text-xs text-ardenGrey animate-pulse">Thinking...</div>}
            </div>
            <div className="flex gap-2">
              <input 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                placeholder="Type your question here..."
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ardenTeal"
              />
              <button 
                onClick={handleChat}
                disabled={loading}
                className="bg-ardenTeal text-white p-2 rounded-lg hover:bg-teal-500 disabled:opacity-50"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: DRAFTING */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col h-full">
          <h3 className="font-bold text-ardenNavy mb-2 flex items-center gap-2"><div className="bg-ardenNavy text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">3</div> Assessment Draft (Task 1)</h3>
          <p className="text-sm text-ardenGrey mb-4">
            Based on your interview, identify the <strong>bottleneck</strong> using Leiper's terms. 
            <br/><br/>
            <em>Prompt: "Using Leiper’s model, explain whether the issue lies in the Generating Region, Transit Route, or Destination Region. Quote the persona."</em>
          </p>
          
          <textarea
            value={state.mission1.draft}
            onChange={(e) => setState(s => ({ ...s, mission1: { ...s.mission1, draft: e.target.value } }))}
            className="flex-1 w-full border border-slate-300 rounded-lg p-4 text-sm focus:outline-none focus:ring-2 focus:ring-ardenTeal mb-4 font-mono resize-none leading-relaxed text-ardenGrey"
            placeholder="Example: The diagnostic reveals a failure in the Transit Route. While the persona has high 'Push' motivation (stress relief), the complexity of the flight transfer..."
          />
          
          {state.mission1.feedback && (
            <div className="bg-ardenBlueGrey border border-blue-100 p-4 rounded-lg mb-4">
              <h4 className="text-xs font-bold text-ardenNavy uppercase mb-2 flex items-center gap-2">
                <Zap size={12} className="text-ardenTeal"/> AI Formative Feedback
              </h4>
              <div className="text-sm text-ardenGrey prose prose-sm max-w-none leading-snug">
                {state.mission1.feedback}
              </div>
            </div>
          )}

          <div className="flex justify-between items-center border-t border-slate-100 pt-4">
            <span className="text-xs text-ardenGrey">{state.mission1.draft.split(' ').filter(x => x).length} words</span>
            <button 
              onClick={getFeedback}
              disabled={feedbackLoading || state.mission1.draft.split(' ').length < 10}
              className="bg-ardenNavy text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-opacity-90 disabled:opacity-50 flex items-center gap-2"
            >
              {feedbackLoading ? 'Analyzing...' : 'Get Feedback & Save'}
              <Save size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- MISSION 2: Distribution Debate ---

const Mission2 = () => {
  const { state, setState } = useContext(AppContext);
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  const handleChat = async (overrideText?: string) => {
    const textToSend = overrideText || chatInput;
    if (!textToSend.trim()) return;

    setLoading(true);
    const newHistory = [...state.mission2.chatHistory, { role: 'user' as const, text: textToSend }];
    setState(s => ({ ...s, mission2: { ...s.mission2, chatHistory: newHistory } }));
    if (!overrideText) setChatInput('');

    const formattedHistory = newHistory.map(h => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.text }]
    }));

    const response = await aiService.getPersonaResponse(
      'gemini-2.5-flash',
      formattedHistory.slice(0, -1),
      textToSend,
      "You are the CEO of Heritage Haven. You are obsessed with cost-cutting 📉 and love AI 🤖. You think travel agents are dinosaurs 🦕. You are skeptical of human staff. The user is a junior consultant trying to convince you to keep human agents.\n\nInstructions for your response:\n- Use bullet points (•) to structure your arguments.\n- Use emojis to make the tone expressive but professional.\n- Keep sentences short and easy to read.\n\nChallenge their arguments. Only concede if they provide strong evidence about 'Customer Experience' or 'High-Touch Service' or 'Trust'."
    );

    setState(s => ({
      ...s,
      mission2: {
        ...s.mission2,
        chatHistory: [...newHistory, { role: 'model', text: response }]
      }
    }));
    setLoading(false);
  };

  const useCard = (card: typeof MCKINSEY_EVIDENCE_CARDS[0]) => {
    setState(s => ({
      ...s,
      mission2: { ...s.mission2, evidenceUsed: [...s.mission2.evidenceUsed, card.id] }
    }));
    handleChat(`I have evidence: ${card.text}`);
  };

  const getFeedback = async () => {
    if (state.mission2.draft.length < 10) return;
    setFeedbackLoading(true);
    const feedback = await aiService.getFeedback(state.mission2.draft, "Marking criterion 2 (LO2) Analyse the influence of a range of intermediaries");
    setState(s => ({ ...s, mission2: { ...s.mission2, feedback, isComplete: true } }));
    setFeedbackLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-ardenNavy">Mission 2: The Distribution Debate</h2>
          <p className="text-ardenGrey text-sm">Objective: Evaluate the role of human vs. digital intermediaries in the customer journey.</p>
          <TheoryModal title="Intermediaries & Distribution" color="navy">
             <h4 className="font-bold text-ardenNavy mb-1">1. Intermediaries</h4>
             <p className="mb-2">The "middlemen" between the resort (Producer) and the guest (Consumer). Examples: Travel Agents, Tour Operators, Online Travel Agencies (OTAs like Expedia).</p>
             
             <h4 className="font-bold text-ardenNavy mb-1">2. Disintermediation vs. Reintermediation</h4>
             <p className="mb-2"><strong>Disintermediation:</strong> Cutting out the middleman to save commission (e.g., booking directly on the hotel website).<br/>
             <strong>Reintermediation:</strong> The return of intermediaries, often in digital form (e.g., using a Chatbot or AI Concierge).</p>
             
             <h4 className="font-bold text-ardenNavy mb-1">3. High Tech vs. High Touch</h4>
             <p className="mb-2">A key strategic debate. <strong>High Tech</strong> (AI) offers speed and efficiency. <strong>High Touch</strong> (Humans) offers empathy, trust, and complex problem solving. Luxury heritage tourism often requires "High Touch" because the product is complex.</p>
           </TheoryModal>
        </div>
        <div className="bg-white text-ardenNavy border border-ardenNavy px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
          LO 2: Intermediaries
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: CEO CHAT */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[650px]">
          <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-ardenBlueGrey rounded-t-xl">
             <div className="w-10 h-10 rounded-full bg-ardenNavy flex items-center justify-center text-white font-bold">CEO</div>
             <div>
               <h3 className="font-bold text-ardenNavy">Boardroom Chat</h3>
               <p className="text-xs text-ardenGrey">Your role: Advocate for a "High-Touch" human strategy.</p>
             </div>
          </div>
          
          <div className="p-4 bg-white border-b border-slate-100 text-xs text-ardenNavy">
             <strong>Strategy Guide:</strong> The CEO focuses on cost. You must focus on <em>value</em>. 
             Use the <strong>Evidence Cards</strong> on the right to inject facts into the conversation when he challenges you.
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
             {state.mission2.chatHistory.length === 0 && (
                <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 text-ardenGrey text-sm">
                  CEO: "I've seen the numbers. Chatbots are 90% cheaper. Why shouldn't I fire the entire booking team today?"
                </div>
              )}
             {state.mission2.chatHistory.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-lg p-3 text-sm whitespace-pre-line ${msg.role === 'user' ? 'bg-ardenNavy text-white' : 'bg-white border border-slate-200 text-ardenNavy shadow-sm'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && <div className="text-xs text-ardenGrey animate-pulse pl-2">CEO is typing...</div>}
          </div>

          <div className="p-4 bg-white border-t border-slate-100 rounded-b-xl">
            <div className="flex gap-2">
              <input 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                placeholder="Type your argument here..."
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ardenNavy"
              />
              <button onClick={() => handleChat()} disabled={loading} className="bg-ardenNavy text-white p-2 rounded-lg hover:bg-opacity-90">
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: EVIDENCE & REFLECTION */}
        <div className="space-y-6 flex flex-col h-[650px]">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex-1 overflow-y-auto">
            <h3 className="font-bold text-ardenNavy mb-1 flex items-center gap-2"><Lightbulb size={16}/> Evidence Deck</h3>
            <p className="text-xs text-ardenGrey mb-3">Click a card to present this fact to the CEO.</p>
            <div className="space-y-3">
              {MCKINSEY_EVIDENCE_CARDS.map(card => (
                <button
                  key={card.id}
                  onClick={() => useCard(card)}
                  disabled={loading || state.mission2.evidenceUsed.includes(card.id)}
                  className={`w-full text-left p-3 rounded-lg border text-sm transition-all group
                    ${state.mission2.evidenceUsed.includes(card.id) 
                      ? 'bg-ardenBlueGrey border-slate-200 text-ardenGrey cursor-not-allowed' 
                      : 'bg-white border-slate-200 hover:border-ardenTeal hover:shadow-md text-ardenNavy'}`}
                >
                  <div className="font-bold mb-1 flex justify-between">
                    {card.title}
                    {!state.mission2.evidenceUsed.includes(card.id) && <span className="opacity-0 group-hover:opacity-100 text-ardenTeal text-xs">Present &rarr;</span>}
                  </div>
                  <div className="text-xs opacity-80 leading-snug">{card.text}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1">
            <h3 className="font-bold text-ardenNavy mb-2 flex items-center gap-2">Reflective Statement</h3>
            <p className="text-xs text-ardenGrey mb-2">
              For Task 2, reflect on how the CEO's attitude changed. Did facts (evidence) work better than emotional arguments?
            </p>
            <textarea
              value={state.mission2.draft}
              onChange={(e) => setState(s => ({ ...s, mission2: { ...s.mission2, draft: e.target.value } }))}
              className="flex-1 w-full border border-slate-300 rounded-lg p-3 text-xs focus:outline-none focus:ring-2 focus:ring-ardenNavy mb-2 resize-none text-ardenGrey"
              placeholder="e.g., Initially, the CEO was focused only on cost. However, when presented with Card B (Human Touch), he conceded that our luxury demographic requires..."
            />
            {state.mission2.feedback && (
                <div className="text-xs text-ardenNavy bg-ardenBlueGrey p-2 rounded mb-2 border border-blue-100">
                   <strong>Feedback:</strong> {state.mission2.feedback}
                </div>
            )}
            <button 
              onClick={getFeedback}
              disabled={feedbackLoading}
              className="bg-ardenNavy text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-opacity-90 w-full flex justify-center gap-2 items-center"
            >
              {feedbackLoading ? 'Evaluating...' : 'Save & Assess Reflection'}
              <Save size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- MISSION 3: Innovation Pitch ---

const Mission3 = () => {
  const { state, setState } = useContext(AppContext);
  const [evaluating, setEvaluating] = useState(false);

  const toggleTrend = (id: string) => {
    setState(s => {
      const current = s.mission3.selectedTrends;
      if (current.includes(id)) {
        return { ...s, mission3: { ...s.mission3, selectedTrends: current.filter(x => x !== id) } };
      }
      if (current.length >= 2) return s; // Max 2
      return { ...s, mission3: { ...s.mission3, selectedTrends: [...current, id] } };
    });
  };

  const handleSimulate = async () => {
    if (state.mission3.selectedTrends.length === 0 || !state.mission3.solution) return;
    setEvaluating(true);
    const result = await aiService.evaluatePitch(
      state.mission3.selectedTrends,
      state.mission3.solution
    );
    setState(s => ({ 
      ...s, 
      mission3: { 
        ...s.mission3, 
        evaluation: result,
        isComplete: true 
      } 
    }));
    setEvaluating(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
           <h2 className="text-2xl font-bold text-ardenNavy">Mission 3: The Innovation Pitch</h2>
           <p className="text-ardenGrey text-sm">Objective: Combine global trends with local heritage to create a feasible business strategy.</p>
           <TheoryModal title="Innovation & Trends" color="yellow">
             <h4 className="font-bold text-ardenNavy mb-1">1. Incremental vs. Radical Innovation</h4>
             <p className="mb-2"><strong>Incremental:</strong> Small improvements (e.g., adding iPad check-in).<br/><strong>Radical:</strong> Game changers that disrupt the market (e.g., Airbnb). For a heritage resort, Radical innovation is risky.</p>
             
             <h4 className="font-bold text-ardenNavy mb-1">2. Feasibility vs. Desirability</h4>
             <p className="mb-2">A good pitch must balance these:</p>
             <ul className="list-disc pl-4 mb-2">
               <li><strong>Innovation/Desirability:</strong> Is it new? Do guests want it?</li>
               <li><strong>Feasibility/Viability:</strong> Can we actually build it (legal, structure)? Will it make money?</li>
             </ul>
             
             <h4 className="font-bold text-ardenNavy mb-1">3. The Context</h4>
             <p className="mb-2">In a <strong>Heritage</strong> setting, the innovation must not destroy the historic fabric. This is your primary constraint.</p>
           </TheoryModal>
        </div>
        <div className="bg-white text-ardenYellow border border-ardenYellow px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
          LO 3 & 4: Trends & Innovation
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Trend Selector */}
        <div className="lg:col-span-3">
          <div className="flex items-center gap-2 mb-4">
            <div className="bg-ardenNavy text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">1</div>
            <h3 className="font-semibold text-ardenGrey">Select 2 McKinsey Trends</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {TRENDS.map(t => (
              <button
                key={t.id}
                onClick={() => toggleTrend(t.id)}
                className={`p-4 rounded-xl border text-left transition-all h-full relative
                  ${state.mission3.selectedTrends.includes(t.id) 
                    ? 'bg-ardenBlueGrey border-ardenYellow ring-1 ring-ardenYellow shadow-md' 
                    : 'bg-white border-slate-200 hover:border-ardenYellow'}`}
              >
                {state.mission3.selectedTrends.includes(t.id) && <div className="absolute top-2 right-2 text-ardenYellow"><CheckCircle size={16}/></div>}
                <div className="font-bold text-ardenNavy text-sm mb-1">{t.title}</div>
                <div className="text-xs text-ardenGrey">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Input Area */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
           <div className="flex items-center gap-2 mb-4">
              <div className="bg-ardenNavy text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">2</div>
              <h3 className="font-semibold text-ardenGrey">Draft Your Pitch</h3>
           </div>
           
           <div className="bg-ardenBlueGrey p-4 rounded-lg text-sm text-ardenNavy mb-4 border border-blue-100">
             <strong>Pitch Template (Task 3):</strong>
             <ul className="list-disc pl-4 mt-1 space-y-1 text-xs">
               <li><strong>Concept:</strong> How do your chosen trends physically change the resort?</li>
               <li><strong>Feasibility:</strong> How does it make money? (e.g., ticket sales, room rates)</li>
               <li><strong>Heritage:</strong> How do you protect the historic site?</li>
             </ul>
           </div>

           <textarea
             value={state.mission3.solution}
             onChange={(e) => setState(s => ({ ...s, mission3: { ...s.mission3, solution: e.target.value } }))}
             className="w-full h-40 border border-slate-300 rounded-lg p-4 text-sm focus:outline-none focus:ring-2 focus:ring-ardenYellow resize-none font-mono text-ardenGrey"
             placeholder="e.g. We will convert the unused East Wing into a 'Digital Nomad Heritage Hub'. By installing high-speed fiber without damaging the walls (feasibility), we attract long-stay professionals (Trend: Nomads)..."
           />
           <div className="mt-4 flex justify-between items-center">
             <span className="text-xs text-ardenGrey">The AI will score you on <strong>Innovation</strong> vs <strong>Feasibility</strong>.</span>
             <button
               onClick={handleSimulate}
               disabled={evaluating || state.mission3.selectedTrends.length < 1 || !state.mission3.solution}
               className="bg-ardenYellow text-ardenNavy px-6 py-3 rounded-lg font-bold hover:bg-yellow-400 disabled:opacity-50 flex items-center gap-2 shadow-lg"
             >
               {evaluating ? 'Running Simulation...' : 'Simulate Outcome'}
               <Zap size={18} />
             </button>
           </div>
        </div>

        {/* Results Dashboard */}
        <div className="bg-ardenNavy p-6 rounded-xl shadow-lg text-white flex flex-col justify-center relative overflow-hidden">
           <div className="absolute top-0 right-0 p-4 opacity-5"><BarChart3 size={150}/></div>
           {!state.mission3.evaluation ? (
             <div className="text-center text-ardenBlueGrey relative z-10">
               <BarChart3 size={48} className="mx-auto mb-4 opacity-50" />
               <p>Draft your pitch to see if investors will buy it.</p>
             </div>
           ) : (
             <div className="space-y-6 animate-fade-in relative z-10">
               <div>
                 <div className="flex justify-between text-sm mb-1 text-ardenBlueGrey">
                   <span>Innovation Score</span>
                   <span className="font-bold">{state.mission3.evaluation.innovationScore}/100</span>
                 </div>
                 <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                   <div className="h-full bg-ardenYellow transition-all duration-1000" style={{width: `${state.mission3.evaluation.innovationScore}%`}}></div>
                 </div>
               </div>
               
               <div>
                 <div className="flex justify-between text-sm mb-1 text-ardenTeal">
                   <span>Feasibility Score</span>
                   <span className="font-bold">{state.mission3.evaluation.feasibilityScore}/100</span>
                 </div>
                 <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                   <div className="h-full bg-ardenTeal transition-all duration-1000" style={{width: `${state.mission3.evaluation.feasibilityScore}%`}}></div>
                 </div>
               </div>

               <div className="bg-white/10 p-4 rounded-lg border border-white/10">
                 <h4 className="text-xs font-bold text-ardenBlueGrey uppercase mb-2">Investor Feedback</h4>
                 <p className="text-sm text-white italic leading-relaxed">"{state.mission3.evaluation.analysis}"</p>
               </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

// --- SUMMARY VIEW ---

const SummaryView = () => {
  const { state } = useContext(AppContext);
  const [showSurvey, setShowSurvey] = useState(false);

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="text-center">
         <h2 className="text-3xl font-bold text-ardenNavy mb-2">Consultant's Report</h2>
         <p className="text-ardenGrey">Prepared for Heritage Haven Management</p>
      </div>

      <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 space-y-8">
        
        {/* Section 1 */}
        <section>
          <div className="flex items-center gap-3 mb-4 pb-2 border-b border-slate-100">
            <div className="bg-ardenBlueGrey p-2 rounded-lg text-ardenTeal"><Map size={20} /></div>
            <h3 className="text-lg font-bold text-ardenNavy">1. Diagnostic Summary (LO1)</h3>
          </div>
          <div className="bg-ardenBlueGrey p-4 rounded-lg text-sm text-ardenGrey font-mono">
            {state.mission1.draft || "Not completed yet."}
          </div>
          {state.mission1.feedback && (
            <div className="mt-2 text-xs text-ardenNavy bg-white border border-ardenBlueGrey p-3 rounded">
              <strong>Tutor Feedback:</strong> <span className="whitespace-pre-line">{state.mission1.feedback}</span>
            </div>
          )}
        </section>

        {/* Section 2 */}
        <section>
          <div className="flex items-center gap-3 mb-4 pb-2 border-b border-slate-100">
            <div className="bg-ardenBlueGrey p-2 rounded-lg text-ardenNavy"><Users size={20} /></div>
            <h3 className="text-lg font-bold text-ardenNavy">2. Distribution Reflection (LO2)</h3>
          </div>
          <div className="bg-ardenBlueGrey p-4 rounded-lg text-sm text-ardenGrey font-mono">
            {state.mission2.draft || "Not completed yet."}
          </div>
        </section>

        {/* Section 3 */}
        <section>
          <div className="flex items-center gap-3 mb-4 pb-2 border-b border-slate-100">
            <div className="bg-ardenBlueGrey p-2 rounded-lg text-ardenYellow"><TrendingUp size={20} /></div>
            <h3 className="text-lg font-bold text-ardenNavy">3. Innovation Strategy (LO3/4)</h3>
          </div>
          <div className="mb-2 flex gap-2">
            {state.mission3.selectedTrends.map(t => (
              <span key={t} className="bg-ardenBlueGrey text-ardenNavy border border-ardenYellow text-xs px-2 py-1 rounded font-bold uppercase">{TRENDS.find(tr => tr.id === t)?.title}</span>
            ))}
          </div>
          <div className="bg-ardenBlueGrey p-4 rounded-lg text-sm text-ardenGrey font-mono">
            {state.mission3.solution || "Not completed yet."}
          </div>
           {state.mission3.evaluation && (
            <div className="mt-2 flex gap-4 text-xs font-bold text-ardenGrey">
              <span>Innovation Score: {state.mission3.evaluation.innovationScore}</span>
              <span>Feasibility Score: {state.mission3.evaluation.feasibilityScore}</span>
            </div>
          )}
        </section>

        {/* Survey Results - Visible Only When Submitted */}
        {state.survey.isSubmitted && (
          <section className="break-before-page">
             <div className="flex items-center gap-3 mb-4 pb-2 border-b border-slate-100 mt-8 pt-8 border-t-2 border-dashed">
              <div className="bg-ardenBlueGrey p-2 rounded-lg text-ardenGrey"><ClipboardCheck size={20} /></div>
              <h3 className="text-lg font-bold text-ardenNavy">Feedback Survey Responses</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 text-sm">
              {SURVEY_DATA.map(section => (
                 <div key={section.category} className="mb-2">
                    <h4 className="font-bold text-ardenTeal mb-2 uppercase text-xs tracking-wider">{section.category}</h4>
                    <div className="space-y-3">
                      {section.questions.map(q => (
                        <div key={q.id} className="bg-ardenBlueGrey/30 p-3 rounded">
                           <p className="font-medium text-ardenNavy mb-1 text-xs">{q.text}</p>
                           <p className="text-ardenGrey italic">{state.survey.answers[q.id]}</p>
                        </div>
                      ))}
                    </div>
                 </div>
              ))}
            </div>
          </section>
        )}

        <div className="flex justify-center pt-6">
           {!state.survey.isSubmitted ? (
             <button 
               onClick={() => setShowSurvey(true)}
               className="bg-ardenNavy text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 hover:bg-opacity-90 shadow-lg animate-pulse"
             >
               <ClipboardCheck size={18} /> Complete Survey to Unlock Download
             </button>
           ) : (
             <button 
              onClick={() => window.print()} 
              className="bg-ardenTeal text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 hover:bg-teal-500 shadow-lg"
             >
               <Save size={18} /> Export PDF
             </button>
           )}
        </div>
      </div>

      <SurveyModal isOpen={showSurvey} onClose={() => setShowSurvey(false)} />
    </div>
  );
};

// --- MAIN LAYOUT ---

const Main = () => {
  const { state } = useContext(AppContext);

  return (
    <div className="min-h-screen bg-ardenBlueGrey text-ardenGrey font-sans flex">
      <Navigation />
      <main className="flex-1 ml-64 p-8 overflow-y-auto h-screen">
        <div className="max-w-5xl mx-auto">
          {state.currentView === 'intro' && <IntroView />}
          {state.currentView === 'mission1' && <Mission1 />}
          {state.currentView === 'mission2' && <Mission2 />}
          {state.currentView === 'mission3' && <Mission3 />}
          {state.currentView === 'summary' && <SummaryView />}
        </div>
      </main>
    </div>
  );
};

const App = () => {
  const [state, setState] = useState<AppState>(initialState);

  return (
    <AppContext.Provider value={{ state, setState }}>
      <Main />
    </AppContext.Provider>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);