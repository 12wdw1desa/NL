import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { fakeUserGateway } from "../shared/fake";
import { I18nProvider } from "../shared/i18n";
import { UserSite } from "./UserSite";

function site() {
  sessionStorage.clear();
  render(
    <I18nProvider initial="en">
      <UserSite gateway={fakeUserGateway("en")} />
    </I18nProvider>,
  );
  return userEvent.setup();
}

async function signIn() {
  const user = site();
  await user.type(await screen.findByLabelText("Email"), "alex@example.org");
  await user.type(screen.getByLabelText("Password"), "pw");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "Account" });
  return user;
}

describe("the user site", () => {
  it("signs up with an invitation code when the gateway is invite only", async () => {
    const user = site();
    await user.click(await screen.findByRole("button", { name: "No account yet? Create one" }));
    expect(screen.getByText("This gateway takes new accounts by invitation.")).toBeTruthy();
    await user.type(screen.getByLabelText("Name"), "Kim");
    await user.type(screen.getByLabelText("Email"), "kim@example.org");
    await user.type(screen.getByLabelText("Password"), "pw");
    const create = screen.getByRole("button", { name: "Create account" }) as HTMLButtonElement;
    expect(create.disabled).toBe(true);
    await user.type(screen.getByLabelText("Invitation code"), "NL-1");
    await user.click(create);
    expect(await screen.findByDisplayValue("Kim")).toBeTruthy();
  });

  it("deletes the account only once the word is typed", async () => {
    const user = await signIn();
    await user.click(await screen.findByRole("button", { name: "Delete account" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Delete account" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    await user.type(within(dialog).getByLabelText("Type delete to confirm."), "delete");
    await user.click(confirm);
    expect(await screen.findByRole("heading", { name: "Sign in to NL" })).toBeTruthy();
  });

  it("removes a device from its enrollment announcement", async () => {
    const user = await signIn();
    await user.click(screen.getByRole("button", { name: "Devices" }));
    const banner = (await screen.findByText(/joined your account/)).closest("div")!;
    await user.click(within(banner).getByRole("button", { name: "Remove" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByText(/joined your account/)).toBeNull());
    expect(within(screen.getByRole("list", { name: "Devices" })).getAllByRole("listitem")).toHaveLength(3);
  });

  it("shows the operator's texts signed out", async () => {
    location.hash = "privacy";
    site();
    expect(await screen.findByRole("heading", { name: "Privacy policy" })).toBeTruthy();
    expect(await screen.findByText(/export everything or delete your account/)).toBeTruthy();
  });
});
