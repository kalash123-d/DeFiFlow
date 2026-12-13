
export interface User {
  id: number;
  email: string;
  username: string;
  is_active: boolean;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || data.message || "Something went wrong."
    );
  }

  return data as T;
}

export async function registerUser(data: RegisterData): Promise<User> {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse<User>(response);
}

export async function loginUser(data: LoginData) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  return handleResponse<{
    message: string;
    token_type: string;
    expires_in: number;
  }>(response);
}

export async function getCurrentUser(): Promise<User> {
  const response = await fetch("/api/auth/me", {
    method: "GET",
    cache: "no-store",
  });

  return handleResponse<User>(response);
}

export async function logoutUser() {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
  });

  return handleResponse<{ message: string }>(response);
}
