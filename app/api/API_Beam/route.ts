import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

// تعريف أنواع البيانات بشكل دقيق
export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export interface ImageData {
  // عايز الغاء دا
  filename: string;
  size: number;
  type: string;
  uploadedAt: string;
  path: string;
  isSelected: boolean;
}

export interface MeterReadingData {
  meterReading: string;
  chassisNumber: string;
  status: string;
  location: LocationData | null;
  locationImages: ImageData[];

  timestamp: string;
  date: string;
  id: string;
  day?: string;
}

// أنواع الاستجابات
interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  details?: string;
  totalReadings?: number;
  selectedImagesCount?: number;
  totalImagesCount?: number;
  dateFolder?: string;
  savedImagePaths?: Array<{ path: string; filename: string }>;
  remainingCount?: number;
  deletedId?: string;
  duplicateData?: {
    existingReading: string;
    existingStatus: string;
    existingDate: string;
    existingDay?: string;
  };
}

// مسار ملف JSON للتخزين
const DATA_FILE_PATH = path.join(process.cwd(), "data", "Data_Beam.json");

// دالة للحصول على اسم اليوم بالعربية
function getDayName(date: Date): string {
  const daysInArabic: string[] = [
    "الأحد",
    "الاثنين",
    "الثلاثاء",
    "الأربعاء",
    "الخميس",
    "الجمعة",
    "السبت",
  ];
  return daysInArabic[date.getDay()];
}

// دالة للحصول على التاريخ مع اليوم
function getDateWithDay(dateString: string): { date: string; day: string } {
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return {
    date: `${year}-${month}-${day}`,
    day: getDayName(date),
  };
}

// دالة لقراءة البيانات من ملف JSON مع إضافة اليوم
async function readData(): Promise<MeterReadingData[]> {
  try {
    await fs.mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });
    const fileContent = await fs.readFile(DATA_FILE_PATH, "utf-8");
    const data = JSON.parse(fileContent) as MeterReadingData[];

    // إضافة اليوم إذا لم يكن موجوداً
    return data.map((item) => {
      if (!item.day) {
        const { day } = getDateWithDay(item.timestamp || item.date);
        return { ...item, day };
      }
      return item;
    });
  } catch (error: unknown) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      return [];
    }
    console.error("خطأ في قراءة الملف:", error);
    return [];
  }
}

// دالة لحفظ البيانات في ملف JSON
async function writeData(data: MeterReadingData[]): Promise<void> {
  try {
    await fs.mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });
    await fs.writeFile(DATA_FILE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error: unknown) {
    console.error("خطأ في كتابة الملف:", error);
    throw new Error(`فشل في كتابة البيانات: ${(error as Error).message}`);
  }
}

// دالة للحصول على مجلد التاريخ بصيغة YYYY-MM-DD مع اسم اليوم
function getDateFolder(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const dayName = getDayName(today);

  return `${year}-${month}-${day}-${dayName}`;
}

// معالجة طلبات GET (جلب جميع القراءات)
export async function GET(
  request: NextRequest,
): Promise<NextResponse<ApiResponse<MeterReadingData[]>>> {
  try {
    const data = await readData();
    const { searchParams } = new URL(request.url);
    const chassisNumber = searchParams.get("chassisNumber");
    const id = searchParams.get("id");

    if (id) {
      // البحث عن قراءة محددة بالـ ID
      const reading = data.find((item) => item.id === id);
      if (reading) {
        return NextResponse.json({
          success: true,
          data: [reading],
          message: "تم العثور على القراءة",
        });
      } else {
        return NextResponse.json(
          {
            success: false,
            error: "القراءة غير موجودة",
          },
          { status: 404 },
        );
      }
    }

    if (chassisNumber) {
      const filteredData = data.filter((item) =>
        item.chassisNumber.toLowerCase().includes(chassisNumber.toLowerCase()),
      );

      return NextResponse.json({
        success: true,
        data: filteredData,
        message: `تم العثور على ${filteredData.length} نتيجة`,
      });
    }

    return NextResponse.json({
      success: true,
      data,
      message: `تم تحميل ${data.length} قراءة`,
    });
  } catch (error: unknown) {
    console.error("❌ خطأ في قراءة البيانات:", error);
    return NextResponse.json(
      {
        success: false,
        error: "فشل في قراءة البيانات",
        details: (error as Error).message,
      },
      { status: 500 },
    );
  }
}

// معالجة طلبات POST (إضافة قراءة جديدة)
export async function POST(
  request: NextRequest,
): Promise<NextResponse<ApiResponse<MeterReadingData>>> {
  try {
    const contentType = request.headers.get("content-type") || "";

    // متغيرات البيانات الأساسية
    let meterReading = "";
    let chassisNumber = "";
    let status = "";
    const locationImages: File[] = [];
    let location: LocationData | null = null;
    let selectedImageIndices: number[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();

      meterReading = (formData.get("meterReading") as string) || "";
      chassisNumber = (formData.get("chassisNumber") as string) || "";
      status = (formData.get("status") as string) || "";

      const locationString = formData.get("location") as string;
      if (locationString) {
        try {
          const parsedLocation = JSON.parse(
            locationString,
          ) as Partial<LocationData>;
          if (
            typeof parsedLocation.latitude === "number" &&
            typeof parsedLocation.longitude === "number" &&
            typeof parsedLocation.accuracy === "number" &&
            typeof parsedLocation.timestamp === "number"
          ) {
            location = parsedLocation as LocationData;
          }
        } catch (error: unknown) {
          console.error("❌ خطأ في تحليل بيانات الموقع:", error);
        }
      }

      const selectedIndicesString = formData.get(
        "selectedImageIndices",
      ) as string;
      if (selectedIndicesString) {
        try {
          const parsedIndices = JSON.parse(selectedIndicesString);
          if (Array.isArray(parsedIndices)) {
            selectedImageIndices = parsedIndices.filter(
              (index): index is number =>
                typeof index === "number" && Number.isInteger(index),
            );
          }
        } catch (error: unknown) {
          console.error("❌ خطأ في تحليل مؤشرات الصور:", error);
        }
      }

      const totalImages = parseInt(formData.get("totalImages") as string) || 0;
      for (let i = 0; i < totalImages; i++) {
        const image = formData.get(`locationImage${i}`) as File;
        if (image && image.size > 0) {
          locationImages.push(image);
        }
      }
    } else {
      const body = (await request.json()) as Partial<MeterReadingData>;
      meterReading = body.meterReading || "";
      chassisNumber = body.chassisNumber || "";
      status = body.status || "";
      location = body.location || null;
    }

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

    if (!/^\d+(\.\d+)?$/.test(meterReading)) {
      return NextResponse.json(
        {
          success: false,
          error: "قراءة العداد يجب أن تكون رقمية",
        },
        { status: 400 },
      );
    }

    const currentData = await readData();

    const duplicateChassis = currentData.find(
      (item) => item.chassisNumber === chassisNumber,
    );

    if (duplicateChassis) {
      const { day } = getDateWithDay(duplicateChassis.timestamp);
      return NextResponse.json(
        {
          success: false,
          error: `رقم الشاسيه "${chassisNumber}" مسجل مسبقاً`,
          duplicateData: {
            existingReading: duplicateChassis.meterReading,
            existingStatus: duplicateChassis.status,
            existingDate: new Date(
              duplicateChassis.timestamp,
            ).toLocaleDateString("ar-SA"),
            existingDay: day,
          },
        },
        { status: 409 },
      );
    }

    const duplicateReading = currentData.find(
      (item) => item.meterReading === meterReading,
    );
    if (duplicateReading) {
      const { day } = getDateWithDay(duplicateReading.timestamp);
      return NextResponse.json(
        {
          success: false,
          error: `قراءة العداد "${meterReading}" مسجلة مسبقاً`,
          duplicateData: {
            existingReading: duplicateReading.meterReading,
            existingStatus: duplicateReading.status,
            existingDate: new Date(
              duplicateReading.timestamp,
            ).toLocaleDateString("ar-SA"),
            existingDay: day,
          },
        },
        { status: 409 },
      );
    }

    const imagesData: ImageData[] = [];
    if (locationImages.length > 0) {
      const dateFolder = getDateFolder();
      const imagesDir = path.join(process.cwd(), "uploads", dateFolder);
      await fs.mkdir(imagesDir, { recursive: true });

      for (let i = 0; i < locationImages.length; i++) {
        const image = locationImages[i];
        const fileExtension = image.type.split("/")[1] || "jpg";
        const timestamp = Date.now();
        const imageName = `meter-${chassisNumber}-${timestamp}-${i}.${fileExtension}`;
        const imagePath = path.join(imagesDir, imageName);

        try {
          const arrayBuffer = await image.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          await fs.writeFile(imagePath, buffer);

          imagesData.push({
            filename: imageName,
            size: image.size,
            type: image.type,
            uploadedAt: new Date().toISOString(),
            path: `/uploads/${dateFolder}/${imageName}`,
            isSelected: selectedImageIndices.includes(i),
          });
        } catch (imageError: unknown) {
          console.error("❌ خطأ في حفظ الصورة:", imageError);
        }
      }
    }

    const now = new Date();
    const { date, day } = getDateWithDay(now.toISOString());

    const newReading: MeterReadingData = {
      meterReading,
      chassisNumber,
      status,
      location,
      locationImages: imagesData,
      timestamp: now.toISOString(),
      date,
      day,
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
    };

    const updatedData = [...currentData, newReading];
    await writeData(updatedData);

    return NextResponse.json({
      success: true,
      message: "تم حفظ قراءة العداد بنجاح",
      data: newReading,
      totalReadings: updatedData.length,
      selectedImagesCount: selectedImageIndices.length,
      totalImagesCount: imagesData.length,
      dateFolder: getDateFolder(),
      savedImagePaths: imagesData.map((img) => ({
        path: img.path,
        filename: img.filename,
      })),
    });
  } catch (error: unknown) {
    console.error("❌ خطأ في حفظ البيانات:", error);
    return NextResponse.json(
      {
        success: false,
        error: "فشل في حفظ البيانات",
        details: (error as Error).message,
      },
      { status: 500 },
    );
  }
}

// معالجة طلبات PUT (تحديث قراءة كاملة)
export async function PUT(
  request: NextRequest,
): Promise<NextResponse<ApiResponse<MeterReadingData>>> {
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
    const itemIndex = currentData.findIndex((item) => item.id === id);

    if (itemIndex === -1) {
      return NextResponse.json(
        { success: false, error: "القراءة غير موجودة" },
        { status: 404 },
      );
    }

    const body = (await request.json()) as Partial<MeterReadingData> & {
      selectedImageIndices?: number[];
    };
    const {
      meterReading,
      chassisNumber,
      status,
      location,
      selectedImageIndices,
    } = body;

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

    const duplicateChassis = currentData.find(
      (item) => item.chassisNumber === chassisNumber && item.id !== id,
    );

    if (duplicateChassis) {
      return NextResponse.json(
        {
          success: false,
          error: `رقم الشاسيه "${chassisNumber}" مسجل مسبقاً في قراءة أخرى`,
        },
        { status: 409 },
      );
    }

    const duplicateReading = currentData.find(
      (item) => item.meterReading === meterReading && item.id !== id,
    );

    if (duplicateReading) {
      return NextResponse.json(
        {
          success: false,
          error: `قراءة العداد "${meterReading}" مسجلة مسبقاً في قراءة أخرى`,
        },
        { status: 409 },
      );
    }

    let updatedImages = currentData[itemIndex].locationImages;
    if (selectedImageIndices && Array.isArray(selectedImageIndices)) {
      updatedImages = updatedImages.map((img, index) => ({
        ...img,
        isSelected: selectedImageIndices.includes(index),
      }));
    }

    const now = new Date();
    const { date, day } = getDateWithDay(now.toISOString());

    const updatedItem: MeterReadingData = {
      ...currentData[itemIndex],
      meterReading,
      chassisNumber,
      status,
      location: location || currentData[itemIndex].location,
      locationImages: updatedImages,
      timestamp: now.toISOString(),
      date,
      day,
    };

    currentData[itemIndex] = updatedItem;
    await writeData(currentData);

    return NextResponse.json({
      success: true,
      message: "تم تحديث القراءة بنجاح",
      data: updatedItem,
    });
  } catch (error: unknown) {
    console.error("❌ خطأ في التحديث:", error);
    return NextResponse.json(
      {
        success: false,
        error: "فشل في تحديث البيانات",
        details: (error as Error).message,
      },
      { status: 500 },
    );
  }
}

// معالجة طلبات DELETE (حذف قراءة)
export async function DELETE(
  request: NextRequest,
): Promise<NextResponse<ApiResponse>> {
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

    if (itemToDelete.locationImages && itemToDelete.locationImages.length > 0) {
      for (const image of itemToDelete.locationImages) {
        try {
          const imagePath = path.join(process.cwd(), "public", image.path);
          await fs.unlink(imagePath);
        } catch (error: unknown) {
          console.error("⚠️ خطأ في حذف الصورة:", error);
        }
      }
    }

    const filteredData = currentData.filter((item) => item.id !== id);
    await writeData(filteredData);

    return NextResponse.json({
      success: true,
      message: "تم حذف القراءة بنجاح",
      deletedId: id,
      remainingCount: filteredData.length,
    });
  } catch (error: unknown) {
    console.error("❌ خطأ في حذف البيانات:", error);
    return NextResponse.json(
      {
        success: false,
        error: "فشل في حذف البيانات",
        details: (error as Error).message,
      },
      { status: 500 },
    );
  }
}

// معالجة طلبات PATCH (تحديث جزئي)
export async function PATCH(
  request: NextRequest,
): Promise<NextResponse<ApiResponse<MeterReadingData>>> {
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
    const itemIndex = currentData.findIndex((item) => item.id === id);

    if (itemIndex === -1) {
      return NextResponse.json(
        { success: false, error: "القراءة غير موجودة" },
        { status: 404 },
      );
    }

    const body = (await request.json()) as Partial<MeterReadingData> & {
      selectedImageIndices?: number[];
    };
    const existingItem = currentData[itemIndex];

    let updatedImages = existingItem.locationImages;
    if (body.selectedImageIndices && Array.isArray(body.selectedImageIndices)) {
      updatedImages = updatedImages.map((img, index) => ({
        ...img,
        isSelected: body.selectedImageIndices!.includes(index),
      }));
    }

    const now = new Date();
    const { date, day } = getDateWithDay(now.toISOString());

    const updatedItem: MeterReadingData = {
      ...existingItem,
      meterReading: body.meterReading || existingItem.meterReading,
      chassisNumber: body.chassisNumber || existingItem.chassisNumber,
      status: body.status || existingItem.status,
      location: body.location || existingItem.location,
      locationImages: updatedImages,
      timestamp: now.toISOString(),
      date,
      day,
    };

    if (
      body.chassisNumber &&
      body.chassisNumber !== existingItem.chassisNumber
    ) {
      const duplicateChassis = currentData.find(
        (item) => item.chassisNumber === body.chassisNumber && item.id !== id,
      );

      if (duplicateChassis) {
        return NextResponse.json(
          {
            success: false,
            error: `رقم الشاسيه "${body.chassisNumber}" مسجل مسبقاً في قراءة أخرى`,
          },
          { status: 409 },
        );
      }
    }

    if (body.meterReading && body.meterReading !== existingItem.meterReading) {
      const duplicateReading = currentData.find(
        (item) => item.meterReading === body.meterReading && item.id !== id,
      );

      if (duplicateReading) {
        return NextResponse.json(
          {
            success: false,
            error: `قراءة العداد "${body.meterReading}" مسجلة مسبقاً في قراءة أخرى`,
          },
          { status: 409 },
        );
      }
    }

    currentData[itemIndex] = updatedItem;
    await writeData(currentData);

    return NextResponse.json({
      success: true,
      message: "تم تحديث القراءة بنجاح",
      data: updatedItem,
    });
  } catch (error: unknown) {
    console.error("❌ خطأ في التحديث الجزئي:", error);
    return NextResponse.json(
      {
        success: false,
        error: "فشل في تحديث البيانات",
        details: (error as Error).message,
      },
      { status: 500 },
    );
  }
}
