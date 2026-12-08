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
    it('returns the customer structure using default query parameters', () => {
      cy.request('GET', customersUrl).then(({ status, body: { customers, pageInfo } }) => {
        expect(status).to.equal(200)
        expect(customers).to.be.an('array')
        expect(pageInfo.currentPage).to.equal(1)
        expect(customers).to.have.length(Math.min(10, pageInfo.totalCustomers))
        expect(pageInfo.totalPages).to.equal(Math.ceil(pageInfo.totalCustomers / 10))

        customers.forEach(({ id, name, employees, contactInfo, size, industry, address }) => {
          expect(id).to.be.a('number')
          expect(name).to.be.a('string')
          expect(employees).to.be.a('number')
          expect(size).to.be.oneOf(sizes.map(({ value }) => value))
          expect(industry).to.be.oneOf(industries)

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

    it('uses the documented defaults when query parameters are omitted', () => {
      cy.request('GET', customersUrl).then(({ status, body }) => {
        expect(status).to.equal(200)

        cy.request('GET', `${customersUrl}?page=1&limit=10&size=All&industry=All`)
          .then(({ status: explicitDefaultsStatus, body: explicitDefaultsBody }) => {
            expect(explicitDefaultsStatus).to.equal(200)
            expect(explicitDefaultsBody).to.deep.equal(body)
          })
      })
    })

    it('returns the requested page', () => {
      cy.request('GET', `${customersUrl}?page=2`)
        .then(({ status, body: { customers, pageInfo } }) => {
          expect(status).to.equal(200)
          expect(pageInfo.currentPage).to.equal(2)
          expect(customers).to.have.length(Math.min(10, Math.max(pageInfo.totalCustomers - 10, 0)))
          expect(pageInfo.totalPages).to.equal(Math.ceil(pageInfo.totalCustomers / 10))
        })
    })

    it('limits the number of customers returned', () => {
      cy.request('GET', `${customersUrl}?limit=3`)
        .then(({ status, body: { customers, pageInfo } }) => {
          expect(status).to.equal(200)
          expect(pageInfo.currentPage).to.equal(1)
          expect(customers).to.have.length(Math.min(3, pageInfo.totalCustomers))
          expect(pageInfo.totalPages).to.equal(Math.ceil(pageInfo.totalCustomers / 3))
        })
    })

    sizes.forEach(({ value, minEmployees, maxEmployees }) => {
      it(`filters customers by ${value} size`, () => {
        cy.request('GET', `${customersUrl}?size=${encodeURIComponent(value)}`)
          .then(({ status, body: { customers } }) => {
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
        cy.request('GET', `${customersUrl}?industry=${industry}`)
          .then(({ status, body: { customers } }) => {
            expect(status).to.equal(200)
            expect(customers).to.not.be.empty
            customers.forEach(({ industry: customerIndustry }) => {
              expect(customerIndustry).to.equal(industry)
            })
          })
      })
    })
  })

  context('invalid requests', () => {
    invalidParameters.forEach(({ parameter, value }) => {
      it(`returns 400 for ${parameter}=${value}`, () => {
        cy.request({
          method: 'GET',
          url: `${customersUrl}?${parameter}=${value}`,
          failOnStatusCode: false,
        }).then(({ status }) => {
          expect(status).to.equal(400)
        })
      })
    })

    it('returns 400 for an unsupported size', () => {
      cy.request({
        method: 'GET',
        url: `${customersUrl}?size=Unsupported`,
        failOnStatusCode: false,
      }).then(({ status }) => {
        expect(status).to.equal(400)
      })
    })

    it('returns 400 for an unsupported industry', () => {
      cy.request({
        method: 'GET',
        url: `${customersUrl}?industry=Unsupported`,
        failOnStatusCode: false,
      }).then(({ status }) => {
        expect(status).to.equal(400)
      })
    })
  })
})
