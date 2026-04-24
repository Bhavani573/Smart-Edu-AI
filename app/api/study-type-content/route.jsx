import { db } from "@/configs/db";
import { STUDY_TYPE_CONTENT_TABLE } from "@/configs/schema";
import {
    GenerateQnAAiModel,
    GenerateQuizAiModel,
    GenerateStudyTypeContentAiModel,
} from "@/configs/AiModel";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req) {
    const { chapters, courseId, type } = await req.json();
    const PROMPT =
        type === "Flashcard"
            ? "Generate the flashcard on topic: " +
              chapters +
              " in JSON format with front and back content, Maximum15"
            : type === "Quiz"
              ? "Generate Quiz on topic: " +
                chapters +
                " with questions and options along with the answer in JSON Format, (Max 10)"
              : type === "Question/Answer"
                ? "Generate a detailed Q&A on topic: " +
                  chapters +
                  " in JSON format with each question and a detailed answer, Maximum10"
                : "Unsupported type"; // Optional fallback to handle unsupported types

    //Insert record to db, update status to generating..
    const result = await db
        .insert(STUDY_TYPE_CONTENT_TABLE)
        .values({
            courseId: courseId,
            type: type,
        })
        .returning({
            id: STUDY_TYPE_CONTENT_TABLE.id,
        });

    try {
        let aiResponse;

        if (type === "Flashcard") {
            const aiResult =
                await GenerateStudyTypeContentAiModel.sendMessage(PROMPT);
            aiResponse = JSON.parse(aiResult.response.text());
        } else if (type === "Quiz") {
            const aiResult = await GenerateQuizAiModel.sendMessage(PROMPT);
            aiResponse = JSON.parse(aiResult.response.text());
        } else if (type === "Question/Answer") {
            const aiResult = await GenerateQnAAiModel.sendMessage(PROMPT);
            aiResponse = JSON.parse(aiResult.response.text());
        } else {
            throw new Error(`Unsupported study type: ${type}`);
        }

        await db
            .update(STUDY_TYPE_CONTENT_TABLE)
            .set({
                content: aiResponse,
                status: "Ready",
            })
            .where(eq(STUDY_TYPE_CONTENT_TABLE.id, result[0].id));
    } catch (error) {
        await db
            .update(STUDY_TYPE_CONTENT_TABLE)
            .set({
                status: "Error",
            })
            .where(eq(STUDY_TYPE_CONTENT_TABLE.id, result[0].id));

        return NextResponse.json(
            {
                id: result[0].id,
                error: "Failed to generate study content",
                details: error?.message,
            },
            { status: 500 },
        );
    }

    return NextResponse.json(result[0].id);
}
