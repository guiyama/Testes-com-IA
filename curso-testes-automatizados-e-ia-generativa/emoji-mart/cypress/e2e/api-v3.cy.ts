const customersUrl = `${Cypress.env('apiUrl')}/customers`

const sizes = [
  { value: 'Small', minEmployees: 0, maxEmployees: 99 },
  { value: 'Medium', minEmployees: 100, maxEmployees: 999 },
  { value: 'Enterprise', minEmployees: 1000, maxEmployees: 9999 },
  { value: 'Large Enterprise', minEmployees: 10000, maxEmployees: 49999 },
  { value: 'Very Large Enterprise', minEmployees: 50000, maxEmployees: Infinity },
]

const industries = ['Logistics', 'Retail', 'Technology', 'HR', 'Finance']
const invalidParameters = [
  { parameter: 'page', value: '0' },
  { parameter: 'page', value: '-1' },
  { parameter: 'page', value: 'invalid' },
  { parameter: 'limit', value: '0' },
  { parameter: 'limit', value: '-1' },
  { parameter: 'limit', value: 'invalid' },
]

describe('GET /customers', () => {
  context('successful responses', () => {
    it('returns the customer response structure', () => {
      // Arrange
      const expectedSizes = sizes.map(({ value }) => value)

      // Act
      cy.request('GET', customersUrl).then(({ status, body: { customers, pageInfo } }) => {
        // Assert
        expect(status).to.equal(200)
        expect(customers).to.be.an('array')
        expect(pageInfo).to.have.all.keys('currentPage', 'totalPages', 'totalCustomers')
        expect(pageInfo.currentPage).to.be.a('number')
        expect(pageInfo.totalPages).to.be.a('number')
        expect(pageInfo.totalCustomers).to.be.a('number')

        customers.forEach(({ id, name, employees, contactInfo, size, industry, address }) => {
          expect(id).to.be.a('number')
          expect(name).to.be.a('string')
          expect(employees).to.be.a('number')
          expect(size).to.be.oneOf(expectedSizes)
          expect(industry).to.be.oneOf(industries)
          expect(contactInfo === null || typeof contactInfo === 'object').to.be.true
          expect(address === null || typeof address === 'object').to.be.true

          if (contactInfo !== null) {
            expect(contactInfo).to.have.all.keys('name', 'email')
            expect(contactInfo.name).to.be.a('string')
            expect(contactInfo.email).to.be.a('string')
          }

          if (address !== null) {
            expect(address).to.have.all.keys('street', 'city', 'state', 'zipCode', 'country')
            Object.values(address).forEach(value => expect(value).to.be.a('string'))
          }
        })
      })
    })

    it('applies the default page and limit', () => {
      // Arrange
      const expectedPage = 1
      const expectedLimit = 10

      // Act
      cy.request('GET', customersUrl).then(({ status, body: { customers, pageInfo } }) => {
        // Assert
        expect(status).to.equal(200)
        expect(pageInfo.currentPage).to.equal(expectedPage)
        expect(customers).to.have.length(Math.min(expectedLimit, pageInfo.totalCustomers))
        expect(pageInfo.totalPages).to.equal(Math.ceil(pageInfo.totalCustomers / expectedLimit))
      })
    })

    it('includes all customer sizes by default', () => {
      // Arrange
      const expectedSizes = sizes.map(({ value }) => value)

      // Act
      cy.request('GET', customersUrl).then(({ status, body: { customers } }) => {
        // Assert
        expect(status).to.equal(200)
        expectedSizes.forEach(size => {
          expect(customers.map(({ size: customerSize }) => customerSize)).to.include(size)
        })
      })
    })

    it('includes all customer industries by default', () => {
      // Arrange
      const expectedIndustries = industries

      // Act
      cy.request('GET', customersUrl).then(({ status, body: { customers } }) => {
        // Assert
        expect(status).to.equal(200)
        expectedIndustries.forEach(industry => {
          expect(customers.map(({ industry: customerIndustry }) => customerIndustry)).to.include(industry)
        })
      })
    })

    it('returns the requested page', () => {
      // Arrange
      const requestedPage = 2
      const defaultLimit = 10

      // Act
      cy.request('GET', `${customersUrl}?page=${requestedPage}`)
        .then(({ status, body: { customers, pageInfo } }) => {
          // Assert
          expect(status).to.equal(200)
          expect(pageInfo.currentPage).to.equal(requestedPage)
          expect(customers).to.have.length(
            Math.min(defaultLimit, Math.max(pageInfo.totalCustomers - defaultLimit, 0))
          )
          expect(pageInfo.totalPages).to.equal(Math.ceil(pageInfo.totalCustomers / defaultLimit))
        })
    })

    it('limits the number of customers returned', () => {
      // Arrange
      const requestedLimit = 3

      // Act
      cy.request('GET', `${customersUrl}?limit=${requestedLimit}`)
        .then(({ status, body: { customers, pageInfo } }) => {
          // Assert
          expect(status).to.equal(200)
          expect(pageInfo.currentPage).to.equal(1)
          expect(customers).to.have.length(Math.min(requestedLimit, pageInfo.totalCustomers))
          expect(pageInfo.totalPages).to.equal(Math.ceil(pageInfo.totalCustomers / requestedLimit))
        })
    })

    sizes.forEach(({ value, minEmployees, maxEmployees }) => {
      it(`filters customers by ${value} size`, () => {
        // Arrange
        const requestedSize = encodeURIComponent(value)

        // Act
        cy.request('GET', `${customersUrl}?size=${requestedSize}`)
          .then(({ status, body: { customers } }) => {
            // Assert
            expect(status).to.equal(200)
            expect(customers).to.not.be.empty
            customers.forEach(({ employees, size }) => {
              expect(size).to.equal(value)
              expect(employees).to.be.at.least(minEmployees)
              expect(employees).to.be.at.most(maxEmployees)
            })
          })
      })
    })

    industries.forEach(industry => {
      it(`filters customers by ${industry} industry`, () => {
        // Arrange
        const requestedIndustry = industry

        // Act
        cy.request('GET', `${customersUrl}?industry=${requestedIndustry}`)
          .then(({ status, body: { customers } }) => {
            // Assert
            expect(status).to.equal(200)
            expect(customers).to.not.be.empty
            customers.forEach(({ industry: customerIndustry }) => {
              expect(customerIndustry).to.equal(requestedIndustry)
            })
          })
      })
    })
  })

  context('invalid requests', () => {
    invalidParameters.forEach(({ parameter, value }) => {
      it(`returns 400 for ${parameter}=${value}`, () => {
        // Arrange
        const query = `${parameter}=${value}`

        // Act
        cy.request({
          method: 'GET',
          url: `${customersUrl}?${query}`,
          failOnStatusCode: false,
        }).then(({ status }) => {
          // Assert
          expect(status).to.equal(400)
        })
      })
    })

    it('returns 400 for an unsupported size', () => {
      // Arrange
      const unsupportedSize = 'Unsupported'

      // Act
      cy.request({
        method: 'GET',
        url: `${customersUrl}?size=${unsupportedSize}`,
        failOnStatusCode: false,
      }).then(({ status }) => {
        // Assert
        expect(status).to.equal(400)
      })
    })

    it('returns 400 for an unsupported industry', () => {
      // Arrange
      const unsupportedIndustry = 'Unsupported'

      // Act
      cy.request({
        method: 'GET',
        url: `${customersUrl}?industry=${unsupportedIndustry}`,
        failOnStatusCode: false,
      }).then(({ status }) => {
        // Assert
        expect(status).to.equal(400)
      })
    })
  })
})
