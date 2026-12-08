import { expect, test } from 'playwright/test'

const customersUrl = `${process.env.API_URL || 'http://localhost:3001'}/customers`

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

test.describe('GET /customers', () => {
  test.describe('successful responses', () => {
    test('returns the customer response structure', async ({ request }) => {
      // Arrange
      const expectedSizes = sizes.map(({ value }) => value)

      // Act
      const response = await request.get(customersUrl)
      const { customers, pageInfo } = await response.json()

      // Assert
      expect(response.status()).toBe(200)
      expect(Array.isArray(customers)).toBe(true)
      expect(Object.keys(pageInfo)).toEqual(['currentPage', 'totalPages', 'totalCustomers'])
      expect(typeof pageInfo.currentPage).toBe('number')
      expect(typeof pageInfo.totalPages).toBe('number')
      expect(typeof pageInfo.totalCustomers).toBe('number')

      customers.forEach(({ id, name, employees, contactInfo, size, industry, address }) => {
        expect(typeof id).toBe('number')
        expect(typeof name).toBe('string')
        expect(typeof employees).toBe('number')
        expect(expectedSizes).toContain(size)
        expect(industries).toContain(industry)
        expect(contactInfo === null || typeof contactInfo === 'object').toBe(true)
        expect(address === null || typeof address === 'object').toBe(true)

        if (contactInfo !== null) {
          expect(Object.keys(contactInfo)).toEqual(['name', 'email'])
          expect(typeof contactInfo.name).toBe('string')
          expect(typeof contactInfo.email).toBe('string')
        }

        if (address !== null) {
          expect(Object.keys(address)).toEqual(['street', 'city', 'state', 'zipCode', 'country'])
          Object.values(address).forEach(value => expect(typeof value).toBe('string'))
        }
      })
    })

    test('applies the default page and limit', async ({ request }) => {
      // Arrange
      const expectedPage = 1
      const expectedLimit = 10

      // Act
      const response = await request.get(customersUrl)
      const { customers, pageInfo } = await response.json()

      // Assert
      expect(response.status()).toBe(200)
      expect(pageInfo.currentPage).toBe(expectedPage)
      expect(customers).toHaveLength(Math.min(expectedLimit, pageInfo.totalCustomers))
      expect(pageInfo.totalPages).toBe(Math.ceil(pageInfo.totalCustomers / expectedLimit))
    })

    test('includes all customer sizes by default', async ({ request }) => {
      // Arrange
      const expectedSizes = sizes.map(({ value }) => value)

      // Act
      const response = await request.get(customersUrl)
      const { customers } = await response.json()

      // Assert
      expect(response.status()).toBe(200)
      expectedSizes.forEach(size => {
        expect(customers.map(({ size: customerSize }) => customerSize)).toContain(size)
      })
    })

    test('includes all customer industries by default', async ({ request }) => {
      // Arrange
      const expectedIndustries = industries

      // Act
      const response = await request.get(customersUrl)
      const { customers } = await response.json()

      // Assert
      expect(response.status()).toBe(200)
      expectedIndustries.forEach(industry => {
        expect(customers.map(({ industry: customerIndustry }) => customerIndustry)).toContain(industry)
      })
    })

    test('returns the requested page', async ({ request }) => {
      // Arrange
      const requestedPage = 2
      const defaultLimit = 10

      // Act
      const response = await request.get(`${customersUrl}?page=${requestedPage}`)
      const { customers, pageInfo } = await response.json()

      // Assert
      expect(response.status()).toBe(200)
      expect(pageInfo.currentPage).toBe(requestedPage)
      expect(customers).toHaveLength(
        Math.min(defaultLimit, Math.max(pageInfo.totalCustomers - defaultLimit, 0))
      )
      expect(pageInfo.totalPages).toBe(Math.ceil(pageInfo.totalCustomers / defaultLimit))
    })

    test('limits the number of customers returned', async ({ request }) => {
      // Arrange
      const requestedLimit = 3

      // Act
      const response = await request.get(`${customersUrl}?limit=${requestedLimit}`)
      const { customers, pageInfo } = await response.json()

      // Assert
      expect(response.status()).toBe(200)
      expect(pageInfo.currentPage).toBe(1)
      expect(customers).toHaveLength(Math.min(requestedLimit, pageInfo.totalCustomers))
      expect(pageInfo.totalPages).toBe(Math.ceil(pageInfo.totalCustomers / requestedLimit))
    })

    sizes.forEach(({ value, minEmployees, maxEmployees }) => {
      test(`filters customers by ${value} size`, async ({ request }) => {
        // Arrange
        const requestedSize = encodeURIComponent(value)

        // Act
        const response = await request.get(`${customersUrl}?size=${requestedSize}`)
        const { customers } = await response.json()

        // Assert
        expect(response.status()).toBe(200)
        expect(customers.length).toBeGreaterThan(0)
        customers.forEach(({ employees, size }) => {
          expect(size).toBe(value)
          expect(employees).toBeGreaterThanOrEqual(minEmployees)
          expect(employees).toBeLessThanOrEqual(maxEmployees)
        })
      })
    })

    industries.forEach(industry => {
      test(`filters customers by ${industry} industry`, async ({ request }) => {
        // Arrange
        const requestedIndustry = industry

        // Act
        const response = await request.get(`${customersUrl}?industry=${requestedIndustry}`)
        const { customers } = await response.json()

        // Assert
        expect(response.status()).toBe(200)
        expect(customers.length).toBeGreaterThan(0)
        customers.forEach(({ industry: customerIndustry }) => {
          expect(customerIndustry).toBe(requestedIndustry)
        })
      })
    })
  })

  test.describe('invalid requests', () => {
    invalidParameters.forEach(({ parameter, value }) => {
      test(`returns 400 for ${parameter}=${value}`, async ({ request }) => {
        // Arrange
        const query = `${parameter}=${value}`

        // Act
        const response = await request.get(`${customersUrl}?${query}`)

        // Assert
        expect(response.status()).toBe(400)
      })
    })

    test('returns 400 for an unsupported size', async ({ request }) => {
      // Arrange
      const unsupportedSize = 'Unsupported'

      // Act
      const response = await request.get(`${customersUrl}?size=${unsupportedSize}`)

      // Assert
      expect(response.status()).toBe(400)
    })

    test('returns 400 for an unsupported industry', async ({ request }) => {
      // Arrange
      const unsupportedIndustry = 'Unsupported'

      // Act
      const response = await request.get(`${customersUrl}?industry=${unsupportedIndustry}`)

      // Assert
      expect(response.status()).toBe(400)
    })
  })
})
