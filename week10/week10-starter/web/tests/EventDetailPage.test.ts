import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory } from "vue-router";
import { makeRouter } from "../src/router";
import App from "../src/App.vue";
import { setAuthToken } from "../src/api/http";
import { useAuthStore } from "../src/stores/auth";
import { apiError, dara, mockFetch, sampleEvents } from "./helpers";

// Week 10: component tests through the whole app (router + Pinia), with a fake API.
// They check what the user sees and what the app sends, not how the component is written.
const gitWorkshop = sampleEvents[1]!; // id 2, 30 seats, 27 booked

beforeEach(() => {
  localStorage.clear();
  setAuthToken(null);
});

async function openEvent(routes: Record<string, unknown>, { loggedIn = false } = {}) {
  const calls = mockFetch({ "POST /auth/login": { accessToken: "t0k3n", user: dara }, ...routes });
  const pinia = createPinia();
  setActivePinia(pinia);
  if (loggedIn) await useAuthStore().login({ email: dara.email, password: "student-pass" });
  const router = makeRouter(createMemoryHistory());
  router.push(`/events/${gitWorkshop.id}`);
  await router.isReady();
  const w = mount(App, { global: { plugins: [pinia, router] } });
  await flushPromises();
  return { w, router, calls };
}

describe("EventDetailPage", () => {
  it("logged out: shows the seats left and a login link that comes back here", async () => {
    const { w } = await openEvent({ "GET /events/2": gitWorkshop });
    expect(w.find("h1").text()).toBe("Git Workshop");
    expect(w.text()).toContain("3 seats left.");
    const link = w.find("article a");
    expect(link.text()).toBe("Log in to book");
    expect(link.attributes("href")).toBe("/login?redirect=/events/2");
    expect(w.find("form").exists()).toBe(false);
  });

  it("a full event shows no form, even when logged in", async () => {
    const full = { ...gitWorkshop, booked: gitWorkshop.capacity };
    const { w } = await openEvent({ "GET /events/2": full }, { loggedIn: true });
    expect(w.text()).toContain("This event is full.");
    expect(w.find("form").exists()).toBe(false);
  });

  it("booking sends only the seats, then shows My bookings", async () => {
    const booking = { id: 10, eventId: 2, userId: dara.id, seats: 2, createdAt: "2026-11-01T00:00:00.000Z" };
    const { w, router, calls } = await openEvent(
      {
        "GET /events/2": gitWorkshop,
        "POST /events/2/bookings": booking,
        "GET /bookings": [booking],
        "GET /events": sampleEvents,
      },
      { loggedIn: true },
    );
    await w.find("input[name=seats]").setValue("2");
    await w.find("form").trigger("submit");
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe("my-bookings"));

    const post = calls.find(c => c.method === "POST" && c.path === "/events/2/bookings")!;
    expect(post.body).toEqual({ seats: 2 }); // no name, no email, no user id: the API knows who is logged in
    expect(post.headers.Authorization).toBe("Bearer t0k3n");
  });

  it("shows the API's message when the booking is refused (409), and stays on the page", async () => {
    const { w, router } = await openEvent(
      {
        "GET /events/2": gitWorkshop,
        "POST /events/2/bookings": apiError(409, "Only 1 seat(s) left"),
      },
      { loggedIn: true },
    );
    await w.find("input[name=seats]").setValue("2");
    await w.find("form").trigger("submit");
    await flushPromises();
    expect(w.find("p.error[role=alert]").text()).toBe("Only 1 seat(s) left");
    expect(router.currentRoute.value.name).toBe("event-detail");
    expect(w.find("form").exists()).toBe(true);
  });

  it("a missing event shows the error with a retry button", async () => {
    const { w, calls } = await openEvent({}); // the fake API has no GET /events/2: 404
    expect(w.find("[role=alert]").text()).toContain("Request failed: 404");
    const retry = w.find("button");
    expect(retry.text()).toBe("Try again");
    await retry.trigger("click");
    await flushPromises();
    expect(calls.filter(c => c.path === "/events/2")).toHaveLength(2);
  });
});
