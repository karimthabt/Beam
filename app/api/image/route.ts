import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const imagePath = searchParams.get("path");

    if (!imagePath) {
      return new NextResponse("مسار الصورة مطلوب", { status: 400 });
    }

    // تحديد المسار الكامل للصورة
    const fullPath = path.join(process.cwd(), "public", "uploads", imagePath);

    // التحقق من وجود الملف
    await fs.access(fullPath);

    // قراءة الملف
    const imageBuffer = await fs.readFile(fullPath);

    // تحديد نوع المحتوى من الامتداد
    const ext = path.extname(fullPath).toLowerCase();
    const contentType =
      ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".png"
          ? "image/png"
          : "application/octet-stream";

    // إرجاع الصورة
    return new NextResponse(imageBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000",
      },
    });
  } catch (error) {
    console.error("❌ خطأ في جلب الصورة:", error);
    return new NextResponse("تعذر تحميل الصورة", { status: 404 });
  }
}
