import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LandingPage } from "../../src/pages/LandingPage";

describe("LandingPage", () => {
  it("renders the start button without a mode picker", () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: /Start Game/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /清代模式/ })).not.toBeInTheDocument();
  });
});
