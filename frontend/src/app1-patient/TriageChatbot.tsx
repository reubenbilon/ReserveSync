import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Send,
  Minimize2,
  ArrowRight,
  Stethoscope,
  PhoneCall,
  Calendar,
  ExternalLink,
  AlertCircle,
  RotateCcw,
  Square,
  Loader2,
  Maximize2,
} from 'lucide-react';
import {
  ALL_CLINIC_HOURS,
  Appointment,
  BlockoutOverride,
  DAYS_OF_WEEK,
  DayOfWeek,
  DepartmentDesk,
  Doctor,
  GroundingSource,
  INITIAL_TRIAGE_MESSAGES,
  Specialty,
  StaffMember,
  TriageMessage,
  formatDisplayTime,
  getSlotStatus,
  resolveDepartmentCallRouting,
} from '../logic/schedulerEngine';

interface TriageChatbotProps {
  doctors: Doctor[];
  appointments: Appointment[];
  blockouts: BlockoutOverride[];
  departments: DepartmentDesk[];
  staff: StaffMember[];
  onSelectRecommendation: (specialty: Specialty, doctorId: string, symptomNote?: string) => void;
  onQuickBookSlot: (
    doctor: Doctor,
    day: DayOfWeek,
    timeSlot: string,
    symptomNote?: string
  ) => void;
  onCallSpecialtyDesk: (specialty: Specialty, contextNote?: string) => void;
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderFormattedAgentText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={i} className="h-1.5" />;
    }
    const isBullet = /^[-*•]\s+/.test(trimmed);
    const content = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : trimmed;
    const boldParts = content.split(/(\*\*[^*]+\*\*)/g);

    const formatted = boldParts.map((segment, idx) => {
      if (segment.startsWith('**') && segment.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-slate-900">
            {segment.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{segment}</React.Fragment>;
    });

    if (isBullet) {
      return (
        <div key={i} className="flex items-start gap-1.5 pl-1">
          <span className="text-teal-700 font-bold leading-relaxed">•</span>
          <span>{formatted}</span>
        </div>
      );
    }

    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {formatted}
      </p>
    );
  });
}

export const TriageChatbot: React.FC<TriageChatbotProps> = ({
  doctors,
  appointments,
  blockouts,
  departments,
  staff,
  onSelectRecommendation,
  onQuickBookSlot,
  onCallSpecialtyDesk,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<TriageMessage[]>(INITIAL_TRIAGE_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [agentStatus, setAgentStatus] = useState<string | null>(null);
  const [lastUserPrompt, setLastUserPrompt] = useState<string | null>(null);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, agentStatus]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const buildLiveClinicContext = () => {
    const doctorContext = doctors.map((doc) => {
      const openSlots: {
        day: DayOfWeek;
        dateLabel: string;
        timeSlot: string;
        displayTime: string;
      }[] = [];

      for (const dayObj of DAYS_OF_WEEK) {
        for (const slot of ALL_CLINIC_HOURS) {
          if (getSlotStatus(doc, dayObj.key, slot, appointments, blockouts) === 'available') {
            openSlots.push({
              day: dayObj.key,
              dateLabel: dayObj.fullDate,
              timeSlot: slot,
              displayTime: formatDisplayTime(slot),
            });
          }
        }
      }

      return {
        id: doc.id,
        name: doc.name,
        credentials: doc.credentials,
        specialty: doc.specialty,
        subspecialty: doc.subspecialty,
        room: doc.room,
        openSlots,
      };
    });

    const departmentContext = departments.map((dept) => {
      const routing = resolveDepartmentCallRouting(dept, staff);
      return {
        id: dept.id,
        specialty: dept.specialty,
        departmentName: dept.departmentName,
        wingLocation: dept.wingLocation,
        mainPhone: routing.dialPhone,
        extension: routing.extension,
        deskHoursLabel: dept.deskHoursLabel,
        routingStatus: routing.statusLabel,
        activeCoordinatorName: routing.activeCoordinator?.name ?? null,
      };
    });

    return {
      doctors: doctorContext,
      departments: departmentContext,
    };
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setAgentStatus(null);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
    );
  };

  const handleResetChat = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setAgentStatus(null);
    setLastUserPrompt(null);
    setMessages([
      {
        id: `msg-welcome-${Date.now()}`,
        sender: 'bot',
        text: 'Hello! I am the live ReserveSync Clinical Triage Agent. Describe your symptoms, ask about pre-visit care, or request an open specialist time slot.',
        timestamp: formatNowTime(),
      },
    ]);
  };

  const sendLivePrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    const timestamp = formatNowTime();
    const userMsg: TriageMessage = {
      id: `msg-user-${Date.now()}`,
      sender: 'patient',
      text: trimmed,
      timestamp,
    };

    const botMsgId = `msg-bot-${Date.now() + 1}`;
    const placeholderBotMsg: TriageMessage = {
      id: botMsgId,
      sender: 'bot',
      text: '',
      timestamp,
      isStreaming: true,
    };

    const historyPayload = [...messages, userMsg]
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .map((m) => ({
        role: m.sender === 'patient' ? ('user' as const) : ('model' as const),
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg, placeholderBotMsg]);
    setInputText('');
    setLastUserPrompt(trimmed);
    setIsStreaming(true);
    setAgentStatus('Connecting to live triage agent...');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/triage/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          clinicContext: buildLiveClinicContext(),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        throw new Error(
          errBody?.error || `Live triage service returned status ${response.status}.`
        );
      }

      if (!response.body) {
        throw new Error('Streaming response body was unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const dataLines = rawEvent
            .split('\n')
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());

          if (dataLines.length === 0) continue;

          let parsed: {
            type?: string;
            message?: string;
            text?: string;
            error?: string;
            sources?: GroundingSource[];
            action?: {
              specialty: Specialty;
              doctorId: string;
              doctorName: string;
              actionLabel: string;
              symptomSummary: string;
              urgency: 'routine' | 'soon' | 'urgent';
              nextOpenSlot?: {
                day: DayOfWeek;
                dateLabel: string;
                timeSlot: string;
                displayTime: string;
              };
            };
          };

          try {
            parsed = JSON.parse(dataLines.join('\n'));
          } catch {
            continue;
          }

          if (parsed.type === 'status' && parsed.message) {
            setAgentStatus(parsed.message);
          } else if (parsed.type === 'delta' && parsed.text) {
            setAgentStatus(null);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId ? { ...m, text: m.text + parsed.text } : m
              )
            );
          } else if (parsed.type === 'action' && parsed.action) {
            const act = parsed.action;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId
                  ? {
                      ...m,
                      recommendedSpecialty: act.specialty,
                      recommendedDoctorId: act.doctorId,
                      recommendedDoctorName: act.doctorName,
                      actionLabel: act.actionLabel,
                      symptomSummary: act.symptomSummary,
                      urgency: act.urgency,
                      nextOpenSlot: act.nextOpenSlot,
                    }
                  : m
              )
            );
          } else if (parsed.type === 'sources' && Array.isArray(parsed.sources)) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId ? { ...m, sources: parsed.sources } : m
              )
            );
          } else if (parsed.type === 'error') {
            throw new Error(parsed.error || 'The triage agent encountered an error.');
          } else if (parsed.type === 'done') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId ? { ...m, isStreaming: false } : m
              )
            );
          }
        }
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === botMsgId
            ? {
                ...m,
                isStreaming: false,
                text:
                  m.text.trim().length > 0
                    ? m.text
                    : 'I checked our specialist schedule and attached the recommended care options below.',
              }
            : m
        )
      );
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach the live clinical triage agent right now.';

      setMessages((prev) =>
        prev.map((m) =>
          m.id === botMsgId
            ? {
                ...m,
                isStreaming: false,
                isError: true,
                text: message,
              }
            : m
        )
      );
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
      setAgentStatus(null);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    void sendLivePrompt(inputText);
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Live Clinical Triage Agent"
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-teal-800 hover:bg-teal-900 text-white shadow-lg border border-teal-700 transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-teal-200" />
          <span className="text-xs font-semibold whitespace-nowrap">
            Live Clinical Triage Agent
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Live Clinical Triage Agent"
      className={`fixed bottom-5 right-5 z-40 rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col transition-all ${
        isExpanded ? 'w-[410px] sm:w-[460px]' : 'w-[340px] sm:w-[372px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-teal-900 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-teal-800 border border-teal-700 flex items-center justify-center shrink-0">
            <Stethoscope className="w-4 h-4 text-teal-200" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold tracking-tight text-white truncate">
              Live Clinical Triage Agent
            </h3>
            <p className="text-[11px] text-teal-200 truncate">
              Real-time specialist routing & verified search
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleResetChat}
            title="Start new triage conversation"
            aria-label="Start new triage conversation"
            className="p-1.5 text-teal-200 hover:text-white rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            title={isExpanded ? 'Compact size' : 'Expand chat window'}
            aria-label={isExpanded ? 'Compact chat window' : 'Expand chat window'}
            className="p-1.5 text-teal-200 hover:text-white rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Minimize Triage Agent"
            className="p-1.5 text-teal-200 hover:text-white rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Conversation Feed */}
      <div
        ref={feedRef}
        className={`p-3.5 space-y-3 overflow-y-auto bg-slate-50/70 ${
          isExpanded ? 'max-h-[420px]' : 'max-h-[270px]'
        }`}
      >
        {messages.map((msg) => {
          const matchedDoc = msg.recommendedDoctorId
            ? doctors.find((d) => d.id === msg.recommendedDoctorId)
            : undefined;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.sender === 'patient' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  msg.sender === 'patient'
                    ? 'bg-teal-700 text-white'
                    : msg.isError
                    ? 'bg-red-50 text-red-900 border border-red-200'
                    : 'bg-white text-slate-800 border border-slate-200'
                }`}
              >
                {msg.isError ? (
                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <p>{msg.text}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {lastUserPrompt && (
                        <button
                          type="button"
                          onClick={() => void sendLivePrompt(lastUserPrompt)}
                          className="px-2.5 py-1 rounded-md bg-white hover:bg-red-100 text-red-800 border border-red-200 font-semibold text-[11px] cursor-pointer"
                        >
                          Retry
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onCallSpecialtyDesk(
                            'General',
                            'Direct reception assistance while live triage is unavailable.'
                          )
                        }
                        className="px-2.5 py-1 rounded-md bg-teal-700 hover:bg-teal-800 text-white font-semibold text-[11px] cursor-pointer"
                      >
                        Call Reception Desk
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {msg.urgency === 'urgent' && (
                      <div className="mb-2 px-2.5 py-1.5 rounded-md bg-red-50 border border-red-200 text-[11px] font-semibold text-red-800 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        <span>Urgent Symptom Notice — Seek Prompt Evaluation</span>
                      </div>
                    )}

                    {msg.text ? (
                      <div>{renderFormattedAgentText(msg.text)}</div>
                    ) : msg.isStreaming ? (
                      <div className="flex items-center gap-2 text-slate-500">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-700" />
                        <span>{agentStatus || 'Thinking...'}</span>
                      </div>
                    ) : null}

                    {/* Real-Time Clinic Action Buttons */}
                    {msg.recommendedSpecialty && msg.recommendedDoctorId && (
                      <div className="mt-2.5 space-y-1.5 pt-2 border-t border-slate-100">
                        {msg.nextOpenSlot && matchedDoc && (
                          <button
                            type="button"
                            onClick={() =>
                              onQuickBookSlot(
                                matchedDoc,
                                msg.nextOpenSlot!.day,
                                msg.nextOpenSlot!.timeSlot,
                                msg.symptomSummary || msg.text
                              )
                            }
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5 truncate">
                              <Calendar className="w-3.5 h-3.5 text-teal-200 shrink-0" />
                              <span className="truncate">
                                Book Next Open: {msg.nextOpenSlot.day} ·{' '}
                                {msg.nextOpenSlot.displayTime}
                              </span>
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            onSelectRecommendation(
                              msg.recommendedSpecialty!,
                              msg.recommendedDoctorId!,
                              msg.symptomSummary || 'Clinical consultation'
                            )
                          }
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 font-semibold text-xs border border-teal-200 transition-colors cursor-pointer"
                        >
                          <span>{msg.actionLabel || 'Click here to view available times'}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0 text-teal-700" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onCallSpecialtyDesk(
                              msg.recommendedSpecialty!,
                              `Recommended via Live Clinical Triage Agent for ${msg.recommendedSpecialty} care.`
                            )
                          }
                          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-teal-900 font-semibold text-[11px] border border-slate-200 transition-colors cursor-pointer"
                        >
                          <PhoneCall className="w-3 h-3 text-teal-700 shrink-0" />
                          <span>Call {msg.recommendedSpecialty} Reception Desk</span>
                        </button>
                      </div>
                    )}

                    {/* Verified Google Search Grounding Sources */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          Verified Medical Sources
                        </p>
                        <div className="space-y-1">
                          {msg.sources.map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-[11px] text-teal-800 hover:text-teal-950 underline truncate"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0 text-teal-600" />
                              <span className="truncate">{src.title}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
              <span className="mt-1 text-[10px] font-mono text-slate-400 px-1">
                {msg.sender === 'patient' ? 'You' : 'Triage Agent'} · {msg.timestamp}
              </span>
            </div>
          );
        })}

        {isStreaming && agentStatus && (
          <div className="flex items-center gap-1.5 px-1 text-[11px] text-teal-800 font-medium">
            <Loader2 className="w-3 h-3 animate-spin shrink-0" />
            <span>{agentStatus}</span>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="px-3.5 py-2 bg-slate-100/80 border-t border-slate-200 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={isStreaming}
          onClick={() =>
            void sendLivePrompt(
              'I have sharp heel pain every morning when stepping out of bed. What should I do and when is Dr. Tanaka free?'
            )
          }
          className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50 rounded-md border border-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          Heel pain & slots
        </button>
        <button
          type="button"
          disabled={isStreaming}
          onClick={() =>
            void sendLivePrompt(
              'My upper molar is throbbing with cold sensitivity. Who can I see and what is the Dental desk number?'
            )
          }
          className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50 rounded-md border border-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          Molar tooth pain
        </button>
        <button
          type="button"
          disabled={isStreaming}
          onClick={() =>
            void sendLivePrompt(
              'I have mild heart palpitations and want to check Cardiology availability and reception hours.'
            )
          }
          className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50 rounded-md border border-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          Cardiology triage
        </button>
        <button
          type="button"
          disabled={isStreaming}
          onClick={() =>
            void sendLivePrompt(
              'I have had a sinus fever for 5 days. Should I book General Medicine and how should I prepare?'
            )
          }
          className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white hover:bg-teal-50 hover:text-teal-800 disabled:opacity-50 rounded-md border border-slate-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          Sinus fever
        </button>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSendMessage}
        className="flex items-center gap-2 p-3 bg-white border-t border-slate-200"
      >
        <label htmlFor="triage-chat-input" className="sr-only">
          Describe your symptoms or ask a clinic question
        </label>
        <input
          id="triage-chat-input"
          type="text"
          value={inputText}
          disabled={isStreaming}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask about symptoms, open slots, or reception desks..."
          className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={handleStopStreaming}
            aria-label="Stop response"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white transition-colors shrink-0 cursor-pointer"
          >
            <Square className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!inputText.trim()}
            aria-label="Send symptom message"
            className="p-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white transition-colors shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        )}
      </form>
    </aside>
  );
};
