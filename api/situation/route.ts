import { NextResponse } from "next/server";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

type AIResult = {
  understanding: string;
  questions: string[];
};

export async function POST(request: Request) {
  try {
    // Check API key
    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        {
          error: "GROQ_API_KEY is missing in .env.local",
        },
        {
          status: 500,
        }
      );
    }

    // Get situation from frontend
    const body = await request.json();
    const situation = body?.situation;

    // Validate situation
    if (
      typeof situation !== "string" ||
      !situation.trim()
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

    // Send request to GROQ API
    const completion =
      await groq.chat.completions.create({
        model: "openai/gpt-oss-20b",

        temperature: 0.7,

        messages: [
          {
            role: "system",
            content: `
You are INTERVET, an intelligent AI preparation assistant.

The user will describe an upcoming real-life situation. It could be:

- A job interview
- A presentation
- A viva
- An important meeting
- Talking to a senior
- A difficult conversation
- A college interview
- A client meeting
- Any other important situation

Your job is to carefully understand the user's situation.

Then generate EXACTLY 5 useful clarification questions.

The questions should help you understand:

1. The context, company, person, or environment involved
2. The user's role or purpose
3. Whether this is their first experience
4. What type of interaction or situation will happen
5. What the user is most concerned or nervous about

The questions should be natural, helpful, and relevant to the user's specific situation.

IMPORTANT RULES:

- Return ONLY valid JSON
- Do NOT use markdown
- Do NOT use \`\`\`json
- Do NOT add explanations before the JSON
- Do NOT add explanations after the JSON
- Generate exactly 5 questions

Use exactly this format:

{
  "understanding": "A short understanding of the user's situation",
  "questions": [
    "Question 1",
    "Question 2",
    "Question 3",
    "Question 4",
    "Question 5"
  ]
}
            `,
          },
          {
            role: "user",
            content: situation.trim(),
          },
        ],
      });

    const content =
      completion.choices[0]?.message?.content;

    // Check if AI returned something
    if (!content) {
      throw new Error(
        "No response received from Groq"
      );
    }

    // Clean response in case AI sends markdown
    const cleanContent = content
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let result: AIResult;

    try {
      result = JSON.parse(
        cleanContent
      ) as AIResult;
    } catch {
      console.error(
        "Invalid response from Groq:",
        content
      );

      throw new Error(
        "AI returned an invalid response"
      );
    }

    // Validate AI response
    if (
      typeof result.understanding !== "string" ||
      !Array.isArray(result.questions) ||
      result.questions.length !== 5
    ) {
      throw new Error(
        "AI returned an invalid response structure"
      );
    }

    return NextResponse.json({
      understanding: result.understanding,
      questions: result.questions,
    });

  } catch (error) {
    console.error(
      "INTERVET situation error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to analyze situation",
      },
      {
        status: 500,
      }
    );
  }
}