# emoji-mart

A sample e-commerce app to sell emojis.

___

## Tests

Run the Emoji Mart end-to-end tests:

```sh
npm run test:ui
```

Open the Cypress interactive runner directly on those tests:

```sh
npm run cy:open:emoji-mart
```

Run the customer API tests:

```sh
npm run test:api
```

Run the Thank You page component test:

```sh
npm run test:component
```

Check lint and TypeScript types:

```sh
npm run lint
npm run typecheck
```

Run all E2E tests with `npm test`; run E2E and component tests with
`npm run test:all`. UI and API specs run as separate targets so each command
starts only the server it needs.

Each E2E test starts with clean browser storage; cart persistence is verified by
reloading within the same test.

___

## Requirements

To understand the app requirements, read the following [doc](./docs/README.md).