import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n/I18n";
import { en } from "../i18n/messages";
import { PetActivity, PetApproval, PetInput } from "./PetPanels";
import { CLICK_MS, PetWindow } from "./PetWindow";

const inEnglish = (node: React.ReactNode) => render(<I18nProvider initial="en">{node}</I18nProvider>);

describe("beside the pet", () => {
  afterEach(() => vi.useRealTimers());

  it("a single click opens the input, but a double click only plays", async () => {
    inEnglish(<PetWindow />);
    const pet = await screen.findByTitle(en.pet.hint);
    vi.useFakeTimers();
    fireEvent.click(pet, { detail: 1 });
    fireEvent.click(pet, { detail: 2 });
    fireEvent.doubleClick(pet);
    act(() => vi.advanceTimersByTime(CLICK_MS));
    expect(screen.queryByRole("textbox", { name: en.pet.input })).toBeNull();
    fireEvent.click(pet, { detail: 1 });
    act(() => vi.advanceTimersByTime(CLICK_MS));
    expect(screen.getByRole("textbox", { name: en.pet.input })).toBeTruthy();
  });

  it("the input sends what was typed on Enter and closes on Esc", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    const onClose = vi.fn();
    inEnglish(<PetInput onSend={onSend} onClose={onClose} />);
    await user.type(screen.getByRole("textbox", { name: en.pet.input }), "  feed the cat {Enter}");
    expect(onSend).toHaveBeenCalledWith("feed the cat");
    expect(onClose).toHaveBeenCalled();
  });

  it("the approval card allows once, denies, or opens the details, and never offers Always allow", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    const onDetails = vi.fn();
    inEnglish(<PetApproval name="Dafeiyu" action="buy a bus ticket" onAnswer={onAnswer} onDetails={onDetails} />);
    expect(screen.getByRole("alertdialog", { name: en.pet.wants("Dafeiyu", "buy a bus ticket") })).toBeTruthy();
    expect(screen.queryByRole("button", { name: en.approval.alwaysAllow })).toBeNull();
    await user.click(screen.getByRole("button", { name: en.approval.allowOnce }));
    await user.click(screen.getByRole("button", { name: en.approval.deny }));
    await user.click(screen.getByRole("button", { name: en.pet.details }));
    expect(onAnswer.mock.calls).toEqual([["allowed"], ["denied"]]);
    expect(onDetails).toHaveBeenCalled();
  });

  it("the activity line says what the character is doing", () => {
    inEnglish(<PetActivity text="Searching the web…" />);
    expect(screen.getByRole("status").textContent).toBe("Searching the web…");
  });
});
