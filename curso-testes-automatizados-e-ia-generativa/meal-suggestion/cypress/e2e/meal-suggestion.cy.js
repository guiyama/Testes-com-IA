const expectMealDetailsToBeVisible = () => {
  cy.get('#meal-name').should($mealName => {
    expect($mealName.text().trim()).not.to.equal('')
  })
  cy.get('#ingredients-label').should('have.text', 'Ingredientes:')
  cy.get('#ingredients-list li').should('have.length.greaterThan', 0)
}

describe('Sugestão de refeição vegana', () => {
  beforeEach(() => {
    cy.visit('/index.html', {
      onBeforeLoad(win) {
        const random = cy.stub(win.Math, 'random')
        random.onCall(0).returns(0)
        random.onCall(1).returns(0.5)
      },
    })
  })

  afterEach(() => {
    // Pausa intencional para acompanhar a execução no Cypress Runner.
    cy.wait(1000)
  })

  it('exibe uma sugestão e seus ingredientes ao carregar', () => {
    cy.get('h1').should('contain.text', 'Refeição vegana')
    expectMealDetailsToBeVisible()
  })

  it('filtra sugestões por tipo de refeição', () => {
    cy.get('#meal-type-filter').select('salad')

    cy.get('#meal-type-filter').should('have.value', 'salad')
    cy.get('#meal-name').should('contain.text', '(salada')
    expectMealDetailsToBeVisible()
  })

  it('filtra sugestões com alto teor de proteína', () => {
    cy.get('#meal-type-filter').select('high-protein')

    cy.get('#meal-type-filter').should('have.value', 'high-protein')
    cy.get('#meal-name').should('contain.text', 'com alto teor de proteína')
    expectMealDetailsToBeVisible()
  })

  it('encontra uma refeição pelo nome e exibe seus ingredientes', () => {
    cy.get('#search-field').type('Arroz e feijão')
    cy.contains('button', 'Buscar').click()

    cy.get('#meal-name').should('contain.text', 'Arroz e feijão')
    cy.get('#search-field').should('have.value', '')
    cy.get('#ingredients-list').should('contain.text', 'arroz')
    cy.get('#ingredients-list').should('contain.text', 'feijão')
    expectMealDetailsToBeVisible()
  })

  it('gera uma sugestão diferente ao buscar com o campo vazio', () => {
    let initialMealName

    cy.get('#meal-name').invoke('text').then(mealName => {
      initialMealName = mealName.trim()
    })
    cy.contains('button', 'Buscar').click()

    cy.get('#meal-name').should($mealName => {
      expect($mealName.text().trim()).not.to.equal(initialMealName)
    })
    expectMealDetailsToBeVisible()
  })
})
