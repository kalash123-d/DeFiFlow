
import { NextResponse } from "next/server";



export async function GET() {
  try {
    const response = await fetch(
      "http://127.0.0.1:8000/api/market/prices",
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          message: "Python market data service returned an error",
        },
        { status: response.status }
      );
    }

    const marketData = await response.json();

    return NextResponse.json({
      success: true,
      ...marketData,
    });
  } catch (error) {
    console.error("Market API connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to connect to Python backend",
      },
      { status: 503 }
    );
  }
}
