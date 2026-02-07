import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

// تعريف نوع بيانات الموقع
export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

// تعريف نوع البيانات
export interface MeterReadingData {
  meterReading: string;
  chassisNumber: string;
  status: string;
  location: LocationData | null;
  locationImage: {
    filename: string;
    size: number;
    type: string;
    uploadedAt: string;
    path: string;
  } | null;
  timestamp: string;
  id: string;
}

// مسار ملف JSON للتخزين
const DATA_FILE_PATH = path.join(process.cwd(), "data", "Data_Beam.json");

// دالة لقراءة البيانات من ملف JSON
async function readData(): Promise<MeterReadingData[]> {
  try {
    await fs.mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });
    const fileContent = await fs.readFile(DATA_FILE_PATH, "utf-8");
    return JSON.parse(fileContent);
  } catch (error) {
    // إذا الملف مش موجود، نرجع مصفوفة فارغة
    console.error(error);
    return [];
  }
}

// دالة لحفظ البيانات في ملف JSON
async function writeData(data: MeterReadingData[]) {
  try {
    await fs.mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });
    await fs.writeFile(DATA_FILE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("خطأ في كتابة الملف:", error);
    throw error;
  }
}

// معالجة طلبات GET (جلب جميع القراءات)
export async function GET() {
  try {
    const data = await readData();

    return NextResponse.json({
      success: true,
      data,
      message: `تم تحميل ${data.length} قراءة`,
    });
  } catch (error) {
    console.error("❌ خطأ في قراءة البيانات:", error);
    return NextResponse.json(
      {
        success: false,
        error: "فشل في قراءة البيانات",
        details: error instanceof Error ? error.message : "خطأ غير معروف",
      },
      { status: 500 },
    );
  }
}

// معالجة طلبات POST (إضافة قراءة جديدة)
export async function POST(request: NextRequest) {
  try {
    // التحقق من نوع المحتوى
    const contentType = request.headers.get("content-type") || "";

    let meterReading: string;
    let chassisNumber: string;
    let status: string;
    let locationImage: File | null = null;
    let location: LocationData | null = null;

    if (contentType.includes("multipart/form-data")) {
      // استقبال FormData
      const formData = await request.formData();

      meterReading = (formData.get("meterReading") as string) || "";
      chassisNumber = (formData.get("chassisNumber") as string) || "";
      status = (formData.get("status") as string) || "";
      locationImage = (formData.get("locationImage") as File) || null;

      // استقبال بيانات الموقع
      const locationString = formData.get("location") as string;
      if (locationString) {
        try {
          location = JSON.parse(locationString);
        } catch (error) {
          console.error("❌ خطأ في تحليل بيانات الموقع:", error);
        }
      }
    } else {
      // استقبال JSON
      const body = await request.json();
      meterReading = body.meterReading || "";
      chassisNumber = body.chassisNumber || "";
      status = body.status || "";
      location = body.location || null;
      locationImage = null;
    }

    // التحقق من البيانات المطلوبة
    if (!meterReading || !chassisNumber || !status) {
      return NextResponse.json(
        {
          success: false,
          error: "البيانات المطلوبة ناقصة",
          required: ["meterReading", "chassisNumber", "status"],
        },
        { status: 400 },
      );
    }

    // قراءة البيانات الحالية
    const currentData = await readData();

    // تحضير بيانات الصورة
    let imageData = null;
    if (locationImage && locationImage.size > 0) {
      const fileExtension = locationImage.type.split("/")[1] || "jpg";
      const imageName = `meter-${chassisNumber}.${fileExtension}`;

      // إنشاء مجلد الصور
      const imagesDir = path.join(
        process.cwd(),
        "public",
        "uploads",
        "Data_Beam",
      );
      await fs.mkdir(imagesDir, { recursive: true });

      // مسار حفظ الصورة
      const imagePath = path.join(imagesDir, imageName);

      try {
        // تحويل File إلى Buffer وحفظه
        const arrayBuffer = await locationImage.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        await fs.writeFile(imagePath, buffer);

        imageData = {
          filename: imageName,
          size: locationImage.size,
          type: locationImage.type,
          uploadedAt: new Date().toISOString(),
          path: `/uploads/Data_Beam/${imageName}`,
        };
      } catch (imageError) {
        return NextResponse.json(
          {
            success: false,
            error: "فشل في حفظ الصورة",
            details:
              imageError instanceof Error
                ? imageError.message
                : "خطأ غير معروف",
          },
          { status: 500 },
        );
      }
    }

    // إنشاء كائن البيانات الجديد
    const newReading: MeterReadingData = {
      meterReading,
      chassisNumber,
      status,
      location,
      locationImage: imageData,
      timestamp: new Date().toISOString(),
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
    };

    // إضافة البيانات الجديدة للبيانات الحالية
    const updatedData = [...currentData, newReading];

    // حفظ البيانات في الملف
    await writeData(updatedData);

    return NextResponse.json({
      success: true,
      message: "تم حفظ قراءة العداد بنجاح",
      data: newReading,
      totalReadings: updatedData.length,
    });
  } catch (error) {
    console.error("❌ خطأ في حفظ البيانات:", error);
    return NextResponse.json(
      {
        success: false,
        error: "فشل في حفظ البيانات",
        details: error instanceof Error ? error.message : "خطأ غير معروف",
      },
      { status: 500 },
    );
  }
}

// معالجة طلبات PUT (تحديث قراءة)
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "معرف القراءة مطلوب" },
        { status: 400 },
      );
    }

    // قراءة البيانات الحالية
    const currentData = await readData();
    const itemIndex = currentData.findIndex((item) => item.id === id);

    if (itemIndex === -1) {
      return NextResponse.json(
        { success: false, error: "القراءة غير موجودة" },
        { status: 404 },
      );
    }

    // قراءة البيانات المحدثة
    const body = await request.json();
    const { meterReading, chassisNumber, status, location } = body;

    // التحقق من البيانات
    if (!meterReading || !chassisNumber || !status) {
      return NextResponse.json(
        {
          success: false,
          error: "البيانات المطلوبة ناقصة",
          required: ["meterReading", "chassisNumber", "status"],
        },
        { status: 400 },
      );
    }

    // تحديث البيانات (نحتفظ بالصورة والـ id والـ timestamp الأصلي)
    const updatedItem: MeterReadingData = {
      ...currentData[itemIndex],
      meterReading,
      chassisNumber,
      status,
      location: location || currentData[itemIndex].location,
    };

    currentData[itemIndex] = updatedItem;

    // حفظ البيانات
    await writeData(currentData);

    return NextResponse.json({
      success: true,
      message: "تم تحديث القراءة بنجاح",
      data: updatedItem,
    });
  } catch (error) {
    console.error("❌ خطأ في التحديث:", error);
    return NextResponse.json(
      {
        success: false,
        error: "فشل في تحديث البيانات",
        details: error instanceof Error ? error.message : "خطأ غير معروف",
      },
      { status: 500 },
    );
  }
}

// معالجة طلبات DELETE (حذف قراءة)
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "معرف القراءة مطلوب" },
        { status: 400 },
      );
    }

    const currentData = await readData();
    const itemToDelete = currentData.find((item) => item.id === id);

    if (!itemToDelete) {
      return NextResponse.json(
        { success: false, error: "القراءة غير موجودة" },
        { status: 404 },
      );
    }

    // حذف الصورة المرتبطة إذا كانت موجودة
    if (itemToDelete.locationImage?.path) {
      try {
        const imagePath = path.join(
          process.cwd(),
          "public",
          itemToDelete.locationImage.path,
        );
        await fs.unlink(imagePath);
      } catch (error) {
        console.error("⚠️ خطأ في حذف الصورة:", error);
        // نكمل حتى لو فشل حذف الصورة
      }
    }

    // حذف القراءة من البيانات
    const filteredData = currentData.filter((item) => item.id !== id);
    await writeData(filteredData);

    return NextResponse.json({
      success: true,
      message: "تم حذف القراءة بنجاح",
      deletedId: id,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "فشل في حذف البيانات",
        details: error instanceof Error ? error.message : "خطأ غير معروف",
      },
      { status: 500 },
    );
  }
}
