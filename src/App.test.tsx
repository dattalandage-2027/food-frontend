import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { App } from "./App";

const restaurant = {
  id: "spice-route", name: "The Spice Route", cuisine: "North Indian", rating: 4.7,
  deliveryTime: "25–30 min", image: "https://example.com/food.jpg", priceForTwo: 700,
  offer: "50% OFF", address: "Indiranagar", dineout: true
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Plateful app", () => {
  test("loads restaurants and opens a menu", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: "paneer", restaurantId: "spice-route", name: "Paneer Tikka", description: "Charred paneer", price: 280, category: "Starters", vegetarian: true, image: "https://example.com/paneer.jpg" }] }), { status: 200 }));

    render(<App />);
    expect(screen.getByRole("heading", { name: /good food/i })).toBeInTheDocument();
    expect(await screen.findByText("The Spice Route")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /view menu/i }));
    expect(await screen.findByText("Paneer Tikka")).toBeInTheDocument();
  });

  test("switches to Dineout mode", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }));

    render(<App />);
    await screen.findByText("The Spice Route");
    await userEvent.click(within(screen.getByRole("tablist", { name: /service mode/i })).getByRole("button", { name: /dineout/i }));
    await waitFor(() => expect(screen.getByText("Make a night of it")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /reserve a table/i })).toBeInTheDocument();
  });

  test("submits name and email through the contact API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: "contact-1" } }), { status: 201 }));

    render(<App />);
    await screen.findByText("The Spice Route");
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "Test User");
    await userEvent.type(screen.getByRole("textbox", { name: "Email" }), "test@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByRole("status", { name: "" })).toHaveTextContent("Your details were saved");
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/contacts"), expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ name: "Test User", email: "test@example.com" })
    }));
  });

  test("shows a contact error when the API cannot save details", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Contact service unavailable" }), { status: 503 }));

    render(<App />);
    await screen.findByText("The Spice Route");
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "Test User");
    await userEvent.type(screen.getByRole("textbox", { name: "Email" }), "test@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Contact service unavailable")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Test User");
  });

  test("submits an order and completes the demo payment", async () => {
    const menuItem = { id: "paneer", restaurantId: "spice-route", name: "Paneer Tikka", description: "Charred paneer", price: 280, category: "Starters", vegetarian: true, image: "https://example.com/paneer.jpg" };
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [menuItem] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: "order-1", total: 329 } }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: "payment-1", status: "created" } }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: "payment-1", status: "paid" } }), { status: 200 }));

    render(<App />);
    await screen.findByText("The Spice Route");
    await userEvent.click(screen.getByRole("button", { name: /view menu/i }));
    await screen.findByText("Paneer Tikka");
    await userEvent.click(screen.getByRole("button", { name: /add/i }));
    await userEvent.click(screen.getByRole("button", { name: /view cart/i }));
    await userEvent.type(screen.getByPlaceholderText("Full name"), "Test Customer");
    await userEvent.type(screen.getByPlaceholderText("Email"), "customer@example.com");
    await userEvent.type(screen.getByPlaceholderText("Delivery address"), "100 Test Street, Bengaluru");
    await userEvent.click(screen.getByRole("button", { name: /place order/i }));

    expect(await screen.findByText(/Order order-1 confirmed/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/orders"), expect.objectContaining({ method: "POST" }));
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/payments/payment-1/confirm"), expect.objectContaining({ method: "POST" }));
  });

  test("submits a Dineout reservation", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: "reservation-1", status: "confirmed" } }), { status: 201 }));

    render(<App />);
    await screen.findByText("The Spice Route");
    await userEvent.click(within(screen.getByRole("tablist", { name: /service mode/i })).getByRole("button", { name: /dineout/i }));
    await screen.findByText("Make a night of it");
    await userEvent.click(screen.getByRole("button", { name: /reserve a table/i }));
    await userEvent.type(screen.getByPlaceholderText("Your name"), "Test Guest");
    await userEvent.type(screen.getByPlaceholderText("Phone number"), "9999999999");
    await userEvent.click(screen.getByRole("button", { name: /confirm reservation/i }));

    expect(await screen.findByText(/Table confirmed at The Spice Route/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/dineout/reservations"), expect.objectContaining({ method: "POST" }));
  });

  test("filters restaurants and updates cart quantities", async () => {
    const menuItem = { id: "paneer", restaurantId: "spice-route", name: "Paneer Tikka", description: "Charred paneer", price: 280, category: "Starters", vegetarian: true, image: "https://example.com/paneer.jpg" };
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [restaurant] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [menuItem] }), { status: 200 }));

    render(<App />);
    await screen.findByText("The Spice Route");
    const search = screen.getByPlaceholderText("Search food, restaurants or neighbourhoods");
    await userEvent.type(search, "nowhere");
    expect(screen.queryByRole("button", { name: /view menu/i })).not.toBeInTheDocument();
    await userEvent.clear(search);
    await userEvent.click(screen.getByRole("button", { name: /view menu/i }));
    await screen.findByText("Paneer Tikka");
    await userEvent.click(screen.getByRole("button", { name: /add/i }));
    await userEvent.click(screen.getByRole("button", { name: /add/i }));
    await userEvent.click(screen.getByRole("button", { name: /view cart/i }));
    const modal = screen.getByRole("heading", { name: "Almost there." }).closest<HTMLDivElement>(".modal");
    expect(modal).not.toBeNull();
    const cartLine = within(modal!).getByText("Paneer Tikka").closest<HTMLDivElement>(".cart-line");
    expect(cartLine).not.toBeNull();
    const [decrease, increase] = within(cartLine!).getAllByRole("button");
    expect(within(cartLine!).getByText("2")).toBeInTheDocument();
    await userEvent.click(increase);
    expect(within(cartLine!).getByText("3")).toBeInTheDocument();
    await userEvent.click(decrease);
    expect(within(cartLine!).getByText("2")).toBeInTheDocument();
    await userEvent.click(decrease);
    await userEvent.click(decrease);
    expect(screen.queryByRole("button", { name: /view cart/i })).not.toBeInTheDocument();
  });

  test("shows and dismisses an API loading error", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Restaurants unavailable" }), { status: 503 }));

    render(<App />);
    expect(await screen.findByText("Restaurants unavailable")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Restaurants unavailable")).not.toBeInTheDocument();
  });
});
