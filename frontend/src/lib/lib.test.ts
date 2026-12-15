import { describe, expect, it } from "vitest";
import { safeNext } from "./safeNext";
import { formatEventWhen, fromLocalInput, pluralize, toLocalInput } from "./format";

describe("safeNext", () => {
  it("allows same-site paths", () => {
    expect(safeNext("/events/1?x=2")).toBe("/events/1?x=2");
  });
  it.each([null, "", "https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)", "events"])("rejects %s", (value) => {
    expect(safeNext(value)).toBe("/");
  });
});

describe("date helpers", () => {
  it("round-trips datetime-local values through ISO", () => {
    const local = "2030-05-17T18:30";
    const iso = fromLocalInput(local)!;
    expect(iso).toMatch(/Z$/);
    expect(toLocalInput(iso)).toBe(local);
    expect(fromLocalInput("")).toBeNull();
    expect(toLocalInput(null)).toBe("");
  });

  it("formats same-day and multi-day ranges", () => {
    const sameDay = formatEventWhen({ startsAt: fromLocalInput("2030-05-17T09:00")!, endsAt: fromLocalInput("2030-05-17T17:00")! });
    expect(sameDay).toBe("Fri, 17 May 2030 · 09:00–17:00");
    const multi = formatEventWhen({ startsAt: fromLocalInput("2030-05-17T09:00")!, endsAt: fromLocalInput("2030-05-19T17:00")! });
    expect(multi).toBe("17 May 2030, 09:00 – 19 May 2030, 17:00");
  });

  it("pluralizes", () => {
    expect(pluralize(1, "event")).toBe("1 event");
    expect(pluralize(3, "event")).toBe("3 events");
  });
});
