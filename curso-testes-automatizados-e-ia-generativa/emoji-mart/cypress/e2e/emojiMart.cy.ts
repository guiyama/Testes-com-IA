const expectedEmojiNames = [
  'Smiling Face',
  'Rocket',
  'Rainbow',
  'Sparkling Heart',
  'Game Controller',
  'Glowing Star',
];

const emojiCard = (name: string) =>
  cy.contains('[data-testid="emoji-card"] h3', name).closest('[data-testid="emoji-card"]');

const proceedToCheckout = () => {
  cy.openCart();
  cy.contains('button', 'Proceed to Checkout').click();
};

describe('Emoji Mart storefront', () => {
  beforeEach(() => {
    cy.visit('/', {
      onBeforeLoad: (window) => window.localStorage.clear(),
    });
  });

  it('displays the product catalog and search control', () => {
    cy.contains('h1', 'EmojiMart').should('be.visible');
    cy.get('[aria-label="Search emojis"]').should('be.visible');

    cy.get('[data-testid="emoji-card"] h3').then(($headings) => {
      const displayedNames = [...$headings].map((heading) => heading.textContent?.trim());
      expect(displayedNames).to.deep.equal(expectedEmojiNames);
    });
  });

  it('filters products case-insensitively and shows no cards for unmatched searches', () => {
    cy.get('[aria-label="Search emojis"]').type('rOcKeT');
    cy.get('[data-testid="emoji-card"]').should('have.length', 1);
    emojiCard('Rocket').should('be.visible');

    cy.get('[aria-label="Search emojis"]').clear().type('not-a-product');
    cy.get('[data-testid="emoji-card"]').should('not.exist');

    cy.get('[aria-label="Search emojis"]').clear();
    cy.get('[data-testid="emoji-card"]').should('have.length', expectedEmojiNames.length);
  });

  it('opens product details and returns to the catalog', () => {
    emojiCard('Rocket').find('h3').click();

    cy.contains('h2', 'Rocket').should('be.visible');
    cy.contains('p', 'A rocket shooting up into space').should('be.visible');
    cy.contains('button', 'Add to Cart').click();
    cy.get('button[aria-label="Open shopping cart"]').should('contain', '1');

    cy.contains('button', '← Back to all emojis').click();
    cy.get('[data-testid="emoji-card"]').should('have.length', expectedEmojiNames.length);
  });
});

describe('Emoji Mart cart', () => {
  beforeEach(() => {
    cy.visit('/', {
      onBeforeLoad: (window) => window.localStorage.clear(),
    });
  });

  it('opens and closes an empty cart', () => {
    cy.openCart();
    cy.get('[data-testid="empty-cart"]').should('contain', 'Your cart is empty');

    cy.get('button[aria-label="Close shopping cart"]').click();
    cy.contains('h2', 'Your Cart').should('not.exist');
  });

  it('adds a product once and updates the item count when added again', () => {
    cy.addEmojiToCart('Smiling Face');
    cy.addEmojiToCart('Smiling Face');

    cy.get('button[aria-label="Open shopping cart"]').should('contain', '2');
    cy.openCart();
    cy.get('[data-testid="cart-item"]').should('have.length', 1);
    cy.get('[data-testid="cart-item-counter"]').should('have.text', '2');
    cy.get('[data-testid="cart-total"]').should('have.text', '$9.98');
  });

  it('updates the quantity and total without allowing a quantity below one', () => {
    cy.addEmojiToCart('Rocket');
    cy.openCart();

    cy.get('button[aria-label="Increase quantity of Rocket"]').click();
    cy.get('[data-testid="cart-item-counter"]').should('have.text', '2');
    cy.get('[data-testid="cart-total"]').should('have.text', '$13.98');

    cy.get('button[aria-label="Decrease quantity of Rocket"]').click();
    cy.get('button[aria-label="Decrease quantity of Rocket"]').click();
    cy.get('[data-testid="cart-item-counter"]').should('have.text', '1');
    cy.get('[data-testid="cart-total"]').should('have.text', '$6.99');
  });

  it('removes a product from the cart', () => {
    cy.addEmojiToCart('Smiling Face');
    cy.openCart();

    cy.get('button[aria-label="Remove Smiling Face from cart"]').click();
    cy.get('[data-testid="empty-cart"]').should('contain', 'Your cart is empty');
    cy.get('button[aria-label="Open shopping cart"]').should('not.contain', '1');
  });

  it('restores the cart after a page reload', () => {
    cy.addEmojiToCart('Rainbow');
    cy.openCart();
    cy.get('button[aria-label="Close shopping cart"]').click();

    cy.reload();
    cy.openCart();

    cy.get('[data-testid="cart-item"]').should('contain', 'Rainbow');
    cy.get('[data-testid="cart-item-counter"]').should('have.text', '1');
    cy.get('[data-testid="cart-total"]').should('have.text', '$5.99');
  });

  it('starts with an empty cart when saved cart data is invalid', () => {
    cy.visit('/', {
      onBeforeLoad: (window) => {
        window.localStorage.setItem('emoji-mart-cart', 'invalid-json');
      },
    });

    cy.openCart();
    cy.get('[data-testid="empty-cart"]').should('contain', 'Your cart is empty');
  });
});

describe('Emoji Mart checkout', () => {
  beforeEach(() => {
    cy.visit('/', {
      onBeforeLoad: (window) => window.localStorage.clear(),
    });
    cy.addEmojiToCart('Rocket');
    proceedToCheckout();
  });

  it('shows the order total and prevents submission with missing required fields', () => {
    cy.get('[data-testid="checkout-total"]').should('have.text', '$6.99');
    cy.contains('button', 'Complete Purchase').click();

    cy.get('#email').should('match', ':invalid');
    cy.contains('h3', 'Contact Information').should('be.visible');
  });

  it('rejects an invalid email address', () => {
    cy.get('#email').type('not-an-email');
    cy.contains('button', 'Complete Purchase').click();

    cy.get('#email').should('match', ':invalid');
    cy.contains('h1', 'Thank You for Your Purchase!').should('not.exist');
  });

  it('completes an order and clears the cart', () => {
    cy.get('#email').type('customer@example.com');
    cy.get('#name').type('Test Customer');
    cy.get('#address').type('123 Test Street');
    cy.get('#city').type('Test City');
    cy.get('#country').type('Test Country');
    cy.get('#cardNumber').type('1234 5678 9012 3456');
    cy.get('#expiryDate').type('12/30');
    cy.get('#cvv').type('123');
    cy.contains('button', 'Complete Purchase').click();

    cy.contains('h1', 'Thank You for Your Purchase!').should('be.visible');
    cy.contains('p', 'Order Number').next().should('not.be.empty');

    cy.contains('button', 'Back to Store').click();
    cy.get('[data-testid="emoji-card"]').should('have.length', expectedEmojiNames.length);
    cy.openCart();
    cy.get('[data-testid="empty-cart"]').should('contain', 'Your cart is empty');
  });
});
