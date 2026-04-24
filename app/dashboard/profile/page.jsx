"use client";

import { useUser } from "@clerk/nextjs";
import { UserCircle } from "lucide-react";

export default function ProfilePage() {
    const { user, isLoaded } = useUser();

    if (!isLoaded) {
        return (
            <div className="w-full h-[60vh] flex items-center justify-center">
                <div className="animate-spin h-8 w-8 border-4 border-blue-500 rounded-full border-t-transparent"></div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto p-6 md:p-10">
            <h1 className="text-3xl font-bold mb-6">Profile</h1>

            <div className="border rounded-xl p-6 bg-white shadow-sm">
                <div className="flex items-center gap-4 mb-6">
                    <div className="h-14 w-14 rounded-full bg-slate-100 flex items-center justify-center">
                        <UserCircle className="h-9 w-9 text-slate-600" />
                    </div>
                    <div>
                        <p className="text-xl font-semibold">
                            {user?.fullName || "User"}
                        </p>
                        <p className="text-sm text-slate-500">
                            {user?.primaryEmailAddress?.emailAddress ||
                                "No email"}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="border rounded-lg p-4">
                        <p className="text-slate-500">First Name</p>
                        <p className="font-medium mt-1">
                            {user?.firstName || "-"}
                        </p>
                    </div>
                    <div className="border rounded-lg p-4">
                        <p className="text-slate-500">Last Name</p>
                        <p className="font-medium mt-1">
                            {user?.lastName || "-"}
                        </p>
                    </div>
                    <div className="border rounded-lg p-4 md:col-span-2">
                        <p className="text-slate-500">User ID</p>
                        <p className="font-medium mt-1 break-all">
                            {user?.id || "-"}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
