
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const period = searchParams.get("period") || "7D";

    const allowedPeriods = ["7D", "1M", "1Y"];

    if (!allowedPeriods.includes(period)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid period. Use 7D, 1M or 1Y.",
        },
        { status: 400 }
      );
    }

    const backendUrl =
      `http://127.0.0.1:8000/api/market/history?period=${period}`;

    const response = await fetch(backendUrl, {
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          message: result.detail || "Historical data service error",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    });

  } catch (error) {
    console.error("Historical market API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to Python historical data service",
      },
      { status: 503 }
    );
  }
}
