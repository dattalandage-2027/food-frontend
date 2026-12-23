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
});
