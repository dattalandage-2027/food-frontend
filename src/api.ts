import type { CheckoutDetails, ContactDetails, MenuItem, ReservationDetails, Restaurant } from "./types";

// Local development uses VITE_API_URL from .env. Container deployments can use
// the same hostname and route /api to the backend through Ingress/reverse proxy.
const API_URL = import.meta.env.VITE_API_URL ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers }
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Something went wrong");
  return body.data;
}

export const api = {
  restaurants: () => request<Restaurant[]>("/api/restaurants"),
  menu: (restaurantId: string) => request<MenuItem[]>(`/api/restaurants/${restaurantId}/menu`),
  dineoutRestaurants: () => request<Restaurant[]>("/api/dineout/restaurants"),
  submitContact: (details: ContactDetails) =>
    request<{ id: string }>("/api/contacts", { method: "POST", body: JSON.stringify(details) }),
  reserve: (details: ReservationDetails) =>
    request<{ id: string; status: string }>("/api/dineout/reservations", { method: "POST", body: JSON.stringify(details) }),
  checkout: async (details: CheckoutDetails, items: Array<{ menuItemId: string; quantity: number }>) => {
    const order = await request<{ id: string; total: number }>("/api/orders", {
      method: "POST",
      body: JSON.stringify({ ...details, items })
    });
    const payment = await request<{ id: string; status: string }>("/api/payments", {
      method: "POST",
      body: JSON.stringify({ orderId: order.id })
    });
    await request(`/api/payments/${payment.id}/confirm`, { method: "POST" });
    return { orderId: order.id, total: order.total };
  }
};
