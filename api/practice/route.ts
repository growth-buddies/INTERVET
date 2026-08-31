import { NextResponse } from "next/server";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(request: Request) {
  try {
    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        {
          error: "GROQ_API_KEY is missing",
        },
        {
          status: 500,
        }
      );
    }

    const body = await request.json();

    const {
      situation,
      answers,
      conversation,
      questionNumber,
    } = body;

    if (
      !situation ||
      typeof situation !== "string"
    ) {
      return NextResponse.json(
        {
          error: "Situation is required",
        },
        {
          status: 400,
        }
      );
    }

    const completion =
      await groq.chat.completions.create({
        model: "openai/gpt-oss-20b",

        temperature: 0.9,

        messages: [
          {
            role: "system",
            content: `
You are INTERVET, a realistic and intelligent AI interviewer.

Your job is to conduct a natural interview based on the user's situation.

IMPORTANT:

Do NOT repeat the 5 clarification questions that were asked before the interview.

Do NOT ask boring generic questions repeatedly.

The interview should feel like a real human conversation.

You must understand the user's previous answers and respond naturally.

If the user's answer is irrelevant, confusing, too short, weak, or does not answer the question properly, react naturally.

Examples:

- "I'm not sure I understood that. Could you explain what you mean?"
- "That's interesting, but how does that relate to the question?"
- "Can you give me a specific example?"
- "Take your time. What would you actually do in that situation?"

Do NOT immediately move to a new question after every answer.

First evaluate the user's answer.

Then either:

1. Ask a follow-up question
OR
2. Ask for clarification
OR
3. React naturally and move to a new relevant question.

The questions must depend on:

- The user's original situation
- Previous clarification answers
- Previous interview conversation

Make the interviewer intelligent, professional, natural, slightly emotionally expressive, and conversational.

Return ONLY valid JSON.

Use EXACTLY this format:

{
  "response": "Natural response to the user's previous answer",
  "question": "The next interview question"
}

Do not use markdown.
Do not use code blocks.
Do not add any extra text.
            `,
          },

          {
            role: "user",
            content: JSON.stringify({
              situation,
              clarificationAnswers: answers || [],
              conversation: conversation || [],
              questionNumber: questionNumber || 1,
            }),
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

    const cleanContent = content
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let result;

    try {
      result = JSON.parse(cleanContent);
    } catch {
      console.error(
        "Invalid Groq response:",
        content
      );

      return NextResponse.json(
        {
          error:
            "AI returned invalid JSON",
        },
        {
          status: 500,
        }
      );
    }

    if (
      !result ||
      typeof result.response !== "string" ||
      typeof result.question !== "string" ||
      !result.question.trim()
    ) {
      console.error(
        "Invalid interview result:",
        result
      );

      return NextResponse.json(
        {
          error:
            "AI returned an invalid interview question",
        },
        {
          status: 500,
        }
      );
    }

    return NextResponse.json({
      response: result.response.trim(),
      question: result.question.trim(),
    });

  } catch (error) {
    console.error(
      "INTERVET practice error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate interview question",
      },
      {
        status: 500,
      }
    );
  }
}