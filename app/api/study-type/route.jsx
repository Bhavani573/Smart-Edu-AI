import { db } from "@/configs/db";
import {
    CHAPTER_NOTES_TABLE,
    STUDY_MATERIAL_TABLE,
    STUDY_TYPE_CONTENT_TABLE,
} from "@/configs/schema";
import { generateNotesAiModel } from "@/configs/AiModel";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req) {
    const { courseId, studyType } = await req.json();

    if (studyType == "ALL") {
        const notes = await db
            .select()
            .from(CHAPTER_NOTES_TABLE)
            .where(eq(CHAPTER_NOTES_TABLE?.courseId, courseId));

        const contentList = await db
            .select()
            .from(STUDY_TYPE_CONTENT_TABLE)
            .where(eq(STUDY_TYPE_CONTENT_TABLE?.courseId, courseId));

        const result = {
            notes: notes,
            flashcard: contentList?.filter((item) => item.type == "Flashcard"),
            quiz: contentList?.filter((item) => item.type == "Quiz"),
            qa: contentList?.filter((item) => item.type == "Question/Answer"),
        };
        return NextResponse.json(result);
    } else if (studyType == "notes") {
        let notes = await db
            .select()
            .from(CHAPTER_NOTES_TABLE)
            .where(eq(CHAPTER_NOTES_TABLE?.courseId, courseId));

        // Lazy-generate notes when first requested.
        if (!notes?.length) {
            const course = await db
                .select()
                .from(STUDY_MATERIAL_TABLE)
                .where(eq(STUDY_MATERIAL_TABLE.courseId, courseId));

            const chapters = course?.[0]?.courseLayout?.chapters;

            if (Array.isArray(chapters) && chapters.length > 0) {
                await Promise.all(
                    chapters.map(async (chapter, index) => {
                        const notesPrompt =
                            "Generate exam material detail content for each chapter. Make sure to include all topic point in the content, make sure to give content in HTML format (DO not add HTML, Head, Body, title tag), The Chapters:" +
                            JSON.stringify(chapter);

                        const notesResult =
                            await generateNotesAiModel.sendMessage(notesPrompt);
                        const generatedNotes =
                            await notesResult.response.text();

                        await db.insert(CHAPTER_NOTES_TABLE).values({
                            chapterId: index + 1,
                            courseId,
                            notes: generatedNotes,
                        });
                    }),
                );

                notes = await db
                    .select()
                    .from(CHAPTER_NOTES_TABLE)
                    .where(eq(CHAPTER_NOTES_TABLE?.courseId, courseId));
            }
        }

        return NextResponse.json({ notes });
    } else {
        const result = await db
            .select()
            .from(STUDY_TYPE_CONTENT_TABLE)
            .where(
                and(
                    eq(STUDY_TYPE_CONTENT_TABLE?.courseId, courseId),
                    eq(STUDY_TYPE_CONTENT_TABLE.type, studyType),
                ),
            );

        return NextResponse.json(result[0] ?? []);
    }
}
