import { courseOutlineAIModel } from "@/configs/AiModel";
import { db } from "@/configs/db";
import { STUDY_MATERIAL_TABLE } from "@/configs/schema";
import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const { courseId, topic, courseType, difficultyLevel, createdBy } =
            await req.json();

        if (
            !courseId ||
            !topic ||
            !courseType ||
            !difficultyLevel ||
            !createdBy
        ) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 },
            );
        }

        const PROMPT = `
        generate a study material for '${topic}' for '${courseType}' 
        and level of Difficulty will be '${difficultyLevel}' 
        with course title, summary of course, List of chapters along with the summary and Emoji icon for each chapter, 
        Topic list in each chapter in JSON format
      `;

        // Generate course layout using AI
        const aiResp = await courseOutlineAIModel.sendMessage(PROMPT);
        const aiResult = JSON.parse(aiResp.response.text());
        const chapters = aiResult?.chapters;

        if (!Array.isArray(chapters) || chapters.length === 0) {
            return NextResponse.json(
                {
                    error: "Invalid AI response",
                    details: "Course outline did not include valid chapters.",
                },
                { status: 502 },
            );
        }

        // Save result along with user input
        const dbResult = await db
            .insert(STUDY_MATERIAL_TABLE)
            .values({
                courseId: courseId,
                courseType: courseType,
                difficultyLevel: difficultyLevel,
                topic: topic,
                createdBy: createdBy,
                courseLayout: aiResult,
                status: "Ready",
            })
            .returning({ resp: STUDY_MATERIAL_TABLE });

        console.log("Course created:", dbResult[0].resp);

        return NextResponse.json({
            result: dbResult[0],
            noteGenerationMode: "on-demand",
        });
    } catch (error) {
        console.error("Error in generate-course-outline:", error);

        const errorMessage = error?.message || "Unknown error";
        const isModelNotFoundError =
            errorMessage.includes("404") &&
            (errorMessage.toLowerCase().includes("model") ||
                errorMessage.toLowerCase().includes("not found"));
        const isQuotaError =
            errorMessage.includes("429") ||
            errorMessage.toLowerCase().includes("quota") ||
            errorMessage.toLowerCase().includes("too many requests");

        if (isModelNotFoundError) {
            return NextResponse.json(
                {
                    error: "Gemini model not available",
                    details:
                        "Configured GEMINI_MODEL is not supported for this API key/version. Try gemini-2.0-flash or another model available in your project.",
                },
                { status: 400 },
            );
        }

        if (isQuotaError) {
            return NextResponse.json(
                {
                    error: "Gemini quota exceeded",
                    details:
                        "Your Gemini API key hit quota/rate limits. Retry later or update key/billing in Google AI Studio.",
                },
                { status: 429 },
            );
        }

        return NextResponse.json(
            { error: "Internal Server Error", details: errorMessage },
            { status: 500 },
        );
    }
}
