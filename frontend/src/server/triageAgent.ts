import {
  Content,
  FunctionDeclaration,
  GoogleGenAI,
  Part,
  ThinkingLevel,
  Type,
} from '@google/genai';

export interface TriageDoctorContext {
  id: string;
  name: string;
  credentials: string;
  specialty: 'Orthopedics' | 'Dental' | 'General' | 'Cardiology';
  subspecialty: string;
  room: string;
  openSlots: { day: string; dateLabel: string; timeSlot: string; displayTime: string }[];
}

export interface TriageDepartmentContext {
  id: string;
  specialty: 'Orthopedics' | 'Dental' | 'General' | 'Cardiology';
  departmentName: string;
  wingLocation: string;
  mainPhone: string;
  extension: string;
  deskHoursLabel: string;
  routingStatus: string;
  activeCoordinatorName: string | null;
}

export interface TriageClinicContext {
  doctors: TriageDoctorContext[];
  departments: TriageDepartmentContext[];
}

export interface TriageChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface TriageActionPayload {
  specialty: 'Orthopedics' | 'Dental' | 'General' | 'Cardiology';
  doctorId: string;
  doctorName: string;
  actionLabel: string;
  symptomSummary: string;
  urgency: 'routine' | 'soon' | 'urgent';
  nextOpenSlot?: {
    day: string;
    dateLabel: string;
    timeSlot: string;
    displayTime: string;
  };
  deskPhone?: string;
  deskExtension?: string;
}

export type TriageStreamEvent =
  | { type: 'status'; message: string }
  | { type: 'delta'; text: string }
  | { type: 'action'; action: TriageActionPayload }
  | { type: 'sources'; sources: GroundingSource[] }
  | { type: 'done' }
  | { type: 'error'; error: string };

const checkSpecialistAvailabilityTool: FunctionDeclaration = {
  name: 'checkSpecialistAvailability',
  description:
    'Look up live specialist doctors and open appointment slots in ReserveSync Care for a specific clinical specialty, and attach a one-click booking/schedule card to the patient chat.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      specialty: {
        type: Type.STRING,
        description:
          'Clinical specialty matching the patient symptoms. Must be one of: Orthopedics, Dental, General, Cardiology.',
      },
      symptomSummary: {
        type: Type.STRING,
        description:
          'Brief 4–12 word summary of the patient symptoms for pre-filling the booking intake form.',
      },
      urgency: {
        type: Type.STRING,
        description: 'Clinical triage urgency level: routine, soon, or urgent.',
      },
    },
    required: ['specialty', 'symptomSummary', 'urgency'],
  },
};

const getDepartmentDeskInfoTool: FunctionDeclaration = {
  name: 'getDepartmentDeskInfo',
  description:
    'Look up live direct phone number, extension, operating hours, and on-duty receptionist routing status for a specific specialty reception desk.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      specialty: {
        type: Type.STRING,
        description:
          'Specialty reception desk to look up. Must be one of: Orthopedics, Dental, General, Cardiology.',
      },
    },
    required: ['specialty'],
  },
};

function normalizeSpecialty(
  raw: unknown
): 'Orthopedics' | 'Dental' | 'General' | 'Cardiology' {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('ortho')) return 'Orthopedics';
  if (s.includes('dent')) return 'Dental';
  if (s.includes('cardio') || s.includes('heart')) return 'Cardiology';
  return 'General';
}

function normalizeUrgency(raw: unknown): 'routine' | 'soon' | 'urgent' {
  const u = String(raw ?? '').toLowerCase();
  if (u === 'urgent' || u === 'emergency') return 'urgent';
  if (u === 'soon' || u === 'moderate') return 'soon';
  return 'routine';
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable the live triage agent.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(clinicContext: TriageClinicContext): string {
  const rosterSummary = clinicContext.doctors
    .map(
      (doc) =>
        `- ${doc.name} (${doc.credentials}) | Specialty: ${doc.specialty} | Focus: ${doc.subspecialty} | Location: ${doc.room} | Open slots this week: ${doc.openSlots.length}`
    )
    .join('\n');

  const deskSummary = clinicContext.departments
    .map(
      (dept) =>
        `- ${dept.specialty} Desk (${dept.departmentName}): ${dept.mainPhone} Ext. ${dept.extension} | Hours: ${dept.deskHoursLabel} | Live Status: ${dept.routingStatus}${
          dept.activeCoordinatorName ? ` (${dept.activeCoordinatorName})` : ''
        }`
    )
    .join('\n');

  return [
    'You are the live Real-Time Clinical Triage & Scheduling Agent for ReserveSync Care (San Francisco Medical Pavilion).',
    'Your role is to help patients understand which clinic specialty fits their symptoms, check live doctor availability, share up-to-date grounded medical preparation guidance via Google Search when helpful, and connect patients to the right specialty reception desk.',
    '',
    'AVAILABLE CLINIC SPECIALISTS:',
    rosterSummary || '(No doctors provided)',
    '',
    'SPECIALTY RECEPTION DESKS:',
    deskSummary || '(No desks provided)',
    '',
    'STRICT CLINICAL & OPERATIONAL GUIDELINES:',
    '1. Safety First: If a patient describes potential life-threatening emergency symptoms (crushing/radiating chest pain, severe shortness of breath, sudden facial droop/weakness/slurred speech, severe uncontrolled bleeding, or anaphylaxis), immediately instruct them to call 911 or go to the nearest emergency room first.',
    '2. Never issue a definitive medical diagnosis; provide helpful educational possibilities and emphasize physician evaluation.',
    '3. Whenever the patient describes symptoms, asks who to see, or asks about appointment times, ALWAYS call `checkSpecialistAvailability` with the best-matching specialty so the chat UI displays live one-click booking and schedule cards.',
    '4. Whenever the patient asks to speak to a receptionist, asks for a phone number, asks about desk hours, or needs live call assistance, ALWAYS call `getDepartmentDeskInfo` for that specialty.',
    '5. Use Google Search grounding when up-to-date medical guidance, symptom preparation tips, or clinical terminology context improves the patient answer.',
    '6. Keep replies clear, warm, structured, and concise (roughly 2 to 5 sentences or short scannable bullet points) suitable for a floating patient chat widget. Mention concrete open time slots and direct desk numbers returned by your tools.',
  ].join('\n');
}

export async function streamTriageAgent(
  history: TriageChatHistoryItem[],
  clinicContext: TriageClinicContext,
  emit: (event: TriageStreamEvent) => void
): Promise<void> {
  const ai = createGeminiClient();
  const systemInstruction = buildSystemInstruction(clinicContext);

  const tools = [
    {
      functionDeclarations: [
        checkSpecialistAvailabilityTool,
        getDepartmentDeskInfoTool,
      ],
    },
  ];

  const contents: Content[] = history
    .filter((m) => m.text && m.text.trim().length > 0)
    .slice(-6)
    .map((m) => ({
      role: m.role,
      parts: [{ text: m.text.trim() }],
    }));

  if (contents.length === 0) {
    throw new Error('Please enter a message describing your symptoms or question.');
  }

  const seenSourceUris = new Set<string>();
  const collectedSources: GroundingSource[] = [];
  let emittedAction: TriageActionPayload | null = null;

  const MAX_TOOL_ROUNDS = 3;

  const preferredModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite';
  const candidateModels = Array.from(
    new Set([
      preferredModel.includes('2.5') || preferredModel.includes('hydrogen')
        ? 'gemini-3.1-flash-lite'
        : preferredModel,
      'gemini-3.1-flash-lite',
      'gemini-3.5-flash',
      'gemini-flash-latest',
      'gemini-3.8-flash',
    ])
  );

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    if (round === 0) {
      emit({ type: 'status', message: 'Analyzing symptoms & checking clinic schedule...' });
    }

    let stream: any = null;
    let roundParts: Part[] = [];
    let roundFunctionCalls: { id?: string; name: string; args: Record<string, unknown> }[] = [];
    let roundSuccess = false;
    let lastError: unknown = null;

    for (const candModel of candidateModels) {
      try {
        stream = await ai.models.generateContentStream({
          model: candModel,
          contents,
          config: {
            systemInstruction,
            tools,
          },
        });

        roundParts = [];
        roundFunctionCalls = [];

        for await (const chunk of stream) {
          // Collect grounding web sources from Google Search
          const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(groundingChunks)) {
            for (const gChunk of groundingChunks) {
              const web = gChunk?.web;
              if (web?.uri && !seenSourceUris.has(web.uri)) {
                seenSourceUris.add(web.uri);
                collectedSources.push({
                  title: web.title || web.uri,
                  uri: web.uri,
                });
              }
            }
          }

          const candidateParts = chunk.candidates?.[0]?.content?.parts;
          if (Array.isArray(candidateParts)) {
            for (const part of candidateParts) {
              roundParts.push(part);
              if (part.text) {
                emit({ type: 'delta', text: part.text });
              }
              if (part.functionCall?.name) {
                roundFunctionCalls.push({
                  id: part.functionCall.id,
                  name: part.functionCall.name,
                  args: (part.functionCall.args as Record<string, unknown>) ?? {},
                });
              }
            }
          }
        }

        roundSuccess = true;
        break;
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || err);
        const isTemporary =
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('high demand') ||
          msg.includes('ECONNRESET') ||
          msg.includes('429');

        if (isTemporary && candModel !== candidateModels[candidateModels.length - 1]) {
          console.warn(
            `[ReserveSync Triage] Model ${candModel} busy (503/high demand). Automatically trying ${candidateModels[candidateModels.indexOf(candModel) + 1]}...`
          );
          emit({
            type: 'status',
            message: 'High clinic traffic — switching to alternate fast model...',
          });
          continue;
        }
        throw err;
      }
    }

    if (!roundSuccess) {
      throw lastError;
    }

    // If no custom function calls were requested, we're done!
    if (roundFunctionCalls.length === 0) {
      break;
    }

    // Preserve full model turn parts (including server-side tool invocations & thought signatures)
    contents.push({
      role: 'model',
      parts: roundParts,
    });

    const responseParts: Part[] = [];

    for (const call of roundFunctionCalls) {
      if (call.name === 'checkSpecialistAvailability') {
        const specialty = normalizeSpecialty(call.args.specialty);
        const symptomSummary = String(call.args.symptomSummary || 'Clinical consultation').slice(
          0,
          140
        );
        const urgency = normalizeUrgency(call.args.urgency);

        emit({
          type: 'status',
          message: `Checking live ${specialty} specialist availability...`,
        });

        const matchedDoctor =
          clinicContext.doctors.find((d) => d.specialty === specialty) ??
          clinicContext.doctors[0];
        const matchedDept = clinicContext.departments.find((d) => d.specialty === specialty);

        const doctorSlots = Array.isArray(matchedDoctor?.openSlots) ? matchedDoctor.openSlots : [];
        const nextSlots = doctorSlots.slice(0, 5);

        if (matchedDoctor) {
          emittedAction = {
            specialty,
            doctorId: matchedDoctor.id,
            doctorName: matchedDoctor.name,
            actionLabel: `View ${specialty} Available Times →`,
            symptomSummary,
            urgency,
            nextOpenSlot: nextSlots[0],
            deskPhone: matchedDept?.mainPhone,
            deskExtension: matchedDept?.extension,
          };
          emit({ type: 'action', action: emittedAction });
        }

        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: {
              specialty,
              doctor: matchedDoctor
                ? {
                    id: matchedDoctor.id,
                    name: matchedDoctor.name,
                    credentials: matchedDoctor.credentials,
                    subspecialty: matchedDoctor.subspecialty,
                    room: matchedDoctor.room,
                    totalOpenSlotsThisWeek: doctorSlots.length,
                    nextAvailableSlots: nextSlots,
                  }
                : null,
              departmentDesk: matchedDept ?? null,
            },
          },
        });
      } else if (call.name === 'getDepartmentDeskInfo') {
        const specialty = normalizeSpecialty(call.args.specialty);
        emit({
          type: 'status',
          message: `Checking live ${specialty} reception desk routing...`,
        });

        const matchedDept =
          clinicContext.departments.find((d) => d.specialty === specialty) ??
          clinicContext.departments[0];
        const matchedDoctor =
          clinicContext.doctors.find((d) => d.specialty === specialty) ??
          clinicContext.doctors[0];
        const doctorSlots = Array.isArray(matchedDoctor?.openSlots) ? matchedDoctor.openSlots : [];

        if (!emittedAction && matchedDoctor && matchedDept) {
          emittedAction = {
            specialty,
            doctorId: matchedDoctor.id,
            doctorName: matchedDoctor.name,
            actionLabel: `View ${specialty} Available Times →`,
            symptomSummary: `${specialty} reception inquiry`,
            urgency: 'routine',
            nextOpenSlot: doctorSlots[0],
            deskPhone: matchedDept.mainPhone,
            deskExtension: matchedDept.extension,
          };
          emit({ type: 'action', action: emittedAction });
        }

        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: {
              departmentDesk: matchedDept ?? null,
            },
          },
        });
      } else {
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: { error: `Unknown tool: ${call.name}` },
          },
        });
      }
    }

    contents.push({
      role: 'user',
      parts: responseParts,
    });
  }

  if (collectedSources.length > 0) {
    emit({ type: 'sources', sources: collectedSources.slice(0, 5) });
  }

  emit({ type: 'done' });
}
