import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { INITIAL_USER_PROFILE } from "@/lib/data/userProfile";

const dataFilePath = path.join(process.cwd(), "src", "lib", "data", "profile-data.json");

function getStoredProfile() {
  try {
    if (fs.existsSync(dataFilePath)) {
      const content = fs.readFileSync(dataFilePath, "utf8");
      return JSON.parse(content);
    }
  } catch (err) {
    console.error("Error reading profile data file:", err);
  }
  return INITIAL_USER_PROFILE;
}

function saveStoredProfile(profile) {
  try {
    fs.writeFileSync(dataFilePath, JSON.stringify(profile, null, 2), "utf8");
    return true;
  } catch (err) {
    console.error("Error saving profile data file:", err);
    return false;
  }
}

// GET /api/profile - Fetch user profile
export async function GET() {
  try {
    const profile = getStoredProfile();
    return NextResponse.json({
      success: true,
      profile,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to retrieve profile" },
      { status: 500 }
    );
  }
}

// PUT /api/profile - Update user profile
export async function PUT(request) {
  try {
    const body = await request.json();
    const current = getStoredProfile();

    // Deep merge updates
    const updated = {
      ...current,
      ...body,
      // Handle nested structures properly if provided
      verification: body.verification ? { ...current.verification, ...body.verification } : current.verification,
      security: body.security ? { ...current.security, ...body.security } : current.security,
      loyalty: body.loyalty ? { ...current.loyalty, ...body.loyalty } : current.loyalty,
    };

    saveStoredProfile(updated);

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully in backend database",
      profile: updated,
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update profile in backend" },
      { status: 500 }
    );
  }
}

// POST as alias for PUT
export async function POST(request) {
  return PUT(request);
}

