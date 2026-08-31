import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import { writeFile, mkdir, readFile, rm } from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";
import ffmpeg from "fluent-ffmpeg";

export const runtime = "nodejs";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

type Severity = "high" | "medium" | "low";

type VideoAnalysisResult = {
  overallScore: number;
  confidence: number;
  bodyLanguage: number;
  posture: number;
  eyeContact: number;
  facialExpression: number;
  communication: number;

  summary: string;

  strengths: string[];

  improvements: string[];

  issues: {
    title: string;
    severity: Severity;
    description: string;
    recommendation: string;
  }[];
};

function cleanJSON(content: string) {
  let cleaned = content
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1) {
    cleaned = cleaned.slice(
      firstBrace,
      lastBrace + 1
    );
  }

  return cleaned;
}

function clampScore(value: unknown) {
  const score =
    typeof value === "number"
      ? value
      : Number(value);

  if (!Number.isFinite(score)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(
      100,
      Math.round(score)
    )
  );
}

function extractFrames(
  videoPath: string,
  outputDir: string
): Promise<string[]> {
  return new Promise(
    (resolve, reject) => {
      ffmpeg(videoPath)
        .on("end", async () => {
          try {
            const files =
              await Promise.all(
                [1, 2, 3, 4, 5, 6].map(
                  async (index) =>
                    path.join(
                      outputDir,
                      `frame-${index}.jpg`
                    )
                )
              );

            resolve(files);
          } catch (error) {
            reject(error);
          }
        })
        .on("error", reject)
        .screenshots({
          count: 6,
          folder: outputDir,
          filename: "frame-%i.jpg",
          size: "1280x?",
        });
    }
  );
}

export async function POST(
  request: Request
) {
  let tempDir = "";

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

    const formData =
      await request.formData();

    const video =
      formData.get("video");

    if (!(video instanceof File)) {
      return NextResponse.json(
        {
          error:
            "Video file is required",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !video.type.startsWith(
        "video/"
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Please upload a valid video file",
        },
        {
          status: 400,
        }
      );
    }

    const maxSize =
      100 * 1024 * 1024;

    if (video.size > maxSize) {
      return NextResponse.json(
        {
          error:
            "Video must be smaller than 100MB",
        },
        {
          status: 400,
        }
      );
    }

    const id =
      crypto.randomUUID();

    tempDir =
      path.join(
        os.tmpdir(),
        `intervet-${id}`
      );

    await mkdir(
      tempDir,
      {
        recursive: true,
      }
    );

    const extension =
      video.name
        .split(".")
        .pop() || "mp4";

    const videoPath =
      path.join(
        tempDir,
        `input.${extension}`
      );

    const buffer =
      Buffer.from(
        await video.arrayBuffer()
      );

    await writeFile(
      videoPath,
      buffer
    );

    const framePaths =
      await extractFrames(
        videoPath,
        tempDir
      );

    const images: string[] = [];

    for (
      const framePath of framePaths
    ) {
      try {
        const imageBuffer =
          await readFile(framePath);

        images.push(
          imageBuffer.toString(
            "base64"
          )
        );
      } catch {
        // Skip missing frame
      }
    }

    if (images.length === 0) {
      throw new Error(
        "Unable to extract frames from this video"
      );
    }

    const imageContent =
      images.map((image) => ({
        type: "image_url" as const,
        image_url: {
          url:
            `data:image/jpeg;base64,${image}`,
        },
      }));

    const completion =
      await groq.chat.completions.create({
        model:
          "meta-llama/llama-4-scout-17b-16e-instruct",

        temperature: 0.3,

        messages: [
          {
            role: "system",
            content: `
You are INTERVET's professional video
performance analysis engine.

You are analyzing multiple frames extracted
from the SAME interview or presentation video.

Your job is to evaluate ONLY what is visibly
supported by the frames.

Analyze:

1. Confidence
2. Body language
3. Posture
4. Eye contact / camera engagement
5. Facial expression
6. Overall communication presence

IMPORTANT:

- Do not invent observations.
- Do not claim to know audio quality from images.
- "Communication" means visible communication
  presence only.
- Use the variation across frames to identify
  consistency.
- If the face or body is not visible enough,
  reduce confidence in that category instead
  of inventing details.
- Scores must be realistic and not artificially
  positive.
- Return exactly 3 to 5 strengths.
- Return exactly 3 to 5 improvements.
- Return exactly 2 to 4 issues.

Return ONLY valid JSON.

No markdown.
No code block.
No explanation outside JSON.

Use exactly this structure:

{
  "overallScore": 0,
  "confidence": 0,
  "bodyLanguage": 0,
  "posture": 0,
  "eyeContact": 0,
  "facialExpression": 0,
  "communication": 0,
  "summary": "",
  "strengths": [
    ""
  ],
  "improvements": [
    ""
  ],
  "issues": [
    {
      "title": "",
      "severity": "low",
      "description": "",
      "recommendation": ""
    }
  ]
}

All scores must be integers from 0 to 100.

Severity must only be:

high
medium
low
            `,
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `
Analyze these sequential video frames.

Compare the person across frames.

Focus on posture consistency,
body positioning, facial expression,
apparent confidence and camera engagement.

Return the JSON analysis only.
                `,
              },
              ...imageContent,
            ],
          },
        ],
      });

    const content =
      completion
        .choices[0]
        ?.message
        ?.content;

    if (!content) {
      throw new Error(
        "No response received from Groq"
      );
    }

    let result:
      | VideoAnalysisResult
      | null = null;

    try {
      result = JSON.parse(
        cleanJSON(content)
      );
    } catch {
      console.error(
        "Invalid Groq response:",
        content
      );

      throw new Error(
        "AI returned invalid analysis data"
      );
    }

    if (!result) {
      throw new Error(
        "Analysis result is empty"
      );
    }

    const allowedSeverity:
      Severity[] = [
        "high",
        "medium",
        "low",
      ];

    const cleanedResult:
      VideoAnalysisResult = {
        overallScore:
          clampScore(
            result.overallScore
          ),

        confidence:
          clampScore(
            result.confidence
          ),

        bodyLanguage:
          clampScore(
            result.bodyLanguage
          ),

        posture:
          clampScore(
            result.posture
          ),

        eyeContact:
          clampScore(
            result.eyeContact
          ),

        facialExpression:
          clampScore(
            result.facialExpression
          ),

        communication:
          clampScore(
            result.communication
          ),

        summary:
          typeof result.summary ===
          "string"
            ? result.summary
            : "Video analysis completed.",

        strengths:
          Array.isArray(
            result.strengths
          )
            ? result.strengths
                .filter(
                  (item) =>
                    typeof item ===
                    "string"
                )
                .slice(0, 5)
            : [],

        improvements:
          Array.isArray(
            result.improvements
          )
            ? result.improvements
                .filter(
                  (item) =>
                    typeof item ===
                    "string"
                )
                .slice(0, 5)
            : [],

        issues:
          Array.isArray(
            result.issues
          )
            ? result.issues
                .filter(
                  (issue) =>
                    issue &&
                    typeof issue.title ===
                      "string"
                )
                .slice(0, 4)
                .map((issue) => ({
                  title:
                    issue.title,

                  severity:
                    allowedSeverity.includes(
                      issue.severity
                    )
                      ? issue.severity
                      : "medium",

                  description:
                    typeof issue.description ===
                    "string"
                      ? issue.description
                      : "",

                  recommendation:
                    typeof issue.recommendation ===
                    "string"
                      ? issue.recommendation
                      : "",
                }))
            : [],
      };

    return NextResponse.json(
      cleanedResult
    );
  } catch (error) {
    console.error(
      "VIDEO ANALYSIS ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to analyze video",
      },
      {
        status: 500,
      }
    );
  } finally {
    if (tempDir) {
      try {
        await rm(
          tempDir,
          {
            recursive: true,
            force: true,
          }
        );
      } catch (error) {
        console.error(
          "Temp cleanup error:",
          error
        );
      }
    }
  }
}