import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { promises as fsPromises } from "fs";

interface BeamData {
  id: string;
  meterReading: string;
  chassisNumber: string;
  status: string;
  location: {
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: number;
  };
  locationImage: {
    filename: string;
    size: number;
    type: string;
    uploadedAt: string;
    path: string;
  } | null;
  timestamp: string;
}

interface BeamDataWithImage extends BeamData {
  imageBase64?: string;
}

const DATA_FILE_PATH = path.join(process.cwd(), "data", "Data_Beam.json");
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads", "Data_Beam");

export async function GET() {
  try {
    // قراءة ملف البيانات
    const fileContent = await fs.readFile(DATA_FILE_PATH, "utf-8");
    const data: BeamData[] = JSON.parse(fileContent);

    // تحويل البيانات وإضافة الصور كـ Base64
    const dataWithImages: BeamDataWithImage[] = await Promise.all(
      data.map(async (item) => {
        const dataWithImage: BeamDataWithImage = { ...item };

        // إذا كان هناك صورة
        if (item.locationImage && item.locationImage.path) {
          try {
            const imagePath = path.join(process.cwd(), item.locationImage.path);
            await fs.access(imagePath);

            // قراءة الصورة وتحويلها إلى Base64
            const imageBuffer = await fsPromises.readFile(imagePath);
            const base64Image = `data:${item.locationImage.type};base64,${imageBuffer.toString("base64")}`;

            dataWithImage.imageBase64 = base64Image;
          } catch (error) {
            console.warn(`⚠️ تعذر تحميل الصورة: ${item.locationImage.path}`);
            dataWithImage.imageBase64 = undefined;
          }
        }

        return dataWithImage;
      }),
    );

    return NextResponse.json({
      success: true,
      total: dataWithImages.length,
      data: dataWithImages,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("❌ خطأ في جلب البيانات:", error);
    return NextResponse.json(
      {
        success: false,
        error: "خطأ في جلب البيانات",
        details: error instanceof Error ? error.message : "خطأ غير معروف",
      },
      { status: 500 },
    );
  }
}
