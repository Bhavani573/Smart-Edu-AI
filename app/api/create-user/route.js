import { db } from "@/configs/db";
import { USER_TABLE } from "@/configs/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req) {
    const { user } = await req.json();

    if (!user) {
        return NextResponse.json(
            { error: "Missing user payload" },
            { status: 400 },
        );
    }

    const email = user?.email || user?.primaryEmailAddress?.emailAddress;
    const userName = user?.userName || user?.fullName || "";

    if (!email) {
        return NextResponse.json(
            { error: "Missing user email" },
            { status: 400 },
        );
    }

    try {
        const existingUser = await db
            .select()
            .from(USER_TABLE)
            .where(eq(USER_TABLE.email, email));

        if (existingUser?.length > 0) {
            return NextResponse.json({
                result: existingUser[0],
                created: false,
            });
        }

        const createdUser = await db
            .insert(USER_TABLE)
            .values({
                userName,
                email,
                isMember: false,
                customerId: null,
            })
            .returning();

        return NextResponse.json({ result: createdUser[0], created: true });
    } catch (error) {
        return NextResponse.json(
            { error: "Failed to create/check user", details: error?.message },
            { status: 500 },
        );
    }
}
