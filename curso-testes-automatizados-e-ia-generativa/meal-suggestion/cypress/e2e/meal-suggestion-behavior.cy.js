const feijoadaIngredients = [
  'feijão vermelho',
  'abobrinha',
  'cenoura',
  'cebola',
  'alho',
  'couve',
  'laranja',
]
const arrozEFeijaoIngredients = [
  'arroz',
  'feijão',
  'cebola',
  'alho',
  'tofu (ou tempê)',
  'vegetais',
  'salada',
]
const cremeDeMilhoIngredients = [
  'margarina',
  'milho',
  'batata',
  'leite vegetal',
  'caldo de legumes',
]
const sorveteIngredients = [
  'banana congelada',
  'proteína em pó',
  'leite vegetal',
  'chia',
  'granola sem açucar',
  'outras frutas (opcional)',
]

const expectIngredients = expectedIngredients => {
  cy.get('#ingredients-list li').should($ingredients => {
    const actualIngredients = [...$ingredients].map(ingredient =>
      ingredient.textContent.trim()
    )

    expect(actualIngredients).to.deep.equal(expectedIngredients)
  })
}

describe('Fluxos principais da aplicação Meal Suggestion', () => {
  beforeEach(() => {
    cy.visit('/index.html', {
      onBeforeLoad(win) {
        const random = cy.stub(win.Math, 'random')
        random.onFirstCall().returns(0)
        random.onSecondCall().returns(0.999999)
      },
    })
  })

  afterEach(() => {
    cy.wait(3000)
  })

  it('renderiza a sugestão inicial com todos os ingredientes', () => {
    cy.get('#meal-name').should(
      'have.text',
      'Feijoada (prato quente com alto teor de proteína)'
    )
    expectIngredients(feijoadaIngredients)
  })

  it('busca uma refeição ignorando espaços extras e diferenças entre maiúsculas e minúsculas', () => {
    cy.get('#search-field').type('  ARROZ E FEIJÃO  ')
    cy.get('#search-container button[type="submit"]').click()

    cy.get('#meal-name').should(
      'have.text',
      'Arroz e feijão (prato quente com alto teor de proteína)'
    )
    cy.get('#search-field').should('have.value', '')
    expectIngredients(arrozEFeijaoIngredients)
  })

  it('filtra sopas e mostra os ingredientes da refeição encontrada pela busca', () => {
    cy.get('#meal-type-filter').select('soup')
    cy.get('#meal-name').should('contain.text', '(sopa)')

    cy.get('#search-field').type('MILHO')
    cy.get('#search-container button[type="submit"]').click()

    cy.get('#meal-name').should('have.text', 'Creme de milho (sopa)')
    expectIngredients(cremeDeMilhoIngredients)
  })

  it('gera uma nova refeição ao clicar em Buscar com o campo vazio', () => {
    cy.get('#meal-name').should('contain.text', 'Feijoada')
    cy.get('#search-container button[type="submit"]').click()

    cy.get('#meal-name').should(
      'have.text',
      'Sorvete caseiro (lanche com alto teor de proteína)'
    )
    expectIngredients(sorveteIngredients)
  })
})
