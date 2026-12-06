import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FAKE_KEYS, fakeAdminGateway } from "../shared/fake";
import { I18nProvider } from "../shared/i18n";
import { AdminSite } from "./AdminSite";

function site({ setUp }: { setUp: boolean }) {
  sessionStorage.clear();
  if (setUp) {
    localStorage.setItem(FAKE_KEYS.setUp, "1");
    sessionStorage.setItem(FAKE_KEYS.admin, "1");
  }
  render(
    <I18nProvider initial="en">
      <AdminSite gateway={fakeAdminGateway("en")} />
    </I18nProvider>,
  );
  return userEvent.setup();
}

describe("the admin site", () => {
  it("walks a new gateway through setup to the overview", async () => {
    const user = site({ setUp: false });
    const next = () => screen.getByRole("button", { name: "Next" }) as HTMLButtonElement;
    await user.type(await screen.findByLabelText("Name"), "Op");
    await user.type(screen.getByLabelText("Email"), "op@example.org");
    await user.type(screen.getByLabelText("Password"), "short");
    expect(next().disabled).toBe(true);
    await user.type(screen.getByLabelText("Password"), "-enough");
    await user.click(next());
    await user.type(screen.getByLabelText("DeepSeek API key"), "sk-abcdefgh1234");
    await user.click(next());
    expect((screen.getByRole("radio", { name: "Closed: no new accounts" }) as HTMLInputElement).checked).toBe(true);
    await user.click(screen.getByRole("button", { name: "Finish setup" }));
    expect(await screen.findByRole("heading", { name: "Overview" })).toBeTruthy();
    expect(await screen.findByText(/Closed: no new accounts/)).toBeTruthy();
  });

  it("adds a key and shows only its last four characters", async () => {
    location.hash = "keys";
    const user = site({ setUp: true });
    await user.click(await screen.findByRole("button", { name: "Add key" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Label"), "Spare");
    await user.type(within(dialog).getByLabelText("Key"), "sk-very-secret-42ab");
    await user.click(within(dialog).getByRole("button", { name: "Add key" }));
    const row = (await screen.findByText("Spare")).closest("li")!;
    expect(row.textContent).toContain("••••42ab");
    expect(document.body.textContent).not.toContain("very-secret");
  });

  it("invites by email and keeps the dialog open on the code; the operator cannot be deleted", async () => {
    location.hash = "accounts";
    const user = site({ setUp: true });
    const list = await screen.findByRole("list", { name: "Accounts" });
    const operator = within(list).getByText("Operator").closest("li")!;
    expect(within(operator).queryByRole("button", { name: "Delete" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Invite" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Email"), "new@example.org");
    await user.click(within(dialog).getByRole("button", { name: "Invite" }));
    expect(await within(dialog).findByText("NL-7KQ2-M9XD")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("saves the default limits, an empty field meaning no limit", async () => {
    location.hash = "limits";
    const user = site({ setUp: true });
    const field = (await screen.findByLabelText("Requests per minute")) as HTMLInputElement;
    await user.clear(field);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved")).toBeTruthy();
    expect(((await screen.findByLabelText("Requests per minute")) as HTMLInputElement).value).toBe("");
  });
});
