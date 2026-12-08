declare global {
  namespace Cypress {
    interface Chainable {
      addEmojiToCart(emojiName: string): Chainable<JQuery<HTMLElement>>;
      openCart(): Chainable<JQuery<HTMLElement>>;
    }
  }
}

Cypress.Commands.add('addEmojiToCart', (emojiName: string) => {
  cy.contains('[data-testid="emoji-card"] h3', emojiName)
    .closest('[data-testid="emoji-card"]')
    .contains('button', 'Add to Cart')
    .click();
});

Cypress.Commands.add('openCart', () => {
  cy.get('button[aria-label="Open shopping cart"]').click();
});

export {};
