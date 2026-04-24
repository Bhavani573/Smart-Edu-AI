import { db } from "@/configs/db";
import { STUDY_MATERIAL_TABLE } from "@/configs/schema";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req) {
    const { createdBy } = await req.json();

    const result = await db
        .select()
        .from(STUDY_MATERIAL_TABLE)
        .where(eq(STUDY_MATERIAL_TABLE.createdBy, createdBy))
        .orderBy(desc(STUDY_MATERIAL_TABLE.id));

    const staleGenerating = result.filter(
        (course) =>
            course?.status === "Generating" &&
            Array.isArray(course?.courseLayout?.chapters) &&
            course.courseLayout.chapters.length > 0,
    );

    if (staleGenerating.length > 0) {
        await Promise.all(
            staleGenerating.map((course) =>
                db
                    .update(STUDY_MATERIAL_TABLE)
                    .set({ status: "Ready" })
                    .where(eq(STUDY_MATERIAL_TABLE.courseId, course.courseId)),
            ),
        );
    }

    const normalizedResult = result.map((course) => ({
        ...course,
        status:
            course?.status === "Generating" &&
            Array.isArray(course?.courseLayout?.chapters) &&
            course.courseLayout.chapters.length > 0
                ? "Ready"
                : course?.status,
    }));

    return NextResponse.json({ result: normalizedResult });
}

export async function GET(req) {
    const reqUrl = req.url;
    const { searchParams } = new URL(reqUrl);
    const courseId = searchParams.get("courseId");
    const course = await db
        .select()
        .from(STUDY_MATERIAL_TABLE)
        .where(eq(STUDY_MATERIAL_TABLE?.courseId, courseId));

    if (
        course?.[0]?.status === "Generating" &&
        Array.isArray(course?.[0]?.courseLayout?.chapters) &&
        course[0].courseLayout.chapters.length > 0
    ) {
        await db
            .update(STUDY_MATERIAL_TABLE)
            .set({ status: "Ready" })
            .where(eq(STUDY_MATERIAL_TABLE.courseId, courseId));

        course[0].status = "Ready";
    }

    return NextResponse.json({ result: course[0] });
}
