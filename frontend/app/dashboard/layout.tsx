import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";

async function DashboardAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  // Wait for an incoming request before authentication
  await connection();

  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;

  if (!token) {
    redirect("/login");
  }

  let response: Response;

  try {
    response = await fetch(
      `${process.env.BACKEND_URL}/api/users/me`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );
  } catch {
    redirect("/login");
  }

  if (!response.ok) {
    redirect("/login");
  }

  return <>{children}</>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080E1A] text-slate-300">
          Verifying your session...
        </div>
      }
    >
      <DashboardAuthGuard>
        {children}
      </DashboardAuthGuard>
    </Suspense>
  );
}