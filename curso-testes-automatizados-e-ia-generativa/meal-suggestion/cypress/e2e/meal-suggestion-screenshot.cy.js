const screenshotIngredients = [
  'banana congelada',
  'proteína em pó',
  'leite vegetal',
  'chia',
  'granola sem açucar',
  'outras frutas (opcional)',
]
const observationDelay = 3000
const mealTypes = [
  {
    value: 'hot',
    expectedText: '(prato quente',
    searchTerm: 'NOODLE',
    expectedMealName: 'Noodle com tofu ralado',
  },
  {
    value: 'salad',
    expectedText: '(salada',
    searchTerm: 'Rúcula',
    expectedMealName: 'Salada de rúcula com tomates secos',
  },
  {
    value: 'soup',
    expectedText: '(sopa',
    searchTerm: 'MILHO',
    expectedMealName: 'Creme de milho',
  },
  {
    value: 'sandwich',
    expectedText: '(sanduíche',
    searchTerm: 'FALAFEL',
    expectedMealName: 'Sanduíche de falafel e tofu',
  },
  {
    value: 'snack',
    expectedText: '(lanche',
    searchTerm: 'SORVETE',
    expectedMealName: 'Sorvete caseiro',
  },
  {
    value: 'high-protein',
    expectedText: 'alto teor de proteína',
    searchTerm: 'SORVETE',
    expectedMealName: 'Sorvete caseiro',
  },
]

const searchForMeal = (searchTerm, expectedMealName) => {
  cy.get('#search-field').type(searchTerm)
  cy.get('#search-container button[type="submit"]').click()
  cy.get('#meal-name').should('contain.text', expectedMealName)
  cy.get('#search-field').should('have.value', '')
}

describe('Tela de sugestão conforme a screenshot', () => {
  beforeEach(() => {
    cy.visit('/index.html', {
      onBeforeLoad(win) {
        cy.stub(win.Math, 'random').returns(0.999999)
      },
    })
  })

  afterEach(() => {
    // Pausa intencional para acompanhar a execução no Cypress Runner.
    cy.wait(observationDelay)
  })

  it('exibe o título, os filtros e os controles de busca', () => {
    cy.get('h1').should('have.text', 'Refeição vegana 🌱')
    cy.get('label[for="meal-type-filter"]').should('have.text', 'Tipo:')
    cy.get('#meal-type-filter').should('have.value', 'all')
    cy.get('label[for="search-field"]').should('have.text', 'Busca:')
    cy.get('#search-field')
      .should('have.attr', 'placeholder', 'Ex: Arroz e feijão')
      .and('have.value', '')
    cy.get('#search-container button[type="submit"]')
      .should('be.visible')
      .and('have.text', 'Buscar')

    searchForMeal('SORVETE', 'Sorvete caseiro')
  })

  it('exibe Sorvete caseiro com o rótulo e os ingredientes da screenshot', () => {
    cy.get('#meal-name')
      .should('have.text', 'Sorvete caseiro (lanche com alto teor de proteína)')
    cy.get('#ingredients-label').should('have.text', 'Ingredientes:')
    cy.get('#ingredients-list li').should($ingredients => {
      const actualIngredients = [...$ingredients].map(ingredient =>
        ingredient.textContent.trim()
      )

      expect(actualIngredients).to.deep.equal(screenshotIngredients)
    })

    searchForMeal('SORVETE', 'Sorvete caseiro')
  })

  mealTypes.forEach(({ value, expectedText, searchTerm, expectedMealName }) => {
    it(`filtra sugestões para o tipo "${value}"`, () => {
      cy.get('#meal-type-filter').select(value)

      cy.get('#meal-type-filter').should('have.value', value)
      cy.get('#meal-name').should('contain.text', expectedText)
      searchForMeal(searchTerm, expectedMealName)
      cy.get('#meal-name').should('contain.text', expectedText)
      cy.get('#ingredients-list li').should('have.length.greaterThan', 0)
    })
  })

  it('volta a exibir todas as refeições ao selecionar "Todos"', () => {
    cy.get('#meal-type-filter').select('salad')
    cy.get('#meal-name').should('contain.text', '(salada')
    searchForMeal('Rúcula', 'Salada de rúcula com tomates secos')

    cy.get('#meal-type-filter').select('all')

    cy.get('#meal-type-filter').should('have.value', 'all')
    searchForMeal('SORVETE', 'Sorvete caseiro')
    cy.get('#meal-name').should(
      'have.text',
      'Sorvete caseiro (lanche com alto teor de proteína)'
    )
  })

  it('busca refeições por um nome parcial sem diferenciar maiúsculas de minúsculas', () => {
    searchForMeal('SORVETE', 'Sorvete caseiro')
    cy.get('#ingredients-list li').should('have.length', screenshotIngredients.length)
  })

  it('usa a busca após filtrar por lanches', () => {
    cy.get('#meal-type-filter').select('snack')
    searchForMeal('BARRA DE PROTEÍNA', 'Barra de proteína e fruta')

    cy.get('#meal-name').should(
      'have.text',
      'Barra de proteína e fruta (lanche com alto teor de proteína)'
    )
    cy.get('#ingredients-list').should('contain.text', 'barra de proteína')
    cy.get('#ingredients-list').should('contain.text', 'fruta')
  })
})
