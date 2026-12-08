import { mount } from "cypress/react";
import { ThankYouPage } from "./ThankYouPage";
import "../index.css";

describe("ThankYouPage", () => {
  it("shows the order confirmation and calls back to the store", () => {
    const onBackToStore = cy.stub().as("onBackToStore");

    mount(
      <ThankYouPage
        orderNumber="ORDER-123"
        onBackToStore={onBackToStore}
      />,
    );

    cy.contains("h1", "Thank You for Your Purchase!").should("be.visible");
    cy.contains("p", "ORDER-123").should("be.visible");
    cy.contains("button", "Back to Store").click();
    cy.get("@onBackToStore").should("have.been.calledOnce");
  });
});