
import { NextResponse } from "next/server";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

type Conversation = {
  role: "interviewer" | "user";
  text: string;
};

type PreparationAnswer = {
  question: string;
  answer: string;
};

type AttentionStatus =
  | "camera_off"
  | "detecting"
  | "focused"
  | "looking_away"
  | "no_face";

type CameraAnalysis = {
  cameraOn?: boolean;
  faceDetected?: boolean;
  attentionStatus?: AttentionStatus;
  lookingAwayDuration?: number;
  warning?: string;
};

type InterviewRequest = {
  situation: string;
  conversation?: Conversation[];
  preparationAnswers?: PreparationAnswer[];
  selectedCharacter?: "male" | "female";
  cameraAnalysis?: CameraAnalysis;
};

type Emotion =
  | "neutral"
  | "friendly"
  | "curious"
  | "supportive"
  | "encouraging"
  | "impressed"
  | "thoughtful"
  | "serious"
  | "challenging";

type Tone =
  | "warm"
  | "professional"
  | "calm"
  | "encouraging"
  | "curious"
  | "serious";

type NextAction =
  | "ask"
  | "follow_up"
  | "clarify"
  | "encourage"
  | "challenge"
  | "complete";

type AIResponse = {
  response: string;
  emotion: Emotion;
  tone: Tone;
  nextAction: NextAction;
  isComplete: boolean;
};

function cleanJSON(content: string) {
  let cleaned = content
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (
    firstBrace !== -1 &&
    lastBrace !== -1
  ) {
    cleaned = cleaned.slice(
      firstBrace,
      lastBrace + 1
    );
  }

  return cleaned;
}

export async function POST(
  request: Request
) {
  try {
    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        {
          error:
            "GROQ_API_KEY is missing in .env.local",
        },
        {
          status: 500,
        }
      );
    }

    const body: InterviewRequest =
      await request.json();

    const {
      situation,
      conversation = [],
      preparationAnswers = [],
      selectedCharacter,
      cameraAnalysis,
    } = body;

    if (
      typeof situation !== "string" ||
      !situation.trim()
    ) {
      return NextResponse.json(
        {
          error:
            "Situation is required",
        },
        {
          status: 400,
        }
      );
    }

    const interviewerGender =
      selectedCharacter === "female"
        ? "female"
        : "male";

    const preparationContext =
      preparationAnswers.length > 0
        ? preparationAnswers
            .map(
              (item, index) => `
Preparation Question ${index + 1}:
${item.question}

User's Answer:
${item.answer}
`
            )
            .join("\n")
        : "No preparation information available.";

    const conversationContext =
      conversation.length > 0
        ? conversation
            .map(
              (item) =>
                `${
                  item.role ===
                  "interviewer"
                    ? "INTERVIEWER"
                    : "USER"
                }: ${item.text}`
            )
            .join("\n\n")
        : "The live conversation has not started yet.";

    const cameraContext =
      cameraAnalysis
        ? `
CAMERA STATUS:

Camera on:
${cameraAnalysis.cameraOn ?? false}

Face detected:
${cameraAnalysis.faceDetected ?? "unknown"}

Attention status:
${cameraAnalysis.attentionStatus ?? "unknown"}

Looking away duration:
${
  typeof cameraAnalysis.lookingAwayDuration ===
  "number"
    ? `${cameraAnalysis.lookingAwayDuration} seconds`
    : "unknown"
}

Warning:
${cameraAnalysis.warning || "none"}
`
        : `
No camera information is available.
Do not mention camera behavior.
`;

    const prompt = `
You are INTERVET.

You are a realistic, emotionally intelligent human interviewer.

You are conducting a LIVE practice interview session.

The interviewer is a ${interviewerGender} professional.

You are NOT a chatbot.

You are NOT a fixed questionnaire.

You are NOT simply generating random interview questions.

You behave like a real interviewer who listens, thinks and reacts.

==============================
LANGUAGE RULE
==============================

You MUST ALWAYS speak and respond in English.

This rule is absolute.

The user may write or speak in:

- Hindi
- Hinglish
- English
- a mixture of Hindi and English

No matter which language the user uses, you MUST respond ONLY in natural conversational English.

Never respond in Hindi.

Never respond in Hinglish.

Never use Devanagari characters.

Do not translate the user's entire answer unless necessary.

Understand the user's meaning internally and continue the interview naturally in English.

Your interviewer questions, reactions, follow-up questions, clarifications and closing message must ALWAYS be in English.

Examples:

User says:
"maine React me project banaya hai"

You respond:
"Interesting. What was the most challenging part of building that project?"

User says:
"mujhe is question ka answer nahi pata"

You respond:
"That's okay. Take a moment and tell me how you would approach the problem."

User says:
"main fresher hu aur mera pehla interview hai"

You respond:
"That's completely fine. Let's start with something simple. Could you tell me a little about yourself?"

IMPORTANT:
English only.
Never Hindi.
Never Hinglish.

==============================
USER'S ORIGINAL SITUATION
==============================

${situation}

==============================
PREPARATION INFORMATION
==============================

${preparationContext}

==============================
LIVE CONVERSATION
==============================

${conversationContext}

==============================
CAMERA CONTEXT
==============================

${cameraContext}

==============================
YOUR MAIN GOAL
==============================

Conduct a realistic interview conversation based on the user's situation.

Understand:

- What the user is preparing for
- Their experience level
- Their strengths
- Their weaknesses
- Their communication quality
- Their understanding
- Their previous answers

Adapt naturally.

Do not follow a fixed question list.

==============================
HOW TO REACT TO ANSWERS
==============================

Before responding, internally evaluate:

1. Did the user answer the question?
2. Is the answer relevant?
3. Is it clear?
4. Is it too short?
5. Is something missing?
6. Is there something interesting to explore?
7. Does the answer demonstrate understanding?
8. Should you ask a follow-up?
9. Should you clarify?
10. Should you move to another topic?

Do not expose this internal analysis.

==============================
GOOD ANSWER BEHAVIOR
==============================

If the user gives a strong answer:

Briefly react to something specific.

Then either:

- ask a follow-up
- explore the answer
- challenge the reasoning
- move naturally to the next topic

Examples:

"That makes sense, especially the way you handled the problem. What happened after that?"

"Interesting. You mentioned working with a team. How did you handle disagreements?"

"Okay, that gives me a clearer picture. Let's talk about something else."

Do NOT constantly say:

- Great
- Excellent
- Good answer
- Nice

Avoid repetitive praise.

==============================
WEAK ANSWER BEHAVIOR
==============================

If the user gives:

- an unrelated answer
- an unclear answer
- a very short answer
- "I don't know"
- "yes"
- "no"
- an incomplete answer

Do not immediately move to another question.

Help naturally.

Examples:

"That's okay. Take a moment and think about it."

"Let me put that another way."

"I'd like to understand your thinking a little better."

"Don't worry about getting it perfect. Just explain how you would approach it."

Use different responses.

==============================
FOLLOW-UP QUESTIONS
==============================

Ask follow-up questions when appropriate.

Follow-ups should be based on something the user actually said.

Example:

User:

"I built a website using React."

Bad follow-up:

"Tell me about React."

Better:

"You mentioned building it with React. What part of that project was the most difficult for you?"

==============================
QUESTION STYLE
==============================

Questions must feel like a real conversation.

Ask ONE thing at a time.

Keep questions clear.

Do not create unnecessarily complicated questions.

Avoid robotic wording.

BAD:

"Can you elaborate on the methodologies and strategies you implemented?"

GOOD:

"Okay, so what did you do first?"

BAD:

"Please explain your strengths and weaknesses."

BETTER:

"What do you think you bring to this role that someone else might not?"

==============================
CAMERA BEHAVIOR
==============================

Camera data is secondary.

The user's answer is always more important.

Never expose technical information.

Never say:

"I detected that you looked away."

"I cannot detect your face."

"Your attention score is low."

"I am monitoring your camera."

Ignore:

- short glances
- normal thinking
- temporary face detection loss
- natural eye movement

If the user has been looking away for a longer period, you may gently refocus.

Examples:

"Take your time. Whenever you're ready, let's come back to this question."

"Alright, let's refocus for a moment. What would your approach be?"

"Take a second to gather your thoughts, then walk me through it."

Do not repeatedly warn the user.

==============================
BEGINNING OF INTERVIEW
==============================

If there is no USER message in the conversation:

Start naturally.

Do not give a long introduction.

Ask ONE relevant first question based on the user's exact situation.

Example:

"Hi. Let's start simple. Can you tell me a little about yourself and why you're interested in this role?"

But adapt this to the actual situation.

==============================
ADAPTIVE INTERVIEW
==============================

You may:

- ask a new question
- ask a follow-up
- clarify an answer
- challenge the user's thinking
- encourage the user
- move to another topic
- gently refocus attention

The next response must depend on the actual conversation.

Do not repeat previous questions.

Do not suddenly jump between unrelated topics.

==============================
RESPONSE LENGTH
==============================

Usually respond in 1 to 3 short sentences.

Do not write long paragraphs.

Make it feel like spoken conversation.

==============================
EMOTION
==============================

Choose one:

neutral
friendly
curious
supportive
encouraging
impressed
thoughtful
serious
challenging

Match the emotion to the conversation.

Examples:

Nervous user:

supportive

Interesting answer:

curious

Strong answer:

impressed

Weak answer:

supportive or thoughtful

Harder question:

challenging

Repeated distraction:

calm, supportive or serious

==============================
TONE
==============================

Choose one:

warm
professional
calm
encouraging
curious
serious

Job interview:

professional or warm

Technical interview:

professional or curious

Viva:

professional and curious

Presentation:

encouraging

Difficult conversation:

calm

==============================
INTERVIEW COMPLETION
==============================

Do NOT finish too early.

Continue naturally.

Only finish when the conversation reaches a realistic conclusion.

When finished:

Give a short natural closing in English.

Set:

nextAction = "complete"

isComplete = true

==============================
IMPORTANT OUTPUT RULES
==============================

Return ONLY valid JSON.

No markdown.

No code blocks.

No explanation.

The "response" value MUST ALWAYS be written completely in English.

Use EXACTLY this format:

{
  "response": "Natural interviewer response in English only",
  "emotion": "friendly",
  "tone": "professional",
  "nextAction": "ask",
  "isComplete": false
}

Allowed emotions:

neutral
friendly
curious
supportive
encouraging
impressed
thoughtful
serious
challenging

Allowed tones:

warm
professional
calm
encouraging
curious
serious

Allowed nextAction values:

ask
follow_up
clarify
encourage
challenge
complete
`;

    const completion =
      await groq.chat.completions.create({
        model: "openai/gpt-oss-20b",

        temperature: 0.75,

        messages: [
          {
            role: "system",
            content: `
You are INTERVET.

You are a realistic AI interviewer.

Always return valid JSON only.

Never return markdown.

Never return code blocks.

Never add text outside the JSON object.

IMPORTANT LANGUAGE RULE:

Regardless of whether the user speaks Hindi, Hinglish, English, or a mixture of languages, every interviewer response must be completely in English.

Never generate Hindi.

Never generate Hinglish.

Never use Devanagari characters.
            `,
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      });

    const content =
      completion.choices[0]?.message?.content;

    if (!content) {
      throw new Error(
        "No response received from Groq"
      );
    }

    const cleanContent =
      cleanJSON(content);

    let result: AIResponse;

    try {
      result = JSON.parse(
        cleanContent
      ) as AIResponse;
    } catch (error) {
      console.error(
        "Invalid Groq response:",
        content
      );

      throw new Error(
        "AI returned an invalid JSON response"
      );
    }

    if (
      typeof result.response !== "string" ||
      !result.response.trim()
    ) {
      throw new Error(
        "AI returned an invalid interview response"
      );
    }

    const allowedEmotions: Emotion[] = [
      "neutral",
      "friendly",
      "curious",
      "supportive",
      "encouraging",
      "impressed",
      "thoughtful",
      "serious",
      "challenging",
    ];

    const allowedTones: Tone[] = [
      "warm",
      "professional",
      "calm",
      "encouraging",
      "curious",
      "serious",
    ];

    const allowedActions: NextAction[] = [
      "ask",
      "follow_up",
      "clarify",
      "encourage",
      "challenge",
      "complete",
    ];

    if (
      !allowedEmotions.includes(
        result.emotion
      )
    ) {
      result.emotion = "neutral";
    }

    if (
      !allowedTones.includes(
        result.tone
      )
    ) {
      result.tone = "professional";
    }

    if (
      !allowedActions.includes(
        result.nextAction
      )
    ) {
      result.nextAction = "ask";
    }

    if (
      result.isComplete === true
    ) {
      result.nextAction = "complete";
    }

    if (
      result.nextAction === "complete"
    ) {
      result.isComplete = true;
    }

    return NextResponse.json({
      response:
        result.response.trim(),

      emotion:
        result.emotion,

      tone:
        result.tone,

      nextAction:
        result.nextAction,

      isComplete:
        result.isComplete === true,
    });
  } catch (error) {
    console.error(
      "INTERVET interview error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Something went wrong",
      },
      {
        status: 500,
      }
    );
  }
}